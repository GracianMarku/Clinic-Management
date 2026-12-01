import { usePermissions } from "@/modules/auth/hooks/usePermissions";
import { Upload } from "lucide-react";
import { useId, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { formatVisitDate } from "../../visits/visitUtils";
import { acceptedDocumentFiles, documentTypeName, formatFileSize, validateDocumentFile } from "../documentUtils";
import { useDocumentReferences, useDocuments } from "../hooks/useDocuments";
import DocumentPopup from "../popups/DocumentPopup";
import { documentErrorKey } from "../sdk/documentsApi";
import { documentTypes, documentTypeValues, type DocumentMetadata, type DocumentUploadReceipt, type UpdateDocumentDto } from "../sdk/documentsTypes";
import DocumentFeedback from "./DocumentFeedback";

const control = "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:bg-slate-50 aria-invalid:border-destructive";

export default function DocumentForm({ record, onClose, onUploaded }: { record?: DocumentMetadata; onClose: () => void; onUploaded?: (receipt: DocumentUploadReceipt) => void }) {
  const can = usePermissions();
  const canLinkVisit = can("visits.read");
  const { t, i18n } = useTranslation("documents");
  const { uploadDocument, updateDocument } = useDocuments();
  const { patients, visits } = useDocumentReferences();
  const formId = useId();
  const pending = useRef(false);
  const [patientId, setPatientId] = useState(record?.patientId ?? 0);
  const [visitId, setVisitId] = useState(record?.visitId ?? null);
  const [file, setFile] = useState<File>();
  const [fileError, setFileError] = useState<string>();
  const [errors, setErrors] = useState<Partial<Record<keyof UpdateDocumentDto, string>>>({});
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const patientOptions = patients.data ?? [];
  const selectedPatient = patientOptions.find((patient) => patient.patientId === patientId);
  const patientVisits = visits.data?.filter((visit) => visit.patientId === patientId) ?? [];
  const selectedVisit = patientVisits.find((visit) => visit.visitId === visitId);

  function chooseFile(files: FileList | null) {
    if (!files?.length || pending.current) return;
    const selected = files[0];
    const problem = files.length > 1 ? "validation.oneFile" : validateDocumentFile(selected);
    setFileError(problem);
    setFile(problem ? undefined : selected);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const type = documentTypeName(fields.get("type"));
    const problems: typeof errors = {};
    if (!selectedPatient) problems.patientId = "validation.patient";
    if (visitId !== null && !selectedVisit) problems.visitId = "validation.visit";
    if (!type) problems.type = "validation.type";
    const missingFile = !record && !file;
    if (missingFile) setFileError(fileError ?? "validation.fileRequired");
    setErrors(problems);
    setError(undefined);
    const first = Object.keys(problems)[0] ?? (missingFile ? "file" : undefined);
    if (first) document.getElementById(formId + "-" + first)?.focus();
    if (first || !type) return;

    const dto: UpdateDocumentDto = {
      patientId, visitId: canLinkVisit ? visitId : null, type: documentTypeValues[type],
      description: String(fields.get("description") ?? "").trim() || null,
    };
    pending.current = true;
    setBusy(true);
    try {
      if (record) await updateDocument(record.documentId, dto);
      else if (file) {
        const receipt = await uploadDocument({ ...dto, file });
        if (form.isConnected) onUploaded?.(receipt);
      }
      if (form.isConnected) onClose();
    } catch (failure) {
      if (form.isConnected) setError(documentErrorKey(failure));
    } finally {
      pending.current = false;
      if (form.isConnected) setBusy(false);
    }
  }

  return <DocumentPopup title={t(record ? "actions.edit" : "actions.upload")}
    description={t(record ? "form.editDescription" : canLinkVisit ? "form.uploadDescription" : "uploadOnly.description")} busy={busy} onClose={onClose}>
    <form className="space-y-4" noValidate aria-busy={busy} onSubmit={(event) => void submit(event)}>
      <fieldset disabled={busy} className="space-y-4">
        <DocumentFeedback query={patients} loadingKey="references.loadingPatients" errorKey="references.patients" />
        <div className="space-y-1">
          <label htmlFor={formId + "-patientId"} className="text-sm font-medium">{t("fields.patient")}</label>
          <SearchableSelect
            id={formId + "-patientId"}
            className={control}
            items={patientOptions}
            value={selectedPatient}
            onValueChange={(patient) => {
              const nextId = patient?.patientId ?? 0;
              if (nextId !== patientId) {
                setPatientId(nextId);
                setVisitId(null);
                setErrors((current) => ({ ...current, patientId: undefined, visitId: undefined }));
              }
            }}
            getItemId={(patient) => patient.patientId}
            getItemLabel={(patient) => patient.firstName + " " + patient.lastName}
            placeholder={patientId && !patients.isPending ? record?.patientFullName?.trim() || t("form.patientUnavailable") : t("form.selectPatient")}
            searchLabel={t("form.searchPatient")}
            listLabel={t("fields.patient")}
            emptyMessage={t("form.noMatchingPatients")}
            aria-invalid={!!errors.patientId}
            aria-describedby={errors.patientId ? formId + "-patient-error" : undefined}
            disabled={busy || patients.isPending}
            required
          />
          {errors.patientId && <p id={formId + "-patient-error"} className="text-xs text-destructive">{t(errors.patientId)}</p>}
        </div>
        {canLinkVisit && <div className="space-y-1">
          <DocumentFeedback query={visits} loadingKey="references.loadingVisits" errorKey="references.visits" />
          <label htmlFor={formId + "-visitId"} className="text-sm font-medium">{t("fields.visit")}</label>
          <select id={formId + "-visitId"} className={control} value={visitId ?? ""}
            disabled={!selectedPatient || (visits.isPending && visitId === null)}
            aria-invalid={!!errors.visitId} aria-describedby={errors.visitId ? formId + "-visit-error" : undefined}
            onChange={(event) => {
              setVisitId(Number(event.target.value) || null);
              setErrors((current) => ({ ...current, visitId: undefined }));
            }}>
            <option value="">{t("form.noVisit")}</option>
            {visitId !== null && !selectedVisit && <option value={visitId} disabled>{t("form.visitUnavailable")}</option>}
            {patientVisits.map((visit) => <option key={visit.visitId} value={visit.visitId}>{formatVisitDate(visit.visitDate, i18n.language, t("unavailable"))}</option>)}
          </select>
          {errors.visitId && <p id={formId + "-visit-error"} className="text-xs text-destructive">{t(errors.visitId)}</p>}
        </div>}
        <div className="space-y-1">
          <label htmlFor={formId + "-type"} className="text-sm font-medium">{t("fields.type")}</label>
          <select id={formId + "-type"} name="type" className={control} defaultValue={documentTypeName(record?.type) ?? ""} required
            aria-invalid={!!errors.type} aria-describedby={errors.type ? formId + "-type-error" : undefined}
            onChange={() => setErrors((current) => ({ ...current, type: undefined }))}>
            <option value="" disabled>{t("form.selectType")}</option>
            {documentTypes.map((type) => <option key={type} value={type}>{t("types." + type)}</option>)}
          </select>
          {errors.type && <p id={formId + "-type-error"} className="text-xs text-destructive">{t(errors.type)}</p>}
        </div>
        <label className="block text-sm font-medium">{t("fields.description")}
          <textarea name="description" className={control} rows={3} defaultValue={record?.description ?? ""} />
        </label>
        {!record && <div className="space-y-2">
          <label className="grid cursor-pointer justify-items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-center focus-within:ring-2 focus-within:ring-primary/40"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => { event.preventDefault(); chooseFile(event.dataTransfer.files); }}>
            <Upload className="size-5 text-primary" aria-hidden="true" />
            <span className="text-sm font-medium">{t("form.chooseFile")}</span>
            <span id={formId + "-file-help"} className="text-xs text-slate-500">{t("form.fileHelp")}</span>
            <input id={formId + "-file"} type="file" className="sr-only" accept={acceptedDocumentFiles}
              aria-invalid={!!fileError} aria-describedby={formId + "-file-help" + (fileError ? " " + formId + "-file-error" : "")}
              onChange={(event) => { chooseFile(event.currentTarget.files); event.currentTarget.value = ""; }} />
          </label>
          {file && <p role="status" className="text-sm wrap-anywhere"><span className="font-medium">{file.name}</span>
            <span className="ml-2 text-slate-500">{formatFileSize(file.size, i18n.language, t("unavailable"))}</span>
          </p>}
          {fileError && <p id={formId + "-file-error"} role="alert" className="text-xs text-destructive">{t(fileError)}</p>}
        </div>}
      </fieldset>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-destructive">{t(error)}</p>}
      <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
        <Button type="button" variant="outline" disabled={busy} onClick={onClose}>{t("actions.cancel")}</Button>
        <Button type="submit" disabled={busy || patients.isPending}>{t(busy ? (record ? "actions.saving" : "actions.uploading") : (record ? "actions.save" : "actions.upload"))}</Button>
      </div>
    </form>
  </DocumentPopup>;
}
