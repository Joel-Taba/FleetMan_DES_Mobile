import { router, useFocusEffect } from "expo-router";
import { ClipboardCheck } from "lucide-react-native";
import { useCallback, useState } from "react";
import { Text, View } from "react-native";
import { Badge, GlassCard, PillButton } from "@/components/ui";
import { InlineMessage } from "@/features/common/InlineMessage";
import { usePendingActions } from "@/features/offline/hooks";
import { useT } from "@/i18n";
import { formatDateTime } from "@/i18n/format";
import { colors, fonts, spacing, themedStyles } from "@/theme/tokens";
import { fetchTripChecklist } from "./api";
import { CHECKLIST_STATE_LABELS, checklistStateVariant, type TripChecklistView } from "./rules";

/** État de la check-list avant départ d'un trajet à venir, et accès au formulaire. */
export function ChecklistSummaryCard({ tripId }: { tripId: string }) {
  const { t } = useT();
  const [view, setView] = useState<TripChecklistView | null>(null);
  const pending = usePendingActions("checklist", `/api/v1/trips/${tripId}/checklist`);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      fetchTripChecklist(tripId).then(
        (v) => alive && setView(v),
        () => undefined
      );
      return () => {
        alive = false;
      };
    }, [tripId])
  );

  if (!view) return null;
  const c = view.checklist;
  const defects = c?.items.filter((i) => i.status === "DEFECT").length ?? 0;

  return (
    <GlassCard>
      <View style={styles.head}>
        <View style={styles.title}>
          <ClipboardCheck size={18} color={colors.accentSoft} />
          <Text style={styles.titleText}>{t("Check-list avant départ")}</Text>
        </View>
        <Badge label={t(CHECKLIST_STATE_LABELS[view.state])} tone={checklistStateVariant(view.state)} />
      </View>
      <View style={styles.body}>
        {pending.length > 0 ? <InlineMessage tone="info" text={t("Check-list enregistrée hors ligne : envoi automatique au retour du réseau.")} /> : null}
        {c ? (
          <Text style={styles.small}>
            {c.filledByRole === "DRIVER" ? t("Remplie par vous") : t("Saisie par le gestionnaire")} · {formatDateTime(c.filledAt)}
            {defects > 0 ? ` · ${defects} ${t("défaut(s)")}` : ""}
          </Text>
        ) : null}
        {c?.decision ? (
          <Text style={styles.small}>
            {c.decision === "AUTHORIZED" ? t("Le gestionnaire autorise le départ.") : t("Le gestionnaire a immobilisé le véhicule : un autre véhicule vous sera attribué.")}
            {c.decisionReason ? ` ${t("Motif")} : ${c.decisionReason}` : ""}
          </Text>
        ) : null}
        {view.state === "MAJOR_PENDING" ? <InlineMessage tone="warning" text={t("Défaut grave signalé : départ bloqué jusqu'à la décision du gestionnaire.")} /> : null}
        {view.waiver ? <Text style={styles.small}>{t("Le gestionnaire autorise le départ sans check-list.")}</Text> : null}
        {!view.canFill && view.tripStatus === "SCHEDULED" && !c ? (
          <Text style={styles.small}>
            {t("Ouverture 12 h avant le départ, le")} {formatDateTime(view.opensAt)}.
          </Text>
        ) : null}
        {view.canFill ? (
          <PillButton
            label={c && c.valid ? t("Refaire la check-list") : t("Remplir la check-list")}
            icon={ClipboardCheck}
            iconPosition="left"
            variant={c && c.valid ? "glass" : "primary"}
            onPress={() => router.push(`/trip/checklist/${tripId}`)}
          />
        ) : null}
      </View>
    </GlassCard>
  );
}

const styles = themedStyles(() => ({
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing(2) },
  title: { flexDirection: "row", alignItems: "center", gap: spacing(2), flexShrink: 1 },
  titleText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.text },
  body: { gap: spacing(3), marginTop: spacing(3) },
  small: { fontFamily: fonts.body, fontSize: 13, color: colors.textSecondary },
}));
