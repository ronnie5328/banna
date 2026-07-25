import Link from "next/link";
import { CATEGORY_EMOJI, CATEGORY_MAP } from "@/lib/constants";
import type { Store } from "@/lib/types";

function formatDate(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();
  const diffDays = Math.floor(
    (now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24)
  );
  if (diffDays === 0) return "今天";
  if (diffDays === 1) return "昨天";
  if (diffDays < 7) return `${diffDays} 天前`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} 週前`;
  return date.toLocaleDateString("zh-TW", { month: "short", day: "numeric" });
}

export default function StoreCard({ store }: { store: Store }) {
  return (
    <Link
      href={`/store/${store.id}`}
      className="group block bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg hover:border-primary/20 transition-all duration-200 overflow-hidden"
    >
      <div className="p-5">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xl shrink-0">
              {CATEGORY_EMOJI[store.category]}
            </span>
            <h3 className="font-bold text-gray-900 group-hover:text-primary transition-colors truncate">
              {store.name}
            </h3>
          </div>
          <span className="shrink-0 text-xs font-medium text-accent bg-accent/10 px-2 py-1 rounded-full">
            {CATEGORY_MAP[store.category]}
          </span>
        </div>

        <div className="space-y-2 text-sm">
          <div className="flex items-start gap-2">
            <span className="shrink-0 mt-0.5 w-5 h-5 flex items-center justify-center rounded-full bg-red-50 text-red-400 text-xs">
              舊
            </span>
            <p className="text-gray-500 line-clamp-1">{store.old_address}</p>
          </div>
          <div className="flex items-center justify-center">
            <svg className="w-4 h-4 text-primary" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v3.586L7.707 9.293a1 1 0 00-1.414 1.414l3 3a1 1 0 001.414 0l3-3a1 1 0 00-1.414-1.414L11 10.586V7z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          <div className="flex items-start gap-2">
            <span className="shrink-0 mt-0.5 w-5 h-5 flex items-center justify-center rounded-full bg-primary/10 text-primary text-xs">
              新
            </span>
            <p className="text-gray-800 font-medium line-clamp-1">
              {store.new_address}
            </p>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-gray-50 flex items-center justify-between">
          <span className="text-xs text-gray-400">
            {formatDate(store.relocated_at)} 搬遷
          </span>
          <span className="text-xs text-primary font-medium group-hover:underline">
            查看詳情 →
          </span>
        </div>
      </div>
    </Link>
  );
}
