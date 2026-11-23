import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useDocuments } from "../hooks/useDocuments";
import { documentTypes, type DocumentMetadata } from "../sdk/documentsTypes";
import { isDocumentType } from "../documentUtils";
import DocumentFeedback from "./DocumentFeedback";

const control = "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/40";

export default function DocumentForm({ record }: { record: DocumentMetadata }) {
  const { t } = useTranslation("documents");
  const { visits, patients } = useDocuments();
  const [visitId, setVisitId] = useState(record.visitId);
  return <>
    <DocumentFeedback {...visits} />
    <label className="block text-sm font-medium">{t("fields.visit")}
      <select name="visitId" className={control} value={visitId} onChange={(event) => setVisitId(Number(event.target.value))} required>
        {!visits.data?.has(record.visitId) && <option value={record.visitId}>{t("visitId", { id: record.visitId })}</option>}
        {[...(visits.data?.values() ?? [])].map((visit) => <option key={visit.visitId} value={visit.visitId}>
          {t("visitId", { id: visit.visitId })} · {patients.data?.get(visit.patientId) ?? t("patientId", { id: visit.patientId })}
        </option>)}
      </select>
    </label>
    <label className="block text-sm font-medium">{t("fields.type")}
      <select name="type" className={control} defaultValue={isDocumentType(record.type) ? record.type : ""} required>
        <option value="" disabled>{t("form.selectType")}</option>
        {documentTypes.map((type) => <option key={type} value={type}>{t("types." + type)}</option>)}
      </select>
    </label>
    <label className="block text-sm font-medium">{t("fields.description")}
      <textarea name="description" className={control} rows={4} defaultValue={record.description ?? ""} />
    </label>
  </>;
}
