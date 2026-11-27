import { CheckCircle2, Clock, Flag, MessageSquareWarning } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { isQueued } from "@/api/client";
import { declareTripReturn, fetchTripClosure } from "@/api/closure";
import { uploadFile, type PickedFile } from "@/api/driver";
import type { ApiTrip } from "@/api/types";
import { Badge, GlassCard, PillButton, Stepper, TextField } from "@/components/ui";
import { useT } from "@/i18n";
import { formatNumber } from "@/i18n/format";
import { colors, fonts, spacing, themedStyles } from "@/theme/tokens";
import { InlineMessage } from "../common/InlineMessage";
import { PhotoPickerRow } from "../common/PhotoPickerRow";
import { currentCoords, errorMessage, validatePicked } from "../common/media";
import { localIsoNow } from "../driver/rules";
import {
  buildDeclareBody,
  canDeclareReturn,
  declarationStatusLabel,
  validateReturnForm,
  type ReturnForm,
  type TripClosure,
} from "./returnRules";

const EMPTY: ReturnForm = { km: "", fuel: "", location: "", notes: "", photoUrl: null, returns: {} };

/**
 * Clôture en deux temps, côté chauffeur : « Déclarer mon retour » (index km et carburant, photo du
 * tableau de bord obligatoire, quantités rapportées, remarques), puis attente de la validation du
 * gestionnaire ; s'il demande une correction, son motif est affiché et le chauffeur redéclare.
 */
export function ReturnDeclarationCard({
  trip,
  tankCapacity,
  onDeclared,
}: {
  trip: ApiTrip;
  tankCapacity?: number | null;
  onDeclared?: () => void;
}) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<ReturnForm>(EMPTY);
  const [returnedAt, setReturnedAt] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [queued, setQueued] = useState(false);

  const tripId = trip.id;
  const status = trip.status;
  const [loaded, setLoaded] = useState<TripClosure | null>(null);
  useEffect(() => {
    if (status !== "RETURN_DECLARED") return;
    let alive = true;
    fetchTripClosure(tripId).then(
      (c) => alive && setLoaded(c),
      () => alive && setLoaded(null)
    );
    return () => {
      alive = false;
    };
  }, [tripId, status]);
  // L'état de clôture ne vaut que pour un retour déclaré de CE trajet (sinon : trajet encore en cours).
  const closure = status === "RETURN_DECLARED" && loaded?.tripId === tripId ? loaded : null;

  const lines = (trip.details ?? []).filter((d) => d.id);
  const current = closure?.current ?? null;
  const redeclaration = status === "RETURN_DECLARED";

  function start() {
    // Heure de retour : celle où le chauffeur commence sa déclaration (envoi éventuellement différé hors ligne).
    setReturnedAt(localIsoNow());
    setForm({
      ...EMPTY,
      km: current ? String(current.returnKmIndex) : "",
      fuel: current ? String(current.returnFuelIndex) : "",
      location: current?.returnLocation ?? trip.departureLocation ?? "",
    });
    setPreview(null);
    setMsg(null);
    setOpen(true);
  }

  async function pickPhoto(file: PickedFile) {
    const problem = validatePicked(file);
    if (problem) return setMsg({ ok: false, text: problem });
    setPhotoBusy(true);
    setMsg(null);
    try {
      const uploaded = await uploadFile(file, "trip-return");
      setForm((f) => ({ ...f, photoUrl: uploaded.fileUrl }));
      setPreview(file.uri);
    } catch (err) {
      setMsg({ ok: false, text: errorMessage(err, t("Échec de l'upload photo.")) });
    } finally {
      setPhotoBusy(false);
    }
  }

  async function submit() {
    const problem = validateReturnForm(form, { departureKm: trip.departureKmIndex, tankCapacity, redeclaration });
    if (problem) return setMsg({ ok: false, text: t(problem) });
    setBusy(true);
    setMsg(null);
    try {
      const coords = await currentCoords().catch(() => null);
      const result = await declareTripReturn(trip.id, buildDeclareBody(form, returnedAt ?? localIsoNow(), coords));
      setOpen(false);
      if (isQueued(result)) {
        setQueued(true);
        setMsg({ ok: true, text: t("Retour déclaré hors ligne : envoi automatique au retour du réseau.") });
      } else {
        setLoaded(result);
        setMsg({ ok: true, text: t("Retour déclaré : votre gestionnaire va le valider.") });
        onDeclared?.();
      }
    } catch (err) {
      setMsg({ ok: false, text: errorMessage(err, t("Action impossible.")) });
    } finally {
      setBusy(false);
    }
  }

  const canDeclare = !queued && canDeclareReturn(status, closure);

  return (
    <GlassCard>
      <View style={styles.inline}>
        <Flag size={18} color={colors.accentSoft} />
        <Text style={styles.title}>{t("Retour à la base")}</Text>
        {current ? <Badge label={t(declarationStatusLabel(current.status))} tone={current.status === "CORRECTION_REQUESTED" ? "danger" : "warning"} /> : null}
      </View>

      {closure?.awaitingValidation && current ? (
        <View style={styles.block}>
          <View style={styles.inline}>
            <Clock size={16} color={colors.textSecondary} />
            <Text style={styles.small}>{t("Retour déclaré : en attente de validation par votre gestionnaire.")}</Text>
          </View>
          <Text style={styles.small}>
            {formatNumber(current.returnKmIndex)} km · {formatNumber(current.returnFuelIndex)} L
            {current.computedDistanceKm != null ? ` · ${formatNumber(current.computedDistanceKm)} km ${t("parcourus")}` : ""}
          </Text>
        </View>
      ) : null}

      {closure?.correctionRequested && current ? (
        <View style={styles.block}>
          <View style={styles.inline}>
            <MessageSquareWarning size={16} color={colors.danger} />
            <Text style={styles.strong}>{t("Votre gestionnaire demande une correction.")}</Text>
          </View>
          {current.reviewReason ? <Text style={styles.small}>{t("Motif")} : {current.reviewReason}</Text> : null}
        </View>
      ) : null}

      {!redeclaration && !open && !queued ? (
        <Text style={[styles.small, { marginTop: spacing(2) }]}>
          {t("De retour au dépôt : déclarez vos relevés avec une photo du tableau de bord. Votre gestionnaire les valide.")}
        </Text>
      ) : null}

      {canDeclare && !open ? (
        <View style={{ marginTop: spacing(3) }}>
          <PillButton
            label={t(redeclaration ? "Corriger ma déclaration" : "Déclarer mon retour")}
            icon={CheckCircle2}
            iconPosition="left"
            onPress={start}
          />
        </View>
      ) : null}

      {open ? (
        <View style={styles.form}>
          <TextField label={t("Index kilométrique au retour")} value={form.km} keyboardType="decimal-pad"
            onChangeText={(v) => setForm((f) => ({ ...f, km: v }))}
            placeholder={trip.departureKmIndex != null ? `≥ ${formatNumber(trip.departureKmIndex)}` : undefined} />
          <TextField label={t("Carburant au retour (L)")} value={form.fuel} keyboardType="decimal-pad"
            onChangeText={(v) => setForm((f) => ({ ...f, fuel: v }))}
            placeholder={tankCapacity ? `≤ ${formatNumber(tankCapacity)}` : undefined} />
          <TextField label={t("Lieu de retour")} value={form.location} onChangeText={(v) => setForm((f) => ({ ...f, location: v }))} />
          <PhotoPickerRow
            label={t("Photo du tableau de bord (obligatoire)")}
            preview={preview}
            busy={photoBusy}
            onPicked={(file) => void pickPhoto(file)}
            onClear={() => {
              setPreview(null);
              setForm((f) => ({ ...f, photoUrl: null }));
            }}
            onError={(text) => setMsg({ ok: false, text })}
          />
          {lines.length > 0 ? (
            <View style={{ gap: spacing(2) }}>
              <Text style={styles.strong}>{t("Quantités rapportées au dépôt")}</Text>
              {lines.map((line) => {
                const loaded = line.departureQuantity ?? line.quantity ?? 0;
                const value = form.returns[line.id as string] ?? line.returnQuantity ?? 0;
                return (
                  <View key={line.id} style={styles.lineRow}>
                    <Text style={[styles.small, { flex: 1 }]}>
                      {line.description || line.itemType} ({t("chargé")} {loaded})
                    </Text>
                    <Stepper value={value} min={0} max={loaded}
                      onChange={(n) => setForm((f) => ({ ...f, returns: { ...f.returns, [line.id as string]: n } }))} />
                  </View>
                );
              })}
            </View>
          ) : null}
          <TextField label={t("Remarques")} value={form.notes} multiline onChangeText={(v) => setForm((f) => ({ ...f, notes: v }))} />
          <PillButton label={busy ? t("Enregistrement…") : t("Envoyer ma déclaration")} loading={busy}
            disabled={busy || photoBusy} onPress={() => void submit()} />
          <PillButton label={t("Annuler")} variant="ghost" disabled={busy} onPress={() => setOpen(false)} />
        </View>
      ) : null}

      {msg ? <InlineMessage text={msg.text} tone={msg.ok ? "success" : "danger"} /> : null}
    </GlassCard>
  );
}

const styles = themedStyles(() => ({
  inline: { flexDirection: "row", alignItems: "center", gap: spacing(3) },
  title: { flex: 1, fontFamily: fonts.bodySemibold, fontSize: 15, color: colors.text },
  strong: { flex: 1, fontFamily: fonts.bodySemibold, fontSize: 14, color: colors.text },
  small: { flex: 1, fontFamily: fonts.body, fontSize: 13, color: colors.textSecondary },
  block: { marginTop: spacing(3), gap: spacing(2) },
  form: { marginTop: spacing(3), gap: spacing(3) },
  lineRow: { flexDirection: "row", alignItems: "center", gap: spacing(3) },
}));
