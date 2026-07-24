import Link from "next/link";
import { redirect } from "next/navigation";
import RoleSelector from "./role-selector";
import DoctorAssignment from "./doctor-assignment";
import PortalShell from "../components/portal-shell";
import { createClient } from "@/lib/supabase/server";
import AcceptRequestButton from "./accept-request-button";

export default async function DashboardPage() {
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

  if (profileError) {
    console.error("Error al obtener perfil:", profileError.message);
  }

  const { data: patientProfile, error: patientProfileError } = await supabase
    .from("patient_profiles")
    .select(
      `
        medical_record_number,
        birth_date,
        postal_code,
        state,
        municipality,
        neighborhood,
        street,
        exterior_number,
        interior_number
    `,
    )
    .eq("id", user.id)
    .maybeSingle();

  if (patientProfileError) {
    console.error(
      "Error al obtener el perfil del paciente:",
      patientProfileError.message,
    );
  }

  const { data: profiles, error: profilesError } = await supabase
    .from("profiles")
    .select("id, full_name, role, active, created_at")
    .order("created_at", { ascending: false });

  if (profilesError) {
    console.error("Error al obtener usuarios:", profilesError.message);
  }

  const doctors =
    profiles
      ?.filter((item) => item.role === "doctor" && item.active)
      .map((item) => ({
        id: item.id,
        full_name: item.full_name,
      })) ?? [];

  const { data: serviceRequests, error: serviceRequestsError } = await supabase
    .from("service_requests")
    .select("id, service_type, reason, status, requested_at")
    .eq("patient_id", user.id)
    .order("requested_at", { ascending: false });

  if (serviceRequestsError) {
    console.error(
      "Error al obtener solicitudes:",
      serviceRequestsError.message,
    );
  }

  const { data: allRequests, error: allRequestsError } = await supabase
    .from("service_requests")
    .select(
      `
        id,
        service_type,
        reason,
        status,
        requested_at,
        patient_id,
        doctor_id
    `,
    )
    .order("requested_at", { ascending: false });

  if (allRequestsError) {
    console.error(
      "Error al obtener todas las solicitudes:",
      allRequestsError.message,
    );
  }

  const { data: doctorRequests, error: doctorRequestsError } = await supabase
    .from("service_requests")
    .select("id, service_type, reason, status, requested_at, scheduled_at")
    .eq("doctor_id", user.id)
    .order("requested_at", { ascending: false });

  if (doctorRequestsError) {
    console.error(
      "Error al obtener solicitudes asignadas:",
      doctorRequestsError.message,
    );
  }

  const { data: availableRequests, error: availableRequestsError } =
    await supabase
      .from("service_requests")
      .select("id, service_type, reason, status, requested_at")
      .is("doctor_id", null)
      .eq("status", "pendiente")
      .order("requested_at", { ascending: false });

  if (availableRequestsError) {
    console.error(
      "Error al obtener solicitudes disponibles:",
      availableRequestsError.message,
    );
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
      completada: "bg-green-100 text-green-700",
      cancelada: "bg-red-100 text-red-700",
    };

    return styles[status] ?? "bg-slate-100 text-slate-700";
  }

  function calculateAge(birthDate?: string | null) {
    if (!birthDate) return null;

    const birth = new Date(`${birthDate}T00:00:00`);
    const today = new Date();

    let age = today.getFullYear() - birth.getFullYear();

    const hasNotHadBirthday =
      today.getMonth() < birth.getMonth() ||
      (today.getMonth() === birth.getMonth() &&
        today.getDate() < birth.getDate());

    if (hasNotHadBirthday) {
      age--;
    }

    return age;
  }

  const patientAge = calculateAge(patientProfile?.birth_date);

  const patientAddress = [
    patientProfile?.street,
    patientProfile?.exterior_number
      ? `Ext. ${patientProfile.exterior_number}`
      : null,
    patientProfile?.interior_number
      ? `Int. ${patientProfile.interior_number}`
      : null,
    patientProfile?.neighborhood,
    patientProfile?.municipality,
    patientProfile?.state,
    patientProfile?.postal_code ? `C.P. ${patientProfile.postal_code}` : null,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <PortalShell fullName={profile?.full_name} email={user.email}>
      <section className="rounded-2xl bg-white p-5 shadow-sm sm:p-8">
        <div className="flex flex-col gap-6 border-b border-slate-200 pb-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500">
              Portal del paciente
            </p>

            <h1 className="mt-2 text-3xl font-semibold text-slate-900">
              ¡Hola, {profile?.full_name?.split(" ")[0] || "Paciente"}!
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              Aquí puedes consultar tus solicitudes de atención y revisar su
              estado.
            </p>

            <p className="mt-3 text-sm font-medium text-slate-700">
              {user.email}
            </p>
          </div>
          {profile?.role === "cliente" && (
            <Link
                href="/solicitudes/nueva"
                className="inline-flex w-fit self-start items-center justify-center rounded-xl bg-[#123f53] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0f3445] md:self-auto"
            >
                <span className="mr-2 text-lg">+</span>
                Nueva solicitud
            </Link>
          )}
        </div>
        {profile?.role === "cliente" && (
          <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
            <section>
              <div>
                <h2 className="text-xl font-semibold text-slate-900">
                  Mis solicitudes
                </h2>

                <p className="mt-1 text-sm text-slate-600">
                  Consulta el estado de tus solicitudes de atención.
                </p>
              </div>

              <div className="mt-4 space-y-3">
                {serviceRequests?.length ? (
                  serviceRequests.map((request) => (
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

                      <div className="flex items-center justify-between gap-4 sm:justify-end">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${getStatusStyles(
                            request.status,
                          )}`}
                        >
                          {request.status}
                        </span>

                        <span className="text-xl text-slate-400 transition group-hover:translate-x-1 group-hover:text-slate-700">
                          ›
                        </span>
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
                  👤
                </div>

                <div>
                  <h2 className="font-semibold text-slate-900">
                    Resumen del paciente
                  </h2>

                  <p className="text-xs text-slate-500">
                    Información principal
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
                    Expediente médico
                  </p>

                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {patientProfile?.medical_record_number || "Sin expediente"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Edad
                  </p>

                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {patientAge !== null
                      ? `${patientAge} años`
                      : "Sin registrar"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Dirección
                  </p>

                  <p className="mt-1 text-sm leading-6 text-slate-700">
                    {patientAddress || "Sin dirección registrada"}
                  </p>
                </div>
              </div>

              <Link
                href="/perfil"
                className="mt-6 inline-flex text-sm font-semibold text-[#123f53] hover:underline"
              >
                Ver y editar mi perfil →
              </Link>
            </aside>
          </div>
        )}
        {profile?.role === "doctor" && (
          <div className="mt-8">
            <h2 className="text-xl font-semibold text-slate-900">
              Solicitudes disponibles
            </h2>

            <div className="mt-4 space-y-3">
              {availableRequests?.length ? (
                availableRequests.map((request) => (
                  <div
                    key={request.id}
                    className="rounded-lg border border-slate-200 p-4"
                  >
                    <p className="font-medium text-slate-900">
                      {request.service_type}
                    </p>

                    <p className="mt-1 text-sm text-slate-600">
                      Estado: {request.status}
                    </p>

                    <p className="mt-2 text-sm text-slate-700">
                      {request.reason}
                    </p>

                    <AcceptRequestButton requestId={request.id} />
                  </div>
                ))
              ) : (
                <p className="text-slate-600">
                  No hay solicitudes disponibles.
                </p>
              )}
            </div>
          </div>
        )}
        {profile?.role === "doctor" && (
          <div className="mt-8">
            <h2 className="text-xl font-semibold text-slate-900">
              Solicitudes asignadas
            </h2>

            <div className="mt-4 space-y-3">
              {doctorRequests?.length ? (
                doctorRequests.map((request) => (
                  <div
                    key={request.id}
                    className="rounded-lg border border-slate-200 p-4"
                  >
                    <p className="font-medium text-slate-900">
                      {request.service_type}
                    </p>

                    <p className="mt-1 text-sm text-slate-600">
                      Estado: {request.status}
                    </p>

                    <p className="mt-2 text-sm text-slate-700">
                      {request.reason}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-slate-600">
                  No tienes solicitudes asignadas.
                </p>
              )}
            </div>
          </div>
        )}
        {profile?.role === "admin" && (
          <div className="mt-8">
            <h2 className="text-xl font-semibold text-slate-900">
              Usuarios registrados
            </h2>

            <div className="mt-4 space-y-3">
              {profiles?.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-slate-200 p-4"
                >
                  <p className="font-medium text-slate-900">
                    {item.full_name || "Sin nombre"}
                  </p>

                  <p className="text-sm text-slate-600">Rol: {item.role}</p>
                  {item.id !== user.id && (
                    <RoleSelector profileId={item.id} currentRole={item.role} />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
        {profile?.role === "admin" && (
          <div className="mt-8">
            <h2 className="text-xl font-semibold text-slate-900">
              Solicitudes de atención
            </h2>

            <div className="mt-4 space-y-3">
              {allRequests?.length ? (
                allRequests.map((request) => (
                  <div
                    key={request.id}
                    className="rounded-lg border border-slate-200 p-4"
                  >
                    <p className="font-medium text-slate-900">
                      {request.service_type}
                    </p>

                    <p className="mt-1 text-sm text-slate-600">
                      Estado: {request.status}
                    </p>

                    <p className="mt-2 text-sm text-slate-700">
                      {request.reason}
                    </p>
                    {request.status === "pendiente" && (
                      <DoctorAssignment
                        requestId={request.id}
                        doctors={doctors}
                      />
                    )}
                  </div>
                ))
              ) : (
                <p className="text-slate-600">
                  No hay solicitudes registradas.
                </p>
              )}
            </div>
          </div>
        )}
      </section>
    </PortalShell>
  );
}
