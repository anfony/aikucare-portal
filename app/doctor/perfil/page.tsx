import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import PortalHeader from "@/app/components/portal-header";
import DoctorProfileForm from "./doctor-profile-form";

export default async function DoctorProfilePage() {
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

  if (profile?.role !== "doctor") {
    redirect("/dashboard");
  }

  const { data: doctorProfile } = await supabase
    .from("doctor_profiles")
    .select(`
      phone,
      specialty,
      professional_license,
      biography
    `)
    .eq("id", user.id)
    .maybeSingle();

  return (
    <main className="min-h-screen bg-[#f4f9fb] px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 rounded-2xl border border-[#dcebed] bg-white px-5 py-5 shadow-sm sm:px-7">
          <PortalHeader
            title="Mi perfil profesional"
            subtitle="Actualiza tu información personal y profesional."
            backHref="/dashboard"
          />
        </div>

        <DoctorProfileForm
          userId={user.id}
          email={user.email ?? ""}
          initialData={{
            fullName: profile?.full_name,
            phone: doctorProfile?.phone,
            specialty: doctorProfile?.specialty,
            professionalLicense: doctorProfile?.professional_license,
            biography: doctorProfile?.biography,
          }}
        />
      </div>
    </main>
  );
}
