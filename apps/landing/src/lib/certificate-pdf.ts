import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const NAME_START_SIZE_PT = 120;
const NAME_MIN_SIZE_PT = 72;
const BUILD_CITY_SIZE_RATIO = 0.045;
const BUILD_CITY_MIN_SIZE_PT = 44;
const NAME_MAX_WIDTH_RATIO = 0.75;
const NAME_GREY = 0.12;
const NAME_BUILD_CITY_BLUE = rgb(26 / 255, 115 / 255, 232 / 255);
const BUILD_CITY_FONT_URL = "/fonts/Poppins-Medium.ttf";
const isBuildCityHackathon = (eventTitle?: string) => /build\s*city/i.test(eventTitle ?? "");

const isPng = (bytes: Uint8Array) => bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;

async function embedBuildCityFont(pdf: PDFDocument) {
  const { default: fontkit } = await import("@pdf-lib/fontkit");
  pdf.registerFontkit(fontkit);
  const response = await fetch(BUILD_CITY_FONT_URL);
  if (!response.ok) {
    throw new Error(`Failed to load certificate font (${response.status})`);
  }
  return pdf.embedFont(await response.arrayBuffer());
}

async function loadTemplate(templateUrl: string) {
  const response = await fetch(templateUrl);
  if (!response.ok) {
    throw new Error(`Failed to load certificate template (${response.status})`);
  }
  return new Uint8Array(await response.arrayBuffer());
}

// Puts the attendee's name across the middle of the event's certificate image.
export async function buildCertificatePdf(templateUrl: string, name: string, eventTitle?: string): Promise<Blob> {
  const templateBytes = await loadTemplate(templateUrl);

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

  const bytes = await pdf.save();
  return new Blob([bytes.slice().buffer], { type: "application/pdf" });
}
