import { redirect } from "next/navigation";
import { after } from "next/server";
import { auth } from "@/lib/auth";
import { generateNotifications } from "@/lib/notifications";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { MobileBottomNav } from "@/components/layout/mobile-nav";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  after(() => generateNotifications().catch((err) => console.error("[notifications]", err)));

  return (
    <div className="min-h-screen">
      <Sidebar />
      <div className="lg:pl-64">
        <Topbar user={session.user} />
        <main className="p-4 lg:p-6 pb-24 lg:pb-6 max-w-[1600px] mx-auto">{children}</main>
      </div>
      <MobileBottomNav />
    </div>
  );
}
