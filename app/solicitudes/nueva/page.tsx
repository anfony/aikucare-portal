import { redirect } from "next/navigation";
import Link from "next/link";
import PortalShell from "../../components/portal-shell";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import ServiceRequestForm from "../../dashboard/service-request-form";

export default async function NuevaSolicitudPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .single();

  if (!profile || !["admin", "partner"].includes(profile.role)) {
    redirect("/dashboard");
  }

  const adminClient = createAdminClient();
  const { data: partnerProfiles, error: partnersError } = await adminClient
    .from("profiles")
    .select("id, full_name")
    .eq("role", "partner")
    .eq("active", true)
    .order("full_name", { ascending: true });

  if (partnersError) {
    console.error("Error al consultar partners activos:", partnersError.message);
  }

  const { data: patientProfile } =
    profile.role === "partner"
      ? await supabase
          .from("patient_profiles")
          .select(
            `
      postal_code,
      state,
      municipality,
      neighborhood,
      street,
      exterior_number,
      interior_number,
      address_references
    `,
          )
          .eq("id", user.id)
          .maybeSingle()
      : { data: null };

  const availablePartners =
    profile.role === "partner"
      ? (partnerProfiles ?? []).filter((partner) => partner.id === user.id)
      : partnerProfiles ?? [];

  return (
    <PortalShell
      fullName={profile.full_name}
      email={user.email}
      role={profile.role}
    >
      <section className="mx-auto max-w-6xl rounded-[28px] border border-[#dcebed] bg-[#f8fbfc]/90 p-4 shadow-[0_22px_70px_-38px_rgba(18,63,83,0.35)] backdrop-blur-sm sm:p-6 lg:p-8">
        <div className="relative mb-6 overflow-hidden rounded-[24px] bg-[#123f53] px-6 py-7 text-white shadow-lg shadow-[#123f53]/15 sm:px-8 sm:py-9">
          <div className="absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[#75d7c4]/20 blur-3xl" />
          <div className="absolute -bottom-28 left-1/3 h-52 w-52 rounded-full bg-cyan-300/10 blur-3xl" />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9fe1d5]">
                Centro de operaciones
              </p>
              <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                Nueva solicitud
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-cyan-50/75">
                {profile.role === "admin"
                  ? "Registra una nueva solicitud médica para un paciente."
                  : "Cuéntanos qué atención necesitas y encontraremos la mejor opción para ti."}
              </p>
            </div>
            <Link
              href="/dashboard"
              className="inline-flex w-fit items-center justify-center rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15"
            >
              Volver al dashboard
            </Link>
          </div>
        </div>

        <ServiceRequestForm
          userId={user.id}
          currentUserRole={profile.role as "admin" | "partner"}
          partners={availablePartners.map((partner) => ({
            id: partner.id,
            name: partner.full_name || "Partner sin nombre",
          }))}
          patientAddress={{
            postalCode: patientProfile?.postal_code,
            state: patientProfile?.state,
            municipality: patientProfile?.municipality,
            neighborhood: patientProfile?.neighborhood,
            street: patientProfile?.street,
            exteriorNumber: patientProfile?.exterior_number,
            interiorNumber: patientProfile?.interior_number,
            references: patientProfile?.address_references,
          }}
        />
      </section>
    </PortalShell>
  );
}
