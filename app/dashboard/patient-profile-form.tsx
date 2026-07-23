"use client";

import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type PatientProfileFormProps = {
  userId: string;
  initialData?: {
    fullName?: string | null;
    medicalRecordNumber?: string | null;
    birthDate?: string | null;
    address?: string | null;
    addressReferences?: string | null;
    latitude?: number | null;
    longitude?: number | null;
  };
};

export default function PatientProfileForm({
  userId,
  initialData,
}: PatientProfileFormProps) {
  const [fullName, setFullName] = useState(initialData?.fullName ?? "");
  const [medicalRecordNumber, setMedicalRecordNumber] = useState(
    initialData?.medicalRecordNumber ?? ""
  );
  const [birthDate, setBirthDate] = useState(initialData?.birthDate ?? "");
  const [address, setAddress] = useState(initialData?.address ?? "");
  const [addressReferences, setAddressReferences] = useState(
    initialData?.addressReferences ?? ""
  );
  const [latitude, setLatitude] = useState(
    initialData?.latitude?.toString() ?? ""
  );
  const [longitude, setLongitude] = useState(
    initialData?.longitude?.toString() ?? ""
  );

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    const supabase = createClient();

    const { error: profileError } = await supabase
      .from("profiles")
      .update({ full_name: fullName })
      .eq("id", userId);

    if (profileError) {
      setMessage(`Error: ${profileError.message}`);
      setLoading(false);
      return;
    }

    const { error: patientError } = await supabase
      .from("patient_profiles")
      .upsert({
        id: userId,
        medical_record_number: medicalRecordNumber || null,
        birth_date: birthDate || null,
        address: address || null,
        address_references: addressReferences || null,
        latitude: latitude ? Number(latitude) : null,
        longitude: longitude ? Number(longitude) : null,
        updated_at: new Date().toISOString(),
      });

    if (patientError) {
      setMessage(`Error: ${patientError.message}`);
    } else {
      setMessage("Datos del paciente guardados correctamente");
    }

    setLoading(false);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-6 space-y-5 rounded-xl border border-slate-200 p-5"
    >
      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700">
          Nombre completo
        </label>

        <input
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          required
          className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700">
          Número de expediente médico
        </label>

        <input
          value={medicalRecordNumber}
          onChange={(event) => setMedicalRecordNumber(event.target.value)}
          className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700">
          Fecha de nacimiento
        </label>

        <input
          type="date"
          value={birthDate}
          onChange={(event) => setBirthDate(event.target.value)}
          className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700">
          Dirección
        </label>

        <input
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700">
          Referencias
        </label>

        <textarea
          value={addressReferences}
          onChange={(event) => setAddressReferences(event.target.value)}
          rows={3}
          className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <input
          type="number"
          step="any"
          placeholder="Latitud"
          value={latitude}
          onChange={(event) => setLatitude(event.target.value)}
          className="rounded-lg border border-slate-300 px-4 py-3 text-slate-900"
        />

        <input
          type="number"
          step="any"
          placeholder="Longitud"
          value={longitude}
          onChange={(event) => setLongitude(event.target.value)}
          className="rounded-lg border border-slate-300 px-4 py-3 text-slate-900"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="rounded-lg bg-slate-900 px-5 py-3 font-medium text-white disabled:opacity-60"
      >
        {loading ? "Guardando..." : "Guardar datos"}
      </button>

      {message && <p className="text-sm text-slate-600">{message}</p>}
    </form>
  );
}