import { ClipboardCheck, FileText, Tags } from "lucide-react";
import { useTranslation } from "react-i18next";
import { documentTypeName } from "../documentUtils";
import type { DocumentMetadata } from "../sdk/documentsTypes";

export default function DocumentsOverview({ records }: { records: DocumentMetadata[] }) {
  const { t, i18n } = useTranslation("documents");
  const cards = [
    { label: "total", count: records.length, Icon: FileText },
    { label: "visits", count: new Set(records.map((record) => record.visitId).filter((id) => id !== null)).size, Icon: ClipboardCheck },
    { label: "types", count: new Set(records.map((record) => documentTypeName(record.type)).filter(Boolean)).size, Icon: Tags },
  ];
  const formatter = new Intl.NumberFormat(i18n.language);
  return <section aria-label={t("overview.label")} className="grid gap-4 sm:grid-cols-3">
    {cards.map(({ label, count, Icon }) => <div key={label} className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5">
      <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-teal-50 text-teal-700"><Icon className="size-5" aria-hidden="true" /></span>
      <div><p className="text-sm font-medium text-slate-600">{t("overview." + label)}</p><p className="text-2xl font-semibold tracking-tight">{formatter.format(count)}</p></div>
    </div>)}
  </section>;
}
