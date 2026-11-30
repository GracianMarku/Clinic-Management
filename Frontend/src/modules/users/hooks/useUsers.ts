import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { deleteUser, getDoctors, getUpcomingAppointments, getUsers, updateUser } from "../sdk/usersApi";
import type { UpdateUserRequest } from "../sdk/usersTypes";

export const usersQueryKey = ["users", "list"] as const;
export const doctorsQueryKey = ["users", "doctors"] as const;

export function useDoctors() {
  return useQuery({
    queryKey: doctorsQueryKey,
    queryFn: ({ signal }) => getDoctors(signal),
    staleTime: 5 * 60 * 1000,
  });
}

export function useUsers() {
  return useQuery({
    queryKey: usersQueryKey,
    queryFn: ({ signal }) => getUsers(signal),
  });
}

export function useUpcomingAppointments(id: string) {
  return useQuery({
    queryKey: ["users", "upcoming-appointments", id],
    queryFn: ({ signal }) => getUpcomingAppointments(id, signal),
    gcTime: 0,
    retry: false,
  });
}

function useRefreshUserQueries() {
  const client = useQueryClient();
  return () => {
    for (const queryKey of [usersQueryKey, doctorsQueryKey]) {
      const filters = { queryKey, exact: true };
      void client.cancelQueries(filters).then(() => client.invalidateQueries(filters));
    }
  };
}

export function useUpdateUser(id: string) {
  const onSuccess = useRefreshUserQueries();
  return useMutation({ mutationFn: (values: UpdateUserRequest) => updateUser(id, values), onSuccess });
}

export function useDeleteUser(id: string) {
  const onSuccess = useRefreshUserQueries();
  return useMutation({ mutationFn: (confirm: boolean) => deleteUser(id, confirm), onSuccess });
}
