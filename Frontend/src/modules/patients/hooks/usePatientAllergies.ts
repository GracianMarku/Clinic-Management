import { skipToken, useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import * as api from "../sdk/patientAllergiesApi";
import type { PatientAllergyDto } from "../sdk/patientAllergiesTypes";

const allergiesKey = (patientId: number | undefined) => ["patients", "allergies", patientId] as const;

async function refreshAllergies(client: QueryClient, patientId: number) {
  const filters = { queryKey: allergiesKey(patientId), exact: true };
  await client.cancelQueries(filters);
  await client.invalidateQueries(filters);
}

export function usePatientAllergies(patientId?: number) {
  return useQuery({
    queryKey: allergiesKey(patientId),
    queryFn: patientId === undefined ? skipToken : ({ signal }) => api.getPatientAllergies(patientId, signal),
  });
}

export function usePatientAllergy(patientId: number, id?: number) {
  return useQuery({
    queryKey: [...allergiesKey(patientId), id],
    queryFn: id === undefined ? skipToken : ({ signal }) => api.getPatientAllergy(patientId, id, signal),
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
  });
}

export function useSavePatientAllergy(patientId: number, id?: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (values: Omit<PatientAllergyDto, "patientId">) => {
      const dto = { ...values, patientId };
      return id === undefined ? api.createPatientAllergy(dto) : api.updatePatientAllergy(id, dto);
    },
    onSuccess: () => refreshAllergies(client, patientId),
  });
}

export function useDeletePatientAllergy(patientId: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: api.deletePatientAllergy,
    onSuccess: () => refreshAllergies(client, patientId),
  });
}
