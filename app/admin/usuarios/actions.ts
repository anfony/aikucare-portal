"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

async function validateAdmin() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      user: null,
      error: "No tienes una sesión activa.",
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    return {
      user: null,
      error: "No tienes permisos de administrador.",
    };
  }

  return {
    user,
    error: null,
  };
}

export async function getUserActiveRequestsAction(userId: string) {
  const validation = await validateAdmin();

  if (!validation.user) {
    return {
      success: false,
      message: validation.error,
      pending: 0,
      accepted: 0,
      total: 0,
    };
  }

  const adminClient = createAdminClient();

  const { data, error } = await adminClient
    .from("service_requests")
    .select("status")
    .or(`patient_id.eq.${userId},doctor_id.eq.${userId}`)
    .in("status", ["pendiente", "aceptada"]);

  if (error) {
    console.error("Error consultando solicitudes:", {
      message: error.message,
      details: error.details,
      hint: error.hint,
      code: error.code,
    });

    return {
      success: false,
      message: `No fue posible consultar las solicitudes: ${
        error.message || "Error desconocido"
      }`,
      pending: 0,
      accepted: 0,
      total: 0,
    };
  }

  const pending = data.filter(
    (request) => request.status === "pendiente",
  ).length;

  const accepted = data.filter(
    (request) => request.status === "aceptada",
  ).length;

  return {
    success: true,
    message: "",
    pending,
    accepted,
    total: pending + accepted,
  };
}

export async function deactivateUserAction(userId: string) {
  const validation = await validateAdmin();

  if (!validation.user) {
    return {
      success: false,
      message: validation.error,
    };
  }

  if (validation.user.id === userId) {
    return {
      success: false,
      message: "No puedes desactivar tu propia cuenta administrativa.",
    };
  }

  const adminClient = createAdminClient();

  const { error } = await adminClient
    .from("profiles")
    .update({
      active: false,
    })
    .eq("id", userId);

  if (error) {
    console.error("Error desactivando usuario:", error);

    return {
      success: false,
      message: "No fue posible desactivar al usuario.",
    };
  }

  revalidatePath("/admin/usuarios");
  revalidatePath("/dashboard");

  return {
    success: true,
    message: "Usuario desactivado correctamente.",
  };
}

export async function activateUserAction(userId: string) {
  const validation = await validateAdmin();

  if (!validation.user) {
    return {
      success: false,
      message: validation.error,
    };
  }

  const adminClient = createAdminClient();

  const { error } = await adminClient
    .from("profiles")
    .update({
      active: true,
    })
    .eq("id", userId);

  if (error) {
    console.error("Error activando usuario:", {
      message: error.message,
      details: error.details,
      hint: error.hint,
      code: error.code,
    });

    return {
      success: false,
      message:
        error.message || "No fue posible activar nuevamente al usuario.",
    };
  }

  revalidatePath("/admin/usuarios");
  revalidatePath("/dashboard");

  return {
    success: true,
    message: "Usuario activado correctamente.",
  };
}
