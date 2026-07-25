interface AddressComparisonProps {
  oldAddress: string;
  newAddress: string;
}

export default function AddressComparison({
  oldAddress,
  newAddress,
}: AddressComparisonProps) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-5">地址對比</h2>

        <div className="relative">
          {/* 舊址 */}
          <div className="flex gap-4 p-4 rounded-xl bg-red-50/60 border border-red-100">
            <div className="shrink-0 w-10 h-10 flex items-center justify-center rounded-full bg-red-100 text-red-500 font-bold text-sm">
              舊
            </div>
            <div>
              <p className="text-xs font-medium text-red-400 mb-1">舊地址</p>
              <p className="text-gray-700 leading-relaxed">{oldAddress}</p>
            </div>
          </div>

          {/* 箭頭 */}
          <div className="flex justify-center my-3">
            <div className="w-10 h-10 flex items-center justify-center rounded-full bg-primary/10">
              <svg
                className="w-5 h-5 text-primary"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v3.586L7.707 9.293a1 1 0 00-1.414 1.414l3 3a1 1 0 001.414 0l3-3a1 1 0 00-1.414-1.414L11 10.586V7z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
          </div>

          {/* 新址 */}
          <div className="flex gap-4 p-4 rounded-xl bg-primary/5 border border-primary/20">
            <div className="shrink-0 w-10 h-10 flex items-center justify-center rounded-full bg-primary/15 text-primary font-bold text-sm">
              新
            </div>
            <div>
              <p className="text-xs font-medium text-primary mb-1">新地址</p>
              <p className="text-gray-900 font-medium leading-relaxed">
                {newAddress}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
