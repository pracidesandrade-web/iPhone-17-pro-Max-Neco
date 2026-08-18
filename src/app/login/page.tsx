import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) redirect("/");

  return (
    <div className="min-h-screen flex items-center justify-center bg-sidebar p-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8 gap-3">
          <div className="h-14 w-14 rounded-2xl bg-primary flex items-center justify-center font-bold text-white text-xl">FF</div>
          <div className="text-center">
            <h1 className="text-xl font-semibold text-white">Financeiro Família</h1>
            <p className="text-sm text-sidebar-muted">Sua vida financeira, organizada em um só lugar</p>
          </div>
        </div>
        <div className="bg-card rounded-2xl border border-border p-6 shadow-xl">
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
