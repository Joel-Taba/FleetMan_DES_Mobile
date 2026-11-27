import { apiFetch, type MaybeQueued } from "@/api/client";
import type { ChecklistAnswer, TripChecklistView } from "./rules";

/** Check-list avant départ du trajet (chauffeur du trajet). */
export function fetchTripChecklist(tripId: string) {
  return apiFetch<TripChecklistView>(`/api/v1/trips/${tripId}/checklist`);
}

/**
 * Remplit (ou refait) la check-list. Hors ligne, elle attend dans la file d'envoi avec son heure
 * de remplissage (bornée par le serveur entre l'ouverture et l'envoi).
 */
export function submitTripChecklist(tripId: string, items: ChecklistAnswer[], filledAt: string) {
  return apiFetch<MaybeQueued<TripChecklistView>>(`/api/v1/trips/${tripId}/checklist`, {
    method: "PUT",
    body: { items, filledAt },
  });
}
