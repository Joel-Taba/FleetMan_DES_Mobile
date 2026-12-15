import { useRouter, type Href } from "expo-router";
import { type ReactNode, useEffect } from "react";
import { ActivityIndicator, View } from "react-native";

import { useAuth } from "@/auth/AuthContext";
import { homeHref, isAdmin, ROLE_MANAGER } from "@/features/desk/roles";

export function RoleGuard({ space, children }: { space: "admin" | "manager"; children: ReactNode }) {
  const { user, ready } = useAuth();
  const router = useRouter();
  const allowed = !!user && (space === "admin" ? isAdmin(user.roles) : user.roles.includes(ROLE_MANAGER));

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (!allowed) router.replace((homeHref(user) ?? "/login") as Href);
  }, [ready, user, allowed, router]);

  if (!ready || !allowed) {
    return (
      <View style={{ flex: 1, backgroundColor: "#0B1326", alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color="#2AD4E0" />
      </View>
    );
  }
  return children;
}
