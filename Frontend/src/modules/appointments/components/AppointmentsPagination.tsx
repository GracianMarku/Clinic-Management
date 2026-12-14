import { ArrowLeft, ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

export default function AppointmentsPagination({ page, pageSize, total, onPage }: {
  page: number; pageSize: number; total: number; onPage: (page: number) => void;
}) {
  const { t } = useTranslation("appointments");
  return <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4">
    <p role="status" className="text-xs text-slate-500">{t("pagination.summary", { start: (page - 1) * pageSize + 1, end: Math.min(page * pageSize, total), total })}</p>
    <nav aria-label={t("pagination.label")} className="flex items-center gap-3">
      <Button variant="outline" size="icon-lg" disabled={page === 1} onClick={() => onPage(page - 1)} aria-label={t("pagination.previous")}><ArrowLeft aria-hidden="true" /></Button>
      <span className="text-xs text-slate-600">{t("pagination.page", { page, total: Math.ceil(total / pageSize) })}</span>
      <Button variant="outline" size="icon-lg" disabled={page * pageSize >= total} onClick={() => onPage(page + 1)} aria-label={t("pagination.next")}><ArrowRight aria-hidden="true" /></Button>
    </nav>
  </div>;
}
