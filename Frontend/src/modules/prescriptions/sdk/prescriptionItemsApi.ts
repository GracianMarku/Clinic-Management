import apiClient from "@/lib/apiClient";
import type { CreatePrescriptionItemDto, PrescriptionItem, UpdatePrescriptionItemDto } from "./prescriptionItemsTypes";

const path = "/api/PrescriptionItem";

export async function getPrescriptionItems(signal?: AbortSignal): Promise<PrescriptionItem[]> {
  return (await apiClient.get<PrescriptionItem[]>(path, { signal })).data;
}

export async function getPrescriptionItem(id: number, signal?: AbortSignal): Promise<PrescriptionItem> {
  return (await apiClient.get<PrescriptionItem>(path + "/" + id, { signal })).data;
}

export async function createPrescriptionItem(dto: CreatePrescriptionItemDto): Promise<PrescriptionItem> {
  return (await apiClient.post<PrescriptionItem>(path, dto)).data;
}

export async function updatePrescriptionItem(id: number, dto: UpdatePrescriptionItemDto): Promise<PrescriptionItem> {
  return (await apiClient.put<PrescriptionItem>(path + "/" + id, dto)).data;
}

export async function deletePrescriptionItem(id: number): Promise<void> {
  await apiClient.delete<void>(path, { params: { id } });
}
