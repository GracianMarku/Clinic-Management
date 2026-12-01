import { useCanManageClinicalRecord } from "@/modules/auth/hooks/usePermissions";
import PrescriptionPopup from "../popups/PrescriptionPopup";
import { ArrowLeft, Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import PrescriptionFeedback from "../components/PrescriptionFeedback";
import PrescriptionItemsTable from "../components/PrescriptionItemsTable";
import { usePrescriptionResource, usePrescriptions } from "../hooks/usePrescriptions";
import CreatePrescriptionItemPopup from "../popups/CreatePrescriptionItemPopup";
import DeletePrescriptionPopup from "../popups/DeletePrescriptionPopup";
import EditPrescriptionItemPopup from "../popups/EditPrescriptionItemPopup";
import EditPrescriptionPopup from "../popups/EditPrescriptionPopup";
import { formatPrescriptionDay, parsePrescriptionId } from "../prescriptionUtils";
import { getPrescription } from "../sdk/prescriptionsApi";

type Popup = { kind: "edit" | "delete" | "addItem" | "release" } | { kind: "editItem" | "deleteItem"; itemId: number };

function PrescriptionDetails({ id }: { id: number }) {
  const { t, i18n } = useTranslation("prescriptions");
  const canManage = useCanManageClinicalRecord();
  const { visits, patients, notice, getPrescriptionItems, releasePrescription } = usePrescriptions();
  const navigate = useNavigate();
  const loadRecord = useCallback((signal: AbortSignal) => getPrescription(id, signal), [id]);
  const resource = usePrescriptionResource(loadRecord);
  const loadItems = useCallback(async (signal: AbortSignal) => (await getPrescriptionItems(signal)).filter((item) => item.prescriptionId === id), [getPrescriptionItems, id]);
  const items = usePrescriptionResource(resource.data ? loadItems : undefined);
  const [popup, setPopup] = useState<Popup>();
  const close = () => setPopup(undefined);
  const record = resource.data;
  const visit = record && visits.data?.get(record.visitId);
  const patientId = visit?.patientId;
  const canManageRelease = canManage("prescriptions.release", visit?.doctorId);
  const canRelease = canManageRelease && visit?.status === "Completed" && !items.loading && !items.error &&
    !!items.data?.length && !record?.releasedAt;
  const refreshItems = () => { items.refresh(); resource.refresh(); };

  return <>
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("prescriptionId", { id })}</h1><p className="mt-1 text-sm text-slate-500">{t("details.description")}</p></div>
      {record && !resource.loading && <div className="flex flex-wrap gap-2">
        {canRelease && <Button size="lg" onClick={() => setPopup({ kind: "release" })}>{t("release.action")}</Button>}
        {canManage("prescriptions.update", visit?.doctorId) && <Button variant="outline" size="lg" onClick={() => setPopup({ kind: "edit" })}><Pencil aria-hidden="true" />{t("actions.edit")}</Button>}
        {canManage("prescriptions.delete", visit?.doctorId) && <Button variant="destructive" size="lg" onClick={() => setPopup({ kind: "delete" })}><Trash2 aria-hidden="true" />{t("actions.delete")}</Button>}
      </div>}
    </div>
    {notice && <p role="status" className="text-sm font-medium text-teal-800">{t(notice)}</p>}
    <PrescriptionFeedback {...resource} />
    {record && <>
      <section aria-label={t("details.summary")} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold">{t("details.summary")}</h2>
        <dl className="grid gap-4 sm:grid-cols-3">
          <div><dt className="text-xs text-slate-500">{t("fields.visit")}</dt><dd className="mt-1 text-sm"><Link to={"/visits/" + record.visitId} className="text-primary hover:underline">{t("visitId", { id: record.visitId })}</Link></dd></div>
          <div><dt className="text-xs text-slate-500">{t("fields.patient")}</dt><dd className="mt-1 text-sm">{patientId === undefined ? t("unavailable") :
            <Link to={"/patients/" + patientId} className="text-primary hover:underline">{patients.data?.get(patientId) ?? t("patientId", { id: patientId })}</Link>}</dd></div>
          <div><dt className="text-xs text-slate-500">{t("fields.date")}</dt><dd className="mt-1 text-sm"><time dateTime={record.date}>{formatPrescriptionDay(record.date, i18n.language, t("unavailable"))}</time></dd></div>
          <div><dt className="text-xs text-slate-500">{t("release.label")}</dt><dd className="mt-1 text-sm">{t(record.releasedAt ? "release.released" : "release.unreleased")}</dd></div>
          <div className="sm:col-span-3"><dt className="text-xs text-slate-500">{t("fields.notes")}</dt><dd className="mt-1 text-sm wrap-anywhere whitespace-pre-wrap">{record.notes || t("notProvided")}</dd></div>
        </dl>
        {canManageRelease && !record.releasedAt && visit && !canRelease && !items.loading && !items.error &&
          <p className="text-sm text-slate-500">{t(visit.status === "Completed" ? "release.requireItems" : "release.requireCompleted")}</p>}
        {[visits, patients].map((reference, index) => reference.error && <PrescriptionFeedback key={index} {...reference} />)}
      </section>
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5">
          <h2 className="font-semibold">{t("details.items")}</h2>
          {canManage("prescriptionItems.create", visit?.doctorId) && <Button size="lg" onClick={() => setPopup({ kind: "addItem" })}><Plus aria-hidden="true" />{t("actions.addItem")}</Button>}
        </div>
        {items.loading || items.error ? <div className="p-5"><PrescriptionFeedback {...items} /></div> :
          <PrescriptionItemsTable items={items.data ?? []} onEdit={canManage("prescriptionItems.update", visit?.doctorId) ? (itemId) => setPopup({ kind: "editItem", itemId }) : undefined} onDelete={canManage("prescriptionItems.delete", visit?.doctorId) ? (itemId) => setPopup({ kind: "deleteItem", itemId }) : undefined} />}
      </section>
      {popup?.kind === "release" && canRelease && <PrescriptionPopup title={t("release.action")} description={t("release.confirm")} onClose={close} onSuccess={resource.refresh} submitLabel={t("release.action")} submit={async () => { await releasePrescription(id); }} />}
      {popup?.kind === "edit" && <EditPrescriptionPopup record={record} onClose={close} onSaved={resource.refresh} />}
      {popup?.kind === "delete" && <DeletePrescriptionPopup id={id} onClose={close} onDeleted={() => navigate("/prescriptions", { replace: true })} />}
      {popup?.kind === "addItem" && <CreatePrescriptionItemPopup id={id} onClose={close} onSaved={refreshItems} />}
      {popup?.kind === "editItem" && <EditPrescriptionItemPopup id={id} itemId={popup.itemId} onClose={close} onSaved={refreshItems} />}
      {popup?.kind === "deleteItem" && <DeletePrescriptionPopup item id={popup.itemId} onClose={close} onDeleted={refreshItems} />}
    </>}
  </>;
}

export default function PrescriptionDetailsPage() {
  const { t } = useTranslation("prescriptions");
  const id = parsePrescriptionId(useParams().id);
  return <div className="space-y-6">
    <Button variant="outline" nativeButton={false} render={<Link to="/prescriptions" />}><ArrowLeft aria-hidden="true" />{t("actions.back")}</Button>
    {id !== null ? <PrescriptionDetails key={id} id={id} /> : <h1 className="text-2xl font-semibold">{t("errors.notFound")}</h1>}
  </div>;
}
