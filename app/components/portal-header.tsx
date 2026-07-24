import Image from "next/image";
import Link from "next/link";

type PortalHeaderProps = {
  title: string;
  subtitle?: string;
  backHref?: string;
};

export default function PortalHeader({
  title,
  subtitle,
  backHref,
}: PortalHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-4">
        <Image
          src="/favicon.ico"
          alt="AikuCare"
          width={64}
          height={64}
          className="rounded-full shadow-sm"
          priority
        />

        <div>
          <p className="text-sm font-medium text-slate-500">
            Portal AikuCare
          </p>

          <h1 className="text-2xl font-semibold text-slate-900">
            {title}
          </h1>

          {subtitle && (
            <p className="mt-1 text-sm text-slate-500">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {backHref && (
        <Link
          href={backHref}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
        >
          Volver
        </Link>
      )}
    </div>
  );
}