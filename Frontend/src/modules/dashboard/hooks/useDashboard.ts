import { useCallback, useEffect, useMemo, useState } from "react";
import { getAppointments } from "../../appointments/sdk/appointmentsApi";
import { getPatients } from "../../patients/sdk/patientsApi";
import { getVisits } from "../../visits/sdk/visitsApi";
import { completedVisitsToday, dashboardSchedule } from "../dashboardUtils";

type Result<Data> = { status: "loading" | "error" } | { status: "ready"; data: Data };

function useDashboardRequest<Data>(load: (signal: AbortSignal) => Promise<Data>) {
  const [result, setResult] = useState<Result<Data>>({ status: "loading" });
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => {
    setResult({ status: "loading" });
    setVersion((previous) => previous + 1);
  }, []);
  useEffect(() => {
    const request = new AbortController();
    void load(request.signal).then(
      (data) => { if (!request.signal.aborted) setResult({ status: "ready", data }); },
      () => { if (!request.signal.aborted) setResult({ status: "error" }); },
    );
    return () => request.abort();
  }, [load, version]);
  return { ...result, refresh };
}

async function loadPatients(signal: AbortSignal) {
  const patients = await getPatients(signal);
  return new Map(patients.map(({ patientId, firstName, lastName }) => [patientId, firstName + " " + lastName]));
}

async function loadVisits(signal: AbortSignal) {
  return (await getVisits(signal)).map(({ visitDate, status }) => ({ visitDate, status }));
}

export function useDashboard() {
  const patients = useDashboardRequest(loadPatients);
  const appointments = useDashboardRequest(getAppointments);
  const visits = useDashboardRequest(loadVisits);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const update = () => setNow(new Date());
    const timer = window.setInterval(update, 60_000);
    window.addEventListener("focus", update);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", update); };
  }, []);

  const appointmentData = appointments.status === "ready" ? appointments.data : undefined;
  const visitData = visits.status === "ready" ? visits.data : undefined;
  const schedule = useMemo(() => appointmentData && dashboardSchedule(appointmentData, now), [appointmentData, now]);
  const completed = useMemo(() => visitData && completedVisitsToday(visitData, now), [visitData, now]);
  return { patients, appointments, visits, now, schedule, completed };
}
