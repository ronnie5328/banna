import { Suspense } from "react";
import SearchBox from "@/components/SearchBox";
import CategoryFilter from "@/components/CategoryFilter";
import StoreList from "@/components/StoreList";
import { getRecentStores, searchStores } from "@/lib/queries";
import type { StoreCategory } from "@/lib/types";
import Link from "next/link";
import EmptyStoreState from "@/components/EmptyStoreState";
import CitySelect from "@/components/CitySelect";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const params = await searchParams;
  const category = (params.category as StoreCategory | undefined) ?? "all";

  const { data: stores, error: hasError } =
    category === "all"
      ? await getRecentStores(8)
      : await searchStores(undefined, category, 1, 8);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary/8 via-white to-accent/8">
        <div className="absolute inset-0 opacity-30">
          <div className="absolute top-10 left-10 w-72 h-72 bg-primary/20 rounded-full blur-3xl" />
          <div className="absolute bottom-10 right-10 w-96 h-96 bg-accent/15 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-3xl mx-auto px-4 pt-16 pb-12 text-center">
          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-3 tracking-tight">
            搬哪？一查就知道！
          </h1>
          <p className="text-gray-500 text-lg mb-8">
            快速查找您喜愛店家的最新搬遷資訊
          </p>
          <Suspense fallback={<div className="h-16 animate-pulse bg-white/60 rounded-2xl" />}>
            <SearchBox size="large" />
          </Suspense>
        </div>
      </section>

      {/* 類別篩選 */}
      <section className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Suspense fallback={<div className="h-10 animate-pulse bg-gray-100 rounded-full max-w-md mx-auto" />}>
            <CategoryFilter active={category} basePath="/" />
          </Suspense>
          <CitySelect />
        </div>
      </section>

      {/* 最近搬遷 */}
      <section className="max-w-6xl mx-auto px-4 pb-16">
        {category === "all" && stores.length === 0 && !hasError ? (
          <EmptyStoreState />
        ) : (
          <>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900">
                {category === "all" ? "最近搬遷" : "篩選結果"}
              </h2>
              <Link
                href="/search"
                className="text-sm text-primary hover:underline font-medium"
              >
                查看全部 →
              </Link>
            </div>
            <StoreList stores={stores} error={hasError} />
          </>
        )}
      </section>
    </>
  );
}
