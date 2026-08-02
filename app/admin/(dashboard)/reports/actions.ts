"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/require-admin";

export async function approveReport(reportId: string) {
  const { supabase } = await requireAdmin();

  const { data: report, error: fetchError } = await supabase
    .from("relocation_reports")
    .select("*")
    .eq("id", reportId)
    .eq("status", "pending")
    .single();

  if (fetchError || !report) {
    throw new Error("找不到待審核的回報");
  }

  const { error: insertError } = await supabase.from("stores").insert({
    name: report.store_name,
    category: report.category,
    old_address: report.old_address,
    new_address: report.new_address,
    description: report.notes,
    relocated_at: report.relocated_at,
  });

  if (insertError) {
    throw new Error("上架店家失敗：" + insertError.message);
  }

  const { error: updateError } = await supabase
    .from("relocation_reports")
    .update({ status: "approved" })
    .eq("id", reportId);

  if (updateError) {
    throw new Error("更新回報狀態失敗：" + updateError.message);
  }

  revalidatePath("/admin/reports");
  revalidatePath("/");
  revalidatePath("/search");
}

export async function rejectReport(reportId: string) {
  const { supabase } = await requireAdmin();

  const { error } = await supabase
    .from("relocation_reports")
    .update({ status: "rejected" })
    .eq("id", reportId)
    .eq("status", "pending");

  if (error) {
    throw new Error("拒絕回報失敗：" + error.message);
  }

  revalidatePath("/admin/reports");
}
