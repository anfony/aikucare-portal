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
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "cliente") {
    redirect("/dashboard");
  }

  const { data: patientProfile } = await supabase
    .from("patient_profiles")
    .select(`
      postal_code,
      state,
      municipality,
      neighborhood,
      street,
      exterior_number,
      interior_number,
      address_references
    `)
    .eq("id", user.id)
    .maybeSingle();

  return (
    <main className="min-h-screen bg-slate-100 p-8">
      <section className="mx-auto max-w-3xl rounded-2xl bg-white p-8 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <PortalHeader
            title="Nueva solicitud"
            subtitle="Solicita una nueva atención médica"
            backHref="/dashboard"
          />
        </div>

        <ServiceRequestForm
          userId={user.id}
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
    </main>
  );
}