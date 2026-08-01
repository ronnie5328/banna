import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import AddressComparison from "@/components/AddressComparison";
import GoogleMap from "@/components/GoogleMap";
import EmailSubscribe from "@/components/EmailSubscribe";
import { getStoreById } from "@/lib/queries";
import { CATEGORY_EMOJI, CATEGORY_MAP } from "@/lib/constants";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const store = await getStoreById(id);

  if (!store) {
    return { title: "找不到此店家 — Banna" };
  }

  const title = `${store.name} 搬遷資訊 — Banna`;
  const description =
    store.description ??
    `${store.name}已搬遷至${store.new_address}，查看完整搬遷資訊與地圖。`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}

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

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: store.name,
    address: {
      "@type": "PostalAddress",
      streetAddress: store.new_address,
      addressCountry: "TW",
    },
    ...(store.phone ? { telephone: store.phone } : {}),
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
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
