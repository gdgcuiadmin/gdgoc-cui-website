import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";

import {
  BUILD_CITY_FONT_PATH,
  buildCertificatePdf,
  certificateFileName,
} from "@/lib/certificate-pdf";
import type { Attachment } from "@/lib/mail";

import { localUploadFile } from "./storage";

// Builds certificate PDFs on the server, to attach to campaign emails. It's the same drawing as the
// public certificates page's download, so attendees get the identical file either way.

// next.config.ts traces this file into the admin email routes, which send campaigns.
const FONT_FILE = path.join(process.cwd(), "public", BUILD_CITY_FONT_PATH);

let font: Promise<Buffer> | undefined;
function loadFont() {
  font ??= readFile(FONT_FILE);
  font.catch(() => (font = undefined));
  return font;
}

// A campaign sends one email a second with the same template, so keep the last few in memory.
const templates = new Map<string, Promise<Uint8Array>>();
const MAX_TEMPLATES = 4;

async function readTemplate(templateUrl: string): Promise<Uint8Array> {
  const local = localUploadFile(templateUrl);
  if (local) return new Uint8Array(await readFile(local));
  if (!templateUrl.startsWith("https://"))
    throw new Error("The certificate template isn't a stored image.");
  const response = await fetch(templateUrl);
  if (!response.ok) throw new Error(`The certificate template didn't load (${response.status}).`);
  return new Uint8Array(await response.arrayBuffer());
}

function loadTemplate(templateUrl: string) {
  let template = templates.get(templateUrl);
  if (!template) {
    template = readTemplate(templateUrl);
    template.catch(() => templates.delete(templateUrl));
    templates.set(templateUrl, template);
    if (templates.size > MAX_TEMPLATES) templates.delete(templates.keys().next().value!);
  }
  return template;
}

export interface CertificateSource {
  templateUrl: string;
  eventTitle: string;
}

/** The attendee's certificate as an email attachment. */
export async function certificateAttachment(
  source: CertificateSource,
  name: string,
): Promise<Attachment> {
  const pdf = await buildCertificatePdf({
    template: await loadTemplate(source.templateUrl),
    name,
    eventTitle: source.eventTitle,
    loadFont,
  });
  return {
    filename: certificateFileName(name),
    contentType: "application/pdf",
    contentBase64: Buffer.from(pdf).toString("base64"),
  };
}
