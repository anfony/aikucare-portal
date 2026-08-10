"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type DoctorProfileFormProps = {
  userId: string;
  email: string;
  initialData: {
    fullName?: string | null;
    phone?: string | null;
    specialty?: string | null;
    professionalLicense?: string | null;
    biography?: string | null;
  };
};

export default function DoctorProfileForm({
  userId,
  email,
  initialData,
}: DoctorProfileFormProps) {
  const router = useRouter();

  const [fullName, setFullName] = useState(initialData.fullName ?? "");
  const [phone, setPhone] = useState(initialData.phone ?? "");
  const [specialty, setSpecialty] = useState(initialData.specialty ?? "");
  const [professionalLicense, setProfessionalLicense] = useState(
    initialData.professionalLicense ?? "",
  );
  const [biography, setBiography] = useState(initialData.biography ?? "");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  const profileFields = [
    fullName,
    phone,
    specialty,
    professionalLicense,
    biography,
  ];
  const completedFields = profileFields.filter((field) => field.trim()).length;
  const profileProgress = Math.round(
    (completedFields / profileFields.length) * 100,
  );
  const initials =
    fullName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((name) => name[0]?.toUpperCase())
      .join("") || "DR";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setMessage("");
    setSuccess(false);

    const supabase = createClient();

    const { error: profileError } = await supabase
      .from("profiles")
      .update({
        full_name: fullName.trim(),
      })
      .eq("id", userId);

    if (profileError) {
      setMessage(profileError.message);
      setLoading(false);
      return;
    }

    const { error: doctorProfileError } = await supabase
      .from("doctor_profiles")
      .upsert(
        {
          id: userId,
          phone: phone.trim() || null,
          specialty: specialty.trim() || null,
          professional_license: professionalLicense.trim() || null,
          biography: biography.trim() || null,
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: "id",
        },
      );

    if (doctorProfileError) {
      setMessage(doctorProfileError.message);
      setLoading(false);
      return;
    }

    setSuccess(true);
    setMessage("Tu perfil profesional se actualizó correctamente.");
    setLoading(false);
    router.refresh();
  }

  const inputClasses =
    "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-[#238c85] focus:ring-4 focus:ring-[#238c85]/10";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <section className="relative overflow-hidden rounded-[24px] bg-[#123f53] p-5 text-white shadow-lg shadow-[#123f53]/15 sm:p-7">
        <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#75d7c4]/15 blur-2xl" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-xl font-bold ring-1 ring-white/20">
              {initials}
            </div>
            <div className="min-w-0">
              <span className="inline-flex rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold text-[#b8e8df]">
                Perfil médico
              </span>
              <h2 className="mt-2 truncate text-xl font-bold sm:text-2xl">
                {fullName.trim() || "Completa tu nombre"}
              </h2>
              <p className="mt-1 text-sm text-cyan-50/75">
                {specialty.trim() || "Especialidad pendiente"}
              </p>
            </div>
          </div>

          <div className="w-full sm:max-w-xs">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>Perfil completado</span>
              <span>{profileProgress}%</span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-[#75d7c4] transition-all duration-300"
                style={{ width: `${profileProgress}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-cyan-50/65">
              {completedFields} de {profileFields.length} datos completados
            </p>
          </div>
        </div>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-6">
          <section className="rounded-[22px] border border-[#dcebed] bg-white p-5 shadow-sm transition hover:shadow-md sm:p-7">
            <div className="mb-5 flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eef6f8] text-lg text-[#123f53]">
                ♙
              </span>
              <div>
                <h3 className="text-lg font-bold text-[#123f53]">
                  Información personal
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Datos de identificación y contacto dentro del portal.
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="fullName"
              className="mb-2 block text-sm font-semibold text-[#123f53]"
            >
              Nombre completo
            </label>

            <input
              id="fullName"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              required
              placeholder="Nombre completo del doctor"
              className={inputClasses}
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-semibold text-[#123f53]"
            >
              Correo electrónico
            </label>

            <input
              id="email"
              value={email}
              disabled
              className={`${inputClasses} cursor-not-allowed bg-slate-100 text-slate-500`}
            />
            <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
              <span aria-hidden="true">⌁</span> Dato de acceso protegido
            </p>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <label
                htmlFor="phone"
                className="text-sm font-semibold text-[#123f53]"
              >
                Teléfono
              </label>
              {!phone.trim() && (
                <span className="rounded-full bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-700">
                  Sin completar
                </span>
              )}
            </div>

            <input
              id="phone"
              type="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="55 1234 5678"
              className={inputClasses}
            />
          </div>
            </div>
          </section>

          <section className="rounded-[22px] border border-[#dcebed] bg-white p-5 shadow-sm transition hover:shadow-md sm:p-7">
            <div className="mb-5 flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e8f8f6] text-lg text-[#087a6c]">
                ✚
              </span>
              <div>
                <h3 className="text-lg font-bold text-[#123f53]">
                  Información profesional
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Credenciales, especialidad y experiencia médica.
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <label
                htmlFor="specialty"
                className="text-sm font-semibold text-[#123f53]"
              >
                Especialidad
              </label>
              {!specialty.trim() && (
                <span className="rounded-full bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-700">
                  Sin completar
                </span>
              )}
            </div>

            <input
              id="specialty"
              value={specialty}
              onChange={(event) => setSpecialty(event.target.value)}
              placeholder="Ej. Medicina general"
              className={inputClasses}
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <label
                htmlFor="professionalLicense"
                className="text-sm font-semibold text-[#123f53]"
              >
                Cédula profesional
              </label>
              {!professionalLicense.trim() && (
                <span className="rounded-full bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-700">
                  Sin completar
                </span>
              )}
            </div>

            <input
              id="professionalLicense"
              value={professionalLicense}
              onChange={(event) =>
                setProfessionalLicense(event.target.value)
              }
              placeholder="Número de cédula"
              className={inputClasses}
            />
          </div>

          <div className="sm:col-span-2">
            <div className="mb-2 flex items-center justify-between gap-2">
              <label
                htmlFor="biography"
                className="text-sm font-semibold text-[#123f53]"
              >
                Descripción profesional
              </label>
              {!biography.trim() && (
                <span className="rounded-full bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-700">
                  Sin completar
                </span>
              )}
            </div>

            <textarea
              id="biography"
              value={biography}
              onChange={(event) => setBiography(event.target.value)}
              rows={5}
              maxLength={500}
              placeholder="Describe brevemente tu experiencia y enfoque profesional."
              className={`${inputClasses} resize-y`}
            />

            <p className="mt-2 text-right text-xs text-slate-500">
              {biography.length}/500
            </p>
          </div>
            </div>
          </section>
        </div>

        <aside className="rounded-[22px] border border-[#dcebed] bg-white p-5 shadow-md shadow-slate-200/50 lg:sticky lg:top-6">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-bold text-[#123f53]">Vista previa</h3>
            <span className="rounded-full bg-[#e8f8f6] px-2.5 py-1 text-[11px] font-semibold text-[#19766f]">
              Vista del admin
            </span>
          </div>
          <p className="mt-2 text-xs leading-5 text-slate-500">
            Así se mostrará tu información profesional al administrador.
          </p>

          <div className="mt-5 rounded-2xl bg-gradient-to-br from-[#123f53] to-[#315f6f] p-5 text-center text-white">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15 text-xl font-bold ring-1 ring-white/20">
              {initials}
            </div>
            <p className="mt-3 font-bold">
              {fullName.trim() || "Nombre pendiente"}
            </p>
            <p className="mt-1 text-sm text-cyan-50/70">
              {specialty.trim() || "Especialidad sin registrar"}
            </p>
          </div>

          <dl className="mt-5 space-y-4">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Cédula profesional
              </dt>
              <dd className="mt-1 text-sm font-medium text-slate-800">
                {professionalLicense.trim() || "Sin registrar"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Teléfono
              </dt>
              <dd className="mt-1 text-sm font-medium text-slate-800">
                {phone.trim() || "Sin registrar"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Descripción
              </dt>
              <dd className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                {biography.trim() || "Sin descripción profesional."}
              </dd>
            </div>
          </dl>

          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-5 text-slate-500">
            El correo y los datos de acceso permanecen protegidos.
          </div>
        </aside>
      </div>

      {message && (
        <div
          role="alert"
          className={`flex gap-3 rounded-xl border px-4 py-3 text-sm ${
            success
              ? "border-[#b8d7df] bg-[#eef6f8] text-[#123f53]"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          <span aria-hidden="true" className="font-bold">
            {success ? "✓" : "!"}
          </span>
          <span>{message}</span>
        </div>
      )}

      <div className="sticky bottom-4 z-20 flex flex-col gap-3 rounded-2xl border border-[#dcebed] bg-white/95 p-4 shadow-xl shadow-[#123f53]/10 backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-5 text-slate-500">
          Revisa la vista previa antes de guardar tus cambios.
        </p>
        <button
          type="submit"
          disabled={loading}
          className="w-full cursor-pointer rounded-xl bg-[#123f53] px-6 py-3 font-semibold text-white shadow-md shadow-[#123f53]/20 transition hover:-translate-y-0.5 hover:bg-[#0d3141] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {loading ? "Guardando..." : "Guardar cambios"}
        </button>
      </div>
    </form>
  );
}
