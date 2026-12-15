import type { BottomTabBarProps } from "expo-router/js-tabs";
import type { LucideIcon } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useDeskPalette } from "@/features/desk/shell";

export function DeskTabBar({ state, navigateToTab, tabs }: BottomTabBarProps & { tabs: Record<string, { label: string; icon: LucideIcon }> }) {
  const insets = useSafeAreaInsets();
  const p = useDeskPalette();
  return (
    <View style={{ flexDirection: "row", backgroundColor: p.bar, borderTopWidth: 1, borderTopColor: p.cardBorder, paddingTop: 8, paddingBottom: 8 + insets.bottom }}>
      {state.routes.map((route, index) => {
        const spec = tabs[route.name];
        if (!spec) return null;
        const active = state.index === index;
        const color = active ? p.cyan : p.muted;
        const Icon = spec.icon;
        return (
          <Pressable key={route.key} onPress={() => navigateToTab(route.key)} style={{ flex: 1, alignItems: "center", gap: 2 }}>
            <Icon size={20} color={color} />
            <Text style={{ color, fontSize: 11, fontWeight: "600" }}>{spec.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
