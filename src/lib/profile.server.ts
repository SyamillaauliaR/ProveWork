import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { sha256Hex } from "./ai";
import { profileBadgeFromSummary } from "./profile-badge";
import { canOpenProfile, privateProfileNeedsNewCode, validateNewAccessCode } from "./profile-privacy";
import type { OwnProfile, ProfileInput, ProfileSkill, PublicProfile, PublicProfileResult, VerifiedProject } from "./profile-types";

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
type Client = SupabaseClient<Database>;

function profileSlugFor(userId: string) {
  return `talenta-${userId.replaceAll("-", "").slice(0, 12)}`;
}

function databaseError(message: string) {
  return new Error(message);
}

async function loadSkills(supabase: Client, profileId: string): Promise<ProfileSkill[]> {
  const { data: links, error: linksError } = await supabase
    .from("profile_skills")
    .select("skill_id")
    .eq("profile_id", profileId);
  if (linksError) throw databaseError("Keterampilan profil belum dapat dimuat.");
  if (!links?.length) return [];

  const ids = links.map((link) => link.skill_id);
  const { data: skills, error: skillsError } = await supabase
    .from("skills")
    .select("id, name")
    .in("id", ids)
    .order("name");
  if (skillsError) throw databaseError("Keterampilan profil belum dapat dimuat.");
  return skills ?? [];
}

async function assemblePublicProfile(supabase: Client, profile: ProfileRow): Promise<PublicProfile> {
  const [walletResult, reputationResult, projectsResult, skills] = await Promise.all([
    supabase.from("wallets").select("address").eq("profile_id", profile.id).maybeSingle(),
    supabase.rpc("profile_reputation", { _profile_id: profile.id }).maybeSingle(),
    supabase
      .from("attestations")
      .select("code, task_title, level, score_snapshot, issued_at")
      .eq("talent_id", profile.id)
      .eq("status", "valid")
      .order("issued_at", { ascending: false })
      .limit(50),
    loadSkills(supabase, profile.id),
  ]);

  if (walletResult.error) throw databaseError("Wallet profil belum dapat dimuat.");
  if (reputationResult.error) throw databaseError("Reputasi profil belum dapat dihitung.");
  if (projectsResult.error) throw databaseError("Pengalaman terverifikasi belum dapat dimuat.");

  let avatarUrl: string | null = null;
  if (profile.avatar_path) {
    const { data } = await supabase.storage.from("profile-photos").createSignedUrl(profile.avatar_path, 600);
    avatarUrl = data?.signedUrl ?? null;
  }

  const projects: VerifiedProject[] = (projectsResult.data ?? []).map((project) => ({
    code: project.code,
    taskTitle: project.task_title,
    level: project.level === "Gold" ? "Gold" : project.level === "Silver" ? "Silver" : "Bronze",
    score: Math.round(Number(project.score_snapshot)),
    issuedAt: project.issued_at,
  }));
  const badge = profileBadgeFromSummary(
    Number(reputationResult.data?.attestation_count ?? 0),
    Number(reputationResult.data?.average_score ?? 0),
  );

  return {
    slug: profile.public_slug,
    displayName: profile.display_name,
    headline: profile.headline,
    bio: profile.bio,
    location: profile.location,
    visibility: profile.visibility,
    avatarUrl,
    walletAddress: walletResult.data?.address ?? "",
    skills,
    projects,
    badge,
  };
}

export async function fetchOwnProfile(supabase: Client, userId: string): Promise<OwnProfile> {
  let { data: profile, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
  if (error) throw databaseError("Profil belum dapat dimuat. Coba beberapa saat lagi.");

  if (!profile) {
    const created = await supabase
      .from("profiles")
      .insert({ id: userId, public_slug: profileSlugFor(userId) })
      .select("*")
      .single();
    if (created.error) throw databaseError("Profil akun belum dapat disiapkan. Muat ulang halaman.");
    profile = created.data;
  }

  const publicProfile = await assemblePublicProfile(supabase, profile);
  return {
    ...publicProfile,
    id: profile.id,
    updatedAt: profile.updated_at,
    hasAccessCode: Boolean(profile.access_code_hash),
    avatarPath: profile.avatar_path,
  };
}

export async function saveOwnProfile(supabase: Client, userId: string, input: ProfileInput) {
  const existing = await supabase
    .from("profiles")
    .select("id, access_code_hash")
    .eq("id", userId)
    .maybeSingle();
  if (existing.error) throw databaseError("Pengaturan profil lama belum dapat diperiksa.");
  if (!existing.data) {
    const created = await supabase.from("profiles").insert({ id: userId, public_slug: profileSlugFor(userId) });
    if (created.error) throw databaseError("Profil akun belum dapat disiapkan.");
  }

  const newAccessCode = input.accessCode?.trim() ?? "";
  const codeError = validateNewAccessCode(newAccessCode);
  if (codeError) throw new Error(codeError);
  if (privateProfileNeedsNewCode(input.visibility, Boolean(existing.data?.access_code_hash), newAccessCode)) {
    throw new Error("Tambahkan kode akses minimal 6 karakter untuk profil privat.");
  }

  const updates: Database["public"]["Tables"]["profiles"]["Update"] = {
    display_name: input.displayName,
    headline: input.headline,
    bio: input.bio,
    location: input.location,
    visibility: input.visibility,
  };
  if (newAccessCode) updates.access_code_hash = await sha256Hex(newAccessCode);

  const updated = await supabase.from("profiles").update(updates).eq("id", userId);
  if (updated.error) throw databaseError("Profil tidak tersimpan. Periksa isian lalu coba lagi.");

  if (input.walletAddress) {
    const wallet = await supabase.from("wallets").upsert(
      { profile_id: userId, address: input.walletAddress },
      { onConflict: "profile_id" },
    );
    if (wallet.error) {
      if (wallet.error.code === "23505") throw new Error("Alamat wallet ini sudah digunakan akun lain.");
      throw databaseError("Wallet tidak tersimpan. Periksa alamatnya lalu coba lagi.");
    }
  } else {
    const removed = await supabase.from("wallets").delete().eq("profile_id", userId);
    if (removed.error) throw databaseError("Wallet lama tidak dapat dihapus.");
  }

  await supabase.from("audit_events").insert({
    actor_id: userId,
    action: "profile.update",
    target: userId,
    detail: `Profil diperbarui dengan visibilitas ${input.visibility}.`,
  });
  return fetchOwnProfile(supabase, userId);
}

export async function setOwnAvatar(supabase: Client, userId: string, path: string | null) {
  if (path && !new RegExp(`^${userId}/avatar\\.(jpg|png|webp)$`).test(path)) {
    throw new Error("Lokasi foto profil tidak valid.");
  }
  const { error } = await supabase.from("profiles").update({ avatar_path: path }).eq("id", userId);
  if (error) throw databaseError("Foto profil tidak tersimpan. Coba lagi.");
  return fetchOwnProfile(supabase, userId);
}

export async function addOwnSkill(supabase: Client, userId: string, rawName: string) {
  const name = rawName.trim().replace(/\s+/g, " ");
  const normalizedName = name.toLocaleLowerCase("id-ID");
  let { data: skill, error: findError } = await supabase
    .from("skills")
    .select("id, name")
    .eq("normalized_name", normalizedName)
    .maybeSingle();
  if (findError) throw databaseError("Katalog keterampilan belum dapat diperiksa.");

  if (!skill) {
    const created = await supabase
      .from("skills")
      .insert({ name, normalized_name: normalizedName, created_by: userId })
      .select("id, name")
      .single();
    if (created.error && created.error.code !== "23505") throw databaseError("Keterampilan tidak dapat ditambahkan.");
    if (created.data) {
      skill = created.data;
    } else {
      const retry = await supabase.from("skills").select("id, name").eq("normalized_name", normalizedName).single();
      if (retry.error) throw databaseError("Keterampilan tidak dapat ditambahkan.");
      skill = retry.data;
    }
  }

  const linked = await supabase.from("profile_skills").upsert(
    { profile_id: userId, skill_id: skill.id },
    { onConflict: "profile_id,skill_id", ignoreDuplicates: true },
  );
  if (linked.error) throw databaseError("Keterampilan tidak dapat ditautkan ke profil.");
  return fetchOwnProfile(supabase, userId);
}

export async function removeOwnSkill(supabase: Client, userId: string, skillId: string) {
  const { error } = await supabase
    .from("profile_skills")
    .delete()
    .eq("profile_id", userId)
    .eq("skill_id", skillId);
  if (error) throw databaseError("Keterampilan tidak dapat dihapus.");
  return fetchOwnProfile(supabase, userId);
}

export async function fetchPublicProfile(slug: string, accessCode?: string): Promise<PublicProfileResult> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: profile, error } = await supabaseAdmin
    .from("profiles")
    .select("*")
    .eq("public_slug", slug)
    .maybeSingle();
  if (error) throw databaseError("Profil publik belum dapat dimuat. Coba lagi.");
  if (!profile) return { status: "not-found" };

  const suppliedCode = accessCode?.trim() ?? "";
  const accessCodeMatches = Boolean(
    profile.access_code_hash && suppliedCode && (await sha256Hex(suppliedCode)) === profile.access_code_hash,
  );
  if (!canOpenProfile(profile.visibility, accessCodeMatches)) {
    return { status: suppliedCode ? "invalid-code" : "private" };
  }

  return { status: "ok", profile: await assemblePublicProfile(supabaseAdmin, profile) };
}
