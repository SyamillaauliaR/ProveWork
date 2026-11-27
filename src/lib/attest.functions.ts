import { createServerFn } from "@tanstack/react-start";
import { attestSchema, taskSchema } from "./types";

/** Server-side validation of a new micro-task (mirrors client validation). */
export const validateTaskServer = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => taskSchema.parse(d))
  .handler(async ({ data }) => data);

/** Computes the attestation hash server-side. Only digests + metadata are received — never raw proof or personal data. */
export const computeAttestationHash = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => attestSchema.parse(d))
  .handler(async ({ data }) => {
    const payload = JSON.stringify({ ...data, v: 1 });
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload));
    const hex = Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
    return { hash: hex };
  });
