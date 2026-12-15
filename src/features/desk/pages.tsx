import { router, useLocalSearchParams } from "expo-router";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import {
  Bell,
  Building2,
  Car,
  Check,
  ClipboardList,
  CreditCard,
  FileText,
  History,
  LayoutGrid,
  LifeBuoy,
  LogOut,
  Map as MapIcon,
  MapPin,
  Menu,
  Settings,
  TriangleAlert,
  Users,
} from "lucide-react-native";
import { useEffect, useState } from "react";
import { Alert, Pressable, Switch, Text, TextInput, View } from "react-native";

import { useAuth } from "@/auth/AuthContext";
import {
  ActionButton,
  BackTitle,
  ChipRow,
  DeskScreen,
  EmptyLine,
  Panel,
  SectionTitle,
  StatCard,
  deskHref,
  greeting,
  setNotifEnabled,
  useDeskBase,
  useDeskPalette,
  useDeskSearch,
  useDeskSpace,
  useNotifEnabled,
} from "@/features/desk/shell";
import { isAdmin, roleLabel } from "@/features/desk/roles";
import { useT } from "@/i18n";
import { setThemePreference } from "@/theme/scheme";

function blocked(title = "Backend hors ligne") {
  Alert.alert(title, "Cette action sera disponible lorsque le serveur sera connecté.");
}

function go(path: string) {
  router.push(deskHref(path));
}

export function HomePage() {
  const p = useDeskPalette();
  const { user } = useAuth();
  const space = useDeskSpace();
  const base = useDeskBase();
  const admin = space === "admin";
  const query = useDeskSearch().trim();
  const actions = admin
    ? [
        ["Nouvelle flotte", `${base}/form?kind=fleet`],
        ["Gestionnaires", `${base}/managers`],
        ["Voir rapports", `${base}/reports`],
        ["Profil de l’organisation", `${base}/organization`],
      ]
    : [
        ["Ajouter véhicule", `${base}/form?kind=vehicle`],
        ["Ajouter chauffeur", `${base}/form?kind=driver`],
        ["Nouveau trajet", `${base}/map`],
        ["Voir rapports", `${base}/reports`],
      ];
  return (
    <DeskScreen>
      <Text style={{ color: p.text, fontSize: 22, fontWeight: "700" }}>Tableau de bord</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Text style={{ color: p.text, fontSize: 16 }}>{greeting()} {user?.firstName}</Text>
        <View style={{ backgroundColor: `${p.cyan}22`, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 }}>
          <Text style={{ color: p.cyan, fontSize: 11, fontWeight: "700" }}>{roleLabel(user?.roles[0] ?? "")}</Text>
        </View>
      </View>
      <Text style={{ color: p.muted }}>{admin ? "Vue Admin — supervision des flottes" : "Vue Gestionnaire — votre parc"}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        <StatCard icon={Car} tint={p.cyan} value={0} label={admin ? "Parc (plateforme)" : "Mes véhicules"} />
        <StatCard icon={Check} tint={p.green} value={0} label="Véhicules disponibles" />
        <StatCard icon={Users} tint={p.purple} value={0} label="Chauffeurs" />
        <StatCard icon={LayoutGrid} tint={p.amber} value={0} label="Flottes" />
      </View>
      {query ? (
        <Panel>
          <Text style={{ color: p.text, fontWeight: "700" }}>Résultats pour « {query} »</Text>
          <EmptyLine text="Aucun véhicule, chauffeur ou flotte." />
        </Panel>
      ) : null}
      <SectionTitle>Actions rapides</SectionTitle>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {actions.map(([label, path]) => (
          <ActionButton key={label} label={label} onPress={() => go(path)} />
        ))}
      </View>
      <SectionTitle>Derniers véhicules</SectionTitle>
      <Panel>
        <EmptyLine text="Aucun véhicule récent." />
      </Panel>
    </DeskScreen>
  );
}

function ListPage({ title, subtitle, filters, empty, createLabel, createKind, back = false }: { title: string; subtitle?: string; filters: { value: string; label: string }[]; empty: string; createLabel?: string; createKind?: string; back?: boolean }) {
  const p = useDeskPalette();
  const base = useDeskBase();
  const query = useDeskSearch();
  const [filter, setFilter] = useState(filters[0]?.value ?? "");
  return (
    <DeskScreen>
      {back ? <BackTitle title={title} /> : <SectionTitle>{title}</SectionTitle>}
      {subtitle ? <Text style={{ color: p.muted }}>{subtitle}</Text> : null}
      {createLabel && createKind ? <ActionButton label={createLabel} onPress={() => go(`${base}/form?kind=${createKind}`)} /> : null}
      <Text style={{ color: p.muted, fontSize: 12 }}>{query ? `Recherche : ${query}` : "Recherche dans l’en-tête"}</Text>
      <ChipRow options={filters} value={filter} onChange={setFilter} />
      <EmptyLine text={empty} />
    </DeskScreen>
  );
}

export function FleetsPage() {
  const admin = useDeskSpace() === "admin";
  return (
    <ListPage
      title={admin ? "Flottes" : "Mes Flottes"}
      subtitle={admin ? "Toute l’organisation" : "Flottes dont vous êtes responsable"}
      createLabel={admin ? "Nouvelle" : undefined}
      createKind={admin ? "fleet" : undefined}
      filters={[
        { value: "", label: "Tous" },
        { value: "personnel", label: "Personnel" },
        { value: "passagers", label: "Passagers" },
        { value: "cargo", label: "Cargo" },
        { value: "livraison", label: "Livraison" },
        { value: "location", label: "Location" },
        { value: "mixte", label: "Mixte" },
      ]}
      empty="Aucune flotte."
    />
  );
}

export function VehiclesPage() {
  const admin = useDeskSpace() === "admin";
  return (
    <ListPage
      title={admin ? "Parc global" : "Mes Véhicules"}
      createLabel="Nouveau véhicule"
      createKind="vehicle"
      filters={[
        { value: "", label: "Tous" },
        { value: "service", label: "En service" },
        { value: "parked", label: "Garé" },
        { value: "alert", label: "En alerte" },
        { value: "maintenance", label: "Maintenance" },
        { value: "offline", label: "Hors service" },
      ]}
      empty="Aucun véhicule."
    />
  );
}

export function DriversPage() {
  const admin = useDeskSpace() === "admin";
  return (
    <ListPage
      title={admin ? "Chauffeurs" : "Mes chauffeurs"}
      createLabel="Nouveau chauffeur"
      createKind="driver"
      filters={[
        { value: "", label: "Tous" },
        { value: "active", label: "Actif" },
        { value: "inactive", label: "Inactif" },
        { value: "suspended", label: "Suspendu" },
      ]}
      empty="Aucun chauffeur."
    />
  );
}

export function ManagersPage() {
  const space = useDeskSpace();
  const base = useDeskBase();
  useEffect(() => {
    if (space !== "admin") router.replace(deskHref(`${base}/(tabs)`));
  }, [space, base]);
  if (space !== "admin") return null;
  return (
    <ListPage
      title="Gestionnaires"
      createLabel="Nouveau gestionnaire"
      createKind="manager"
      filters={[
        { value: "", label: "Tous" },
        { value: "active", label: "Actif" },
        { value: "inactive", label: "Inactif" },
        { value: "leave", label: "En congé" },
        { value: "suspended", label: "Suspendu" },
      ]}
      empty="Aucun gestionnaire."
      back
    />
  );
}

const MORE: { title: string; items: { label: string; path: string; icon: typeof Car; adminOnly?: boolean }[] }[] = [
  {
    title: "Gestion",
    items: [
      { label: "Gestionnaires", path: "managers", icon: Users, adminOnly: true },
      { label: "Trajets", path: "trips", icon: ClipboardList },
      { label: "Incidents", path: "incidents", icon: TriangleAlert },
      { label: "Zones", path: "zones", icon: MapPin },
    ],
  },
  {
    title: "Analyses",
    items: [
      { label: "Notifications", path: "notifications", icon: Bell },
      { label: "Historique", path: "history", icon: History },
      { label: "Bilans", path: "reports", icon: FileText },
    ],
  },
  {
    title: "Compte",
    items: [
      { label: "Mon profil", path: "profile", icon: Users },
      { label: "Profil de l’organisation", path: "organization", icon: Building2 },
      { label: "Abonnement", path: "subscription", icon: CreditCard },
      { label: "Support", path: "support", icon: LifeBuoy },
      { label: "Paramètres", path: "settings", icon: Settings },
    ],
  },
];

export function MorePage() {
  const p = useDeskPalette();
  const base = useDeskBase();
  const admin = useDeskSpace() === "admin";
  const { logout } = useAuth();
  return (
    <DeskScreen>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Menu color={p.cyan} />
        <SectionTitle>Plus</SectionTitle>
      </View>
      {MORE.map((section) => (
        <View key={section.title} style={{ gap: 8 }}>
          <Text style={{ color: p.muted, fontWeight: "700" }}>{section.title}</Text>
          {section.items.filter((item) => admin || !item.adminOnly).map((item) => {
            const Icon = item.icon;
            return (
              <Panel key={item.path} onPress={() => go(`${base}/${item.path}`)}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <Icon size={18} color={p.cyan} />
                  <Text style={{ color: p.text, fontWeight: "600" }}>{item.label}</Text>
                </View>
              </Panel>
            );
          })}
        </View>
      ))}
      <Panel onPress={() => void logout().then(() => router.replace("/login"))}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <LogOut size={18} color={p.danger} />
          <Text style={{ color: p.danger, fontWeight: "700" }}>Déconnexion</Text>
        </View>
      </Panel>
    </DeskScreen>
  );
}

export function TripsPage() {
  const base = useDeskBase();
  const p = useDeskPalette();
  return (
    <DeskScreen>
      <BackTitle title="Trajets" />
      <ActionButton label="Nouveau trajet" onPress={() => go(`${base}/form?kind=trip`)} />
      <EmptyLine text="Aucun trajet." />
      <Text style={{ color: p.muted, fontSize: 12 }}>Un trajet planifié proposera « Réassigner conducteur ».</Text>
    </DeskScreen>
  );
}

export function MapPage() {
  const p = useDeskPalette();
  const [filter, setFilter] = useState("");
  return (
    <DeskScreen>
      <BackTitle title="Carte" />
      <ChipRow options={[{ value: "", label: "Tous" }, { value: "moving", label: "En mouvement" }, { value: "stopped", label: "À l’arrêt" }]} value={filter} onChange={setFilter} />
      <View style={{ height: 220, borderRadius: 16, backgroundColor: "#10203A", borderWidth: 1, borderColor: p.cardBorder, alignItems: "center", justifyContent: "center" }}>
        <MapIcon color={p.cyan} size={36} />
        <Text style={{ color: p.muted, marginTop: 8 }}>Aucune position reçue</Text>
      </View>
      <EmptyLine text="Aucun véhicule à afficher." />
    </DeskScreen>
  );
}

export function IncidentsPage() {
  const p = useDeskPalette();
  const admin = useDeskSpace() === "admin";
  const [mode, setMode] = useState("list");
  const [status, setStatus] = useState("");
  return (
    <DeskScreen>
      <BackTitle title="Incidents" />
      <Text style={{ color: p.muted }}>{admin ? "Incidents de l’organisation" : "Incidents liés à votre compte"}</Text>
      <ChipRow options={[{ value: "list", label: "Liste" }, { value: "map", label: "Carte" }]} value={mode} onChange={setMode} />
      <ChipRow
        options={[
          { value: "", label: "Tous" },
          { value: "reported", label: "Signalé" },
          { value: "investigation", label: "Sous enquête" },
          { value: "resolved", label: "Résolu" },
          { value: "closed", label: "Fermé" },
          { value: "insurance", label: "Attente assurance" },
        ]}
        value={status}
        onChange={setStatus}
      />
      {mode === "map" ? (
        <View style={{ height: 180, borderRadius: 16, backgroundColor: "#10203A", alignItems: "center", justifyContent: "center" }}>
          <MapPin color={p.cyan} />
        </View>
      ) : null}
      <EmptyLine text="Aucun incident." />
    </DeskScreen>
  );
}

export function ZonesPage() {
  const p = useDeskPalette();
  const [shape, setShape] = useState("circle");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [points, setPoints] = useState(0);
  return (
    <DeskScreen>
      <BackTitle title="Zones" />
      <TextInput value={name} onChangeText={setName} placeholder="Nom de la zone" placeholderTextColor={p.muted} style={{ color: p.text, borderWidth: 1, borderColor: p.cardBorder, borderRadius: 12, padding: 12, backgroundColor: p.card }} />
      <TextInput value={description} onChangeText={setDescription} placeholder="Description" placeholderTextColor={p.muted} style={{ color: p.text, borderWidth: 1, borderColor: p.cardBorder, borderRadius: 12, padding: 12, backgroundColor: p.card }} />
      <ChipRow options={[{ value: "circle", label: "Cercle" }, { value: "polygon", label: "Polygone" }]} value={shape} onChange={setShape} />
      <Pressable onPress={() => setPoints((count) => count + 1)} style={{ height: 180, borderRadius: 16, backgroundColor: "#10203A", alignItems: "center", justifyContent: "center" }}>
        <MapPin color={p.cyan} />
        <Text style={{ color: p.muted, marginTop: 8 }}>{points} point(s) — touchez pour tracer</Text>
      </Pressable>
      <ActionButton label="Enregistrer la zone" onPress={() => blocked()} />
      <SectionTitle>Zones existantes</SectionTitle>
      <EmptyLine text="Aucune zone." />
    </DeskScreen>
  );
}

export function HistoryPage() {
  const p = useDeskPalette();
  const [filter, setFilter] = useState("");
  const counters = [
    ["Total des trajets", "0"],
    ["Distance", "0 km"],
    ["Terminés", "0"],
    ["En cours", "0"],
  ];
  return (
    <DeskScreen>
      <BackTitle title="Historique" />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {counters.map(([label, value]) => (
          <Panel key={label}>
            <Text style={{ color: p.muted, fontSize: 12 }}>{label}</Text>
            <Text style={{ color: p.text, fontSize: 20, fontWeight: "700" }}>{value}</Text>
          </Panel>
        ))}
      </View>
      <ChipRow options={[{ value: "", label: "Tous" }, { value: "ongoing", label: "En cours" }, { value: "done", label: "Terminé" }, { value: "cancelled", label: "Annulé" }, { value: "incidents", label: "Incidents" }]} value={filter} onChange={setFilter} />
      <EmptyLine text="Aucune ligne d’historique." />
    </DeskScreen>
  );
}

export function ReportsPage() {
  const p = useDeskPalette();
  const stats = [
    ["Coût carburant", "0 XAF"],
    ["Coût des maintenances", "0 XAF"],
    ["Distance parcourue", "0 km"],
    ["Nombre d’incidents", "0"],
  ];
  const exportPdf = async () => {
    const html = `<html><body><h1>Bilan FleetMan</h1><p>Carburant 0 · Maintenances 0 · Distance 0 km · Incidents 0</p></body></html>`;
    const file = await Print.printToFileAsync({ html });
    if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(file.uri);
  };
  return (
    <DeskScreen>
      <BackTitle title="Bilans" />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {stats.map(([label, value]) => (
          <Panel key={label}>
            <Text style={{ color: p.muted, fontSize: 12 }}>{label}</Text>
            <Text style={{ color: p.text, fontSize: 18, fontWeight: "700" }}>{value}</Text>
          </Panel>
        ))}
      </View>
      <SectionTitle>Recharges récentes</SectionTitle>
      <EmptyLine text="Aucune recharge." />
      <SectionTitle>Maintenances récentes</SectionTitle>
      <EmptyLine text="Aucune maintenance." />
      <SectionTitle>Incidents récents</SectionTitle>
      <EmptyLine text="Aucun incident." />
      <SectionTitle>Aperçu de la flotte</SectionTitle>
      <EmptyLine text="Aucune flotte." />
      <ActionButton label="Exporter" onPress={() => void exportPdf().catch(() => blocked("Export impossible"))} />
    </DeskScreen>
  );
}

export function NotificationsPage() {
  const enabled = useNotifEnabled();
  const base = useDeskBase();
  const p = useDeskPalette();
  const [tab, setTab] = useState("unread");
  useEffect(() => {
    if (!enabled) router.replace(deskHref(`${base}/(tabs)`));
  }, [enabled, base]);
  if (!enabled) return null;
  return (
    <DeskScreen>
      <BackTitle title="Toutes les notifications" />
      <Text style={{ color: p.muted }}>0 non lue</Text>
      <ChipRow options={[{ value: "unread", label: "Non lues" }, { value: "all", label: "Toutes" }]} value={tab} onChange={setTab} />
      <ActionButton label="Tout marquer comme lu" onPress={() => blocked()} />
      <EmptyLine text="Aucune notification." />
    </DeskScreen>
  );
}

export function ProfilePage() {
  const { user } = useAuth();
  const p = useDeskPalette();
  const rows = [
    ["Nom", `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim()],
    ["Identifiant", user?.username ?? "—"],
    ["E-mail", user?.email ?? "—"],
    ["Téléphone", user?.phone ?? "—"],
    ["Rôle", roleLabel(user?.roles.find((role) => isAdmin([role]) || role === "FLEET_MANAGER" || role === "FLEET_DRIVER") ?? "")],
  ];
  return (
    <DeskScreen>
      <BackTitle title="Mon profil" />
      <Panel>
        {rows.map(([label, value]) => (
          <Text key={label} style={{ color: p.text, marginVertical: 4 }}>{label} : {value || "—"}</Text>
        ))}
      </Panel>
    </DeskScreen>
  );
}

export function OrganizationPage() {
  const p = useDeskPalette();
  const admin = useDeskSpace() === "admin";
  const rows = [
    ["Nom", "—"],
    ["Administrateur", "—"],
    ["E-mail", "—"],
    ["Téléphone", "—"],
    ["Gestionnaires", "0"],
    ["Flottes", "0"],
    ["Véhicules", "0"],
    ["Chauffeurs", "0"],
  ];
  return (
    <DeskScreen>
      <BackTitle title="Profil de l’organisation" />
      <Panel>
        <View style={{ width: 64, height: 64, borderRadius: 16, backgroundColor: `${p.cyan}22`, alignItems: "center", justifyContent: "center", marginBottom: 8 }}>
          <Building2 color={p.cyan} />
        </View>
        {rows.map(([label, value]) => (
          <Text key={label} style={{ color: p.text, marginVertical: 3 }}>{label} : {value}</Text>
        ))}
      </Panel>
      <SectionTitle>Gestionnaires</SectionTitle>
      <EmptyLine text="Aucun gestionnaire." />
      {admin ? <ActionButton label="Modifier" onPress={() => blocked()} /> : null}
    </DeskScreen>
  );
}

const PLANS = [
  { id: "basic", name: "Basique", detail: "1 flotte · 5 véhicules" },
  { id: "pro", name: "Professionnel", detail: "5 flottes · 40 véhicules" },
  { id: "enterprise", name: "Entreprise", detail: "Flottes et véhicules illimités" },
];

export function SubscriptionPage() {
  const p = useDeskPalette();
  const [plan, setPlan] = useState("pro");
  return (
    <DeskScreen>
      <BackTitle title="Abonnement" />
      {PLANS.map((item) => (
        <Panel key={item.id} onPress={() => setPlan(item.id)}>
          <Text style={{ color: plan === item.id ? p.cyan : p.text, fontWeight: "700" }}>{item.name}{item.id === "pro" ? " · présélectionné" : ""}</Text>
          <Text style={{ color: p.muted }}>{item.detail}</Text>
        </Panel>
      ))}
    </DeskScreen>
  );
}

export function SupportPage() {
  const p = useDeskPalette();
  const [message, setMessage] = useState("");
  return (
    <DeskScreen>
      <BackTitle title="Support" />
      <Panel><Text style={{ color: p.text }}>E-mail : support@fleetman.cm</Text></Panel>
      <Panel><Text style={{ color: p.text }}>Téléphone : +237 600 000 000</Text></Panel>
      <Panel onPress={() => Alert.alert("Chat", "Un conseiller vous répondra lorsque le serveur sera connecté.")}><Text style={{ color: p.cyan, fontWeight: "700" }}>Ouvrir le chat</Text></Panel>
      <Panel><Text style={{ color: p.text, fontWeight: "700" }}>FAQ</Text><Text style={{ color: p.muted }}>Comment ajouter un véhicule ? Depuis Véhicules, puis Nouveau véhicule.</Text></Panel>
      <TextInput value={message} onChangeText={setMessage} placeholder="Votre message" placeholderTextColor={p.muted} multiline style={{ minHeight: 90, color: p.text, borderWidth: 1, borderColor: p.cardBorder, borderRadius: 12, padding: 12, backgroundColor: p.card }} />
      <ActionButton label="Envoyer" onPress={() => { setMessage(""); Alert.alert("Message envoyé", "Nous avons bien reçu votre message."); }} />
    </DeskScreen>
  );
}

export function SettingsPage() {
  const p = useDeskPalette();
  const { lang, setLang } = useT();
  const enabled = useNotifEnabled();
  return (
    <DeskScreen>
      <BackTitle title="Paramètres" />
      <Panel>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ color: p.text, fontWeight: "600" }}>Thème sombre</Text>
          <Switch value={p.dark} onValueChange={(value) => setThemePreference(value ? "dark" : "light")} />
        </View>
      </Panel>
      <Panel>
        <Text style={{ color: p.text, fontWeight: "600", marginBottom: 8 }}>Langue</Text>
        <ChipRow options={[{ value: "fr", label: "Français" }, { value: "en", label: "English" }]} value={lang === "en" ? "en" : "fr"} onChange={(value) => setLang(value as "fr" | "en")} />
      </Panel>
      <Panel>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ color: p.text, fontWeight: "600" }}>Notifications</Text>
          <Switch value={enabled} onValueChange={setNotifEnabled} />
        </View>
      </Panel>
      <ActionButton label="Vérifier les mises à jour" onPress={() => Alert.alert("Mise à jour", "Vous utilisez déjà la version 1.0.0.")} />
      <Text style={{ color: p.muted, textAlign: "center" }}>Version 1.0.0</Text>
    </DeskScreen>
  );
}

const FIELDS: Record<string, string[]> = {
  fleet: ["Nom", "Description", "Type"],
  vehicle: ["Marque", "Modèle", "VIN", "Immatriculation", "Type", "Carburant"],
  driver: ["Nom", "E-mail", "Téléphone", "Permis", "Flotte"],
  manager: ["Nom", "E-mail", "Téléphone"],
  trip: ["Date", "Heure", "Départ", "Mission", "Conducteur", "Véhicule"],
};

export function FormPage() {
  const { kind } = useLocalSearchParams<{ kind?: string }>();
  const p = useDeskPalette();
  const fields = FIELDS[kind ?? ""] ?? ["Libellé"];
  const titles: Record<string, string> = { fleet: "Flotte", vehicle: "Véhicule", driver: "Chauffeur", manager: "Gestionnaire", trip: "Trajet" };
  return (
    <DeskScreen>
      <BackTitle title={titles[kind ?? ""] ?? "Formulaire"} />
      {fields.map((field) => (
        <TextInput key={field} placeholder={field} placeholderTextColor={p.muted} style={{ color: p.text, borderWidth: 1, borderColor: p.cardBorder, borderRadius: 12, padding: 12, backgroundColor: p.card }} />
      ))}
      <ActionButton label="Enregistrer" onPress={() => blocked()} />
    </DeskScreen>
  );
}

const EXTRA: Record<string, () => React.JSX.Element> = {
  managers: ManagersPage,
  trips: TripsPage,
  map: MapPage,
  incidents: IncidentsPage,
  zones: ZonesPage,
  history: HistoryPage,
  reports: ReportsPage,
  notifications: NotificationsPage,
  profile: ProfilePage,
  organization: OrganizationPage,
  subscription: SubscriptionPage,
  support: SupportPage,
  settings: SettingsPage,
  form: FormPage,
  detail: DetailPage,
};

export function ExtraPage() {
  const { page } = useLocalSearchParams<{ page?: string }>();
  const Screen = page ? EXTRA[page] : undefined;
  if (!Screen) {
    return (
      <DeskScreen>
        <BackTitle title="Page introuvable" />
      </DeskScreen>
    );
  }
  return <Screen />;
}

export function DetailPage() {
  const { kind, id } = useLocalSearchParams<{ kind?: string; id?: string }>();
  const p = useDeskPalette();
  const admin = useDeskSpace() === "admin";
  const base = useDeskBase();
  return (
    <DeskScreen>
      <BackTitle title="Fiche" />
      <Panel>
        <Text style={{ color: p.text }}>Type : {kind ?? "—"}</Text>
        <Text style={{ color: p.muted }}>Identifiant : {id ?? "—"}</Text>
        <Text style={{ color: p.muted, marginTop: 8 }}>Les données de cette fiche arriveront avec le serveur.</Text>
      </Panel>
      {kind === "fleet" && admin ? (
        <View style={{ flexDirection: "row", gap: 10 }}>
          <ActionButton label="Modifier" onPress={() => go(`${base}/form?kind=fleet&id=${id ?? ""}`)} />
          <ActionButton label="Supprimer" tint={p.danger} onPress={() => Alert.alert("Supprimer", "Confirmer la suppression ?", [{ text: "Annuler", style: "cancel" }, { text: "Supprimer", style: "destructive", onPress: () => blocked() }])} />
        </View>
      ) : null}
      {kind === "vehicle" ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          <ActionButton label="Modifier" onPress={() => go(`${base}/form?kind=vehicle&id=${id ?? ""}`)} />
          <ActionButton label="Assigner un chauffeur" onPress={() => blocked()} />
          <ActionButton label="Assigner une flotte" onPress={() => blocked()} />
          <ActionButton label="Supprimer" tint={p.danger} onPress={() => blocked()} />
        </View>
      ) : null}
      {kind === "driver" ? (
        <View style={{ flexDirection: "row", gap: 10 }}>
          <ActionButton label="Modifier" onPress={() => go(`${base}/form?kind=driver&id=${id ?? ""}`)} />
          <ActionButton label="Retirer" tint={p.danger} onPress={() => blocked()} />
        </View>
      ) : null}
      {kind === "manager" && admin ? (
        <View style={{ flexDirection: "row", gap: 10 }}>
          <ActionButton label="Modifier" onPress={() => go(`${base}/form?kind=manager&id=${id ?? ""}`)} />
          <ActionButton label="Supprimer" tint={p.danger} onPress={() => blocked()} />
        </View>
      ) : null}
      {kind === "trip" ? <ActionButton label="Réassigner conducteur" onPress={() => blocked()} /> : null}
      {kind === "incident" ? (
        <View style={{ gap: 8 }}>
          <ChipRow options={[{ value: "reported", label: "Signalé" }, { value: "investigation", label: "Sous enquête" }, { value: "resolved", label: "Résolu" }, { value: "closed", label: "Fermé" }, { value: "insurance", label: "Attente assurance" }]} value="" onChange={() => blocked()} />
          <ActionButton label="Supprimer" tint={p.danger} onPress={() => blocked()} />
        </View>
      ) : null}
      {kind === "zone" ? <ActionButton label="Supprimer" tint={p.danger} onPress={() => blocked()} /> : null}
    </DeskScreen>
  );
}

