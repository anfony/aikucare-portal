"use client";

import { useEffect } from "react";
import ModalPortal from "@/app/components/modal-portal";
import RequestTimeline from "@/app/components/request-timeline";

export type RequestDetail = {
  id: string;
  serviceType: string;
  reason: string;
  status: string;
  requestedAt: string;
  requestDate: string;
  partnerName: string;

  patientName: string;
  patientEmail: string;
  medicalRecordNumber?: string | null;
  birthDate?: string | null;
  address: string;
  addressReferences?: string | null;
  patientAge?: number | null;
  patientPhone?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  doctorName?: string | null;
};

type RequestDetailModalProps = {
  open: boolean;
  request: RequestDetail;
  onClose: () => void;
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

function formatDate(date: string) {
  return new Intl.DateTimeFormat("es-MX", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date(date));
}

function formatDateOnly(date: string) {
  return new Intl.DateTimeFormat("es-MX", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(`${date}T12:00:00.000Z`));
}

export default function RequestDetailModal({
  open,
  request,
  onClose,
}: RequestDetailModalProps) {
  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <ModalPortal>
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 px-4 py-6 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-[#f4f9fb] px-5 py-5 sm:px-7">
          <div>
            <span className="inline-flex rounded-full bg-[#dff5ee] px-3 py-1 text-xs font-semibold text-[#087a6c]">
              Detalle de solicitud
            </span>

            <h2 className="mt-3 text-xl font-bold text-[#123f53] sm:text-2xl">
              {request.serviceType}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Solicitud #{request.id.slice(0, 8)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            aria-label="Cerrar detalle"
          >
            ×
          </button>
        </header>

        <div className="space-y-6 px-5 py-6 sm:px-7">
          <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-bold text-[#123f53]">
                Información de la atención
              </h3>

              <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold capitalize text-slate-700 shadow-sm">
                {statusLabels[request.status] ?? request.status}
              </span>
            </div>

            <dl className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Fecha de creación
                </dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">
                  {formatDate(request.requestedAt)}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Fecha de la solicitud
                </dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">
                  {formatDateOnly(request.requestDate)}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Partner
                </dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">
                  {request.partnerName}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Médico asignado
                </dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">
                  {request.doctorName || "Sin médico asignado"}
                </dd>
              </div>

              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Motivo o síntomas
                </dt>
                <dd className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                  {request.reason || "Sin información registrada"}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-2xl border border-[#dcebed] bg-white p-5">
            <h3 className="font-bold text-[#123f53]">Datos del paciente</h3>

            <dl className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Nombre
                </dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">
                  {request.patientName}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Correo electrónico
                </dt>
                <dd className="mt-1 break-all text-sm font-medium text-slate-900">
                  {request.patientEmail}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Expediente médico
                </dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">
                  {request.medicalRecordNumber || "Sin expediente"}
                </dd>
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
            </dl>
          </section>

          <section className="rounded-2xl border border-[#dcebed] bg-white p-5">
            <h3 className="font-bold text-[#123f53]">Dirección de atención</h3>

            <p className="mt-4 text-sm leading-6 text-slate-700">
              {request.address || "Sin dirección registrada"}
            </p>

            {request.addressReferences && (
              <div className="mt-4 rounded-xl bg-[#f4f9fb] px-4 py-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Referencias
                </p>

                <p className="mt-1 text-sm leading-6 text-slate-700">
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

        <footer className="sticky bottom-0 flex justify-end border-t border-slate-200 bg-white px-5 py-4 sm:px-7">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl bg-[#123f53] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0f3445]"
          >
            Cerrar
          </button>
        </footer>
      </div>
    </div>
    </ModalPortal>
  );
}
