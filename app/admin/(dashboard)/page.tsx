import { createClient } from "@/lib/supabase/server";
import StatCard from "@/components/admin/StatCard";

export const metadata = {
  title: "總覽 — Banna 後台",
};

export default async function AdminIndexPage() {
  const supabase = await createClient();

  const [storeResult, pendingResult, subscriptionResult, weeklyResult] = await Promise.all([
    supabase.from("stores").select("*", { count: "exact", head: true }),
    supabase
      .from("relocation_reports")
      .select("*", { count: "exact", head: true })
      .eq("status", "pending"),
    supabase.from("subscriptions").select("*", { count: "exact", head: true }),
    supabase
      .from("relocation_reports")
      .select("*", { count: "exact", head: true })
      .gte("created_at", new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()),
  ]);

  if (storeResult.error) {
    console.error("dashboard stores count error:", storeResult.error.message);
  }
  if (pendingResult.error) {
    console.error("dashboard pending reports count error:", pendingResult.error.message);
  }
  if (subscriptionResult.error) {
    console.error("dashboard subscriptions count error:", subscriptionResult.error.message);
  }
  if (weeklyResult.error) {
    console.error("dashboard weekly reports count error:", weeklyResult.error.message);
  }

  return (
    <div>
      <h1 className="text-xl font-bold text-gray-900 mb-6">總覽</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="店家總數"
          value={storeResult.count ?? 0}
          error={!!storeResult.error}
        />
        <StatCard
          label="待審核回報數"
          value={pendingResult.count ?? 0}
          error={!!pendingResult.error}
        />
        <StatCard
          label="累計 Email 訂閱人數"
          value={subscriptionResult.count ?? 0}
          error={!!subscriptionResult.error}
        />
        <StatCard
          label="本週新增回報數"
          value={weeklyResult.count ?? 0}
          error={!!weeklyResult.error}
        />
      </div>
    </div>
  );
}
