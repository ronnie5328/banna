import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { logout } from "../login/actions";

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/admin/login");

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <nav aria-label="後台導覽" className="flex items-center gap-4">
            <span className="font-bold text-primary">Banna 後台</span>
            <Link href="/admin" className="text-sm text-gray-600 hover:text-primary transition-colors">
              總覽
            </Link>
            <Link href="/admin/reports" className="text-sm text-gray-600 hover:text-primary transition-colors">
              回報審核
            </Link>
            <Link href="/admin/stores" className="text-sm text-gray-600 hover:text-primary transition-colors">
              店家管理
            </Link>
          </nav>
          <form action={logout} className="flex items-center gap-3">
            <span className="text-xs text-gray-400">{user.email}</span>
            <button type="submit" className="text-sm text-gray-500 hover:text-red-500 transition-colors">
              登出
            </button>
          </form>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
