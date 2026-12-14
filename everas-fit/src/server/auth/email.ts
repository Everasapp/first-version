/** Send OTP via Resend Free (arbitrary recipients). */

export type SendEmailResult =
  | { ok: true }
  | { ok: false; error: string; missingConfig?: boolean };

export async function sendOtpEmail(input: {
  apiKey: string | undefined;
  from: string | undefined;
  to: string;
  code: string;
}): Promise<SendEmailResult> {
  const apiKey = input.apiKey?.trim();
  if (!apiKey) {
    return {
      ok: false,
      missingConfig: true,
      error:
        "Invio email non configurato. Aggiungi il secret RESEND_API_KEY (piano gratuito Resend).",
    };
  }

  const from = (input.from?.trim() || "EverasFit <onboarding@resend.dev>").trim();

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [input.to],
      subject: "Il tuo codice EverasFit",
      text: `Il tuo codice di accesso EverasFit è: ${input.code}\n\nScade tra 10 minuti. Se non l'hai richiesto tu, ignora questa email.`,
      html: `<p>Il tuo codice di accesso <strong>EverasFit</strong> è:</p><p style="font-size:28px;letter-spacing:6px;font-weight:700">${input.code}</p><p>Scade tra 10 minuti. Se non l'hai richiesto tu, ignora questa email.</p>`,
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error("resend_send_failed", res.status, detail.slice(0, 400));
    return { ok: false, error: "Invio email non riuscito. Riprova tra poco." };
  }
  return { ok: true };
}
