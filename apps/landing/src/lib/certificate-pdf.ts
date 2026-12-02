import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const NAME_START_SIZE_PT = 120;
const NAME_MIN_SIZE_PT = 72;
const NAME_MAX_WIDTH_RATIO = 0.75;
const NAME_GREY = 0.12;
const NAME_BUILD_CITY_BLUE = rgb(26 / 255, 115 / 255, 232 / 255);
const isBuildCityHackathon = (eventTitle?: string) => /build\s*city/i.test(eventTitle ?? "");

const isPng = (bytes: Uint8Array) => bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;

// Puts the attendee's name across the middle of the event's certificate image.
export async function buildCertificatePdf(templateBase64: string, name: string, eventTitle?: string): Promise<Blob> {
  const base64 = templateBase64.includes(",") ? (templateBase64.split(",")[1] ?? "") : templateBase64;
  const templateBytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));

  const pdf = await PDFDocument.create();
  const image = isPng(templateBytes) ? await pdf.embedPng(templateBytes) : await pdf.embedJpg(templateBytes);
  const { width, height } = image;
  const page = pdf.addPage([width, height]);
  page.drawImage(image, { x: 0, y: 0, width, height });

  const font = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const maxWidth = width * NAME_MAX_WIDTH_RATIO;
  const naturalWidth = font.widthOfTextAtSize(name, NAME_START_SIZE_PT);
  const fontSize =
    naturalWidth > maxWidth ? Math.max(NAME_MIN_SIZE_PT, Math.floor((maxWidth / naturalWidth) * NAME_START_SIZE_PT)) : NAME_START_SIZE_PT;
  page.drawText(name, {
    x: (width - font.widthOfTextAtSize(name, fontSize)) / 2,
    y: height / 2 - font.heightAtSize(fontSize) / 2,
    size: fontSize,
    font,
    color: isBuildCityHackathon(eventTitle) ? NAME_BUILD_CITY_BLUE : rgb(NAME_GREY, NAME_GREY, NAME_GREY),
  });

  const bytes = await pdf.save();
  return new Blob([bytes.slice().buffer], { type: "application/pdf" });
}
