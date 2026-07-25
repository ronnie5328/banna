import { Suspense } from "react";
import SearchBox from "@/components/SearchBox";
import CategoryFilter from "@/components/CategoryFilter";
import StoreList from "@/components/StoreList";
import { searchStores } from "@/lib/queries";
import type { StoreCategory } from "@/lib/types";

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
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const params = await searchParams;
  const query = params.q ?? "";
  const category = (params.category as StoreCategory | undefined) ?? "all";

  const stores = await searchStores(query, category);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">搜尋結果</h1>

      <Suspense fallback={<div className="h-24 animate-pulse bg-gray-100 rounded-2xl" />}>
        <SearchFilters query={query} category={category} />
      </Suspense>

      <div className="mt-8">
        <p className="text-sm text-gray-500 mb-4">
          {query ? (
            <>
              搜尋「<span className="font-medium text-gray-700">{query}</span>」
              共找到 <span className="font-medium text-primary">{stores.length}</span> 筆結果
            </>
          ) : (
            <>
              共 <span className="font-medium text-primary">{stores.length}</span> 筆搬遷記錄
            </>
          )}
        </p>
        <StoreList stores={stores} />
      </div>
    </div>
  );
}
