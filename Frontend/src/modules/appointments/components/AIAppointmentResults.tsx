import { CalendarDays, Clock, LoaderCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import type { AIAppointmentCommandResponseDto, AppointmentAvailabilitySlotDto } from "../sdk/aiAppointmentTypes";
import type { AppointmentSlotPrefill } from "../types";

interface Props {
  result: AIAppointmentCommandResponseDto;
  confirming: boolean;
  onConfirm: () => void;
  onCancelPreview: () => void;
  onSelectSlot: (slot: AppointmentSlotPrefill) => void;
  onOpenManual: () => void;
}

export default function AIAppointmentResults({ result, confirming, onConfirm, onCancelPreview, onSelectSlot, onOpenManual }: Props) {
  const { t, i18n } = useTranslation("appointments");
  const dates = new Intl.DateTimeFormat(i18n.resolvedLanguage, { dateStyle: "medium", timeZone: "UTC" });
  const times = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "UTC",
  });
  const timesWithSeconds = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23", timeZone: "UTC",
  });
  const dateLabel = (date: string) => dates.format(new Date(`${date}T00:00:00Z`));
  // Format the wall-clock part of the server timestamp independently of the browser zone.
  const timeLabel = (value: string) => (value.slice(17, 19) === "00" ? times : timesWithSeconds)
    .format(new Date(`${value.slice(0, 19)}Z`));
  const { doctor, status, fromDate, toDate, durationMinutes, bookingPreview } = result;

  if (status === "BookingPreview") {
    if (!bookingPreview || !doctor) return <p role="alert" className="text-sm text-destructive">{t("assistant.errors.request")}</p>;
    const { patient, date, startTime, endTime, durationMinutes } = bookingPreview;
    const details = [
      [t("fields.patient"), patient.fullName],
      ...(patient.dateOfBirth ? [[t("assistant.birthDate"), dateLabel(patient.dateOfBirth)]] : []),
      [t("fields.doctor"), doctor.fullName],
      [t("fields.date"), dateLabel(date)],
      [t("fields.startTime"), timeLabel(startTime)],
      [t("fields.endTime"), timeLabel(endTime)],
      [t("assistant.duration"), t("assistant.minutes", { count: durationMinutes })],
    ];
    return <section className="space-y-4 rounded-xl border border-teal-200 bg-teal-50/50 p-4">
      <div>
        <h3 className="font-semibold text-slate-900">{t("assistant.previewTitle")}</h3>
        <p className="mt-1 text-sm text-slate-600">{t("assistant.previewHint")}</p>
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        {details.map(([label, value]) => <div key={label} className="min-w-0">
          <dt className="text-slate-600">{label}</dt>
          <dd className="break-words font-medium text-slate-900">{value}</dd>
        </div>)}
      </dl>
      <div className="flex flex-wrap justify-end gap-2 border-t border-teal-100 pt-3">
        <Button type="button" variant="outline" disabled={confirming} onClick={onCancelPreview}>{t("actions.cancel")}</Button>
        <Button type="button" disabled={confirming} onClick={onConfirm}>
          {confirming && <LoaderCircle aria-hidden="true" className="animate-spin" />}
          {t(confirming ? "assistant.confirming" : "assistant.confirm")}
        </Button>
      </div>
    </section>;
  }

  if (status === "Availability" || status === "SlotUnavailable") {
    const slots = result.slots ?? [];
    const byDate = new Map<string, AppointmentAvailabilitySlotDto[]>();
    for (const slot of slots) {
      const date = slot.startTime.slice(0, 10);
      const day = byDate.get(date) ?? [];
      day.push(slot);
      byDate.set(date, day);
    }
    const unavailable = status === "SlotUnavailable";
    return <section className="space-y-3 rounded-xl border border-slate-200 p-4">
      <div className="flex items-center gap-2">
        <CalendarDays aria-hidden="true" className="size-4 text-teal-700" />
        <h3 className="font-semibold text-slate-900">{t(unavailable ? "assistant.alternatives" : "assistant.availability")}</h3>
      </div>
      {unavailable && <p className="text-sm text-amber-900">{t("assistant.status.SlotUnavailable")}</p>}
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-slate-600">
        {doctor && <span className="font-medium text-slate-900">{doctor.fullName}</span>}
        {fromDate && <span>{toDate && fromDate !== toDate
          ? t("assistant.dateRange", { from: dateLabel(fromDate), to: dateLabel(toDate) })
          : dateLabel(fromDate)}</span>}
        {durationMinutes != null && <span>{t("assistant.minutes", { count: durationMinutes })}</span>}
      </div>
      {!slots.length ? <p className="text-sm text-slate-600">{t(unavailable ? "assistant.noAlternatives" : "assistant.noSlots")}</p>
        : doctor ? <>
          <p className="text-sm text-slate-600">{t("assistant.slotHint")}</p>
          <div className="space-y-3">
            {[...byDate].map(([date, day]) => <div key={date} className="space-y-2">
              {(byDate.size > 1 || date !== fromDate || fromDate !== toDate) &&
                <h4 className="text-sm font-medium text-slate-800">{dateLabel(date)}</h4>}
              <div className="flex flex-wrap gap-2">
                {day.map((slot) => {
                  const time = t("assistant.timeRange", { from: timeLabel(slot.startTime), to: timeLabel(slot.endTime) });
                  return <Button key={slot.startTime} type="button" size="sm" variant="outline"
                    aria-label={t("assistant.chooseSlot", { date: dateLabel(date), time })}
                    onClick={() => onSelectSlot({ ...slot, doctorId: doctor.id })}>
                    <Clock aria-hidden="true" />{time}
                  </Button>;
                })}
              </div>
            </div>)}
          </div>
        </> : <p role="alert" className="text-sm text-destructive">{t("assistant.errors.request")}</p>}
    </section>;
  }

  const ambiguous = status === "MultipleDoctors" || status === "MultiplePatients";
  return <section className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
    <p>{t(`assistant.status.${status}`, { defaultValue: t("assistant.errors.request") })}</p>
    {status === "MultipleDoctors" && !!result.doctorCandidates?.length && <ul className="space-y-1">
      {result.doctorCandidates.map((candidate) => <li key={candidate.id} className="break-words font-medium">{candidate.fullName}</li>)}
    </ul>}
    {status === "MultiplePatients" && !!result.patientCandidates?.length && <ul className="space-y-2">
      {result.patientCandidates.map((candidate) => <li key={candidate.patientId} className="space-y-0.5">
        <p className="break-words font-medium">{candidate.fullName}</p>
        <p className="text-xs">{t("assistant.patientId", { id: candidate.patientId })}
          {candidate.dateOfBirth && <> · {t("assistant.birthDate")}: {dateLabel(candidate.dateOfBirth)}</>}</p>
      </li>)}
    </ul>}
    {ambiguous && <Button type="button" size="sm" variant="outline" onClick={onOpenManual}>{t("assistant.openForm")}</Button>}
  </section>;
}
