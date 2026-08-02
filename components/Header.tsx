import Link from "next/link";
import Image from "next/image";

export default function Header() {
  return (
    <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-100 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 group">
          <Image
            src="/banna-logo.svg"
            alt=""
            width={32}
            height={32}
            className="shrink-0"
          />
          <span className="text-2xl font-bold text-primary tracking-tight">
            Banna
          </span>
          <span className="hidden sm:inline text-sm text-gray-500 group-hover:text-primary transition-colors">
            搬遷查詢
          </span>
        </Link>

        <nav aria-label="主要導覽" className="flex items-center gap-1 sm:gap-4">
          <Link
            href="/search"
            className="px-3 py-2 text-sm text-gray-600 hover:text-primary hover:bg-primary/5 rounded-lg transition-colors"
          >
            搜尋
          </Link>
          <Link
            href="/report"
            className="px-3 py-2 text-sm font-medium text-white bg-primary hover:bg-primary-dark rounded-lg transition-colors"
          >
            回報搬遷
          </Link>
        </nav>
      </div>
    </header>
  );
}
