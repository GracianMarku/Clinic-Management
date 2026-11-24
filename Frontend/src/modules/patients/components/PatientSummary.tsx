import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LoaderCircle, Sparkles } from "lucide-react";
import { Fragment, useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { apiSessionExpiry } from "@/lib/apiClient";
import { usePatientSummary } from "../hooks/usePatientSummary";
import { summaryDates, summaryPeriods, type SummaryPeriod } from "../patientSummaryUtils";
import { patientErrorKey } from "../sdk/patientsApi";

const categories = [
  { field: "includeVisits", label: "history.visits" },
  { field: "includePrescriptions", label: "history.prescriptions" },
  { field: "includeAllergies", label: "details.allergies" },
  { field: "includeAppointments", label: "history.appointments" },
] as const;
const defaultCategories = { includeVisits: true, includePrescriptions: true, includeAllergies: true, includeAppointments: true };
const control = "mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-primary/40";

const allowLocalSummary = import.meta.env.DEV
  && ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);

export default function PatientSummary({ patientId }: { patientId: number }) {
  const { t } = useTranslation("patients");
  const [client] = useState(() => new QueryClient());
  const expiry = allowLocalSummary ? 0 : apiSessionExpiry();
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    if (!expiry) return;
    const timer = window.setTimeout(() => setExpired(true), Math.max(0, expiry - Date.now()));
    return () => window.clearTimeout(timer);
  }, [expiry]);

  if (!allowLocalSummary && (!expiry || expired)) return <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
    <p role="status" className="text-sm text-slate-600">{t("errors.unauthorized")}</p>
    <Button variant="outline" nativeButton={false} render={<Link to="/login" />}>{t("aiSummary.signIn")}</Button>
  </div>;

  return <QueryClientProvider client={client}><SummaryForm patientId={patientId} /></QueryClientProvider>;
}

function SummaryForm({ patientId }: { patientId: number }) {
  const { t, i18n } = useTranslation("patients");
  const { generate, summary, error, isPending } = usePatientSummary(patientId);
  const [period, setPeriod] = useState<SummaryPeriod>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [included, setIncluded] = useState(defaultCategories);
  const [instructions, setInstructions] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const invalidDates = submitted && summaryDates(period, from, to) === null;
  const missingCategories = submitted && !Object.values(included).some(Boolean);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending || (!allowLocalSummary && !apiSessionExpiry())) return;
    setSubmitted(true);
    const dates = summaryDates(period, from, to);
    if (!dates || !Object.values(included).some(Boolean)) return;
    setSubmitted(false);
    void generate({ ...dates, ...included, additionalInstructions: instructions.trim() || null });
  }

  return <div className="space-y-6">
    <section aria-labelledby="ai-summary-heading" className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
      <h2 id="ai-summary-heading" className="text-base font-semibold">{t("aiSummary.title")}</h2>
      <p className="mt-1 text-sm text-slate-500">{t("aiSummary.description")}</p>
      <form noValidate className="mt-5 space-y-4" aria-busy={isPending} onSubmit={submit}>
        <fieldset disabled={isPending} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="text-sm font-medium">{t("aiSummary.period")}
              <select className={control} value={period} onChange={(event) => setPeriod(event.target.value as SummaryPeriod)}>
                {summaryPeriods.map((option) => <option key={option} value={option}>{t("aiSummary.periods." + option)}</option>)}
              </select>
            </label>
            {period === "custom" && <>
              <label className="text-sm font-medium">{t("aiSummary.from")}
                <input required aria-invalid={invalidDates} aria-describedby={invalidDates ? "ai-summary-dates-error" : undefined} className={control} type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
              </label>
              <label className="text-sm font-medium">{t("aiSummary.to")}
                <input required aria-invalid={invalidDates} aria-describedby={invalidDates ? "ai-summary-dates-error" : undefined} className={control} type="date" value={to} onChange={(event) => setTo(event.target.value)} />
              </label>
              {invalidDates && <p id="ai-summary-dates-error" role="alert" className="text-sm text-destructive sm:col-span-3">{t("aiSummary.invalidDates")}</p>}
            </>}
          </div>
          <fieldset className="space-y-2" aria-describedby={missingCategories ? "ai-summary-categories-error" : undefined}>
            <legend className="mb-2 text-sm font-medium">{t("aiSummary.categories")}</legend>
            <div className="flex flex-wrap gap-x-5 gap-y-3">
              {categories.map(({ field, label }) => <label key={field} className="inline-flex items-center gap-2 text-sm">
                <input type="checkbox" className="size-4 accent-teal-700" checked={included[field]} onChange={(event) => {
                  const checked = event.target.checked;
                  setIncluded((previous) => ({ ...previous, [field]: checked }));
                }} />{t(label)}
              </label>)}
            </div>
            <p className="text-xs text-slate-500">{t("aiSummary.allergyHint")}</p>
            {missingCategories && <p id="ai-summary-categories-error" role="alert" className="text-sm text-destructive">{t("aiSummary.missingCategories")}</p>}
          </fieldset>
          <label className="block text-sm font-medium">{t("aiSummary.instructions")}
            <textarea className={control} rows={4} aria-describedby="ai-summary-instructions-hint" placeholder={t("aiSummary.instructionsPlaceholder")} value={instructions} onChange={(event) => setInstructions(event.target.value)} />
            <span id="ai-summary-instructions-hint" className="mt-1.5 block text-xs font-normal text-slate-500">{t("aiSummary.instructionsHint")}</span>
          </label>
        </fieldset>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-destructive">{t(patientErrorKey(error))}</p>}
        <Button type="submit" size="lg" disabled={isPending}>
          {isPending ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <Sparkles aria-hidden="true" />}
          {t(isPending ? "aiSummary.generating" : "aiSummary.generate")}
        </Button>
      </form>
    </section>
    <div aria-live="polite">
      {isPending && <p role="status" className="text-sm text-slate-500">{t("aiSummary.generating")}</p>}
      {summary && <section aria-labelledby="ai-summary-result" className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div>
          <h2 id="ai-summary-result" className="text-base font-semibold">{t("aiSummary.result")}</h2>
          <p className="mt-1 text-xs text-slate-500">{t("aiSummary.generatedAt")} <time dateTime={summary.generatedAt}>
            {new Intl.DateTimeFormat(i18n.resolvedLanguage, { dateStyle: "medium", timeStyle: "short" }).format(new Date(summary.generatedAt))}
          </time></p>
        </div>
        <div className="wrap-anywhere text-sm leading-6 whitespace-pre-wrap text-slate-800">
          {summary.summary.split(/\r?\n/).map((line, index) => {
            const heading = /^#{1,6}\s+(.+)$/.exec(line);
            return heading ? <h3 key={index} className="font-semibold">{heading[1]}</h3> :
              <Fragment key={index}>{line}{"\n"}</Fragment>;
          })}
        </div>
        <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">{t("aiSummary.disclaimer")}</p>
      </section>}
    </div>
  </div>;
}
