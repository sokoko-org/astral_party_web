import type { MetadataRoute } from "next";
import { HERO_NAMES, SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, changeFrequency: "hourly", priority: 1 },
    { url: `${SITE_URL}/rank`, changeFrequency: "hourly", priority: 0.9 },
    ...Object.keys(HERO_NAMES).map((id) => ({
      url: `${SITE_URL}/hero/${id}`,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
  ];
}
