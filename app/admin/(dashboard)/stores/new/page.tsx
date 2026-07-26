import StoreForm from "@/components/admin/StoreForm";
import { createStore } from "../actions";

export const metadata = {
  title: "新增店家 — Banna 後台",
};

export default function NewStorePage() {
  return (
    <div className="max-w-xl mx-auto">
      <h1 className="text-xl font-bold text-gray-900 mb-6">新增店家</h1>
      <StoreForm action={createStore} submitLabel="新增" />
    </div>
  );
}
