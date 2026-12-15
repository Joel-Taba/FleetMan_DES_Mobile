export type AdminUserDetail = {
  id: string;
  username: string;
  email: string;
  phone: string | null;
  firstName: string;
  lastName: string;
  roles: string[];
  photoUrl: string | null;
  companyName: string | null;
  isActive?: boolean;
  active?: boolean;
};

export type PublicStatsResponse = {
  activeManagers: number;
  activeAdmins: number;
  totalFleets: number;
  managedVehicles: number;
  totalDrivers: number;
  serviceStatus: string;
};

export type ResourceItem = { id: string; code: string; label: string; description?: string | null };
export type ResourceType = "manufacturers" | "brands" | "models" | "sizes" | "usages" | "fuels" | "transmissions" | "colors" | "vehicle-types";
export type ResourceInput = { code: string; label: string; description?: string };

export type PublicSubscriptionPlan = {
  id: string;
  name: string;
  maxVehicles: number;
  maxDrivers: number;
  monthlyPrice: number;
  currency: string;
};

export type RegisterManagerBody = {
  username: string;
  password: string;
  email: string;
  phone: string;
  firstName: string;
  lastName: string;
  companyName: string;
  requestedPlanId?: string;
  documents: { docType: string; docNumber: string; fileUrl: string }[];
};

export type PageResponse<T> = { content: T[]; totalElements?: number };

export type ManagerKpiResponse = {
  totalFleets: number;
  totalVehicles: number;
  totalDrivers: number;
  activeTrips: number;
  maintenancesThisMonth: number;
  openIncidents: number;
  totalIncidentCost: number;
  totalFuelCostThisMonth: number;
};

export type FleetManagerResponse = {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  companyName: string;
  status: string;
  fleetCount: number;
  photoUrl: string | null;
};

export type FleetResponse = { id: string; name: string; creationDate: string; vehicleCount: number | null };

export type ApiVehicle = { id: string; licensePlate: string; brand: string; model: string; status: string };
export type CreateVehicleBody = { fleetId: string; licensePlate: string; brand: string; model: string };

export type ApiDriver = {
  userId: string;
  firstName?: string | null;
  lastName?: string | null;
  licenceNumber: string;
  status: string;
  photoUrl: string | null;
};
export type CreateDriverBody = {
  fleetId: string;
  firstName: string;
  lastName: string;
  licenceNumber: string;
  email?: string;
  phone?: string;
};

export type ApiTrip = {
  id: string;
  status: string;
  startDate: string;
  startTime: string;
  tripCode?: string | null;
  missionObject?: string | null;
};
export type CreateTripBody = {
  vehicleId: string;
  driverId: string;
  fleetId: string;
  startDate: string;
  startTime: string;
  departureLocation?: string;
  missionObject?: string;
};

export type ScheduleResponse = { id: string; title: string; periodType: string; startDate: string; endDate: string; status: string };
export type AssignmentResponse = {
  id: string;
  status: string;
  startDatetime: string;
  endDatetime: string;
  startLocation: string | null;
  endLocation: string | null;
};

export type IncidentResponse = {
  id: string;
  type: string;
  description: string;
  status: string;
  incidentDateTime: string;
  cost: number | null;
  vehicleRegistration: string | null;
};
export type CreateIncidentBody = { type: string; description?: string; severity?: string; vehicleId: string };

export type MaintenanceResponse = { id: string; subject: string; cost: number | null; dateTime: string; vehicleRegistration: string | null };
export type CreateMaintenanceBody = { subject: string; cost?: number; report?: string; vehicleId: string };

export type FuelRechargeResponse = {
  id: string;
  quantity: number;
  price: number;
  rechargeDateTime: string;
  stationName: string | null;
  vehicleRegistration: string | null;
};
export type CreateFuelRechargeBody = { quantity: number; price: number; vehicleId: string; stationName?: string };

export type AlertEventResponse = { id: string; title: string; message: string; unread: boolean; sentAt: string; readStatus?: string };

export type KpiSnapshot = {
  periodType: string;
  periodStart: string;
  totalKm: number | null;
  totalTrips: number | null;
  availabilityRate: number | null;
  totalFuelCost: number | null;
  totalMaintenanceCost: number | null;
  totalIncidents: number | null;
  costPerKm: number | null;
  avgDriverScore: number | null;
};

export type GeofenceZone = { id: string; name: string; label?: string; type: string; zoneType?: string; active: boolean; radius?: number };

export type BudgetResponse = {
  id: string;
  scope: string;
  budgetMonth: string;
  amount: number;
  consumed: number;
  consumptionRate: number;
  alertLevel: string;
  exceeded: boolean;
};

export type ExpenseResponse = {
  id: string;
  expenseType: string;
  amount: number;
  description: string | null;
  expenseDate: string;
  status: string;
  vehicleRegistration: string | null;
};

export type ComplianceReportDto = {
  totalDocuments: number;
  validDocuments: number;
  expiringSoonDocuments: number;
  expiredDocuments: number;
};

export type ExpiringDocumentDto = {
  documentId: string;
  entityName: string;
  docType: string;
  docNumber: string;
  expiryDate: string;
  daysUntilExpiry: number;
  status: string;
};
