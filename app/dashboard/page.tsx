import Link from "next/link";
import { redirect } from "next/navigation";
import DoctorAssignment from "./doctor-assignment";
import PortalShell from "../components/portal-shell";
import { createClient } from "@/lib/supabase/server";
import { createAdminDatabaseClient } from "@/lib/supabase/admin";
import AcceptRequestButton from "./accept-request-button";
import CompleteRequestButton from "./complete-request-button";
import PatientRequestDetailButton from "./patient-request-detail-button";
import EditServiceRequestButton from "./edit-service-request-button";
import DashboardSummaryModal from "./dashboard-summary-modal";

type DashboardPageProps = {
  searchParams: Promise<{
    historyPage?: string | string[];
    historySize?: string | string[];
    partnerHistoryPage?: string | string[];
    partnerHistorySize?: string | string[];
  }>;
};

export default async function DashboardPage({
  searchParams,
}: DashboardPageProps) {
  const dashboardSearchParams = await searchParams;
  const requestedHistorySize = Number(
    Array.isArray(dashboardSearchParams.historySize)
      ? dashboardSearchParams.historySize[0]
      : dashboardSearchParams.historySize,
  );
  const historyPageSize = [10, 15, 20].includes(requestedHistorySize)
    ? requestedHistorySize
    : 10;
  const requestedHistoryPage = Number(
    Array.isArray(dashboardSearchParams.historyPage)
      ? dashboardSearchParams.historyPage[0]
      : dashboardSearchParams.historyPage,
  );
  const requestedPartnerHistorySize = Number(
    Array.isArray(dashboardSearchParams.partnerHistorySize)
      ? dashboardSearchParams.partnerHistorySize[0]
      : dashboardSearchParams.partnerHistorySize,
  );
  const partnerHistoryPageSize = [10, 15, 20].includes(
    requestedPartnerHistorySize,
  )
    ? requestedPartnerHistorySize
    : 10;
  const requestedPartnerHistoryPage = Number(
    Array.isArray(dashboardSearchParams.partnerHistoryPage)
      ? dashboardSearchParams.partnerHistoryPage[0]
      : dashboardSearchParams.partnerHistoryPage,
  );

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("full_name, role, active")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    console.error("No fue posible validar el perfil:", profileError);
    redirect("/");
  }

  if (profile.active === false) {
    redirect("/?inactive=true");
  }

  let adminStats = {
    totalUsers: 0,
    totalPatients: 0,
    totalDoctors: 0,
    pendingRequests: 0,
  };

  let recentRequests:
    | {
        id: string;
        service_type: string;
        reason: string;
        symptoms: string | null;
        status: string;
        requested_at: string;
        request_date: string;
        partner_id: string | null;
        doctor_id: string | null;
        patient_name: string | null;
        medical_record_number: string | null;
        patient_age: number | null;
        patient_phone: string | null;
        attention_address: string | null;
        address_references: string | null;
        latitude: number | null;
        longitude: number | null;
      }[]
    | null = [];

  if (!profile?.active) {
    await supabase.auth.signOut();
    redirect("/?inactive=true");
  }

  if (profile?.role === "admin") {
    const [
      usersResult,
      patientsResult,
      doctorsResult,
      pendingResult,
      recentRequestsResult,
    ] = await Promise.all([
      supabase.from("profiles").select("id", { count: "exact", head: true }),

      supabase
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("role", "partner"),

      supabase
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("role", "doctor"),

      supabase
        .from("service_requests")
        .select("id", { count: "exact", head: true })
        .eq("status", "pendiente"),

      supabase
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
        )
        .order("requested_at", { ascending: false })
        .limit(5),
    ]);

    adminStats = {
      totalUsers: usersResult.count ?? 0,
      totalPatients: patientsResult.count ?? 0,
      totalDoctors: doctorsResult.count ?? 0,
      pendingRequests: pendingResult.count ?? 0,
    };

    recentRequests = recentRequestsResult.data;
  }

  type ServiceRequest = {
    id: string;
    latitude: number | null;
    longitude: number | null;
    service_type: string;
    reason: string;
    symptoms: string | null;
    status: string;
    requested_at: string;
    request_date: string;
    partner_id: string | null;
    doctor_id: string | null;
    medical_record_number: string | null;
    patient_name: string | null;
    patient_age: number | null;
    patient_phone: string | null;
    attention_address: string | null;
    address_references: string | null;
  };

  type DoctorRequest = {
    id: string;
    service_type: string;
    reason: string;
    status: string;
    requested_at: string;
    request_date: string;
    partner_id: string | null;
    doctor_id: string | null;
    scheduled_at: string | null;
    patient_name: string | null;
    medical_record_number: string | null;
    patient_age: number | null;
    patient_phone: string | null;
    symptoms: string | null;
    attention_address: string | null;
    address_references: string | null;
    latitude: number | null;
    longitude: number | null;
  };

  type AvailableRequest = {
    id: string;
    service_type: string;
    reason: string;
    status: string;
    requested_at: string;
    request_date: string;
    partner_id: string | null;
    doctor_id: string | null;
    patient_name: string | null;
    medical_record_number: string | null;
    patient_age: number | null;
    patient_phone: string | null;
    symptoms: string | null;
    attention_address: string | null;
    address_references: string | null;
    latitude: number | null;
    longitude: number | null;
  };

  let serviceRequests: ServiceRequest[] = [];
  let doctorRequests: DoctorRequest[] = [];
  let availableRequests: AvailableRequest[] = [];

  if (profile?.role === "partner") {
    const { data: partnerRequests, error: partnerRequestsError } =
      await supabase
        .from("service_requests")
        .select(
          `
        id,
        service_type,
        reason,
        latitude,
        longitude,
        symptoms,
        status,
        requested_at,
        request_date,
        partner_id,
        doctor_id,
        medical_record_number,
        patient_name,
        patient_age,
        patient_phone,
        attention_address,
        address_references
      `,
        )
        .eq("partner_id", user.id)
        .order("requested_at", { ascending: false });

    if (partnerRequestsError) {
      console.error(
        "Error al obtener solicitudes del partner:",
        partnerRequestsError.message,
      );
    }

    serviceRequests = partnerRequests ?? [];
  }

  if (profile?.role === "doctor") {
    const [doctorRequestsResult, availableRequestsResult] = await Promise.all([
      supabase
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
  partner_id,
  scheduled_at,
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
        )
        .eq("doctor_id", user.id)
        .order("requested_at", { ascending: false }),

      supabase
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
        )
        .eq("doctor_id", user.id)
        .is("doctor_id", null)
        .eq("status", "pendiente")
        .order("requested_at", { ascending: false }),
    ]);

    if (doctorRequestsResult.error) {
      console.error(
        "Error al obtener solicitudes asignadas:",
        doctorRequestsResult.error.message,
      );
    }

    if (availableRequestsResult.error) {
      console.error(
        "Error al obtener solicitudes disponibles:",
        availableRequestsResult.error.message,
      );
    }

    doctorRequests = doctorRequestsResult.data ?? [];
    availableRequests = availableRequestsResult.data ?? [];
  }

  const assignedDoctorIds = [
    ...new Set(
      [
        ...serviceRequests.map((request) => request.doctor_id),
        ...(recentRequests ?? []).map((request) => request.doctor_id),
      ].filter((doctorId): doctorId is string => Boolean(doctorId)),
    ),
  ];

  let doctorNameById = new Map<string, string>();

  if (assignedDoctorIds.length > 0) {
    const { data: assignedDoctorProfiles, error: assignedDoctorsError } =
      await supabase.rpc("get_assigned_doctor_names", {
        p_doctor_ids: assignedDoctorIds,
      });

    if (assignedDoctorsError) {
      console.error(
        "Error al consultar médicos asignados:",
        assignedDoctorsError.message,
      );
    }

    doctorNameById = new Map(
      (assignedDoctorProfiles ?? []).map(
        (doctor: { id: string; full_name: string | null }) => [
          doctor.id,
          doctor.full_name || "Médico sin nombre",
        ],
      ),
    );
  }

  const relatedPartnerIds = [
    ...new Set(
      [
        ...serviceRequests.map((request) => request.partner_id),
        ...doctorRequests.map((request) => request.partner_id),
        ...availableRequests.map((request) => request.partner_id),
        ...(recentRequests ?? []).map((request) => request.partner_id),
      ].filter((partnerId): partnerId is string => Boolean(partnerId)),
    ),
  ];
  let partnerNameById = new Map<string, string>();

  if (relatedPartnerIds.length > 0) {
    const adminDatabase = createAdminDatabaseClient();
    const { data: relatedPartners, error: relatedPartnersError } =
      await adminDatabase
        .from("profiles")
        .select("id, full_name")
        .in("id", relatedPartnerIds);

    if (relatedPartnersError) {
      console.error(
        "Error al consultar partners relacionados:",
        relatedPartnersError.message,
      );
    }

    partnerNameById = new Map(
      (relatedPartners ?? []).map((partner) => [
        partner.id,
        partner.full_name || "Partner sin nombre",
      ]),
    );
  }

  function getPartnerName(partnerId: string | null) {
    return partnerId
      ? (partnerNameById.get(partnerId) ?? "Partner sin nombre")
      : "Sin partner asignado";
  }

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

  const activeRequests =
    serviceRequests?.filter((request) =>
      ["pendiente", "asignada", "aceptada"].includes(request.status),
    ) ?? [];

  const completedRequests = serviceRequests.filter((request) =>
    ["finalizada", "cancelada", "rechazada"].includes(request.status),
  );

  const partnerHistoryTotalPages = Math.max(
    1,
    Math.ceil(completedRequests.length / partnerHistoryPageSize),
  );
  const partnerHistoryCurrentPage = Math.min(
    Number.isInteger(requestedPartnerHistoryPage) &&
      requestedPartnerHistoryPage > 0
      ? requestedPartnerHistoryPage
      : 1,
    partnerHistoryTotalPages,
  );
  const partnerHistoryFrom =
    (partnerHistoryCurrentPage - 1) * partnerHistoryPageSize;
  const paginatedPartnerHistory = completedRequests.slice(
    partnerHistoryFrom,
    partnerHistoryFrom + partnerHistoryPageSize,
  );

  function buildPartnerHistoryUrl(page: number) {
    const params = new URLSearchParams({
      partnerHistoryPage: String(page),
      partnerHistorySize: String(partnerHistoryPageSize),
    });

    return `/dashboard?${params.toString()}#historial-partner`;
  }

  const activeDoctorRequests = doctorRequests.filter((request) =>
    ["asignada", "aceptada"].includes(request.status),
  );

  const doctorRequestHistory = doctorRequests.filter((request) =>
    ["finalizada", "cancelada", "rechazada"].includes(request.status),
  );

  const doctorHistoryTotalPages = Math.max(
    1,
    Math.ceil(doctorRequestHistory.length / historyPageSize),
  );
  const doctorHistoryCurrentPage = Math.min(
    Number.isInteger(requestedHistoryPage) && requestedHistoryPage > 0
      ? requestedHistoryPage
      : 1,
    doctorHistoryTotalPages,
  );
  const doctorHistoryFrom =
    (doctorHistoryCurrentPage - 1) * historyPageSize;
  const paginatedDoctorHistory = doctorRequestHistory.slice(
    doctorHistoryFrom,
    doctorHistoryFrom + historyPageSize,
  );

  function buildDoctorHistoryUrl(page: number) {
    const params = new URLSearchParams({
      historyPage: String(page),
      historySize: String(historyPageSize),
    });

    return `/dashboard?${params.toString()}#historial-medico`;
  }

  const assignedDoctorRequests = doctorRequests.filter(
    (request) => request.status === "asignada",
  ).length;

  const acceptedDoctorRequests = doctorRequests.filter(
    (request) => request.status === "aceptada",
  ).length;

  let adminDoctors: { id: string; full_name: string | null }[] = [];
  let adminPartners: { id: string; full_name: string | null }[] = [];

  if (profile?.role === "admin") {
    const [doctorProfilesResult, partnerProfilesResult] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name")
        .eq("role", "doctor")
        .eq("active", true)
        .order("full_name"),
      supabase
        .from("profiles")
        .select("id, full_name")
        .eq("role", "partner")
        .eq("active", true)
        .order("full_name"),
    ]);

    if (doctorProfilesResult.error) {
      console.error(
        "Error al consultar médicos activos:",
        doctorProfilesResult.error.message,
      );
    }

    if (partnerProfilesResult.error) {
      console.error(
        "Error al consultar partners activos:",
        partnerProfilesResult.error.message,
      );
    }

    adminDoctors = doctorProfilesResult.data ?? [];
    adminPartners = partnerProfilesResult.data ?? [];
  }

  return (
    <PortalShell
      fullName={profile?.full_name}
      email={user.email}
      role={profile?.role}
    >
      {profile?.role === "admin" && (
        <DashboardSummaryModal
          role="admin"
          userId={user.id}
          pendingRequests={adminStats.pendingRequests}
        />
      )}

      {profile?.role === "doctor" && (
        <DashboardSummaryModal
          role="doctor"
          userId={user.id}
          assignedRequests={assignedDoctorRequests}
          acceptedRequests={acceptedDoctorRequests}
        />
      )}

      <section className="overflow-hidden rounded-[28px] border border-[#dcebed] bg-[#f8fbfc] p-4 shadow-[0_22px_70px_-38px_rgba(18,63,83,0.35)] sm:p-6 lg:p-8">
        <div className="relative overflow-hidden rounded-[24px] bg-[#123f53] px-6 py-7 text-white shadow-lg shadow-[#123f53]/15 sm:px-8 sm:py-9">
          <div className="absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[#75d7c4]/20 blur-3xl" />
          <div className="absolute -bottom-28 left-1/3 h-52 w-52 rounded-full bg-cyan-300/10 blur-3xl" />
          <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9fe1d5]">
              {profile?.role === "admin"
                ? "Portal administrativo"
                : profile?.role === "doctor"
                  ? "Portal médico"
                  : profile?.role === "partner"
                    ? "Portal del partner"
                    : "Portal AikuCare"}
            </p>

            <h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              ¡Hola, {profile?.full_name?.split(" ")[0] || "Usuario"}!
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-6 text-cyan-50/75">
              {profile?.role === "admin"
                ? "Consulta la actividad general y administra el portal."
                : profile?.role === "doctor"
                  ? "Consulta únicamente las atenciones que te han sido asignadas."
                  : profile?.role === "partner"
                    ? "Registra nuevas solicitudes y consulta las atenciones gestionadas por tu organización."
                    : "Bienvenido al portal de AikuCare."}
            </p>

            <p className="mt-4 text-sm font-medium text-cyan-50/70">
              {user.email}
            </p>
          </div>
          {["admin", "partner"].includes(profile?.role ?? "") && (
            <Link
              href="/solicitudes/nueva"
              className="inline-flex w-fit self-start items-center justify-center rounded-xl bg-[#75d7c4] px-5 py-3 text-sm font-bold text-[#123f53] shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:bg-[#8be0d0] md:self-auto"
            >
              <span className="mr-2 text-lg">+</span>
              Nueva solicitud
            </Link>
          )}
          </div>
        </div>
        {profile?.role === "partner" && (
          <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
            <section>
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-semibold text-slate-900">
                  Solicitudes activas
                </h2>

                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                  {activeRequests.length}
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {activeRequests.length ? (
                  activeRequests.map((request) => (
                    <div
                      key={request.id}
                      className="group flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-slate-300 hover:shadow-sm sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-start gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-xl text-[#123f53]">
                          {request.service_type === "domicilio"
                            ? "⌂"
                            : request.service_type === "videollamada"
                              ? "◉"
                              : "☎"}
                        </div>

                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900">
                            {request.patient_name || "Paciente sin nombre"}
                          </p>

                          <p className="mt-1 text-sm font-medium text-[#315f6f]">
                            {formatServiceType(request.service_type)}
                          </p>

                          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                            <span>
                              Expediente:{" "}
                              <strong className="font-semibold text-slate-700">
                                {request.medical_record_number ||
                                  "Sin expediente"}
                              </strong>
                            </span>

                            <span>
                              Edad:{" "}
                              <strong className="font-semibold text-slate-700">
                                {request.patient_age !== null
                                  ? `${request.patient_age} años`
                                  : "Sin registrar"}
                              </strong>
                            </span>
                            <span>
                              Teléfono:{" "}
                              <strong className="font-semibold text-slate-700">
                                {request.patient_phone || "Sin teléfono"}
                              </strong>
                            </span>
                          </div>

                          <p className="mt-2 text-xs text-slate-500">
                            {formatRequestDate(request.requested_at)}
                          </p>

                          <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-700">
                            {request.symptoms ||
                              request.reason ||
                              "Sin sintomatología registrada"}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${getStatusStyles(
                            request.status,
                          )}`}
                        >
                          {request.status.replace("_", " ")}
                        </span>

                        {['pendiente', 'asignada'].includes(request.status) && (
                          <EditServiceRequestButton
                            partners={[{
                              id: user.id,
                              name: profile.full_name || "Partner sin nombre",
                            }]}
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

                        <PatientRequestDetailButton
                          request={{
                            id: request.id,
                            serviceType: formatServiceType(
                              request.service_type,
                            ),
                            patientName: request.patient_name,
                            medicalRecordNumber: request.medical_record_number,
                            patientAge: request.patient_age,
                            patientPhone: request.patient_phone,
                            symptoms:
                              request.symptoms ||
                              request.reason ||
                              "Sin sintomatología registrada",
                            status: request.status,
                            latitude: request.latitude,
                            longitude: request.longitude,
                            requestedAt: request.requested_at,
                            requestDate: request.request_date,
                            partnerName: getPartnerName(request.partner_id),
                            address: request.attention_address || "",
                            addressReferences:
                              request.address_references || undefined,
                            doctorName: request.doctor_id
                              ? (doctorNameById.get(request.doctor_id) ?? null)
                              : null,
                          }}
                        />
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center">
                    <p className="text-slate-600">
                      Aún no tienes solicitudes registradas.
                    </p>
                  </div>
                )}
              </div>
            </section>

            <aside className="h-fit rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-xl shadow-sm">
                  ◇
                </div>

                <div>
                  <h2 className="font-semibold text-slate-900">
                    Resumen del partner
                  </h2>

                  <p className="text-xs text-slate-500">
                    Información de la organización
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-5">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Nombre
                  </p>

                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {profile?.full_name || "Sin nombre registrado"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Correo
                  </p>

                  <p className="mt-1 break-all text-sm font-semibold text-slate-900">
                    {user.email || "Sin correo registrado"}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl border border-slate-200 bg-white p-3 text-center">
                    <p className="text-xl font-bold text-[#123f53]">
                      {serviceRequests.length}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">Total</p>
                  </div>

                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-center">
                    <p className="text-xl font-bold text-amber-700">
                      {activeRequests.length}
                    </p>

                    <p className="mt-1 text-xs text-amber-700">Activas</p>
                  </div>

                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-center">
                    <p className="text-xl font-bold text-emerald-700">
                      {completedRequests.length}
                    </p>

                    <p className="mt-1 text-xs text-emerald-700">Historial</p>
                  </div>
                </div>
              </div>
            </aside>
            <div
              id="historial-partner"
              className="mt-8 scroll-mt-6 xl:col-span-2"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900">
                    Historial de solicitudes
                  </h2>

                  <p className="mt-1 text-sm text-slate-600">
                    Consulta tus solicitudes finalizadas, canceladas o
                    rechazadas.
                  </p>
                </div>

                <div className="flex flex-wrap items-end gap-3">
                  <form
                    action="/dashboard#historial-partner"
                    className="flex items-end gap-2"
                  >
                    <input
                      type="hidden"
                      name="partnerHistoryPage"
                      value="1"
                    />
                    <label className="text-xs font-medium text-slate-600">
                      Mostrar
                      <select
                        name="partnerHistorySize"
                        defaultValue={String(partnerHistoryPageSize)}
                        className="mt-1 block rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
                      >
                        <option value="10">10</option>
                        <option value="15">15</option>
                        <option value="20">20</option>
                      </select>
                    </label>

                    <button
                      type="submit"
                      className="rounded-lg border border-[#123f53] px-3 py-2 text-sm font-semibold text-[#123f53] transition hover:bg-[#eef6f8]"
                    >
                      Aplicar
                    </button>
                  </form>

                  <span className="rounded-full bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm">
                    {completedRequests.length} en total
                  </span>
                </div>
              </div>

              <div className="mt-4 space-y-3">
                {completedRequests.length ? (
                  paginatedPartnerHistory.map((request) => (
                    <div
                      key={request.id}
                      className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-start gap-4">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-lg text-[#123f53] shadow-sm">
                          {request.status === "finalizada" ? "✓" : "×"}
                        </div>

                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900">
                            {request.patient_name || "Paciente sin nombre"}
                          </p>

                          <p className="mt-1 text-sm font-medium text-[#315f6f]">
                            {formatServiceType(request.service_type)}
                          </p>

                          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                            <span>
                              Expediente:{" "}
                              <strong className="font-semibold text-slate-700">
                                {request.medical_record_number ||
                                  "Sin expediente"}
                              </strong>
                            </span>

                            <span>
                              Edad:{" "}
                              <strong className="font-semibold text-slate-700">
                                {request.patient_age !== null
                                  ? `${request.patient_age} años`
                                  : "Sin registrar"}
                              </strong>
                            </span>
                            <span>
                              Teléfono:{" "}
                              <strong className="font-semibold text-slate-700">
                                {request.patient_phone || "Sin teléfono"}
                              </strong>
                            </span>
                          </div>

                          <p className="mt-2 text-xs text-slate-500">
                            {formatRequestDate(request.requested_at)}
                          </p>

                          <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-700">
                            {request.symptoms ||
                              request.reason ||
                              "Sin sintomatología registrada"}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <span
                          className={`w-fit rounded-full px-3 py-1 text-xs font-semibold capitalize ${getStatusStyles(
                            request.status,
                          )}`}
                        >
                          {request.status.replace("_", " ")}
                        </span>

                        <PatientRequestDetailButton
                          request={{
                            id: request.id,
                            serviceType: formatServiceType(
                              request.service_type,
                            ),
                            latitude: request.latitude,
                            longitude: request.longitude,
                            patientName: request.patient_name,
                            medicalRecordNumber: request.medical_record_number,
                            patientAge: request.patient_age,
                            patientPhone: request.patient_phone,
                            symptoms:
                              request.symptoms ||
                              request.reason ||
                              "Sin sintomatología registrada",
                            status: request.status,
                            requestedAt: request.requested_at,
                            requestDate: request.request_date,
                            partnerName: getPartnerName(request.partner_id),
                            address: request.attention_address || "",
                            addressReferences:
                              request.address_references || undefined,
                            doctorName: request.doctor_id
                              ? (doctorNameById.get(request.doctor_id) ?? null)
                              : null,
                          }}
                        />
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center">
                    <p className="text-slate-600">
                      Todavía no tienes solicitudes en el historial.
                    </p>
                  </div>
                )}
              </div>

              {completedRequests.length > 0 && (
                <div className="mt-6 flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-slate-600">
                    Página {partnerHistoryCurrentPage} de {partnerHistoryTotalPages}
                  </p>

                  <div className="flex items-center gap-2">
                    {partnerHistoryCurrentPage > 1 ? (
                      <Link
                        href={buildPartnerHistoryUrl(
                          partnerHistoryCurrentPage - 1,
                        )}
                        className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                      >
                        ← Anterior
                      </Link>
                    ) : (
                      <span className="rounded-lg border border-slate-200 bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-400">
                        ← Anterior
                      </span>
                    )}

                    {partnerHistoryCurrentPage < partnerHistoryTotalPages ? (
                      <Link
                        href={buildPartnerHistoryUrl(
                          partnerHistoryCurrentPage + 1,
                        )}
                        className="rounded-lg bg-[#123f53] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0f3445]"
                      >
                        Siguiente →
                      </Link>
                    ) : (
                      <span className="rounded-lg bg-slate-200 px-4 py-2 text-sm font-semibold text-slate-400">
                        Siguiente →
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {profile?.role === "doctor" && (
          <>
            <div className="mt-8">
              {/* Solicitudes disponibles */}
              <section className="hidden">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-semibold text-slate-900">
                      Solicitudes disponibles
                    </h2>

                    <p className="mt-1 text-sm text-slate-600">
                      Solicitudes pendientes que todavía no tienen médico
                      asignado.
                    </p>
                  </div>

                  <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-sm">
                    {availableRequests?.length ?? 0}
                  </span>
                </div>

                <div className="mt-5 space-y-4">
                  {availableRequests?.length ? (
                    availableRequests.map((request) => (
                      <article
                        key={request.id}
                        className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                      >
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                          <div className="flex min-w-0 gap-4">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-xl text-[#123f53]">
                              {request.service_type === "domicilio"
                                ? "⌂"
                                : request.service_type === "videollamada"
                                  ? "◉"
                                  : "☎"}
                            </div>

                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900">
                                {request.patient_name || "Paciente sin nombre"}
                              </p>

                              <p className="mt-1 text-sm font-medium text-[#315f6f]">
                                {formatServiceType(request.service_type)}
                              </p>

                              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                                <span>
                                  Expediente:{" "}
                                  <strong className="font-semibold text-slate-700">
                                    {request.medical_record_number ||
                                      "Sin expediente"}
                                  </strong>
                                </span>

                                <span>
                                  Edad:{" "}
                                  <strong className="font-semibold text-slate-700">
                                    {request.patient_age !== null
                                      ? `${request.patient_age} años`
                                      : "Sin registrar"}
                                  </strong>
                                </span>
                                <span>
                                  Teléfono:{" "}
                                  <strong className="font-semibold text-slate-700">
                                    {request.patient_phone || "Sin teléfono"}
                                  </strong>
                                </span>
                              </div>

                              <p className="mt-2 text-xs text-slate-500">
                                {formatRequestDate(request.requested_at)}
                              </p>

                              <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-700">
                                {request.symptoms ||
                                  request.reason ||
                                  "Sin sintomatología registrada"}
                              </p>
                            </div>
                          </div>

                          <span className="w-fit rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                            Pendiente
                          </span>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                          <PatientRequestDetailButton
                            request={{
                              id: request.id,
                              serviceType: formatServiceType(
                                request.service_type,
                              ),
                              patientName: request.patient_name,
                              medicalRecordNumber:
                                request.medical_record_number,
                              patientAge: request.patient_age,
                              patientPhone: request.patient_phone,
                              symptoms:
                                request.symptoms ||
                                request.reason ||
                                "Sin sintomatología registrada",
                              status: request.status,
                              requestedAt: request.requested_at,
                              requestDate: request.request_date,
                              partnerName: getPartnerName(request.partner_id),
                              address: request.attention_address || "",
                              addressReferences:
                                request.address_references || undefined,
                              latitude: request.latitude,
                              longitude: request.longitude,
                              doctorName: null,
                            }}
                          />

                          <AcceptRequestButton requestId={request.id} />
                        </div>
                      </article>
                    ))
                  ) : (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
                      <p className="text-slate-600">
                        No hay solicitudes disponibles.
                      </p>
                    </div>
                  )}
                </div>
              </section>

              {/* Solicitudes asignadas */}
              <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-semibold text-slate-900">
                      Mis solicitudes
                    </h2>

                    <p className="mt-1 text-sm text-slate-600">
                      Atenciones que tienes asignadas actualmente.
                    </p>
                  </div>

                  <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-sm">
                    {activeDoctorRequests.length}
                  </span>
                </div>

                <div className="mt-5 space-y-4">
                  {activeDoctorRequests.length ? (
                    activeDoctorRequests.map((request) => (
                      <article
                        key={request.id}
                        className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                      >
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                          <div className="flex min-w-0 gap-4">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-xl text-emerald-700">
                              {request.service_type === "domicilio"
                                ? "⌂"
                                : request.service_type === "videollamada"
                                  ? "◉"
                                  : "☎"}
                            </div>

                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900">
                                {request.patient_name || "Paciente sin nombre"}
                              </p>

                              <p className="mt-1 text-sm font-medium text-[#315f6f]">
                                {formatServiceType(request.service_type)}
                              </p>

                              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                                <span>
                                  Expediente:{" "}
                                  <strong className="font-semibold text-slate-700">
                                    {request.medical_record_number ||
                                      "Sin expediente"}
                                  </strong>
                                </span>

                                <span>
                                  Edad:{" "}
                                  <strong className="font-semibold text-slate-700">
                                    {request.patient_age !== null
                                      ? `${request.patient_age} años`
                                      : "Sin registrar"}
                                  </strong>
                                </span>
                                <span>
                                  Teléfono:{" "}
                                  <strong className="font-semibold text-slate-700">
                                    {request.patient_phone || "Sin teléfono"}
                                  </strong>
                                </span>
                              </div>

                              <p className="mt-2 text-xs text-slate-500">
                                {formatRequestDate(request.requested_at)}
                              </p>

                              <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-700">
                                {request.symptoms ||
                                  request.reason ||
                                  "Sin sintomatología registrada"}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-3">
                            <span
                              className={`w-fit rounded-full px-3 py-1 text-xs font-semibold capitalize ${getStatusStyles(
                                request.status,
                              )}`}
                            >
                              {request.status.replace("_", " ")}
                            </span>

                            <PatientRequestDetailButton
                              request={{
                                id: request.id,
                                serviceType: formatServiceType(
                                  request.service_type,
                                ),
                                patientName: request.patient_name,
                                medicalRecordNumber:
                                  request.medical_record_number,
                                patientAge: request.patient_age,
                                patientPhone: request.patient_phone,
                                symptoms:
                                  request.symptoms ||
                                  request.reason ||
                                  "Sin sintomatología registrada",
                                status: request.status,
                                requestedAt: request.requested_at,
                                requestDate: request.request_date,
                                partnerName: getPartnerName(
                                  request.partner_id,
                                ),
                                address: request.attention_address || "",
                                addressReferences:
                                  request.address_references || undefined,
                                latitude: request.latitude,
                                longitude: request.longitude,
                                doctorName:
                                  profile.full_name || "Médico asignado",
                              }}
                            />
                          </div>
                        </div>

                        {["asignada", "aceptada"].includes(request.status) && (
                          <div className="mt-4 border-t border-slate-100 pt-4">
                            <CompleteRequestButton requestId={request.id} />
                          </div>
                        )}
                      </article>
                    ))
                  ) : (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
                      <p className="text-slate-600">
                        No tienes solicitudes asignadas.
                      </p>
                    </div>
                  )}
                </div>
              </section>
            </div>
            <section
              id="historial-medico"
              className="mt-6 scroll-mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900">
                    Historial médico
                  </h2>

                  <p className="mt-1 text-sm text-slate-600">
                    Atenciones finalizadas, canceladas o rechazadas.
                  </p>
                </div>

                <div className="flex flex-wrap items-end gap-3">
                  <form
                    action="/dashboard#historial-medico"
                    className="flex items-end gap-2"
                  >
                    <input type="hidden" name="historyPage" value="1" />
                    <label className="text-xs font-medium text-slate-600">
                      Mostrar
                      <select
                        name="historySize"
                        defaultValue={String(historyPageSize)}
                        className="mt-1 block rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
                      >
                        <option value="10">10</option>
                        <option value="15">15</option>
                        <option value="20">20</option>
                      </select>
                    </label>

                    <button
                      type="submit"
                      className="rounded-lg border border-[#123f53] px-3 py-2 text-sm font-semibold text-[#123f53] transition hover:bg-[#eef6f8]"
                    >
                      Aplicar
                    </button>
                  </form>

                  <span className="rounded-full bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm">
                    {doctorRequestHistory.length} en total
                  </span>
                </div>
              </div>

              <div className="mt-5 space-y-4">
                {doctorRequestHistory.length ? (
                  paginatedDoctorHistory.map((request) => (
                    <article
                      key={request.id}
                      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900">
                            {request.patient_name || "Paciente sin nombre"}
                          </p>

                          <p className="mt-1 text-sm font-medium text-[#315f6f]">
                            {formatServiceType(request.service_type)}
                          </p>

                          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                            <span>
                              Expediente:{" "}
                              <strong className="font-semibold text-slate-700">
                                {request.medical_record_number ||
                                  "Sin expediente"}
                              </strong>
                            </span>

                            <span>
                              Edad:{" "}
                              <strong className="font-semibold text-slate-700">
                                {request.patient_age !== null
                                  ? `${request.patient_age} años`
                                  : "Sin registrar"}
                              </strong>
                            </span>
                            <span>
                              Teléfono:{" "}
                              <strong className="font-semibold text-slate-700">
                                {request.patient_phone || "Sin teléfono"}
                              </strong>
                            </span>
                          </div>

                          <p className="mt-2 text-xs text-slate-500">
                            {formatRequestDate(request.requested_at)}
                          </p>

                          <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-700">
                            {request.symptoms ||
                              request.reason ||
                              "Sin sintomatología registrada"}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${getStatusStyles(
                              request.status,
                            )}`}
                          >
                            {request.status.replace("_", " ")}
                          </span>

                          <PatientRequestDetailButton
                            request={{
                              id: request.id,
                              serviceType: formatServiceType(
                                request.service_type,
                              ),
                              patientName: request.patient_name,
                              medicalRecordNumber:
                                request.medical_record_number,
                              patientAge: request.patient_age,
                              patientPhone: request.patient_phone,
                              symptoms:
                                request.symptoms ||
                                request.reason ||
                                "Sin sintomatología registrada",
                              status: request.status,
                              requestedAt: request.requested_at,
                              requestDate: request.request_date,
                              partnerName: getPartnerName(request.partner_id),
                              address: request.attention_address || "",
                              addressReferences:
                                request.address_references || undefined,
                              latitude: request.latitude,
                              longitude: request.longitude,
                              doctorName:
                                profile.full_name || "Médico asignado",
                            }}
                          />
                        </div>
                      </div>
                    </article>
                  ))
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
                    <p className="text-slate-600">
                      Aún no tienes atenciones en el historial.
                    </p>
                  </div>
                )}
              </div>

              {doctorRequestHistory.length > 0 && (
                <div className="mt-6 flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-slate-600">
                    Página {doctorHistoryCurrentPage} de {doctorHistoryTotalPages}
                  </p>

                  <div className="flex items-center gap-2">
                    {doctorHistoryCurrentPage > 1 ? (
                      <Link
                        href={buildDoctorHistoryUrl(
                          doctorHistoryCurrentPage - 1,
                        )}
                        className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                      >
                        ← Anterior
                      </Link>
                    ) : (
                      <span className="rounded-lg border border-slate-200 bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-400">
                        ← Anterior
                      </span>
                    )}

                    {doctorHistoryCurrentPage < doctorHistoryTotalPages ? (
                      <Link
                        href={buildDoctorHistoryUrl(
                          doctorHistoryCurrentPage + 1,
                        )}
                        className="rounded-lg bg-[#123f53] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0f3445]"
                      >
                        Siguiente →
                      </Link>
                    ) : (
                      <span className="rounded-lg bg-slate-200 px-4 py-2 text-sm font-semibold text-slate-400">
                        Siguiente →
                      </span>
                    )}
                  </div>
                </div>
              )}
            </section>
          </>
        )}

        {profile?.role === "admin" && (
          <div className="mt-8 space-y-8">
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm font-medium text-slate-500">
                  Usuarios registrados
                </p>

                <p className="mt-2 text-3xl font-semibold text-slate-900">
                  {adminStats.totalUsers}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm font-medium text-slate-500">Partners</p>

                <p className="mt-2 text-3xl font-semibold text-slate-900">
                  {adminStats.totalPatients}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm font-medium text-slate-500">Médicos</p>

                <p className="mt-2 text-3xl font-semibold text-slate-900">
                  {adminStats.totalDoctors}
                </p>
              </div>

              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
                <p className="text-sm font-medium text-amber-700">
                  Solicitudes pendientes
                </p>

                <p className="mt-2 text-3xl font-semibold text-amber-900">
                  {adminStats.pendingRequests}
                </p>
              </div>
            </section>

            <div>
              <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900">
                    Solicitudes recientes
                  </h2>

                  <p className="mt-1 text-sm text-slate-600">
                    Últimas 5 solicitudes registradas en el portal.
                  </p>
                </div>

                <div className="mt-5 space-y-4">
                  {recentRequests?.length ? (
                    recentRequests.map((request) => (
                      <article
                        key={request.id}
                        className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                      >
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                          <div className="flex min-w-0 gap-4">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-xl text-[#123f53]">
                              {request.service_type === "domicilio"
                                ? "⌂"
                                : request.service_type === "videollamada"
                                  ? "◉"
                                  : "☎"}
                            </div>

                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900">
                                {formatServiceType(request.service_type)}
                              </p>

                              <p className="mt-1 text-sm text-slate-500">
                                {formatRequestDate(request.requested_at)}
                              </p>

                              <p className="mt-2 line-clamp-2 text-sm text-slate-700">
                                {request.reason}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-3">
                            <span
                              className={`w-fit rounded-full px-3 py-1 text-xs font-semibold capitalize ${getStatusStyles(
                                request.status,
                              )}`}
                            >
                              {request.status.replace("_", " ")}
                            </span>

                            {['pendiente', 'asignada'].includes(request.status) && (
                              <EditServiceRequestButton
                                partners={adminPartners.map((partner) => ({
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

                            <PatientRequestDetailButton
                              request={{
                                id: request.id,
                                serviceType: formatServiceType(
                                  request.service_type,
                                ),
                                patientName: request.patient_name,
                                medicalRecordNumber:
                                  request.medical_record_number,
                                patientAge: request.patient_age,
                                patientPhone: request.patient_phone,
                                symptoms:
                                  request.symptoms ||
                                  request.reason ||
                                  "Sin sintomatología registrada",
                                status: request.status,
                                requestedAt: request.requested_at,
                                requestDate: request.request_date,
                                partnerName: getPartnerName(
                                  request.partner_id,
                                ),
                                address: request.attention_address || "",
                                addressReferences:
                                  request.address_references || undefined,
                                latitude: request.latitude,
                                longitude: request.longitude,
                                doctorName: request.doctor_id
                                  ? (doctorNameById.get(request.doctor_id) ??
                                    null)
                                  : null,
                              }}
                            />
                          </div>
                        </div>

                        {request.status === "pendiente" &&
                          !request.doctor_id && (
                            <div className="mt-4 border-t border-slate-200 pt-4">
                              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Asignación médica
                              </p>
                              <DoctorAssignment
                                requestId={request.id}
                                doctors={adminDoctors}
                              />
                            </div>
                          )}
                      </article>
                    ))
                  ) : (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
                      <p className="text-slate-600">
                        No hay solicitudes registradas.
                      </p>
                    </div>
                  )}
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Link
                      href="/admin/solicitudes"
                      className="rounded-xl bg-[#123f53] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0f3445]"
                    >
                      Ver todas las solicitudes
                    </Link>

                    <Link
                      href="/admin/usuarios"
                      className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      Administrar usuarios
                    </Link>
                  </div>
                </div>
              </section>
            </div>
          </div>
        )}
      </section>
    </PortalShell>
  );
}
