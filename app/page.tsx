import { Suspense } from "react";
import LoginForm from "./login-form";

export default function Home() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-100">
          <p className="text-slate-600">Cargando...</p>
        </main>
      }
    >
      <LoginForm />
    </Suspense>
  );
}