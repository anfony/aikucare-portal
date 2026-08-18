"use client";

import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { createServiceRequestAction } from "@/app/actions/create-service-request";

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

type PartnerOption = {
  id: string;
  name: string;
};

type ServiceRequestFormProps = {
  userId: string;
  currentUserRole: "admin" | "partner";
  partners: PartnerOption[];
  patientAddress?: PatientAddress;
};

function getTodayInMexico() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Mexico_City",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

const serviceOptions: {
  value: ServiceType;
  label: string;
  description: string;
  icon: string;
}[] = [
  {
    value: "videollamada",
    label: "Videollamada",
    description: "Atención médica por video",
    icon: "◉",
  },
  {
    value: "llamada",
    label: "Llamada",
    description: "Orientación por teléfono",
    icon: "☎",
  },
  {
    value: "domicilio",
    label: "A domicilio",
    description: "Atención en la ubicación indicada",
    icon: "⌂",
  },
  {
    value: "consultorio",
    label: "Consultorio",
    description: "Consulta médica presencial",
    icon: "✚",
  },
];

export default function ServiceRequestForm({
  userId,
  currentUserRole,
  partners,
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
  const [requestDate, setRequestDate] = useState(getTodayInMexico);
  const [selectedPartnerId, setSelectedPartnerId] = useState(
    currentUserRole === "partner" &&
      partners.some((partner) => partner.id === userId)
      ? userId
      : (partners[0]?.id ?? ""),
  );

  const selectedPartner = partners.find(
    (partner) => partner.id === selectedPartnerId,
  );

  const requiredFields = [
    requestDate,
    selectedPartnerId,
    serviceType,
    medicalRecordNumber,
    patientName,
    patientAge,
    patientPhone.length === 10 ? patientPhone : "",
    symptoms,
  ];
  const completedFields = requiredFields.filter((field) => field.trim()).length;
  const progress = Math.round((completedFields / requiredFields.length) * 100);
  const selectedService = serviceOptions.find(
    (option) => option.value === serviceType,
  );

  const inputClasses =
    "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-[#238c85] focus:ring-4 focus:ring-[#238c85]/10";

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
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setRequestCreated(false);

    const result = await createServiceRequestAction({
      partnerId: selectedPartnerId,
      requestDate,
      serviceType,
      symptoms,
      attentionAddress,
      addressReferences,
      latitude,
      longitude,
      medicalRecordNumber,
      patientName,
      patientAge,
      patientPhone,
    });

    if (!result.success) {
      setMessage(`Error: ${result.message}`);
      setLoading(false);
      return;
    }

    const supabase = createClient();
    const { error: slackError } = await supabase.functions.invoke(
      "slack-notifications",
      {
        body: {
          type: "new_request",
          request: {
            id: result.requestId,
            patientName: patientName.trim(),
            patientPhone,
            medicalRecordNumber: medicalRecordNumber.trim(),
            serviceType,
            symptoms: symptoms.trim(),
            attentionAddress: attentionAddress || null,
            partnerName: result.partnerName,
            requestDate,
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
    setMedicalRecordNumber("");
    setPatientName("");
    setPatientAge("");
    setPatientPhone("");
    setRequestDate(getTodayInMexico());
    setMessage(
      "Recibimos los datos correctamente. Nuestro equipo ya puede revisar la solicitud y asignar al médico indicado.",
    );
    setRequestCreated(true);
    setLoading(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <section className="relative overflow-hidden rounded-[24px] bg-[#123f53] p-5 text-white shadow-lg shadow-[#123f53]/15 sm:p-7">
        <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#75d7c4]/15 blur-2xl" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#b8e8df]">
              Nueva atención médica
            </span>
            <h2 className="mt-3 text-2xl font-bold">
              Cuéntanos cómo podemos ayudarte
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-cyan-50/75">
              Completa los datos del paciente y describe la atención requerida.
            </p>
          </div>

          <div className="w-full sm:max-w-xs">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>Solicitud completada</span>
              <span>{progress}%</span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-[#75d7c4] transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-cyan-50/65">
              {completedFields} de {requiredFields.length} datos requeridos
            </p>
          </div>
        </div>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-6">
          <section className="rounded-[22px] border border-[#dcebed] bg-white p-5 shadow-sm transition hover:shadow-md sm:p-7">
            <div className="mb-5 flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eef6f8] font-bold text-[#123f53]">
                1
              </span>
              <div>
                <h3 className="text-lg font-bold text-[#123f53]">
                  Datos de la solicitud
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Indica la fecha y el partner responsable de la solicitud.
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="requestDate"
                  className="mb-2 block text-sm font-semibold text-[#123f53]"
                >
                  Fecha de la solicitud
                </label>
                <input
                  id="requestDate"
                  type="date"
                  value={requestDate}
                  onChange={(event) => setRequestDate(event.target.value)}
                  required
                  className={inputClasses}
                />
              </div>

              <div>
                <label
                  htmlFor="partnerId"
                  className="mb-2 block text-sm font-semibold text-[#123f53]"
                >
                  Nombre del partner
                </label>
                <select
                  id="partnerId"
                  value={selectedPartnerId}
                  onChange={(event) => setSelectedPartnerId(event.target.value)}
                  required
                  disabled={partners.length === 0}
                  className={inputClasses}
                >
                  <option value="" disabled>
                    {partners.length === 0
                      ? "No hay partners activos"
                      : "Selecciona un partner"}
                  </option>
                  {partners.map((partner) => (
                    <option key={partner.id} value={partner.id}>
                      {partner.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          <section className="rounded-[22px] border border-[#dcebed] bg-white p-5 shadow-sm transition hover:shadow-md sm:p-7">
            <div className="mb-5 flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eef6f8] font-bold text-[#123f53]">
                2
              </span>
              <div>
                <h3 className="text-lg font-bold text-[#123f53]">
                  Tipo de atención
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Selecciona la modalidad más adecuada para el paciente.
                </p>
              </div>
            </div>

            <fieldset>
              <legend className="sr-only">Tipo de servicio</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {serviceOptions.map((option) => {
                  const selected = serviceType === option.value;

                  return (
                    <label
                      key={option.value}
                      className={`cursor-pointer rounded-xl border p-4 transition ${
                        selected
                          ? "border-[#238c85] bg-[#eef8f7] shadow-sm ring-1 ring-[#238c85]"
                          : "border-slate-200 bg-white hover:border-[#b8d7df] hover:bg-slate-50"
                      }`}
                    >
                      <input
                        type="radio"
                        name="serviceType"
                        value={option.value}
                        checked={selected}
                        onChange={() => setServiceType(option.value)}
                        className="sr-only"
                      />
                      <span className="flex items-start gap-3">
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg ${
                            selected
                              ? "bg-[#123f53] text-white"
                              : "bg-slate-100 text-[#315f6f]"
                          }`}
                        >
                          {option.icon}
                        </span>
                        <span>
                          <span className="block text-sm font-semibold text-slate-900">
                            {option.label}
                          </span>
                          <span className="mt-1 block text-xs leading-5 text-slate-500">
                            {option.description}
                          </span>
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </section>

          <section className="rounded-[22px] border border-[#dcebed] bg-white p-5 shadow-sm transition hover:shadow-md sm:p-7">
            <div className="mb-5 flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eef6f8] font-bold text-[#123f53]">
                3
              </span>
              <div>
                <h3 className="text-lg font-bold text-[#123f53]">
                  Datos del paciente
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Verifica cuidadosamente la información de identificación.
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="medicalRecordNumber"
                  className="mb-2 block text-sm font-semibold text-[#123f53]"
                >
                  Expediente
                </label>
                <input
                  id="medicalRecordNumber"
                  value={medicalRecordNumber}
                  onChange={(event) =>
                    setMedicalRecordNumber(event.target.value)
                  }
                  required
                  placeholder="Ej. EXP-2026-A123"
                  className={inputClasses}
                />
              </div>

              <div>
                <label
                  htmlFor="patientAge"
                  className="mb-2 block text-sm font-semibold text-[#123f53]"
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
                  className={inputClasses}
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="patientName"
                  className="mb-2 block text-sm font-semibold text-[#123f53]"
                >
                  Nombre completo
                </label>
                <input
                  id="patientName"
                  value={patientName}
                  onChange={(event) => setPatientName(event.target.value)}
                  required
                  placeholder="Nombre completo del paciente"
                  className={inputClasses}
                />
              </div>

              <div className="sm:col-span-2">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <label
                    htmlFor="patientPhone"
                    className="text-sm font-semibold text-[#123f53]"
                  >
                    Teléfono del paciente
                  </label>
                  <span className="text-xs text-slate-400">
                    {patientPhone.length}/10
                  </span>
                </div>
                <input
                  id="patientPhone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  maxLength={10}
                  pattern="[0-9]{10}"
                  value={patientPhone}
                  onChange={(event) => {
                    const value = event.target.value
                      .replace(/\D/g, "")
                      .slice(0, 10);
                    setPatientPhone(value);
                  }}
                  placeholder="5512345678"
                  title="Ingresa un número mexicano de 10 dígitos"
                  required
                  className={inputClasses}
                />
              </div>
            </div>
          </section>

          <section className="rounded-[22px] border border-[#dcebed] bg-white p-5 shadow-sm transition hover:shadow-md sm:p-7">
            <div className="mb-5 flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eef6f8] font-bold text-[#123f53]">
                4
              </span>
              <div>
                <h3 className="text-lg font-bold text-[#123f53]">
                  Motivo de la atención
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Describe síntomas, molestias y cualquier dato relevante.
                </p>
              </div>
            </div>

            <label
              htmlFor="symptoms"
              className="mb-2 block text-sm font-semibold text-[#123f53]"
            >
              Sintomatología
            </label>
            <textarea
              id="symptoms"
              value={symptoms}
              onChange={(event) => setSymptoms(event.target.value)}
              required
              rows={6}
              placeholder="Ej. Dolor de cabeza, fiebre desde hace dos días..."
              className={`${inputClasses} resize-y`}
            />
            <p className="mt-2 flex items-center justify-between gap-3 text-xs text-slate-500">
              <span>Incluye desde cuándo comenzaron los síntomas.</span>
              <span>{symptoms.length} caracteres</span>
            </p>
          </section>

          <section className="rounded-[22px] border border-[#dcebed] bg-white p-5 shadow-sm transition hover:shadow-md sm:p-7">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eef6f8] font-bold text-[#123f53]">
                  5
                </span>
                <div>
                  <h3 className="text-lg font-bold text-[#123f53]">
                    Ubicación de la atención
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Dirección, referencias y coordenadas del servicio.
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-500">
                {serviceType === "domicilio" ? "Recomendado" : "Opcional"}
              </span>
            </div>

            <div className="space-y-5">
              <div>
                <label
                  htmlFor="attentionAddress"
                  className="mb-2 block text-sm font-semibold text-[#123f53]"
                >
                  Dirección de atención
                </label>
                <input
                  id="attentionAddress"
                  value={attentionAddress}
                  onChange={(event) => setAttentionAddress(event.target.value)}
                  className={inputClasses}
                  placeholder="Calle, número, colonia y municipio"
                />
              </div>

              <div>
                <label
                  htmlFor="addressReferences"
                  className="mb-2 block text-sm font-semibold text-[#123f53]"
                >
                  Referencias
                </label>
                <textarea
                  id="addressReferences"
                  value={addressReferences}
                  onChange={(event) => setAddressReferences(event.target.value)}
                  rows={3}
                  className={`${inputClasses} resize-y`}
                  placeholder="Color de fachada, entre calles o indicaciones"
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Coordenadas
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Usa tu ubicación actual o captura los datos manualmente.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleUseCurrentLocation}
                    className="rounded-lg border border-[#123f53] bg-white px-4 py-2 text-sm font-semibold text-[#123f53] transition hover:bg-[#eef6f8]"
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
                      className={inputClasses}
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
                      className={inputClasses}
                    />
                  </div>
                </div>
              </div>

              {latitude && longitude && (
                <div className="overflow-hidden rounded-xl border border-slate-200">
                  <iframe
                    title="Ubicación de la atención"
                    src={`https://www.google.com/maps?q=${latitude},${longitude}&z=16&output=embed`}
                    className="h-64 w-full"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              )}
            </div>
          </section>
        </div>

        <aside className="rounded-[22px] border border-[#dcebed] bg-white p-5 shadow-md shadow-slate-200/50 lg:sticky lg:top-6">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-bold text-[#123f53]">Resumen</h3>
            <span className="rounded-full bg-[#e8f8f6] px-2.5 py-1 text-[11px] font-semibold text-[#19766f]">
              Vista previa
            </span>
          </div>
          <p className="mt-2 text-xs leading-5 text-slate-500">
            Confirma los datos principales antes de crear la solicitud.
          </p>

          <div className="mt-5 rounded-2xl bg-gradient-to-br from-[#123f53] to-[#315f6f] p-5 text-white">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-lg">
              {selectedService?.icon}
            </span>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-cyan-50/60">
              Servicio
            </p>
            <p className="mt-1 font-bold">{selectedService?.label}</p>
          </div>

          <dl className="mt-5 space-y-4">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Fecha de la solicitud
              </dt>
              <dd className="mt-1 text-sm font-medium text-slate-800">
                {requestDate
                  ? new Intl.DateTimeFormat("es-MX", {
                      dateStyle: "long",
                      timeZone: "UTC",
                    }).format(new Date(`${requestDate}T12:00:00.000Z`))
                  : "Sin completar"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Partner
              </dt>
              <dd className="mt-1 text-sm font-medium text-slate-800">
                {selectedPartner?.name ?? "Sin completar"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Paciente
              </dt>
              <dd className="mt-1 text-sm font-medium text-slate-800">
                {patientName.trim() || "Sin completar"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Expediente
              </dt>
              <dd className="mt-1 text-sm font-medium text-slate-800">
                {medicalRecordNumber.trim() || "Sin completar"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Teléfono
              </dt>
              <dd className="mt-1 text-sm font-medium text-slate-800">
                {patientPhone || "Sin completar"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Ubicación
              </dt>
              <dd className="mt-1 line-clamp-3 text-sm leading-5 text-slate-600">
                {attentionAddress.trim() || "Sin ubicación registrada"}
              </dd>
            </div>
          </dl>

          <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800">
            Este portal no sustituye a los servicios de emergencia.
          </div>
        </aside>
      </div>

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
          <p
            role="status"
            aria-live="polite"
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600"
          >
            {message}
          </p>
        ))}

      <div className="sticky bottom-4 z-20 flex flex-col gap-3 rounded-2xl border border-[#dcebed] bg-white/95 p-4 shadow-xl shadow-[#123f53]/10 backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-5 text-slate-500">
          Revisa los datos del paciente antes de enviar la solicitud.
        </p>
        <button
          type="submit"
          disabled={loading || partners.length === 0}
          className="w-full rounded-xl bg-[#123f53] px-6 py-3 font-semibold text-white shadow-md shadow-[#123f53]/20 transition hover:-translate-y-0.5 hover:bg-[#0d3141] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {loading ? "Creando solicitud..." : "Crear solicitud"}
        </button>
      </div>
    </form>
  );
}
