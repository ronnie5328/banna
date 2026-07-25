import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-md mx-auto px-4 py-24 text-center">
      <div className="text-6xl mb-4">🏪</div>
      <h1 className="text-2xl font-bold text-gray-900 mb-2">找不到此店家</h1>
      <p className="text-gray-500 mb-6">該店家可能不存在或已被移除。</p>
      <Link
        href="/"
        className="inline-block px-6 py-2.5 bg-primary text-white font-medium rounded-xl hover:bg-primary-dark transition-colors"
      >
        回到首頁
      </Link>
    </div>
  );
}
