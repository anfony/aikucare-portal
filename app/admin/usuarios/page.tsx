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
      <section className="rounded-2xl bg-white p-5 shadow-sm sm:p-8">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500">Administración</p>

            <h1 className="mt-2 text-3xl font-semibold text-slate-900">
              Usuarios
            </h1>

            <p className="mt-2 text-sm text-slate-600">
              Administra los roles y el estado de los usuarios registrados.
            </p>
          </div>

          <Link
            href="/dashboard"
            className="inline-flex w-fit items-center justify-center rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Volver al dashboard
          </Link>
        </div>

        <form
          action="/admin/usuarios"
          className="mt-6 grid gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-2 xl:grid-cols-[minmax(220px,1fr)_180px_180px_110px_auto] xl:items-end"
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
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#123f53]"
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
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-[#123f53]"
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
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-[#123f53]"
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
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-[#123f53]"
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

              return (
                <article
                  key={item.id}
                  className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-slate-900">
                        {item.full_name || "Sin nombre"}
                      </p>

                      <p className="mt-1 break-all text-sm text-slate-600">
                        {userEmail}
                      </p>

                      <p className="mt-1 text-sm capitalize text-slate-500">
                        {item.role}
                      </p>
                    </div>

                    <span
                      className={`w-fit shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                        item.active
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {item.active ? "Activo" : "Inactivo"}
                    </span>
                  </div>

                  {item.id !== user.id && (
                    <div className="mt-4 border-t border-slate-200 pt-4">
                      {item.role === "doctor" && (
                        <div className="mb-4">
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
                        </div>
                      )}

                      <RoleSelector
                        profileId={item.id}
                        currentRole={item.role}
                      />

                      <div className="mt-4">
                        <DeactivateUserButton
                          userId={item.id}
                          userName={item.full_name || "este usuario"}
                          userEmail={userEmail}
                          active={item.active}
                        />
                      </div>
                    </div>
                  )}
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
