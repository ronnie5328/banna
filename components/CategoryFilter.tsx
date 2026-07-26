"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { CATEGORIES } from "@/lib/constants";
import type { StoreCategory } from "@/lib/types";

interface CategoryFilterProps {
  active?: StoreCategory | "all";
  basePath?: string;
}

export default function CategoryFilter({
  active = "all",
  basePath = "/",
}: CategoryFilterProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function handleClick(value: StoreCategory | "all") {
    const params = new URLSearchParams(searchParams.toString());
    if (value === "all") {
      params.delete("category");
    } else {
      params.set("category", value);
    }
    params.delete("page");
    const qs = params.toString();
    router.push(`${basePath}${qs ? `?${qs}` : ""}`);
  }

  return (
    <div role="group" aria-label="店家類別篩選" className="flex flex-wrap gap-2 justify-center">
      {CATEGORIES.map((cat) => {
        const isActive = active === cat.value;
        return (
          <button
            key={cat.value}
            onClick={() => handleClick(cat.value)}
            aria-pressed={isActive}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-all ${
              isActive
                ? "bg-primary text-white shadow-md shadow-primary/25"
                : "bg-white text-gray-600 border border-gray-200 hover:border-primary/40 hover:text-primary"
            }`}
          >
            <span aria-hidden="true">{cat.emoji}</span>
            <span>{cat.label}</span>
          </button>
        );
      })}
    </div>
  );
}
