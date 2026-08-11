"use client";

import { useEffect, useRef, useState } from "react";
import ModalPortal from "@/app/components/modal-portal";

export type DoctorProfileDetail = {
  fullName: string;
  email: string;
  active: boolean;
  phone?: string | null;
  specialty?: string | null;
  professionalLicense?: string | null;
  biography?: string | null;
};

type DoctorProfileDetailButtonProps = {
  doctor: DoctorProfileDetail;
};

function getInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);

  if (!words.length) return "MD";

  return words
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase();
}

function DetailItem({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3.5 shadow-sm shadow-slate-100/80">
      <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">
        {label}
      </dt>
      <dd className="mt-1.5 break-words text-sm font-semibold text-slate-800">
        {value || "Sin registrar"}
      </dd>
    </div>
  );
}

export default function DoctorProfileDetailButton({
  doctor,
}: DoctorProfileDetailButtonProps) {
  const [open, setOpen] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const completedFields = [
    doctor.phone,
    doctor.specialty,
    doctor.professionalLicense,
    doctor.biography,
  ].filter((value) => Boolean(value?.trim())).length;
  const profileCompletion = completedFields * 25;

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group/button inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#123f53] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0f3445] focus:outline-none focus:ring-2 focus:ring-[#238c85] focus:ring-offset-2"
      >
        Ver perfil médico
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="none"
          className="h-4 w-4 transition-transform group-hover/button:translate-x-0.5"
        >
          <path
            d="M4 10h12m-4-4 4 4-4 4"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open && (
        <ModalPortal>
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setOpen(false);
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="doctor-profile-title"
              aria-describedby="doctor-profile-description"
              className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl sm:max-h-[90vh]"
            >
              <header className="relative overflow-hidden bg-gradient-to-br from-[#123f53] via-[#174f62] to-[#176b70] px-5 py-6 text-white sm:px-7 sm:py-7">
                <div className="absolute -right-12 -top-20 h-56 w-56 rounded-full bg-[#75d7c4]/20 blur-3xl" />
                <div className="absolute -bottom-24 left-20 h-44 w-44 rounded-full bg-white/10 blur-3xl" />

                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={() => setOpen(false)}
                  className="absolute right-4 top-4 z-10 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 text-xl text-white/80 transition hover:bg-white/20 hover:text-white focus:outline-none focus:ring-2 focus:ring-white sm:right-6 sm:top-6"
                  aria-label="Cerrar detalle del médico"
                >
                  ×
                </button>

                <div className="relative flex items-center gap-4 pr-12 sm:gap-5">
                  <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/15 text-xl font-bold tracking-wide shadow-inner sm:h-20 sm:w-20 sm:text-2xl">
                    {getInitials(doctor.fullName)}
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#174f62] bg-[#75d7c4] text-lg font-bold text-[#123f53]"
                    >
                      +
                    </span>
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#9fe1d5]">
                        Expediente profesional
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          doctor.active
                            ? "bg-emerald-300/15 text-emerald-100 ring-1 ring-inset ring-emerald-200/20"
                            : "bg-red-300/15 text-red-100 ring-1 ring-inset ring-red-200/20"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            doctor.active ? "bg-emerald-300" : "bg-red-300"
                          }`}
                        />
                        {doctor.active ? "Activo" : "Inactivo"}
                      </span>
                    </div>
                    <h2
                      id="doctor-profile-title"
                      className="mt-2 truncate text-xl font-bold tracking-tight sm:text-3xl"
                    >
                      {doctor.fullName}
                    </h2>
                    <p
                      id="doctor-profile-description"
                      className="mt-1 truncate text-sm font-medium text-cyan-50/70"
                    >
                      {doctor.specialty || "Especialidad sin registrar"}
                    </p>
                  </div>
                </div>
              </header>

              <div className="overflow-y-auto bg-[#f8fbfc] px-4 py-5 sm:px-7 sm:py-6">
                <section className="rounded-2xl border border-[#cfe2e5] bg-white p-4 shadow-sm sm:p-5">
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#5b7d88]">
                        Perfil profesional
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        {completedFields} de 4 datos profesionales registrados
                      </p>
                    </div>
                    <p className="text-2xl font-bold text-[#123f53]">
                      {profileCompletion}%
                    </p>
                  </div>
                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#238c85] to-[#75d7c4]"
                      style={{ width: `${profileCompletion}%` }}
                    />
                  </div>
                </section>

                <section className="mt-5">
                  <div className="mb-3 flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#e8f4f3] text-sm font-bold text-[#176b70]">
                      01
                    </span>
                    <div>
                      <h3 className="font-bold text-[#123f53]">
                        Información de contacto
                      </h3>
                      <p className="text-xs text-slate-500">
                        Datos para localizar al profesional
                      </p>
                    </div>
                  </div>
                  <dl className="grid gap-3 sm:grid-cols-2">
                    <DetailItem
                      label="Correo electrónico"
                      value={doctor.email}
                    />
                    <DetailItem label="Teléfono" value={doctor.phone} />
                  </dl>
                </section>

                <section className="mt-5">
                  <div className="mb-3 flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#e8f4f3] text-sm font-bold text-[#176b70]">
                      02
                    </span>
                    <div>
                      <h3 className="font-bold text-[#123f53]">
                        Credenciales médicas
                      </h3>
                      <p className="text-xs text-slate-500">
                        Información profesional registrada
                      </p>
                    </div>
                  </div>
                  <dl className="grid gap-3 sm:grid-cols-2">
                    <DetailItem
                      label="Especialidad"
                      value={doctor.specialty}
                    />
                    <DetailItem
                      label="Cédula profesional"
                      value={doctor.professionalLicense}
                    />
                  </dl>
                </section>

                <section className="mt-5 rounded-2xl border border-[#cfe2e5] bg-[#eef7f6] p-5">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#176b70]">
                    Acerca del profesional
                  </p>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                    {doctor.biography ||
                      "Este médico todavía no ha registrado una descripción profesional."}
                  </p>
                </section>
              </div>

              <footer className="flex items-center justify-between gap-4 border-t border-slate-200 bg-white px-5 py-4 sm:px-7">
                <p className="hidden text-xs text-slate-400 sm:block">
                  Información registrada en AikuCare
                </p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="w-full cursor-pointer rounded-xl bg-[#123f53] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0f3445] focus:outline-none focus:ring-2 focus:ring-[#238c85] focus:ring-offset-2 sm:w-auto"
                >
                  Cerrar perfil
                </button>
              </footer>
            </section>
          </div>
        </ModalPortal>
      )}
    </>
  );
}
