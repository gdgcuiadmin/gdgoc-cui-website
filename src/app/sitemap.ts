import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/links";

const ROUTES = ["", "/team", "/hackathon", "/certificates", "/contact", "/terms", "/privacy"];

export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.map((route) => ({ url: `${SITE_URL}${route}` }));
}
