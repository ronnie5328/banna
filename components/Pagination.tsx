import Link from "next/link";

interface PaginationProps {
  page: number;
  totalPages: number;
  buildHref: (page: number) => string;
}

export default function Pagination({ page, totalPages, buildHref }: PaginationProps) {
  if (totalPages <= 1) return null;

  const prevDisabled = page <= 1;
  const nextDisabled = page >= totalPages;

  const linkClass = (disabled: boolean) =>
    `px-4 py-2 rounded-xl text-sm font-medium border transition-colors ${
      disabled
        ? "pointer-events-none opacity-40 border-gray-200 text-gray-400"
        : "border-gray-200 text-gray-600 hover:border-primary/40 hover:text-primary"
    }`;

  return (
    <nav aria-label="分頁導覽" className="flex items-center justify-center gap-2 mt-8">
      <Link
        href={buildHref(page - 1)}
        aria-disabled={prevDisabled}
        tabIndex={prevDisabled ? -1 : undefined}
        className={linkClass(prevDisabled)}
      >
        上一頁
      </Link>
      <span className="text-sm text-gray-500 px-2">
        第 {page} / {totalPages} 頁
      </span>
      <Link
        href={buildHref(page + 1)}
        aria-disabled={nextDisabled}
        tabIndex={nextDisabled ? -1 : undefined}
        className={linkClass(nextDisabled)}
      >
        下一頁
      </Link>
    </nav>
  );
}
