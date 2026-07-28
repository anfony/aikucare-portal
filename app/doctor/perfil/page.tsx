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
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 rounded-2xl border border-[#dcebed] bg-white px-5 py-5 shadow-sm sm:px-7">
          <PortalHeader
            title="Mi perfil profesional"
            subtitle="Actualiza tu información personal y profesional."
            backHref="/dashboard"
          />
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
          <aside className="overflow-hidden rounded-2xl bg-[#123f53] text-white shadow-sm lg:sticky lg:top-6">
            <div className="relative p-6">
              <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-[#75d7c4]/10" />
              <div className="absolute -bottom-16 -left-16 h-44 w-44 rounded-full bg-white/5" />

              <div className="relative">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-xl ring-1 ring-white/10">
                  ✚
                </div>

                <h2 className="mt-5 text-xl font-bold">
                  Perfil médico
                </h2>

                <p className="mt-3 text-sm leading-6 text-cyan-50/80">
                  Mantén actualizada tu información para que el equipo y los
                  pacientes puedan identificarte correctamente.
                </p>

                <div className="mt-7 space-y-4">
                  <div className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#75d7c4] text-xs font-bold text-[#123f53]">
                      1
                    </span>

                    <div>
                      <p className="text-sm font-semibold">
                        Información personal
                      </p>
                      <p className="mt-1 text-xs leading-5 text-cyan-50/70">
                        Revisa tu nombre y teléfono de contacto.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#75d7c4] text-xs font-bold text-[#123f53]">
                      2
                    </span>

                    <div>
                      <p className="text-sm font-semibold">
                        Información profesional
                      </p>
                      <p className="mt-1 text-xs leading-5 text-cyan-50/70">
                        Agrega tu especialidad y cédula profesional.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#75d7c4] text-xs font-bold text-[#123f53]">
                      3
                    </span>

                    <div>
                      <p className="text-sm font-semibold">
                        Descripción profesional
                      </p>
                      <p className="mt-1 text-xs leading-5 text-cyan-50/70">
                        Comparte brevemente tu experiencia y enfoque médico.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-7 rounded-xl border border-white/10 bg-white/10 p-4">
                  <p className="text-sm font-semibold">
                    Datos de acceso protegidos
                  </p>

                  <p className="mt-1 text-xs leading-5 text-cyan-50/75">
                    El correo, rol y estado de la cuenta no pueden modificarse
                    desde este formulario.
                  </p>
                </div>
              </div>
            </div>
          </aside>

          <section className="min-w-0 overflow-hidden rounded-2xl border border-[#dcebed] bg-white shadow-sm">
            <div className="border-b border-slate-100 bg-gradient-to-r from-[#f0faf8] to-white px-5 py-5 sm:px-7">
              <span className="inline-flex rounded-full bg-[#dff5ee] px-3 py-1 text-xs font-semibold text-[#087a6c]">
                Perfil del doctor
              </span>

              <h2 className="mt-3 text-xl font-bold text-[#123f53] sm:text-2xl">
                Información profesional
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-600">
                Revisa tus datos antes de guardar los cambios.
              </p>
            </div>

            <div className="px-4 py-6 sm:px-7 sm:py-7">
              <DoctorProfileForm
                userId={user.id}
                email={user.email ?? ""}
                initialData={{
                  fullName: profile?.full_name,
                  phone: doctorProfile?.phone,
                  specialty: doctorProfile?.specialty,
                  professionalLicense:
                    doctorProfile?.professional_license,
                  biography: doctorProfile?.biography,
                }}
              />
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}