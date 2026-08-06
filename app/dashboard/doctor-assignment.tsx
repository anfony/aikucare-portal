"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Doctor = {
  id: string;
  full_name: string | null;
};

type DoctorAssignmentProps = {
  requestId: string;
  doctors: Doctor[];
};

export default function DoctorAssignment({
  requestId,
  doctors,
}: DoctorAssignmentProps) {
  const [doctorId, setDoctorId] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleAssign() {
    if (!doctorId) {
      setMessage("Selecciona un doctor");
      return;
    }

    setLoading(true);
    setMessage("");

    const supabase = createClient();

    const { error } = await supabase
      .from("service_requests")
      .update({
        doctor_id: doctorId,
        status: "asignada",
        updated_at: new Date().toISOString(),
      })
      .eq("id", requestId);

    if (error) {
      setMessage(`Error: ${error.message}`);
    } else {
      const { error: slackError } = await supabase.functions.invoke(
        "slack-doctor-assignment",
        {
          body: {
            requestId,
            doctorId,
          },
        },
      );

      if (slackError) {
        console.error(
          "El médico fue asignado, pero no se pudo enviar la notificación a Slack:",
          slackError.message,
        );

        setMessage(
          "Doctor asignado correctamente, pero no se pudo enviar la notificación.",
        );
      } else {
        setMessage("Doctor asignado y notificado correctamente");
      }
    }

    setLoading(false);
  }

  return (
    <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
      <select
        value={doctorId}
        onChange={(event) => setDoctorId(event.target.value)}
        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
      >
        <option value="">Selecciona un doctor</option>

        {doctors.map((doctor) => (
          <option key={doctor.id} value={doctor.id}>
            {doctor.full_name || "Doctor sin nombre"}
          </option>
        ))}
      </select>

      <button
        type="button"
        onClick={handleAssign}
        disabled={loading}
        className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
      >
        {loading ? "Asignando..." : "Asignar"}
      </button>

      {message && <p className="text-xs text-slate-500">{message}</p>}
    </div>
  );
}
