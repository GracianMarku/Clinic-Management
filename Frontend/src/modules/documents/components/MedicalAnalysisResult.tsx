import { useTranslation } from "react-i18next";
import type { MedicalDocumentAnalysis, MedicalFindingStatus } from "../sdk/documentsTypes";

const columns = ["testName", "value", "unit", "referenceRange", "reportedFlag", "status", "explanation", "sourcePage"] as const;
const statusStyles: Record<MedicalFindingStatus, string> = {
  High: "border-red-200 bg-red-50 text-red-800",
  Low: "border-amber-200 bg-amber-50 text-amber-900",
  WithinRange: "border-teal-200 bg-teal-50 text-teal-800",
  Unknown: "border-slate-200 bg-slate-100 text-slate-700",
};
const headingClass = "text-sm font-semibold text-slate-900";
const detailClass = "text-sm leading-relaxed wrap-anywhere whitespace-pre-line text-slate-700";

export default function MedicalAnalysisResult({ result }: { result: MedicalDocumentAnalysis }) {
  const { t, i18n } = useTranslation("documents");
  const { analysis, totalPageCount, processingWarnings } = result;
  const number = new Intl.NumberFormat(i18n.resolvedLanguage);
  const missing = t("notProvided");

  return <div className="space-y-6">
    <p className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed font-medium text-amber-950">
      {t("analysis.notice")}
    </p>
    <section className="space-y-3">
      <h3 className={headingClass}>{t("analysis.documentInformation")}</h3>
      <dl className="grid gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
        <div className="min-w-0">
          <dt className="text-xs text-slate-600">{t("analysis.documentType")}</dt>
          <dd className="mt-1 text-sm font-medium wrap-anywhere">{analysis.documentType}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-600">{t("analysis.totalPages")}</dt>
          <dd className="mt-1 text-sm font-medium tabular-nums">{number.format(totalPageCount)}</dd>
        </div>
      </dl>
      {processingWarnings.length > 0 && <div className="space-y-2 rounded-lg border border-amber-200 p-4">
        <h4 className={headingClass}>{t("analysis.processingWarnings")}</h4>
        <ul className={`list-disc space-y-1 pl-5 ${detailClass}`}>
          {processingWarnings.map(({ pageNumber, message }, index) => <li key={index}>
            <span className="font-medium">{t("analysis.page", { page: number.format(pageNumber) })}</span>{" · "}{message}
          </li>)}
        </ul>
      </div>}
    </section>
    <section className="space-y-2">
      <h3 className={headingClass}>{t("analysis.summary")}</h3>
      <p className={detailClass}>{analysis.summary}</p>
    </section>
    <section className="space-y-2">
      <h3 className={headingClass}>{t("analysis.findings")}</h3>
      {analysis.findings.length === 0 ? <p className={detailClass}>{t("analysis.noFindings")}</p> : <>
        <p className="text-xs text-slate-600 lg:hidden">{t("analysis.scrollTable")}</p>
        <div role="region" aria-label={t("analysis.findings")} tabIndex={0}
          className="overflow-x-auto rounded-lg border border-slate-200 focus-visible:ring-2 focus-visible:ring-primary/40">
          <table className="w-full min-w-[54rem] border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-700">
              <tr>{columns.map((column) => <th key={column} scope="col" className="px-3 py-3 font-semibold">{t(`analysis.columns.${column}`)}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-200 border-t border-slate-200 align-top text-slate-700">
              {analysis.findings.map((finding, index) => <tr key={index}>
                <th scope="row" className="max-w-44 px-3 py-3 font-medium wrap-anywhere text-slate-900">{finding.testName}</th>
                <td className="max-w-28 px-3 py-3 wrap-anywhere tabular-nums">{finding.value}</td>
                <td className="max-w-28 px-3 py-3 wrap-anywhere">{finding.unit ?? missing}</td>
                <td className="max-w-36 px-3 py-3 wrap-anywhere tabular-nums">{finding.referenceRange ?? missing}</td>
                <td className="max-w-28 px-3 py-3 wrap-anywhere">{finding.reportedFlag ?? missing}</td>
                <td className="px-3 py-3">
                  <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${statusStyles[finding.status]}`}>
                    {t(`analysis.status.${finding.status}`)}
                  </span>
                </td>
                <td className="max-w-80 min-w-40 px-3 py-3 wrap-anywhere whitespace-pre-line">{finding.explanation}</td>
                <td className="px-3 py-3 tabular-nums">{number.format(finding.sourcePage)}</td>
              </tr>)}
            </tbody>
          </table>
        </div>
      </>}
    </section>
    {(["observations", "suggestionsForDoctor", "limitations"] as const).map((section) => <section key={section} className="space-y-2">
      <h3 className={headingClass}>{t(`analysis.${section}`)}</h3>
      {analysis[section].length > 0
        ? <ul className={`list-disc space-y-1 pl-5 ${detailClass}`}>{analysis[section].map((item, index) => <li key={index}>{item}</li>)}</ul>
        : <p className={detailClass}>{t("analysis.noneReported")}</p>}
    </section>)}
  </div>;
}
