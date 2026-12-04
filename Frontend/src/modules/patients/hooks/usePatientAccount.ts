import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createPatientAccount, getPatientAccountStatus } from "@/modules/auth/sdk/authApi";
import type { LoginRequest, PatientAccountStatus } from "@/modules/auth/sdk/authTypes";

export function usePatientAccount(patientId: number) {
  const client = useQueryClient();
  const queryKey = ["patients", "account", patientId] as const;
  const filters = { queryKey, exact: true };
  const status = useQuery({
    queryKey,
    queryFn: ({ signal }) => getPatientAccountStatus(patientId, signal),
    retry: false,
  });

  async function createAccount(credentials: LoginRequest, signal: AbortSignal) {
    const account = await createPatientAccount({ ...credentials, patientId }, signal);
    await client.cancelQueries(filters);
    if (signal.aborted) return;
    client.setQueryData<PatientAccountStatus>(queryKey, { exists: true, email: account.email });
    void client.invalidateQueries(filters);
  }

  return { status, createAccount, refresh: () => client.resetQueries(filters) };
}
