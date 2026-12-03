import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com", pathname: "/**" }],
  },
  experimental: {
    // Needed for 404s now that the public site and /admin have separate root layouts.
    globalNotFound: true,
  },
};

export default nextConfig;
