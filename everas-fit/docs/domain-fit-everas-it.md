# Official domain: fit.everas.it

## Setup (Cloudflare Free)

`everas.it` is already on Cloudflare nameservers. Custom Domain on Worker `everas-fit`:

```jsonc
"routes": [{ "pattern": "fit.everas.it", "custom_domain": true }]
```

On deploy, Cloudflare creates the proxied DNS record for `fit` and issues HTTPS. Do **not** manually add a conflicting CNAME for `fit` in DNS first.

Does not touch `www.everas.it` / apex beyond adding the `fit` subdomain record.

## Legacy host

- `https://everas-fit.m-canalis.workers.dev` stays available while `LEGACY_REDIRECT=0`
- Set `LEGACY_REDIRECT=1` in `wrangler.jsonc` vars after fit.everas.it is verified → 308 to `https://fit.everas.it` (path/query preserved, no loops)

## PWA / Push

Install and Web Push subscriptions are **origin-scoped**. Users must reinstall the PWA and re-enable reminders on `fit.everas.it`. Old workers.dev push endpoints are ignored for new installs; cron may still hit stale endpoints until gone (410 cleanup).

## Resend

Verify `everas.it` (or send from `fit.everas.it` if added) in Resend DNS, then set `EMAIL_FROM` and `RESEND_API_KEY`.
