import type { CrewRole, CrewTrip } from "./api";

/** Libellé du rôle d'équipier (clé de traduction). */
export function crewRoleLabel(role: CrewRole | string | null | undefined) {
  return role === "CO_DRIVER" ? "Second chauffeur" : "Assistant";
}

/** Le second chauffeur fait les actions de conduite (arrêts, position) ; l'assistant lit seulement. */
export function crewCanDrive(role: CrewRole | null | undefined) {
  return role !== "ASSISTANT";
}

const IN_PROGRESS = ["DEPARTED", "ARRIVED"];

/** Trajet en cours où le chauffeur est équipier (le plus récent). */
export function activeCrewTrip(list: CrewTrip[] | undefined) {
  return (list ?? []).find((c) => IN_PROGRESS.includes(c.trip.status)) ?? null;
}

/** Équipages à venir, en cours, puis terminés (du plus proche au plus ancien). */
export function splitCrewTrips(list: CrewTrip[] | undefined) {
  const key = (c: CrewTrip) => `${c.trip.startDate ?? ""}T${c.trip.startTime ?? ""}`;
  const all = list ?? [];
  return {
    active: all.filter((c) => IN_PROGRESS.includes(c.trip.status)),
    upcoming: all.filter((c) => c.trip.status === "SCHEDULED").sort((a, b) => key(a).localeCompare(key(b))),
    past: all
      .filter((c) => c.trip.status !== "SCHEDULED" && !IN_PROGRESS.includes(c.trip.status))
      .sort((a, b) => key(b).localeCompare(key(a))),
  };
}
