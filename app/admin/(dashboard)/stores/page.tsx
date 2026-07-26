import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { CATEGORY_MAP } from "@/lib/constants";
import type { Store } from "@/lib/types";
import { deleteStore } from "./actions";

export const metadata = {
  title: "店家管理 — Banna 後台",
};

export default async function AdminStoresPage() {
  const supabase = await createClient();
  const { data: stores, error } = await supabase
    .from("stores")
    .select("*")
    .order("name", { ascending: true });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-gray-900">店家管理</h1>
        <Link
          href="/admin/stores/new"
          className="px-4 py-2 bg-primary hover:bg-primary-dark text-white text-sm font-medium rounded-xl transition-colors"
        >
          新增店家
        </Link>
      </div>

      {error ? (
        <p className="text-red-500 text-sm">載入失敗：{error.message}</p>
      ) : !stores || stores.length === 0 ? (
        <p className="text-gray-500 text-sm">目前沒有店家資料</p>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-left">
              <tr>
                <th className="px-4 py-3 font-medium">店家名稱</th>
                <th className="px-4 py-3 font-medium">類別</th>
                <th className="px-4 py-3 font-medium">新地址</th>
                <th className="px-4 py-3 font-medium" aria-label="操作" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {(stores as Store[]).map((store) => (
                <tr key={store.id}>
                  <td className="px-4 py-3 font-medium text-gray-900 whitespace-nowrap">
                    {store.name}
                  </td>
                  <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                    {CATEGORY_MAP[store.category]}
                  </td>
                  <td className="px-4 py-3 text-gray-500">{store.new_address}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <Link
                      href={`/admin/stores/${store.id}/edit`}
                      className="text-primary hover:underline"
                    >
                      編輯
                    </Link>
                    <form action={deleteStore.bind(null, store.id)} className="inline ml-3">
                      <button type="submit" className="text-red-500 hover:underline">
                        刪除
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
