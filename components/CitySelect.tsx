"use client";

import { useRouter } from "next/navigation";
import { TAIWAN_DISTRICTS } from "@/lib/taiwan-districts";

export default function CitySelect() {
  const router = useRouter();

  function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const city = e.target.value;
    if (!city) return;
    router.push(`/search?city=${encodeURIComponent(city)}`);
  }

  return (
    <div>
      <label htmlFor="homepage-city-select" className="sr-only">
        依縣市搜尋
      </label>
      <select
        id="homepage-city-select"
        defaultValue=""
        onChange={handleChange}
        className="px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-700 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
      >
        <option value="" disabled>
          選擇縣市
        </option>
        {TAIWAN_DISTRICTS.map((c) => (
          <option key={c.city} value={c.city}>
            {c.city}
          </option>
        ))}
      </select>
    </div>
  );
}
