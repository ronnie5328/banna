import Link from "next/link";

export default function Footer() {
  return (
    <footer className="bg-gray-50 border-t border-gray-100 mt-auto">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center sm:text-left">
            <p className="font-bold text-primary text-lg">Banna</p>
            <p className="text-sm text-gray-500 mt-1">搬哪？一查就知道！</p>
          </div>
          <div className="flex gap-6 text-sm text-gray-500">
            <Link href="/search" className="hover:text-primary transition-colors">
              搜尋店家
            </Link>
            <Link href="/report" className="hover:text-primary transition-colors">
              回報搬遷
            </Link>
          </div>
        </div>
        <p className="text-center text-xs text-gray-400 mt-6">
          © {new Date().getFullYear()} Banna 店家搬遷查詢平台
        </p>
      </div>
    </footer>
  );
}
