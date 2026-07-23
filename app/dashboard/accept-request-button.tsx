"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type AcceptRequestButtonProps = {
  requestId: string;
};

export default function AcceptRequestButton({
  requestId,
}: AcceptRequestButtonProps) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleAccept() {
    setLoading(true);
    setMessage("");

    const supabase = createClient();

    const { error } = await supabase.rpc("accept_service_request", {
      p_request_id: requestId,
    });

    if (error) {
      setMessage(error.message);
      setLoading(false);
      return;
    }

    setMessage("Solicitud aceptada");
    setLoading(false);
    window.location.reload();
  }

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={handleAccept}
        disabled={loading}
        className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
      >
        {loading ? "Aceptando..." : "Aceptar solicitud"}
      </button>

      {message && (
        <p className="mt-2 text-xs text-slate-500">
          {message}
        </p>
      )}
    </div>
  );
}