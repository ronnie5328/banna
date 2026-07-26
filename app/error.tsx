"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="max-w-md mx-auto px-4 py-24 text-center">
      <div className="text-6xl mb-4">⚠️</div>
      <h1 className="text-2xl font-bold text-gray-900 mb-2">發生錯誤</h1>
      <p className="text-gray-500 mb-6">頁面載入失敗，請稍後再試一次。</p>
      <button
        onClick={reset}
        className="inline-block px-6 py-2.5 bg-primary text-white font-medium rounded-xl hover:bg-primary-dark transition-colors"
      >
        重新載入
      </button>
    </div>
  );
}
