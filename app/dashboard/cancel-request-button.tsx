"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import ConfirmModal from "@/app/components/confirm-modal";

type CancelRequestButtonProps = {
  requestId: string;
};

export default function CancelRequestButton({
  requestId,
}: CancelRequestButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [showConfirmation, setShowConfirmation] = useState(false);

  async function cancelRequest() {
    setLoading(true);
    setErrorMessage("");

    const supabase = createClient();

    const { data, error } = await supabase
      .from("service_requests")
      .update({
        status: "cancelada",
        updated_at: new Date().toISOString(),
      })
      .eq("id", requestId)
      .in("status", ["pendiente", "asignada", "aceptada"])
      .select("id, status");

    if (error) {
      setErrorMessage(error.message);
      setLoading(false);
      return;
    }

    if (!data || data.length === 0) {
      setErrorMessage(
        "No fue posible cancelar la solicitud. Puede que su estado haya cambiado o falten permisos.",
      );
      setLoading(false);
      return;
    }

    setShowConfirmation(false);
    setLoading(false);
    router.refresh();
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setShowConfirmation(true)}
        disabled={loading}
        className="cursor-pointer text-sm font-semibold text-red-600 transition hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        Cancelar solicitud
      </button>
      <ConfirmModal
        open={showConfirmation}
        title="¿Cancelar esta solicitud?"
        description="La solicitud dejará de estar activa y ya no podrá ser atendida por un doctor."
        confirmText="Sí, cancelar"
        variant="danger"
        loading={loading}
        onCancel={() => setShowConfirmation(false)}
        onConfirm={cancelRequest}
      />
      {errorMessage && (
        <p className="mt-2 text-sm text-red-600">{errorMessage}</p>
      )}
    </div>
  );
}
