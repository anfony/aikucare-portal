"use client";

import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type ServiceType =
  | "videollamada"
  | "llamada"
  | "domicilio"
  | "consultorio";

type PatientAddress = {
  postalCode?: string | null;
  state?: string | null;
  municipality?: string | null;
  neighborhood?: string | null;
  street?: string | null;
  exteriorNumber?: string | null;
  interiorNumber?: string | null;
  references?: string | null;
};

type ServiceRequestFormProps = {
  userId: string;
  patientAddress?: PatientAddress;
};

export default function ServiceRequestForm({
  userId,
  patientAddress,
}: ServiceRequestFormProps) {
  const formattedPatientAddress = [
    patientAddress?.street,
    patientAddress?.exteriorNumber
      ? `EXT. ${patientAddress.exteriorNumber}`
      : null,
    patientAddress?.interiorNumber
      ? `INT. ${patientAddress.interiorNumber}`
      : null,
    patientAddress?.neighborhood,
    patientAddress?.municipality,
    patientAddress?.state,
    patientAddress?.postalCode
      ? `C.P. ${patientAddress.postalCode}`
      : null,
  ]
    .filter(Boolean)
    .join(", ");

  const [attentionAddress, setAttentionAddress] = useState(
    formattedPatientAddress
  );

  const [addressReferences, setAddressReferences] = useState(
    patientAddress?.references ?? ""
  );
  const [serviceType, setServiceType] =
    useState<ServiceType>("videollamada");
  const [reason, setReason] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    const supabase = createClient();

    const { error } = await supabase.from("service_requests").insert({
      patient_id: userId,
      service_type: serviceType,
      reason,
      symptoms,
      attention_address: attentionAddress || null,
      address_references: addressReferences || null,
      latitude: latitude ? Number(latitude) : null,
      longitude: longitude ? Number(longitude) : null,
    });

    if (error) {
      setMessage(`Error: ${error.message}`);
      setLoading(false);
      return;
    }

    setReason("");
    setSymptoms("");
    setAttentionAddress("");
    setAddressReferences("");
    setLatitude("");
    setLongitude("");
    setMessage("Solicitud creada correctamente");
    setLoading(false);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-6 space-y-5 rounded-xl border border-slate-200 p-5"
    >
      <div>
        <label
          htmlFor="serviceType"
          className="mb-2 block text-sm font-medium text-slate-700"
        >
          Tipo de servicio
        </label>

        <select
          id="serviceType"
          value={serviceType}
          onChange={(event) =>
            setServiceType(event.target.value as ServiceType)
          }
          className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900"
        >
          <option value="videollamada">Videollamada</option>
          <option value="llamada">Llamada telefónica</option>
          <option value="domicilio">Atención a domicilio</option>
          <option value="consultorio">Consulta en consultorio</option>
        </select>
      </div>

      <div>
        <label
          htmlFor="reason"
          className="mb-2 block text-sm font-medium text-slate-700"
        >
          Motivo de la solicitud
        </label>

        <textarea
          id="reason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          required
          rows={4}
          className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900"
        />
      </div>
      <div>
        <label
          htmlFor="symptoms"
          className="mb-2 block text-sm font-medium text-slate-700"
        >
          Sintomatología
        </label>

        <textarea
          id="symptoms"
          value={symptoms}
          onChange={(event) => setSymptoms(event.target.value)}
          required
          rows={4}
          className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900"
        />
      </div>

      <div>
        <label
          htmlFor="attentionAddress"
          className="mb-2 block text-sm font-medium text-slate-700"
        >
          Dirección de atención
        </label>

        <input
          id="attentionAddress"
          type="text"
          value={attentionAddress}
          onChange={(event) => setAttentionAddress(event.target.value)}
          className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900"
        />
      </div>

      <div>
        <label
          htmlFor="addressReferences"
          className="mb-2 block text-sm font-medium text-slate-700"
        >
          Referencias
        </label>

        <textarea
          id="addressReferences"
          value={addressReferences}
          onChange={(event) => setAddressReferences(event.target.value)}
          rows={3}
          className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900"
        />
      </div>

{/*      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="latitude"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Latitud
          </label>

          <input
            id="latitude"
            type="number"
            step="any"
            value={latitude}
            onChange={(event) => setLatitude(event.target.value)}
            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900"
          />
        </div>

        <div>
          <label
            htmlFor="longitude"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Longitud
          </label>

          <input
            id="longitude"
            type="number"
            step="any"
            value={longitude}
            onChange={(event) => setLongitude(event.target.value)}
            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900"
          />
        </div>
      </div> */}

      <button
        type="submit"
        disabled={loading}
        className="rounded-lg bg-slate-900 px-5 py-3 font-medium text-white disabled:opacity-60"
      >
        {loading ? "Enviando..." : "Crear solicitud"}
      </button>

      {message && (
        <p className="text-sm text-slate-600">
          {message}
        </p>
      )}
    </form>
  );
}