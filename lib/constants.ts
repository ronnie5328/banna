import type { StoreCategory } from "./types";

export const CATEGORIES: {
  value: StoreCategory | "all";
  label: string;
  emoji: string;
}[] = [
  { value: "all", label: "全部", emoji: "🏪" },
  { value: "restaurant", label: "餐廳", emoji: "🍽️" },
  { value: "cafe", label: "咖啡廳", emoji: "☕" },
  { value: "bubble_tea", label: "手搖飲", emoji: "🧋" },
  { value: "bookstore", label: "書店", emoji: "📚" },
  { value: "bakery", label: "烘焙甜點", emoji: "🍰" },
  { value: "breakfast", label: "早餐店", emoji: "🥪" },
  { value: "bar", label: "酒吧", emoji: "🍺" },
  { value: "convenience_store", label: "便利商店", emoji: "🏬" },
  { value: "supermarket", label: "超市", emoji: "🛒" },
  { value: "clothing", label: "服飾店", emoji: "👕" },
  { value: "beauty", label: "美容美髮", emoji: "💇" },
  { value: "pharmacy", label: "藥局", emoji: "💊" },
  { value: "hardware", label: "五金行", emoji: "🔧" },
  { value: "pet_store", label: "寵物店", emoji: "🐾" },
  { value: "other", label: "其他", emoji: "🏷️" },
];

export const CATEGORY_MAP: Record<StoreCategory, string> = {
  restaurant: "餐廳",
  cafe: "咖啡廳",
  bubble_tea: "手搖飲",
  bookstore: "書店",
  bakery: "烘焙甜點",
  breakfast: "早餐店",
  bar: "酒吧",
  convenience_store: "便利商店",
  supermarket: "超市",
  clothing: "服飾店",
  beauty: "美容美髮",
  pharmacy: "藥局",
  hardware: "五金行",
  pet_store: "寵物店",
  other: "其他",
};

export const CATEGORY_EMOJI: Record<StoreCategory, string> = {
  restaurant: "🍽️",
  cafe: "☕",
  bubble_tea: "🧋",
  bookstore: "📚",
  bakery: "🍰",
  breakfast: "🥪",
  bar: "🍺",
  convenience_store: "🏬",
  supermarket: "🛒",
  clothing: "👕",
  beauty: "💇",
  pharmacy: "💊",
  hardware: "🔧",
  pet_store: "🐾",
  other: "🏷️",
};
