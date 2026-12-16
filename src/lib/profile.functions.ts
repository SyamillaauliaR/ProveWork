import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  addOwnSkill,
  fetchOwnProfile,
  fetchPublicProfile,
  removeOwnSkill,
  saveOwnProfile,
  setOwnAvatar,
} from "./profile.server";
import { profileInputSchema, publicProfileInputSchema, skillInputSchema } from "./profile-types";

export const getOwnProfile = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    return fetchOwnProfile(context.supabase, context.userId);
  });

export const updateOwnProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => profileInputSchema.parse(data))
  .handler(async ({ context, data }) => saveOwnProfile(context.supabase, context.userId, data));

export const updateProfileAvatar = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ path: z.string().max(240).nullable() }).parse(data))
  .handler(async ({ context, data }) => setOwnAvatar(context.supabase, context.userId, data.path));

export const addSkill = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => skillInputSchema.parse(data))
  .handler(async ({ context, data }) => addOwnSkill(context.supabase, context.userId, data.name));

export const removeSkill = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ skillId: z.string().uuid() }).parse(data))
  .handler(async ({ context, data }) => removeOwnSkill(context.supabase, context.userId, data.skillId));

export const getPublicProfile = createServerFn({ method: "POST" })
  .inputValidator((data) => publicProfileInputSchema.parse(data))
  .handler(async ({ data }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    return fetchPublicProfile(data.slug, data.accessCode);
  });
