import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getPrescriptionItems, createPrescriptionItem, updatePrescriptionItem, deletePrescriptionItem } from "../sdk/prescriptionItemsApi";
import { createPrescription, updatePrescription, deletePrescription, prescriptionErrorKey } from "../sdk/prescriptionsApi";
import type { Visit } from "../../visits/sdk/visitsTypes";
import type { releasePrescription } from "../sdk/prescriptionsApi";
import type { Prescription } from "../sdk/prescriptionsTypes";

type State<Data> = { data?: Data; error?: string; loading: boolean };
export type PrescriptionResource<Data> = State<Data> & { refresh: () => void };

export function usePrescriptionResource<Data>(load?: (signal: AbortSignal) => Promise<Data>): PrescriptionResource<Data> {
  const [state, setState] = useState<State<Data>>({ loading: true });
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => {
    setState((previous) => ({ data: previous.data, loading: true }));
    setVersion((previous) => previous + 1);
  }, []);
  useEffect(() => {
    if (!load) return;
    const request = new AbortController();
    void load(request.signal).then(
      (data) => { if (!request.signal.aborted) setState({ data, loading: false }); },
      (error: unknown) => {
        if (!request.signal.aborted) setState({ error: prescriptionErrorKey(error), loading: false });
      },
    );
    return () => request.abort();
  }, [load, version]);
  return { ...state, refresh };
}

export type VisitReference = Pick<Visit, "visitId" | "patientId" | "visitDate" | "doctorId" | "status">;

interface PrescriptionsState {
  prescriptions: PrescriptionResource<Prescription[]>;
  visits: PrescriptionResource<Map<number, VisitReference>>;
  patients: PrescriptionResource<Map<number, string>>;
  notice: string | null;
  createPrescription: typeof createPrescription;
  updatePrescription: typeof updatePrescription;
  deletePrescription: typeof deletePrescription;
  releasePrescription: typeof releasePrescription;
  getPrescriptionItems: typeof getPrescriptionItems;
  createPrescriptionItem: typeof createPrescriptionItem;
  updatePrescriptionItem: typeof updatePrescriptionItem;
  deletePrescriptionItem: typeof deletePrescriptionItem;
}

export const PrescriptionsContext = createContext<PrescriptionsState | null>(null);

export function usePrescriptions(): PrescriptionsState {
  const context = useContext(PrescriptionsContext);
  if (!context) throw new Error("usePrescriptions must be used within PrescriptionsProvider");
  return context;
}
