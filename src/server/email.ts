import "server-only";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export type QuestionEmailInput = {
  recipientEmail: string;
  politicianName: string;
  question: string;
  answerUrl: string;
};

export type QuestionVerificationEmailInput = {
  recipientEmail: string;
  politicianName: string;
  question: string;
  verificationUrl: string;
  expiresInMinutes: number;
};

export function buildQuestionVerificationEmail(input: QuestionVerificationEmailInput) {
  const subject = `Potwierdź pytanie do ${input.politicianName} — TwojParlament.pl`;
  const text = [
    `Potwierdź swoje publiczne pytanie`,
    ``,
    `Pytanie do: ${input.politicianName}`,
    ``,
    `„${input.question}”`,
    ``,
    `Kliknij link, aby potwierdzić adres e-mail i przekazać pytanie do moderacji:`,
    input.verificationUrl,
    ``,
    `Link wygasa za ${input.expiresInMinutes} minut.`,
    `Nie musisz zakładać konta.`,
    `Samo potwierdzenie nie wysyła pytania do posła — najpierw przechodzi ono moderację.`,
    ``,
    `Jeśli to nie Ty wysłałeś/wysłałaś pytanie, zignoruj tę wiadomość.`,
  ].join("\n");

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;line-height:1.6;color:#172033;max-width:640px;margin:0 auto;padding:24px">
      <p style="font-size:13px;letter-spacing:.04em;text-transform:uppercase;color:#667085;margin:0 0 8px">TwójParlament</p>
      <h1 style="font-size:24px;line-height:1.25;margin:0 0 18px">Potwierdź swoje pytanie</h1>
      <p style="margin:0 0 14px">Pytanie do <strong>${escapeHtml(input.politicianName)}</strong>:</p>
      <div style="margin:18px 0;padding:16px 18px;border-left:3px solid #b42318;background:#f8fafc;font-size:16px">
        „${escapeHtml(input.question)}”
      </div>
      <p style="margin:0 0 18px">Kliknij poniżej, aby potwierdzić adres e-mail. Dopiero wtedy pytanie trafi do moderacji.</p>
      <p style="margin:22px 0">
        <a href="${escapeHtml(input.verificationUrl)}" style="display:inline-block;background:#172033;color:#fff;text-decoration:none;padding:11px 16px;border-radius:6px;font-weight:600">Potwierdź pytanie</a>
      </p>
      <p style="font-size:13px;color:#667085;margin:0 0 8px">Link wygasa za ${input.expiresInMinutes} minut. Nie musisz zakładać konta.</p>
      <p style="font-size:13px;color:#667085;margin:0">Potwierdzenie nie wysyła pytania do posła. Najpierw przechodzi ono moderację TwojParlament.</p>
    </div>
  `.trim();

  return { subject, text, html };
}

export function buildQuestionEmail(input: QuestionEmailInput) {
  const subject = `Publiczne pytanie w TwojParlament.pl`;
  const text = [
    `Dzień dobry,`,
    ``,
    `w serwisie TwojParlament.pl opublikowano publiczne pytanie skierowane do Pana/Pani:`,
    ``,
    `„${input.question}”`,
    ``,
    `Aby odpowiedzieć, proszę użyć bezpiecznego linku:`,
    input.answerUrl,
    ``,
    `Odpowiedź zostanie opublikowana przy pytaniu w TwojParlament.pl.`,
    `Link jest przeznaczony wyłącznie do odpowiedzi na to konkretne pytanie.`,
    ``,
    `Zespół TwojParlament.pl`,
  ].join("\n");

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;line-height:1.6;color:#172033;max-width:640px;margin:0 auto;padding:24px">
      <p style="margin:0 0 16px">Dzień dobry,</p>
      <p style="margin:0 0 16px">w serwisie <strong>TwojParlament.pl</strong> opublikowano publiczne pytanie skierowane do Pana/Pani:</p>
      <div style="margin:20px 0;padding:18px 20px;border-left:4px solid #ea6a1a;background:#f8fafc;border-radius:8px;font-size:16px">
        „${escapeHtml(input.question)}”
      </div>
      <p style="margin:0 0 18px">Można odpowiedzieć bez zakładania konta. Bezpieczny link prowadzi wyłącznie do tego pytania.</p>
      <p style="margin:22px 0">
        <a href="${escapeHtml(input.answerUrl)}" style="display:inline-block;background:#ea6a1a;color:#fff;text-decoration:none;padding:12px 18px;border-radius:8px;font-weight:700">Odpowiedz na pytanie</a>
      </p>
      <p style="font-size:13px;color:#667085;margin:20px 0 0">Odpowiedź zostanie publicznie opublikowana przy pytaniu w TwojParlament.pl.</p>
    </div>
  `.trim();

  return { subject, text, html };
}

export async function sendEmailViaResend(input: {
  to: string;
  subject: string;
  text: string;
  html: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!apiKey || !from) {
    throw new Error("Brak RESEND_API_KEY lub EMAIL_FROM. Wiadomość nie została wysłana.");
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [input.to],
      subject: input.subject,
      text: input.text,
      html: input.html,
    }),
  });

  const data = (await response.json().catch(() => null)) as { id?: string; message?: string } | null;
  if (!response.ok) {
    throw new Error(data?.message || `Resend zwrócił status ${response.status}.`);
  }

  return { id: data?.id ?? null };
}
