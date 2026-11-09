import { Info } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function DemoNotice() {
  const { t } = useTranslation("patients");
  return (
    <div className="flex items-start gap-2 rounded-lg border border-teal-100 bg-teal-50/60 px-4 py-3 text-xs leading-5 text-teal-800">
      <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <p>{t("demoNotice")}</p>
    </div>
  );
}
