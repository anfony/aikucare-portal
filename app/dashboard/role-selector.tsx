"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type UserRole = "admin" | "doctor" | "partner" | "cliente";

type RoleSelectorProps = {
  profileId: string;
  currentRole: UserRole;
};

export default function RoleSelector({
  profileId,
  currentRole,
}: RoleSelectorProps) {
  const [role, setRole] = useState<UserRole>(currentRole);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function handleChange(newRole: UserRole) {
    setRole(newRole);
    setSaving(true);
    setMessage("");

    const supabase = createClient();

    const { error } = await supabase
      .from("profiles")
      .update({ role: newRole })
      .eq("id", profileId);

    if (error) {
      setRole(currentRole);
      setMessage(error.message);
    } else {
      setMessage("Rol actualizado");
    }

    setSaving(false);
  }

  return (
    <div className="mt-3 min-w-0">
      <select
        value={role}
        disabled={saving}
        onChange={(event) => handleChange(event.target.value as UserRole)}
        className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
      >
        <option value="cliente">Cliente</option>
        <option value="doctor">Doctor</option>
        <option value="partner">Partner</option>
        <option value="admin">Administrador</option>
      </select>

      {message && (
        <p className="mt-2 text-xs text-slate-500">
          {message}
        </p>
      )}
    </div>
  );
}
