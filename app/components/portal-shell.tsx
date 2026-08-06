"use client";

import Link from "next/link";
import Image from "next/image";
import { ReactNode, useState } from "react";
import { usePathname } from "next/navigation";
import LogoutButton from "@/app/dashboard/logout-button";
import NotificationCenter from "@/app/components/notification-center";

type PortalShellProps = {
  children: ReactNode;
  fullName?: string | null;
  email?: string | null;
  role?: string | null;
};

function getNavigation(role?: string | null) {
  if (role === "admin") {
    return [
      {
        label: "Inicio",
        href: "/dashboard",
        icon: "⌂",
      },
      {
        label: "Usuarios",
        href: "/admin/usuarios",
        icon: "♙",
      },
      {
        label: "Solicitudes",
        href: "/admin/solicitudes",
        icon: "☷",
      },
      {
        label: "Nueva solicitud",
        href: "/solicitudes/nueva",
        icon: "+",
      },
    ];
  }

  if (role === "doctor") {
    return [
      {
        label: "Inicio",
        href: "/dashboard",
        icon: "⌂",
      },
      {
        label: "Mi perfil profesional",
        href: "/doctor/perfil",
        icon: "○",
      },
    ];
  }

  if (role === "partner") {
    return [
      {
        label: "Inicio",
        href: "/dashboard",
        icon: "⌂",
      },
      {
        label: "Nueva solicitud",
        href: "/solicitudes/nueva",
        icon: "+",
      },
    ];
  }

  return [
    {
      label: "Inicio",
      href: "/dashboard",
      icon: "⌂",
    },
  ];
}

export default function PortalShell({
  children,
  fullName,
  email,
  role,
}: PortalShellProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigation = getNavigation(role);

  function isActive(href: string) {
    if (href === "/dashboard") {
      return pathname === "/dashboard";
    }

    return pathname.startsWith(href);
  }

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      {/* Fondo oscuro del menú móvil */}
      {menuOpen && (
        <button
          type="button"
          aria-label="Cerrar menú"
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
        />
      )}

      {/* Menú lateral */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-[#123f53] px-5 py-6 text-white shadow-xl transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          menuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between">
          <Link
            href="/dashboard"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-3"
          >
            <Image
              src="/favicon.ico"
              alt="AikuCare"
              width={62}
              height={62}
              className="rounded-full border border-white/30"
              priority
            />

            <div>
              <p className="text-lg font-semibold tracking-[0.14em]">
                AIKUCARE
              </p>

              <p className="text-xs text-white/60">
                {role === "admin"
                  ? "Portal administrativo"
                  : role === "doctor"
                    ? "Portal médico"
                    : role === "partner"
                      ? "Portal de partner"
                      : "Portal AikuCare"}
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            className="rounded-lg p-2 text-2xl text-white/80 lg:hidden"
            aria-label="Cerrar menú"
          >
            ×
          </button>
        </div>

        <nav className="mt-10 space-y-2">
          {navigation.map((item) => {
            const active = isActive(item.href);

            return (
              <Link
                key={`${item.href}-${item.label}`}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-4 rounded-xl px-4 py-3 text-sm font-medium transition ${
                  active
                    ? "bg-white/15 text-white shadow-sm"
                    : "text-white/75 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/25 text-lg">
                  {item.icon}
                </span>

                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto border-t border-white/20 pt-5">
          <div className="mb-5 px-2">
            <p className="truncate text-sm font-medium">
              {fullName || "Usuario"}
            </p>

            <p className="mt-1 truncate text-xs text-white/60">{email}</p>
          </div>

          <LogoutButton />
        </div>
      </aside>

      {/* Contenido */}
      <div className="min-w-0 flex-1">
        {/* Encabezado móvil */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-2xl text-slate-700"
            aria-label="Abrir menú"
          >
            ☰
          </button>

          <div className="flex items-center gap-2">
            <Image
              src="/favicon.ico"
              alt="AikuCare"
              width={38}
              height={38}
              className="rounded-full"
            />

            <span className="font-semibold tracking-wider text-slate-800">
              AIKUCARE
            </span>
          </div>

          <div className="h-11 w-11" />
        </header>

        <div className="fixed right-4 top-3 z-40 lg:static lg:flex lg:justify-end lg:px-8 lg:pt-6">
          <NotificationCenter />
        </div>

        <main className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:px-8 lg:pb-8 lg:pt-4">
          {children}
        </main>
      </div>
    </div>
  );
}
