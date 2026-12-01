import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import type { Doctor } from "../../users/sdk/usersTypes";
import { visitErrorKey } from "../sdk/visitsApi";
import type { CreateVisitDto, UpdateVisitDto, Visit } from "../sdk/visitsTypes";

type ResourceState<Data> = { data?: Data; error?: string; isLoading: boolean };
type Resource<Data> = ResourceState<Data> & { refresh: () => void };

export function useVisitResource<Data>(load?: (signal: AbortSignal) => Promise<Data>): Resource<Data> {
  const [state, setState] = useState<ResourceState<Data>>({ isLoading: true });
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => {
    setState((previous) => ({ data: previous.data, isLoading: true }));
    setVersion((previous) => previous + 1);
  }, []);

  useEffect(() => {
    if (!load) return;
    const request = new AbortController();
    void load(request.signal).then((data) => {
      if (!request.signal.aborted) setState({ data, isLoading: false });
    }, (error: unknown) => {
      if (!request.signal.aborted) setState((previous) => ({ data: previous.data, error: visitErrorKey(error), isLoading: false }));
    });
    return () => request.abort();
  }, [load, version]);

  return { ...state, refresh };
}

interface VisitsContextValue {
  visits: Resource<Visit[]>;
  patients: Resource<ReadonlyMap<number, string>>;
  doctorsQuery: UseQueryResult<Doctor[]>;
  notice: string | null;
  createVisit: (dto: CreateVisitDto) => Promise<Visit>;
  updateVisit: (id: number, dto: UpdateVisitDto) => Promise<Visit>;
  deleteVisit: (id: number) => Promise<void>;
}

export const VisitsContext = createContext<VisitsContextValue | null>(null);

export function useVisits(): VisitsContextValue {
  const context = useContext(VisitsContext);
  if (!context) throw new Error("useVisits must be used within VisitsProvider");
  return context;
}
