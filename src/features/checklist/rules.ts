/**
 * Check-list avant départ : mêmes règles que le backend (TripChecklistRules) et le web
 * (lib/trips/checklist.ts). Codes fixes, libellés traduits par t().
 */

export type ChecklistItemCode =
  | "TYRES"
  | "LIGHTS"
  | "BRAKES"
  | "FLUIDS"
  | "WIPERS_MIRRORS"
  | "DASHBOARD_WARNINGS"
  | "BODYWORK"
  | "SAFETY_KIT"
  | "ON_BOARD_DOCS"
  | "SPARE_WHEEL_TOOLS"
  | "CABIN_CLEAN"
  | "LOAD_SECURED";

export type ChecklistItemStatus = "OK" | "DEFECT" | "NOT_APPLICABLE";
export type ChecklistSeverity = "MINOR" | "MAJOR";
export type ChecklistResult = "OK" | "MINOR_DEFECTS" | "MAJOR_DEFECTS";
export type ChecklistDecision = "AUTHORIZED" | "VEHICLE_IMMOBILIZED";
export type ChecklistState =
  | "MISSING"
  | "OUTDATED"
  | "WAIVED"
  | "OK"
  | "MINOR_DEFECTS"
  | "MAJOR_PENDING"
  | "AUTHORIZED"
  | "VEHICLE_IMMOBILIZED";

export type ChecklistAnswer = {
  itemCode: ChecklistItemCode;
  status: ChecklistItemStatus;
  severity?: ChecklistSeverity | null;
  comment?: string | null;
  photoUrl?: string | null;
};

export type ChecklistItemView = ChecklistAnswer & { label?: string };

export type TripChecklist = {
  id: string;
  vehicleId: string;
  valid: boolean;
  filledBy: string;
  filledByRole: "DRIVER" | "MANAGER";
  filledAt: string;
  result: ChecklistResult;
  decision: ChecklistDecision | null;
  decidedBy: string | null;
  decidedAt: string | null;
  decisionReason: string | null;
  items: ChecklistItemView[];
};

export type TripChecklistView = {
  tripId: string;
  tripStatus: string;
  tripVehicleId: string;
  opensAt: string;
  canFill: boolean;
  state: ChecklistState;
  departureAllowed: boolean;
  blockReason: string | null;
  blockCode: string | null;
  waiver: { waivedBy: string; waivedAt: string; reason: string } | null;
  checklist: TripChecklist | null;
};

export type ChecklistStateSummary = { tripId: string; state: ChecklistState; departureAllowed: boolean };

export const OPENS_HOURS_BEFORE = 12;

export const CHECKLIST_ITEMS: { code: ChecklistItemCode; label: string; notApplicableAllowed: boolean }[] = [
  { code: "TYRES", label: "Pneus", notApplicableAllowed: false },
  { code: "LIGHTS", label: "Feux, clignotants", notApplicableAllowed: false },
  { code: "BRAKES", label: "Freins", notApplicableAllowed: false },
  { code: "FLUIDS", label: "Huile, liquide de refroidissement, lave-glace", notApplicableAllowed: false },
  { code: "WIPERS_MIRRORS", label: "Essuie-glaces, rétroviseurs", notApplicableAllowed: false },
  { code: "DASHBOARD_WARNINGS", label: "Voyants du tableau de bord", notApplicableAllowed: false },
  { code: "BODYWORK", label: "Carrosserie, vitres", notApplicableAllowed: false },
  { code: "SAFETY_KIT", label: "Extincteur, triangle, gilet, trousse de secours", notApplicableAllowed: false },
  { code: "ON_BOARD_DOCS", label: "Assurance, carte grise, visite technique à bord", notApplicableAllowed: false },
  { code: "SPARE_WHEEL_TOOLS", label: "Roue de secours, cric", notApplicableAllowed: false },
  { code: "CABIN_CLEAN", label: "Propreté", notApplicableAllowed: false },
  { code: "LOAD_SECURED", label: "Chargement arrimé", notApplicableAllowed: true },
];

export function checklistItemLabel(code: string): string {
  return CHECKLIST_ITEMS.find((i) => i.code === code)?.label ?? code;
}

/** Libellés courts des états (français, traduits par t()). */
export const CHECKLIST_STATE_LABELS: Record<ChecklistState, string> = {
  MISSING: "Check-list à faire",
  OUTDATED: "Check-list à refaire (véhicule changé)",
  WAIVED: "Départ sans check-list accordé",
  OK: "Check-list conforme",
  MINOR_DEFECTS: "Défauts mineurs",
  MAJOR_PENDING: "Défaut grave : décision attendue",
  AUTHORIZED: "Défaut grave : départ autorisé",
  VEHICLE_IMMOBILIZED: "Véhicule immobilisé",
};

export function checklistStateVariant(state: ChecklistState): "success" | "warning" | "danger" | "muted" | "default" {
  switch (state) {
    case "OK":
      return "success";
    case "MINOR_DEFECTS":
    case "AUTHORIZED":
    case "WAIVED":
      return "warning";
    case "MAJOR_PENDING":
    case "VEHICLE_IMMOBILIZED":
      return "danger";
    default:
      return "muted";
  }
}

export function emptyAnswers(): ChecklistAnswer[] {
  return CHECKLIST_ITEMS.map((i) => ({ itemCode: i.code, status: "OK" as const, severity: null, comment: "", photoUrl: null }));
}

/** Valide les réponses ; renvoie le résultat ou le message d'erreur (français, comme le backend). */
export function evaluateChecklist(answers: ChecklistAnswer[]): { result: ChecklistResult } | { error: string } {
  const byCode = new Map<string, ChecklistAnswer>();
  for (const a of answers) {
    if (!CHECKLIST_ITEMS.some((i) => i.code === a.itemCode)) return { error: `Point inconnu « ${a.itemCode} ».` };
    if (byCode.has(a.itemCode)) return { error: `Le point « ${checklistItemLabel(a.itemCode)} » est renseigné deux fois.` };
    byCode.set(a.itemCode, a);
  }
  let minor = false;
  let major = false;
  for (const item of CHECKLIST_ITEMS) {
    const a = byCode.get(item.code);
    if (!a) return { error: `Le point « ${item.label} » n'a pas de réponse.` };
    if (a.status === "NOT_APPLICABLE" && !item.notApplicableAllowed) {
      return { error: `« Sans objet » n'est pas possible pour « ${item.label} ».` };
    }
    if (a.status === "DEFECT") {
      if (a.severity !== "MINOR" && a.severity !== "MAJOR") return { error: `Gravité du défaut manquante pour « ${item.label} ».` };
      if (!a.comment || a.comment.trim().length < 3) return { error: `Un défaut doit être décrit par un commentaire (point « ${item.label} »).` };
      if (a.severity === "MAJOR" && !a.photoUrl) return { error: `Un défaut grave exige une photo (point « ${item.label} »).` };
      if (a.severity === "MAJOR") major = true;
      else minor = true;
    }
  }
  return { result: major ? "MAJOR_DEFECTS" : minor ? "MINOR_DEFECTS" : "OK" };
}

/** Effet sur le départ (même règle que TripChecklistRules.verdict). */
export function checklistVerdict(
  tripVehicleId: string,
  checklist: Pick<TripChecklist, "vehicleId" | "result" | "decision"> | null,
  waived: boolean
): { state: ChecklistState; departureAllowed: boolean } {
  const valid = Boolean(checklist && checklist.vehicleId === tripVehicleId);
  if (!checklist || !valid) {
    if (waived) return { state: "WAIVED", departureAllowed: true };
    return { state: checklist ? "OUTDATED" : "MISSING", departureAllowed: false };
  }
  if (checklist.result === "OK") return { state: "OK", departureAllowed: true };
  if (checklist.result === "MINOR_DEFECTS") return { state: "MINOR_DEFECTS", departureAllowed: true };
  if (checklist.decision === "AUTHORIZED") return { state: "AUTHORIZED", departureAllowed: true };
  if (checklist.decision === "VEHICLE_IMMOBILIZED") return { state: "VEHICLE_IMMOBILIZED", departureAllowed: false };
  return { state: "MAJOR_PENDING", departureAllowed: false };
}

/** Message du départ refusé (mêmes textes que CHK_506/507/508). */
export function checklistBlockReason(state: ChecklistState): string | null {
  switch (state) {
    case "MISSING":
    case "OUTDATED":
      return "Départ impossible : la check-list avant départ n'a pas été remplie pour ce véhicule. Le chauffeur doit la remplir, ou le gestionnaire la saisir à sa place ou accorder un départ sans check-list motivé.";
    case "MAJOR_PENDING":
      return "Départ impossible : la check-list signale un défaut grave qui attend la décision du gestionnaire.";
    case "VEHICLE_IMMOBILIZED":
      return "Départ impossible : le véhicule a été immobilisé après la check-list. Changez le véhicule du trajet.";
    default:
      return null;
  }
}

/** Ouverture de la check-list : 12 h avant le départ prévu. */
export function checklistOpensAt(startDate: string, startTime?: string | null): Date {
  const start = new Date(`${startDate}T${(startTime ?? "00:00:00").slice(0, 8)}`);
  return new Date(start.getTime() - OPENS_HOURS_BEFORE * 3600_000);
}
