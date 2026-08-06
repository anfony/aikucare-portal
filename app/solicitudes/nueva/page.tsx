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

  if (profile?.role !== "partner") {
    redirect("/dashboard");
  }

  const { data: patientProfile } = await supabase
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
    .maybeSingle();

  return (
    <main className="min-h-screen bg-[#f4f9fb] px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 rounded-2xl border border-[#dcebed] bg-white px-5 py-5 shadow-sm sm:px-7">
          <PortalHeader
            title="Nueva solicitud"
            subtitle="Cuéntanos qué atención necesitas y encontraremos la mejor opción para ti."
            backHref="/dashboard"
          />
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
          {/* Información lateral */}
          <aside className="overflow-hidden rounded-2xl bg-[#123f53] text-white shadow-sm lg:sticky lg:top-6">
            <div className="relative p-6">
              <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-[#75d7c4]/10" />
              <div className="absolute -bottom-16 -left-16 h-44 w-44 rounded-full bg-white/5" />

              <div className="relative">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-xl ring-1 ring-white/10">
                  ✚
                </div>

                <h2 className="mt-5 text-xl font-bold">
                  Solicita atención médica
                </h2>

                <p className="mt-3 text-sm leading-6 text-cyan-50/80">
                  Completa la información con el mayor detalle posible para que
                  podamos asignar tu solicitud correctamente.
                </p>

                <div className="mt-7 space-y-4">
                  <div className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#75d7c4] text-xs font-bold text-[#123f53]">
                      1
                    </span>

                    <div>
                      <p className="text-sm font-semibold">
                        Selecciona el servicio
                      </p>
                      <p className="mt-1 text-xs leading-5 text-cyan-50/70">
                        Indica el tipo de atención que necesitas.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#75d7c4] text-xs font-bold text-[#123f53]">
                      2
                    </span>

                    <div>
                      <p className="text-sm font-semibold">
                        Describe tus síntomas
                      </p>
                      <p className="mt-1 text-xs leading-5 text-cyan-50/70">
                        Agrega información que ayude al personal médico.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#75d7c4] text-xs font-bold text-[#123f53]">
                      3
                    </span>

                    <div>
                      <p className="text-sm font-semibold">
                        Confirma tu ubicación
                      </p>
                      <p className="mt-1 text-xs leading-5 text-cyan-50/70">
                        Verifica que los datos de atención sean correctos.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-7 rounded-xl border border-white/10 bg-white/10 p-4">
                  <p className="text-sm font-semibold">¿Es una emergencia?</p>

                  <p className="mt-1 text-xs leading-5 text-cyan-50/75">
                    Este portal no sustituye a los servicios de emergencia.
                  </p>
                </div>
              </div>
            </div>
          </aside>

          {/* Formulario */}
          <section className="min-w-0 overflow-hidden rounded-2xl border border-[#dcebed] bg-white shadow-sm">
            <div className="border-b border-slate-100 bg-gradient-to-r from-[#f0faf8] to-white px-5 py-5 sm:px-7">
              <span className="inline-flex rounded-full bg-[#dff5ee] px-3 py-1 text-xs font-semibold text-[#087a6c]">
                Datos de la solicitud
              </span>

              <h2 className="mt-3 text-xl font-bold text-[#123f53] sm:text-2xl">
                Cuéntanos cómo podemos ayudarte
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-600">
                Revisa cuidadosamente los datos antes de enviar la solicitud.
              </p>
            </div>

            <div className="px-4 py-6 sm:px-7 sm:py-7">
              <ServiceRequestForm
                userId={user.id}
                partnerName={profile.full_name || "Partner sin nombre"}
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
          </section>
        </div>
      </div>
    </main>
  );
}
