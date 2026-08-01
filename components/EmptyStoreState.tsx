import Link from "next/link";
import EmailSubscribe from "@/components/EmailSubscribe";

export default function EmptyStoreState() {
  return (
    <div className="relative overflow-hidden bg-gradient-to-br from-primary/8 via-white to-accent/8 rounded-3xl border border-gray-100 px-6 py-14 text-center">
      <div className="relative max-w-md mx-auto flex flex-col items-center gap-4">
        <div className="text-5xl">📍</div>
        <h3 className="text-xl font-bold text-gray-900">
          我們剛上線，資料庫還是空的！
        </h3>
        <p className="text-gray-500 text-sm">
          成為第一個回報店家搬遷的人，幫助更多人找到新址
        </p>

        <div className="w-full flex flex-col sm:flex-row items-center justify-center gap-3 mt-2">
          <Link
            href="/report"
            className="w-full sm:w-auto px-6 py-3 bg-primary hover:bg-primary-dark text-white font-medium rounded-xl transition-colors"
          >
            📍 回報搬遷
          </Link>
        </div>

        <div className="w-full max-w-sm mt-4">
          <EmailSubscribe />
        </div>
      </div>
    </div>
  );
}
