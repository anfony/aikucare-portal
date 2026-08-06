"use client";

import Link from "next/link";
import Image from "next/image";
import { FormEvent, useState } from "react";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginForm() {
  const supabase = createClient();
  const searchParams = useSearchParams();
  const confirmed = searchParams.get("confirmed");
  const inactive = searchParams.get("inactive");
  const expired = searchParams.get("expired");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    const { data: authData, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setMessage("Correo o contraseña incorrectos.");
      setLoading(false);
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("active")
      .eq("id", authData.user.id)
      .single();

    if (profileError) {
      await supabase.auth.signOut();
      setMessage("No fue posible verificar el estado de tu cuenta.");
      setLoading(false);
      return;
    }

    if (profile.active === false) {
      await supabase.auth.signOut();

      setMessage(
        "Tu cuenta se encuentra desactivada. Comunícate con el administrador de AikuCare.",
      );

      setLoading(false);
      return;
    }

    localStorage.setItem("aikucare-last-activity", String(Date.now()));
    window.location.href = "/dashboard";
  }

  return (
    <main className="min-h-screen bg-[#f5fafb] lg:grid lg:grid-cols-[1.05fr_0.95fr]">
      {/* Sección visual izquierda */}
      <section className="relative hidden min-h-screen overflow-hidden bg-[#123f53] lg:flex lg:flex-col lg:justify-between lg:p-14">
        <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#4ecdc4]/20 blur-3xl" />
        <div className="absolute -bottom-32 -right-20 h-96 w-96 rounded-full bg-[#83e2da]/20 blur-3xl" />

        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center gap-3 text-white">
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
              <p className="text-2xl font-semibold tracking-tight">AikuCare</p>
              <p className="text-xs text-white/60">
                Atención médica personalizada
              </p>
            </div>
          </Link>
        </div>

        <div className="relative z-10 max-w-xl">
          <div className="mb-7 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/10 backdrop-blur-sm">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-8 w-8 text-[#64d8cf]"
              aria-hidden="true"
            >
              <path
                d="M12 2V22M2 12H22"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <circle
                cx="12"
                cy="12"
                r="8"
                stroke="currentColor"
                strokeWidth="1.4"
                opacity="0.45"
              />
            </svg>
          </div>

          <h1 className="max-w-lg text-4xl font-semibold leading-tight tracking-tight text-white xl:text-5xl">
            Cuidamos de ti, estés donde estés.
          </h1>

          <p className="mt-6 max-w-lg text-base leading-7 text-white/70">
            Accede a tu portal para consultar solicitudes, gestionar servicios
            médicos y mantenerte conectado con el equipo de AikuCare.
          </p>

          <div className="mt-10 grid max-w-lg grid-cols-3 gap-4">
            <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-4 backdrop-blur-sm">
              <p className="text-2xl font-semibold text-white">24/7</p>
              <p className="mt-1 text-xs text-white/60">Atención disponible</p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-4 backdrop-blur-sm">
              <p className="text-2xl font-semibold text-white">100%</p>
              <p className="mt-1 text-xs text-white/60">Atención segura</p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-4 backdrop-blur-sm">
              <p className="text-2xl font-semibold text-white">Fácil</p>
              <p className="mt-1 text-xs text-white/60">Gestión en línea</p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-white/40">
          © {new Date().getFullYear()} AikuCare. Todos los derechos reservados.
        </p>
      </section>

      {/* Formulario */}
      <section className="relative flex min-h-screen items-center justify-center px-5 py-10 sm:px-8 lg:px-12">
        <div className="absolute left-0 top-0 h-64 w-64 rounded-full bg-[#64d8cf]/10 blur-3xl lg:hidden" />

        <div className="relative w-full max-w-md">
          {/* Logo móvil */}
          <div className="mb-10 flex items-center justify-center gap-3 lg:hidden">
            <div className="flex h-18 w-18 items-center justify-center overflow-hidden rounded-xl">
              <Image
                src="/AikuCare.png"
                alt="Logo de AikuCare"
                width={80}
                height={80}
                priority
                className="h-full w-full object-contain"
              />
            </div>

            <span className="text-2xl font-semibold tracking-tight text-[#123f53]">
              AikuCare
            </span>
          </div>

          <div>
            <span className="inline-flex rounded-full bg-[#e8f8f6] px-3 py-1 text-xs font-semibold text-[#19766f]">
              Portal privado
            </span>

            <h2 className="mt-5 text-3xl font-semibold tracking-tight text-[#123f53] sm:text-4xl">
              Bienvenido de nuevo
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-500">
              Ingresa tus datos para acceder a tu cuenta de AikuCare.
            </p>
          </div>

          {confirmed === "true" && (
            <div className="mt-6 flex gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="mt-0.5 h-5 w-5 shrink-0"
                aria-hidden="true"
              >
                <path
                  d="M5 12.5L9.2 17L19 7"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              <p>
                Tu cuenta fue confirmada correctamente. Ya puedes iniciar
                sesión.
              </p>
            </div>
          )}

          {confirmed === "false" && (
            <div className="mt-6 flex gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="mt-0.5 h-5 w-5 shrink-0"
                aria-hidden="true"
              >
                <circle
                  cx="12"
                  cy="12"
                  r="9"
                  stroke="currentColor"
                  strokeWidth="1.8"
                />
                <path
                  d="M12 7V13M12 17H12.01"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>

              <p>
                No fue posible confirmar tu cuenta. Solicita un nuevo enlace.
              </p>
            </div>
          )}

          {expired === "true" && (
            <div
              role="status"
              className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800"
            >
              Tu sesión se cerró después de 10 minutos sin actividad. Ingresa
              nuevamente para continuar.
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-8 space-y-5">
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium text-[#123f53]"
              >
                Correo electrónico
              </label>

              <div className="relative">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                >
                  <rect
                    x="3"
                    y="5"
                    width="18"
                    height="14"
                    rx="3"
                    stroke="currentColor"
                    strokeWidth="1.7"
                  />
                  <path
                    d="M4 7L12 13L20 7"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>

                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  autoComplete="email"
                  placeholder="correo@ejemplo.com"
                  className="w-full rounded-xl border border-slate-200 bg-white py-3.5 pl-12 pr-4 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-[#2ba79f] focus:ring-4 focus:ring-[#2ba79f]/10"
                />
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-4">
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-[#123f53]"
                >
                  Contraseña
                </label>

                <Link
                  href="/recuperar-contrasena"
                  className="text-xs font-semibold text-[#238c85] transition hover:text-[#176b66] hover:underline"
                >
                  ¿Olvidaste tu contraseña?
                </Link>
              </div>

              <div className="relative">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                >
                  <rect
                    x="5"
                    y="10"
                    width="14"
                    height="11"
                    rx="3"
                    stroke="currentColor"
                    strokeWidth="1.7"
                  />
                  <path
                    d="M8 10V7C8 4.8 9.8 3 12 3C14.2 3 16 4.8 16 7V10"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                  <path
                    d="M12 14V17"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                </svg>

                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="Ingresa tu contraseña"
                  className="w-full rounded-xl border border-slate-200 bg-white py-3.5 pl-12 pr-12 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-[#2ba79f] focus:ring-4 focus:ring-[#2ba79f]/10"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={
                    showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                  }
                  className="absolute right-4 top-1/2 -translate-y-1/2 cursor-pointer text-slate-400 transition hover:text-[#123f53]"
                >
                  {showPassword ? (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      className="h-5 w-5"
                      aria-hidden="true"
                    >
                      <path
                        d="M3 3L21 21"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                      />
                      <path
                        d="M10.6 10.7C10.2 11.1 10 11.5 10 12C10 13.1 10.9 14 12 14C12.5 14 12.9 13.8 13.3 13.4"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                      />
                      <path
                        d="M9.9 4.2C10.6 4.1 11.3 4 12 4C17.5 4 21 9 21 12C20.7 13.3 19.9 14.8 18.6 16.2M6.2 6.2C4.5 7.4 3.4 9.1 3 12C4 15 7.5 20 12 20C13.3 20 14.5 19.7 15.5 19.2"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      className="h-5 w-5"
                      aria-hidden="true"
                    >
                      <path
                        d="M3 12C4 9 7.5 4 12 4C16.5 4 20 9 21 12C20 15 16.5 20 12 20C7.5 20 4 15 3 12Z"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <circle
                        cx="12"
                        cy="12"
                        r="2.5"
                        stroke="currentColor"
                        strokeWidth="1.7"
                      />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {message && (
              <div className="flex gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="mt-0.5 h-5 w-5 shrink-0"
                  aria-hidden="true"
                >
                  <circle
                    cx="12"
                    cy="12"
                    r="9"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M12 7V13M12 17H12.01"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>

                <p>{message}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#123f53] px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#123f53]/15 transition hover:-translate-y-0.5 hover:bg-[#0d3344] hover:shadow-xl disabled:cursor-not-allowed disabled:translate-y-0 disabled:opacity-60"
            >
              {loading && (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              )}

              {loading ? "Ingresando..." : "Iniciar sesión"}

              {!loading && (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <path
                    d="M5 12H19M14 7L19 12L14 17"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link
              href="/reenviar-confirmacion"
              className="text-xs font-medium text-slate-500 transition hover:text-[#238c85] hover:underline"
            >
              ¿No recibiste el correo de confirmación?
            </Link>
            {inactive === "true" && (
              <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                Tu cuenta se encuentra desactivada. Comunícate con el
                administrador de AikuCare.
              </div>
            )}
          </div>

          <div className="my-8 flex items-center gap-4">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-xs text-slate-400">¿Eres nuevo?</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <Link
            href="/registro"
            className="flex w-full items-center justify-center rounded-xl border border-[#123f53]/20 bg-white px-4 py-3.5 text-sm font-semibold text-[#123f53] shadow-sm transition hover:border-[#2ba79f] hover:bg-[#f1fbfa]"
          >
            Crear una cuenta
          </Link>

          <p className="mt-8 text-center text-xs leading-5 text-slate-400">
            Al continuar, aceptas los términos de uso y el aviso de privacidad
            de AikuCare.
          </p>
        </div>
      </section>
    </main>
  );
}
