import { Users } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { Badge, GlassCard } from "@/components/ui";
import { useT } from "@/i18n";
import { colors, fonts, spacing, themedStyles } from "@/theme/tokens";
import { fetchTripCrew, type CrewRole, type TripCrewMember } from "./api";
import { crewRoleLabel } from "./rules";

/** Équipage affiché dans la fiche du trajet ; rappelle le rôle du chauffeur connecté s'il est équipier. */
export function TripCrewCard({ tripId, myRole }: { tripId: string; myRole?: CrewRole | null }) {
  const { t } = useT();
  const [members, setMembers] = useState<TripCrewMember[]>([]);
  useEffect(() => {
    let alive = true;
    fetchTripCrew(tripId).then(
      (list) => alive && setMembers(list.filter((m) => !m.removedAt)),
      () => alive && setMembers([])
    );
    return () => {
      alive = false;
    };
  }, [tripId]);

  if (!myRole && members.length === 0) return null;
  return (
    <GlassCard>
      <View style={styles.head}>
        <Users size={18} color={colors.accentSoft} />
        <Text style={styles.title}>{t("Équipage")}</Text>
      </View>
      {myRole ? (
        <Text style={styles.note}>
          {t("Vous êtes")} {t(crewRoleLabel(myRole)).toLowerCase()}.{" "}
          {myRole === "CO_DRIVER"
            ? t("Vous pouvez servir les arrêts et partager la position ; le retour, la check-list et les frais restent au chauffeur principal.")
            : t("Vous suivez le trajet en lecture seule.")}
        </Text>
      ) : null}
      {members.map((m) => (
        <View key={m.id} style={styles.row}>
          <Text style={styles.name} numberOfLines={1}>
            {m.fullName}
            {m.driverId ? "" : ` · ${t("externe")}`}
          </Text>
          <Badge label={t(crewRoleLabel(m.role))} tone={m.role === "CO_DRIVER" ? "success" : "muted"} />
        </View>
      ))}
    </GlassCard>
  );
}

const styles = themedStyles(() => ({
  head: { flexDirection: "row", alignItems: "center", gap: spacing(2), marginBottom: spacing(2) },
  title: { fontFamily: fonts.display, fontSize: 16, color: colors.text },
  note: { fontFamily: fonts.body, fontSize: 13, color: colors.textMuted, marginBottom: spacing(2) },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing(2), paddingVertical: spacing(1.5) },
  name: { flex: 1, fontFamily: fonts.body, fontSize: 14, color: colors.text },
}));
