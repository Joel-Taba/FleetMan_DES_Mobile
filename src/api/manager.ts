import { apiFetch } from "./client";
import type {
  AlertEventResponse,
  ApiDriver,
  ApiTrip,
  ApiVehicle,
  AssignmentResponse,
  BudgetResponse,
  ComplianceReportDto,
  CreateDriverBody,
  CreateFuelRechargeBody,
  CreateIncidentBody,
  CreateMaintenanceBody,
  CreateTripBody,
  CreateVehicleBody,
  ExpenseResponse,
  ExpiringDocumentDto,
  FleetManagerResponse,
  FleetResponse,
  FuelRechargeResponse,
  GeofenceZone,
  IncidentResponse,
  KpiSnapshot,
  MaintenanceResponse,
  ManagerKpiResponse,
  PageResponse,
  ScheduleResponse,
} from "./deskTypes";

const P = "/api/v1";

function qs(params: Record<string, string | number | boolean | undefined | null>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") query.set(key, String(value));
  }
  const text = query.toString();
  return text ? `?${text}` : "";
}

export const ManagerApi = {
  me: () => apiFetch<FleetManagerResponse>(`${P}/fleet-managers/me`),
  kpis: () => apiFetch<ManagerKpiResponse>(`${P}/fleet-managers/kpis`),

  listFleets: () => apiFetch<FleetResponse[]>(`${P}/fleets`),
  createFleet: (name: string) => apiFetch<FleetResponse>(`${P}/fleets`, { method: "POST", body: { name } }),
  updateFleet: (id: string, name: string) => apiFetch<FleetResponse>(`${P}/fleets/${id}`, { method: "PUT", body: { name } }),
  deleteFleet: (id: string) => apiFetch<void>(`${P}/fleets/${id}`, { method: "DELETE" }),

  listVehicles: (fleetId?: string) => apiFetch<ApiVehicle[]>(`${P}/vehicles${qs({ fleetId })}`),
  createVehicle: (body: CreateVehicleBody) => apiFetch<ApiVehicle>(`${P}/vehicles`, { method: "POST", body }),

  listDrivers: (fleetId?: string) => apiFetch<ApiDriver[]>(`${P}/drivers${qs({ fleetId })}`),
  createDriver: (body: CreateDriverBody) => apiFetch<ApiDriver>(`${P}/drivers`, { method: "POST", body }),

  listTrips: (status?: string) => apiFetch<ApiTrip[]>(`${P}/trips${qs({ status })}`),
  createTrip: (body: CreateTripBody) => apiFetch<ApiTrip>(`${P}/trips`, { method: "POST", body }),

  listSchedules: (page = 0, size = 20) => apiFetch<PageResponse<ScheduleResponse>>(`${P}/schedules${qs({ page, size })}`),
  publishSchedule: (id: string) => apiFetch<ScheduleResponse>(`${P}/schedules/${id}/publish`, { method: "PUT" }),
  archiveSchedule: (id: string) => apiFetch<ScheduleResponse>(`${P}/schedules/${id}/archive`, { method: "PUT" }),

  listAssignments: (page = 0, size = 20) => apiFetch<PageResponse<AssignmentResponse>>(`${P}/assignments${qs({ page, size })}`),
  assignmentConflicts: (page = 0, size = 20) => apiFetch<PageResponse<AssignmentResponse>>(`${P}/assignments/conflicts${qs({ page, size })}`),

  listIncidents: () => apiFetch<IncidentResponse[]>(`${P}/operations/incidents`),
  createIncident: (body: CreateIncidentBody) => apiFetch<IncidentResponse>(`${P}/operations/incidents`, { method: "POST", body }),
  listMaintenances: () => apiFetch<MaintenanceResponse[]>(`${P}/operations/maintenances`),
  createMaintenance: (body: CreateMaintenanceBody) => apiFetch<MaintenanceResponse>(`${P}/operations/maintenances`, { method: "POST", body }),
  listFuelRecharges: () => apiFetch<FuelRechargeResponse[]>(`${P}/operations/fuel-recharges`),
  createFuelRecharge: (body: CreateFuelRechargeBody) => apiFetch<FuelRechargeResponse>(`${P}/operations/fuel-recharges`, { method: "POST", body }),

  complianceReport: () => apiFetch<ComplianceReportDto>(`${P}/documents/compliance-report`),
  expiringDocuments: (withinDays = 30, page = 0, size = 20) =>
    apiFetch<PageResponse<ExpiringDocumentDto>>(`${P}/documents/expiring${qs({ withinDays, page, size })}`),
  expiredDocuments: (page = 0, size = 20) => apiFetch<PageResponse<ExpiringDocumentDto>>(`${P}/documents/expired${qs({ page, size })}`),

  listAlerts: () => apiFetch<AlertEventResponse[]>(`${P}/alerts/events`),
  markAlertRead: (id: string) => apiFetch<AlertEventResponse>(`${P}/alerts/events/${id}/read`, { method: "PATCH" }),
  markAllAlertsRead: () => apiFetch<{ markedCount: number }>(`${P}/alerts/events/read-all`, { method: "PATCH" }),

  fleetKpi: (fleetId: string, period = "MONTHLY") => apiFetch<KpiSnapshot>(`${P}/kpis/fleet/${fleetId}${qs({ period })}`),
  myGeofenceZones: () => apiFetch<GeofenceZone[]>(`${P}/geofence/my-zones`),

  listBudgets: () => apiFetch<BudgetResponse[]>(`${P}/budget/budgets`),
  listExpenses: () => apiFetch<ExpenseResponse[]>(`${P}/budget/expenses`),
  approveExpense: (id: string) => apiFetch<ExpenseResponse>(`${P}/budget/expenses/${id}/approve`, { method: "PATCH" }),
  rejectExpense: (id: string, rejectionReason: string) =>
    apiFetch<ExpenseResponse>(`${P}/budget/expenses/${id}/reject`, { method: "PATCH", body: { rejectionReason } }),
};
