"use client";

import { useEffect, useState } from "react";
import ModalPortal from "@/app/components/modal-portal";
import RequestTimeline from "@/app/components/request-timeline";

type PatientRequestDetailButtonProps = {
  request: {
    id: string;
    serviceType: string;
    symptoms: string;
    status: string;
    requestedAt: string;
    requestDate: string;
    partnerName: string;
    address?: string;
    addressReferences?: string;
    doctorName?: string | null;
    patientName?: string | null;
    patientPhone?: string | null;
    medicalRecordNumber?: string | null;
    patientAge?: number | null;
    latitude?: number | null;
    longitude?: number | null;
  };
};

const statusLabels: Record<string, string> = {
  pendiente: "Pendiente",
  asignada: "Asignada",
  aceptada: "Aceptada",
  rechazada: "Rechazada",
  programada: "Programada",
  en_atencion: "En atención",
  finalizada: "Finalizada",
  cancelada: "Cancelada",
};

export default function PatientRequestDetailButton({
  request,
}: PatientRequestDetailButtonProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex cursor-pointer items-center gap-1 text-sm font-semibold text-[#123f53] transition hover:underline"
      >
        Ver detalles
        <span aria-hidden="true">›</span>
      </button>

      {open && (
        <ModalPortal>
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 px-4 py-6 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setOpen(false);
            }
          }}
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <header className="flex items-start justify-between gap-4 border-b border-slate-200 bg-[#f4f9fb] px-5 py-5 sm:px-7">
              <div>
                <span className="inline-flex rounded-full bg-[#dff5ee] px-3 py-1 text-xs font-semibold text-[#087a6c]">
                  Detalle de solicitud
                </span>

                <h2 className="mt-3 text-xl font-bold text-[#123f53]">
                  {request.serviceType}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Solicitud #{request.id.slice(0, 8)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-xl text-slate-500 hover:bg-slate-100"
                aria-label="Cerrar"
              >
                ×
              </button>
            </header>

            <div className="space-y-5 px-5 py-6 sm:px-7">
              <section className="rounded-2xl border border-[#dcebed] bg-white p-5">
                <h3 className="font-bold text-[#123f53]">
                  Información del paciente
                </h3>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Nombre
                    </p>

                    <p className="mt-1 text-sm font-medium text-slate-900">
                      {request.patientName || "Sin nombre registrado"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Expediente
                    </p>

                    <p className="mt-1 text-sm font-medium text-slate-900">
                      {request.medicalRecordNumber || "Sin expediente"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Edad
                    </p>

                    <p className="mt-1 text-sm font-medium text-slate-900">
                      {request.patientAge !== null &&
                      request.patientAge !== undefined
                        ? `${request.patientAge} años`
                        : "Sin registrar"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Teléfono
                    </p>

                    <p className="mt-1 text-sm font-medium text-slate-900">
                      {request.patientPhone || "Sin teléfono registrado"}
                    </p>
                  </div>
                </div>
              </section>
              <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-bold text-[#123f53]">
                    Información de la atención
                  </h3>

                  <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-sm">
                    {statusLabels[request.status] ?? request.status}
                  </span>
                </div>

                <div className="mt-5 space-y-5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Fecha de creación
                    </p>

                    <p className="mt-1 text-sm font-medium text-slate-900">
                      {new Intl.DateTimeFormat("es-MX", {
                        dateStyle: "long",
                        timeStyle: "short",
                      }).format(new Date(request.requestedAt))}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Fecha de la solicitud
                    </p>

                    <p className="mt-1 text-sm font-medium text-slate-900">
                      {new Intl.DateTimeFormat("es-MX", {
                        dateStyle: "long",
                        timeZone: "UTC",
                      }).format(
                        new Date(`${request.requestDate}T12:00:00.000Z`),
                      )}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Partner
                    </p>

                    <p className="mt-1 text-sm font-medium text-slate-900">
                      {request.partnerName}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Médico asignado
                    </p>

                    <p className="mt-1 text-sm font-medium text-slate-900">
                      {request.doctorName || "Aún no se ha asignado un médico"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Motivo o síntomas
                    </p>

                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                      {request.symptoms || "Sin sintomatología registrada"}
                    </p>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-[#dcebed] bg-white p-5">
                <h3 className="font-bold text-[#123f53]">
                  Dirección de atención
                </h3>

                <p className="mt-3 text-sm leading-6 text-slate-700">
                  {request.address || "Sin dirección registrada"}
                </p>
                {request.addressReferences && (
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Referencias
                    </p>

                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                      {request.addressReferences}
                    </p>
                  </div>
                )}
                {request.latitude && request.longitude && (
                  <div className="mt-4">
                    <p className="mb-2 text-sm font-semibold text-slate-900">
                      Ubicación de la atención
                    </p>

                    <div className="overflow-hidden rounded-xl border border-slate-200">
                      <iframe
                        title="Ubicación de la atención"
                        src={`https://www.google.com/maps?q=${request.latitude},${request.longitude}&z=16&output=embed`}
                        className="h-64 w-full"
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                      />
                    </div>

                    <a
                      href={`https://www.google.com/maps?q=${request.latitude},${request.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 inline-flex text-sm font-semibold text-[#123f53] hover:underline"
                    >
                      Abrir ubicación en Google Maps
                    </a>
                  </div>
                )}
              </section>

              <RequestTimeline requestId={request.id} />
            </div>

            <footer className="flex justify-end border-t border-slate-200 px-5 py-4 sm:px-7">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="cursor-pointer rounded-xl bg-[#123f53] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0f3445]"
              >
                Cerrar
              </button>
            </footer>
          </div>
        </div>
        </ModalPortal>
      )}
    </>
  );
}
