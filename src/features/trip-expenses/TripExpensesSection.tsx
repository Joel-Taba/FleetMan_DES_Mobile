import { router } from "expo-router";
import { ReceiptText } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import { Text, View } from "react-native";
import { fetchTripExpenses } from "@/api/driver";
import type { ApiTrip, TripExpensesResponse } from "@/api/types";
import { Badge, Divider, GlassCard, PillButton, SectionHeader } from "@/components/ui";
import { useT } from "@/i18n";
import { formatDateTime, formatNumber } from "@/i18n/format";
import { expenseStatusLabel, expenseTone, expenseTypeLabel } from "@/features/declare/expenses";
import { colors, fonts, spacing, themedStyles } from "@/theme/tokens";
import { tripAcceptsExpenses } from "./rules";

type Trip = Pick<ApiTrip, "id" | "vehicleId" | "status" | "endDate" | "endTime" | "tripCode">;

/**
 * Frais du trajet (péages, stationnement, repas, hébergement, pleins…) et bouton « Déclarer un frais »
 * pré-rempli (trajet, véhicule) tant que le trajet roule ou est terminé depuis moins de 48 h.
 */
export function TripExpensesSection({ trip }: { trip: Trip }) {
  const { t } = useT();
  const [data, setData] = useState<TripExpensesResponse | null>(null);
  const started = trip.status !== "SCHEDULED" && trip.status !== "CANCELLED" && trip.status !== "MISSED";

  const load = useCallback(() => {
    if (!started) return;
    fetchTripExpenses(trip.id).then(setData, () => undefined);
  }, [trip.id, started]);
  useEffect(load, [load, trip.status]);

  if (!started) return null;
  const canDeclare = data ? data.canDeclare : tripAcceptsExpenses(trip);
  const expenses = data?.expenses ?? [];
  if (!canDeclare && expenses.length === 0) return null;

  function declare() {
    router.push({
      pathname: "/declare/expense",
      params: { tripId: trip.id, vehicleId: trip.vehicleId, tripCode: trip.tripCode ?? "" },
    });
  }

  return (
    <>
      <SectionHeader title={t("Frais du trajet")} />
      <GlassCard>
        {expenses.length === 0 ? (
          <Text style={styles.small}>{t("Aucun frais rattaché à ce trajet pour l'instant.")}</Text>
        ) : (
          <>
            {expenses.map((e, i) => (
              <View key={e.id}>
                {i > 0 ? <Divider /> : null}
                <View style={styles.row}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.title}>
                      {expenseTypeLabel(e.expenseType)} · {formatNumber(Number(e.amount))} XAF
                    </Text>
                    <Text style={styles.small} numberOfLines={2}>
                      {[formatDateTime(e.expenseDate), e.description, e.status === "REJECTED" ? e.rejectionReason : null]
                        .filter(Boolean)
                        .join(" · ")}
                    </Text>
                  </View>
                  <Badge label={expenseStatusLabel(e.status)} tone={expenseTone(e.status)} />
                </View>
              </View>
            ))}
            {data ? (
              <>
                <Divider />
                <Text style={styles.small}>
                  {t("Approuvé")} {formatNumber(data.totals.approved)} XAF · {t("En attente")} {formatNumber(data.totals.pending)} XAF
                  {data.totals.rejected > 0 ? ` · ${t("Rejeté")} ${formatNumber(data.totals.rejected)} XAF` : ""}
                </Text>
              </>
            ) : null}
          </>
        )}
        {canDeclare ? (
          <PillButton
            label={t("Déclarer un frais")}
            icon={ReceiptText}
            variant="glass"
            style={{ marginTop: spacing(3) }}
            onPress={declare}
          />
        ) : null}
        {canDeclare && data?.declarableUntil ? (
          <Text style={[styles.small, { marginTop: spacing(2) }]}>
            {t("Déclarables jusqu'au")} {formatDateTime(data.declarableUntil)}
          </Text>
        ) : null}
      </GlassCard>
    </>
  );
}

const styles = themedStyles(() => ({
  row: { flexDirection: "row", alignItems: "center", gap: spacing(3), paddingVertical: spacing(1) },
  title: { fontFamily: fonts.bodySemibold, fontSize: 14, color: colors.text },
  small: { fontFamily: fonts.body, fontSize: 12, color: colors.textSecondary },
}));
