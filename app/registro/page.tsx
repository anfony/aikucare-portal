"use client";

import Link from "next/link";
import Image from "next/image";
import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function RegistroPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setMessage("");
    setSuccess(false);

    const supabase = createClient();

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    });

    if (error) {
      setMessage(error.message);
      setSuccess(false);
      setLoading(false);
      return;
    }

    setMessage(
      "Revisa tu correo electrónico y confirma tu registro antes de iniciar sesión.",
    );
    setSuccess(true);

    setFullName("");
    setEmail("");
    setPassword("");
    setLoading(false);
  }

  return (
    <main className="min-h-screen bg-[#f4f9fb]">
      <div className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
        {/* Panel izquierdo */}
        <section className="relative hidden overflow-hidden bg-[#123f53] px-12 py-10 text-white lg:flex lg:flex-col">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,_rgba(118,214,196,0.22),_transparent_35%)]" />

          <div className="relative z-10">
            <Link
              href="/"
              className="inline-flex items-center gap-3 text-white"
            >
              <div className="flex h-20 w-20 items-center justify-center overflow-hidden">
                <Image
                  src="/AikuCare.png"
                  alt="Logo de AikuCare"
                  width={80}
                  height={80}
                  priority
                  className="h-full w-full object-contain"
                />
              </div>

              <div>
                <p className="text-2xl font-semibold tracking-tight">
                  AikuCare
                </p>
                <p className="text-xs text-white/60">
                  Atención médica personalizada
                </p>
              </div>
            </Link>
          </div>

          <div className="relative z-10 my-auto max-w-xl">
            <div className="mb-8 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20">
              <span className="text-2xl text-[#75d7c4]">✦</span>
            </div>

            <h1 className="max-w-lg text-5xl font-bold leading-tight">
              Tu salud, siempre más cerca.
            </h1>

            <p className="mt-7 max-w-xl text-lg leading-8 text-cyan-50/90">
              Crea tu cuenta para solicitar atención médica, dar seguimiento a
              tus servicios y mantenerte conectado con el equipo de AikuCare.
            </p>

            <div className="mt-10 grid max-w-xl grid-cols-3 gap-4">
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
                <p className="text-2xl font-bold">24/7</p>
                <p className="mt-1 text-xs text-cyan-100">
                  Atención disponible
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
                <p className="text-2xl font-bold">100%</p>
                <p className="mt-1 text-xs text-cyan-100">Registro seguro</p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
                <p className="text-2xl font-bold">Fácil</p>
                <p className="mt-1 text-xs text-cyan-100">Acceso en línea</p>
              </div>
            </div>
          </div>

          <p className="relative z-10 text-sm text-cyan-100/70">
            © 2026 AikuCare. Todos los derechos reservados.
          </p>
        </section>

        {/* Formulario */}
        <section className="flex items-center justify-center px-5 py-10 sm:px-10 lg:px-16">
          <div className="w-full max-w-md">
            <div className="mb-8">
              <span className="inline-flex rounded-full bg-[#e7f7f3] px-3 py-1 text-xs font-semibold text-[#087a6c]">
                Crear cuenta
              </span>

              <h2 className="mt-5 text-4xl font-bold text-[#123f53]">
                Comienza con AikuCare
              </h2>

              <p className="mt-3 text-sm leading-6 text-slate-600">
                Registra tus datos para acceder al portal privado.
              </p>
            </div>

            <form onSubmit={handleRegister} className="space-y-5">
              <div>
                <label
                  htmlFor="fullName"
                  className="mb-2 block text-sm font-medium text-[#123f53]"
                >
                  Nombre completo
                </label>

                <input
                  id="fullName"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  required
                  placeholder="Ingresa tu nombre completo"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-slate-900 shadow-sm outline-none transition focus:border-[#123f53] focus:ring-4 focus:ring-[#123f53]/10"
                />
              </div>

              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-medium text-[#123f53]"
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
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-slate-900 shadow-sm outline-none transition focus:border-[#123f53] focus:ring-4 focus:ring-[#123f53]/10"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-medium text-[#123f53]"
                >
                  Contraseña
                </label>

                <input
                  id="password"
                  type="password"
                  minLength={8}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  autoComplete="new-password"
                  placeholder="Mínimo 8 caracteres"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-slate-900 shadow-sm outline-none transition focus:border-[#123f53] focus:ring-4 focus:ring-[#123f53]/10"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full cursor-pointer rounded-xl bg-[#123f53] px-4 py-3.5 font-semibold text-white shadow-lg shadow-[#123f53]/20 transition hover:bg-[#0d3141] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Creando cuenta..." : "Crear cuenta"}
              </button>

              {message && (
                <div
                  role="alert"
                  aria-live="polite"
                  className={`overflow-hidden rounded-2xl border shadow-sm ${
                    success
                      ? "border-[#b9ddd5] bg-[#f2faf8]"
                      : "border-red-200 bg-red-50"
                  }`}
                >
                  {success && <div className="h-1.5 bg-[#123f53]" />}

                  <div className="p-5">
                    <div className="flex items-start gap-4">
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-xl font-bold ${
                          success
                            ? "bg-[#dff5ee] text-[#123f53]"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {success ? "✓" : "!"}
                      </div>

                      <div>
                        <p
                          className={`text-lg font-bold ${
                            success ? "text-[#123f53]" : "text-red-900"
                          }`}
                        >
                          {success
                            ? "¡Tu cuenta está casi lista!"
                            : "No fue posible crear la cuenta"}
                        </p>

                        <p
                          className={`mt-2 text-sm leading-6 ${
                            success ? "text-[#315f6f]" : "text-red-700"
                          }`}
                        >
                          {message}
                        </p>

                        {success && (
                          <div className="mt-4 rounded-xl border border-[#cde8e1] bg-white px-4 py-3">
                            <p className="text-sm font-semibold text-[#123f53]">
                              Revisa tu bandeja de entrada
                            </p>

                            <p className="mt-1 text-sm leading-5 text-slate-600">
                              También revisa la carpeta de spam o correo no
                              deseado.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </form>

            <div className="my-7 flex items-center gap-4">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-xs text-slate-400">¿Ya tienes cuenta?</span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            <Link
              href="/"
              className="flex w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-sm font-semibold text-[#123f53] shadow-sm transition hover:bg-slate-50"
            >
              Iniciar sesión
            </Link>

            <p className="mt-8 text-center text-xs leading-5 text-slate-400">
              Al registrarte, aceptas los términos de uso y el aviso de
              privacidad de AikuCare.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
