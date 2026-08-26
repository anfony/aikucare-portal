"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const serviceTypes = ["videollamada", "llamada", "domicilio", "consultorio"] as const;
type ServiceType = (typeof serviceTypes)[number];

export type UpdateServiceRequestInput = {
  requestId: string;
  partnerId: string;
  requestDate: string;
  serviceType: ServiceType;
  symptoms: string;
  attentionAddress: string;
  addressReferences: string;
  latitude: string;
  longitude: string;
  medicalRecordNumber: string;
  patientName: string;
  patientAge: string;
  patientPhone: string;
};

type UpdateServiceRequestResult = { success: true } | { success: false; message: string };

function parseCoordinate(value: string, minimum: number, maximum: number) {
  if (!value) return null;
  const coordinate = Number(value);
  return Number.isFinite(coordinate) && coordinate >= minimum && coordinate <= maximum ? coordinate : undefined;
}

function isValidRequestDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export async function updateServiceRequestAction(input: UpdateServiceRequestInput): Promise<UpdateServiceRequestResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, message: "Tu sesión ya no está activa." };

  const inputValues = [input?.requestId, input?.partnerId, input?.requestDate, input?.serviceType, input?.symptoms, input?.attentionAddress, input?.addressReferences, input?.latitude, input?.longitude, input?.medicalRecordNumber, input?.patientName, input?.patientAge, input?.patientPhone];
  if (inputValues.some((value) => typeof value !== "string")) return { success: false, message: "Los datos enviados no son válidos." };

  const { data: profile } = await supabase.from("profiles").select("role, active").eq("id", user.id).maybeSingle();
  if (!profile || !["admin", "partner"].includes(profile.role) || profile.active === false) {
    return { success: false, message: "No tienes permisos para editar solicitudes." };
  }

  const symptoms = input.symptoms.trim();
  const medicalRecordNumber = input.medicalRecordNumber.trim();
  const patientName = input.patientName.trim();
  const patientAge = Number(input.patientAge);
  const latitude = parseCoordinate(input.latitude, -90, 90);
  const longitude = parseCoordinate(input.longitude, -180, 180);
  if (!input.requestId || !input.partnerId || !isValidRequestDate(input.requestDate) || !serviceTypes.includes(input.serviceType) || !symptoms || !medicalRecordNumber || !patientName || !Number.isInteger(patientAge) || patientAge < 0 || patientAge > 120 || !/^\d{10}$/.test(input.patientPhone) || latitude === undefined || longitude === undefined) {
    return { success: false, message: "Revisa los datos de la solicitud e inténtalo nuevamente." };
  }

  if (profile.role === "partner" && input.partnerId !== user.id) {
    return { success: false, message: "Solo puedes conservar tu organización en esta solicitud." };
  }

  const { data: partner } = await supabase.from("profiles").select("id").eq("id", input.partnerId).eq("role", "partner").eq("active", true).maybeSingle();
  if (!partner) return { success: false, message: "El partner seleccionado ya no está disponible." };

  let requestQuery = supabase.from("service_requests").update({
    partner_id: input.partnerId,
    request_date: input.requestDate,
    service_type: input.serviceType,
    reason: symptoms,
    symptoms,
    attention_address: input.attentionAddress.trim() || null,
    address_references: input.addressReferences.trim() || null,
    latitude,
    longitude,
    medical_record_number: medicalRecordNumber,
    patient_name: patientName,
    patient_age: patientAge,
    patient_phone: input.patientPhone,
  }).eq("id", input.requestId).in("status", ["pendiente", "asignada"]);
  if (profile.role === "partner") requestQuery = requestQuery.eq("partner_id", user.id);

  const { data, error } = await requestQuery.select("id");
  if (error) {
    console.error("Error al editar la solicitud:", error.message);
    return { success: false, message: "No fue posible editar la solicitud. Inténtalo nuevamente." };
  }
  if (!data?.length) return { success: false, message: "La solicitud ya no está disponible para edición." };

  revalidatePath("/dashboard");
  revalidatePath("/admin/solicitudes");
  return { success: true };
}