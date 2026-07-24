"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type CompleteRequestButtonProps = {
  requestId: string;
};

export default function CompleteRequestButton({
  requestId,
}: CompleteRequestButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function completeRequest() {
    setLoading(true);
    setErrorMessage("");

    const supabase = createClient();

    const { error } = await supabase
      .from("service_requests")
      .update({
        status: "completada",
        updated_at: new Date().toISOString(),
      })
      .eq("id", requestId)
      .eq("status", "aceptada");

    if (error) {
      setErrorMessage(error.message);
      setLoading(false);
      return;
    }

    router.refresh();
  }

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={completeRequest}
        disabled={loading}
        className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? "Actualizando..." : "Marcar como completada"}
      </button>

      {errorMessage && (
        <p className="mt-2 text-sm text-red-600">
          {errorMessage}
        </p>
      )}
    </div>
  );
}