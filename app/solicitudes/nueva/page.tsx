import { redirect } from "next/navigation";
import PortalHeader from "../../components/portal-header";
import { createClient } from "@/lib/supabase/server";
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

  return (
    <main className="min-h-screen bg-[#f4f9fb] px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 rounded-2xl border border-[#dcebed] bg-white px-5 py-5 shadow-sm sm:px-7">
          <PortalHeader
            title="Nueva solicitud"
            subtitle={
              profile.role === "admin"
                ? "Registra una nueva solicitud médica para un paciente."
                : "Cuéntanos qué atención necesitas y encontraremos la mejor opción para ti."
            }
            backHref="/dashboard"
          />
        </div>

        <ServiceRequestForm
          userId={user.id}
          partnerName={
            profile.full_name ||
            (profile.role === "admin"
              ? "Administrador AikuCare"
              : "Partner sin nombre")
          }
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
      </div>
    </main>
  );
}
