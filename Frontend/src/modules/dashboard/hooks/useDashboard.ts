import { usePermissions } from "@/modules/auth/hooks/usePermissions";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getAppointments } from "../../appointments/sdk/appointmentsApi";
import { patientsQueryKey } from "../../patients/hooks/usePatients";
import { getPatients } from "../../patients/sdk/patientsApi";
import { getVisits } from "../../visits/sdk/visitsApi";
import { completedVisitsToday, dashboardSchedule, recentlyRegisteredPatients } from "../dashboardUtils";

type Result<Data> = { status: "loading" | "error" } | { status: "ready"; data: Data };

function useDashboardRequest<Data>(load: ((signal: AbortSignal) => Promise<Data>) | undefined) {
  const [result, setResult] = useState<Result<Data>>({ status: "loading" });
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => {
    setResult({ status: "loading" });
    setVersion((previous) => previous + 1);
  }, []);
  useEffect(() => {
    if (!load) return;
    const request = new AbortController();
    void load(request.signal).then(
      (data) => { if (!request.signal.aborted) setResult({ status: "ready", data }); },
      () => { if (!request.signal.aborted) setResult({ status: "error" }); },
    );
    return () => request.abort();
  }, [load, version]);
  return { ...result, refresh };
}

async function loadVisits(signal: AbortSignal) {
  return (await getVisits(signal)).map(({ visitDate, status }) => ({ visitDate, status }));
}

export function useDashboard() {
  const can = usePermissions();
  const patients = useQuery({ queryKey: patientsQueryKey, queryFn: ({ signal }) => getPatients(signal) });
  const appointments = useDashboardRequest(getAppointments);
  const visits = useDashboardRequest(can("visits.read") ? loadVisits : undefined);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const update = () => setNow(new Date());
    const timer = window.setInterval(update, 60_000);
    window.addEventListener("focus", update);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", update); };
  }, []);

  const appointmentData = appointments.status === "ready" ? appointments.data : undefined;
  const visitData = visits.status === "ready" ? visits.data : undefined;
  const patientData = patients.data;
  const patientNames = useMemo(() => patientData && new Map(patientData.map(({ patientId, firstName, lastName }) => [patientId, `${firstName} ${lastName}`])), [patientData]);
  const recentPatients = useMemo(() => patientData ? recentlyRegisteredPatients(patientData) : [], [patientData]);
  const schedule = useMemo(() => appointmentData && dashboardSchedule(appointmentData, now), [appointmentData, now]);
  const completed = useMemo(() => visitData && completedVisitsToday(visitData, now), [visitData, now]);
  return { patients, patientNames, recentPatients, appointments, visits, now, schedule, completed };
}
