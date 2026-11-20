import { useTranslation } from "react-i18next";
import VisitForm from "../components/VisitForm";
import { useVisits } from "../hooks/useVisits";
import type { Visit } from "../sdk/visitsTypes";

export default function EditVisitPopup({ visit, onClose, onSaved }: { visit: Visit; onClose: () => void; onSaved?: (visit: Visit) => void }) {
  const { t } = useTranslation("visits");
  const { updateVisit } = useVisits();
  return <VisitForm title={t("actions.edit")} original={visit} onClose={onClose} onSave={(dto) => updateVisit(visit.visitId, dto)} onSaved={onSaved} />;
}
