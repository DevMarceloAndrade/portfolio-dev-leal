import { NextResponse } from "next/server";
import { sendEmail } from "@/service/resendServices";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Limite simples por IP: 5 envios a cada 10 minutos. Vive na memória da
 * instância, então é um freio contra repetição, não uma garantia global.
 */
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
/** Teto da instância inteira na mesma janela: freia quem troca de IP a cada envio. */
const MAX_GLOBAL_PER_WINDOW = 30;
const hits = new Map<string, number[]>();
let globalHits: number[] = [];

function rateLimited(ip: string): boolean {
  const now = Date.now();
  globalHits = globalHits.filter((t) => now - t < WINDOW_MS);
  if (globalHits.length >= MAX_GLOBAL_PER_WINDOW) return true;
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  globalHits.push(now);
  if (hits.size > 5000) hits.clear();
  return false;
}

/**
 * IP do cliente, conforme quem está na frente:
 * - Vercel: x-real-ip, escrito pela plataforma;
 * - servidor próprio (SITE_ENV, deploy/): cf-connecting-ip, que a Cloudflare sobrescreve
 *   na borda. Dá para confiar porque o site só escuta em localhost, atrás do túnel.
 * Fora disso, x-real-ip e x-forwarded-for podem vir do próprio cliente: não valem.
 */
function clientIp(request: Request): string {
  const header = process.env.VERCEL_ENV
    ? "x-real-ip"
    : process.env.SITE_ENV === "production"
      ? "cf-connecting-ip"
      : null;
  return (header && request.headers.get(header)?.trim()) || "desconhecido";
}

/** Só aceita envio do próprio site: Origin, quando vem, precisa ser o mesmo host. */
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return NextResponse.json({ error: "Origem não permitida." }, { status: 403 });
  }
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return NextResponse.json({ error: "Envie JSON." }, { status: 415 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
  }
  // null, número, texto ou lista também são JSON válido: só objeto segue.
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
  }
  const body = raw as Record<string, unknown>;

  const name = typeof body.name === "string" ? body.name.replace(/[\r\n<>]+/g, " ").trim().slice(0, 100) : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const website = typeof body.website === "string" ? body.website : "";

  // Campo-isca preenchido: responde como sucesso e não envia nada.
  if (website) return NextResponse.json({ ok: true });

  if (!emailRegex.test(email) || email.length > 200 || message.length < 10 || message.length > 5000) {
    return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
  }

  if (rateLimited(clientIp(request))) {
    return NextResponse.json({ error: "Muitos envios." }, { status: 429 });
  }

  try {
    await sendEmail({ email, message, name });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Falha ao enviar e-mail." }, { status: 500 });
  }
}
