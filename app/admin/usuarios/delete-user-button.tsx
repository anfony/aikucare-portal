"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { deleteUserAction } from "./actions";

type DeleteUserButtonProps = {
  userId: string;
  userName: string;
};

export default function DeleteUserButton({
  userId,
  userName,
}: DeleteUserButtonProps) {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleDelete() {
    const confirmed = window.confirm(
      `¿Seguro que deseas eliminar a ${userName}? Esta acción no se puede deshacer.`,
    );

    if (!confirmed) return;

    setLoading(true);
    setMessage("");

    const result = await deleteUserAction(userId);

    if (!result.success) {
      setMessage(result.message);
      setLoading(false);
      return;
    }

    router.refresh();
  }

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={handleDelete}
        disabled={loading}
        className="cursor-pointer text-sm font-semibold text-red-600 transition hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? "Eliminando..." : "Eliminar usuario"}
      </button>

      {message && (
        <p className="mt-2 text-sm text-red-600">
          {message}
        </p>
      )}
    </div>
  );
}