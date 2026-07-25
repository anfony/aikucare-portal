"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function ActualizarContrasenaPage() {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [checkingSession, setCheckingSession] = useState(true);
  const [validSession, setValidSession] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const supabase = createClient();

    async function checkSession() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      setValidSession(Boolean(session));
      setCheckingSession(false);
    }

    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || session) {
        setValidSession(true);
        setCheckingSession(false);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage("");
    setErrorMessage("");

    if (password.length < 8) {
      setErrorMessage(
        "La contraseña debe tener al menos 8 caracteres.",
      );
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Las contraseñas no coinciden.");
      return;
    }

    setLoading(true);

    const supabase = createClient();

    const { error } = await supabase.auth.updateUser({
      password,
    });

    if (error) {
      setErrorMessage(
        "No fue posible actualizar la contraseña. Solicita un nuevo enlace de recuperación.",
      );
      setLoading(false);
      return;
    }

    setMessage("Tu contraseña se actualizó correctamente.");

    await supabase.auth.signOut();

    setTimeout(() => {
      router.replace("/?passwordUpdated=true");
    }, 1500);
  }

  if (checkingSession) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
        <p className="text-sm text-slate-600">
          Verificando enlace de recuperación...
        </p>
      </main>
    );
  }

  if (!validSession) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
        <section className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-sm sm:p-8">
          <h1 className="text-2xl font-semibold text-slate-900">
            Enlace no válido
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-600">
            El enlace de recuperación expiró o ya fue utilizado.
          </p>

          <Link
            href="/recuperar-contrasena"
            className="mt-6 inline-flex rounded-xl bg-[#123f53] px-5 py-3 text-sm font-semibold text-white"
          >
            Solicitar otro enlace
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <section className="w-full max-w-md rounded-2xl bg-white p-6 shadow-sm sm:p-8">
        <div className="text-center">
          <p className="text-sm font-medium text-slate-500">
            Portal AikuCare
          </p>

          <h1 className="mt-2 text-2xl font-semibold text-slate-900">
            Crear nueva contraseña
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            Escribe una contraseña nueva para acceder a tu cuenta.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="password"
              className="text-sm font-medium text-slate-700"
            >
              Nueva contraseña
            </label>

            <input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
              className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none transition focus:border-[#123f53] focus:ring-2 focus:ring-[#123f53]/10"
            />
          </div>

          <div>
            <label
              htmlFor="confirmPassword"
              className="text-sm font-medium text-slate-700"
            >
              Confirmar contraseña
            </label>

            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(event) =>
                setConfirmPassword(event.target.value)
              }
              required
              minLength={8}
              autoComplete="new-password"
              className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none transition focus:border-[#123f53] focus:ring-2 focus:ring-[#123f53]/10"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#123f53] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0f3445] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading
              ? "Actualizando..."
              : "Actualizar contraseña"}
          </button>
        </form>

        {message && (
          <div className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">
            {message}
          </div>
        )}

        {errorMessage && (
          <div className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {errorMessage}
          </div>
        )}
      </section>
    </main>
  );
}