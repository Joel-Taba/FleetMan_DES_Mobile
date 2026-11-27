// Clôture du trajet en deux temps, côté chauffeur : règles pures (mêmes bornes que le backend,
// TripReturnRules / TripClosureService), sans import React Native.

export type ReturnSignal = { code: string; message: string };
export type DeclarationStatus = "PENDING" | "VALIDATED" | "CORRECTED" | "CORRECTION_REQUESTED";

export type ReturnDeclaration = {
  id: string;
  version: number;
  declaredAt: string;
  returnedAt: string;
  returnLocation: string | null;
  returnKmIndex: number;
  returnFuelIndex: number;
  dashboardPhotoUrl: string;
  notes: string | null;
  computedDistanceKm: number | null;
  computedFuelConsumed: number | null;
  status: DeclarationStatus;
  reviewReason: string | null;
  correctedValues: { returnKmIndex: number; returnFuelIndex: number; computedDistanceKm: number | null } | null;
};

export type TripClosure = {
  tripId: string;
  tripStatus: string;
  departureKmIndex: number | null;
  awaitingValidation: boolean;
  correctionRequested: boolean;
  current: ReturnDeclaration | null;
  history: ReturnDeclaration[];
};

export type DeclareReturnBody = {
  returnedAt: string;
  returnLocation?: string;
  returnLat?: number;
  returnLng?: number;
  returnKmIndex: number;
  returnFuelIndex: number;
  dashboardPhotoUrl: string;
  notes?: string;
  detailReturns: { detailId: string; returnQuantity: number }[];
};

export type ReturnForm = {
  km: string;
  fuel: string;
  location: string;
  notes: string;
  photoUrl: string | null;
  /** Quantité rapportée par ligne du manifeste (id → quantité). */
  returns: Record<string, number>;
};

/** Le chauffeur peut déclarer son retour : trajet parti ou arrivé, ou correction demandée. */
export function canDeclareReturn(status: string, closure: Pick<TripClosure, "correctionRequested"> | null): boolean {
  if (status === "DEPARTED" || status === "ARRIVED") return true;
  return status === "RETURN_DECLARED" && Boolean(closure?.correctionRequested);
}

export function parseReading(value: string): number | null {
  const n = Number(value.replace(/\s/g, "").replace(",", "."));
  return value.trim() && Number.isFinite(n) && n >= 0 ? n : null;
}

/**
 * Contrôles avant envoi (le serveur les refait) : photo, index km au moins celui du départ et,
 * pour une première déclaration, le dernier relevé connu ; carburant au plus le réservoir.
 * Renvoie le message d'erreur (en français, à traduire) ou null.
 */
export function validateReturnForm(
  form: ReturnForm,
  opts: { departureKm?: number | null; odometer?: number | null; tankCapacity?: number | null; redeclaration?: boolean }
): string | null {
  const km = parseReading(form.km);
  const fuel = parseReading(form.fuel);
  if (km == null || fuel == null) return "Saisissez l'index kilométrique et l'index carburant (L).";
  if (opts.departureKm != null && km < opts.departureKm) return "L'index kilométrique est inférieur à celui du départ.";
  if (!opts.redeclaration && opts.odometer != null && km < opts.odometer) {
    return "L'index kilométrique est inférieur au dernier relevé du compteur.";
  }
  if (opts.tankCapacity != null && opts.tankCapacity > 0 && fuel > opts.tankCapacity) {
    return "L'index carburant dépasse la capacité du réservoir.";
  }
  if (!form.photoUrl) return "La photo du tableau de bord est obligatoire.";
  return null;
}

export function buildDeclareBody(
  form: ReturnForm,
  returnedAt: string,
  coords: { latitude: number; longitude: number } | null
): DeclareReturnBody {
  return {
    returnedAt,
    returnLocation: form.location.trim() || undefined,
    returnLat: coords?.latitude,
    returnLng: coords?.longitude,
    returnKmIndex: parseReading(form.km) ?? 0,
    returnFuelIndex: parseReading(form.fuel) ?? 0,
    dashboardPhotoUrl: form.photoUrl ?? "",
    notes: form.notes.trim() || undefined,
    detailReturns: Object.entries(form.returns).map(([detailId, returnQuantity]) => ({ detailId, returnQuantity })),
  };
}

export function declarationStatusLabel(status: DeclarationStatus): string {
  const map: Record<DeclarationStatus, string> = {
    PENDING: "En attente de validation",
    VALIDATED: "Validé",
    CORRECTED: "Corrigé et validé",
    CORRECTION_REQUESTED: "Correction demandée",
  };
  return map[status] ?? status;
}
