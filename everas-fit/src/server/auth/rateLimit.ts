type D1 = CloudflareEnv["LEADS_DB"];

export async function hitRateLimit(
  db: D1,
  bucketKey: string,
  limit: number,
  windowMs: number,
): Promise<{ allowed: boolean; remaining: number }> {
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const row = await db
    .prepare(
      `SELECT window_start, hit_count FROM auth_rate_limits WHERE bucket_key = ?1`,
    )
    .bind(bucketKey)
    .first<{ window_start: string; hit_count: number }>();

  if (!row) {
    await db
      .prepare(
        `INSERT INTO auth_rate_limits (bucket_key, window_start, hit_count) VALUES (?1, ?2, 1)`,
      )
      .bind(bucketKey, nowIso)
      .run();
    return { allowed: true, remaining: limit - 1 };
  }

  const start = Date.parse(row.window_start);
  if (!Number.isFinite(start) || now - start > windowMs) {
    await db
      .prepare(
        `UPDATE auth_rate_limits SET window_start = ?1, hit_count = 1 WHERE bucket_key = ?2`,
      )
      .bind(nowIso, bucketKey)
      .run();
    return { allowed: true, remaining: limit - 1 };
  }

  if (row.hit_count >= limit) {
    return { allowed: false, remaining: 0 };
  }

  await db
    .prepare(`UPDATE auth_rate_limits SET hit_count = hit_count + 1 WHERE bucket_key = ?1`)
    .bind(bucketKey)
    .run();
  return { allowed: true, remaining: limit - row.hit_count - 1 };
}
