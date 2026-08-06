"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

const INACTIVITY_LIMIT_MS = 10 * 60 * 1000;
const LAST_ACTIVITY_KEY = "aikucare-last-activity";
const ACTIVITY_WRITE_INTERVAL_MS = 1000;

export default function SessionTimeout() {
  useEffect(() => {
    const supabase = createClient();
    let hasActiveSession = false;
    let signingOut = false;
    let lastActivityWrite = 0;

    function recordActivity() {
      if (!hasActiveSession || signingOut) return;

      const now = Date.now();

      if (now - lastActivityWrite < ACTIVITY_WRITE_INTERVAL_MS) return;

      lastActivityWrite = now;
      localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
    }

    async function expireSession() {
      if (signingOut) return;

      signingOut = true;
      localStorage.removeItem(LAST_ACTIVITY_KEY);
      await supabase.auth.signOut();
      window.location.href = "/?expired=true";
    }

    function checkInactivity() {
      if (!hasActiveSession || signingOut) return;

      const lastActivity = Number(localStorage.getItem(LAST_ACTIVITY_KEY));

      if (!Number.isFinite(lastActivity)) {
        recordActivity();
        return;
      }

      if (Date.now() - lastActivity >= INACTIVITY_LIMIT_MS) {
        void expireSession();
      }
    }

    const activityEvents: (keyof WindowEventMap)[] = [
      "keydown",
      "pointerdown",
      "pointermove",
      "scroll",
    ];

    activityEvents.forEach((eventName) => {
      window.addEventListener(eventName, recordActivity, { passive: true });
    });

    const inactivityInterval = window.setInterval(checkInactivity, 1000);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      hasActiveSession = Boolean(session);

      if (event === "SIGNED_IN") {
        lastActivityWrite = Date.now();
        localStorage.setItem(LAST_ACTIVITY_KEY, String(lastActivityWrite));
      }

      if (event === "SIGNED_OUT") {
        localStorage.removeItem(LAST_ACTIVITY_KEY);
      }
    });

    void supabase.auth.getSession().then(({ data }) => {
      hasActiveSession = Boolean(data.session);

      if (hasActiveSession && !localStorage.getItem(LAST_ACTIVITY_KEY)) {
        recordActivity();
      }

      checkInactivity();
    });

    return () => {
      activityEvents.forEach((eventName) => {
        window.removeEventListener(eventName, recordActivity);
      });
      window.clearInterval(inactivityInterval);
      subscription.unsubscribe();
    };
  }, []);

  return null;
}
