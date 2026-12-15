import { apiFetch } from "./client";
import type { AdminUserDetail, ResourceInput, ResourceItem, ResourceType } from "./deskTypes";

const P = "/api/v1";

export const AdminApi = {
  listManagers: () => apiFetch<AdminUserDetail[]>(`${P}/admin/management/managers`),
  toggleManager: (id: string) => apiFetch<void>(`${P}/admin/management/managers/${id}/toggle`, { method: "PATCH" }),
  listResources: (type: ResourceType) => apiFetch<ResourceItem[]>(`${P}/admin/resources/${type}`),
  createResource: (type: ResourceType, body: ResourceInput) => apiFetch<ResourceItem>(`${P}/admin/resources/${type}`, { method: "POST", body }),
  updateResource: (type: ResourceType, id: string, body: ResourceInput) =>
    apiFetch<ResourceItem>(`${P}/admin/resources/${type}/${id}`, { method: "PUT", body }),
  deleteResource: (type: ResourceType, id: string) => apiFetch<void>(`${P}/admin/resources/${type}/${id}`, { method: "DELETE" }),
};
