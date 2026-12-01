import { usePermissions } from "@/modules/auth/hooks/usePermissions";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { apiSessionExpiry } from "@/lib/apiClient";
import { documentQueryKey, documentsQueryKey, DocumentsContext } from "../hooks/useDocuments";
import * as api from "../sdk/documentsApi";
import type { UpdateDocumentDto } from "../sdk/documentsTypes";

function DocumentsState() {
  const can = usePermissions();
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);
  const refreshList = () => queryClient.invalidateQueries({ queryKey: documentsQueryKey });
  const upload = useMutation({
    mutationFn: api.uploadDocument,
    onSuccess: async () => {
      if (can("documents.read")) await refreshList();
      setNotice("feedback.uploaded");
    },
  });
  const update = useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateDocumentDto }) => api.updateDocument(id, dto),
    onSuccess: async (record, { id }) => {
      await queryClient.cancelQueries({ queryKey: documentQueryKey(id) });
      queryClient.setQueryData(documentQueryKey(id), record);
      await refreshList();
      setNotice("feedback.updated");
    },
  });
  const remove = useMutation({
    mutationFn: api.deleteDocument,
    onSuccess: async (_result, id) => {
      await queryClient.invalidateQueries({ queryKey: documentQueryKey(id), refetchType: "none" });
      await refreshList();
      setNotice("feedback.deleted");
    },
  });

  return <DocumentsContext.Provider value={{
    notice,
    uploadDocument: (dto) => upload.mutateAsync(dto),
    updateDocument: (id, dto) => update.mutateAsync({ id, dto }),
    deleteDocument: (id) => remove.mutateAsync(id),
  }}><Outlet /></DocumentsContext.Provider>;
}

export default function DocumentsProvider() {
  const expiry = apiSessionExpiry();
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    if (!expiry) return;
    const timer = window.setTimeout(() => setExpired(true), Math.max(0, expiry - Date.now()));
    return () => window.clearTimeout(timer);
  }, [expiry]);
  return expiry && !expired ? <DocumentsState /> : <Navigate to="/login" replace />;
}
