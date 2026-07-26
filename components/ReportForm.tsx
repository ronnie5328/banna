"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { CATEGORIES } from "@/lib/constants";
import { hasValidationErrors, validateReportForm } from "@/lib/validate-report";
import { isLikelySpam } from "@/lib/anti-spam";
import type { ReportFormData, ReportFormErrors, StoreCategory } from "@/lib/types";

const INITIAL_FORM: ReportFormData = {
  store_name: "",
  category: "restaurant",
  old_address: "",
  new_address: "",
  relocated_at: "",
  reporter_email: "",
  notes: "",
};

function todayDateString() {
  return new Date().toISOString().split("T")[0];
}

export default function ReportForm() {
  const [form, setForm] = useState<ReportFormData>(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState<ReportFormErrors>({});
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [formOpenedAt] = useState(() => Date.now());

  function updateField<K extends keyof ReportFormData>(field: K, value: ReportFormData[K]) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");

    const errors = validateReportForm(form);
    if (hasValidationErrors(errors)) {
      setFieldErrors(errors);
      return;
    }

    if (isLikelySpam(honeypot, formOpenedAt)) {
      // 疑似機器人：假裝成功，避免讓對方知道被擋下來。
      setStatus("success");
      setFieldErrors({});
      return;
    }

    setStatus("loading");

    const supabase = createClient();
    const { error } = await supabase.from("relocation_reports").insert({
      store_name: form.store_name.trim(),
      category: form.category,
      old_address: form.old_address.trim(),
      new_address: form.new_address.trim(),
      relocated_at: new Date(form.relocated_at).toISOString(),
      reporter_email: form.reporter_email.trim() || null,
      notes: form.notes.trim() || null,
      status: "pending",
    });

    if (error) {
      console.error("relocation_reports insert error:", error);
      setStatus("error");
      setErrorMsg(
        error.code === "42P01"
          ? "資料表尚未建立，請先在 Supabase 執行 schema 設定。"
          : "提交失敗，請稍後再試。"
      );
      return;
    }

    setStatus("success");
    setFieldErrors({});
  }

  function handleReset() {
    setStatus("idle");
    setForm(INITIAL_FORM);
    setFieldErrors({});
    setErrorMsg("");
    setHoneypot("");
  }

  if (status === "success") {
    return (
      <div role="status" aria-live="polite" className="text-center py-12">
        <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center rounded-full bg-primary/10 text-primary text-3xl">
          ✓
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">
          感謝回報！我們會盡快審核上架
        </h2>
        <p className="text-gray-500 mb-6">
          您的搬遷資訊已送出，審核通過後將會出現在搜尋結果中。
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={handleReset}
            className="px-5 py-2.5 text-sm font-medium text-primary border border-primary/30 rounded-xl hover:bg-primary/5 transition-colors"
          >
            繼續回報其他店家
          </button>
          <Link
            href="/"
            className="px-5 py-2.5 text-sm font-medium text-white bg-primary rounded-xl hover:bg-primary-dark transition-colors"
          >
            回到首頁
          </Link>
        </div>
      </div>
    );
  }

  const inputClass = (field: keyof ReportFormData) =>
    `w-full px-4 py-3 rounded-xl border bg-white text-gray-800 outline-none focus:ring-2 transition-all ${
      fieldErrors[field]
        ? "border-red-300 focus:border-red-400 focus:ring-red-100"
        : "border-gray-200 focus:border-primary focus:ring-primary/20"
    }`;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div
        aria-hidden="true"
        style={{ position: "absolute", left: "-9999px", top: "-9999px", height: 0, width: 0, overflow: "hidden" }}
      >
        <label htmlFor="website">網站（請勿填寫）</label>
        <input
          type="text"
          id="website"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      <div>
        <label htmlFor="store_name" className="block text-sm font-medium text-gray-700 mb-1.5">
          店家名稱 <span className="text-red-400">*</span>
        </label>
        <input
          id="store_name"
          type="text"
          value={form.store_name}
          onChange={(e) => updateField("store_name", e.target.value)}
          placeholder="例：阿嬷古早味牛肉麵"
          className={inputClass("store_name")}
          aria-invalid={!!fieldErrors.store_name}
          aria-required="true"
          aria-describedby={fieldErrors.store_name ? "store_name-error" : undefined}
        />
        {fieldErrors.store_name && (
          <p id="store_name-error" role="alert" className="text-red-500 text-sm mt-1">
            {fieldErrors.store_name}
          </p>
        )}
      </div>

      <fieldset>
        <legend className="block text-sm font-medium text-gray-700 mb-1.5">
          類別 <span className="text-red-400">*</span>
        </legend>
        <div role="radiogroup" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {CATEGORIES.filter((c) => c.value !== "all").map((cat) => (
            <button
              key={cat.value}
              type="button"
              role="radio"
              aria-checked={form.category === cat.value}
              onClick={() => updateField("category", cat.value as StoreCategory)}
              className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-sm font-medium border transition-all ${
                form.category === cat.value
                  ? "bg-primary text-white border-primary"
                  : "bg-white text-gray-600 border-gray-200 hover:border-primary/40"
              }`}
            >
              <span aria-hidden="true">{cat.emoji}</span>
              <span>{cat.label}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="old_address" className="block text-sm font-medium text-gray-700 mb-1.5">
          舊地址 <span className="text-red-400">*</span>
        </label>
        <input
          id="old_address"
          type="text"
          value={form.old_address}
          onChange={(e) => updateField("old_address", e.target.value)}
          placeholder="店家原本的地址"
          className={inputClass("old_address")}
          aria-invalid={!!fieldErrors.old_address}
          aria-required="true"
          aria-describedby={fieldErrors.old_address ? "old_address-error" : undefined}
        />
        {fieldErrors.old_address && (
          <p id="old_address-error" role="alert" className="text-red-500 text-sm mt-1">
            {fieldErrors.old_address}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="new_address" className="block text-sm font-medium text-gray-700 mb-1.5">
          新地址 <span className="text-red-400">*</span>
        </label>
        <input
          id="new_address"
          type="text"
          value={form.new_address}
          onChange={(e) => updateField("new_address", e.target.value)}
          placeholder="店家搬遷後的新地址"
          className={inputClass("new_address")}
          aria-invalid={!!fieldErrors.new_address}
          aria-required="true"
          aria-describedby={fieldErrors.new_address ? "new_address-error" : undefined}
        />
        {fieldErrors.new_address && (
          <p id="new_address-error" role="alert" className="text-red-500 text-sm mt-1">
            {fieldErrors.new_address}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="relocated_at" className="block text-sm font-medium text-gray-700 mb-1.5">
          搬遷日期 <span className="text-red-400">*</span>
        </label>
        <input
          id="relocated_at"
          type="date"
          value={form.relocated_at}
          max={todayDateString()}
          onChange={(e) => updateField("relocated_at", e.target.value)}
          className={inputClass("relocated_at")}
          aria-invalid={!!fieldErrors.relocated_at}
          aria-required="true"
          aria-describedby={fieldErrors.relocated_at ? "relocated_at-error" : undefined}
        />
        {fieldErrors.relocated_at && (
          <p id="relocated_at-error" role="alert" className="text-red-500 text-sm mt-1">
            {fieldErrors.relocated_at}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="reporter_email" className="block text-sm font-medium text-gray-700 mb-1.5">
          回報人 Email（選填）
        </label>
        <input
          id="reporter_email"
          type="email"
          value={form.reporter_email}
          onChange={(e) => updateField("reporter_email", e.target.value)}
          placeholder="方便我們聯繫確認資訊"
          className={inputClass("reporter_email")}
          aria-invalid={!!fieldErrors.reporter_email}
          aria-describedby={fieldErrors.reporter_email ? "reporter_email-error" : undefined}
        />
        {fieldErrors.reporter_email && (
          <p id="reporter_email-error" role="alert" className="text-red-500 text-sm mt-1">
            {fieldErrors.reporter_email}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-1.5">
          備註（選填）
        </label>
        <textarea
          id="notes"
          value={form.notes}
          onChange={(e) => updateField("notes", e.target.value)}
          placeholder="其他補充說明，例如搬遷原因、電話等..."
          rows={3}
          className={`${inputClass("notes")} resize-none`}
        />
      </div>

      {status === "error" && (
        <div role="alert" className="p-3 bg-red-50 border border-red-100 rounded-xl text-red-600 text-sm">
          {errorMsg}
        </div>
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
