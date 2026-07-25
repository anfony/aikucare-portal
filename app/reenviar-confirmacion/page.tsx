"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ReenviarConfirmacionPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setMessage("");
    setErrorMessage("");

    const supabase = createClient();

    const { error } = await supabase.auth.resend({
      type: "signup",
      email: email.trim().toLowerCase(),
      options: {
        emailRedirectTo: `${window.location.origin}/auth/confirm`,
      },
    });

    if (error) {
      setErrorMessage(
        "No fue posible reenviar el correo. Espera unos minutos e intenta nuevamente.",
      );
      setLoading(false);
      return;
    }

    setMessage(
      "Si existe una cuenta pendiente de confirmación asociada a ese correo, recibirás un nuevo enlace. Si tu cuenta ya está confirmada, puedes iniciar sesión normalmente o recuperar tu contraseña.",
    );

    setLoading(false);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <section className="w-full max-w-md rounded-2xl bg-white p-6 shadow-sm sm:p-8">
        <div className="text-center">
          <p className="text-sm font-medium text-slate-500">
            Portal AikuCare
          </p>

          <h1 className="mt-2 text-2xl font-semibold text-slate-900">
            Reenviar confirmación
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            Ingresa el correo que utilizaste para registrarte.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="email"
              className="text-sm font-medium text-slate-700"
            >
              Correo electrónico
            </label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              autoComplete="email"
              placeholder="correo@ejemplo.com"
              className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none transition focus:border-[#123f53] focus:ring-2 focus:ring-[#123f53]/10"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full hover:bg-slate-800 cursor-pointer rounded-xl bg-[#123f53] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0f3445] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Enviando..." : "Reenviar correo"}
          </button>
        </form>

        {message && (
          <div className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm leading-6 text-emerald-700">
            {message}
          </div>
        )}

        {errorMessage && (
          <div className="mt-5 rounded-xl bg-red-50 p-4 text-sm leading-6 text-red-700">
            {errorMessage}
          </div>
        )}

        <Link
          href="/"
          className="mt-6 block text-center text-sm font-semibold text-[#123f53] hover:underline"
        >
          Volver al inicio de sesión
        </Link>
      </section>
    </main>
  );
}