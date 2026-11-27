// Frais du trajet côté chauffeur : quand proposer « Déclarer un frais » (le serveur tranche, TEX_701..709).
import type { ApiTrip } from "@/api/types";

export const TRIP_EXPENSE_GRACE_MS = 48 * 3600 * 1000;

/** Fin réelle (heure de retour) d'un trajet fini, en millisecondes ; null sinon. */
export function tripEndMs(trip: Pick<ApiTrip, "status" | "endDate" | "endTime">): number | null {
  if (trip.status !== "COMPLETED" && trip.status !== "RETURN_DECLARED") return null;
  if (!trip.endDate) return null;
  const v = new Date(`${trip.endDate}T${(trip.endTime ?? "00:00:00").slice(0, 8)}`).getTime();
  return Number.isNaN(v) ? null : v;
}

/** Trajet en cours, retour déclaré, ou terminé depuis moins de 48 h. */
export function tripAcceptsExpenses(trip: Pick<ApiTrip, "status" | "endDate" | "endTime">, now = Date.now()): boolean {
  if (trip.status === "DEPARTED" || trip.status === "ARRIVED" || trip.status === "RETURN_DECLARED") return true;
  if (trip.status !== "COMPLETED") return false;
  const end = tripEndMs(trip);
  return end != null && now <= end + TRIP_EXPENSE_GRACE_MS;
}
