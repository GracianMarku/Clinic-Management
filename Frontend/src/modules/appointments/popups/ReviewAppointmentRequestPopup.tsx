import { useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { SearchableSelect } from "@/components/ui/searchable-select";
import PatientsProvider from "@/modules/patients/components/PatientsProvider";
import CreatePatientPopup from "@/modules/patients/popups/CreatePatientPopup";
import type { Patient } from "@/modules/patients/sdk/patientsTypes";
import { clinicInputTime, clinicRequestTimes, formatClinicTime } from "../appointmentRequestSchedule";
import { appointmentDate } from "../appointmentUtils";
import AppointmentRequestTimeFields, { requestFieldClass } from "../components/AppointmentRequestTimeFields";
import { useAppointmentRequest, useRequestAvailability } from "../hooks/useAppointmentRequests";
import { useAppointments } from "../hooks/useAppointments";
import { appointmentRequestErrorKey, confirmAppointmentRequest, rejectAppointmentRequest, requestHttpStatus, type AppointmentRequest } from "../sdk/appointmentRequestsApi";
import AppointmentConfirmationDialog from "./AppointmentConfirmationDialog";
import AppointmentPopupFrame from "./AppointmentPopupFrame";

interface ReviewProps {
  id: number;
  onClose: () => void;
  onProcessed: (status: "Confirmed" | "Rejected") => void;
  onConflict: () => void;
}

export default function ReviewAppointmentRequestPopup({ id, ...actions }: ReviewProps) {
  const { t } = useTranslation("appointments");
  const detail = useAppointmentRequest(id);

  if (detail.data) return <RequestReview request={detail.data} refresh={async () => {
    const result = await detail.refetch();
    return result.isSuccess ? result.data : undefined;
  }} {...actions} />;
  return <AppointmentPopupFrame open title={t("requests.review")} description={t("requests.reviewDescription")} onClose={actions.onClose}>
    {detail.isPending ? <p role="status">{t("requests.loading")}</p> : <div className="space-y-3">
      <p role="alert" className="text-sm text-destructive">{t(`requests.errors.${appointmentRequestErrorKey(detail.error)}`)}</p>
      <Button variant="outline" onClick={() => void detail.refetch()}>{t("actions.retry")}</Button>
    </div>}
  </AppointmentPopupFrame>;
}

function RequestReview({ request, refresh, onClose, onProcessed, onConflict }: Omit<ReviewProps, "id"> & {
  request: AppointmentRequest;
  refresh: () => Promise<AppointmentRequest | undefined>;
}) {
  const { t, i18n } = useTranslation("appointments");
  const id = useId();
  const { patients, patientsLoading, patientsError, refreshPatients } = useAppointments();
  const original = clinicInputTime(appointmentDate(request.requestedDateTime));
  const [slot, setSlot] = useState({ date: original.slice(0, 10), time: original.slice(11, 16) });
  const [doctorId, setDoctorId] = useState("");
  const [patient, setPatient] = useState<Patient>();
  const [registering, setRegistering] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [statusUnknown, setStatusUnknown] = useState(false);
  const submitting = useRef(false);
  const pending = request.status === "Pending";
  const validTime = clinicRequestTimes(slot.date).includes(slot.time);
  const clinicDateTime = `${slot.date}T${slot.time}:00`;
  const availability = useRequestAvailability(request.id, clinicDateTime === original ? undefined : clinicDateTime,
    pending && validTime && !statusUnknown);
  const available = availability.isSuccess && !availability.isFetching && validTime && !statusUnknown ? availability.data : undefined;
  const doctors = available?.availableDoctors ?? [];
  const selectedDoctor = doctors.find((doctor) => doctor.doctorId === doctorId);
  const selectablePatients = patient && !patients.some((item) => item.patientId === patient.patientId) ? [patient, ...patients] : patients;

  function display(value: string, timeOnly = false) {
    return formatClinicTime(value, i18n.resolvedLanguage, timeOnly);
  }

  async function refreshStatus() {
    setStatusUnknown(true);
    const latest = await refresh();
    if (latest) setStatusUnknown(false);
    return latest;
  }

  async function process(action: "confirm" | "reject") {
    if (submitting.current || !pending || statusUnknown) return;
    if (action === "confirm" && (!patient || !selectedDoctor || !available)) return;
    submitting.current = true;
    setSaving(true);
    setError("");
    try {
      if (action === "confirm" && patient && selectedDoctor && available) {
        await confirmAppointmentRequest(request.id, {
          patientId: patient.patientId,
          doctorId: selectedDoctor.doctorId,
          appointmentDateTime: appointmentDate(available.startTime).toISOString(),
        });
        onProcessed("Confirmed");
      } else {
        await rejectAppointmentRequest(request.id);
        onProcessed("Rejected");
      }
    } catch (failure) {
      if (requestHttpStatus(failure) !== 409) {
        setError(`errors.${appointmentRequestErrorKey(failure)}`);
        return;
      }
      setRejecting(false);
      setDoctorId("");
      onConflict();
      const latest = await refreshStatus();
      if (!latest) setError("statusUnknown");
      else if (latest.status !== "Pending") setError("alreadyProcessed");
      else if (action === "confirm") {
        setError("slotConflict");
        void availability.refetch();
      } else setError("errors.conflict");
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  const details = [
    ["visitor", `${request.firstName} ${request.lastName}`],
    ["phone", request.phoneNumber],
    ["originalTime", display(request.requestedDateTime)],
    ["created", display(request.createdAt)],
    ["status", t(`requests.statuses.${request.status}`)],
    ...(request.processedAt ? [["processed", display(request.processedAt)]] : []),
    ...(request.appointmentId ? [["appointment", String(request.appointmentId)]] : []),
  ];

  return <AppointmentPopupFrame open busy={saving || registering || (pending && rejecting)} onClose={onClose}
    title={t(pending ? "requests.review" : "requests.details")} description={t("requests.reviewDescription")}>
    <dl className="mb-5 grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
      {details.map(([label, value]) => <div key={label} className="min-w-0 break-words">
        <dt className="text-slate-500">{t(`requests.${label}`)}</dt><dd className="font-medium">{value}</dd>
      </div>)}
    </dl>
    {error && !rejecting && <p role="alert" className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-950">{t(`requests.${error}`)}</p>}
    {statusUnknown && <Button variant="outline" disabled={saving} onClick={async () => {
      const latest = await refreshStatus();
      if (latest) setError(latest.status === "Pending" ? "" : "alreadyProcessed");
    }}>{t("actions.retry")}</Button>}
    {pending && !statusUnknown && <fieldset disabled={saving || registering || rejecting} className="space-y-4" aria-busy={saving}>
      <div>
        <label htmlFor={`${id}-patient`} className="text-sm font-medium text-slate-700">{t("fields.patient")}</label>
        <SearchableSelect id={`${id}-patient`} className={requestFieldClass} items={selectablePatients} value={patient}
          onValueChange={(selected) => setPatient(selected ?? undefined)} getItemId={(item) => item.patientId}
          getItemLabel={(item) => `${item.firstName} ${item.lastName}`} getItemDescription={(item) => `#${item.patientId}`}
          placeholder={t("form.selectPatient")} searchLabel={t("form.searchPatient")} listLabel={t("fields.patient")}
          emptyMessage={t("references.noMatchingPatients")} disabled={saving || registering || rejecting || (patientsLoading && !patient)} required />
        {patientsLoading && <p role="status" className="mt-2 text-sm text-slate-500">{t("references.loading")}</p>}
        {patientsError && <p role="alert" className="mt-2 text-sm text-destructive">{t("references.error")} <Button variant="outline" onClick={() => void refreshPatients()}>{t("actions.retry")}</Button></p>}
        <Button variant="outline" className="mt-2" onClick={() => setRegistering(true)}>{t("requests.registerPatient")}</Button>
      </div>
      <AppointmentRequestTimeFields {...slot} onChange={(date, time) => {
        setSlot({ date, time });
        setDoctorId("");
        setError("");
      }} />
      {!validTime && <p className="text-sm text-slate-600">{t("requests.chooseValidSlot")}</p>}
      {validTime && availability.isFetching && <p role="status" className="text-sm text-slate-600">{t("requests.checkingAvailability")}</p>}
      {validTime && availability.isError && !availability.isFetching && <div className="space-y-2">
        <p role="alert" className="text-sm text-destructive">{t(requestHttpStatus(availability.error) === 409 ? "requests.alreadyProcessed" : "requests.availabilityError")}</p>
        <Button variant="outline" onClick={async () => {
          if (requestHttpStatus(availability.error) === 409) {
            onConflict();
            if (!await refreshStatus()) setError("statusUnknown");
          } else void availability.refetch();
        }}>{t("actions.retry")}</Button>
      </div>}
      {available && <>
        <p className="text-sm text-slate-600">{t("requests.interval", { start: display(available.startTime), end: display(available.endTime, true) })}</p>
        {doctors.length ? <label className="block text-sm font-medium text-slate-700">{t("requests.availableDoctors")}
          <select className={requestFieldClass} value={selectedDoctor?.doctorId ?? ""} onChange={(event) => setDoctorId(event.target.value)} required>
            <option value="">{t("form.selectDoctor")}</option>
            {doctors.map((doctor) => <option key={doctor.doctorId} value={doctor.doctorId}>{doctor.displayName}</option>)}
          </select>
        </label> : <p role="status" className="text-sm text-slate-600">{t("requests.noDoctors")}</p>}
      </>}
      <p className="text-sm text-slate-600">{t("requests.contactReminder")}</p>
      <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
        <Button variant="outline" onClick={() => { setError(""); setRejecting(true); }}>{t("requests.reject")}</Button>
        <Button disabled={!patient || !selectedDoctor || !available} onClick={() => void process("confirm")}>{t(saving ? "actions.saving" : "requests.confirm")}</Button>
      </div>
    </fieldset>}
    {registering && <PatientsProvider><CreatePatientPopup open onOpenChange={setRegistering} onCreated={(created) => {
      setPatient(created);
      void refreshPatients();
    }} /></PatientsProvider>}
    {rejecting && pending && <AppointmentConfirmationDialog title={t("requests.reject")} description={t("requests.rejectPrompt")}
      confirmLabel={t(saving ? "actions.saving" : "requests.reject")} error={error && t(`requests.${error}`)} saving={saving}
      destructive onClose={() => { setError(""); setRejecting(false); }} onConfirm={() => void process("reject")} />}
  </AppointmentPopupFrame>;
}
