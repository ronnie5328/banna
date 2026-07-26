import Link from "next/link";
import type { Store } from "@/lib/types";
import StoreCard from "./StoreCard";

export default function StoreList({
  stores,
  error = false,
}: {
  stores: Store[];
  error?: boolean;
}) {
  if (error) {
    return (
      <div className="text-center py-16">
        <div className="text-5xl mb-4">⚠️</div>
        <p className="text-gray-500 text-lg">暫時無法載入店家資料</p>
        <p className="text-gray-400 text-sm mt-2">請稍後重新整理頁面再試一次</p>
      </div>
    );
  }

  if (stores.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="text-5xl mb-4">🔍</div>
        <p className="text-gray-500 text-lg">找不到符合條件的店家</p>
        <p className="text-gray-400 text-sm mt-2 mb-4">
          試試其他關鍵字，或協助我們補充搬遷資訊
        </p>
        <Link
          href="/report"
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-primary hover:bg-primary-dark rounded-xl transition-colors"
        >
          沒有找到嗎？點此回報搬遷
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {stores.map((store) => (
        <StoreCard key={store.id} store={store} />
      ))}
    </div>
  );
}
