"use client";

import { FormEvent, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type PatientProfileFormProps = {
  userId: string;
  initialData?: {
    fullName?: string | null;
    medicalRecordNumber?: string | null;
    birthDate?: string | null;
    addressReferences?: string | null;
    postalCode?: string | null;
    state?: string | null;
    municipality?: string | null;
    neighborhood?: string | null;
    street?: string | null;
    exteriorNumber?: string | null;
    interiorNumber?: string | null;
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
  const [addressReferences, setAddressReferences] = useState(
    initialData?.addressReferences ?? ""
  );
  const [latitude, setLatitude] = useState(
    initialData?.latitude?.toString() ?? ""
  );
  const [longitude, setLongitude] = useState(
    initialData?.longitude?.toString() ?? ""
  );
  const [postalCode, setPostalCode] = useState(
    initialData?.postalCode ?? ""
  );

  const [state, setState] = useState(
    initialData?.state ?? ""
  );

  const [municipality, setMunicipality] = useState(
    initialData?.municipality ?? ""
  );

  const [neighborhood, setNeighborhood] = useState(
    initialData?.neighborhood ?? ""
  );

  const [neighborhoods, setNeighborhoods] = useState<string[]>([]);

  const [street, setStreet] = useState(
    initialData?.street ?? ""
  );

  const [exteriorNumber, setExteriorNumber] = useState(
    initialData?.exteriorNumber ?? ""
  );

  const [interiorNumber, setInteriorNumber] = useState(
    initialData?.interiorNumber ?? ""
  );
  const [searchingPostalCode, setSearchingPostalCode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function searchPostalCode(
    value: string,
    selectedNeighborhood?: string
  ) {
    if (value.length !== 5) {
      setNeighborhoods([]);
      setState("");
      setMunicipality("");
      setNeighborhood("");
      return;
    }

    setSearchingPostalCode(true);

    const supabase = createClient();

    const { data, error } = await supabase
      .from("postal_codes")
      .select("neighborhood, municipality, state")
      .eq("postal_code", value)
      .order("neighborhood");

    if (error || !data?.length) {
      setNeighborhoods([]);
      setState("");
      setMunicipality("");
      setNeighborhood("");
      setMessage("No se encontró el código postal.");
      setSearchingPostalCode(false);
      return;
    }

    const availableNeighborhoods = data.map((item) => item.neighborhood);

    setNeighborhoods(availableNeighborhoods);
    setState(data[0].state);
    setMunicipality(data[0].municipality);

    if (
      selectedNeighborhood &&
      availableNeighborhoods.includes(selectedNeighborhood)
    ) {
      setNeighborhood(selectedNeighborhood);
    } else {
      setNeighborhood(availableNeighborhoods[0]);
    }

    setMessage("");
    setSearchingPostalCode(false);
  }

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
        postal_code: postalCode || null,
        state: state.trim().toUpperCase() || null,
        municipality: municipality.trim().toUpperCase() || null,
        neighborhood: neighborhood.trim().toUpperCase() || null,
        street: street.trim().toUpperCase() || null,
        exterior_number: exteriorNumber.trim().toUpperCase() || null,
        interior_number: interiorNumber.trim().toUpperCase() || null,
        address_references:
          addressReferences.trim().toUpperCase() || null,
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
  
  useEffect(() => {
    if (postalCode.length === 5) {
      searchPostalCode(postalCode, neighborhood);
    }
    // Solo queremos cargar el catálogo inicial al abrir el perfil.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
        <label
          htmlFor="postalCode"
          className="mb-2 block text-sm font-medium text-slate-700"
        >
          Código postal
        </label>

        <input
          id="postalCode"
          type="text"
          inputMode="numeric"
          maxLength={5}
          value={postalCode}
          onChange={(event) => {
            const value = event.target.value.replace(/\D/g, "");
            setPostalCode(value);
            searchPostalCode(value);
          }}
          className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900"
        />

        {searchingPostalCode && (
          <p className="mt-2 text-sm text-slate-500">
            Buscando código postal...
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="state"
          className="mb-2 block text-sm font-medium text-slate-700"
        >
          Estado
        </label>

        <input
          id="state"
          value={state}
          readOnly
          className="w-full rounded-lg border border-slate-300 bg-slate-100 px-4 py-3 text-slate-700"
        />
      </div>

      <div>
        <label
          htmlFor="municipality"
          className="mb-2 block text-sm font-medium text-slate-700"
        >
          Alcaldía o municipio
        </label>

        <input
          id="municipality"
          value={municipality}
          readOnly
          className="w-full rounded-lg border border-slate-300 bg-slate-100 px-4 py-3 text-slate-700"
        />
      </div>

      <div>
        <label
          htmlFor="neighborhood"
          className="mb-2 block text-sm font-medium text-slate-700"
        >
          Colonia
        </label>

        <select
          id="neighborhood"
          value={neighborhood}
          onChange={(event) => setNeighborhood(event.target.value)}
          disabled={!neighborhoods.length}
          className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900 disabled:bg-slate-100"
        >
          <option value="">Selecciona una colonia</option>

          {neighborhoods.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label
          htmlFor="street"
          className="mb-2 block text-sm font-medium text-slate-700"
        >
          Calle
        </label>

        <input
          id="street"
          value={street}
          onChange={(event) => setStreet(event.target.value.toUpperCase())}
          className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="exteriorNumber"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Número exterior
          </label>

          <input
            id="exteriorNumber"
            value={exteriorNumber}
            onChange={(event) =>
              setExteriorNumber(event.target.value.toUpperCase())
            }
            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900"
          />
        </div>

        <div>
          <label
            htmlFor="interiorNumber"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Número interior
          </label>

          <input
            id="interiorNumber"
            value={interiorNumber}
            onChange={(event) =>
              setInteriorNumber(event.target.value.toUpperCase())
            }
            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900"
          />
        </div>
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

{/*      <div className="grid gap-4 sm:grid-cols-2">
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
      </div> */}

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