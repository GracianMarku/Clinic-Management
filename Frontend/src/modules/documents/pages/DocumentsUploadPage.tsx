import { useState } from "react";
import { Upload } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { usePermissions } from "@/modules/auth/hooks/usePermissions";
import { formatVisitDate } from "../../visits/visitUtils";
import DocumentForm from "../components/DocumentForm";
import type { DocumentUploadReceipt } from "../sdk/documentsTypes";

export default function DocumentsUploadPage() {
  const { t, i18n } = useTranslation("documents");
  const can = usePermissions();
  const [open, setOpen] = useState(false);
  const [receipt, setReceipt] = useState<DocumentUploadReceipt>();

  return <section className="space-y-5">
    <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
      <h1 className="text-2xl font-semibold">{t("actions.upload")}</h1>
      <p className="mt-2 text-sm text-slate-600">{t(can("visits.read") ? "form.uploadDescription" : "uploadOnly.description")}</p>
      <Button size="lg" className="mt-4" onClick={() => { setReceipt(undefined); setOpen(true); }}><Upload aria-hidden="true" />{t("actions.upload")}</Button>
    </div>
    {receipt && <p role="status" className="rounded-lg bg-teal-50 p-3 text-sm text-teal-800">
      {t("uploadOnly.receipt", { id: receipt.documentId, date: formatVisitDate(receipt.uploadedAt, i18n.language, t("unavailable")) })}
    </p>}
    {open && <DocumentForm onClose={() => setOpen(false)} onUploaded={setReceipt} />}
  </section>;
}
