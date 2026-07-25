import type { Store } from "@/lib/types";
import StoreCard from "./StoreCard";

export default function StoreList({ stores }: { stores: Store[] }) {
  if (stores.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="text-5xl mb-4">🔍</div>
        <p className="text-gray-500 text-lg">找不到符合條件的店家</p>
        <p className="text-gray-400 text-sm mt-2">
          試試其他關鍵字，或{" "}
          <a href="/report" className="text-primary hover:underline">
            回報搬遷資訊
          </a>
        </p>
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
