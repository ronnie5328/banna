import type { Store, StoreCategory } from "./types";
import { createClient } from "./supabase/server";

// 讓呼叫端能區分「查詢成功但沒有資料」與「查詢失敗」，
// 避免兩種情況都顯示成「找不到符合條件的店家」。
export interface QueryResult<T> {
  data: T;
  error: boolean;
}

export interface PaginatedResult<T> extends QueryResult<T> {
  count: number;
  page: number;
  pageSize: number;
}

export const SEARCH_PAGE_SIZE = 12;

// PostgREST 的 or() filter 以逗號分隔條件、括號分組，若使用者輸入包含
// 這些保留字元會被解讀成額外的 filter 條件。用雙引號包住整個值可以
// 安全地保留原始字元，僅需跳脫值本身的反斜線與雙引號。
function escapeOrFilterValue(value: string): string {
  const escaped = value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  return `"${escaped}"`;
}

export async function getRecentStores(limit = 8): Promise<QueryResult<Store[]>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("stores")
    .select("*")
    .order("relocated_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("getRecentStores error:", error.message);
    return { data: [], error: true };
  }
  return { data: data ?? [], error: false };
}

export async function searchStores(
  query?: string,
  category?: StoreCategory | "all",
  page = 1,
  pageSize = SEARCH_PAGE_SIZE,
  city?: string,
  district?: string
): Promise<PaginatedResult<Store[]>> {
  const supabase = await createClient();

  // 先只取符合條件的總筆數。PostgREST 在 range() 的起始位置超出總筆數時
  // 會直接回傳錯誤（而非空陣列），所以要先知道總頁數，把請求的頁碼夾在
  // 合法範圍內，避免使用者手動改網址的 page 參數時看到錯誤畫面。
  let countQuery = supabase.from("stores").select("*", { count: "exact", head: true });
  if (category && category !== "all") {
    countQuery = countQuery.eq("category", category);
  }
  if (query && query.trim()) {
    const pattern = escapeOrFilterValue(`%${query.trim()}%`);
    countQuery = countQuery.or(
      `name.ilike.${pattern},old_address.ilike.${pattern},new_address.ilike.${pattern}`
    );
  }
  // city/district 用來篩選「搬到哪裡」，只比對新地址。
  if (city && city.trim()) {
    countQuery = countQuery.ilike("new_address", `%${city.trim()}%`);
  }
  if (district && district.trim()) {
    countQuery = countQuery.ilike("new_address", `%${district.trim()}%`);
  }

  const { count, error: countError } = await countQuery;
  if (countError) {
    console.error("searchStores count error:", countError.message);
    return { data: [], error: true, count: 0, page: 1, pageSize };
  }

  const total = count ?? 0;
  if (total === 0) {
    return { data: [], error: false, count: 0, page: 1, pageSize };
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, Math.floor(page) || 1), totalPages);
  const from = (safePage - 1) * pageSize;
  const to = from + pageSize - 1;

  let dataQuery = supabase.from("stores").select("*").order("relocated_at", { ascending: false });
  if (category && category !== "all") {
    dataQuery = dataQuery.eq("category", category);
  }
  if (query && query.trim()) {
    const pattern = escapeOrFilterValue(`%${query.trim()}%`);
    dataQuery = dataQuery.or(
      `name.ilike.${pattern},old_address.ilike.${pattern},new_address.ilike.${pattern}`
    );
  }
  if (city && city.trim()) {
    dataQuery = dataQuery.ilike("new_address", `%${city.trim()}%`);
  }
  if (district && district.trim()) {
    dataQuery = dataQuery.ilike("new_address", `%${district.trim()}%`);
  }

  const { data, error } = await dataQuery.range(from, to);
  if (error) {
    console.error("searchStores error:", error.message);
    return { data: [], error: true, count: 0, page: safePage, pageSize };
  }
  return { data: data ?? [], error: false, count: total, page: safePage, pageSize };
}

export async function getStoreById(id: string): Promise<Store | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("stores")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    // PGRST116：查無此列，屬正常的「找不到」情況，交給 notFound() 處理。
    // 其他錯誤（例如資料庫連線失敗）則拋出，讓 error.tsx 顯示錯誤畫面，
    // 避免使用者誤以為店家真的不存在。
    if (error.code === "PGRST116") {
      return null;
    }
    console.error("getStoreById error:", error.message);
    throw new Error("店家資料載入失敗");
  }
  return data;
}

export async function getAllStoreIds(): Promise<{ id: string; updated_at: string }[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("stores").select("id, updated_at");

  if (error) {
    console.error("getAllStoreIds error:", error.message);
    return [];
  }
  return data ?? [];
}
