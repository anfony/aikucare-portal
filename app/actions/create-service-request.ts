"use server";

import { revalidatePath } from "next/cache";
import { createAdminDatabaseClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const serviceTypes = [
  "videollamada",
  "llamada",
  "domicilio",
  "consultorio",
] as const;

type ServiceType = (typeof serviceTypes)[number];

export type CreateServiceRequestInput = {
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

export type CreateServiceRequestResult =
  | {
      success: true;
      requestId: string;
      partnerName: string;
    }
  | {
      success: false;
      message: string;
    };

function parseCoordinate(
  value: string,
  minimum: number,
  maximum: number,
) {
  if (!value) return null;

  const coordinate = Number(value);
  return Number.isFinite(coordinate) &&
    coordinate >= minimum &&
    coordinate <= maximum
    ? coordinate
    : undefined;
}

function isValidRequestDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export async function createServiceRequestAction(
  input: CreateServiceRequestInput,
): Promise<CreateServiceRequestResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, message: "Tu sesión ya no está activa." };
  }

  const inputValues = [
    input?.partnerId,
    input?.requestDate,
    input?.serviceType,
    input?.symptoms,
    input?.attentionAddress,
    input?.addressReferences,
    input?.latitude,
    input?.longitude,
    input?.medicalRecordNumber,
    input?.patientName,
    input?.patientAge,
    input?.patientPhone,
  ];

  if (inputValues.some((value) => typeof value !== "string")) {
    return {
      success: false,
      message: "Los datos enviados no son válidos.",
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, active")
    .eq("id", user.id)
    .maybeSingle();

  if (
    !profile ||
    !["admin", "partner"].includes(profile.role) ||
    profile.active === false
  ) {
    return {
      success: false,
      message: "No tienes permisos para crear solicitudes.",
    };
  }

  if (profile.role === "partner" && input.partnerId !== user.id) {
    return {
      success: false,
      message: "Solo puedes crear solicitudes para tu propia organización.",
    };
  }

  const symptoms = input.symptoms.trim();
  const medicalRecordNumber = input.medicalRecordNumber.trim();
  const patientName = input.patientName.trim();
  const patientAge = Number(input.patientAge);
  const latitude = parseCoordinate(input.latitude, -90, 90);
  const longitude = parseCoordinate(input.longitude, -180, 180);
  const validDate = isValidRequestDate(input.requestDate);
  const validServiceType = serviceTypes.includes(input.serviceType);

  if (
    !input.partnerId ||
    !validDate ||
    !validServiceType ||
    !symptoms ||
    !medicalRecordNumber ||
    !patientName ||
    !Number.isInteger(patientAge) ||
    patientAge < 0 ||
    patientAge > 120 ||
    !/^\d{10}$/.test(input.patientPhone) ||
    latitude === undefined ||
    longitude === undefined
  ) {
    return {
      success: false,
      message: "Revisa los datos de la solicitud e inténtalo nuevamente.",
    };
  }

  const adminDatabase = createAdminDatabaseClient();
  const { data: partner } = await adminDatabase
    .from("profiles")
    .select("id, full_name")
    .eq("id", input.partnerId)
    .eq("role", "partner")
    .eq("active", true)
    .maybeSingle();

  if (!partner) {
    return {
      success: false,
      message: "El partner seleccionado ya no está disponible.",
    };
  }

  const requestId = crypto.randomUUID();
  const { error } = await supabase
    .from("service_requests")
    .insert({
      id: requestId,
      partner_id: partner.id,
      patient_id: null,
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
    });

  if (error) {
    console.error("Error al crear la solicitud:", {
      code: error?.code,
      message: error?.message,
    });
    return {
      success: false,
      message: "No fue posible crear la solicitud. Inténtalo nuevamente.",
    };
  }

  revalidatePath("/dashboard");
  revalidatePath("/admin/solicitudes");

  return {
    success: true,
    requestId,
    partnerName: partner.full_name || "Partner sin nombre",
  };
}
