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
    "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-[#123f53] focus:ring-4 focus:ring-[#123f53]/10";

  return (
    <form onSubmit={handleSubmit} className="space-y-7">
      <section>
        <div className="mb-5">
          <h3 className="text-lg font-bold text-[#123f53]">
            Información personal
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Datos visibles dentro del portal de AikuCare.
          </p>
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

            <p className="mt-2 text-xs text-slate-500">
              El correo de acceso no puede modificarse desde aquí.
            </p>
          </div>

          <div>
            <label
              htmlFor="phone"
              className="mb-2 block text-sm font-semibold text-[#123f53]"
            >
              Teléfono
            </label>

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

      <div className="border-t border-slate-200" />

      <section>
        <div className="mb-5">
          <h3 className="text-lg font-bold text-[#123f53]">
            Información profesional
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Información relacionada con tu actividad médica.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="specialty"
              className="mb-2 block text-sm font-semibold text-[#123f53]"
            >
              Especialidad
            </label>

            <input
              id="specialty"
              value={specialty}
              onChange={(event) => setSpecialty(event.target.value)}
              placeholder="Ej. Medicina general"
              className={inputClasses}
            />
          </div>

          <div>
            <label
              htmlFor="professionalLicense"
              className="mb-2 block text-sm font-semibold text-[#123f53]"
            >
              Cédula profesional
            </label>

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
            <label
              htmlFor="biography"
              className="mb-2 block text-sm font-semibold text-[#123f53]"
            >
              Descripción profesional
            </label>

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

      {message && (
        <div
          role="alert"
          className={`rounded-xl border px-4 py-3 text-sm ${
            success
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {message}
        </div>
      )}

      <div className="flex justify-end border-t border-slate-200 pt-6">
        <button
          type="submit"
          disabled={loading}
          className="w-full cursor-pointer rounded-xl bg-[#123f53] px-6 py-3 font-semibold text-white transition hover:bg-[#0d3141] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {loading ? "Guardando..." : "Guardar cambios"}
        </button>
      </div>
    </form>
  );
}