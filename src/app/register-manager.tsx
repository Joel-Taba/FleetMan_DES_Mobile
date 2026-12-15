import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import type { PublicSubscriptionPlan } from "@/api/deskTypes";
import { PublicApi } from "@/api/public";
import { Button, Card, Input, SafeScreen } from "@/components/desk/ui";
import { formatCurrency, isEmail, isNotEmpty, minLength } from "@/features/desk/format";
import { deskError } from "@/features/desk/query";
import { useToast } from "@/features/desk/toast";
import { colors } from "@/theme/tokens";

export default function RegisterManagerScreen() {
  const toast = useToast();
  const [plans, setPlans] = useState<PublicSubscriptionPlan[]>([]);
  const [planId, setPlanId] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ firstName: "", lastName: "", companyName: "", email: "", phone: "", username: "", password: "" });
  const set = (key: keyof typeof form, value: string) => setForm((current) => ({ ...current, [key]: value }));

  useEffect(() => {
    PublicApi.subscriptionPlans()
      .then((rows) => {
        setPlans(rows);
        if (rows[0]) setPlanId(rows[0].id);
      })
      .catch(() => undefined);
  }, []);

  const onSubmit = async () => {
    if (!isNotEmpty(form.firstName) || !isNotEmpty(form.lastName) || !isNotEmpty(form.companyName)) {
      toast.error("Nom, prénom et société sont requis.");
      return;
    }
    if (!isEmail(form.email)) {
      toast.error("Email invalide.");
      return;
    }
    if (!minLength(form.password, 6)) {
      toast.error("Mot de passe : 6 caractères minimum.");
      return;
    }
    setLoading(true);
    try {
      await PublicApi.registerManager({
        username: form.username || form.email,
        password: form.password,
        email: form.email,
        phone: form.phone,
        firstName: form.firstName,
        lastName: form.lastName,
        companyName: form.companyName,
        requestedPlanId: planId,
        documents: [],
      });
      toast.success("Inscription envoyée. En attente de validation.");
      router.replace("/login");
    } catch (err) {
      toast.error(deskError(err, "Échec de l’inscription."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeScreen>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 8, paddingTop: 48 }} keyboardShouldPersistTaps="handled">
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/login"))}>
          <Text style={{ color: colors.accent, fontWeight: "700" }}>Retour</Text>
        </Pressable>
        <Text style={{ color: colors.text, fontSize: 24, fontWeight: "700", marginBottom: 8 }}>Inscription gestionnaire</Text>
        <Input label="Prénom" value={form.firstName} onChangeText={(value) => set("firstName", value)} />
        <Input label="Nom" value={form.lastName} onChangeText={(value) => set("lastName", value)} />
        <Input label="Société" value={form.companyName} onChangeText={(value) => set("companyName", value)} />
        <Input label="Email" value={form.email} onChangeText={(value) => set("email", value)} keyboardType="email-address" autoCapitalize="none" />
        <Input label="Téléphone" value={form.phone} onChangeText={(value) => set("phone", value)} keyboardType="phone-pad" />
        <Input label="Nom d'utilisateur" value={form.username} onChangeText={(value) => set("username", value)} autoCapitalize="none" />
        <Input label="Mot de passe" value={form.password} onChangeText={(value) => set("password", value)} autoCapitalize="none" />
        {plans.map((plan) => (
          <Pressable key={plan.id} onPress={() => setPlanId(plan.id)}>
            <Card>
              <Text style={{ color: plan.id === planId ? colors.accent : colors.text, fontWeight: "700" }}>{plan.name}</Text>
              <Text style={{ color: colors.textMuted, marginTop: 4 }}>{plan.maxVehicles} véhicules · {plan.maxDrivers} conducteurs · {formatCurrency(plan.monthlyPrice)}</Text>
            </Card>
          </Pressable>
        ))}
        <View style={{ marginTop: 8 }}>
          <Button title="Créer mon compte" onPress={() => void onSubmit()} loading={loading} />
        </View>
      </ScrollView>
    </SafeScreen>
  );
}
