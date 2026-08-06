"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
  const router = useRouter();
  const [doctorId, setDoctorId] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"error" | "success" | null>(
    null,
  );

  async function handleAssign() {
    if (!doctorId) {
      setMessage("Selecciona un médico antes de continuar.");
      setMessageType("error");
      return;
    }

    setLoading(true);
    setMessage("");
    setMessageType(null);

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
      console.error("Error al asignar médico:", error.message);
      setMessage(
        "No fue posible asignar al médico. Inténtalo nuevamente en unos momentos.",
      );
      setMessageType("error");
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

      }

      setMessage(
        "La solicitud quedó actualizada. En un momento verás la información más reciente.",
      );
      setMessageType("success");
      window.setTimeout(() => router.refresh(), 1800);
      return;
    }

    setLoading(false);
  }

  return (
    <div className="mt-3 w-full min-w-0 sm:max-w-xl">
      <div className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <select
          value={doctorId}
          onChange={(event) => setDoctorId(event.target.value)}
          disabled={loading}
          className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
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
          className="w-full rounded-lg bg-[#123f53] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0f3445] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {messageType === "success"
            ? "Actualizando..."
            : loading
              ? "Asignando..."
              : "Asignar"}
        </button>
      </div>

      {message &&
        (messageType === "success" ? (
          <div
            role="status"
            aria-live="polite"
            className="mt-3 flex gap-3 rounded-xl border border-[#b8d7df] bg-[#eef6f8] p-4 text-[#123f53]"
          >
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#123f53] text-sm font-bold text-white"
            >
              ✓
            </span>

            <div>
              <p className="text-sm font-semibold">
                ¡Médico asignado con éxito!
              </p>
              <p className="mt-1 text-xs leading-5 text-[#315f6f]">
                {message}
              </p>
            </div>
          </div>
        ) : (
          <p
            role="alert"
            className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {message}
          </p>
        ))}
    </div>
  );
}
