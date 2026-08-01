interface StatCardProps {
  label: string;
  value: number | string;
  error?: boolean;
}

export default function StatCard({ label, value, error = false }: StatCardProps) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
      <p className="text-sm text-gray-500 mb-1">{label}</p>
      {error ? (
        <p className="text-red-500 text-sm">載入失敗</p>
      ) : (
        <p className="text-3xl font-bold text-gray-900">{value}</p>
      )}
    </div>
  );
}
