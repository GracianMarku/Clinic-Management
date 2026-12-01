import { useTranslation } from "react-i18next";
import PortalRecords from "../components/PortalRecords";
import { getPortalVisits } from "../sdk/portalApi";

export default function PortalVisitsPage() {
  const { t } = useTranslation("layout");
  return <PortalRecords section="visits" load={getPortalVisits} recordKey={(visit) => visit.visitId} render={(visit, date) => <>
    <h2 className="font-semibold">{date(visit.visitDate)}</h2>
    <p className="text-sm text-teal-800">{t("portal.completed")}</p>
  </>} />;
}
