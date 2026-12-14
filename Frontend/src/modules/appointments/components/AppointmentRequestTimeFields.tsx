import { useId } from "react";
import { useTranslation } from "react-i18next";
import { clinicDateLimits, clinicRequestTimes } from "../appointmentRequestSchedule";

export const requestFieldClass = "mt-2 min-h-10 w-full min-w-0 rounded-lg border border-input bg-white px-3 py-2 text-sm outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 aria-invalid:border-destructive";

export default function AppointmentRequestTimeFields({ date, time, onChange, dateLabel, timeLabel }: {
  date: string; time: string; onChange: (date: string, time: string) => void;
  dateLabel?: string; timeLabel?: string;
}) {
  const { t } = useTranslation("appointments");
  const id = useId();
  const limits = clinicDateLimits();
  const times = clinicRequestTimes(date);
  return <div className="space-y-2">
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="min-w-0 text-sm font-medium text-slate-700">
        {dateLabel ?? t("requests.date")}
        <input type="date" required value={date} {...limits} className={requestFieldClass}
          aria-describedby={id} onChange={(event) => onChange(event.target.value, "")} />
      </label>
      <label className="min-w-0 text-sm font-medium text-slate-700">
        {timeLabel ?? t("requests.time")}
        <select required value={times.includes(time) ? time : ""} disabled={!times.length}
          className={requestFieldClass} onChange={(event) => onChange(date, event.target.value)}>
          <option value="">{t("requests.selectTime")}</option>
          {times.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
        </select>
      </label>
    </div>
    <p id={id} className="text-xs text-slate-500">{t(date && !times.length ? "requests.invalidDay" : "requests.clinicTime")}</p>
  </div>;
}
