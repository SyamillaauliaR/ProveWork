import { useEffect, useState } from "react";
import { Award, BadgeCheck, CalendarDays, MapPin, ShieldCheck, Wallet } from "lucide-react";
import { Badge, Card, EmptyState } from "@/components/kit";
import { badgeTone } from "@/lib/profile-badge";
import { short } from "@/lib/store";
import type { PublicProfile } from "@/lib/profile-types";
import { CvDownloadButton } from "./cv-download-button";
import { ProfileShareButtons } from "./profile-share-buttons";

const levelTone = { Gold: "warning", Silver: "info", Bronze: "muted" } as const;

export function PublicProfileView({ profile, accessCode }: { profile: PublicProfile; accessCode?: string }) {
  const [profileUrl, setProfileUrl] = useState("");
  useEffect(() => setProfileUrl(`${window.location.origin}/p/${profile.slug}`), [profile.slug]);

  return (
    <div className="mx-auto max-w-4xl">
      <section className="bg-hero rounded-2xl border border-border p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          {profile.avatarUrl ? (
            <img src={profile.avatarUrl} alt={`Foto ${profile.displayName}`} width={112} height={112} fetchPriority="high" className="h-28 w-28 shrink-0 rounded-2xl border border-border object-cover" />
          ) : (
            <div className="grid h-28 w-28 shrink-0 place-items-center rounded-2xl border border-primary/30 bg-primary/10 font-display text-4xl font-bold text-primary" aria-label={`Inisial ${profile.displayName}`}>{profile.displayName.slice(0, 1).toUpperCase()}</div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2"><Badge tone="success"><BadgeCheck className="mr-1 h-3.5 w-3.5" />Profil ProveWork</Badge>{profile.badge && <Badge tone={badgeTone(profile.badge.name)}><Award className="mr-1 h-3.5 w-3.5" />{profile.badge.name}</Badge>}</div>
            <h1 className="mt-3 text-3xl font-bold sm:text-4xl">{profile.displayName}</h1>
            {profile.headline && <p className="mt-2 text-lg text-primary">{profile.headline}</p>}
            {profile.location && <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground"><MapPin className="h-4 w-4" />{profile.location}</p>}
          </div>
        </div>
        {profile.bio && <p className="mt-6 max-w-3xl whitespace-pre-line text-sm leading-7 text-muted-foreground">{profile.bio}</p>}
        <div className="mt-6 flex flex-wrap gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-primary" />{profile.badge?.attestationCount ?? 0} atestasi valid</span>
          {profile.badge && <span>Rata-rata skor {profile.badge.averageScore}/100</span>}
          {profile.walletAddress && <span className="flex items-center gap-1.5 font-mono"><Wallet className="h-4 w-4" />{short(profile.walletAddress)}</span>}
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div>
          <h2 className="font-semibold">Pengalaman terverifikasi</h2>
          <p className="mt-1 text-sm text-muted-foreground">Hanya atestasi valid yang ditampilkan. Bukti kerja mentah tetap privat.</p>
          <div className="mt-4 space-y-3">
            {!profile.projects.length ? <EmptyState title="Belum ada pengalaman yang dibagikan" sub="Atestasi valid akan muncul di sini setelah pengalaman dikonfirmasi." /> : profile.projects.map((project) => (
              <Card key={project.code}>
                <div className="flex items-start justify-between gap-3">
                  <div><h3 className="font-semibold">{project.taskTitle}</h3><p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarDays className="h-3.5 w-3.5" />{new Date(project.issuedAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</p></div>
                  <Badge tone={levelTone[project.level]}>{project.level}</Badge>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs"><span className="font-mono text-primary">{project.code}</span><span className="text-muted-foreground">Skor <strong className="text-foreground">{project.score}/100</strong></span></div>
              </Card>
            ))}
          </div>
        </div>

        <aside className="space-y-6">
          <Card>
            <h2 className="font-semibold">Keterampilan</h2>
            {profile.skills.length ? <div className="mt-3 flex flex-wrap gap-2">{profile.skills.map((skill) => <Badge key={skill.id} tone="muted">{skill.name}</Badge>)}</div> : <p className="mt-2 text-sm text-muted-foreground">Belum dicantumkan.</p>}
          </Card>
          <Card>
            <h2 className="font-semibold">Bagikan & unduh</h2>
            <p className="mt-1 text-xs text-muted-foreground">CV berbasis teks, ramah ATS, dengan tautan profil dan QR.</p>
            <div className="mt-4"><CvDownloadButton slug={profile.slug} {...(accessCode ? { accessCode } : {})} /></div>
            {profileUrl && <div className="mt-4"><ProfileShareButtons profileUrl={profileUrl} name={profile.displayName} /></div>}
          </Card>
        </aside>
      </div>
    </div>
  );
}
