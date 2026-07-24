
import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import PortalHeader from "../components/portal-header";
import PatientProfileForm from "../dashboard/patient-profile-form";

export default async function PerfilPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "cliente") {
    redirect("/dashboard");
  }

  const { data: patientProfile } = await supabase
    .from("patient_profiles")
    .select(`
        medical_record_number,
        birth_date,
        address_references,
        postal_code,
        state,
        municipality,
        neighborhood,
        street,
        exterior_number,
        interior_number
    `)
    .eq("id", user.id)
    .maybeSingle();

  return (
    <main className="min-h-screen bg-slate-100 p-8">
      <section className="mx-auto max-w-3xl rounded-2xl bg-white p-8 shadow-sm">
        <div className="flex items-center justify-between gap-4">
            <PortalHeader
                title="Mi perfil"
                subtitle="Actualiza tus datos personales y dirección"
                backHref="/dashboard"
            />
        </div>

        <PatientProfileForm
          userId={user.id}
          initialData={{
            fullName: profile.full_name,
            medicalRecordNumber: patientProfile?.medical_record_number,
            birthDate: patientProfile?.birth_date,
            addressReferences: patientProfile?.address_references,
            postalCode: patientProfile?.postal_code,
            state: patientProfile?.state,
            municipality: patientProfile?.municipality,
            neighborhood: patientProfile?.neighborhood,
            street: patientProfile?.street,
            exteriorNumber: patientProfile?.exterior_number,
            interiorNumber: patientProfile?.interior_number,
          }}
        />
      </section>
    </main>
  );
}