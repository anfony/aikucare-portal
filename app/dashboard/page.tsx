import { redirect } from "next/navigation";
import LogoutButton from "./logout-button";
import RoleSelector from "./role-selector";
import DoctorAssignment from "./doctor-assignment";
import { createClient } from "@/lib/supabase/server";
import PatientProfileForm from "./patient-profile-form";
import ServiceRequestForm from "./service-request-form";
import AcceptRequestButton from "./accept-request-button";

export default async function DashboardPage() {
    const supabase = await createClient();

    const { data: { user }, } = await supabase.auth.getUser();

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
    .select(`
        medical_record_number,
        birth_date,
        address,
        address_references,
        latitude,
        longitude
    `)
    .eq("id", user.id)
    .maybeSingle();

    if (patientProfileError) {
    console.error(
        "Error al obtener datos del paciente:",
        patientProfileError.message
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
        serviceRequestsError.message
    );
    }

    const { data: allRequests, error: allRequestsError } = await supabase
    .from("service_requests")
    .select(`
        id,
        service_type,
        reason,
        status,
        requested_at,
        patient_id,
        doctor_id
    `)
    .order("requested_at", { ascending: false });

    if (allRequestsError) {
    console.error(
        "Error al obtener todas las solicitudes:",
        allRequestsError.message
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
        doctorRequestsError.message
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
        availableRequestsError.message
    );
    }
  return (
    <main className="min-h-screen bg-slate-100 p-8">
      <section className="mx-auto max-w-5xl rounded-2xl bg-white p-8 shadow-sm">
        <div className="flex items-start justify-between gap-4">
            <div>
                <p className="text-sm font-medium text-slate-500">
                Portal AikuCare
                </p>

                <h1 className="mt-2 text-3xl font-semibold text-slate-900">
                {profile?.role === "admin"
                    ? "Panel de administración"
                    : profile?.role === "doctor"
                    ? "Panel médico"
                    : profile?.role === "partner"
                        ? "Panel de partner"
                        : "Bienvenido al portal"}
                </h1>
            </div>

            <LogoutButton />
        </div>
        
        <p className="mt-4 text-slate-600">
          Sesión iniciada como:
        </p>

        <p className="mt-1 font-medium text-slate-900">
          {user.email}
        </p>
        <p className="mt-4 text-slate-600">
            Nombre:
        </p>

        <p className="mt-1 font-medium text-slate-900">
            {profile?.full_name ?? "Sin nombre"}
        </p>

        <p className="mt-4 text-slate-600">
            Rol:
        </p>

        <p className="mt-1 font-medium text-slate-900">
            {profile?.role ?? "Sin rol"}
        </p>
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

                <p className="text-sm text-slate-600">
                    Rol: {item.role}
                </p>
                {item.id !== user.id && (
                    <RoleSelector
                        profileId={item.id}
                        currentRole={item.role}
                    />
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
        {profile?.role === "cliente" && (
        <div className="mt-8">
            <h2 className="text-xl font-semibold text-slate-900">
            Datos del paciente
            </h2>

            <p className="mt-2 text-slate-600">
            Completa o actualiza tu información personal y de expediente.
            </p>

            <PatientProfileForm
            userId={user.id}
            initialData={{
                fullName: profile.full_name,
                medicalRecordNumber: patientProfile?.medical_record_number,
                birthDate: patientProfile?.birth_date,
                address: patientProfile?.address,
                addressReferences: patientProfile?.address_references,
                latitude: patientProfile?.latitude,
                longitude: patientProfile?.longitude,
            }}
            />
        </div>
        )}
        {profile?.role === "cliente" && (
        <div className="mt-8">
            <h2 className="text-xl font-semibold text-slate-900">
            Solicitar atención
            </h2>

            <p className="mt-2 text-slate-600">
            Selecciona el tipo de servicio y describe el motivo.
            </p>

            <ServiceRequestForm userId={user.id} />
        </div>
        )}
        {profile?.role === "cliente" && (
        <div className="mt-8">
            <h2 className="text-xl font-semibold text-slate-900">
            Mis solicitudes
            </h2>

            <div className="mt-4 space-y-3">
            {serviceRequests?.length ? (
                serviceRequests.map((request) => (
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
                Aún no tienes solicitudes registradas.
                </p>
            )}
            </div>
        </div>
        )}
      </section>
    </main>
  );
}