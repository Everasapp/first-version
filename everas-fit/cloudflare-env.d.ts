interface CloudflareEnv {
  ASSETS: Fetcher;
  LEADS_DB: D1Database;
  APP_BASE_URL?: string;
  /** Set to "1" to 308-redirect everas-fit.*.workers.dev → fit.everas.it */
  LEGACY_REDIRECT?: string;
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
  VAPID_SUBJECT?: string;
  CRON_SECRET?: string;
  AUTH_SECRET?: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
  /** Set to "1" to enable /admin-login password access for testing. */
  ADMIN_LOGIN_ENABLED?: string;
  ADMIN_LOGIN_EMAIL?: string;
  ADMIN_LOGIN_PASSWORD?: string;
}
