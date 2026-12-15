import { Stack } from "expo-router";

import { RoleGuard } from "@/components/desk/RoleGuard";

export default function ManagerStack() {
  return (
    <RoleGuard space="manager">
      <Stack screenOptions={{ headerShown: false, animation: "slide_from_right" }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="[page]" />
      </Stack>
    </RoleGuard>
  );
}
