import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

// Draws an attendee's certificate. Runs in the browser (the public download) and on the server
// (campaign attachments), so it takes bytes and leaves fetching the template and font to the caller.

const NAME_START_SIZE_PT = 120;
const NAME_MIN_SIZE_PT = 72;
const BUILD_CITY_SIZE_RATIO = 0.045;
const BUILD_CITY_MIN_SIZE_PT = 44;
const NAME_MAX_WIDTH_RATIO = 0.75;
const NAME_GREY = 0.12;
const NAME_BUILD_CITY_BLUE = rgb(26 / 255, 115 / 255, 232 / 255);

/** Where the browser loads the Build City font from; the server reads the same file from public/. */
export const BUILD_CITY_FONT_PATH = "/fonts/Poppins-Medium.ttf";

const isBuildCityHackathon = (eventTitle?: string) => /build\s*city/i.test(eventTitle ?? "");

const isPng = (bytes: Uint8Array) =>
  bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;

export const certificateFileName = (name: string) =>
  `certificate-${name.trim().replace(/\s+/g, "-").toLowerCase()}.pdf`;

export interface CertificateInput {
  /** The event's certificate image, PNG or JPEG. */
  template: Uint8Array;
  name: string;
  eventTitle?: string;
  /** Loads Poppins Medium; only called for the Build City hackathon. */
  loadFont: () => Promise<ArrayBuffer | Uint8Array>;
}

// Puts the attendee's name across the middle of the event's certificate image.
export async function buildCertificatePdf({
  template,
  name,
  eventTitle,
  loadFont,
}: CertificateInput): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const image = isPng(template) ? await pdf.embedPng(template) : await pdf.embedJpg(template);
  const { width, height } = image;
  const page = pdf.addPage([width, height]);
  page.drawImage(image, { x: 0, y: 0, width, height });

  const buildCity = isBuildCityHackathon(eventTitle);
  let font;
  if (buildCity) {
    const { default: fontkit } = await import("@pdf-lib/fontkit");
    pdf.registerFontkit(fontkit);
    font = await pdf.embedFont(await loadFont());
  } else {
    font = await pdf.embedFont(StandardFonts.TimesRomanBold);
  }
  const startSize = buildCity ? Math.round(width * BUILD_CITY_SIZE_RATIO) : NAME_START_SIZE_PT;
  const minSize = buildCity ? BUILD_CITY_MIN_SIZE_PT : NAME_MIN_SIZE_PT;
  const maxWidth = width * NAME_MAX_WIDTH_RATIO;
  const naturalWidth = font.widthOfTextAtSize(name, startSize);
  const fontSize =
    naturalWidth > maxWidth
      ? Math.max(minSize, Math.floor((maxWidth / naturalWidth) * startSize))
      : startSize;
  page.drawText(name, {
    x: (width - font.widthOfTextAtSize(name, fontSize)) / 2,
    y: height / 2 - font.heightAtSize(fontSize) / 2,
    size: fontSize,
    font,
    color: buildCity ? NAME_BUILD_CITY_BLUE : rgb(NAME_GREY, NAME_GREY, NAME_GREY),
  });

  return pdf.save();
}
