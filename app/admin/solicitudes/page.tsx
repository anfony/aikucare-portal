import Link from "next/link";
import { redirect } from "next/navigation";
import PortalShell from "@/app/components/portal-shell";
import { createAdminClient } from "@/lib/supabase/admin";
import RequestDetailButton from "./request-detail-button";
import DoctorAssignment from "@/app/dashboard/doctor-assignment";
import CancelRequestButton from "@/app/dashboard/cancel-request-button";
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
  "rechazada",
  "programada",
  "en_atencion",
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
    rechazada: "bg-rose-100 text-rose-700",
    programada: "bg-violet-100 text-violet-700",
    en_atencion: "bg-cyan-100 text-cyan-700",
    finalizada: "bg-green-100 text-green-700",
    cancelada: "bg-red-100 text-red-700",
  };

  return styles[status] ?? "bg-slate-100 text-slate-700";
}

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

      [...patientIds, ...doctorIds].length
        ? supabase
            .from("profiles")
            .select("id, full_name")
            .in("id", [...new Set([...patientIds, ...doctorIds])])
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

  const totalRequests = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalRequests / pageSize));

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
      <section className="rounded-2xl bg-white p-5 shadow-sm sm:p-8">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500">Administración</p>

            <h1 className="mt-2 text-3xl font-semibold text-slate-900">
              Solicitudes
            </h1>

            <p className="mt-2 text-sm text-slate-600">
              Consulta las solicitudes y asigna médicos.
            </p>
          </div>

          <Link
            href="/dashboard"
            className="inline-flex w-fit items-center justify-center rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Volver al dashboard
          </Link>
        </div>

        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <form
            action="/admin/solicitudes"
            className="grid w-full gap-4 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_110px_auto]"
          >
            <input type="hidden" name="page" value="1" />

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
                className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-[#123f53]"
              >
                <option value="todos">Todos</option>
                <option value="pendiente">Pendientes</option>
                <option value="asignada">Asignadas</option>
                <option value="aceptada">Aceptadas</option>
                <option value="finalizada">Finalizadas</option>
                <option value="cancelada">Canceladas</option>
              </select>
            </div>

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
                className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-[#123f53]"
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
                className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-[#123f53]"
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
                className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-[#123f53]"
              >
                <option value="10">10</option>
                <option value="15">15</option>
                <option value="20">20</option>
              </select>
            </div>

            <button
              type="submit"
              className="self-end rounded-xl bg-[#123f53] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0f3445]"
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

        <div className="mt-6 space-y-4">
          {requests?.length ? (
            requests.map((request) => {
              const patient = profileById.get(request.patient_id);

              const doctor = request.doctor_id
                ? profileById.get(request.doctor_id)
                : null;

              return (
                <article
                  key={request.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-5"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-xl text-[#123f53] shadow-sm">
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

                        <p className="mt-1 text-sm font-medium text-[#315f6f]">
                          {patient?.full_name ||
                            request.patient_name ||
                            "Paciente sin nombre"}
                        </p>

                        <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-700">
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

                  <div className="mt-5 flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-4">
                      <RequestDetailButton
                        request={{
                          id: request.id,
                          serviceType: formatServiceType(request.service_type),
                          reason: request.reason,
                          status: request.status,
                          requestedAt: request.requested_at,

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
            })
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
