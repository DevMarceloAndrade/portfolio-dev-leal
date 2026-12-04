import type { MetadataRoute } from "next";
import { buildManifest } from "@/lib/manifest";

/* Manifest do PT (/manifest.webmanifest); o do EN fica em /en/manifest.webmanifest. Ver src/lib/manifest.ts. */
export default function manifest(): MetadataRoute.Manifest {
  return buildManifest("pt");
}
