import { getCloudflareContext } from "@opennextjs/cloudflare";
import { isAdminResult, requireAdmin } from "@/src/server/auth/admin";
import { json } from "@/src/server/auth/http";

type RegistrantRow = {
  id: string;
  email: string;
  email_verified_at: string;
  created_at: string;
  updated_at: string;
  profile_json: string | null;
  lead_name: string | null;
  newsletter_opt_in: number | null;
};

function pickProfileFields(raw: string | null): {
  name: string | null;
  level: string | null;
  newsletterOptIn: boolean | null;
} {
  if (!raw) {
    return { name: null, level: null, newsletterOptIn: null };
  }
  try {
    const parsed = JSON.parse(raw) as {
      name?: unknown;
      level?: unknown;
      newsletterOptIn?: unknown;
    };
    return {
      name: typeof parsed.name === "string" && parsed.name.trim() ? parsed.name.trim() : null,
      level: typeof parsed.level === "string" ? parsed.level : null,
      newsletterOptIn:
        typeof parsed.newsletterOptIn === "boolean" ? parsed.newsletterOptIn : null,
    };
  } catch {
    return { name: null, level: null, newsletterOptIn: null };
  }
}

/**
 * Admin-only: list platform accounts (users table) with display name when known.
 */
export async function GET(request: Request) {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const admin = await requireAdmin(request, env);
    if (!isAdminResult(admin)) return admin;

    const result = await env.LEADS_DB.prepare(
      `SELECT u.id, u.email, u.email_verified_at, u.created_at, u.updated_at,
              s.profile_json, l.name AS lead_name, l.newsletter_opt_in
       FROM users u
       LEFT JOIN user_sync s ON s.user_id = u.id
       LEFT JOIN leads l ON lower(l.email) = lower(u.email)
       ORDER BY u.created_at DESC`,
    ).all();

    const rows = (result.results ?? []) as RegistrantRow[];
    const registrants = rows.map((row) => {
      const profile = pickProfileFields(row.profile_json);
      const name = profile.name || (row.lead_name?.trim() ? row.lead_name.trim() : null);
      const newsletter =
        profile.newsletterOptIn ??
        (row.newsletter_opt_in == null ? null : row.newsletter_opt_in === 1);

      return {
        id: row.id,
        email: row.email,
        name,
        level: profile.level,
        newsletterOptIn: newsletter,
        emailVerifiedAt: row.email_verified_at,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };
    });

    return json({
      ok: true,
      count: registrants.length,
      registrants,
    });
  } catch (err) {
    console.error("admin_registrants_failed", err);
    return json({ ok: false, error: "Elenco non disponibile." }, 500);
  }
}
