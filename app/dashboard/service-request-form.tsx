"use client";

import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type ServiceType = "videollamada" | "llamada" | "domicilio" | "consultorio";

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
  partnerName: string;
  patientAddress?: PatientAddress;
};

export default function ServiceRequestForm({
  userId,
  partnerName,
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
    patientAddress?.postalCode ? `C.P. ${patientAddress.postalCode}` : null,
  ]
    .filter(Boolean)
    .join(", ");

  const [attentionAddress, setAttentionAddress] = useState(
    formattedPatientAddress,
  );

  const [addressReferences, setAddressReferences] = useState(
    patientAddress?.references ?? "",
  );
  const [serviceType, setServiceType] = useState<ServiceType>("videollamada");
  const [symptoms, setSymptoms] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [requestCreated, setRequestCreated] = useState(false);
  const [medicalRecordNumber, setMedicalRecordNumber] = useState("");
  const [patientName, setPatientName] = useState("");
  const [patientAge, setPatientAge] = useState("");
  const [patientPhone, setPatientPhone] = useState("");

  function handleUseCurrentLocation() {
    setRequestCreated(false);

    if (!navigator.geolocation) {
      setMessage("Tu navegador no permite obtener la ubicación.");
      return;
    }

    setMessage("Obteniendo ubicación...");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude.toString());
        setLongitude(position.coords.longitude.toString());
        setMessage("Ubicación obtenida correctamente.");
      },
      () => {
        setMessage(
          "No fue posible obtener la ubicación. Revisa los permisos del navegador.",
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      },
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setRequestCreated(false);

    const supabase = createClient();

    const { data: createdRequest, error } = await supabase
      .from("service_requests")
      .insert({
        partner_id: userId,
        patient_id: null,
        service_type: serviceType,
        reason: symptoms.trim(),
        symptoms: symptoms.trim(),
        attention_address: attentionAddress || null,
        address_references: addressReferences || null,
        latitude: latitude ? Number(latitude) : null,
        longitude: longitude ? Number(longitude) : null,
        medical_record_number: medicalRecordNumber.trim(),
        patient_name: patientName.trim(),
        patient_age: Number(patientAge),
        patient_phone: patientPhone,
      })
      .select("id")
      .single();

    if (error) {
      setMessage(`Error: ${error.message}`);
      setLoading(false);
      return;
    }

    const { error: slackError } = await supabase.functions.invoke(
      "slack-notifications",
      {
        body: {
          type: "new_request",
          request: {
            id: createdRequest.id,
            patientName: patientName.trim(),
            patientPhone,
            medicalRecordNumber: medicalRecordNumber.trim(),
            serviceType,
            symptoms: symptoms.trim(),
            attentionAddress: attentionAddress || null,
            partnerName,
          },
        },
      },
    );

    if (slackError) {
      console.error(
        "La solicitud se creó, pero no fue posible enviar la notificación a Slack:",
        slackError.message,
      );
    }

    setSymptoms("");
    setAttentionAddress("");
    setAddressReferences("");
    setLatitude("");
    setLongitude("");
    setMessage(
      "Recibimos los datos correctamente. Nuestro equipo ya puede revisar la solicitud y asignar al médico indicado.",
    );
    setRequestCreated(true);
    setLoading(false);
    setMedicalRecordNumber("");
    setPatientName("");
    setPatientAge("");
    setPatientPhone("");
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
          htmlFor="medicalRecordNumber"
          className="mb-2 block text-sm font-medium text-slate-700"
        >
          Expediente
        </label>

        <input
          id="medicalRecordNumber"
          type="text"
          value={medicalRecordNumber}
          onChange={(event) => setMedicalRecordNumber(event.target.value)}
          required
          placeholder="Ej. EXP-2026-A123"
          className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900"
        />
      </div>

      <div>
        <label
          htmlFor="patientName"
          className="mb-2 block text-sm font-medium text-slate-700"
        >
          Nombre del paciente
        </label>

        <input
          id="patientName"
          type="text"
          value={patientName}
          onChange={(event) => setPatientName(event.target.value)}
          required
          placeholder="Nombre completo"
          className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900"
        />
      </div>
      <div>
        <label
          htmlFor="patientPhone"
          className="mb-2 block text-sm font-medium text-slate-700"
        >
          Teléfono del paciente
        </label>

        <input
          id="patientPhone"
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          maxLength={10}
          pattern="[0-9]{10}"
          value={patientPhone}
          onChange={(event) => {
            const value = event.target.value.replace(/\D/g, "").slice(0, 10);
            setPatientPhone(value);
          }}
          placeholder="5512345678"
          title="Ingresa un número mexicano de 10 dígitos"
          required
          className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900"
        />
      </div>
      <div>
        <label
          htmlFor="patientAge"
          className="mb-2 block text-sm font-medium text-slate-700"
        >
          Edad
        </label>

        <input
          id="patientAge"
          type="number"
          min={0}
          max={120}
          value={patientAge}
          onChange={(event) => setPatientAge(event.target.value)}
          required
          placeholder="Ej. 35"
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
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-900">
              Ubicación de la atención
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Usa la ubicación actual o captura las coordenadas manualmente.
            </p>
          </div>

          <button
            type="button"
            onClick={handleUseCurrentLocation}
            className="rounded-lg border border-[#123f53] px-4 py-2 text-sm font-semibold text-[#123f53] hover:bg-[#eef6f8]"
          >
            Usar mi ubicación
          </button>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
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
              min={-90}
              max={90}
              value={latitude}
              onChange={(event) => setLatitude(event.target.value)}
              placeholder="Ej. 19.177536"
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
              min={-180}
              max={180}
              value={longitude}
              onChange={(event) => setLongitude(event.target.value)}
              placeholder="Ej. -99.000015"
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900"
            />
          </div>
        </div>

        {latitude && longitude && (
          <p className="mt-3 text-xs text-slate-600">
            Coordenadas: {latitude}, {longitude}
          </p>
        )}
      </div>
      {latitude && longitude && (
        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
          <iframe
            title="Ubicación de la atención"
            src={`https://www.google.com/maps?q=${latitude},${longitude}&z=16&output=embed`}
            className="h-72 w-full"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      )}
      <button
        type="submit"
        disabled={loading}
        className="rounded-lg bg-slate-900 px-5 py-3 font-medium text-white disabled:opacity-60"
      >
        {loading ? "Enviando..." : "Crear solicitud"}
      </button>

      {message &&
        (requestCreated ? (
          <div
            role="status"
            aria-live="polite"
            className="flex gap-3 rounded-xl border border-[#b8d7df] bg-[#eef6f8] p-4 text-[#123f53]"
          >
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#123f53] text-sm font-bold text-white"
            >
              ✓
            </span>

            <div>
              <p className="font-semibold">¡Solicitud creada con éxito!</p>
              <p className="mt-1 text-sm leading-6 text-[#315f6f]">
                {message}
              </p>
            </div>
          </div>
        ) : (
          <p role="status" aria-live="polite" className="text-sm text-slate-600">
            {message}
          </p>
        ))}
    </form>
  );
}
