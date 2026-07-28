export type StoreCategory =
  | "restaurant"
  | "cafe"
  | "bubble_tea"
  | "bookstore"
  | "bakery"
  | "breakfast"
  | "bar"
  | "convenience_store"
  | "supermarket"
  | "clothing"
  | "beauty"
  | "pharmacy"
  | "hardware"
  | "pet_store"
  | "other";

export type ReportStatus = "pending" | "approved" | "rejected";

export interface Store {
  id: string;
  name: string;
  category: StoreCategory;
  old_address: string;
  new_address: string;
  old_lat: number | null;
  old_lng: number | null;
  new_lat: number | null;
  new_lng: number | null;
  description: string | null;
  phone: string | null;
  relocated_at: string;
  created_at: string;
  updated_at: string;
}

export interface RelocationReport {
  id: string;
  store_name: string;
  category: StoreCategory;
  old_address: string;
  new_address: string;
  relocated_at: string;
  reporter_email: string | null;
  notes: string | null;
  status: ReportStatus;
  created_at: string;
}

export interface Subscription {
  id: string;
  email: string;
  store_id: string | null;
  created_at: string;
}

export interface ReportFormData {
  store_name: string;
  category: StoreCategory;
  old_address: string;
  new_address: string;
  relocated_at: string;
  reporter_email: string;
  notes: string;
}

export type ReportFormErrors = Partial<Record<keyof ReportFormData, string>>;
