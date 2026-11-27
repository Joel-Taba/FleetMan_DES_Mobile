import { apiFetch } from "@/api/client";
import type { ApiTrip } from "@/api/types";

// Équipage du trajet (backend TripCrewController) : trajets où le chauffeur est équipier et équipage d'un trajet.

export type CrewRole = "CO_DRIVER" | "ASSISTANT";

export type TripCrewMember = {
  id: string;
  tripId: string;
  role: CrewRole;
  driverId: string | null;
  fullName: string;
  phone: string | null;
  removedAt?: string | null;
};

/** Trajet du chauffeur connecté en tant qu'équipier. */
export type CrewTrip = { role: CrewRole; memberId: string; trip: ApiTrip & { vehiclePlate?: string | null } };

export async function fetchMyCrewTrips(): Promise<CrewTrip[]> {
  const data = await apiFetch<CrewTrip[]>("/api/v1/trips/my-crew");
  return Array.isArray(data) ? data : [];
}

export async function fetchTripCrew(tripId: string): Promise<TripCrewMember[]> {
  const data = await apiFetch<TripCrewMember[]>(`/api/v1/trips/${tripId}/crew`);
  return Array.isArray(data) ? data : [];
}
