"use client";

import { useState } from "react";
import RequestDetailModal, {
  RequestDetail,
} from "./request-detail-modal";

type RequestDetailButtonProps = {
  request: RequestDetail;
};

export default function RequestDetailButton({
  request,
}: RequestDetailButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-[#b8d3dc] bg-white px-4 py-2 text-sm font-semibold text-[#123f53] transition hover:border-[#123f53] hover:bg-[#f0faf8]"
      >
        Ver detalles
      </button>

      <RequestDetailModal
        open={open}
        request={request}
        onClose={() => setOpen(false)}
      />
    </>
  );
}