import Link from "next/link";
import { redirect } from "next/navigation";
import PortalShell from "@/app/components/portal-shell";
import RoleSelector from "@/app/dashboard/role-selector";
import DeactivateUserButton from "./deactivate-user-button";
import DoctorProfileDetailButton from "./doctor-profile-detail-button";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type AdminUsersPageProps = {
  searchParams: Promise<{
    page?: string | string[];
    name?: string | string[];
    role?: string | string[];
    status?: string | string[];
    pageSize?: string | string[];
  }>;
};

function firstValue(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

function getInitials(name?: string | null) {
  const words = name?.trim().split(/\s+/).filter(Boolean) ?? [];

  if (!words.length) return "MD";

  return words
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase();
}

function getRolePresentation(role: string) {
  if (role === "doctor") {
    return {
      label: "Perfil médico",
      subtitle: "Profesional de la salud",
      badge: "+",
      headerClass:
        "from-[#123f53] via-[#174f62] to-[#176b70] text-[#9fe1d5]",
    };
  }

  if (role === "admin") {
    return {
      label: "Administrador",
      subtitle: "Gestión integral del portal",
      badge: "A",
      headerClass:
        "from-[#172554] via-[#1e3a5f] to-[#315f6f] text-blue-100",
    };
  }

  if (role === "partner") {
    return {
      label: "Partner",
      subtitle: "Coordinación de servicios",
      badge: "P",
      headerClass:
        "from-[#134e4a] via-[#176b70] to-[#238c85] text-emerald-100",
    };
  }

  return {
    label: "Usuario",
    subtitle: "Acceso al portal",
    badge: "U",
    headerClass:
      "from-slate-700 via-slate-600 to-[#315f6f] text-slate-100",
  };
}

function formatRegistrationDate(date?: string | null) {
  if (!date) return "Sin fecha";

  return new Intl.DateTimeFormat("es-MX", {
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

export default async function AdminUsersPage({
  searchParams,
}: AdminUsersPageProps) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const { data: currentProfile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .single();

  if (currentProfile?.role !== "admin") {
    redirect("/dashboard");
  }

  const params = await searchParams;

  const currentName = firstValue(params.name)?.trim() ?? "";
  const requestedRole = firstValue(params.role) ?? "todos";
  const currentRole = ["admin", "doctor", "partner"].includes(requestedRole)
    ? requestedRole
    : "todos";
  const requestedStatus = firstValue(params.status) ?? "todos";
  const currentStatus = ["activo", "inactivo"].includes(requestedStatus)
    ? requestedStatus
    : "todos";
  const requestedPageSize = Number(firstValue(params.pageSize));
  const pageSize = [10, 15, 20].includes(requestedPageSize)
    ? requestedPageSize
    : 10;
  const requestedPage = Number(firstValue(params.page) ?? "1");
  const currentPage =
    Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  const from = (currentPage - 1) * pageSize;
  const to = from + pageSize - 1;

  let profilesQuery = supabase
    .from("profiles")
    .select("id, full_name, role, active, created_at", { count: "exact" })
    .order("created_at", { ascending: false });

  if (currentName) {
    profilesQuery = profilesQuery.ilike("full_name", `%${currentName}%`);
  }

  if (currentRole !== "todos") {
    profilesQuery = profilesQuery.eq("role", currentRole);
  }

  if (currentStatus !== "todos") {
    profilesQuery = profilesQuery.eq("active", currentStatus === "activo");
  }

  const { data: profiles, count, error } = await profilesQuery.range(from, to);

  if (error) {
    console.error("Error al consultar usuarios:", error.message);
  }
  const adminClient = createAdminClient();

  const {
    data: { users: authUsers },
    error: authUsersError,
  } = await adminClient.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });

  if (authUsersError) {
    console.error("Error consultando usuarios de Auth:", authUsersError);
  }

  const visibleDoctorIds = (profiles ?? [])
    .filter((profile) => profile.role === "doctor")
    .map((profile) => profile.id);

  const { data: doctorProfiles, error: doctorProfilesError } = visibleDoctorIds.length
    ? await adminClient
        .from("doctor_profiles")
        .select("id, phone, specialty, professional_license, biography")
        .in("id", visibleDoctorIds)
    : { data: [], error: null };

  if (doctorProfilesError) {
    console.warn("No fue posible consultar los perfiles médicos.");
  }

  const doctorProfileById = new Map(
    (doctorProfiles ?? []).map((doctorProfile) => [
      doctorProfile.id,
      doctorProfile,
    ]),
  );

  const emailByUserId = new Map(
    (authUsers ?? []).map((authUser) => [
      authUser.id,
      authUser.email ?? "Correo no disponible",
    ]),
  );
  const totalUsers = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalUsers / pageSize));

  function buildUsersUrl(page: number) {
    const urlParams = new URLSearchParams({
      page: String(page),
      name: currentName,
      role: currentRole,
      status: currentStatus,
      pageSize: String(pageSize),
    });

    return `/admin/usuarios?${urlParams.toString()}`;
  }

  if (currentPage > totalPages) {
    redirect(buildUsersUrl(totalPages));
  }

  return (
    <PortalShell
      fullName={currentProfile?.full_name}
      email={user.email}
      role={currentProfile?.role}
    >
      <section className="overflow-hidden rounded-[28px] border border-[#dcebed] bg-[#f8fbfc] p-4 shadow-[0_22px_70px_-38px_rgba(18,63,83,0.35)] sm:p-6 lg:p-8">
        <div className="relative overflow-hidden rounded-[24px] bg-[#123f53] px-6 py-7 text-white shadow-lg shadow-[#123f53]/15 sm:px-8 sm:py-9">
          <div className="absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[#75d7c4]/20 blur-3xl" />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9fe1d5]">
                Administración de accesos
              </p>
              <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                Gestión de usuarios
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-cyan-50/75">
                Controla perfiles, permisos y disponibilidad del equipo desde
                una vista centralizada.
              </p>
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/10 px-5 py-3 backdrop-blur-sm">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-50/60">
                  Usuarios encontrados
                </p>
                <p className="mt-1 text-3xl font-bold">{totalUsers}</p>
              </div>
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15"
              >
                Volver al dashboard
              </Link>
            </div>
          </div>
        </div>

        <form
          action="/admin/usuarios"
          className="mt-6 grid gap-4 rounded-2xl border border-[#deeaed] bg-white p-5 shadow-sm md:grid-cols-2 xl:grid-cols-[minmax(220px,1fr)_180px_180px_110px_auto] xl:items-end"
        >
          <input type="hidden" name="page" value="1" />

          <div>
            <label
              htmlFor="name"
              className="text-sm font-medium text-slate-700"
            >
              Nombre
            </label>
            <input
              id="name"
              name="name"
              type="search"
              defaultValue={currentName}
              placeholder="Buscar por nombre"
              className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#238c85] focus:bg-white focus:ring-4 focus:ring-[#238c85]/10"
            />
          </div>

          <div>
            <label
              htmlFor="role"
              className="text-sm font-medium text-slate-700"
            >
              Rol
            </label>
            <select
              id="role"
              name="role"
              defaultValue={currentRole}
              className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-[#238c85] focus:bg-white focus:ring-4 focus:ring-[#238c85]/10"
            >
              <option value="todos">Todos los roles</option>
              <option value="admin">Administrador</option>
              <option value="doctor">Médico</option>
              <option value="partner">Partner</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="status"
              className="text-sm font-medium text-slate-700"
            >
              Estado
            </label>
            <select
              id="status"
              name="status"
              defaultValue={currentStatus}
              className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-[#238c85] focus:bg-white focus:ring-4 focus:ring-[#238c85]/10"
            >
              <option value="todos">Todos</option>
              <option value="activo">Activos</option>
              <option value="inactivo">Inactivos</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="pageSize"
              className="text-sm font-medium text-slate-700"
            >
              Mostrar
            </label>
            <select
              id="pageSize"
              name="pageSize"
              defaultValue={String(pageSize)}
              className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-[#238c85] focus:bg-white focus:ring-4 focus:ring-[#238c85]/10"
            >
              <option value="10">10</option>
              <option value="15">15</option>
              <option value="20">20</option>
            </select>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="min-w-0 flex-1 rounded-xl bg-[#123f53] px-3 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-[#0f3445] sm:flex-none sm:px-4"
            >
              Filtrar
            </button>

            {(currentName ||
              currentRole !== "todos" ||
              currentStatus !== "todos" ||
              pageSize !== 10) && (
              <Link
                href="/admin/usuarios"
                className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-center text-sm font-semibold text-slate-700 transition hover:bg-slate-100 sm:flex-none sm:px-4"
              >
                Limpiar
              </Link>
            )}
          </div>
        </form>

        <div className="mt-5 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <p className="text-sm text-slate-600">
            {totalUsers}{" "}
            {totalUsers === 1 ? "usuario encontrado" : "usuarios encontrados"}
          </p>

          <p className="text-sm text-slate-500">
            Página {currentPage} de {totalPages}
          </p>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {profiles?.length ? (
            profiles.map((item) => {
              const userEmail =
                emailByUserId.get(item.id) ?? "Correo no disponible";
              const doctorProfile = doctorProfileById.get(item.id);
              const isDoctor = item.role === "doctor";
              const displayName = item.full_name || "Sin nombre";
              const rolePresentation = getRolePresentation(item.role);
              const completedDoctorFields = doctorProfile
                ? [
                    doctorProfile.phone,
                    doctorProfile.specialty,
                    doctorProfile.professional_license,
                    doctorProfile.biography,
                  ].filter((value) => Boolean(value?.trim())).length
                : 0;
              const doctorProfileCompletion = completedDoctorFields * 25;

              return (
                <article
                  key={item.id}
                  className="group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-[#cfe2e5] bg-white shadow-sm transition duration-200 hover:border-[#b8d7df] hover:shadow-lg hover:shadow-slate-200/60"
                >
                  <header
                    className={`relative overflow-hidden bg-gradient-to-br px-5 py-5 text-white ${rolePresentation.headerClass}`}
                  >
                    <div className="absolute -right-8 -top-12 h-36 w-36 rounded-full bg-white/10 blur-2xl" />
                    <div className="absolute -bottom-16 left-10 h-28 w-28 rounded-full bg-white/10 blur-2xl" />

                    <div className="relative flex items-start gap-4">
                      <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/15 text-lg font-bold tracking-wide shadow-inner">
                        {getInitials(item.full_name)}
                        <span
                          aria-hidden="true"
                          className="absolute -bottom-1 -right-1 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-white/60 bg-[#75d7c4] px-1 text-[11px] font-bold leading-none text-[#123f53]"
                        >
                          {rolePresentation.badge}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-current">
                            {rolePresentation.label}
                          </p>
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                              item.active
                                ? "bg-emerald-300/15 text-emerald-100 ring-1 ring-inset ring-emerald-200/20"
                                : "bg-red-300/15 text-red-100 ring-1 ring-inset ring-red-200/20"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                item.active ? "bg-emerald-300" : "bg-red-300"
                              }`}
                            />
                            {item.active ? "Activo" : "Inactivo"}
                          </span>
                        </div>

                        <h2 className="mt-2 truncate text-lg font-bold tracking-tight text-white">
                          {displayName}
                        </h2>
                        <p className="mt-1 truncate text-sm font-medium text-white/70">
                          {isDoctor
                            ? doctorProfile?.specialty ||
                              "Especialidad por registrar"
                            : rolePresentation.subtitle}
                        </p>
                      </div>
                    </div>
                  </header>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="rounded-xl border border-[#deeaed] bg-[#f7fbfb] px-4 py-3">
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5b7d88]">
                        Contacto
                      </p>
                      <p className="mt-1 break-all text-sm font-medium text-slate-800">
                        {userEmail}
                      </p>
                      {isDoctor && (
                        <p className="mt-1 text-sm text-slate-500">
                          {doctorProfile?.phone || "Teléfono sin registrar"}
                        </p>
                      )}
                    </div>

                    <dl className="mt-4 grid grid-cols-2 gap-3">
                      <div className="min-w-0 rounded-xl border border-slate-200 px-3 py-3">
                        <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          {isDoctor ? "Cédula profesional" : "Tipo de acceso"}
                        </dt>
                        <dd className="mt-1 truncate text-sm font-semibold text-slate-800">
                          {isDoctor
                            ? doctorProfile?.professional_license ||
                              "Sin registrar"
                            : rolePresentation.label}
                        </dd>
                      </div>
                      <div className="rounded-xl border border-slate-200 px-3 py-3">
                        <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          {isDoctor ? "Perfil completado" : "Miembro desde"}
                        </dt>
                        <dd className="mt-1 text-sm font-semibold text-slate-800">
                          {isDoctor
                            ? `${doctorProfileCompletion}%`
                            : formatRegistrationDate(item.created_at)}
                        </dd>
                        {isDoctor && (
                          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-[#238c85]"
                              style={{ width: `${doctorProfileCompletion}%` }}
                            />
                          </div>
                        )}
                      </div>
                    </dl>

                    {isDoctor && doctorProfile?.biography && (
                      <p className="mt-4 line-clamp-2 text-sm leading-5 text-slate-500">
                        {doctorProfile.biography}
                      </p>
                    )}

                    {item.id === user.id ? (
                      <div className="mt-auto pt-5">
                        <p className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-center text-xs font-semibold text-blue-700">
                          Esta es tu cuenta actual
                        </p>
                      </div>
                    ) : (
                      <div className="mt-auto pt-5">
                        {isDoctor && (
                          <DoctorProfileDetailButton
                            doctor={{
                              fullName: item.full_name || "Médico sin nombre",
                              email: userEmail,
                              active: item.active,
                              phone: doctorProfile?.phone,
                              specialty: doctorProfile?.specialty,
                              professionalLicense:
                                doctorProfile?.professional_license,
                              biography: doctorProfile?.biography,
                            }}
                          />
                        )}

                        <div
                          className={`${
                            isDoctor ? "mt-5" : ""
                          } border-t border-slate-200 pt-4`}
                        >
                          <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-400">
                            Administración de cuenta
                          </p>
                          <RoleSelector
                            profileId={item.id}
                            currentRole={item.role}
                          />

                          <div className="mt-3">
                            <DeactivateUserButton
                              userId={item.id}
                              userName={displayName}
                              userEmail={userEmail}
                              active={item.active}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              );
            })
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center md:col-span-2 xl:col-span-3">
              <p className="text-slate-600">
                No hay usuarios que coincidan con los filtros seleccionados.
              </p>
            </div>
          )}
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 border-t border-slate-200 pt-6">
          {currentPage > 1 ? (
            <Link
              href={buildUsersUrl(currentPage - 1)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-center text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:px-4"
            >
              ← Anterior
            </Link>
          ) : (
            <span className="rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-center text-sm font-semibold text-slate-400 sm:px-4">
              ← Anterior
            </span>
          )}

          {currentPage < totalPages ? (
            <Link
              href={buildUsersUrl(currentPage + 1)}
              className="rounded-xl bg-[#123f53] px-3 py-2 text-center text-sm font-semibold text-white transition hover:bg-[#0f3445] sm:px-4"
            >
              Siguiente →
            </Link>
          ) : (
            <span className="rounded-xl bg-slate-200 px-3 py-2 text-center text-sm font-semibold text-slate-400 sm:px-4">
              Siguiente →
            </span>
          )}
        </div>
      </section>
    </PortalShell>
  );
}
