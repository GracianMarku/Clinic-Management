import axios from "axios";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

export default function PortalRecords<Record>({ section, load, recordKey, render }: {
  section: "visits" | "prescriptions";
  load: (signal: AbortSignal, id?: number) => Promise<Record[]>;
  recordKey: (record: Record) => number;
  render: (record: Record, date: (value: string) => string, detail: boolean) => ReactNode;
}) {
  const { t, i18n } = useTranslation("layout");
  const { id: raw } = useParams();
  const id = raw === undefined ? undefined : Number(raw);
  const valid = id === undefined || (/^[1-9]\d*$/.test(raw ?? "") && id <= 2147483647);
  const query = useQuery({ queryKey: ["portal", section, id], queryFn: ({ signal }) => load(signal, id), enabled: valid, retry: false });
  const status = axios.isAxiosError(query.error) ? query.error.response?.status : undefined;
  const format = new Intl.DateTimeFormat(i18n.resolvedLanguage, { dateStyle: "long", timeZone: "UTC" });

  return <section className="space-y-4">
    {raw !== undefined && <Link to={`/portal/${section}`} className="text-sm font-medium text-teal-800 hover:underline">{t("portal.back")}</Link>}
    <h1 className="text-2xl font-semibold">{t(`portal.${section}`)}</h1>
    {!valid || status === 404 ? <p role="status">{t("portal.notFound")}</p>
      : query.isPending ? <p role="status">{t("portal.loading")}</p>
      : query.isError ? <div role="alert" className="space-y-3">
        <p>{t(status === 403 ? "portal.forbidden" : "portal.error")}</p>
        {status !== 403 && <Button variant="outline" onClick={() => void query.refetch()}>{t("portal.retry")}</Button>}
      </div>
      : query.data.length === 0 ? <p role="status">{t(`portal.empty.${section}`)}</p>
      : query.data.map((record) => (
        <article key={recordKey(record)} className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
          {render(record, (value) => {
            const parsed = new Date(value.slice(0, 10) + "T00:00:00Z");
            return Number.isFinite(parsed.getTime()) ? format.format(parsed) : t("portal.unavailable");
          }, id !== undefined)}
          {id === undefined && <Link to={`${recordKey(record)}`} className="block text-sm font-medium text-teal-800 hover:underline">{t("portal.details")}</Link>}
        </article>
      ))}
  </section>;
}
