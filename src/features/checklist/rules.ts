/**
 * Check-list avant départ : mêmes règles que le backend (TripChecklistRules) et le web
 * (lib/trips/checklist.ts). Codes fixes, libellés traduits par t().
 */

/** Code d'un point de contrôle (liste qui dépend du type de véhicule, voir checklistItemsFor). */
export type ChecklistItemCode = string;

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
  /** Remorque contrôlée avec le véhicule (nulle sans remorque). */
  trailerId?: string | null;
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
  /** Remorque attelée au trajet (nulle sans remorque). */
  tripTrailerId?: string | null;
  /** Code du type du véhicule du trajet (BIKE, BUS, TRUCK…). */
  vehicleTypeCode?: string | null;
  /** Points à contrôler pour ce trajet (selon le type de véhicule et la remorque). */
  expectedItems?: ChecklistItem[];
};

export type ChecklistStateSummary = { tripId: string; state: ChecklistState; departureAllowed: boolean };

export const OPENS_HOURS_BEFORE = 12;

/** Point de contrôle ; target : véhicule du trajet ou remorque attelée. */
export type ChecklistItem = {
  code: ChecklistItemCode;
  label: string;
  notApplicableAllowed: boolean;
  target?: "VEHICLE" | "TRAILER";
};

const item = (code: string, label: string, notApplicableAllowed = false, target: "VEHICLE" | "TRAILER" = "VEHICLE"): ChecklistItem => ({
  code,
  label,
  notApplicableAllowed,
  target,
});

const TYRES = item("TYRES", "Pneus");
const LIGHTS = item("LIGHTS", "Feux, clignotants");
const BRAKES = item("BRAKES", "Freins");
const FLUIDS = item("FLUIDS", "Huile, liquide de refroidissement, lave-glace");
const WIPERS_MIRRORS = item("WIPERS_MIRRORS", "Essuie-glaces, rétroviseurs");
const DASHBOARD = item("DASHBOARD_WARNINGS", "Voyants du tableau de bord");
const BODYWORK = item("BODYWORK", "Carrosserie, vitres");
const SAFETY_KIT = item("SAFETY_KIT", "Extincteur, triangle, gilet, trousse de secours");
const DOCS = item("ON_BOARD_DOCS", "Assurance, carte grise, visite technique à bord");
const SPARE = item("SPARE_WHEEL_TOOLS", "Roue de secours, cric");
const CLEAN = item("CABIN_CLEAN", "Propreté");
const LOAD = item("LOAD_SECURED", "Chargement arrimé", true);

/** Liste d'un véhicule léger (voiture, SUV, pickup, fourgonnette). */
export const CHECKLIST_ITEMS: ChecklistItem[] = [TYRES, LIGHTS, BRAKES, FLUIDS, WIPERS_MIRRORS, DASHBOARD, BODYWORK, SAFETY_KIT, DOCS, SPARE, CLEAN, LOAD];

const MOTORCYCLE_ITEMS: ChecklistItem[] = [
  TYRES,
  LIGHTS,
  BRAKES,
  item("MOTO_FLUIDS", "Huile, liquide de frein"),
  item("MIRRORS", "Rétroviseurs"),
  item("HORN", "Klaxon"),
  item("CHAIN", "Chaîne, transmission"),
  DASHBOARD,
  item("HELMETS", "Casques (conducteur et passager), gants"),
  DOCS,
  LOAD,
];

const BUS_ITEMS: ChecklistItem[] = [
  TYRES, LIGHTS, BRAKES, FLUIDS, WIPERS_MIRRORS, DASHBOARD, BODYWORK, SAFETY_KIT, DOCS, SPARE,
  item("PASSENGER_DOORS", "Portes passagers (ouverture, fermeture)"),
  item("EMERGENCY_EXITS", "Issues de secours, marteaux brise-vitre"),
  item("SEATS_BELTS", "Sièges et ceintures des passagers"),
  CLEAN,
  item("LUGGAGE_SECURED", "Bagages en soute rangés", true),
];

const HEAVY_ITEMS: ChecklistItem[] = [
  TYRES, LIGHTS, BRAKES, FLUIDS, WIPERS_MIRRORS, DASHBOARD, BODYWORK, SAFETY_KIT, DOCS, SPARE,
  item("TACHOGRAPH", "Chronotachygraphe (carte ou disque)"),
  item("CARGO_BODY", "Caisse, plateau, hayon, bâche", true),
  CLEAN,
  LOAD,
];

const TRAILER_ITEMS: ChecklistItem[] = [
  item("COUPLING", "Attelage (sellette ou boule, verrou, béquilles relevées)", false, "TRAILER"),
  item("TRAILER_CONNECTIONS", "Raccords électriques et d'air de la remorque", false, "TRAILER"),
  item("TRAILER_TYRES", "Pneus de la remorque", false, "TRAILER"),
  item("TRAILER_LIGHTS", "Feux, plaque et catadioptres de la remorque", false, "TRAILER"),
  item("TRAILER_BRAKES", "Freins et frein de parc de la remorque", false, "TRAILER"),
  item("TRAILER_BODY", "Caisse, portes, bâche de la remorque", true, "TRAILER"),
  item("TRAILER_DOCS", "Carte grise et assurance de la remorque", false, "TRAILER"),
  item("TRAILER_LOAD", "Chargement de la remorque arrimé", true, "TRAILER"),
];

const ALL_ITEMS = new Map<string, ChecklistItem>();
for (const list of [CHECKLIST_ITEMS, MOTORCYCLE_ITEMS, BUS_ITEMS, HEAVY_ITEMS, TRAILER_ITEMS]) {
  for (const i of list) if (!ALL_ITEMS.has(i.code)) ALL_ITEMS.set(i.code, i);
}

export type VehicleProfile = "LIGHT" | "MOTORCYCLE" | "BUS" | "HEAVY";

/** Famille du véhicule selon le code de son type (même règle que TripChecklistRules.profileOf). */
export function vehicleProfile(typeCode?: string | null): VehicleProfile {
  switch ((typeCode ?? "").trim().toUpperCase()) {
    case "BIKE":
    case "MOTO":
    case "MOTORCYCLE":
    case "SCOOTER":
      return "MOTORCYCLE";
    case "BUS":
    case "MINIBUS":
    case "COACH":
      return "BUS";
    case "TRUCK":
    case "TRACTOR":
      return "HEAVY";
    default:
      return "LIGHT";
  }
}

/** Points à contrôler pour ce type de véhicule, plus ceux de la remorque si une remorque est attelée. */
export function checklistItemsFor(typeCode?: string | null, withTrailer = false): ChecklistItem[] {
  const profile = vehicleProfile(typeCode);
  const base = profile === "MOTORCYCLE" ? MOTORCYCLE_ITEMS : profile === "BUS" ? BUS_ITEMS : profile === "HEAVY" ? HEAVY_ITEMS : CHECKLIST_ITEMS;
  return withTrailer ? [...base, ...TRAILER_ITEMS] : base;
}

export function checklistItemLabel(code: string): string {
  return ALL_ITEMS.get(code)?.label ?? code;
}

/** Libellés courts des états (français, traduits par t()). */
export const CHECKLIST_STATE_LABELS: Record<ChecklistState, string> = {
  MISSING: "Check-list à faire",
  OUTDATED: "Check-list à refaire (véhicule ou remorque changé)",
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

export function emptyAnswers(items: ChecklistItem[] = CHECKLIST_ITEMS): ChecklistAnswer[] {
  return items.map((i) => ({ itemCode: i.code, status: "OK" as const, severity: null, comment: "", photoUrl: null }));
}

/** Valide les réponses ; renvoie le résultat ou le message d'erreur (français, comme le backend). */
export function evaluateChecklist(
  answers: ChecklistAnswer[],
  items: ChecklistItem[] = CHECKLIST_ITEMS
): { result: ChecklistResult } | { error: string } {
  const byCode = new Map<string, ChecklistAnswer>();
  for (const a of answers) {
    if (!ALL_ITEMS.has(a.itemCode)) return { error: `Point inconnu « ${a.itemCode} ».` };
    if (!items.some((i) => i.code === a.itemCode)) {
      return { error: `Le point « ${checklistItemLabel(a.itemCode)} » ne concerne pas ce véhicule.` };
    }
    if (byCode.has(a.itemCode)) return { error: `Le point « ${checklistItemLabel(a.itemCode)} » est renseigné deux fois.` };
    byCode.set(a.itemCode, a);
  }
  let minor = false;
  let major = false;
  for (const item of items) {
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
  checklist: Pick<TripChecklist, "vehicleId" | "result" | "decision" | "trailerId"> | null,
  waived: boolean,
  tripTrailerId: string | null = null
): { state: ChecklistState; departureAllowed: boolean } {
  const valid = Boolean(checklist && checklist.vehicleId === tripVehicleId && (checklist.trailerId ?? null) === (tripTrailerId ?? null));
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
