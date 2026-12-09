import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { runAppointmentCommand } from "../sdk/aiAppointmentApi";

export function useAIAppointmentCommand() {
  const activeRequest = useRef<AbortController | null>(null);
  const mutation = useMutation({
    mutationFn: ({ message, signal }: { message: string; signal: AbortSignal }) => runAppointmentCommand({ message }, signal),
    retry: false,
    gcTime: 0,
    networkMode: "always",
  });

  useEffect(() => () => activeRequest.current?.abort(), []);

  function reset() {
    activeRequest.current?.abort();
    activeRequest.current = null;
    mutation.reset();
  }

  async function submit(message: string) {
    if (activeRequest.current) return;
    reset();
    const request = new AbortController();
    activeRequest.current = request;
    try {
      await mutation.mutateAsync({ message, signal: request.signal });
    } catch {
      // The caller renders the mutation error while this request is active.
    } finally {
      if (activeRequest.current === request) activeRequest.current = null;
    }
  }

  return { submit, reset, result: mutation.data, error: mutation.error, isPending: mutation.isPending };
}
