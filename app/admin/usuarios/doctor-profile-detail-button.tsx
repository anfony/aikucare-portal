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

function DetailItem({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </dt>
      <dd className="mt-1 break-words text-sm font-medium text-slate-900">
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
        className="w-full rounded-lg border border-[#123f53] bg-white px-3 py-2 text-sm font-semibold text-[#123f53] transition hover:bg-[#eef6f8]"
      >
        Ver perfil médico
      </button>

      {open && (
        <ModalPortal>
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 px-4 py-6 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="doctor-profile-title"
            aria-describedby="doctor-profile-description"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
          >
            <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#dcebed] bg-[#f4f9fb] px-5 py-5 sm:px-7">
              <div>
                <span className="inline-flex rounded-full bg-[#dff5ee] px-3 py-1 text-xs font-semibold text-[#087a6c]">
                  Perfil médico
                </span>
                <h2
                  id="doctor-profile-title"
                  className="mt-3 text-xl font-bold text-[#123f53] sm:text-2xl"
                >
                  {doctor.fullName}
                </h2>
                <p
                  id="doctor-profile-description"
                  className="mt-1 text-sm text-slate-500"
                >
                  Información personal y profesional registrada.
                </p>
              </div>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#315f6f]"
                aria-label="Cerrar detalle del médico"
              >
                ×
              </button>
            </header>

            <div className="space-y-5 px-5 py-6 sm:px-7">
              <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-bold text-[#123f53]">
                    Información personal
                  </h3>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      doctor.active
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {doctor.active ? "Activo" : "Inactivo"}
                  </span>
                </div>

                <dl className="mt-5 grid gap-5 sm:grid-cols-2">
                  <DetailItem label="Nombre completo" value={doctor.fullName} />
                  <DetailItem label="Correo electrónico" value={doctor.email} />
                  <DetailItem label="Teléfono" value={doctor.phone} />
                </dl>
              </section>

              <section className="rounded-2xl border border-[#dcebed] bg-white p-5">
                <h3 className="font-bold text-[#123f53]">
                  Información profesional
                </h3>

                <dl className="mt-5 grid gap-5 sm:grid-cols-2">
                  <DetailItem label="Especialidad" value={doctor.specialty} />
                  <DetailItem
                    label="Cédula profesional"
                    value={doctor.professionalLicense}
                  />
                  <div className="sm:col-span-2">
                    <DetailItem
                      label="Descripción profesional"
                      value={doctor.biography}
                    />
                  </div>
                </dl>
              </section>

              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-full rounded-xl bg-[#123f53] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0f3445]"
              >
                Cerrar
              </button>
            </div>
          </section>
        </div>
        </ModalPortal>
      )}
    </>
  );
}
