import { notFound } from "next/navigation";
import StoreForm from "@/components/admin/StoreForm";
import { getStoreById } from "@/lib/queries";
import { updateStore, deleteStore } from "../../actions";

export const metadata = {
  title: "編輯店家 — Banna 後台",
};

export default async function EditStorePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const store = await getStoreById(id);

  if (!store) notFound();

  return (
    <div className="max-w-xl mx-auto">
      <h1 className="text-xl font-bold text-gray-900 mb-6">編輯店家</h1>
      <StoreForm action={updateStore.bind(null, store.id)} defaultValues={store} submitLabel="儲存" />
      <form action={deleteStore.bind(null, store.id)} className="mt-4 text-right">
        <button type="submit" className="text-sm text-red-500 hover:underline">
          刪除此店家
        </button>
      </form>
    </div>
  );
}
