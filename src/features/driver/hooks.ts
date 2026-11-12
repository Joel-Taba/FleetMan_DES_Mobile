// Ressources du chauffeur connecté (équivalent de lib/offline/hooks/useDriverResources.ts).
// useApiQuery garde la dernière réponse en cache : l'écran reste lisible hors réseau.
import { useCallback } from "react";
import { useNotificationRefresh } from "@/features/notifications/store";
import { useAuth } from "@/auth/AuthContext";
import { ApiError } from "@/api/client";
import { useApiQuery } from "@/hooks/useApiQuery";
import {
  fetchAssignedVehicle,
  fetchMyActiveTrip,
  fetchMyAssignments,
  fetchMyAssignmentsToday,
  fetchMyDriverProfile,
  fetchMyNotifications,
  fetchMyTripHistory,
} from "@/api/driver";
import type { ApiDriver, ApiTrip, ApiVehicle, AppNotification, AssignmentResponse, NotificationPage } from "@/api/types";

/** Identifiant chauffeur = identifiant utilisateur de la session (comme le web). */
export function useDriverId(): string {
  const { user } = useAuth();
  return user?.id ? String(user.id) : "";
}

export function useDriverProfile() {
  const driverId = useDriverId();
  return useApiQuery<ApiDriver>(`driver:profile:${driverId}`, () => fetchMyDriverProfile(driverId), [driverId], {
    enabled: Boolean(driverId),
  });
}

export function useDriverActiveTrip() {
  const driverId = useDriverId();
  return useApiQuery<ApiTrip | null>(`driver:active-trip:${driverId}`, () => fetchMyActiveTrip(), [driverId], {
    enabled: Boolean(driverId),
  });
}

export function useDriverAssignments(todayOnly = false) {
  const driverId = useDriverId();
  return useApiQuery<AssignmentResponse[]>(
    `driver:assignments:${todayOnly ? "today" : "all"}:${driverId}`,
    () => (todayOnly ? fetchMyAssignmentsToday(driverId) : fetchMyAssignments(driverId)),
    [driverId, todayOnly],
    { enabled: Boolean(driverId) }
  );
}

export function useDriverTripHistory() {
  const driverId = useDriverId();
  return useApiQuery<ApiTrip[]>(`driver:trip-history:${driverId}`, () => fetchMyTripHistory(), [driverId], {
    enabled: Boolean(driverId),
  });
}

// Lecture d'un véhicule partagée entre les cartes d'une liste : une seule requête par véhicule à la
// fois, et un véhicule que le serveur refuse (403 : le chauffeur ne le conduit plus, cas des anciens
// trajets) ou ne connaît plus (404) n'est pas redemandé à chaque carte pendant quelques minutes.
const VEHICLE_DENIED_TTL_MS = 5 * 60 * 1000;
const vehicleInFlight = new Map<string, Promise<ApiVehicle | null>>();
const vehicleDenied = new Map<string, number>();

function fetchVehicleShared(driverId: string, vehicleId: string): Promise<ApiVehicle | null> {
  const key = `${driverId}:${vehicleId}`;
  const deniedAt = vehicleDenied.get(key);
  if (deniedAt && Date.now() - deniedAt < VEHICLE_DENIED_TTL_MS) return Promise.resolve(null);
  const running = vehicleInFlight.get(key);
  if (running) return running;
  const promise = fetchAssignedVehicle(vehicleId)
    .then((vehicle) => {
      vehicleDenied.delete(key);
      return vehicle ?? null;
    })
    .catch((err: unknown) => {
      if (err instanceof ApiError && (err.status === 403 || err.status === 404)) {
        vehicleDenied.set(key, Date.now());
        return null;
      }
      throw err;
    })
    .finally(() => vehicleInFlight.delete(key));
  vehicleInFlight.set(key, promise);
  return promise;
}

/** Véhicule d'un trajet, d'un poste ou attitré ; `null` quand le chauffeur n'y a pas (ou plus) accès. */
export function useDriverVehicle(vehicleId: string | null | undefined) {
  const driverId = useDriverId();
  return useApiQuery<ApiVehicle | null>(
    `driver:vehicle:${vehicleId ?? "none"}`,
    () => fetchVehicleShared(driverId, vehicleId as string),
    [vehicleId, driverId],
    { enabled: Boolean(vehicleId) && Boolean(driverId) }
  );
}

/** Notifications in-app de l'utilisateur (GET /api/v1/notifications). */
export function useMyNotifications() {
  const driverId = useDriverId();
  const query = useApiQuery<NotificationPage>(`driver:notifications:${driverId}`, () => fetchMyNotifications(0, 50), [driverId], {
    enabled: Boolean(driverId),
  });
  // Liste (et cloche de l'accueil) à jour : toutes les 45 s, au retour au premier plan, après une lecture.
  const { refetch } = query;
  const refresh = useCallback(() => void refetch(), [refetch]);
  useNotificationRefresh(refresh, Boolean(driverId));
  return query;
}

/** Une notification est lue si le serveur l'indique (isRead, ou read selon la sérialisation). */
export function isNotificationRead(n: AppNotification) {
  return Boolean(n.isRead ?? n.read);
}
