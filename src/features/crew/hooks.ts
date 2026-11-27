import type { ApiTrip } from "@/api/types";
import { useApiQuery } from "@/hooks/useApiQuery";
import { useDriverActiveTrip, useDriverId } from "@/features/driver/hooks";
import { fetchMyCrewTrips, type CrewRole } from "./api";
import { activeCrewTrip } from "./rules";

export function useMyCrewTrips() {
  const driverId = useDriverId();
  return useApiQuery(`driver:crew-trips:${driverId}`, () => fetchMyCrewTrips(), [driverId], { enabled: Boolean(driverId) });
}

/**
 * Trajet actif du chauffeur : le sien (chauffeur principal), sinon celui où il est équipier en cours.
 * {@code crewRole} est nul quand il est le chauffeur principal.
 */
export function useActiveTripWithCrew() {
  const own = useDriverActiveTrip();
  const crew = useMyCrewTrips();
  const crewEntry = own.data ? null : activeCrewTrip(crew.data);
  const data: ApiTrip | null = own.data ?? crewEntry?.trip ?? null;
  const crewRole: CrewRole | null = own.data ? null : crewEntry?.role ?? null;
  return {
    data,
    crewRole,
    loading: own.loading || (!own.data && crew.loading),
    error: own.data ? null : own.error,
    refetch: async () => {
      await Promise.all([own.refetch(), crew.refetch()]);
    },
  };
}
