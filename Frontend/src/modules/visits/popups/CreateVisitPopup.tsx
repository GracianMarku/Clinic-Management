import { useTranslation } from "react-i18next";
import VisitForm from "../components/VisitForm";
import { useVisits } from "../hooks/useVisits";

export default function CreateVisitPopup({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation("visits");
  const { createVisit } = useVisits();
  return <VisitForm title={t("actions.add")} onClose={onClose} onSave={createVisit} />;
}
