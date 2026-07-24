"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type CancelRequestButtonProps = {
  requestId: string;
};

export default function CancelRequestButton({
  requestId,
}: CancelRequestButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function cancelRequest() {
    const confirmed = window.confirm(
      "¿Seguro que deseas cancelar esta solicitud?",
    );

    if (!confirmed) return;

    setLoading(true);
    setErrorMessage("");

    const supabase = createClient();

    const { error } = await supabase
      .from("service_requests")
      .update({
        status: "cancelada",
        updated_at: new Date().toISOString(),
      })
      .eq("id", requestId)
      .in("status", ["pendiente", "asignada"]);

    if (error) {
      setErrorMessage(error.message);
      setLoading(false);
      return;
    }

    router.refresh();
  }

  return (
    <div>
      <button
        type="button"
        onClick={cancelRequest}
        disabled={loading}
        className="text-sm font-semibold text-red-600 transition hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? "Cancelando..." : "Cancelar solicitud"}
      </button>

      {errorMessage && (
        <p className="mt-2 text-sm text-red-600">
          {errorMessage}
        </p>
      )}
    </div>
  );
}