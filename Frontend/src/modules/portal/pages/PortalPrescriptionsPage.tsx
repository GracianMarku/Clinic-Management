import { useTranslation } from "react-i18next";
import PortalRecords from "../components/PortalRecords";
import { getPortalPrescriptions } from "../sdk/portalApi";

export default function PortalPrescriptionsPage() {
  const { t } = useTranslation("layout");
  return <PortalRecords section="prescriptions" load={getPortalPrescriptions} recordKey={(prescription) => prescription.prescriptionId}
    render={(prescription, date, detail) => <>
      <h2 className="font-semibold">{date(prescription.date)}</h2>
      <p className="text-sm text-slate-600">{t("portal.released", { date: date(prescription.releasedAt) })}</p>
      {prescription.items.length === 0 ? <p className="text-sm text-slate-600">{t("portal.noItems")}</p> : (
        <ul className="space-y-3 text-sm">
          {prescription.items.map((item) => (
            <li key={item.prescriptionItemId}>
              <h3 className="font-medium">{item.medicationName}</h3>
              {detail && <dl className="mt-1 grid gap-2 text-slate-700 sm:grid-cols-3">
                {(["dose", "frequency", "duration", "instructions"] as const).map((field) => item[field] && (
                  <div key={field} className={field === "instructions" ? "sm:col-span-3" : undefined}>
                    <dt className="text-xs text-slate-500">{t(`portal.${field}`)}</dt>
                    <dd className="whitespace-pre-wrap wrap-anywhere">{item[field]}</dd>
                  </div>
                ))}
              </dl>}
            </li>
          ))}
        </ul>
      )}
    </>} />;
}
