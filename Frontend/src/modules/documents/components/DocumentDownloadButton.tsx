import { useMutation } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { documentErrorKey, downloadDocument } from "../sdk/documentsApi";
import type { DocumentMetadata } from "../sdk/documentsTypes";

export default function DocumentDownloadButton({ record }: { record: DocumentMetadata }) {
  const { t } = useTranslation("documents");
  const download = useMutation({
    mutationFn: async () => {
      const blob = await downloadDocument(record.documentId);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      try {
        link.href = url;
        link.download = record.fileName || t("unnamedFile");
        document.body.append(link);
        link.click();
      } finally {
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    },
  });
  return <div>
    <Button type="button" variant="outline" disabled={download.isPending} onClick={() => download.mutate()}>
      <Download aria-hidden="true" />{t(download.isPending ? "actions.downloading" : "actions.download")}
    </Button>
    {download.isError && <p role="alert" className="mt-2 text-xs text-destructive">
      {t("download.error")} {t(documentErrorKey(download.error))}
    </p>}
  </div>;
}
