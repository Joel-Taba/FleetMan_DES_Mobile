import { router, useSegments, type Href } from "expo-router";
import {
  Bell,
  Car,
  Check,
  Globe,
  LayoutGrid,
  Moon,
  Search,
  Sun,
  Users,
  type LucideIcon,
} from "lucide-react-native";
import { type ReactNode, useSyncExternalStore } from "react";
import { Pressable, RefreshControl, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BACKEND_CONNECTED } from "@/api/client";
import { useAuth } from "@/auth/AuthContext";
import { isAdmin } from "@/features/desk/roles";
import { useT } from "@/i18n";
import { useColorScheme, setThemePreference } from "@/theme/scheme";

export type DeskSpace = "admin" | "manager";

const searchListeners = new Set<() => void>();
const offlineListeners = new Set<() => void>();
let searchQuery = "";
let notifEnabled = true;
const notifListeners = new Set<() => void>();
let retryTick = 0;

function emitSearch() {
  searchListeners.forEach((listener) => listener());
}

export function useDeskSearch(): string {
  return useSyncExternalStore(
    (listener) => {
      searchListeners.add(listener);
      return () => searchListeners.delete(listener);
    },
    () => searchQuery,
    () => searchQuery,
  );
}

export function setDeskSearch(value: string) {
  searchQuery = value;
  emitSearch();
}

export function useNotifEnabled(): boolean {
  return useSyncExternalStore(
    (listener) => {
      notifListeners.add(listener);
      return () => notifListeners.delete(listener);
    },
    () => notifEnabled,
    () => notifEnabled,
  );
}

export function setNotifEnabled(value: boolean) {
  notifEnabled = value;
  notifListeners.forEach((listener) => listener());
}

export function useDeskSpace(): DeskSpace {
  const segments = useSegments();
  return segments[0] === "(manager)" ? "manager" : "admin";
}

export function useDeskBase(): "/(admin)" | "/(manager)" {
  return useDeskSpace() === "manager" ? "/(manager)" : "/(admin)";
}

export function deskHref(path: string): Href {
  return path as Href;
}

export function useDeskPalette() {
  const scheme = useColorScheme();
  const dark = scheme === "dark";
  return {
    dark,
    bg: dark ? "#0B1326" : "#F4F7FB",
    card: dark ? "#151E33" : "#FFFFFF",
    cardBorder: dark ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.08)",
    text: dark ? "#F4F7FB" : "#0F172A",
    muted: dark ? "#8B9BB3" : "#64748B",
    cyan: "#2AD4E0",
    green: "#34D399",
    purple: "#A78BFA",
    amber: "#FBBF24",
    danger: "#F87171",
    input: dark ? "#0E1730" : "#FFFFFF",
    bar: dark ? "#0B1326" : "#FFFFFF",
  };
}

export function greeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return "Bonjour";
  if (hour < 18) return "Bon après-midi";
  return "Bonsoir";
}

export function useOffline() {
  const tick = useSyncExternalStore(
    (listener) => {
      offlineListeners.add(listener);
      return () => offlineListeners.delete(listener);
    },
    () => retryTick,
    () => retryTick,
  );
  return {
    offline: !BACKEND_CONNECTED,
    tick,
    retry: () => {
      retryTick += 1;
      offlineListeners.forEach((listener) => listener());
    },
  };
}

export function DeskHeader({ showSearch = true }: { showSearch?: boolean }) {
  const p = useDeskPalette();
  const { user } = useAuth();
  const { lang, setLang } = useT();
  const base = useDeskBase();
  const query = useDeskSearch();
  const letter = (user?.firstName || user?.username || "U").charAt(0).toUpperCase();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingBottom: 8 }}>
      {showSearch ? (
        <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1.5, borderColor: p.cyan, borderRadius: 22, paddingHorizontal: 12, height: 42, backgroundColor: p.input }}>
          <Search size={16} color={p.muted} />
          <TextInput
            value={query}
            onChangeText={setDeskSearch}
            placeholder="Rechercher..."
            placeholderTextColor={p.muted}
            style={{ flex: 1, color: p.text, fontSize: 14, paddingVertical: 0 }}
          />
        </View>
      ) : (
        <View style={{ flex: 1 }} />
      )}
      <Pressable onPress={() => setLang(lang === "fr" ? "en" : "fr")} hitSlop={6} style={{ alignItems: "center" }}>
        <Globe size={16} color={p.muted} />
        <Text style={{ color: p.muted, fontSize: 10, fontWeight: "700" }}>{lang === "en" ? "EN" : "FR"}</Text>
      </Pressable>
      <Pressable hitSlop={6} onPress={() => setThemePreference(p.dark ? "light" : "dark")}>
        {p.dark ? <Sun size={18} color={p.muted} /> : <Moon size={18} color={p.muted} />}
      </Pressable>
      <Pressable hitSlop={6} onPress={() => router.push(deskHref(`${base}/notifications`))}>
        <Bell size={18} color={p.muted} />
      </Pressable>
      <Pressable onPress={() => router.push(deskHref(`${base}/profile`))} style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, borderColor: p.cyan, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ color: p.cyan, fontWeight: "700" }}>{letter}</Text>
      </Pressable>
    </View>
  );
}

export function OfflineBanner() {
  const p = useDeskPalette();
  const { offline, retry } = useOffline();
  if (!offline) return null;
  return (
    <View style={{ marginHorizontal: 12, marginBottom: 8, borderRadius: 12, backgroundColor: "rgba(248,113,113,0.12)", borderWidth: 1, borderColor: "rgba(248,113,113,0.35)", padding: 10, flexDirection: "row", alignItems: "center", gap: 8 }}>
      <Text style={{ flex: 1, color: p.danger, fontSize: 13, fontWeight: "600" }}>Backend hors ligne</Text>
      <Pressable onPress={retry} style={{ backgroundColor: p.danger, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 }}>
        <Text style={{ color: "#1A0A0A", fontWeight: "700", fontSize: 12 }}>Réessayer</Text>
      </Pressable>
    </View>
  );
}

export function DeskScreen({ children, onRefresh, refreshing = false }: { children: ReactNode; onRefresh?: () => void; refreshing?: boolean }) {
  const p = useDeskPalette();
  const insets = useSafeAreaInsets();
  const { retry } = useOffline();
  return (
    <View style={{ flex: 1, backgroundColor: p.bg, paddingTop: insets.top + 8 }}>
      <DeskHeader />
      <OfflineBanner />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 110, gap: 12 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh ?? retry} tintColor={p.cyan} />}
      >
        {children}
      </ScrollView>
    </View>
  );
}

export function SectionTitle({ children }: { children: string }) {
  const p = useDeskPalette();
  return <Text style={{ color: p.text, fontSize: 16, fontWeight: "700" }}>{children}</Text>;
}

export function StatCard({ icon: Icon, tint, value, label }: { icon: LucideIcon; tint: string; value: string | number; label: string }) {
  const p = useDeskPalette();
  return (
    <View style={{ width: "48%", backgroundColor: p.card, borderRadius: 18, borderWidth: 1, borderColor: p.cardBorder, padding: 14, minHeight: 118, gap: 10 }}>
      <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: `${tint}22`, alignItems: "center", justifyContent: "center" }}>
        <Icon size={18} color={tint} />
      </View>
      <Text style={{ color: p.text, fontSize: 28, fontWeight: "700" }}>{value}</Text>
      <Text style={{ color: p.muted, fontSize: 13 }}>{label}</Text>
    </View>
  );
}

export function Panel({ children, onPress }: { children: ReactNode; onPress?: () => void }) {
  const p = useDeskPalette();
  const body = <View style={{ backgroundColor: p.card, borderRadius: 16, borderWidth: 1, borderColor: p.cardBorder, padding: 14, gap: 4 }}>{children}</View>;
  if (!onPress) return body;
  return <Pressable onPress={onPress}>{body}</Pressable>;
}

export function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const p = useDeskPalette();
  return (
    <Pressable onPress={onPress} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, backgroundColor: active ? p.cyan : p.card, borderWidth: 1, borderColor: active ? p.cyan : p.cardBorder }}>
      <Text style={{ color: active ? "#062028" : p.text, fontWeight: "600", fontSize: 12 }}>{label}</Text>
    </Pressable>
  );
}

export function ChipRow({ options, value, onChange }: { options: { value: string; label: string }[]; value: string; onChange: (value: string) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      {options.map((option) => (
        <Chip key={option.value || "all"} label={option.label} active={option.value === value} onPress={() => onChange(option.value)} />
      ))}
    </ScrollView>
  );
}

export function EmptyLine({ text }: { text: string }) {
  const p = useDeskPalette();
  return <Text style={{ color: p.muted, textAlign: "center", paddingVertical: 24 }}>{text}</Text>;
}

export function ActionButton({ label, onPress, tint }: { label: string; onPress: () => void; tint?: string }) {
  const p = useDeskPalette();
  return (
    <Pressable onPress={onPress} style={{ backgroundColor: p.card, borderRadius: 14, borderWidth: 1, borderColor: p.cardBorder, paddingVertical: 12, paddingHorizontal: 10, width: "48%" }}>
      <Text style={{ color: tint ?? p.cyan, fontWeight: "700", fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}

export function BackTitle({ title }: { title: string }) {
  const p = useDeskPalette();
  const base = useDeskBase();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace(deskHref(`${base}/(tabs)`)))}>
        <Text style={{ color: p.cyan, fontWeight: "700" }}>Retour</Text>
      </Pressable>
      <Text style={{ color: p.text, fontSize: 20, fontWeight: "700", flex: 1 }}>{title}</Text>
    </View>
  );
}

export const statIcons = { Car, Check, Users, LayoutGrid };
