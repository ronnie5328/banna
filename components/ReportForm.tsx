"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { CATEGORIES } from "@/lib/constants";
import type { StoreCategory } from "@/lib/types";

export default function ReportForm() {
  const [form, setForm] = useState({
    store_name: "",
    category: "restaurant" as StoreCategory,
    old_address: "",
    new_address: "",
    reporter_email: "",
    notes: "",
  });
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  function updateField(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");

    const supabase = createClient();
    const { error } = await supabase.from("reports").insert({
      store_name: form.store_name.trim(),
      category: form.category,
      old_address: form.old_address.trim(),
      new_address: form.new_address.trim(),
      reporter_email: form.reporter_email.trim() || null,
      notes: form.notes.trim() || null,
    });

    if (error) {
      setStatus("error");
      setErrorMsg("提交失敗，請稍後再試。");
      return;
    }

    setStatus("success");
  }

  if (status === "success") {
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center rounded-full bg-primary/10 text-primary text-3xl">
          ✓
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">感謝您的回報！</h2>
        <p className="text-gray-500 mb-6">
          我們會盡快審核您提交的搬遷資訊。
        </p>
        <button
          onClick={() => {
            setStatus("idle");
            setForm({
              store_name: "",
              category: "restaurant",
              old_address: "",
              new_address: "",
              reporter_email: "",
              notes: "",
            });
          }}
          className="text-primary hover:underline text-sm font-medium"
        >
          繼續回報其他店家
        </button>
      </div>
    );
  }

  const inputClass =
    "w-full px-4 py-3 rounded-xl border border-gray-200 bg-white text-gray-800 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          店家名稱 <span className="text-red-400">*</span>
        </label>
        <input
          type="text"
          required
          value={form.store_name}
          onChange={(e) => updateField("store_name", e.target.value)}
          placeholder="例：阿嬷古早味牛肉麵"
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          類別 <span className="text-red-400">*</span>
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {CATEGORIES.filter((c) => c.value !== "all").map((cat) => (
            <button
              key={cat.value}
              type="button"
              onClick={() => updateField("category", cat.value)}
              className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-sm font-medium border transition-all ${
                form.category === cat.value
                  ? "bg-primary text-white border-primary"
                  : "bg-white text-gray-600 border-gray-200 hover:border-primary/40"
              }`}
            >
              <span>{cat.emoji}</span>
              <span>{cat.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          舊地址 <span className="text-red-400">*</span>
        </label>
        <input
          type="text"
          required
          value={form.old_address}
          onChange={(e) => updateField("old_address", e.target.value)}
          placeholder="店家原本的地址"
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          新地址 <span className="text-red-400">*</span>
        </label>
        <input
          type="text"
          required
          value={form.new_address}
          onChange={(e) => updateField("new_address", e.target.value)}
          placeholder="店家搬遷後的新地址"
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          您的 Email（選填）
        </label>
        <input
          type="email"
          value={form.reporter_email}
          onChange={(e) => updateField("reporter_email", e.target.value)}
          placeholder="方便我們聯繫確認資訊"
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          補充說明（選填）
        </label>
        <textarea
          value={form.notes}
          onChange={(e) => updateField("notes", e.target.value)}
          placeholder="搬遷時間、特殊情況等..."
          rows={3}
          className={`${inputClass} resize-none`}
        />
      </div>

      {status === "error" && (
        <p className="text-red-500 text-sm">{errorMsg}</p>
      )}

      <button
        type="submit"
        disabled={status === "loading"}
        className="w-full py-3.5 bg-primary hover:bg-primary-dark text-white font-medium rounded-xl transition-colors disabled:opacity-50 text-base"
      >
        {status === "loading" ? "提交中..." : "提交回報"}
      </button>
    </form>
  );
}
