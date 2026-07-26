import { Suspense } from "react";
import type { Metadata } from "next";
import SearchBox from "@/components/SearchBox";
import CategoryFilter from "@/components/CategoryFilter";
import StoreList from "@/components/StoreList";
import Pagination from "@/components/Pagination";
import { searchStores } from "@/lib/queries";
import { CATEGORY_MAP } from "@/lib/constants";
import type { StoreCategory } from "@/lib/types";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
}): Promise<Metadata> {
  const params = await searchParams;
  const query = params.q?.trim();
  const category = params.category as StoreCategory | undefined;
  const categoryLabel = category ? CATEGORY_MAP[category] : undefined;

  const parts = [query && `「${query}」`, categoryLabel].filter(Boolean);
  const title = parts.length
    ? `搜尋：${parts.join(" ")} — Banna`
    : "搜尋店家搬遷資訊 — Banna";
  const description = parts.length
    ? `查看${parts.join(" ")}的店家搬遷搜尋結果。`
    : "搜尋餐廳、咖啡廳、手搖飲、書店的最新搬遷資訊。";

  return { title, description };
}

function SearchFilters({
  query,
  category,
}: {
  query: string;
  category: StoreCategory | "all";
}) {
  return (
    <div className="space-y-4">
      <SearchBox defaultValue={query} />
      <CategoryFilter active={category} basePath="/search" />
    </div>
  );
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
}) {
  const params = await searchParams;
  const query = params.q ?? "";
  const category = (params.category as StoreCategory | undefined) ?? "all";
  const requestedPage = Math.max(1, Number(params.page) || 1);

  const {
    data: stores,
    error: hasError,
    count,
    page,
    pageSize,
  } = await searchStores(query, category, requestedPage);
  const totalPages = Math.max(1, Math.ceil(count / pageSize));

  function buildHref(targetPage: number) {
    const sp = new URLSearchParams();
    if (query) sp.set("q", query);
    if (category !== "all") sp.set("category", category);
    if (targetPage > 1) sp.set("page", String(targetPage));
    const qs = sp.toString();
    return `/search${qs ? `?${qs}` : ""}`;
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">搜尋結果</h1>

      <Suspense fallback={<div className="h-24 animate-pulse bg-gray-100 rounded-2xl" />}>
        <SearchFilters query={query} category={category} />
      </Suspense>

      <div className="mt-8">
        {!hasError && (
          <p className="text-sm text-gray-500 mb-4">
            {query ? (
              <>
                搜尋「<span className="font-medium text-gray-700">{query}</span>」
                共找到 <span className="font-medium text-primary">{count}</span> 筆結果
              </>
            ) : (
              <>
                共 <span className="font-medium text-primary">{count}</span> 筆搬遷記錄
              </>
            )}
          </p>
        )}
        <StoreList stores={stores} error={hasError} />
        {!hasError && <Pagination page={page} totalPages={totalPages} buildHref={buildHref} />}
      </div>
    </div>
  );
}
