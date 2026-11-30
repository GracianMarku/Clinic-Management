import { useTranslation } from "react-i18next";
import { allergySeverity } from "../patientAllergyUtils";

const severityStyles = {
  Mild: "border-teal-100 bg-teal-50 text-teal-800",
  Moderate: "border-amber-200 bg-amber-50 text-amber-900",
  Severe: "border-red-200 bg-red-50 text-red-800",
};

export default function PatientAllergySeverity({ value }: { value: string | null }) {
  const { t } = useTranslation("patients");
  if (!value?.trim()) return <span className="text-slate-600">{t("notProvided")}</span>;

  const severity = allergySeverity(value);
  return (
    <span className={`inline-block rounded-full border px-2.5 py-1 text-xs font-medium wrap-anywhere ${severity ? severityStyles[severity] : "border-slate-200 bg-slate-50 text-slate-700"}`}>
      {severity ? t(`allergies.severity.${severity}`) : value}
    </span>
  );
}
