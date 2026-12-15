import { router } from "expo-router";

import { useAuth } from "@/auth/AuthContext";
import { fullName, initials } from "@/features/desk/format";
import { roleLabel } from "@/features/desk/roles";
import { getColorScheme, setThemePreference } from "@/theme/scheme";
import type { LucideIcon } from "lucide-react-native";
import {
  Archive,
  BellOff,
  Calendar,
  Car,
  Check,
  ClipboardList,
  FileText,
  LogOut,
  Map,
  Moon,
  Network,
  Plus,
  Send,
  Server,
  Sun,
  Trash2,
  Wallet,
  X,
} from "lucide-react-native";
import { type ReactNode } from "react";
import { ActivityIndicator, Modal, Pressable, RefreshControl, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, radius } from "@/theme/tokens";

export function useDesk() {
  return {
    background: colors.bgBottom,
    card: colors.glassStrong,
    cardForeground: colors.text,
    muted: colors.textMuted,
    primary: colors.accent,
    border: colors.glassBorder,
    destructive: colors.danger,
    success: colors.success,
    warning: colors.warning,
  };
}

const TONES: Record<string, "success" | "warning" | "danger" | "info"> = {
  AVAILABLE: "success",
  ACTIVE: "success",
  COMPLETED: "success",
  APPROVED: "success",
  ON_TRIP: "info",
  DEPARTED: "info",
  SCHEDULED: "info",
  PENDING: "warning",
  RETURNING: "warning",
  MAINTENANCE: "warning",
  INACTIVE: "danger",
  CANCELLED: "danger",
  REJECTED: "danger",
  OPEN: "danger",
  EXCEEDED: "danger",
};

export function Badge({ label }: { label: string }) {
  const tone = TONES[label.toUpperCase()] ?? "info";
  const color = tone === "success" ? colors.success : tone === "warning" ? colors.warning : tone === "danger" ? colors.danger : colors.accent;
  return (
    <View style={{ alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, borderWidth: 1, backgroundColor: `${color}22`, borderColor: `${color}55` }}>
      <Text style={{ color, fontSize: 11, fontWeight: "700" }} numberOfLines={1}>{label}</Text>
    </View>
  );
}

export function Avatar({ label, size = 44 }: { uri?: string | null; label: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.track, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ color: colors.accent, fontWeight: "700" }}>{label}</Text>
    </View>
  );
}

export function Card({ children, onPress, onLongPress }: { children: ReactNode; onPress?: () => void; onLongPress?: () => void }) {
  const body = <View style={{ backgroundColor: colors.glassStrong, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.glassBorder, padding: 14 }}>{children}</View>;
  if (!onPress && !onLongPress) return body;
  return <Pressable onPress={onPress} onLongPress={onLongPress}>{body}</Pressable>;
}

export function Input({ label, value, onChangeText, ...rest }: { label?: string; value: string; onChangeText: (value: string) => void; autoCapitalize?: "none" | "characters" | "words"; keyboardType?: "default" | "email-address" | "phone-pad" | "numeric"; multiline?: boolean; placeholder?: string }) {
  return (
    <View style={{ gap: 6, marginBottom: 12 }}>
      {label ? <Text style={{ color: colors.textSecondary, fontSize: 13, fontWeight: "600" }}>{label}</Text> : null}
      <TextInput value={value} onChangeText={onChangeText} placeholderTextColor={colors.textMuted} style={{ minHeight: rest.multiline ? 80 : 46, borderRadius: radius.md, borderWidth: 1, borderColor: colors.glassBorder, backgroundColor: colors.inputBg, color: colors.text, paddingHorizontal: 12, paddingVertical: 10, textAlignVertical: rest.multiline ? "top" : "center" }} {...rest} />
    </View>
  );
}

export function Button({ title, onPress, loading, variant = "primary" }: { title: string; onPress: () => void; loading?: boolean; icon?: string; variant?: "primary" | "outline" | "destructive" }) {
  const bg = variant === "primary" ? colors.accent : variant === "destructive" ? colors.danger : "transparent";
  const fg = variant === "outline" ? colors.accent : "#fff";
  return (
    <Pressable onPress={onPress} disabled={loading} style={{ minHeight: 46, borderRadius: radius.pill, backgroundColor: bg, borderWidth: variant === "outline" ? 1 : 0, borderColor: colors.accent, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 }}>
      {loading ? <ActivityIndicator color={fg} /> : <Text style={{ color: fg, fontWeight: "700" }}>{title}</Text>}
    </Pressable>
  );
}

export function LoadingView() {
  return <View style={{ padding: 32, alignItems: "center" }}><ActivityIndicator color={colors.accent} /></View>;
}

export function ErrorView({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={{ padding: 24, gap: 12, alignItems: "center" }}>
      <Text style={{ color: colors.danger, textAlign: "center" }}>{message}</Text>
      {onRetry ? <Button title="Réessayer" onPress={onRetry} variant="outline" /> : null}
    </View>
  );
}

export function EmptyView({ message, actionLabel, onAction }: { message: string; icon?: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <View style={{ padding: 32, gap: 12, alignItems: "center" }}>
      <Text style={{ color: colors.textMuted, textAlign: "center" }}>{message}</Text>
      {actionLabel && onAction ? <Button title={actionLabel} onPress={onAction} variant="outline" /> : null}
    </View>
  );
}

export function ScreenContainer({ children, refreshing, onRefresh }: { children: ReactNode; refreshing?: boolean; onRefresh?: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bgBottom }}
      contentContainerStyle={{ padding: 16, paddingTop: insets.top + 12, paddingBottom: 110, gap: 12 }}
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.accent} /> : undefined}
    >
      {children}
    </ScrollView>
  );
}

export function DashboardHeader({ subtitle }: { subtitle?: string }) {
  const { user, logout } = useAuth();
  const dark = getColorScheme() === "dark";
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
      <Avatar label={initials(user?.firstName, user?.lastName)} size={48} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.textMuted, fontSize: 12 }}>{subtitle ?? roleLabel(user?.roles[0] ?? "")}</Text>
        <Text style={{ color: colors.text, fontSize: 20, fontWeight: "700" }} numberOfLines={1}>{fullName(user?.firstName, user?.lastName)}</Text>
      </View>
      <Pressable hitSlop={8} onPress={() => setThemePreference(dark ? "light" : "dark")}>{dark ? <Sun color={colors.text} /> : <Moon color={colors.text} />}</Pressable>
      <Pressable hitSlop={8} onPress={() => void logout().then(() => router.replace("/login"))}><LogOut color={colors.danger} /></Pressable>
    </View>
  );
}

export function PageHeader({ title, subtitle, onAction }: { title: string; subtitle?: string; actionIcon?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 8 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.text, fontSize: 24, fontWeight: "700" }}>{title}</Text>
        {subtitle ? <Text style={{ color: colors.textMuted, marginTop: 2 }}>{subtitle}</Text> : null}
      </View>
      {onAction ? <Pressable onPress={onAction} hitSlop={8}><Plus color={colors.accent} /></Pressable> : null}
    </View>
  );
}

export function SubScreenHeader({ title, onAction }: { title: string; actionIcon?: string; onAction?: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 8, flexDirection: "row", alignItems: "center" }}>
      <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/(manager)/more" as never))} hitSlop={8}>
        <Text style={{ color: colors.accent, fontWeight: "700", fontSize: 16 }}>Retour</Text>
      </Pressable>
      <Text style={{ flex: 1, textAlign: "center", color: colors.text, fontSize: 18, fontWeight: "700" }}>{title}</Text>
      {onAction ? <Pressable onPress={onAction} hitSlop={8}><Plus color={colors.accent} /></Pressable> : <View style={{ width: 48 }} />}
    </View>
  );
}

export function StatCard({ label, value, tint }: { label: string; value: string | number; icon?: string; tint?: string }) {
  return (
    <View style={{ width: "47%", backgroundColor: colors.glassStrong, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.glassBorder, padding: 14, gap: 6 }}>
      <Text style={{ color: tint ?? colors.accent, fontSize: 22, fontWeight: "700" }}>{value}</Text>
      <Text style={{ color: colors.textSecondary, fontSize: 13 }}>{label}</Text>
    </View>
  );
}

export function ChipSelector({ options, value, onChange }: { options: { value: string; label: string }[]; value: string; onChange: (value: string) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 8 }}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable key={option.value || "all"} onPress={() => onChange(option.value)} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: active ? colors.accent : colors.track }}>
            <Text style={{ color: active ? "#fff" : colors.text, fontWeight: "600", fontSize: 13 }}>{option.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function FormModal({ visible, title, onClose, onSubmit, loading, children }: { visible: boolean; title: string; onClose: () => void; onSubmit: () => void; loading?: boolean; children: ReactNode }) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: colors.overlay }}>
        <View style={{ maxHeight: "88%", backgroundColor: colors.bgBottom, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, gap: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Text style={{ flex: 1, color: colors.text, fontSize: 18, fontWeight: "700" }}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={8}><X color={colors.text} /></Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled">{children}</ScrollView>
          <Button title="Enregistrer" onPress={onSubmit} loading={loading} />
        </View>
      </View>
    </Modal>
  );
}

export function SafeScreen({ children }: { children: ReactNode }) {
  return <View style={{ flex: 1, backgroundColor: colors.bgBottom }}>{children}</View>;
}

export const deskIcons = { Archive, BellOff, Calendar, Car, Check, ClipboardList, FileText, LogOut, Map, Moon, Network, Plus, Send, Server, Sun, Trash2, Wallet };
export type { LucideIcon };
