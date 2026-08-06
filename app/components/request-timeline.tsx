"use client";

import { useEffect, useState } from "react";
import {
  getRequestTimelineAction,
  RequestTimelineEvent,
} from "@/app/actions/request-timeline";

type RequestTimelineProps = {
  requestId: string;
};

const eventContent: Record<
  RequestTimelineEvent["eventType"],
  { title: string; icon: string; color: string }
> = {
  created: {
    title: "Solicitud creada",
    icon: "+",
    color: "bg-[#123f53] text-white",
  },
  assigned: {
    title: "Médico asignado",
    icon: "✚",
    color: "bg-blue-100 text-blue-700",
  },
  accepted: {
    title: "Solicitud aceptada",
    icon: "✓",
    color: "bg-emerald-100 text-emerald-700",
  },
  finalized: {
    title: "Atención finalizada",
    icon: "✓",
    color: "bg-green-100 text-green-700",
  },
  cancelled: {
    title: "Solicitud cancelada",
    icon: "×",
    color: "bg-red-100 text-red-700",
  },
};

function formatEventDescription(event: RequestTimelineEvent) {
  if (event.eventType === "created") {
    return `${event.actorName} registró la solicitud.`;
  }

  if (event.eventType === "assigned") {
    return `${event.actorName} asignó la solicitud a ${
      event.doctorName || "un médico"
    }.`;
  }

  if (event.eventType === "accepted") {
    return `${event.actorName} aceptó la solicitud.`;
  }

  if (event.eventType === "finalized") {
    return `${event.actorName} marcó la atención como finalizada.`;
  }

  return `${event.actorName} canceló la solicitud.`;
}

export default function RequestTimeline({ requestId }: RequestTimelineProps) {
  const [events, setEvents] = useState<RequestTimelineEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;

    void getRequestTimelineAction(requestId).then((result) => {
      if (!active) return;

      setEvents(result.events);
      setMessage(result.success ? "" : result.message);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [requestId]);

  return (
    <section className="rounded-2xl border border-[#dcebed] bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-[#123f53]">Línea de tiempo</h3>
          <p className="mt-1 text-xs text-slate-500">
            Historial de responsables y cambios de estado.
          </p>
        </div>
        <span className="rounded-full bg-[#eef6f8] px-2.5 py-1 text-xs font-semibold text-[#315f6f]">
          {events.length} eventos
        </span>
      </div>

      {loading ? (
        <div className="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
          Consultando movimientos...
        </div>
      ) : message ? (
        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          {message}
        </div>
      ) : events.length ? (
        <ol className="mt-6 space-y-0">
          {events.map((event, index) => {
            const content = eventContent[event.eventType];

            return (
              <li key={event.id} className="relative flex gap-4 pb-6 last:pb-0">
                {index < events.length - 1 && (
                  <span className="absolute left-4 top-8 h-full w-px bg-slate-200" />
                )}
                <span
                  aria-hidden="true"
                  className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${content.color}`}
                >
                  {content.icon}
                </span>
                <div className="min-w-0 pt-0.5">
                  <p className="text-sm font-semibold text-slate-900">
                    {content.title}
                  </p>
                  <p className="mt-1 text-sm leading-5 text-slate-600">
                    {formatEventDescription(event)}
                  </p>
                  <time className="mt-1.5 block text-xs text-slate-400">
                    {new Intl.DateTimeFormat("es-MX", {
                      dateStyle: "long",
                      timeStyle: "short",
                    }).format(new Date(event.createdAt))}
                  </time>
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
          Todavía no hay movimientos registrados.
        </p>
      )}
    </section>
  );
}
