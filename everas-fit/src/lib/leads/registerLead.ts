import { normalizeEmail } from "@/src/lib/email";

/**
 * Best-effort sync of name/email to the Cloudflare D1 leads table.
 * Local profile save must succeed even if this network call fails (offline / API down).
 */
export async function registerLead(input: {
  name: string;
  email: string;
  newsletterOptIn: boolean;
  source?: string;
}): Promise<{ ok: boolean; error?: string }> {
  try {
    const response = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: input.name.trim(),
        email: normalizeEmail(input.email),
        newsletterOptIn: input.newsletterOptIn,
        source: input.source ?? "onboarding",
      }),
      keepalive: true,
    });
    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      return { ok: false, error: data?.error ?? `HTTP ${response.status}` };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Rete non disponibile." };
  }
}
