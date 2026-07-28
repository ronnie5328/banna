"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { TAIWAN_DISTRICTS } from "@/lib/taiwan-districts";

interface CityDistrictFilterProps {
  city?: string;
  district?: string;
  basePath?: string;
}

export default function CityDistrictFilter({
  city = "",
  district = "",
  basePath = "/search",
}: CityDistrictFilterProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const districts = TAIWAN_DISTRICTS.find((c) => c.city === city)?.districts ?? [];

  function navigate(nextCity: string, nextDistrict: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (nextCity) {
      params.set("city", nextCity);
    } else {
      params.delete("city");
    }
    if (nextDistrict) {
      params.set("district", nextDistrict);
    } else {
      params.delete("district");
    }
    params.delete("page");
    const qs = params.toString();
    router.push(`${basePath}${qs ? `?${qs}` : ""}`);
  }

  const selectClass =
    "px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-700 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed";

  return (
    <div className="flex flex-wrap gap-2">
      <div>
        <label htmlFor="city-select" className="sr-only">
          縣市
        </label>
        <select
          id="city-select"
          value={city}
          onChange={(e) => navigate(e.target.value, "")}
          className={selectClass}
        >
          <option value="">全部縣市</option>
          {TAIWAN_DISTRICTS.map((c) => (
            <option key={c.city} value={c.city}>
              {c.city}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="district-select" className="sr-only">
          鄉鎮市區
        </label>
        <select
          id="district-select"
          value={district}
          onChange={(e) => navigate(city, e.target.value)}
          disabled={!city}
          className={selectClass}
        >
          <option value="">{city ? "全部鄉鎮市區" : "請先選縣市"}</option>
          {districts.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
