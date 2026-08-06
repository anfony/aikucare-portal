"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Notification = {
  id: string;
  notification_type: "new_request" | "doctor_assignment" | "status_change";
  title: string;
  message: string;
  href: string;
  read_at: string | null;
  created_at: string;
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function notificationIcon(type: Notification["notification_type"]) {
  if (type === "doctor_assignment") return "+";
  if (type === "status_change") return "✓";
  return "!";
}

export default function NotificationCenter() {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = useCallback(async () => {
    const supabase = createClient();
    const [notificationsResult, unreadResult] = await Promise.all([
      supabase
        .from("notifications")
        .select(
          "id, notification_type, title, message, href, read_at, created_at",
        )
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .is("read_at", null),
    ]);

    if (!notificationsResult.error) {
      setNotifications((notificationsResult.data ?? []) as Notification[]);
    }

    if (!unreadResult.error) {
      setUnreadCount(unreadResult.count ?? 0);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    const initialLoadId = window.setTimeout(() => {
      void loadNotifications();
    }, 0);
    const intervalId = window.setInterval(() => {
      void loadNotifications();
    }, 30000);

    return () => {
      window.clearTimeout(initialLoadId);
      window.clearInterval(intervalId);
    };
  }, [loadNotifications]);

  useEffect(() => {
    function closeOnOutsideClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, []);

  async function markAsRead(notification: Notification) {
    if (!notification.read_at) {
      const readAt = new Date().toISOString();
      const supabase = createClient();
      const { error } = await supabase
        .from("notifications")
        .update({ read_at: readAt })
        .eq("id", notification.id);

      if (!error) {
        setUnreadCount((current) => Math.max(0, current - 1));
        setNotifications((current) =>
          current.map((item) =>
            item.id === notification.id ? { ...item, read_at: readAt } : item,
          ),
        );
      }
    }

    setOpen(false);
    router.push(notification.href);
  }

  async function markAllAsRead() {
    const readAt = new Date().toISOString();
    const supabase = createClient();
    const { error } = await supabase
      .from("notifications")
      .update({ read_at: readAt })
      .is("read_at", null);

    if (!error) {
      setUnreadCount(0);
      setNotifications((current) =>
        current.map((notification) => ({ ...notification, read_at: readAt })),
      );
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-label={`Notificaciones${unreadCount ? `, ${unreadCount} sin leer` : ""}`}
        aria-expanded={open}
        className="relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-[#123f53] shadow-sm transition hover:border-[#8ebbc7] hover:bg-[#eef6f8]"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
          <path d="M10 21h4" />
        </svg>

        {unreadCount > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-3 top-16 z-50 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-14 sm:w-[390px]">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div>
              <h2 className="font-semibold text-slate-900">Notificaciones</h2>
              <p className="text-xs text-slate-500">
                {unreadCount === 0
                  ? "Estás al día"
                  : `${unreadCount} sin leer`}
              </p>
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="cursor-pointer text-xs font-semibold text-[#145a72] hover:text-[#123f53]"
              >
                Marcar todas como leídas
              </button>
            )}
          </div>

          <div className="max-h-[min(65vh,520px)] overflow-y-auto">
            {loading ? (
              <p className="px-4 py-8 text-center text-sm text-slate-500">
                Consultando notificaciones...
              </p>
            ) : notifications.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#eef6f8] text-[#123f53]">
                  ✓
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-800">
                  No tienes notificaciones
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Los movimientos nuevos aparecerán aquí.
                </p>
              </div>
            ) : (
              notifications.map((notification) => (
                <button
                  key={notification.id}
                  type="button"
                  onClick={() => markAsRead(notification)}
                  className={`flex w-full cursor-pointer gap-3 border-b border-slate-100 px-4 py-4 text-left transition last:border-b-0 hover:bg-slate-50 ${
                    notification.read_at ? "bg-white" : "bg-[#f3f9fa]"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                      notification.read_at
                        ? "bg-slate-100 text-slate-500"
                        : "bg-[#123f53] text-white"
                    }`}
                  >
                    {notificationIcon(notification.notification_type)}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="flex items-start gap-2">
                      <span className="flex-1 text-sm font-semibold text-slate-900">
                        {notification.title}
                      </span>
                      {!notification.read_at && (
                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#1d7a96]" />
                      )}
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-slate-600">
                      {notification.message}
                    </span>
                    <span className="mt-1.5 block text-[11px] font-medium text-slate-400">
                      {formatDate(notification.created_at)}
                    </span>
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
