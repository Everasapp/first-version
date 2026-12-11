import { getCloudflareContext } from "@opennextjs/cloudflare";
import { normalizeEmail, isValidEmail } from "@/src/lib/email";

export const runtime = "edge";

type LeadBody = {
  name?: unknown;
  email?: unknown;
  newsletterOptIn?: unknown;
  source?: unknown;
};

function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(request: Request) {
  let body: LeadBody;
  try {
    body = (await request.json()) as LeadBody;
  } catch {
    return json({ ok: false, error: "Payload non valido." }, 400);
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? normalizeEmail(body.email) : "";
  const newsletterOptIn = body.newsletterOptIn === true;
  const source =
    typeof body.source === "string" && body.source.trim()
      ? body.source.trim().slice(0, 64)
      : "onboarding";

  if (name.length < 2 || name.length > 40) {
    return json({ ok: false, error: "Nome non valido." }, 400);
  }
  if (!isValidEmail(email)) {
    return json({ ok: false, error: "Email non valida." }, 400);
  }

  try {
    const { env } = await getCloudflareContext({ async: true });
    const db = env.LEADS_DB;
    if (!db) {
      return json({ ok: false, error: "Archivio contatti non configurato." }, 503);
    }

    const now = new Date().toISOString();
    const id = crypto.randomUUID();

    await db
      .prepare(
        `INSERT INTO leads (id, email, name, newsletter_opt_in, created_at, updated_at, source)
         VALUES (?1, ?2, ?3, ?4, ?5, ?5, ?6)
         ON CONFLICT(email) DO UPDATE SET
           name = excluded.name,
           newsletter_opt_in = CASE
             WHEN excluded.newsletter_opt_in = 1 THEN 1
             ELSE leads.newsletter_opt_in
           END,
           updated_at = excluded.updated_at,
           source = excluded.source`,
      )
      .bind(id, email, name, newsletterOptIn ? 1 : 0, now, source)
      .run();

    return json({ ok: true });
  } catch (err) {
    console.error("leads_post_failed", err);
    return json({ ok: false, error: "Salvataggio contatti non riuscito." }, 500);
  }
}
