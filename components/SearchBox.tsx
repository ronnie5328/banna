"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

interface SearchBoxProps {
  defaultValue?: string;
  size?: "default" | "large";
  autoFocus?: boolean;
}

export default function SearchBox({
  defaultValue = "",
  size = "default",
  autoFocus = false,
}: SearchBoxProps) {
  const [query, setQuery] = useState(defaultValue);
  const router = useRouter();
  const searchParams = useSearchParams();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
    if (query.trim()) {
      params.set("q", query.trim());
    } else {
      params.delete("q");
    }
    params.delete("page");
    router.push(`/search?${params.toString()}`);
  }

  const isLarge = size === "large";

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <div
        className={`relative flex items-center bg-white rounded-2xl shadow-lg border border-gray-100 transition-shadow focus-within:shadow-xl focus-within:border-primary/30 ${
          isLarge ? "h-16" : "h-12"
        }`}
      >
        <svg
          aria-hidden="true"
          className={`absolute left-4 text-gray-400 ${isLarge ? "w-6 h-6" : "w-5 h-5"}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
        <label htmlFor="store-search" className="sr-only">
          搜尋店家名稱或地址
        </label>
        <input
          id="store-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜尋店家名稱或地址..."
          autoFocus={autoFocus}
          className={`w-full bg-transparent outline-none text-gray-800 placeholder:text-gray-400 ${
            isLarge ? "pl-14 pr-32 text-lg" : "pl-12 pr-24 text-base"
          }`}
        />
        <button
          type="submit"
          className={`absolute right-2 font-medium text-white bg-primary hover:bg-primary-dark rounded-xl transition-colors ${
            isLarge ? "px-6 py-2.5 text-base" : "px-4 py-1.5 text-sm"
          }`}
        >
          搜尋
        </button>
      </div>
    </form>
  );
}
