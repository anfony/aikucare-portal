import Link from "next/link";
import { redirect } from "next/navigation";
import PortalShell from "@/app/components/portal-shell";
import { createAdminClient } from "@/lib/supabase/admin";
import RequestDetailButton from "./request-detail-button";
import DoctorAssignment from "@/app/dashboard/doctor-assignment";
import CancelRequestButton from "@/app/dashboard/cancel-request-button";
import EditServiceRequestButton from "@/app/dashboard/edit-service-request-button";
import { createClient } from "@/lib/supabase/server";

type AdminRequestsPageProps = {
  searchParams: Promise<{
    page?: string | string[];
    status?: string | string[];
    partner?: string | string[];
    doctor?: string | string[];
    pageSize?: string | string[];
  }>;
};

function firstValue(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

const allowedStatuses = [
  "todos",
  "pendiente",
  "asignada",
  "aceptada",
  "finalizada",
  "cancelada",
];

function formatServiceType(serviceType: string) {
  const labels: Record<string, string> = {
    llamada: "Consulta por llamada",
    domicilio: "Atención a domicilio",
    videollamada: "Consulta por videollamada",
  };

  return labels[serviceType] ?? serviceType;
}

function formatRequestDate(date: string) {
  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(date));
}

function getStatusStyles(status: string) {
  const styles: Record<string, string> = {
    pendiente: "bg-amber-100 text-amber-700",
    asignada: "bg-blue-100 text-blue-700",
    aceptada: "bg-emerald-100 text-emerald-700",
    finalizada: "bg-green-100 text-green-700",
    cancelada: "bg-red-100 text-red-700",
  };

  return styles[status] ?? "bg-slate-100 text-slate-700";
}

const requestSectionDefinitions = [
  {
    status: "pendiente",
    title: "Pendientes de asignación",
    description: "Solicitudes nuevas que requieren asignar un médico.",
    accent: "border-amber-200 bg-amber-50/70",
    countStyle: "bg-amber-100 text-amber-800",
  },
  {
    status: "asignada",
    title: "Asignadas",
    description: "Solicitudes que ya tienen un médico asignado.",
    accent: "border-blue-200 bg-blue-50/60",
    countStyle: "bg-blue-100 text-blue-800",
  },
  {
    status: "aceptada",
    title: "Aceptadas",
    description: "Atenciones aceptadas por el médico.",
    accent: "border-emerald-200 bg-emerald-50/60",
    countStyle: "bg-emerald-100 text-emerald-800",
  },
  {
    status: "finalizada",
    title: "Finalizadas",
    description: "Solicitudes atendidas y concluidas.",
    accent: "border-green-200 bg-green-50/60",
    countStyle: "bg-green-100 text-green-800",
  },
  {
    status: "cancelada",
    title: "Canceladas",
    description: "Solicitudes canceladas antes de concluir la atención.",
    accent: "border-red-200 bg-red-50/60",
    countStyle: "bg-red-100 text-red-800",
  },
] as const;

export default async function AdminRequestsPage({
  searchParams,
}: AdminRequestsPageProps) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const { data: currentProfile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .single();

  if (currentProfile?.role !== "admin") {
    redirect("/dashboard");
  }

  const params = await searchParams;
  const currentPartner = firstValue(params.partner) ?? "todos";
  const currentDoctor = firstValue(params.doctor) ?? "todos";
  const requestedPageSize = Number(firstValue(params.pageSize));
  const pageSize = [10, 15, 20].includes(requestedPageSize)
    ? requestedPageSize
    : 10;
  const requestedPage = Number(firstValue(params.page) ?? "1");

  const currentPage =
    Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  const requestedStatus = firstValue(params.status) ?? "todos";

  const currentStatus = allowedStatuses.includes(requestedStatus)
    ? requestedStatus
    : "todos";

  const from = (currentPage - 1) * pageSize;
  const to = from + pageSize - 1;

  const adminClient = createAdminClient();

  const {
    data: { users: authUsers },
    error: authUsersError,
  } = await adminClient.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });

  if (authUsersError) {
    console.error(
      "Error consultando correos de usuarios:",
      authUsersError.message,
    );
  }

  let requestsQuery = supabase
    .from("service_requests")
    .select(
      `
    id,
    service_type,
    reason,
    symptoms,
    status,
    requested_at,
    request_date,
    patient_id,
    partner_id,
    doctor_id,
    patient_name,
    medical_record_number,
    patient_age,
    patient_phone,
    attention_address,
    address_references,
    latitude,
    longitude
  `,
      { count: "exact" },
    )
    .order("requested_at", { ascending: false });

  if (currentStatus !== "todos") {
    requestsQuery = requestsQuery.eq("status", currentStatus);
  }

  if (currentPartner !== "todos") {
    requestsQuery = requestsQuery.eq("partner_id", currentPartner);
  }

  if (currentDoctor !== "todos") {
    requestsQuery = requestsQuery.eq("doctor_id", currentDoctor);
  }

  const {
    data: requests,
    count,
    error: requestsError,
  } = await requestsQuery.range(from, to);

  if (requestsError) {
    console.error("Error al consultar solicitudes:", requestsError.message);
  }

  const patientIds = [
    ...new Set(
      (requests ?? []).map((request) => request.patient_id).filter(Boolean),
    ),
  ];

  const doctorIds = [
    ...new Set(
      (requests ?? []).map((request) => request.doctor_id).filter(Boolean),
    ),
  ];

  const partnerIds = [
    ...new Set(
      (requests ?? []).map((request) => request.partner_id).filter(Boolean),
    ),
  ];

  const [{ data: patientProfiles }, { data: relatedProfiles }] =
    await Promise.all([
      patientIds.length
        ? supabase
            .from("patient_profiles")
            .select(
              `
            id,
            medical_record_number,
            birth_date,
            patient_phone,
            patient_age,
            address_references,
            postal_code,
            state,
            municipality,
            neighborhood,
            street,
            exterior_number,
            interior_number
          `,
            )
            .in("id", patientIds)
        : Promise.resolve({ data: [] }),

      [...patientIds, ...doctorIds, ...partnerIds].length
        ? supabase
            .from("profiles")
            .select("id, full_name")
            .in("id", [
              ...new Set([...patientIds, ...doctorIds, ...partnerIds]),
            ])
        : Promise.resolve({ data: [] }),
    ]);

  const profileById = new Map(
    (relatedProfiles ?? []).map((profile) => [profile.id, profile]),
  );

  const patientProfileById = new Map(
    (patientProfiles ?? []).map((patient) => [patient.id, patient]),
  );

  const emailById = new Map(
    (authUsers ?? []).map((authUser) => [
      authUser.id,
      authUser.email ?? "Correo no disponible",
    ]),
  );

  const { data: doctorProfiles, error: doctorsError } = await supabase
    .from("profiles")
    .select("id, full_name")
    .eq("role", "doctor")
    .eq("active", true)
    .order("full_name");

  if (doctorsError) {
    console.error("Error al consultar médicos:", doctorsError.message);
  }

  const { data: partnerProfiles, error: partnersError } = await supabase
    .from("profiles")
    .select("id, full_name")
    .eq("role", "partner")
    .eq("active", true)
    .order("full_name");

  if (partnersError) {
    console.error("Error al consultar partners:", partnersError.message);
  }

  const doctors =
    doctorProfiles?.map((doctor) => ({
      id: doctor.id,
      full_name: doctor.full_name,
    })) ?? [];

  const partners = partnerProfiles ?? [];

  const statusCountEntries = await Promise.all(
    requestSectionDefinitions.map(async (section) => {
      let countQuery = supabase
        .from("service_requests")
        .select("id", { count: "exact", head: true })
        .eq("status", section.status);

      if (currentPartner !== "todos") {
        countQuery = countQuery.eq("partner_id", currentPartner);
      }

      if (currentDoctor !== "todos") {
        countQuery = countQuery.eq("doctor_id", currentDoctor);
      }

      const { count: statusCount, error: statusCountError } = await countQuery;

      if (statusCountError) {
        console.error(
          `Error al contar solicitudes ${section.status}:`,
          statusCountError.message,
        );
      }

      return [section.status, statusCount ?? 0] as const;
    }),
  );

  const requestCountByStatus = new Map(statusCountEntries);
  const trackedRequestTotal = statusCountEntries.reduce(
    (total, [, statusCount]) => total + statusCount,
    0,
  );
  const currentStatusDefinition = requestSectionDefinitions.find(
    (section) => section.status === currentStatus,
  );

  const totalRequests = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalRequests / pageSize));
  const requestSections = requestSectionDefinitions
    .map((section) => ({
      ...section,
      requests: (requests ?? []).filter(
        (request) => request.status === section.status,
      ),
      total: requestCountByStatus.get(section.status) ?? 0,
    }))
    .filter((section) => section.requests.length > 0);

  function buildStatusUrl(status: string) {
    const statusSearchParams = new URLSearchParams({
      page: "1",
      status,
      partner: currentPartner,
      doctor: currentDoctor,
      pageSize: String(pageSize),
    });

    return `/admin/solicitudes?${statusSearchParams.toString()}`;
  }

  function buildPageUrl(page: number) {
    const searchParams = new URLSearchParams({
      page: String(page),
      status: currentStatus,
      partner: currentPartner,
      doctor: currentDoctor,
      pageSize: String(pageSize),
    });

    return `/admin/solicitudes?${searchParams.toString()}`;
  }

  if (currentPage > totalPages) {
    redirect(buildPageUrl(totalPages));
  }

  return (
    <PortalShell
      fullName={currentProfile?.full_name}
      email={user.email}
      role={currentProfile?.role}
    >
      <section className="overflow-hidden rounded-[28px] border border-[#dcebed] bg-[#f8fbfc] p-4 shadow-[0_22px_70px_-38px_rgba(18,63,83,0.35)] sm:p-6 lg:p-8">
        <div className="relative overflow-hidden rounded-[24px] bg-[#123f53] px-6 py-7 text-white shadow-lg shadow-[#123f53]/15 sm:px-8 sm:py-9">
          <div className="absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[#75d7c4]/20 blur-3xl" />
          <div className="absolute -bottom-28 left-1/3 h-52 w-52 rounded-full bg-cyan-300/10 blur-3xl" />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9fe1d5]">
                Centro de operaciones
              </p>
              <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                Gestión de solicitudes
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-cyan-50/75">
                Supervisa cada atención, consulta su avance y coordina al equipo
                médico desde un solo lugar.
              </p>
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/10 px-5 py-3 backdrop-blur-sm">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-50/60">
                  Total gestionado
                </p>
                <p className="mt-1 text-3xl font-bold">{trackedRequestTotal}</p>
              </div>
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15"
              >
                Volver al dashboard
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {requestSectionDefinitions.map((section) => {
            const sectionCount = requestCountByStatus.get(section.status) ?? 0;
            const selected = currentStatus === section.status;

            return (
              <Link
                key={section.status}
                href={buildStatusUrl(section.status)}
                aria-current={selected ? "page" : undefined}
                className={`group relative overflow-hidden rounded-2xl border p-5 transition duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-slate-200/70 ${
                  selected
                    ? `${section.accent} ring-2 ring-[#123f53]/20`
                    : "border-[#deeaed] bg-white hover:border-[#b8d7df]"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-3xl font-bold tracking-tight text-[#123f53]">
                      {sectionCount}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-700">
                      {section.title}
                    </p>
                  </div>
                  <span
                    aria-hidden="true"
                    className={`flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold ${section.countStyle}`}
                  >
                    {section.title.charAt(0)}
                  </span>
                </div>
                <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-[#238c85] transition-all"
                    style={{
                      width: `${trackedRequestTotal ? Math.max(4, (sectionCount / trackedRequestTotal) * 100) : 0}%`,
                    }}
                  />
                </div>
                <p className="mt-3 text-xs font-medium text-slate-500 transition group-hover:text-[#123f53]">
                  Consultar solicitudes
                </p>
              </Link>
            );
          })}
        </div>

        {currentStatusDefinition && (
          <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-600">
              Mostrando únicamente:{" "}
              <span className="font-semibold text-slate-900">
                {currentStatusDefinition.title}
              </span>
            </p>
            <Link
              href={buildStatusUrl("todos")}
              className="w-fit text-sm font-semibold text-[#123f53] hover:underline"
            >
              Ver todas las solicitudes
            </Link>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-5 rounded-2xl border border-[#deeaed] bg-white p-5 shadow-sm sm:flex-row sm:items-end sm:justify-between">
          <form
            action="/admin/solicitudes"
            className={`grid w-full gap-4 sm:grid-cols-2 ${
              currentStatus === "todos"
                ? "xl:grid-cols-[1fr_1fr_1fr_110px_auto]"
                : "xl:grid-cols-[1fr_1fr_110px_auto]"
            }`}
          >
            <input type="hidden" name="page" value="1" />

            {currentStatus === "todos" ? (
              <div>
                <label
                  htmlFor="status"
                  className="text-sm font-medium text-slate-700"
                >
                  Estado
                </label>

                <select
                  id="status"
                  name="status"
                  defaultValue={currentStatus}
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-[#238c85] focus:bg-white focus:ring-4 focus:ring-[#238c85]/10"
                >
                  <option value="todos">Todos</option>
                  <option value="pendiente">Pendientes</option>
                  <option value="asignada">Asignadas</option>
                  <option value="aceptada">Aceptadas</option>
                  <option value="finalizada">Finalizadas</option>
                  <option value="cancelada">Canceladas</option>
                </select>
              </div>
            ) : (
              <input type="hidden" name="status" value={currentStatus} />
            )}

            <div>
              <label
                htmlFor="partner"
                className="text-sm font-medium text-slate-700"
              >
                Partner
              </label>

              <select
                id="partner"
                name="partner"
                defaultValue={currentPartner}
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-[#238c85] focus:bg-white focus:ring-4 focus:ring-[#238c85]/10"
              >
                <option value="todos">Todos los partners</option>

                {partners.map((partner) => (
                  <option key={partner.id} value={partner.id}>
                    {partner.full_name || "Partner sin nombre"}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="doctor"
                className="text-sm font-medium text-slate-700"
              >
                Médico
              </label>

              <select
                id="doctor"
                name="doctor"
                defaultValue={currentDoctor}
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-[#238c85] focus:bg-white focus:ring-4 focus:ring-[#238c85]/10"
              >
                <option value="todos">Todos los médicos</option>

                {doctors.map((doctor) => (
                  <option key={doctor.id} value={doctor.id}>
                    {doctor.full_name || "Médico sin nombre"}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="pageSize"
                className="text-sm font-medium text-slate-700"
              >
                Mostrar
              </label>

              <select
                id="pageSize"
                name="pageSize"
                defaultValue={String(pageSize)}
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-[#238c85] focus:bg-white focus:ring-4 focus:ring-[#238c85]/10"
              >
                <option value="10">10</option>
                <option value="15">15</option>
                <option value="20">20</option>
              </select>
            </div>

            <button
              type="submit"
              className="self-end rounded-xl bg-[#123f53] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-[#123f53]/15 transition hover:-translate-y-0.5 hover:bg-[#0f3445]"
            >
              Filtrar
            </button>
          </form>

          <div className="text-sm text-slate-500">
            <p>{totalRequests} solicitudes encontradas</p>
            <p className="mt-1">
              Página {currentPage} de {totalPages}
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-8">
          {requests?.length ? (
            requestSections.map((section) => (
              <section
                key={section.status}
                aria-labelledby={`section-${section.status}`}
              >
                <div
                  className={`mb-3 flex flex-col gap-2 rounded-2xl border px-5 py-4 sm:flex-row sm:items-center sm:justify-between ${section.accent}`}
                >
                  <div>
                    <h2
                      id={`section-${section.status}`}
                      className="text-lg font-semibold text-slate-900"
                    >
                      {section.title}
                    </h2>
                    <p className="mt-1 text-sm text-slate-600">
                      {section.description}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`w-fit rounded-full px-3 py-1 text-xs font-bold ${section.countStyle}`}
                    >
                      {section.total}{" "}
                      {section.total === 1 ? "solicitud" : "solicitudes"}
                    </span>
                    {currentStatus === "todos" && (
                      <Link
                        href={buildStatusUrl(section.status)}
                        className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#123f53] shadow-sm transition hover:bg-slate-50"
                      >
                        Ver todas
                      </Link>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  {section.requests.map((request) => {
                    const patient = profileById.get(request.patient_id);

                    const doctor = request.doctor_id
                      ? profileById.get(request.doctor_id)
                      : null;
                    const partner = request.partner_id
                      ? profileById.get(request.partner_id)
                      : null;
                    const patientDisplayName =
                      patient?.full_name ||
                      request.patient_name ||
                      "Paciente sin nombre";

                    return (
                <article
                  key={request.id}
                  className={`group rounded-2xl border bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-200/60 sm:p-6 ${
                    request.status === "pendiente"
                      ? "border-amber-200"
                      : "border-[#deeaed]"
                  }`}
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#e8f4f3] text-xl text-[#123f53] ring-4 ring-[#f4f9f9]">
                        {request.service_type === "domicilio"
                          ? "⌂"
                          : request.service_type === "videollamada"
                            ? "◉"
                            : "☎"}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-base font-bold text-slate-900 sm:text-lg">
                          {patientDisplayName}
                        </p>

                        <p className="mt-1 text-sm text-slate-500">
                          {formatRequestDate(request.requested_at)}
                        </p>

                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                          <span className="rounded-full bg-[#eef6f8] px-2.5 py-1 font-semibold text-[#315f6f]">
                            {formatServiceType(request.service_type)}
                          </span>
                          {request.medical_record_number && (
                            <span className="text-slate-400">
                              Exp. {request.medical_record_number}
                            </span>
                          )}
                        </div>

                        <p className="mt-4 line-clamp-2 max-w-3xl text-sm leading-6 text-slate-600">
                          {request.reason}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`w-fit rounded-full px-3 py-1 text-xs font-semibold capitalize ${getStatusStyles(
                        request.status,
                      )}`}
                    >
                      {request.status.replace("_", " ")}
                    </span>
                  </div>

                  <div className="mt-5 flex flex-col gap-3 border-t border-[#e7eff1] bg-[#fbfdfd] px-1 pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-4">
                      {['pendiente', 'asignada'].includes(request.status) && (
                        <EditServiceRequestButton
                          partners={partners.map((partner) => ({
                            id: partner.id,
                            name: partner.full_name || "Partner sin nombre",
                          }))}
                          request={{
                            id: request.id,
                            partnerId: request.partner_id,
                            requestDate: request.request_date,
                            serviceType: request.service_type as "videollamada" | "llamada" | "domicilio" | "consultorio",
                            symptoms: request.symptoms || request.reason,
                            attentionAddress: request.attention_address || "",
                            addressReferences: request.address_references || "",
                            latitude: request.latitude,
                            longitude: request.longitude,
                            medicalRecordNumber: request.medical_record_number,
                            patientName: request.patient_name,
                            patientAge: request.patient_age,
                            patientPhone: request.patient_phone,
                          }}
                        />
                      )}

                      <RequestDetailButton
                        request={{
                          id: request.id,
                          serviceType: formatServiceType(request.service_type),
                          reason: request.reason,
                          status: request.status,
                          requestedAt: request.requested_at,
                          requestDate: request.request_date,
                          partnerName:
                            partner?.full_name || "Partner sin nombre",

                          patientName:
                            request.patient_name || "Paciente sin nombre",
                          patientEmail: "No aplica",
                          medicalRecordNumber: request.medical_record_number,
                          patientAge: request.patient_age,
                          patientPhone: request.patient_phone,
                          address: request.attention_address || "",
                          addressReferences:
                            request.address_references || undefined,
                          latitude: request.latitude,
                          longitude: request.longitude,

                          doctorName: doctor?.full_name ?? null,
                        }}
                      />

                      {["pendiente", "asignada", "aceptada"].includes(
                        request.status,
                      ) && <CancelRequestButton requestId={request.id} />}
                    </div>

                    {request.status === "pendiente" && (
                      <DoctorAssignment
                        requestId={request.id}
                        doctors={doctors}
                      />
                    )}
                  </div>
                </article>
                    );
                  })}
                </div>
              </section>
            ))
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center">
              <p className="text-slate-600">
                No hay solicitudes con este filtro.
              </p>
            </div>
          )}
        </div>

        <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-6">
          {currentPage > 1 ? (
            <Link
              href={buildPageUrl(currentPage - 1)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              ← Anterior
            </Link>
          ) : (
            <span className="rounded-xl border border-slate-200 bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-400">
              ← Anterior
            </span>
          )}

          {currentPage < totalPages ? (
            <Link
              href={buildPageUrl(currentPage + 1)}
              className="rounded-xl bg-[#123f53] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0f3445]"
            >
              Siguiente →
            </Link>
          ) : (
            <span className="rounded-xl bg-slate-200 px-4 py-2 text-sm font-semibold text-slate-400">
              Siguiente →
            </span>
          )}
        </div>
      </section>
    </PortalShell>
  );
}
