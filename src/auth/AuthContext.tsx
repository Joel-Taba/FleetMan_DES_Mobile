import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { fetchMyAccount } from "@/api/account";
import { ApiError, BACKEND_CONNECTED, apiFetch, hydrateApiUrl, startSessionKeepAlive } from "@/api/client";
import { acceptedRoles, localPreviewUser } from "@/features/desk/roles";
import { clearQueryCache } from "@/hooks/queryCache";
import { tr } from "@/i18n/core";

import {
  clearSession,
  getSession,
  loadSession,
  mapAuthUser,
  onSessionUserChange,
  saveSession,
  updateSessionUser,
} from "./session";
import type { AuthPayload, AuthUser } from "./types";

export type { AuthUser } from "./types";
export { getAccessToken } from "./session";

type AuthValue = {
  user: AuthUser | null;
  ready: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (patch: Partial<AuthUser>) => void;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  // Every session change (login, refresh, profile update, invalidation) updates the user.
  useEffect(() => onSessionUserChange(setUser), []);

  // Silent renewal of the access token while a driver is logged in (timer + app foreground).
  const loggedIn = !!user;
  useEffect(() => (loggedIn ? startSessionKeepAlive() : undefined), [loggedIn]);

  useEffect(() => {
    let active = true;
    (async () => {
      await hydrateApiUrl();
      const restored = await loadSession();
      if (!active) return;
      const roles = restored ? acceptedRoles(restored.user.roles) : [];
      if (restored && (restored.accessToken.startsWith("demo-") || !roles.length)) {
        await clearSession();
      } else if (restored) {
        setUser({ ...restored.user, roles });
        if (!BACKEND_CONNECTED || restored.accessToken.startsWith("local-preview")) {
          setReady(true);
          return;
        }
        // Silent refresh of the profile; offline or failing calls keep the stored user.
        fetchMyAccount()
          .then((account) => {
            if (!account || !getSession()) return;
            const fresh = mapAuthUser(account);
            updateSessionUser({ ...fresh, roles: fresh.roles.length ? fresh.roles : restored.user.roles });
          })
          .catch(() => undefined);
      }
      setReady(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (identifier: string, password: string) => {
    if (!BACKEND_CONNECTED) {
      const user = localPreviewUser(identifier);
      if (!user || !password) {
        throw new ApiError(tr("Utilisez fleetadmin, fleetmanager ou fleetdriver."), 400, "LOCAL_ACCOUNT");
      }
      await saveSession({ accessToken: "local-preview", refreshToken: "", user });
      return;
    }
    const data = await apiFetch<AuthPayload>("/api/v1/auth/login", {
      method: "POST",
      body: { identifier: identifier.trim(), password },
      auth: false,
    });
    if (!data?.accessToken || !data.user) {
      throw new ApiError(tr("Réponse inattendue du serveur."), 500);
    }
    const mapped = mapAuthUser(data.user);
    const roles = acceptedRoles(mapped.roles);
    if (!roles.length) {
      throw new ApiError(tr("Ce compte n'a pas accès à l'application mobile."), 403, "ROLE_UNSUPPORTED");
    }
    await saveSession({
      accessToken: data.accessToken,
      refreshToken: data.refreshToken ?? "",
      user: { ...mapped, roles },
    });
  }, []);

  const logout = useCallback(async () => {
    const userId = getSession()?.user.id;
    await clearSession();
    await clearQueryCache(userId);
  }, []);

  const updateUser = useCallback((patch: Partial<AuthUser>) => {
    updateSessionUser(patch);
  }, []);

  const value = useMemo<AuthValue>(
    () => ({ user, ready, login, logout, updateUser }),
    [user, ready, login, logout, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside <AuthProvider>");
  return value;
}
