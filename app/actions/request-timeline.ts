"use server";

import {
  createAdminClient,
  createAdminDatabaseClient,
} from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type RequestTimelineEvent = {
  id: string;
  eventType: "created" | "assigned" | "accepted" | "finalized" | "cancelled";
  actorName: string;
  doctorName: string | null;
  createdAt: string;
};

type EventMetadata = {
  doctor_id?: string;
};

export async function getRequestTimelineAction(requestId: string): Promise<{
  success: boolean;
  events: RequestTimelineEvent[];
  message: string;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, events: [], message: "Tu sesión no está activa." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile) {
    return { success: false, events: [], message: "Perfil no disponible." };
  }

  const adminClient = createAdminClient();
  const { data: request } = await adminClient
    .from("service_requests")
    .select("patient_id, partner_id, doctor_id")
    .eq("id", requestId)
    .maybeSingle();

  const canView =
    Boolean(request) &&
    (profile.role === "admin" ||
      request?.patient_id === user.id ||
      request?.partner_id === user.id ||
      (profile.role === "doctor" && request?.doctor_id === user.id));

  if (!canView) {
    return {
      success: false,
      events: [],
      message: "No tienes permiso para consultar esta solicitud.",
    };
  }

  const adminDatabase = createAdminDatabaseClient();
  const { data: events, error } = await adminDatabase
    .from("service_request_events")
    .select("id, event_type, actor_id, metadata, created_at")
    .eq("request_id", requestId)
    .order("created_at", { ascending: true });

  if (error) {
    console.warn("No fue posible consultar la línea de tiempo.", {
      code: error.code,
      message: error.message,
    });
    return {
      success: false,
      events: [],
      message: "No fue posible consultar el historial de cambios.",
    };
  }

  const actorIds = (events ?? [])
    .map((event) => event.actor_id)
    .filter((id): id is string => Boolean(id));
  const doctorIds = (events ?? [])
    .map((event) => (event.metadata as EventMetadata | null)?.doctor_id)
    .filter((id): id is string => Boolean(id));
  const profileIds = [...new Set([...actorIds, ...doctorIds])];

  const { data: relatedProfiles } = profileIds.length
    ? await adminDatabase
        .from("profiles")
        .select("id, full_name")
        .in("id", profileIds)
    : { data: [] };

  const nameById = new Map(
    (relatedProfiles ?? []).map((relatedProfile) => [
      relatedProfile.id,
      relatedProfile.full_name || "Usuario sin nombre",
    ]),
  );

  return {
    success: true,
    message: "",
    events: (events ?? []).map((event) => {
      const metadata = event.metadata as EventMetadata | null;

      return {
        id: event.id,
        eventType: event.event_type as RequestTimelineEvent["eventType"],
        actorName: event.actor_id
          ? nameById.get(event.actor_id) || "Usuario sin nombre"
          : "Sistema AikuCare",
        doctorName: metadata?.doctor_id
          ? nameById.get(metadata.doctor_id) || "Médico sin nombre"
          : null,
        createdAt: event.created_at,
      };
    }),
  };
}
