import type { NextConfig } from "next";

import { DEVICE_SIZES, IMAGE_SIZES } from "./src/lib/images";

const nextConfig: NextConfig = {
  images: {
    // Uploads live in Vercel Blob, or under /uploads/ locally (local paths need no pattern).
    remotePatterns: [
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com", pathname: "/**" },
    ],
    deviceSizes: DEVICE_SIZES,
    imageSizes: IMAGE_SIZES,
  },
  // Campaign emails attach certificates built on the server, which reads this font from disk.
  outputFileTracingIncludes: {
    "/admin/email/**": ["./public/fonts/Poppins-Medium.ttf"],
  },
  experimental: {
    // Needed for 404s now that the public site and /admin have separate root layouts.
    globalNotFound: true,
  },
};

export default nextConfig;
