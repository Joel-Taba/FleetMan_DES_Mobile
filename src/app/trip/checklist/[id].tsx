import { router, useLocalSearchParams } from "expo-router";
import { Check, CircleCheck, CircleSlash, TriangleAlert } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { isQueued } from "@/api/client";
import { uploadFile, type PickedFile } from "@/api/driver";
import { AppHeader, GlassCard, LoadingState, PillButton, Screen, TextField } from "@/components/ui";
import { useOnline } from "@/hooks/useOnline";
import { useT } from "@/i18n";
import { formatDateTime } from "@/i18n/format";
import { ChoiceChips } from "@/features/common/ChoiceChips";
import { InlineMessage } from "@/features/common/InlineMessage";
import { PhotoPickerRow } from "@/features/common/PhotoPickerRow";
import { errorMessage, validatePicked } from "@/features/common/media";
import { queuedMessage } from "@/features/offline/hooks";
import { fetchTripChecklist, submitTripChecklist } from "@/features/checklist/api";
import {
  checklistItemsFor,
  emptyAnswers,
  evaluateChecklist,
  type ChecklistAnswer,
  type ChecklistItemStatus,
  type ChecklistSeverity,
  type TripChecklistView,
} from "@/features/checklist/rules";
import { colors, fonts, radius, spacing, tint, themedStyles } from "@/theme/tokens";

/** Heure locale au format du serveur (LocalDateTime, sans fuseau). */
function localNow(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

type Local = ChecklistAnswer & { preview?: string | null };

/**
 * Check-list avant départ (chauffeur) : un écran, un point par carte, gros boutons OK / Défaut /
 * Sans objet ; un défaut se décrit, un défaut grave se photographie et bloque le départ jusqu'à la
 * décision du gestionnaire. Hors ligne, la check-list attend dans la file d'envoi.
 */
/** Points de ce trajet : liste envoyée par le serveur, sinon déduite du type du véhicule. */
function itemsOf(view: TripChecklistView | null) {
  if (view?.expectedItems?.length) return view.expectedItems;
  return checklistItemsFor(view?.vehicleTypeCode, Boolean(view?.tripTrailerId));
}

export default function TripChecklistScreen() {
  const { t } = useT();
  const online = useOnline();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [view, setView] = useState<TripChecklistView | null>(null);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState<Local[]>(emptyAnswers());
  const [uploading, setUploading] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ queued: boolean; view: TripChecklistView | null } | null>(null);

  useEffect(() => {
    if (!id) return;
    fetchTripChecklist(id)
      .then((v) => {
        setView(v);
        // Points selon le type du véhicule (moto, bus, poids lourd…) et la remorque attelée.
        const list = itemsOf(v);
        const prev = v.checklist && v.checklist.valid ? v.checklist.items : null;
        if (!prev) setAnswers(emptyAnswers(list));
        if (prev) {
          setAnswers(
            list.map((i) => {
              const a = prev.find((x) => x.itemCode === i.code);
              return a
                ? { itemCode: i.code, status: a.status, severity: a.severity ?? null, comment: a.comment ?? "", photoUrl: a.photoUrl ?? null }
                : { itemCode: i.code, status: "OK" as const, severity: null, comment: "", photoUrl: null };
            })
          );
        }
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [id]);

  const checkItems = itemsOf(view);
  const header = <AppHeader title={t("Check-list avant départ")} onBack={() => router.back()} />;

  function patch(code: string, change: Partial<Local>) {
    setAnswers((prev) => prev.map((a) => (a.itemCode === code ? { ...a, ...change } : a)));
  }

  async function attach(code: string, file: PickedFile) {
    const invalid = validatePicked(file);
    if (invalid) return setError(invalid);
    setError(null);
    setUploading(code);
    try {
      const uploaded = await uploadFile(file, "trip-checklist");
      patch(code, { photoUrl: uploaded.fileUrl, preview: file.uri });
    } catch (err) {
      setError(errorMessage(err, "Envoi de la photo impossible : vérifiez la connexion."));
    } finally {
      setUploading(null);
    }
  }

  async function submit() {
    if (!id) return;
    setError(null);
    const evaluation = evaluateChecklist(answers, checkItems);
    if ("error" in evaluation) return setError(t(evaluation.error));
    setSubmitting(true);
    try {
      const items: ChecklistAnswer[] = answers.map((a) => ({
        itemCode: a.itemCode,
        status: a.status,
        severity: a.status === "DEFECT" ? a.severity : null,
        comment: a.comment?.trim() || null,
        photoUrl: a.photoUrl || null,
      }));
      const result = await submitTripChecklist(id, items, localNow());
      setDone(isQueued(result) ? { queued: true, view: null } : { queued: false, view: result });
    } catch (err) {
      setError(errorMessage(err, "Envoi impossible."));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <Screen header={header}>
        <LoadingState />
      </Screen>
    );
  }

  if (done) {
    const state = done.view?.state;
    return (
      <Screen header={header}>
        <View style={styles.done}>
          <View style={styles.doneIcon}>
            <Check size={40} color={colors.success} />
          </View>
          <Text style={styles.doneTitle}>{done.queued ? t("Check-list enregistrée hors ligne") : t("Check-list envoyée")}</Text>
          <Text style={styles.doneText}>
            {done.queued
              ? queuedMessage()
              : state === "MAJOR_PENDING"
                ? t("Défaut grave signalé : départ bloqué jusqu'à la décision du gestionnaire.")
                : state === "MINOR_DEFECTS"
                  ? t("Défauts mineurs signalés au gestionnaire. Le départ reste possible.")
                  : t("Véhicule conforme : le départ est possible.")}
          </Text>
          <View style={{ alignSelf: "stretch", marginTop: spacing(4) }}>
            <PillButton label={t("Retour au trajet")} variant="glass" onPress={() => router.back()} />
          </View>
        </View>
      </Screen>
    );
  }

  const tooEarly = view != null && !view.canFill && view.tripStatus === "SCHEDULED";
  const closed = view != null && view.tripStatus !== "SCHEDULED";

  return (
    <Screen header={header}>
      <View style={styles.stack}>
        {!online ? <InlineMessage tone="warning" text={t("Hors ligne : la check-list sera envoyée au retour du réseau. Un défaut grave exige une photo, donc le réseau.")} /> : null}
        {tooEarly ? (
          <InlineMessage tone="info" text={`${t("Ouverture 12 h avant le départ, le")} ${formatDateTime(view!.opensAt)}.`} />
        ) : null}
        {closed ? <InlineMessage tone="info" text={t("Le trajet est parti : la check-list n'est plus modifiable.")} /> : null}
        <Text style={styles.intro}>{t("Contrôlez chaque point avant de partir. Un défaut se décrit ; un défaut grave se photographie et bloque le départ jusqu'à la décision du gestionnaire.")}</Text>

        {checkItems.map((item, index) => {
          const a = answers.find((x) => x.itemCode === item.code);
          if (!a) return null;
          const firstTrailerItem = item.target === "TRAILER" && checkItems[index - 1]?.target !== "TRAILER";
          const choices: { status: ChecklistItemStatus; label: string; icon: typeof CircleCheck; color: string }[] = [
            { status: "OK", label: t("OK"), icon: CircleCheck, color: colors.success },
            { status: "DEFECT", label: t("Défaut"), icon: TriangleAlert, color: colors.danger },
            ...(item.notApplicableAllowed ? [{ status: "NOT_APPLICABLE" as const, label: t("Sans objet"), icon: CircleSlash, color: colors.textSecondary }] : []),
          ];
          return (
            <GlassCard key={item.code}>
              {firstTrailerItem ? <Text style={styles.section}>{t("Remorque attelée")}</Text> : null}
              <Text style={styles.itemTitle}>{t(item.label)}</Text>
              <View style={styles.choiceRow}>
                {choices.map((ch) => {
                  const active = a.status === ch.status;
                  const Icon = ch.icon;
                  return (
                    <Pressable
                      key={ch.status}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={`${t(item.label)} : ${ch.label}`}
                      onPress={() => patch(item.code, { status: ch.status, severity: ch.status === "DEFECT" ? a.severity ?? "MINOR" : null })}
                      style={({ pressed }) => [
                        styles.choice,
                        active && { backgroundColor: tint(ch.color, 0.22), borderColor: ch.color },
                        pressed && { opacity: 0.75 },
                      ]}
                    >
                      <Icon size={22} color={active ? ch.color : colors.textMuted} />
                      <Text style={[styles.choiceText, active && { color: colors.text }]}>{ch.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
              {a.status === "DEFECT" ? (
                <View style={styles.defect}>
                  <ChoiceChips<ChecklistSeverity>
                    label={t("Gravité")}
                    options={[
                      { value: "MINOR", label: t("Mineur") },
                      { value: "MAJOR", label: t("Grave") },
                    ]}
                    value={a.severity ?? "MINOR"}
                    tone={a.severity === "MAJOR" ? "danger" : "warning"}
                    onChange={(v) => patch(item.code, { severity: v })}
                  />
                  <TextField
                    label={t("Description du défaut")}
                    value={a.comment ?? ""}
                    multiline
                    placeholder={t("Décrivez le défaut")}
                    onChangeText={(v) => patch(item.code, { comment: v })}
                  />
                  <PhotoPickerRow
                    label={a.severity === "MAJOR" ? t("Photo (obligatoire pour un défaut grave)") : t("Photo (facultative)")}
                    preview={a.preview ?? null}
                    busy={uploading === item.code}
                    onPicked={(file) => void attach(item.code, file)}
                    onClear={() => patch(item.code, { photoUrl: null, preview: null })}
                    onError={setError}
                  />
                  {a.photoUrl && !a.preview ? <Text style={styles.small}>{t("Photo déjà jointe.")}</Text> : null}
                </View>
              ) : null}
            </GlassCard>
          );
        })}

        <InlineMessage text={error} />
        <PillButton
          label={t("Envoyer la check-list")}
          icon={Check}
          size="lg"
          loading={submitting}
          disabled={submitting || uploading !== null || tooEarly || closed}
          onPress={() => void submit()}
        />
      </View>
    </Screen>
  );
}

const styles = themedStyles(() => ({
  stack: { gap: spacing(4) },
  intro: { fontFamily: fonts.body, fontSize: 13, color: colors.textSecondary },
  itemTitle: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.text },
  section: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.accent, textTransform: "uppercase", marginBottom: spacing(2) },
  choiceRow: { flexDirection: "row", gap: spacing(2), marginTop: spacing(3) },
  choice: {
    flex: 1,
    minHeight: 56,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  choiceText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.textSecondary },
  defect: { gap: spacing(3), marginTop: spacing(3) },
  small: { fontFamily: fonts.body, fontSize: 12, color: colors.textMuted },
  done: { alignItems: "center", gap: spacing(3), paddingTop: spacing(10) },
  doneIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: tint(colors.success, 0.15),
  },
  doneTitle: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.text, textAlign: "center" },
  doneText: { fontFamily: fonts.body, fontSize: 14, color: colors.textSecondary, textAlign: "center" },
}));
