import { createClient } from "@/lib/supabase/server";
import { CATEGORY_MAP } from "@/lib/constants";
import type { RelocationReport } from "@/lib/types";
import { approveReport, rejectReport } from "./actions";

export const metadata = {
  title: "回報審核 — Banna 後台",
};

export default async function AdminReportsPage() {
  const supabase = await createClient();
  const { data: reports, error } = await supabase
    .from("relocation_reports")
    .select("*")
    .eq("status", "pending")
    .order("created_at", { ascending: true });

  return (
    <div>
      <h1 className="text-xl font-bold text-gray-900 mb-6">待審核回報</h1>

      {error ? (
        <p className="text-red-500 text-sm">載入失敗：{error.message}</p>
      ) : !reports || reports.length === 0 ? (
        <p className="text-gray-500 text-sm">目前沒有待審核的回報</p>
      ) : (
        <div className="space-y-4">
          {(reports as RelocationReport[]).map((report) => (
            <div
              key={report.id}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5"
            >
              <div className="flex items-start justify-between gap-4 mb-3">
                <h2 className="font-bold text-gray-900">
                  {report.store_name}
                  <span className="ml-2 text-xs font-medium text-accent bg-accent/10 px-2 py-0.5 rounded-full align-middle">
                    {CATEGORY_MAP[report.category]}
                  </span>
                </h2>
                <p className="shrink-0 text-xs text-gray-400">
                  {new Date(report.created_at).toLocaleString("zh-TW")} 回報
                </p>
              </div>

              <div className="text-sm space-y-1 mb-4">
                <p className="text-gray-500">舊地址：{report.old_address}</p>
                <p className="text-gray-800 font-medium">新地址：{report.new_address}</p>
                <p className="text-gray-400">
                  搬遷日期：{new Date(report.relocated_at).toLocaleDateString("zh-TW")}
                </p>
                {report.reporter_email && (
                  <p className="text-gray-400">回報人 Email：{report.reporter_email}</p>
                )}
                {report.notes && <p className="text-gray-500">備註：{report.notes}</p>}
              </div>

              <div className="flex gap-3">
                <form action={approveReport.bind(null, report.id)}>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-primary hover:bg-primary-dark text-white text-sm font-medium rounded-xl transition-colors"
                  >
                    核准上架
                  </button>
                </form>
                <form action={rejectReport.bind(null, report.id)}>
                  <button
                    type="submit"
                    className="px-4 py-2 border border-gray-200 text-gray-600 text-sm font-medium rounded-xl hover:border-red-300 hover:text-red-500 transition-colors"
                  >
                    拒絕
                  </button>
                </form>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
