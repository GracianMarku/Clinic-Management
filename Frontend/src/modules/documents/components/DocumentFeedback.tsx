import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { documentErrorKey } from "../sdk/documentsApi";

export default function DocumentFeedback({ query, loadingKey = "loading", errorKey }: {
  query: { isPending: boolean; isFetching: boolean; error: Error | null; refetch: () => unknown };
  loadingKey?: string;
  errorKey?: string;
}) {
  const { t } = useTranslation("documents");
  if (query.isPending) return <p role="status" className="text-sm text-slate-500">{t(loadingKey)}</p>;
  return query.error ? <div role="alert" className="space-y-2 text-sm text-destructive">
    {errorKey && <p>{t(errorKey)}</p>}
    <p>{t(documentErrorKey(query.error))}</p>
    <Button type="button" variant="outline" disabled={query.isFetching} onClick={() => void query.refetch()}>{t("actions.retry")}</Button>
  </div> : null;
}
