import { notFound } from "next/navigation";
import Link from "next/link";
import AddressComparison from "@/components/AddressComparison";
import GoogleMap from "@/components/GoogleMap";
import EmailSubscribe from "@/components/EmailSubscribe";
import { getStoreById } from "@/lib/queries";
import { CATEGORY_EMOJI, CATEGORY_MAP } from "@/lib/constants";

export default async function StoreDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const store = await getStoreById(id);

  if (!store) notFound();

  const relocatedDate = new Date(store.relocated_at).toLocaleDateString("zh-TW", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* 麵包屑 */}
      <nav className="text-sm text-gray-400 mb-6">
        <Link href="/" className="hover:text-primary transition-colors">
          首頁
        </Link>
        <span className="mx-2">/</span>
        <Link href="/search" className="hover:text-primary transition-colors">
          搜尋
        </Link>
        <span className="mx-2">/</span>
        <span className="text-gray-600">{store.name}</span>
      </nav>

      {/* 標題 */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <span className="text-3xl">{CATEGORY_EMOJI[store.category]}</span>
          <h1 className="text-3xl font-bold text-gray-900">{store.name}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-accent/10 text-accent font-medium">
            {CATEGORY_MAP[store.category]}
          </span>
          <span className="text-gray-400">搬遷日期：{relocatedDate}</span>
          {store.phone && (
            <a
              href={`tel:${store.phone}`}
              className="text-gray-500 hover:text-primary transition-colors"
            >
              📞 {store.phone}
            </a>
          )}
        </div>
        {store.description && (
          <p className="mt-4 text-gray-600 leading-relaxed">{store.description}</p>
        )}
      </div>

      {/* 地址對比 + 地圖 */}
      <div className="space-y-6">
        <AddressComparison
          oldAddress={store.old_address}
          newAddress={store.new_address}
        />

        <GoogleMap address={store.new_address} label="新址位置" />

        <EmailSubscribe storeId={store.id} storeName={store.name} />
      </div>
    </div>
  );
}
