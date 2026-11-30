import { Resend } from "resend";

type EmailConfig = {
  apiKey: string;
  from: string;
  to: string;
};

/**
 * Lê a configuração no momento do envio, não no carregamento do módulo:
 * o build não tem as variáveis e o construtor do Resend lança erro sem chave.
 * Nenhum endereço fica fixo no código; o destinatário vem de CONTACT_TO_EMAIL.
 */
function readConfig(): EmailConfig {
  const apiKey = process.env.RESEND_API_KEY;
  const fromName = process.env.EMAIL_FROM_NAME;
  const fromEmail = process.env.EMAIL_FROM_EMAIL;
  const to = process.env.CONTACT_TO_EMAIL;

  if (!apiKey || !fromName || !fromEmail || !to) {
    throw new Error("Configuração de e-mail incompleta.");
  }

  return { apiKey, from: `${fromName} <${fromEmail}>`, to };
}

type ContactMessage = {
  email: string;
  message: string;
  /** Opcional no formulário. */
  name?: string;
};

export async function sendEmail({ email, message, name }: ContactMessage) {
  const config = readConfig();
  const resend = new Resend(config.apiKey);
  const sender = name ? `${name} <${email}>` : email;

  // O SDK devolve { data, error } em vez de lançar quando a API recusa o envio.
  const { error } = await resend.emails.send({
    from: config.from,
    to: config.to,
    subject: `Novo contato via portfólio (${sender})`,
    text: name ? `Nome: ${name}\nE-mail: ${email}\n\n${message}` : message,
    replyTo: email,
  });

  if (error) {
    throw new Error(error.message);
  }

  return true;
}
