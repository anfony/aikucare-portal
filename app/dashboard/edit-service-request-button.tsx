"use client";

import { useEffect, useState } from "react";
import { updateServiceRequestAction } from "@/app/actions/update-service-request";
import ModalPortal from "@/app/components/modal-portal";

type PartnerOption = { id: string; name: string };
type EditableRequest = {
  id: string;
  partnerId: string | null;
  requestDate: string;
  serviceType: "videollamada" | "llamada" | "domicilio" | "consultorio";
  symptoms: string;
  attentionAddress: string;
  addressReferences: string;
  latitude: number | null;
  longitude: number | null;
  medicalRecordNumber: string | null;
  patientName: string | null;
  patientAge: number | null;
  patientPhone: string | null;
};
type EditServiceRequestButtonProps = { request: EditableRequest; partners: PartnerOption[] };
const serviceOptions = [["videollamada", "Videollamada"], ["llamada", "Llamada"], ["domicilio", "A domicilio"], ["consultorio", "Consultorio"]] as const;
const inputClasses = "w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#238c85] focus:ring-4 focus:ring-[#238c85]/10";

export default function EditServiceRequestButton({ request, partners }: EditServiceRequestButtonProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState(() => getForm(request));
  useEffect(() => { if (!open) return; document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = ""; }; }, [open]);
  function updateField(field: keyof typeof form, value: string) { setForm((current) => ({ ...current, [field]: value })); }
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setMessage("");
    const result = await updateServiceRequestAction({ requestId: request.id, ...form, serviceType: form.serviceType });
    if (!result.success) { setMessage(result.message); setLoading(false); return; }
    setOpen(false); setLoading(false);
  }

  return <>
    <button type="button" onClick={() => { setForm(getForm(request)); setMessage(""); setOpen(true); }} className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-[#238c85] bg-[#eef8f7] px-4 py-2 text-sm font-semibold text-[#087a6c] transition hover:bg-[#dff5ee]">Editar</button>
    {open && <ModalPortal><div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 px-4 py-6 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b border-slate-200 bg-[#f4f9fb] px-5 py-5 sm:px-7"><div><span className="text-xs font-semibold uppercase tracking-wide text-[#087a6c]">Solicitud #{request.id.slice(0, 8)}</span><h2 className="mt-2 text-xl font-bold text-[#123f53]">Editar solicitud</h2><p className="mt-1 text-sm text-slate-500">Solo se puede editar mientras está pendiente o asignada.</p></div><button type="button" onClick={() => setOpen(false)} className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-xl text-slate-500 hover:bg-slate-100" aria-label="Cerrar edición">×</button></header>
        <form onSubmit={handleSubmit} className="space-y-5 px-5 py-6 sm:px-7">
          <div className="grid gap-4 sm:grid-cols-2"><Field label="Fecha de la solicitud"><input type="date" value={form.requestDate} onChange={(event) => updateField("requestDate", event.target.value)} required className={inputClasses} /></Field><Field label="Partner"><select value={form.partnerId} onChange={(event) => updateField("partnerId", event.target.value)} required disabled={partners.length < 2} className={inputClasses}>{partners.map((partner) => <option key={partner.id} value={partner.id}>{partner.name}</option>)}</select></Field></div>
          <Field label="Tipo de atención"><select value={form.serviceType} onChange={(event) => updateField("serviceType", event.target.value)} className={inputClasses}>{serviceOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field>
          <div className="grid gap-4 sm:grid-cols-2"><Field label="Expediente"><input value={form.medicalRecordNumber} onChange={(event) => updateField("medicalRecordNumber", event.target.value)} required className={inputClasses} /></Field><Field label="Edad"><input type="number" min={0} max={120} value={form.patientAge} onChange={(event) => updateField("patientAge", event.target.value)} required className={inputClasses} /></Field><Field label="Nombre completo" className="sm:col-span-2"><input value={form.patientName} onChange={(event) => updateField("patientName", event.target.value)} required className={inputClasses} /></Field><Field label="Teléfono"><input type="tel" inputMode="numeric" maxLength={10} pattern="[0-9]{10}" value={form.patientPhone} onChange={(event) => updateField("patientPhone", event.target.value.replace(/\D/g, "").slice(0, 10))} required className={inputClasses} /></Field></div>
          <Field label="Sintomatología"><textarea value={form.symptoms} onChange={(event) => updateField("symptoms", event.target.value)} required rows={4} className={`${inputClasses} resize-y`} /></Field>
          <div className="grid gap-4 sm:grid-cols-2"><Field label="Dirección de atención" className="sm:col-span-2"><input value={form.attentionAddress} onChange={(event) => updateField("attentionAddress", event.target.value)} className={inputClasses} /></Field><Field label="Referencias" className="sm:col-span-2"><textarea value={form.addressReferences} onChange={(event) => updateField("addressReferences", event.target.value)} rows={2} className={`${inputClasses} resize-y`} /></Field><Field label="Latitud"><input type="number" step="any" value={form.latitude} onChange={(event) => updateField("latitude", event.target.value)} className={inputClasses} /></Field><Field label="Longitud"><input type="number" step="any" value={form.longitude} onChange={(event) => updateField("longitude", event.target.value)} className={inputClasses} /></Field></div>
          {message && <p className="text-sm font-medium text-red-600">{message}</p>}<div className="flex justify-end gap-3 border-t border-slate-200 pt-5"><button type="button" onClick={() => setOpen(false)} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancelar</button><button type="submit" disabled={loading} className="rounded-xl bg-[#123f53] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0f3445] disabled:opacity-60">{loading ? "Guardando..." : "Guardar cambios"}</button></div>
        </form>
      </div>
    </div></ModalPortal>}
  </>;
}

function getForm(request: EditableRequest) { return { partnerId: request.partnerId ?? "", requestDate: request.requestDate, serviceType: request.serviceType, symptoms: request.symptoms, attentionAddress: request.attentionAddress, addressReferences: request.addressReferences, latitude: request.latitude?.toString() ?? "", longitude: request.longitude?.toString() ?? "", medicalRecordNumber: request.medicalRecordNumber ?? "", patientName: request.patientName ?? "", patientAge: request.patientAge?.toString() ?? "", patientPhone: request.patientPhone ?? "" }; }
function Field({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) { return <label className={className}><span className="mb-2 block text-sm font-semibold text-[#123f53]">{label}</span>{children}</label>; }