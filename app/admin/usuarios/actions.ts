"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function deleteUserAction(userId: string) {
  const supabase = await createClient();

  const {
    data: { user: currentUser },
  } = await supabase.auth.getUser();

  if (!currentUser) {
    return {
      success: false,
      message: "No tienes una sesión activa.",
    };
  }

  const { data: currentProfile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", currentUser.id)
    .single();

  if (profileError || currentProfile?.role !== "admin") {
    return {
      success: false,
      message: "No tienes permisos para eliminar usuarios.",
    };
  }

  if (currentUser.id === userId) {
    return {
      success: false,
      message: "No puedes eliminar tu propia cuenta administrativa.",
    };
  }

  const adminClient = createAdminClient();

  const { error } = await adminClient.auth.admin.deleteUser(userId);

  if (error) {
    console.error("Error al eliminar usuario:", error.message);

    return {
      success: false,
      message: "No fue posible eliminar al usuario.",
    };
  }

  revalidatePath("/admin/usuarios");
  revalidatePath("/dashboard");

  return {
    success: true,
    message: "Usuario eliminado correctamente.",
  };
}