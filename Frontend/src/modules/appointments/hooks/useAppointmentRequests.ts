import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getAppointmentRequest, getRequestAvailability, listAppointmentRequests, type RequestStatus } from "../sdk/appointmentRequestsApi";

const listKey = ["appointmentRequests", "list"] as const;
const queryOptions = { retry: false, gcTime: 0 };

export function useAppointmentRequests(page: number, pageSize: number, status?: RequestStatus) {
  return useQuery({
    ...queryOptions,
    queryKey: [...listKey, page, pageSize, status],
    queryFn: ({ signal }) => listAppointmentRequests(page, pageSize, status, signal),
  });
}

export function useRefreshAppointmentRequests() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: listKey });
}

export function useAppointmentRequest(id: number) {
  return useQuery({
    ...queryOptions,
    queryKey: ["appointmentRequests", "detail", id],
    queryFn: ({ signal }) => getAppointmentRequest(id, signal),
  });
}

export function useRequestAvailability(id: number, clinicDateTime: string | undefined, enabled: boolean) {
  return useQuery({
    ...queryOptions,
    queryKey: ["appointmentRequests", "availability", id, clinicDateTime],
    queryFn: ({ signal }) => getRequestAvailability(id, clinicDateTime, signal),
    enabled,
  });
}
