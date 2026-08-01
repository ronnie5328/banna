import type { MetadataRoute } from "next";
import { getAllStoreIds } from "@/lib/queries";

export const revalidate = 3600; // 每小時重新產生一次，讓新上架的店家能反映在 sitemap 中

const BASE_URL = "https://www.banna.tw";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: BASE_URL, changeFrequency: "daily", priority: 1 },
    { url: `${BASE_URL}/search`, changeFrequency: "daily", priority: 0.8 },
    { url: `${BASE_URL}/report`, changeFrequency: "monthly", priority: 0.5 },
  ];

  const stores = await getAllStoreIds();
  const storeRoutes: MetadataRoute.Sitemap = stores.map((store) => ({
    url: `${BASE_URL}/store/${store.id}`,
    lastModified: store.updated_at,
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  return [...staticRoutes, ...storeRoutes];
}
