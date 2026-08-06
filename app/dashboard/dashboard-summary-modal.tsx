"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

type DashboardSummaryModalProps =
  | {
      role: "admin";
      userId: string;
      pendingRequests: number;
    }
  | {
      role: "doctor";
      userId: string;
      assignedRequests: number;
      acceptedRequests: number;
    };

function requestCountLabel(
  count: number,
  singularStatus: string,
  pluralStatus: string,
) {
  return `${count === 1 ? "solicitud" : "solicitudes"} ${
    count === 1 ? singularStatus : pluralStatus
  }`;
}

function subscribeToSessionStorage() {
  return () => undefined;
}

export default function DashboardSummaryModal(
  props: DashboardSummaryModalProps,
) {
  const storageKey = `aikucare-dashboard-summary:${props.userId}`;
  const shouldShow = useSyncExternalStore(
    subscribeToSessionStorage,
    () => sessionStorage.getItem(storageKey) !== "seen",
    () => false,
  );
  const [isDismissed, setIsDismissed] = useState(false);
  const isOpen = shouldShow && !isDismissed;
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const closeModal = useCallback(() => {
    sessionStorage.setItem(storageKey, "seen");
    setIsDismissed(true);
  }, [storageKey]);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeModal();
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [closeModal, isOpen]);

  if (!isOpen) return null;

  const isAdmin = props.role === "admin";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4 py-6 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeModal();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="dashboard-summary-title"
        aria-describedby="dashboard-summary-description"
        className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="bg-[#123f53] px-6 py-5 text-white">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-xl"
              >
                {isAdmin ? "⌁" : "+"}
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#b8d7df]">
                  Resumen del día
                </p>
                <h2
                  id="dashboard-summary-title"
                  className="mt-1 text-xl font-semibold"
                >
                  {isAdmin ? "Solicitudes pendientes" : "¡Hola, doctor!"}
                </h2>
              </div>
            </div>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={closeModal}
              aria-label="Cerrar resumen"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-2xl leading-none text-white/80 transition hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-white"
            >
              ×
            </button>
          </div>
        </div>

        <div className="p-6">
          <p
            id="dashboard-summary-description"
            className="text-sm leading-6 text-slate-600"
          >
            {isAdmin
              ? props.pendingRequests > 0
                ? "Hay solicitudes nuevas que esperan revisión y asignación médica."
                : "Todo está al día. Por ahora no hay solicitudes pendientes."
              : "Este es el resumen de las atenciones que requieren tu seguimiento."}
          </p>

          {isAdmin ? (
            <div className="mt-5 rounded-xl border border-[#b8d7df] bg-[#eef6f8] p-5 text-center">
              <p className="text-4xl font-semibold text-[#123f53]">
                {props.pendingRequests}
              </p>
              <p className="mt-1 text-sm font-medium text-[#315f6f]">
                {requestCountLabel(
                  props.pendingRequests,
                  "pendiente",
                  "pendientes",
                )}
              </p>
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-center">
                <p className="text-3xl font-semibold text-blue-700">
                  {props.assignedRequests}
                </p>
                <p className="mt-1 text-sm font-medium text-blue-700">
                  {requestCountLabel(
                    props.assignedRequests,
                    "asignada",
                    "asignadas",
                  )}
                </p>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center">
                <p className="text-3xl font-semibold text-emerald-700">
                  {props.acceptedRequests}
                </p>
                <p className="mt-1 text-sm font-medium text-emerald-700">
                  {requestCountLabel(
                    props.acceptedRequests,
                    "aceptada",
                    "aceptadas",
                  )}
                </p>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={closeModal}
            className="mt-6 w-full rounded-xl bg-[#123f53] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0f3445] focus:outline-none focus:ring-2 focus:ring-[#315f6f] focus:ring-offset-2"
          >
            Ver mi dashboard
          </button>
        </div>
      </section>
    </div>
  );
}
