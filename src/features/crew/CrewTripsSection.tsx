import { router } from "expo-router";
import { Users } from "lucide-react-native";
import { Text, View } from "react-native";
import { Badge, GlassCard, SectionHeader } from "@/components/ui";
import { useT } from "@/i18n";
import { formatDate } from "@/i18n/format";
import { hhmm, tripDestination, tripStatusLabel, tripStatusTone } from "@/features/driver/rules";
import { colors, fonts, monoFont, spacing, themedStyles } from "@/theme/tokens";
import type { CrewTrip } from "./api";
import { useMyCrewTrips } from "./hooks";
import { crewRoleLabel, splitCrewTrips } from "./rules";

function CrewTripRow({ entry }: { entry: CrewTrip }) {
  const { t } = useT();
  const { trip } = entry;
  const live = trip.status === "DEPARTED" || trip.status === "ARRIVED";
  return (
    <GlassCard onPress={() => (live ? router.push("/trip/active") : router.push({ pathname: "/trip/[id]", params: { id: trip.id } }))}>
      <View style={styles.row}>
        <Users size={20} color={colors.accentSoft} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.code}>{trip.tripCode ?? trip.id.slice(0, 8)}{trip.vehiclePlate ? ` · ${trip.vehiclePlate}` : ""}</Text>
          <Text style={styles.title} numberOfLines={1}>{tripDestination(trip) ?? trip.missionObject ?? t("Tournée")}</Text>
          <Text style={styles.sub}>{formatDate(trip.startDate)} · {hhmm(trip.startTime)}</Text>
        </View>
        <View style={{ alignItems: "flex-end", gap: spacing(2) }}>
          <Badge label={t(crewRoleLabel(entry.role))} tone={entry.role === "CO_DRIVER" ? "success" : "muted"} />
          <Badge label={tripStatusLabel(trip.status)} tone={tripStatusTone(trip.status)} />
        </View>
      </View>
    </GlassCard>
  );
}

/** Trajets où le chauffeur est équipier (second chauffeur ou assistant) : en cours, à venir, terminés. */
export function CrewTripsSection() {
  const { t } = useT();
  const { data } = useMyCrewTrips();
  const { active, upcoming, past } = splitCrewTrips(data);
  if (active.length + upcoming.length + past.length === 0) return null;
  return (
    <View style={{ gap: spacing(3) }}>
      <SectionHeader title={t("En équipage")} />
      {[...active, ...upcoming, ...past.slice(0, 20)].map((c) => (
        <CrewTripRow key={c.memberId} entry={c} />
      ))}
    </View>
  );
}

const styles = themedStyles(() => ({
  row: { flexDirection: "row", alignItems: "center", gap: spacing(3) },
  code: { fontFamily: monoFont, fontSize: 12, color: colors.accentSoft },
  title: { fontFamily: fonts.display, fontSize: 15, color: colors.text },
  sub: { fontFamily: fonts.body, fontSize: 12, color: colors.textMuted, marginTop: 2 },
}));
