"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isLikelySpam } from "@/lib/anti-spam";
import { isValidEmail } from "@/lib/validate-email";

interface EmailSubscribeProps {
  storeId?: string;
  storeName?: string;
}

export default function EmailSubscribe({ storeId, storeName }: EmailSubscribeProps) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [formOpenedAt] = useState(() => Date.now());

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;

    if (!isValidEmail(email)) {
      setStatus("error");
      setMessage("Email 格式不正確");
      return;
    }

    if (isLikelySpam(honeypot, formOpenedAt)) {
      // 疑似機器人：假裝成功，避免讓對方知道被擋下來。
      setStatus("success");
      setMessage(
        storeName ? `已成功訂閱「${storeName}」的搬遷通知！` : "已成功訂閱搬遷通知！"
      );
      setEmail("");
      return;
    }

    setStatus("loading");
    const supabase = createClient();

    const { error } = await supabase.from("subscriptions").insert({
      email: email.trim(),
      store_id: storeId ?? null,
    });

    if (error) {
      if (error.code === "23505") {
        setStatus("success");
        setMessage("您已訂閱過了！");
      } else {
        setStatus("error");
        setMessage("訂閱失敗，請稍後再試。");
      }
      return;
    }

    setStatus("success");
    setMessage(
      storeName
        ? `已成功訂閱「${storeName}」的搬遷通知！`
        : "已成功訂閱搬遷通知！"
    );
    setEmail("");
  }

  return (
    <div className="bg-gradient-to-br from-accent/5 to-primary/5 rounded-2xl border border-accent/20 p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 flex items-center justify-center rounded-full bg-accent/10 text-accent">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
            />
          </svg>
        </div>
        <div>
          <h3 className="font-bold text-gray-900">Email 訂閱通知</h3>
          <p className="text-sm text-gray-500">
            {storeName
              ? `訂閱「${storeName}」的最新動態`
              : "接收最新搬遷資訊通知"}
          </p>
        </div>
      </div>

      <div
        aria-hidden="true"
        style={{ position: "absolute", left: "-9999px", top: "-9999px", height: 0, width: 0, overflow: "hidden" }}
      >
        <label htmlFor="es_website">網站（請勿填寫）</label>
        <input
          type="text"
          id="es_website"
          name="es_website"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      {status === "success" ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 p-3 bg-primary/10 text-primary rounded-xl text-sm"
        >
          <svg className="w-5 h-5 shrink-0" aria-hidden="true" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
              clipRule="evenodd"
            />
          </svg>
          {message}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex gap-2">
          <label htmlFor="subscribe_email" className="sr-only">
            電子郵件地址
          </label>
          <input
            id="subscribe_email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (status === "error") setStatus("idle");
            }}
            placeholder="your@email.com"
            required
            aria-invalid={status === "error"}
            aria-describedby={status === "error" ? "subscribe_email-error" : undefined}
            className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-all"
          />
          <button
            type="submit"
            disabled={status === "loading"}
            className="px-5 py-2.5 bg-accent hover:bg-accent-dark text-white text-sm font-medium rounded-xl transition-colors disabled:opacity-50"
          >
            {status === "loading" ? "..." : "訂閱"}
          </button>
        </form>
      )}

      {status === "error" && (
        <p id="subscribe_email-error" role="alert" className="text-red-500 text-sm mt-2">
          {message}
        </p>
      )}
    </div>
  );
}
