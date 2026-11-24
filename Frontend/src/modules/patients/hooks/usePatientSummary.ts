import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { generatePatientSummary } from "../sdk/patientsApi";
import type { PatientSummaryRequest } from "../sdk/patientsTypes";

export function usePatientSummary(patientId: number) {
  const activeRequest = useRef<AbortController | null>(null);
  const mutation = useMutation({
    mutationFn: ({ payload, signal }: { payload: PatientSummaryRequest; signal: AbortSignal }) =>
      generatePatientSummary(patientId, payload, signal),
    retry: false,
    gcTime: 0,
    networkMode: "always",
  });

  useEffect(() => () => activeRequest.current?.abort(), []);

  async function generate(payload: PatientSummaryRequest) {
    if (activeRequest.current) return;
    const request = new AbortController();
    activeRequest.current = request;
    try {
      await mutation.mutateAsync({ payload, signal: request.signal });
    } catch {
      return;
    } finally {
      activeRequest.current = null;
    }
  }

  return { generate, summary: mutation.data, error: mutation.error, isPending: mutation.isPending };
}
