import { LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import MedicalAnalysisResult from "../components/MedicalAnalysisResult";
import { analysisErrorKey, analyzeDocument } from "../sdk/documentsApi";
import type { DocumentMetadata, MedicalDocumentAnalysis } from "../sdk/documentsTypes";
import DocumentPopup from "./DocumentPopup";

type AnalysisState =
  | { status: "loading" }
  | { status: "success"; result: MedicalDocumentAnalysis }
  | { status: "error"; message: string };

export default function DocumentAnalysisPopup({ record, onClose }: { record: DocumentMetadata; onClose: () => void }) {
  const { t } = useTranslation("documents");
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<AnalysisState>({ status: "loading" });
  const documentId = record.documentId;

  useEffect(() => {
    let open = true;
    void analyzeDocument(documentId).then((result) => {
      if (open) setState({ status: "success", result });
    }, (error: unknown) => {
      if (open) setState({ status: "error", message: analysisErrorKey(error) });
    });
    return () => { open = false; };
  }, [documentId, attempt]);

  function retry() {
    setState({ status: "loading" });
    setAttempt((previous) => previous + 1);
  }

  return <DocumentPopup title={t("analysis.title")} description={record.fileName?.trim() || t("unnamedFile")} onClose={onClose} wide>
    {state.status === "loading" && <div role="status" className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
      <LoaderCircle className="size-5 shrink-0 text-teal-700 motion-safe:animate-spin" aria-hidden="true" />
      {t("analysis.loading")}
    </div>}
    {state.status === "error" && <div className="space-y-3">
      <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
        {t(state.message)}
      </p>
      <Button type="button" variant="outline" onClick={retry}>{t("actions.retry")}</Button>
    </div>}
    {state.status === "success" && <MedicalAnalysisResult result={state.result} />}
  </DocumentPopup>;
}
