"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/require-admin";
import type { StoreCategory } from "@/lib/types";

function parseStoreForm(formData: FormData) {
  return {
    name: String(formData.get("name") ?? "").trim(),
    category: formData.get("category") as StoreCategory,
    old_address: String(formData.get("old_address") ?? "").trim(),
    new_address: String(formData.get("new_address") ?? "").trim(),
    description: String(formData.get("description") ?? "").trim(),
    phone: String(formData.get("phone") ?? "").trim(),
    relocated_at: String(formData.get("relocated_at") ?? ""),
  };
}

export async function createStore(formData: FormData) {
  const input = parseStoreForm(formData);
  const { supabase } = await requireAdmin();

  const { error } = await supabase.from("stores").insert({
    name: input.name,
    category: input.category,
    old_address: input.old_address,
    new_address: input.new_address,
    description: input.description || null,
    phone: input.phone || null,
    relocated_at: new Date(input.relocated_at).toISOString(),
  });

  if (error) {
    throw new Error("新增店家失敗：" + error.message);
  }

  revalidatePath("/admin/stores");
  revalidatePath("/");
  revalidatePath("/search");
  redirect("/admin/stores");
}

export async function updateStore(storeId: string, formData: FormData) {
  const input = parseStoreForm(formData);
  const { supabase } = await requireAdmin();

  const { error } = await supabase
    .from("stores")
    .update({
      name: input.name,
      category: input.category,
      old_address: input.old_address,
      new_address: input.new_address,
      description: input.description || null,
      phone: input.phone || null,
      relocated_at: new Date(input.relocated_at).toISOString(),
    })
    .eq("id", storeId);

  if (error) {
    throw new Error("更新店家失敗：" + error.message);
  }

  revalidatePath("/admin/stores");
  revalidatePath(`/store/${storeId}`);
  revalidatePath("/");
  revalidatePath("/search");
  redirect("/admin/stores");
}

export async function deleteStore(storeId: string) {
  const { supabase } = await requireAdmin();

  const { error } = await supabase.from("stores").delete().eq("id", storeId);

  if (error) {
    throw new Error("刪除店家失敗：" + error.message);
  }

  revalidatePath("/admin/stores");
  revalidatePath("/");
  revalidatePath("/search");
  redirect("/admin/stores");
}
