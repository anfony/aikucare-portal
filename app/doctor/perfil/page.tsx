import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import PortalShell from "@/app/components/portal-shell";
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
                Identidad profesional
              </p>
              <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                Mi perfil profesional
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-cyan-50/75">
                Mantén actualizados tus datos, credenciales y experiencia
                médica dentro del portal.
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
      </section>
    </PortalShell>
  );
}
