import Link from "next/link";
import { redirect } from "next/navigation";
import PortalShell from "@/app/components/portal-shell";
import RoleSelector from "@/app/dashboard/role-selector";
import DeactivateUserButton from "./deactivate-user-button";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type AdminUsersPageProps = {
  searchParams: Promise<{
    page?: string;
  }>;
};

const PAGE_SIZE = 20;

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

  const requestedPage = Number(params.page ?? "1");
  const currentPage =
    Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  const from = (currentPage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const {
    data: profiles,
    count,
    error,
  } = await supabase
    .from("profiles")
    .select("id, full_name, role, active, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, to);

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

  const emailByUserId = new Map(
    (authUsers ?? []).map((authUser) => [
      authUser.id,
      authUser.email ?? "Correo no disponible",
    ]),
  );
  const totalUsers = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalUsers / PAGE_SIZE));

  if (currentPage > totalPages && totalUsers > 0) {
    redirect(`/admin/usuarios?page=${totalPages}`);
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

        <div className="mt-6 flex items-center justify-between gap-4">
          <p className="text-sm text-slate-600">
            {totalUsers} usuarios registrados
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

              return (
                <article
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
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
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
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
              <p className="text-slate-600">No hay usuarios registrados.</p>
            </div>
          )}
        </div>

        <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-6">
          {currentPage > 1 ? (
            <Link
              href={`/admin/usuarios?page=${currentPage - 1}`}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              ← Anterior
            </Link>
          ) : (
            <span />
          )}

          {currentPage < totalPages && (
            <Link
              href={`/admin/usuarios?page=${currentPage + 1}`}
              className="rounded-xl bg-[#123f53] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0f3445]"
            >
              Siguiente →
            </Link>
          )}
        </div>
      </section>
    </PortalShell>
  );
}
