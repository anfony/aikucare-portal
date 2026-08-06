"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  deactivateUserAction,
  getUserActiveRequestsAction,
  activateUserAction,
} from "./actions";

type DeactivateUserButtonProps = {
  userId: string;
  userName: string;
  userEmail: string;
  active: boolean;
};

type RequestSummary = {
  pending: number;
  accepted: number;
  total: number;
};

export default function DeactivateUserButton({
  userId,
  userName,
  userEmail,
  active,
}: DeactivateUserButtonProps) {
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [deactivating, setDeactivating] = useState(false);
  const [message, setMessage] = useState("");
  const [summary, setSummary] = useState<RequestSummary>({
    pending: 0,
    accepted: 0,
    total: 0,
  });

  async function openModal() {
    setOpen(true);
    setLoadingSummary(true);
    setMessage("");

    const result = await getUserActiveRequestsAction(userId);

    if (!result.success) {
      setMessage(
        result.message ||
          "No fue posible consultar las solicitudes del usuario.",
      );
      setLoadingSummary(false);
      return;
    }

    setSummary({
      pending: result.pending,
      accepted: result.accepted,
      total: result.total,
    });

    setLoadingSummary(false);
  }

  function closeModal() {
    if (deactivating) return;

    setOpen(false);
    setMessage("");
  }

  async function deactivateUser() {
    setDeactivating(true);
    setMessage("");

    const result = await deactivateUserAction(userId);

    if (!result.success) {
      setMessage(result.message || "No fue posible desactivar al usuario.");
      setDeactivating(false);
      return;
    }

    setOpen(false);
    setDeactivating(false);
    router.refresh();
  }

  async function activateUser() {
    setDeactivating(true);
    setMessage("");

    const result = await activateUserAction(userId);

    if (!result.success) {
      setMessage(result.message || "No fue posible activar al usuario.");
      setDeactivating(false);
      return;
    }

    setDeactivating(false);
    router.refresh();
  }
  return (
    <>
      {active ? (
        <button
          type="button"
          onClick={openModal}
          disabled={deactivating}
          className="inline-flex w-full cursor-pointer items-center justify-center rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-center text-sm font-semibold text-amber-700 transition hover:border-amber-400 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Desactivar usuario
        </button>
      ) : (
        <button
          type="button"
          onClick={activateUser}
          disabled={deactivating}
          className="inline-flex w-full cursor-pointer items-center justify-center rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2 text-center text-sm font-semibold text-emerald-700 transition hover:border-emerald-400 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {deactivating ? "Activando..." : "Activar usuario"}
        </button>
      )}

      {open && active && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="border-b border-slate-100 bg-[#f4f9fb] px-6 py-5">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xl font-bold text-amber-700">
                  !
                </div>

                <div>
                  <h2 className="text-lg font-bold text-[#123f53]">
                    ¿Desactivar a {userName}?
                  </h2>
                  <p className="mt-1 break-all text-sm font-medium text-[#315f6f]">
                    {userEmail}
                  </p>
                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    El usuario conservará su información y su historial, pero ya
                    no podrá utilizar el portal.
                  </p>
                </div>
              </div>
            </div>

            <div className="px-6 py-5">
              {loadingSummary ? (
                <div className="rounded-xl bg-slate-50 px-4 py-5 text-center text-sm text-slate-500">
                  Consultando solicitudes activas...
                </div>
              ) : (
                <div>
                  <p className="text-sm font-semibold text-slate-700">
                    Solicitudes activas asociadas
                  </p>

                  <div className="mt-3 grid grid-cols-3 gap-3">
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-center">
                      <p className="text-2xl font-bold text-amber-700">
                        {summary.pending}
                      </p>
                      <p className="mt-1 text-xs font-medium text-amber-800">
                        Pendientes
                      </p>
                    </div>

                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-center">
                      <p className="text-2xl font-bold text-emerald-700">
                        {summary.accepted}
                      </p>
                      <p className="mt-1 text-xs font-medium text-emerald-800">
                        Aceptadas
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
                      <p className="text-2xl font-bold text-[#123f53]">
                        {summary.total}
                      </p>
                      <p className="mt-1 text-xs font-medium text-slate-600">
                        Total
                      </p>
                    </div>
                  </div>

                  {summary.total > 0 && (
                    <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800">
                      Las solicitudes permanecerán registradas. Un administrador
                      deberá revisarlas o reasignarlas posteriormente.
                    </div>
                  )}
                </div>
              )}

              {message && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {message}
                </div>
              )}

              <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={deactivating}
                  className="cursor-pointer rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Volver
                </button>

                <button
                  type="button"
                  onClick={deactivateUser}
                  disabled={loadingSummary || deactivating || !!message}
                  className="cursor-pointer rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {deactivating ? "Desactivando..." : "Sí, desactivar usuario"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
