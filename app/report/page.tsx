import ReportForm from "@/components/ReportForm";

export const metadata = {
  title: "回報搬遷 — Banna",
  description: "發現店家搬遷了？回報資訊幫助更多人找到新址！",
};

export default function ReportPage() {
  return (
    <div className="max-w-xl mx-auto px-4 py-8">
      <div className="text-center mb-8">
        <div className="text-4xl mb-3">📍</div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">回報店家搬遷</h1>
        <p className="text-gray-500">
          發現店家搬遷了？填寫以下表單，幫助更多人找到新址！
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-8">
        <ReportForm />
      </div>
    </div>
  );
}
