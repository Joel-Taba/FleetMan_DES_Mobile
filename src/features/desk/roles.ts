import type { AuthUser } from "@/auth/types";

export const ROLE_ADMIN = "FLEET_ADMIN";
export const ROLE_SUPER = "FLEET_SUPER_ADMIN";
export const ROLE_MANAGER = "FLEET_MANAGER";
export const ROLE_DRIVER = "FLEET_DRIVER";

const ALLOWED = [ROLE_ADMIN, ROLE_SUPER, ROLE_MANAGER, ROLE_DRIVER] as const;
export type DeskRole = (typeof ALLOWED)[number];

export type HomeHref = "/(admin)/(tabs)" | "/(manager)/(tabs)" | "/(tabs)";

export function acceptedRoles(roles: string[] | null | undefined): DeskRole[] {
  return (roles ?? []).filter((role): role is DeskRole => (ALLOWED as readonly string[]).includes(role));
}

export function isAdmin(roles: string[] | null | undefined): boolean {
  return !!roles?.includes(ROLE_ADMIN) || !!roles?.includes(ROLE_SUPER);
}

/** Administrateur (y compris super admin), puis gestionnaire, puis chauffeur. */
export function homeHref(user: Pick<AuthUser, "roles"> | null | undefined): HomeHref | null {
  const roles = user?.roles ?? [];
  if (isAdmin(roles)) return "/(admin)/(tabs)";
  if (roles.includes(ROLE_MANAGER)) return "/(manager)/(tabs)";
  if (roles.includes(ROLE_DRIVER)) return "/(tabs)";
  return null;
}

const LOCAL_ACCOUNTS: { keys: string[]; username: string; email: string; firstName: string; lastName: string; role: DeskRole }[] = [
  { keys: ["fleetadmin", "admin@fleetman.cm"], username: "fleetadmin", email: "admin@fleetman.cm", firstName: "Marie", lastName: "Admin", role: ROLE_ADMIN },
  { keys: ["fleetmanager", "manager@fleetman.cm"], username: "fleetmanager", email: "manager@fleetman.cm", firstName: "Paul", lastName: "Manager", role: ROLE_MANAGER },
  { keys: ["fleetdriver", "driver@fleetman.cm"], username: "fleetdriver", email: "driver@fleetman.cm", firstName: "André", lastName: "Mbarga", role: ROLE_DRIVER },
];

/** Compte local pour parcourir les vues sans appeler le backend. */
export function localPreviewUser(identifier: string): AuthUser | null {
  const key = identifier.trim().toLowerCase();
  const account = LOCAL_ACCOUNTS.find((item) => item.keys.includes(key));
  if (!account) return null;
  return {
    id: `local-${account.username}`,
    username: account.username,
    email: account.email,
    firstName: account.firstName,
    lastName: account.lastName,
    roles: [account.role],
  };
}

export function roleLabel(role: string): string {
  if (role === ROLE_ADMIN || role === ROLE_SUPER) return "Administrateur";
  if (role === ROLE_MANAGER) return "Gestionnaire";
  return "Chauffeur";
}
