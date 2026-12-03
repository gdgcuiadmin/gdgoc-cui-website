import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const NAME_START_SIZE_PT = 120;
const NAME_MIN_SIZE_PT = 72;
const BUILD_CITY_SIZE_RATIO = 0.045;
const BUILD_CITY_MIN_SIZE_PT = 44;
const NAME_MAX_WIDTH_RATIO = 0.75;
const NAME_GREY = 0.12;
const NAME_BUILD_CITY_BLUE = rgb(26 / 255, 115 / 255, 232 / 255);
// Bundlers (Vite, Next) emit the font as a static asset and rewrite this to its URL.
const BUILD_CITY_FONT_URL = new URL("../fonts/Poppins-Medium.ttf", import.meta.url);
const isBuildCityHackathon = (eventTitle?: string) => /build\s*city/i.test(eventTitle ?? "");

const isPng = (bytes: Uint8Array) => bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;

let buildCityFont: Promise<ArrayBuffer> | undefined;

// Fetched once per page; a failed fetch is retried on the next certificate.
function loadBuildCityFont() {
  buildCityFont ??= fetch(BUILD_CITY_FONT_URL).then((response) => {
    if (!response.ok) throw new Error(`Failed to load certificate font (${response.status})`);
    return response.arrayBuffer();
  });
  buildCityFont.catch(() => (buildCityFont = undefined));
  return buildCityFont;
}

async function embedBuildCityFont(pdf: PDFDocument) {
  const { default: fontkit } = await import("@pdf-lib/fontkit");
  pdf.registerFontkit(fontkit);
  return pdf.embedFont(await loadBuildCityFont());
}

export const certificateFileName = (name: string) =>
  `certificate-${name.trim().replace(/\s+/g, "-").toLowerCase()}.pdf`;

// Puts the attendee's name across the middle of the event's certificate image.
export async function buildCertificatePdf(templateBase64: string, name: string, eventTitle?: string): Promise<Uint8Array> {
  const base64 = templateBase64.includes(",") ? (templateBase64.split(",")[1] ?? "") : templateBase64;
  const templateBytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));

  const pdf = await PDFDocument.create();
  const image = isPng(templateBytes) ? await pdf.embedPng(templateBytes) : await pdf.embedJpg(templateBytes);
  const { width, height } = image;
  const page = pdf.addPage([width, height]);
  page.drawImage(image, { x: 0, y: 0, width, height });

  const buildCity = isBuildCityHackathon(eventTitle);
  const font = buildCity ? await embedBuildCityFont(pdf) : await pdf.embedFont(StandardFonts.TimesRomanBold);
  const startSize = buildCity ? Math.round(width * BUILD_CITY_SIZE_RATIO) : NAME_START_SIZE_PT;
  const minSize = buildCity ? BUILD_CITY_MIN_SIZE_PT : NAME_MIN_SIZE_PT;
  const maxWidth = width * NAME_MAX_WIDTH_RATIO;
  const naturalWidth = font.widthOfTextAtSize(name, startSize);
  const fontSize =
    naturalWidth > maxWidth ? Math.max(minSize, Math.floor((maxWidth / naturalWidth) * startSize)) : startSize;
  page.drawText(name, {
    x: (width - font.widthOfTextAtSize(name, fontSize)) / 2,
    y: height / 2 - font.heightAtSize(fontSize) / 2,
    size: fontSize,
    font,
    color: buildCity ? NAME_BUILD_CITY_BLUE : rgb(NAME_GREY, NAME_GREY, NAME_GREY),
  });

  return pdf.save();
}
