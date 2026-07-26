import { CATEGORIES } from "@/lib/constants";
import type { Store } from "@/lib/types";

interface StoreFormProps {
  action: (formData: FormData) => void;
  defaultValues?: Partial<Store>;
  submitLabel: string;
}

export default function StoreForm({ action, defaultValues, submitLabel }: StoreFormProps) {
  const defaultDate = defaultValues?.relocated_at
    ? new Date(defaultValues.relocated_at).toISOString().split("T")[0]
    : "";

  const inputClass =
    "w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-800 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all";

  return (
    <form action={action} className="space-y-5 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
      <div>
        <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1.5">
          店家名稱
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          defaultValue={defaultValues?.name}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-1.5">
          類別
        </label>
        <select
          id="category"
          name="category"
          required
          defaultValue={defaultValues?.category ?? "restaurant"}
          className={inputClass}
        >
          {CATEGORIES.filter((c) => c.value !== "all").map((cat) => (
            <option key={cat.value} value={cat.value}>
              {cat.emoji} {cat.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="old_address" className="block text-sm font-medium text-gray-700 mb-1.5">
          舊地址
        </label>
        <input
          id="old_address"
          name="old_address"
          type="text"
          required
          defaultValue={defaultValues?.old_address}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="new_address" className="block text-sm font-medium text-gray-700 mb-1.5">
          新地址
        </label>
        <input
          id="new_address"
          name="new_address"
          type="text"
          required
          defaultValue={defaultValues?.new_address}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="relocated_at" className="block text-sm font-medium text-gray-700 mb-1.5">
          搬遷日期
        </label>
        <input
          id="relocated_at"
          name="relocated_at"
          type="date"
          required
          defaultValue={defaultDate}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1.5">
          電話（選填）
        </label>
        <input
          id="phone"
          name="phone"
          type="tel"
          defaultValue={defaultValues?.phone ?? ""}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1.5">
          描述（選填）
        </label>
        <textarea
          id="description"
          name="description"
          rows={3}
          defaultValue={defaultValues?.description ?? ""}
          className={`${inputClass} resize-none`}
        />
      </div>

      <button
        type="submit"
        className="w-full py-3 bg-primary hover:bg-primary-dark text-white font-medium rounded-xl transition-colors"
      >
        {submitLabel}
      </button>
    </form>
  );
}
