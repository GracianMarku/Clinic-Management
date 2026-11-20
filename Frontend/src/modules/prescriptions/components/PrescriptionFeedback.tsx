import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

export default function PrescriptionFeedback({ loading, error, refresh }: { loading: boolean; error?: string; refresh: () => void }) {
  const { t } = useTranslation("prescriptions");
  if (loading) return <p role="status" className="text-sm text-slate-500">{t("loading")}</p>;
  return error ? <div role="alert" className="space-y-2 text-sm text-destructive">
    <p>{t(error)}</p><Button type="button" variant="outline" onClick={refresh}>{t("actions.retry")}</Button>
  </div> : null;
}
