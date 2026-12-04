import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/i18n";

/*
 * Tudo aberto, inclusive para os rastreadores de IA (GPTBot, ClaudeBot, Google-Extended…):
 * o site fala de trabalho com agentes e tem um /llms.txt para eles. Fora só a API.
 * Sem `host`: é diretiva só do Yandex; o canonical já diz o domínio.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: "/api/" }],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
