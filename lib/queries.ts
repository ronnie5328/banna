import type { Store, StoreCategory } from "./types";
import { createClient } from "./supabase/server";

export async function getRecentStores(limit = 8): Promise<Store[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("stores")
    .select("*")
    .order("relocated_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("getRecentStores error:", error.message);
    return [];
  }
  return data ?? [];
}

export async function searchStores(
  query?: string,
  category?: StoreCategory | "all"
): Promise<Store[]> {
  const supabase = await createClient();
  let q = supabase.from("stores").select("*").order("relocated_at", { ascending: false });

  if (category && category !== "all") {
    q = q.eq("category", category);
  }

  if (query && query.trim()) {
    const term = query.trim();
    q = q.or(
      `name.ilike.%${term}%,old_address.ilike.%${term}%,new_address.ilike.%${term}%`
    );
  }

  const { data, error } = await q;
  if (error) {
    console.error("searchStores error:", error.message);
    return [];
  }
  return data ?? [];
}

export async function getStoreById(id: string): Promise<Store | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("stores")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    console.error("getStoreById error:", error.message);
    return null;
  }
  return data;
}
