import { useId, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { clinicRequestTimes } from "@/modules/appointments/appointmentRequestSchedule";
import AppointmentRequestTimeFields, { requestFieldClass } from "@/modules/appointments/components/AppointmentRequestTimeFields";
import AppointmentPopupFrame from "@/modules/appointments/popups/AppointmentPopupFrame";
import { appointmentRequestErrorKey, submitAppointmentRequest } from "@/modules/appointments/sdk/appointmentRequestsApi";

const fields = ["firstName", "lastName", "phoneNumber"] as const;
const phonePattern = /^\+?(?:[0-9]|\([0-9]+\))(?:[ .-]?(?:[0-9]|\([0-9]+\)))*$/;

export default function AppointmentRequestPopup({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation(["publicSite", "appointments"]);
  const id = useId();
  const [values, setValues] = useState({ firstName: "", lastName: "", phoneNumber: "" });
  const [slot, setSlot] = useState({ date: "", time: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const submitting = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const firstName = values.firstName.trim();
    const lastName = values.lastName.trim();
    const phoneNumber = values.phoneNumber.trim();
    const digits = phoneNumber.replace(/\D/g, "").length;
    if (!firstName || !lastName) { setError(t("booking.form.required")); return; }
    if (!phonePattern.test(phoneNumber) || digits < 7 || digits > 15) { setError(t("booking.form.invalidPhone")); return; }
    if (!clinicRequestTimes(slot.date).includes(slot.time)) { setError(t("booking.form.invalidTime")); return; }

    submitting.current = true;
    setSaving(true);
    setError("");
    try {
      await submitAppointmentRequest({ firstName, lastName, phoneNumber, requestedDateTime: `${slot.date}T${slot.time}:00` });
      setSubmitted(true);
    } catch (failure) {
      setError(t(`appointments:requests.errors.${appointmentRequestErrorKey(failure)}`));
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  return <AppointmentPopupFrame open busy={saving} onClose={onClose} title={t("booking.form.title")} description={t("booking.confirmationNote")}>
    {submitted ? <>
      <p role="status" className="rounded-lg bg-teal-50 p-4 text-sm text-teal-900">{t("booking.form.success")}</p>
      <div className="mt-5 flex justify-end"><Button onClick={onClose}>{t("appointments:actions.close")}</Button></div>
    </> : <form onSubmit={submit} noValidate aria-busy={saving} className="space-y-4">
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-destructive">{error}</p>}
      <fieldset disabled={saving} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((field) => <div key={field} className={field === "phoneNumber" ? "sm:col-span-2" : ""}>
            <label htmlFor={`${id}-${field}`} className="text-sm font-medium text-slate-700">{t(`booking.form.${field}`)}</label>
            <input id={`${id}-${field}`} type={field === "phoneNumber" ? "tel" : "text"}
              autoComplete={field === "phoneNumber" ? "tel" : field === "firstName" ? "given-name" : "family-name"}
              className={requestFieldClass} maxLength={field === "phoneNumber" ? 32 : 100} required
              value={values[field]} onChange={(event) => setValues({ ...values, [field]: event.target.value })} />
          </div>)}
        </div>
        <AppointmentRequestTimeFields {...slot} onChange={(date, time) => setSlot({ date, time })}
          dateLabel={t("booking.form.date")} timeLabel={t("booking.form.time")} />
        <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
          <Button type="button" variant="outline" onClick={onClose}>{t("appointments:actions.cancel")}</Button>
          <Button type="submit">{t(saving ? "booking.form.sending" : "booking.form.submit")}</Button>
        </div>
      </fieldset>
    </form>}
  </AppointmentPopupFrame>;
}
