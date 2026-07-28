"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import ConfirmModal from "@/app/components/confirm-modal";

type CompleteRequestButtonProps = {
  requestId: string;
};

export default function CompleteRequestButton({
  requestId,
}: CompleteRequestButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [showConfirmation, setShowConfirmation] = useState(false);

  async function completeRequest() {
    setLoading(true);
    setErrorMessage("");
    setShowConfirmation(false);
    setLoading(false);
    router.refresh();
    const supabase = createClient();

    const { data, error } = await supabase
      .from("service_requests")
      .update({
        status: "finalizada",
        updated_at: new Date().toISOString(),
      })
      .eq("id", requestId)
      .eq("status", "aceptada")
      .select("id, status");

    if (error) {
      setErrorMessage(error.message);
      setLoading(false);
      return;
    }

    if (!data || data.length === 0) {
      setErrorMessage(
        "No fue posible completar la solicitud. Puede que su estado haya cambiado o falten permisos.",
      );
      setLoading(false);
      return;
    }

    router.refresh();
    setLoading(false);
  }

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={() => setShowConfirmation(true)}
        disabled={loading}
        className="cursor-pointer rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        Marcar como finalizada
      </button>
      <ConfirmModal
        open={showConfirmation}
        title="¿Finalizar esta atención?"
        description="La solicitud se marcará como finalizada y pasará al historial de atenciones."
        confirmText="Sí, finalizar"
        variant="success"
        loading={loading}
        onCancel={() => setShowConfirmation(false)}
        onConfirm={completeRequest}
      />
      {errorMessage && (
        <p className="mt-2 text-sm text-red-600">{errorMessage}</p>
      )}
    </div>
  );
}
