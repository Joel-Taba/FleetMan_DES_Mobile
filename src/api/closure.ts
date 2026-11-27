import { apiFetch, type MaybeQueued } from "@/api/client";
import type { DeclareReturnBody, TripClosure } from "@/features/trip/returnRules";

// Clôture du trajet en deux temps (backend TripClosureController).

/** Chauffeur : déclaration du retour ; mise en file hors ligne (photo déjà envoyée). */
export function declareTripReturn(tripId: string, body: DeclareReturnBody) {
  return apiFetch<MaybeQueued<TripClosure>>(`/api/v1/trips/${tripId}/return-declaration`, { method: "POST", body });
}

export function fetchTripClosure(tripId: string) {
  return apiFetch<TripClosure>(`/api/v1/trips/${tripId}/return-declaration`);
}
