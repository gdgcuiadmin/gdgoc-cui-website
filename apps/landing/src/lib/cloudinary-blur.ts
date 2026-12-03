import "server-only";

const UPLOAD_SEGMENT = "/image/upload/";

// A tiny blurred copy as a data URL, for next/image's blur-up placeholder. Undefined if it can't be fetched.
export async function blurPlaceholder(url: string): Promise<string | undefined> {
  if (!url.includes("res.cloudinary.com") || !url.includes(UPLOAD_SEGMENT)) return undefined;
  try {
    const response = await fetch(url.replace(UPLOAD_SEGMENT, `${UPLOAD_SEGMENT}w_16,c_limit,e_blur:200,q_30,f_jpg/`), { cache: "force-cache" });
    if (!response.ok) return undefined;
    const base64 = Buffer.from(await response.arrayBuffer()).toString("base64");
    return `data:image/jpeg;base64,${base64}`;
  } catch {
    return undefined;
  }
}
