import { Suspense } from "react";
import LoginForm from "./login-form";

export default function Home() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#f5fafb]">
          <div className="flex flex-col items-center gap-4">
            <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#123f53]/20 border-t-[#123f53]" />

            <p className="text-sm font-medium text-[#123f53]">
              Cargando AikuCare...
            </p>
          </div>
        </main>
      }
    >
      <LoginForm />
    </Suspense>
  );
}