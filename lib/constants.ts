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
];

export const CATEGORY_MAP: Record<StoreCategory, string> = {
  restaurant: "餐廳",
  cafe: "咖啡廳",
  bubble_tea: "手搖飲",
  bookstore: "書店",
};

export const CATEGORY_EMOJI: Record<StoreCategory, string> = {
  restaurant: "🍽️",
  cafe: "☕",
  bubble_tea: "🧋",
  bookstore: "📚",
};
