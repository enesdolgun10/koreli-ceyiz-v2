import "server-only";
import nodemailer from "nodemailer";
import type { Mail } from "./order-mail";
import { site } from "./site";

/** Mağazanın Gmail hesabıyla gönderilir. Uygulama şifresi yalnızca sunucuda, SMTP_PASSWORD içinde durur. */
function mailEnv() {
  const { SMTP_USER: user = site.email, SMTP_PASSWORD: pass, SMTP_HOST: host = "smtp.gmail.com", SMTP_PORT: port = "465" } = process.env;
  return pass ? { user, pass: pass.replace(/\s/g, ""), host, port: Number(port) } : null;
}

export const mailReady = () => mailEnv() !== null;

/** Hata varsa nedenini döndürür; e-posta gitmedi diye kayıt bozulmaz. */
export async function sendMail(to: string, mail: Mail): Promise<string | undefined> {
  const env = mailEnv();
  if (!env) return "e-posta ayarı yapılmamış";
  try {
    const transport = nodemailer.createTransport({
      host: env.host,
      port: env.port,
      secure: env.port === 465,
      auth: { user: env.user, pass: env.pass },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 12000,
    });
    await transport.sendMail({ from: { name: site.name, address: env.user }, to: { name: "", address: to }, ...mail });
  } catch (error) {
    console.error("E-posta gönderilemedi", error);
    return error instanceof Error && "code" in error && error.code === "EAUTH" ? "Gmail uygulama şifresi kabul edilmedi" : "posta sunucusuna ulaşılamadı ya da adres kabul edilmedi";
  }
}
