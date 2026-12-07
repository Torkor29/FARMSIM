import { useLedger } from "./useLedger";
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  BUILDING_ART,
  BUILDING_DEFS,
  MACHINE_ART,
  MACHINE_DEFS,
  explainNoMachine,
  canSowInSeason,
  type MachineForWork,
  MAX_BUILDING_LEVEL,
  WORK_LABELS,
  buildingLevelDef,
  buildingResaleValue,
  buildingUpgradeCost,
  contractorTotal,
  jobArrivalMs,
  acceptsUrgentContractor,
  acceptsLaborOrder,
  buildingMoveCost,
  canStubble,
  canRegrass,
  MISSION_CELLS_MIN,
  laborEscrow,
  SILAGE_MIN_PROGRESS,
  DEFAULT_CONSIGNES,
  type CharacterAppearance,
  type FieldWorkerView,
  repairHalfwayTarget,
  repairQuote,
  isPaddockAdjacent,
  welfareIndex,
  machineResaleValue,
  soilSummary,
  MAX_HARVESTS_BEFORE_PLOW,
  workAnimationMs,
  deliveryHaulPath,
  rotationFactor,
  type FarmWork,
  type RipenessStage,
  type TradeGood,
  SEASON_LABELS,
  SEASON_SHORT,
  GOOD_ICONS,
  WEATHER_LABELS,
  formatEurosCourt,
  currentSeason,
  conditionYieldFactor,
  dayOfSeason,
  seasonLengthDays,
  footprintCells,
  orientedFootprint,
  withinRegret,
  levelProgress,
  levelUnlocks,
  type QuestView,
  currentObjective,
  evaluateObjectives,
  type GuideSnapshot,
  type Season,
  type Specialization,
  CROP_DEFS,
  GOOD_DEFS,
  nomNegoce,
  FEED_VALUE,
  rationToServe,
  isMowCrop,
  leavesSwath,
  type CropCode,
  type BuildingType,
  type MachineType,
  type WeatherState,
  BREAKDOWN_LABELS,
  GREASE_COST_CRD,
  GREASE_FULL,
  GREASE_OK,
  CLEAN_COST_CRD,
  DIRT_DIRTY_THRESHOLD,
  careWearMultiplier,
  hoursBeforeWorkshop,
  jobHours,
  machineAgeYieldFactor,
  fuelCost,
  FUEL_TANK_L,
  weedLabel,
  machineLifeHours,
  machineHoursPerHectare,
  machinePower,
  machineWidth,
  machineRequiredHp,
  asTier,
  TIER_LABELS,
  TIER_ROLE_LABELS,
  MACHINE_TIERS,
  canPull,
  type Tier,
  machineVariant,
  machineOverhaulCost,
  machineRepairPerPoint,
  machineDealerValue,
  machineUpgradeCost,
  nextMachineTier,
  MACHINE_LISTING_MIN_RATE,
  MACHINE_LISTING_MAX_RATE,
  isBreakdownKind,
  hectaresDeGrille,
  nouveautesNonLues,
  DERNIERE_NOUVEAUTE,
  REINIT_CHEMIN,
  REINIT_PARAM,
  jetonDeReinitValide,
  type Nouveaute,
  kindForBarn,
  LIBELLE_REFUS,
  NOMS_STYLE_COIN,
  avecStyleCoin,
  coinFaconnable,
  coinVise,
  etenduesEau,
  palierFranchi,
  styleCoin,
  styleSuivant,
  type Coin,
  BUILDING_REGRET_MS,
  cleCase,
  espece,
  PORTEE_CAMPAGNE,
  hydrologie,
  HABITATS,
  lireHabitats,
  type Habitat,
  PRIX_COUPE,
  LIBELLE_STADE,
  croissanceBois,
  resteAvantCoupe,
  stadeBois,
  construireGrille,
  dansBornes,
  defConstruction,
  empriseOrientee,
  rectangleCases,
  validerPeinture,
  validerPose,
  type Bornes as BornesDomaine,
  type CategorieConstruction,
  type DefConstruction,
  type Lot as LotDomaine,
} from "@farmsim/shared";
import { PanneauConstruction, type SelectionConstruction } from "./PanneauConstruction";
import type { EtatConstruction, LotAffiche, ObjetPose } from "./domaine3d";
import { AuthScreen, type AuthMode } from "./AuthScreen";
import type { GrazingHerd, PreviewBuilding } from "./IsoFarmView";
import type { VoisinReel } from "./countryside-plan";
import { BuildingSheet } from "./BuildingSheet";
import { MachineSheet, MachineStarStrip, MachineTierPips, type MachinePreview } from "./MachineSheet";
import { ConfirmDialog, type ConfirmRequest } from "./ConfirmDialog";
import type { BiodiversiteVue } from "./PanneauConstruction";
import { CarnetNature } from "./CarnetNature";
import { ParcelleVoisineSheet } from "./ParcelleVoisineSheet";
import { NouveautesPanel } from "./NouveautesPanel";
import { MachineCareOverlay, type CareMode } from "./MachineCareOverlay";
import { MissionPlay, type MissionPlayContract } from "./MissionPlay";
import { LivestockPanel, type BarnState, type OrphanYard } from "./LivestockPanel";
import {
  EmployeesPanel,
  type CandidateRow,
  type EmployeeRow,
} from "./EmployeesPanel";
import type { SupplyCrate } from "./IsoFarmView";
import { MarketPanel, type Listing, type MarketDelivery, type FuturesContract } from "./MarketPanel";
import { OfficePanel, type CreditView, type ProcessingView } from "./OfficePanel";
import type { ContinentDetail, WorldContinent } from "./Onboarding";

// Three.js pèse plus lourd que tout le reste de l'application réunie. L'écran
// de connexion n'en a aucun besoin : on ne le télécharge qu'au moment où une
// vue 3D s'affiche vraiment.
const ArrivalTransition = lazy(() =>
  import("./ArrivalTransition").then((m) => ({ default: m.ArrivalTransition })),
);
const IsoFarmView = lazy(() =>
  import("./IsoFarmView").then((m) => ({ default: m.IsoFarmView })),
);
const Onboarding = lazy(() => import("./Onboarding").then((m) => ({ default: m.Onboarding })));
import { SplashScreen } from "./SplashScreen";
import { TutorialOverlay } from "./TutorialOverlay";
import { PremiersPas } from "./PremiersPas";
import { CropCalendarPanel } from "./CropCalendarPanel";
import { FieldDock } from "./FieldDock";
import type { SkillView } from "./SkillTree";
import { PlayGuide } from "./PlayGuide";
import { SkillsScreen, type SkillBonusView } from "./SkillsScreen";
import {
  TOKEN_KEY,
  TUTORIAL_KEY,
  GUIDE_FLAGS_KEY,
  NOUVEAUTES_KEY,
  playerStorageKey,
} from "./storage-keys";
import {
  cropFromPlantTool,
  isFieldWorkTool,
  isPlantTool,
  isSoilTool,
  plantCropLabel,
  toolBareVerb,
  type Tool,
} from "./tools";
import {
  DEFAULT_MODS,
  applySelection,
  expandBrush,
  rectBetween,
  type PointerMods,
  type SelectMode,
} from "./ui/selection";
import { TOOL_GROUPS, groupOf, optionsFor } from "./ui/tool-options";
import { ToolRail } from "./ui/desktop/ToolRail";
import { SelectionBar } from "./ui/desktop/SelectionBar";
import { PanelHost, Window } from "./ui/desktop/Window";
import { Portail } from "./ui/Portail";
import { Geste } from "./ui/Geste";
import {
  CellContextMenu,
  type CellContext,
  type CellContextItem,
} from "./ui/desktop/CellContextMenu";
import { SEASON_NAMES, SeasonSky } from "./ui/SeasonSky";
import { DecoPanel, type MainDeco } from "./DecoPanel";
import { articleDeco, normaliserCap, type Decoration } from "@farmsim/shared";
import { formatHeure, heureCourante, momentDuJour, type Saison } from "./ambiance";
import { SeasonMark, WeatherMark } from "./ui/HudMarks";
import { useIsMobile } from "./use-media-query";

/** Ce que la saison change vraiment, en une phrase. */
const SEASON_HINTS: Record<Season, string> = {
  SPRING: "l'herbe repousse vite, les bêtes se nourrissent au pré",
  SUMMER: "chaleur : surveillez les bêtes enfermées",
  AUTUMN: "la pousse ralentit, constituez les stocks",
  WINTER: "l'herbe ne pousse plus — rentrez les bêtes ou nourrissez-les",
};
import { DevPanel, type DevGrant } from "./DevPanel";
import { NO_ALERTS, tabBadge, useAwayAlerts, useNotificationState, type FarmAlerts } from "./use-alerts";
import {
  jouerSon,
  playUiSound,
  reglerCheptel,
  reveillerAudio,
  saisonAudio,
  type SonId,
} from "./audio";
import { ProfilePanel } from "./ProfilePanel";
import { MenuClose } from "./ui/MenuClose";
import { Gains } from "./ui/Gains";
import { composerFerme, decaler, decalerConstruction, decalerOrigines, proprietaires, versLocal, type Morceau } from "./ferme-composee";

const API = "/api";

/** Durée d'affichage d'un message passager — charte §8.1 #17. */
const TOAST_MS = 3200;

/**
 * Ce que dit le décor quand on le touche.
 *
 * L'étang, le verger, le rucher et les arbres ne servaient à rien d'autre
 * qu'à être regardés ; les toucher ne faisait rien. Ils ne changent toujours
 * rien au jeu, mais ils répondent — quelques phrases qui tournent, pour ne
 * pas lire deux fois la même.
 */
const CURIOSITES: Partial<Record<string, readonly string[]>> = {
  ETANG: [
    "L'étang du village. Les grenouilles y chantent dès que le soir tombe.",
    "Une carpe saute, et l'eau se referme.",
    "On dit que le vieux Marcel y pêche depuis quarante ans, sans jamais rien prendre.",
  ],
  VERGER: [
    "Le verger communal. Les pommes sont à qui les ramasse.",
    "Les étourneaux s'envolent des pommiers.",
    "Ça sent la pomme mûre et l'herbe coupée.",
  ],
  RUCHER: [
    "Le rucher du village. Les abeilles butinent jusqu'à vos champs de colza.",
    "Ça bourdonne. Mieux vaut ne pas s'approcher davantage.",
    "Le miel de lavande d'ici se vend au marché du dimanche.",
  ],
  ARBRE: [
    "Les oiseaux s'envolent.",
    "Un vieux chêne. Il était là avant la ferme.",
    "Une volée de moineaux quitte les branches.",
  ],
};

type SessionResume = {
  awayMs: number;
  awayLabel: string;
  cropsReady: number;
  cropsGrowing: number;
  marketDelta: Record<string, number>;
  weatherStates: string[];
  hint: string;
  absenceLog?: { at: string; text: string }[];
  spent?: number;
};

type Cell = {
  id: string;
  x: number;
  y: number;
  kind: "EMPTY" | "CROP" | "BUILDING" | "VEHICLE";
  crop?: CropCode | null;
  fieldStage?: string;
  fertilizedPasses?: number;
  harvestsSincePlow?: number;
  residuePasses?: number;
  hasStubble?: boolean;
  /** Pression d'adventices, 0 à 1. */
  weedPressure?: number;
  directSeeded?: boolean;
  lastCrop?: CropCode | null;
  cropStreak?: number;
  strawTons?: number;
  baleCount?: number;
  buildingId?: string | null;
  machineId?: string | null;
  machineType?: MachineType | null;
  /** Ferme libre : ce qu'est le sol de la case (champ, pré, eau). */
  sol?: "CHAMP" | "PRE" | "EAU" | "BOIS";
  /** Un bois : sa plantation, ou sa dernière coupe. */
  boiseDepuis?: string | null;
  /** Campagne : une prairie semée de fleurs sauvages. */
  fleurie?: boolean;
  /** Un chemin posé sur la case, s'il y en a un. */
  revetement?: string | null;
  /** Berges : la forme des coins d'une case d'eau. */
  forme?: number;
  /** Relief : 0 en plaine, jusqu'à trois terrasses au-dessus. */
  niveau?: number;
};

/** Une durée à venir, dite comme on la dit : « 12 h », « 40 min ». */
function dureeCourte(ms: number): string {
  const min = Math.max(1, Math.round(ms / 60_000));
  if (min < 60) return `${min} min`;
  const h = Math.round(min / 60);
  return h < 48 ? `${h} h` : `${Math.round(h / 24)} j`;
}

type Building = {
  id: string;
  type: BuildingType;
  originX: number;
  originY: number;
  level?: number;
  /** Quarts de tour, 0 à 3 */
  rotation?: number;
  /** Date de pose : elle ouvre la fenêtre de remboursement intégral */
  createdAt?: string;
};

type Parcel = {
  id: string;
  label: string;
  mapX: number;
  mapY: number;
  landPrice: number;
  farmId?: string | null;
  /** Ferme PNJ : rachetable, contrairement à celle d'un autre joueur. */
  npc?: boolean;
  gridW: number;
  gridH: number;
  fertility?: number;
  zone?: ZoneRef;
  cells?: Cell[];
  buildings?: Building[];
  machines?: { id: string; type: string }[];
  farm?: { userId?: string; user?: { id: string; displayName: string } | null } | null;
  /** Le décor posé : arbres, haies, bancs… */
  amenagements?: ObjetPose[];
};

/** Le domaine tel que le serveur le montre à son propriétaire. */
type DomaineVue = {
  marge: number;
  bornes: BornesDomaine;
  lotsAchetes: number;
  lots: (LotDomaine & {
    etat: "POSSEDE" | "ACHETABLE" | "ENCLAVE";
    aAcheter: number;
    prix: number;
    niveau: number;
  })[];
  charme: number;
  charmeLibelle: string;
  biodiversite?: BiodiversiteVue | null;
  /** La campagne façonnée autour de la ferme. */
  campagne?: CaseCampagneVue[];
};

/** Une case de campagne façonnée, telle que le serveur la renvoie. */
type CaseCampagneVue = {
  x: number;
  y: number;
  sol: string;
  fleurie: boolean;
  niveau: number;
  forme: number;
  boiseDepuis: string | null;
};

type ZoneRef = {
  code: string;
  name: string;
  koppen: string;
  continentCode?: string;
  continentName?: string;
  city?: string;
  climateLabel?: string;
  hemisphere?: string;
};

type Zone = {
  id: string;
  code: string;
  name: string;
  koppen: string;
  mapW: number;
  mapH: number;
  parcels: Parcel[];
};

/** Une machine d'occasion en vente, telle que la renvoie l'API. */
type MachineListing = {
  id: string;
  sellerId: string;
  seller?: { id: string; displayName: string } | null;
  type: string;
  name: string;
  tier?: number;
  hours: number;
  condition: number;
  priceCrd: number;
  quote: number;
  breakdown?: string | null;
};

type Player = {
  id: string;
  displayName: string;
  email?: string;
  specialization: Specialization;
  level: number;
  xp: number;
  crd: number;
  /**
   * Date d'inscription.
   *
   * Elle sert au « Quoi de neuf » : sont nouvelles pour ce joueur les entrées
   * publiées après son arrivée. C'est ce qui permet d'annoncer l'historique à
   * ceux qui jouaient déjà sans en accabler un compte créé ce matin.
   */
  createdAt?: string;
  farm: {
    id: string;
    /** Gazole en cuve, en litres. */
    fuelL?: number;
    parcels: Parcel[];
    machines: {
      id: string;
      type: string;
      condition: number;
      /** Compteur horaire. Absent sur une base d'avant le compteur. */
      hours?: number;
      /** Palier 1 à 5 : il décide de la largeur, de la puissance et du prix. */
      tier?: number;
      /**
       * Au champ jusqu'à cette heure — le serveur l'envoie, l'écran s'en sert
       * pour dire « de retour dans 2 min » avant le clic plutôt qu'après.
       */
      busyUntil?: string | null;
      parkedParcelId?: string | null;
      storedInBuildingId?: string | null;
      greased?: boolean;
      /** Niveau de graisse 0–100. Absent sur une base d'avant la jauge. */
      grease?: number;
      dirt?: number;
      greaseSkipStreak?: number;
      breakdown?: string | null;
    }[];
    inventory: {
      id: string;
      itemCode: string;
      qty: number;
      quality: number;
      moisture: number;
      /** La part achetée au négociant, invendable aux joueurs. */
      negoce?: number;
    }[];
  } | null;
  bonuses?: {
    yieldBonus: number;
    storageGrain: number;
    storageHay: number;
    machineSlots: number;
    cattleSlots: number;
    pigSlots: number;
    softDryer?: boolean;
  };
  grainDump?: {
    soldTons: number;
    storedTons: number;
    revenue: number;
    reason: "NO_SILO" | "SILO_FULL" | null;
  };
  appearance?: CharacterAppearance;
  consignes?: {
    harvest: boolean;
    stubble: boolean;
    plow: boolean;
    straw: boolean;
    npcAllowed: boolean;
    maxSpend: number;
  };
  /** Compte développeur : panneau Test et trésorerie illimitée. */
  dev?: boolean;
  unlimitedCrd?: boolean;
};

function hasUnlimitedFunds(player: Player | null | undefined): boolean {
  return Boolean(player?.unlimitedCrd || player?.dev);
}

function canPay(player: Player | null | undefined, cost: number): boolean {
  if (hasUnlimitedFunds(player)) return true;
  return (player?.crd ?? 0) >= cost;
}

function walletLabel(player: Player): string {
  return hasUnlimitedFunds(player) ? "∞ €" : formatEurosCourt(player.crd);
}

type Contract = {
  id: string;
  jobType: string;
  title: string;
  rewardCrd: number;
  regionNote: string;
  cells?: number;
  status?: string;
  work?: FarmWork;
  machineType?: string | null;
  /**
   * Ce qui manque pour le faire soi-même, ou `null` si rien ne manque.
   *
   * Le serveur le calcule et l'envoie avec l'offre : sans cela, l'écran ne
   * peut que laisser cliquer puis afficher un refus, ce qui était exactement
   * le parcours d'un débutant devant une offre de moisson.
   */
  manqueMachine?: string | null;
  /** La sortie de secours, quand elle existe : louer le matériel. */
  location?: { materiel: string; frais: number; salaire: number } | null;
  rented?: boolean;
  netCrd?: number;
  rentalFee?: number;
};

type LaborOrderView = {
  id: string;
  kind: "P2P";
  work: FarmWork;
  crop: string | null;
  cells: number;
  remaining: number;
  cellList: { x: number; y: number }[];
  quoteCrd: number;
  escrowCrd: number;
  payoutCrd: number;
  status: string;
  parcelId: string;
  parcelLabel: string;
  zoneName: string;
  clientName: string;
  npc?: boolean;
  expiresAt: string;
};

type MarketPrice = { commodity: string; price: number; stockTons: number };
type WeatherSnap = { id: string; zoneCode: string; state: WeatherState; updatedAt?: string };

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const token = localStorage.getItem(TOKEN_KEY);
  const res = await fetch(`${API}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
    ...init,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    /*
     * Jeton mort : on repart proprement à l'écran de connexion.
     *
     * Le serveur ne vérifiait la session que sur onze routes ; les autres
     * acceptaient n'importe quel `userId`, si bien qu'un jeton expiré
     * continuait de « marcher ». Maintenant qu'elles refusent toutes, ce
     * chemin devient atteignable — et sans cela, le joueur restait devant une
     * ferme vivante qui répondait « Session expirée » à chacun de ses gestes,
     * sans qu'aucun ne lui propose de se reconnecter.
     */
    if (res.status === 401 && token) {
      clearSession();
      window.location.reload();
    }
    const flat = data as { error?: string; formErrors?: string[]; fieldErrors?: Record<string, string[]> };
    const field = flat.fieldErrors
      ? Object.values(flat.fieldErrors).flat().find(Boolean)
      : undefined;
    throw new Error(flat.error ?? flat.formErrors?.[0] ?? field ?? "Erreur serveur");
  }
  return data as T;
}

/** Attente pendant le téléchargement d'une vue 3D. */
function SceneLoading({ label }: { label: string }) {
  return (
    <div className="scene-loading" role="status" aria-live="polite">
      <span className="scene-spinner" aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}

/**
 * Conserve la référence précédente quand la charge utile est identique.
 *
 * Le jeu interroge le serveur toutes les quatre, huit et dix secondes. Chaque
 * réponse produisait des objets neufs, même inchangés : React y voyait un
 * changement, invalidait tous les mémos qui en dépendent et rerendait l'écran
 * pour rien. Sur un appareil qui peine, ces rendus inutiles sont exactement ce
 * qui déclenche les violations de handler.
 *
 * La comparaison sérialisée coûte quelques dixièmes de milliseconde sur des
 * charges de cette taille, contre plusieurs millisecondes pour un rendu
 * complet.
 */
function keepIfSame<T>(prev: T, next: T): T {
  try {
    return JSON.stringify(prev) === JSON.stringify(next) ? prev : next;
  } catch {
    return next;
  }
}

/**
 * Faut-il barrer l'écran pour raconter l'absence ?
 *
 * Le seuil était de trente secondes, et le bilan s'affichait dans une fenêtre
 * modale. En jouant, un simple aller-retour vers un autre onglet suffisait à
 * décrocher un panneau bloquant plein écran intitulé « Pendant votre absence —
 * Absent 38s », qu'il fallait acquitter d'un clic pour reprendre la partie.
 *
 * Deux conditions désormais, et non plus une. La durée seule ne justifie rien :
 * revenir après une heure sur une ferme où rien n'a bougé ne mérite pas un
 * barrage. Ce qui le mérite, c'est qu'il se soit **passé** quelque chose qu'on
 * regretterait de manquer — une culture perdue, une dépense engagée par les
 * consignes, une bête laissée sans ration. C'est ce que porte le journal
 * d'absence.
 */
const RESUME_MODAL_MS = 10 * 60_000;
const RESUME_TOAST_MS = 60_000;

function resumeImportance(resume: SessionResume | null | undefined): "modale" | "toast" | "rien" {
  if (!resume) return "rien";
  const eventful = (resume.absenceLog?.length ?? 0) > 0 || (resume.spent ?? 0) > 0;
  if (eventful && resume.awayMs >= RESUME_MODAL_MS) return "modale";
  // Assez longtemps pour que le monde ait bougé, mais rien à acquitter : le
  // message passe, il ne barre pas.
  if (resume.awayMs >= RESUME_TOAST_MS) return "toast";
  return "rien";
}

function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem("farmsim_player");
}

type GuideFlags = { sold: boolean; harvested: boolean; contract: boolean };

const EMPTY_GUIDE_FLAGS: GuideFlags = { sold: false, harvested: false, contract: false };

function readGuideFlags(playerId?: string | null): GuideFlags {
  if (!playerId) return { ...EMPTY_GUIDE_FLAGS };
  try {
    const raw = localStorage.getItem(playerStorageKey(GUIDE_FLAGS_KEY, playerId));
    if (!raw) return { ...EMPTY_GUIDE_FLAGS };
    const parsed = JSON.parse(raw) as Partial<GuideFlags>;
    return {
      sold: !!parsed.sold,
      harvested: !!parsed.harvested,
      contract: !!parsed.contract,
    };
  } catch {
    return { ...EMPTY_GUIDE_FLAGS };
  }
}

function writeGuideFlags(playerId: string, next: GuideFlags) {
  localStorage.setItem(playerStorageKey(GUIDE_FLAGS_KEY, playerId), JSON.stringify(next));
}

/**
 * Le marque-page du « Quoi de neuf ».
 *
 * Enveloppé dans un `try` comme les autres : le stockage local lève en
 * navigation privée sur certains navigateurs, et une nouveauté non lue ne vaut
 * pas un écran blanc.
 */
function lireNouveauteVue(playerId: string): string | null {
  try {
    return localStorage.getItem(playerStorageKey(NOUVEAUTES_KEY, playerId));
  } catch {
    return null;
  }
}

function ecrireNouveauteVue(playerId: string, id: string) {
  try {
    localStorage.setItem(playerStorageKey(NOUVEAUTES_KEY, playerId), id);
  } catch {
    /* Tant pis : le panneau se rouvrira à la prochaine visite. */
  }
}

/**
 * Le jeton de réinitialisation, s'il est dans l'adresse.
 *
 * Hors du composant : il est lu à l'initialisation d'un `useState`, donc avant
 * le premier rendu, et une fonction déclarée dans le corps du composant ne
 * serait pas encore définie à cet instant.
 *
 * La vérification de forme n'est pas décorative. Sans elle, n'importe quelle
 * chaîne collée derrière `?jeton=` basculerait l'écran en mode « nouveau mot
 * de passe » et partirait au serveur. On refuse donc tout de suite ce qui ne
 * peut pas être un jeton — une adresse tronquée par un client de messagerie,
 * un copier-coller de travers.
 */
function jetonDansLAdresse(): string | null {
  try {
    const url = new URL(window.location.href);
    if (url.pathname !== REINIT_CHEMIN) return null;
    const brut = url.searchParams.get(REINIT_PARAM);
    return brut && jetonDeReinitValide(brut) ? brut : null;
  } catch {
    return null;
  }
}

/**
 * Retire le jeton de la barre d'adresse.
 *
 * Un jeton qui reste dans l'adresse se retrouve dans l'historique du
 * navigateur, dans un signet pris par mégarde, et dans l'en-tête `Referer` de
 * la requête suivante. Il est déjà brûlé côté serveur quand on arrive ici ;
 * l'effacer referme le cas où la réponse ne serait jamais parvenue.
 */
function effacerJetonDeLAdresse(): void {
  try {
    window.history.replaceState(null, "", "/");
  } catch {
    /* Un navigateur qui refuse l'historique ne doit pas faire échouer le
       changement de mot de passe, qui est déjà enregistré à ce stade. */
  }
}

/** Tiroirs du bas, sur petit écran. */
type SheetKey = "INFO" | "BUILD" | "GARAGE" | "HERD" | "STAFF" | "PROFILE";

/**
 * Les onglets du bas.
 *
 * Leurs icônes étaient des emoji — 🌾 🏗️ 🐄 🚜 🤝 — alors que les outils, eux,
 * avaient de vrais dessins depuis toujours (aujourd’hui le jeu d’icônes `/assets/icons/jeu/`). Les
 * cinq boutons les plus vus du jeu, présents sur chaque écran, étaient donc
 * les seuls dont l'apparence dépendait du téléphone du joueur : ronds et
 * brillants sur iPhone, plats sur Android, et jamais dans la palette.
 *
 * Garage et Missions n'y sont plus : on les ouvre en touchant la concession et
 * la mairie du village, comme l'hôtel des ventes à la coopérative. Le tiroir
 * « GARAGE » reste, c'est la concession qui l'ouvre.
 */
const SHEET_TABS: { key: SheetKey; label: string; icon: string }[] = [
  { key: "INFO", label: "Parcelle", icon: "/assets/icons/jeu/parcelle.svg" },
  { key: "BUILD", label: "Bâtir", icon: "/assets/icons/jeu/construire.svg" },
  { key: "HERD", label: "Troupeau", icon: "/assets/icons/jeu/elevage.svg" },
  { key: "STAFF", label: "Personnel", icon: "/assets/icons/jeu/personnel.svg" },
];

/** Temps restant d'un chantier, en clair. */
function formatChantierReste(endsAt: number, now: number): string {
  const reste = Math.max(0, endsAt - now);
  if (reste < 1000) return "terminé";
  const s = Math.ceil(reste / 1000);
  if (s < 60) return `${s} s`;
  return `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")}`;
}

function wearNote(machine?: {
  type?: string;
  condition?: number;
  broke?: boolean;
  breakdown?: string | null;
}): string {
  if (!machine || machine.condition == null) return "";
  const panne =
    machine.broke && isBreakdownKind(machine.breakdown)
      ? ` · PANNE ${BREAKDOWN_LABELS[machine.breakdown]}`
      : "";
  return ` · ${machine.type} ${machine.condition.toFixed(0)}%${panne}`;
}

function harvestGrainNote(r: {
  totalTons?: number;
  storedTons?: number;
  soldTons?: number;
  soldRevenue?: number;
  soldReason?: "NO_SILO" | "SILO_FULL" | null;
  hayTons?: number;
  grassRegrew?: number;
}): string {
  if (r.hayTons && r.hayTons > 0 && (r.totalTons ?? 0) <= r.hayTons + 0.001) {
    return r.grassRegrew
      ? `Foin ${r.hayTons.toFixed(2)} t en hangar · le champ reprend`
      : `Foin ${r.hayTons.toFixed(2)} t en hangar`;
  }
  const total = r.totalTons != null ? r.totalTons.toFixed(2) : "";
  const hay = r.hayTons ? ` · foin ${r.hayTons.toFixed(2)} t` : "";
  if (!r.soldTons) return `Récolte ${total} t${hay}`;
  const money = r.soldRevenue ? ` · +${Math.round(r.soldRevenue)} €` : "";
  if (r.soldReason === "NO_SILO") {
    return `Récolte ${total} t vendue au champ, faute de silo${money}${hay}`;
  }
  return `Récolte ${total} t · ${r.soldTons.toFixed(2)} t vendues (silo plein)${money}${hay}`;
}

/**
 * Le bruit que fait chaque travail.
 *
 * On écoute le **travail**, pas l'outil : déchaumer et labourer sont deux
 * outils différents et le même geste — de la terre qu'on retourne. Faucher et
 * moissonner, pareil. Deux sons de moins à écrire, et surtout deux sons de
 * moins à distinguer à l'oreille pour rien.
 */
const SON_DU_TRAVAIL: Partial<Record<FarmWork, SonId>> = {
  PLOW: "charrue",
  STUBBLE: "charrue",
  PLANT: "semoir",
  FERTILIZE: "pulverisateur",
  WEED: "pulverisateur",
  HARVEST: "moissonneuse",
  MOW: "moissonneuse",
  SILAGE: "moissonneuse",
  BALE: "presse",
  COLLECT: "remorque",
};

/** Sons UI : voir `audio/` — coupés si le joueur les a coupés. */

export function App() {
  const [zones, setZones] = useState<Zone[]>([]);
  const [market, setMarket] = useState<MarketPrice[]>([]);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [laborBoard, setLaborBoard] = useState<LaborOrderView[]>([]);
  const [myPostedLabor, setMyPostedLabor] = useState<LaborOrderView[]>([]);
  const [visitOrder, setVisitOrder] = useState<LaborOrderView | null>(null);
  const [activeMission, setActiveMission] = useState<MissionPlayContract | null>(null);
  const [player, setPlayer] = useState<Player | null>(null);
  /**
   * L'état de la porte d'entrée.
   *
   * Il part de l'adresse plutôt que d'une valeur fixe : un joueur qui ouvre le
   * lien reçu par courriel doit tomber **directement** sur le choix du nouveau
   * mot de passe. L'amener d'abord sur « Je débute » puis attendre qu'il
   * trouve son chemin annulerait tout l'intérêt du lien.
   */
  const [authMode, setAuthMode] = useState<AuthMode>(() =>
    jetonDansLAdresse() ? "reset" : "register",
  );
  /** Le jeton lu dans l'adresse, s'il y en avait un de bien formé. */
  const [jetonReinit, setJetonReinit] = useState<string | null>(() => jetonDansLAdresse());
  /**
   * Le serveur sait-il envoyer du courrier ?
   *
   * Demandé au serveur, jamais supposé : l'écran n'offre le lien par courriel
   * que si quelqu'un peut réellement l'envoyer.
   */
  const [courrielDisponible, setCourrielDisponible] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  /**
   * Vide au départ.
   *
   * Le champ arrivait pré-rempli avec « ferme » : un joueur qui passait
   * l'écran sans y toucher repartait avec ce mot-là, comme tous les autres.
   */
  const [accessCode, setAccessCode] = useState("");
  const [activeParcelId, setActiveParcelId] = useState<string | null>(null);
  /**
   * La parcelle réellement affichée, lisible depuis une requête en vol.
   *
   * ## Le défaut que cette référence corrige
   *
   * Les chargements écrivaient leur réponse sans vérifier qu'elle concernait
   * encore la parcelle regardée. Changer de champ pendant qu'une requête est
   * partie — ce qui arrive tout le temps quand un chantier tourne, puisque
   * l'écran se rafraîchit toutes les quelques secondes — faisait atterrir les
   * données de l'ancienne par-dessus la nouvelle.
   *
   * À l'écran, la parcelle se mettait à osciller : le champ passait de labouré
   * à cultivé, les chiffres de « 52 cases en chaumes, 100 % de fertilité » à
   * « 130 cases perdues, 80 % », et le compte à rebours du chantier remontait
   * — 33 s, 31 s, 32 s, 30 s — parce qu'il affichait alternativement le
   * chantier de l'une et celui de l'autre. Le joueur croyait voir sa récolte
   * détruite sous ses yeux.
   *
   * Arrêter le minuteur au changement de parcelle ne suffisait pas : ça
   * empêche la requête **suivante**, jamais celle qui est déjà partie. On
   * compare donc à l'arrivée, ce qui est le seul moment où l'on sait.
   */
  const parcelleAffichee = useRef<string | null>(null);
  parcelleAffichee.current = activeParcelId;
  /*
   * La caméra parcourt maintenant toute la commune, et non plus le tour de
   * l'île : sans repère, on finit par ne plus savoir où est sa propre ferme.
   * La commande vit ici et non dans la vue — les rails recouvrent la toile et
   * un bouton posé dans un coin de celle-ci ne se clique jamais.
   */
  const vueControle = useRef<{ recentrer(): void } | null>(null);
  const [vueEgaree, setVueEgaree] = useState(false);
  /*
   * Le cadastre autour de la ferme.
   *
   * Vide, la campagne retombe sur son damier de décor — c'est ce qu'on voit le
   * temps que la route réponde, et cela évite que la vue dépende du réseau
   * pour se monter.
   */
  const [voisinage, setVoisinage] = useState<VoisinReel[]>([]);
  const [quartTrame, setQuartTrame] = useState<0 | 1 | 2 | 3 | null>(null);
  /* La fiche ouverte en cliquant sur un champ de voisin, s'il y en a une. */
  const [voisinOuvert, setVoisinOuvert] = useState<VoisinReel | null>(null);
  /** Les nouveautés que ce joueur n'a pas encore lues, s'il y en a. */
  const [nouveautes, setNouveautes] = useState<readonly Nouveaute[]>([]);
  const [parcelDetail, setParcelDetail] = useState<{
    parcel: Parcel;
    bonuses: Player["bonuses"];
    weather?: WeatherSnap | null;
    cellSims: {
      x: number;
      y: number;
      sim: {
        progress: number;
        ready: boolean;
        ripeness?: {
          stage: RipenessStage;
          label: string;
          yieldFactor: number;
          msToLoss: number;
        } | null;
        lost?: boolean;
      };
    }[];
    workers?: FieldWorkerView[];
    labor?: LaborOrderView[];
    /** Nul chez un voisin : on ne voit pas les lots d'un autre. */
    domaine?: DomaineVue | null;
  } | null>(null);
  const [tool, setTool] = useState<Tool>("SELECT");
  /** Outils de test : n'existent que si le serveur les autorise. */
  const [devEnabled, setDevEnabled] = useState(false);
  const [showDev, setShowDev] = useState(false);
  const isMobile = useIsMobile();
  /**
   * Tiroir ouvert sur petit écran. Un seul à la fois : superposer des
   * panneaux sur un téléphone revient à masquer la ferme, qui est pourtant
   * ce qu'on est venu regarder.
   */
  const [sheet, setSheet] = useState<SheetKey | null>(null);
  /**
   * Le menu « Plus », sur téléphone.
   *
   * Les cinq panneaux occupaient une barre permanente sous celle des outils.
   * Ils vivent maintenant dans un tiroir qu'on ouvre, et qui se referme dès
   * qu'un panneau s'ouvre : jamais deux couches de menu à la fois.
   */
  const [moreOpen, setMoreOpen] = useState(false);
  /**
   * Laisser l'andain derrière la moissonneuse.
   *
   * Vrai par défaut : c'est ce que le jeu faisait déjà, et une ferme qui
   * comptait sur sa paille ne doit pas la perdre parce qu'une option est
   * apparue. Sans andain, il n'y a rien à presser — donc pas de bottes, pas
   * de litière, pas de vente de paille.
   */
  const [keepSwath, setKeepSwath] = useState(true);
  const [buildType, setBuildType] = useState<BuildingType>("SILO");
  /** Quarts de tour du bâtiment à poser, 0 à 3 — touche `R` ou bouton ⟳ */
  const [buildRotation, setBuildRotation] = useState(0);
  /**
   * Place retenue mais pas encore payée.
   *
   * Un clic sur la parcelle déclenchait autrefois la dépense directement :
   * cinq clics involontaires posaient cinq silos, et la seule sortie était de
   * les démolir à perte. La pose se fait maintenant en deux temps — on retient
   * la case, on la tourne si besoin, puis on confirme.
   */
  const [pendingBuild, setPendingBuild] = useState<{ x: number; y: number } | null>(null);
  /**
   * Le bâtiment qu'on est en train de déménager.
   *
   * Déplacer réutilise tout le geste de pose — le fantôme, le quart de tour,
   * la barre de confirmation — parce que c'est le même geste : on choisit une
   * place. Seuls le prix et la route changent au bout. Une seconde mécanique
   * de placement, à côté de celle-ci, aurait divergé au premier réglage.
   */
  const [movingBuildingId, setMovingBuildingId] = useState<string | null>(null);
  /** Bâtiment ouvert dans sa fiche : améliorer, tourner, démolir, faire sortir */
  const [openBuildingId, setOpenBuildingId] = useState<string | null>(null);
  /** Objectifs du joueur : l'avancement vient du serveur, pas du navigateur. */
  const [quests, setQuests] = useState<QuestView[]>([]);
  const [selectedCells, setSelectedCells] = useState<{ x: number; y: number }[]>([]);
  /**
   * Le glissé prend un rectangle plein plutôt que la trace du doigt.
   *
   * « Quand je glisse le doigt j'aimerais pouvoir faire aussi un carré, pas
   * juste des zigzags. » Une bande se prend en deux coins ; suivre le doigt
   * case par case oblige à repasser partout, et le moindre écart se voit.
   * Les deux gestes restent utiles — la trace suit une bordure, le rectangle
   * prend un bloc — donc c'est une bascule, pas un remplacement.
   */
  const [dragRect, setDragRect] = useState(false);
  /**
   * L'arbre de compétences, tel que le serveur l'a résolu.
   *
   * Il se relit à l'ouverture du guide plutôt qu'en permanence : une
   * compétence s'ouvre au terme d'un travail, pas entre deux images, et
   * interroger le serveur à chaque rendu pour une donnée qui bouge trois fois
   * par heure serait du gaspillage pur.
   */
  const [skills, setSkills] = useState<SkillView[]>([]);
  /** Les leviers déjà cumulés, bornés par le serveur — l'onglet « avantages ». */
  const [skillBonuses, setSkillBonuses] = useState<SkillBonusView | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [machineListings, setMachineListings] = useState<MachineListing[]>([]);
  /**
   * Les chantiers en cours — au pluriel, depuis qu'un engin peut servir
   * plusieurs parcelles.
   *
   * L'état n'en tenait qu'un. Ouvrir un second l'écrasait : le bandeau
   * décrivait le dernier lancé, l'animation du premier était coupée, et sa
   * clôture remettait l'unique emplacement à zéro pour tout le monde. Tant
   * qu'un seul chantier pouvait tourner, ce raccourci était juste ; il cesse
   * de l'être à la seconde où deux le peuvent.
   *
   * Chacun porte l'identifiant que le serveur lui a donné : c'est la seule
   * clé qui distingue deux labours du même jour sur la même parcelle.
   */
  const [chantiers, setChantiers] = useState<
    {
      id: string;
      work: FarmWork;
      /**
       * La parcelle du chantier.
       *
       * La barre affichait le dernier chantier lancé, quelle que soit la
       * parcelle regardée : on ouvrait l'autre champ et on y lisait
       * « Labourer · 130 cases » par-dessus des chiffres qui n'avaient rien à
       * voir. On les garde visibles — un chantier en cours ne doit pas
       * disparaître parce qu'on regarde ailleurs — mais chacun dit où il a
       * lieu.
       */
      parcelId: string;
      cells: { x: number; y: number }[];
      endsAt: number;
      durationMs: number;
      /** L'engin que le chantier a sorti du garage — c'est celui du joueur. */
      machine?: MachineType;
    }[]
  >([]);
  /** Retire un chantier de la liste, sans toucher aux autres. */
  /** Chantiers que l'entreprise a faits à notre place : leur fin ne fait plus rien. */
  const chantiersRepris = useRef(new Set<string>());
  const clore = useCallback((id: string) => {
    setChantiers((liste) => liste.filter((c) => c.id !== id));
  }, []);
  /** Palier montré au catalogue — un seul réglage pour toute la liste. */
  const [tierAchat, setTierAchat] = useState<Tier>(1);
  /**
   * Fiche d'un engin : achat, inspection, ou prévisualisation d'amélioration.
   *
   * Le catalogue achetait d'un clic, et le garage ne disait pas les cinq
   * paliers. On ouvre d'abord la fiche — illustration, stats, bonus, prix.
   */
  const [machinePreview, setMachinePreview] = useState<MachinePreview | null>(null);
  /**
   * Les places de garage, lues là où le serveur les compte.
   *
   * Le catalogue proposait chaque engin quel que soit le parc, et le clic
   * revenait en 409 « Slots machines pleins ». Une place qui manque se sait
   * avant de cliquer, exactement comme un € qui manque.
   */
  const parcMachines = player?.farm?.machines?.length ?? 0;
  const slotsMachines = player?.bonuses?.machineSlots ?? 0;
  const placeAuGarage = parcMachines < slotsMachines;
  const cuveL = player?.farm?.fuelL ?? 0;
  /** L'état de la ligne de crédit, rechargé à l'ouverture du Bureau. */
  const [credit, setCredit] = useState<CreditView | null>(null);
  const [ateliers, setAteliers] = useState<ProcessingView[]>([]);
  const [care, setCare] = useState<{
    mode: CareMode;
    machineId: string;
    kind?: "BELT" | "HYDRAULIC" | "ENGINE";
  } | null>(null);
  const [showEta, setShowEta] = useState(false);
  /**
   * Le journal des mouvements, chargé à l'ouverture du Bureau.
   *
   * Il ne sert qu'à cet écran et ne change qu'au rythme des gestes du joueur :
   * le tenir en permanence dans l'état ferait vivre une liste que personne ne
   * regarde, et le recharger à chaque tick du monde n'apprendrait rien.
   */
  const journal = useLedger(api, player?.id, showEta);
  const [showGarage, setShowGarage] = useState(false);
  const [showHerd, setShowHerd] = useState(false);
  const [showStaff, setShowStaff] = useState(false);
  /**
   * Le personnel : l'équipe, le vivier du jour, et ce qu'il en coûte.
   *
   * Le vivier n'est pas stocké côté serveur — il se calcule à partir de la
   * ferme et du jour — mais il se lit comme le reste : une seule requête rend
   * l'équipe et les candidats, pour qu'ils ne puissent pas se contredire.
   */
  const [staff, setStaff] = useState<{
    employees: EmployeeRow[];
    candidates: CandidateRow[];
    lits: number;
    loges: number;
    masseSalariale: number;
    peutEmbaucher: boolean;
    sansLogement: number;
    preavisJours: number;
  } | null>(null);
  const [weather, setWeather] = useState<WeatherSnap[]>([]);
  const [brush, setBrush] = useState<1 | 2 | 3>(1);
  const [prevPrices, setPrevPrices] = useState<Record<string, number>>({});
  const [resumeBanner, setResumeBanner] = useState<string | null>(null);
  const [absenceLines, setAbsenceLines] = useState<string[]>([]);
  const [booting, setBooting] = useState(true);
  const [showSplash, setShowSplash] = useState(true);
  const [showTutorial, setShowTutorial] = useState(false);
  const [tutorielComplet, setTutorielComplet] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  /** Les compétences ont leur propre porte, au milieu du bandeau. */
  const [showSkills, setShowSkills] = useState(false);
  /*
   * La décoration libre : ce que le joueur pose autour de sa ferme, où il
   * veut, dans le sens qu'il veut, de la couleur qu'il veut. Voir
   * `DecoPanel` et `decor-joueur.ts`.
   */
  const [decoOuvert, setDecoOuvert] = useState(false);
  const [decorations, setDecorations] = useState<Decoration[]>([]);
  const [decoMain, setDecoMain] = useState<MainDeco | null>(null);
  const [decoSel, setDecoSel] = useState<string | null>(null);
  const [decoRaison, setDecoRaison] = useState<string | null>(null);
  const [decoBusy, setDecoBusy] = useState(false);
  useEffect(() => {
    if (!player?.id) return;
    let vivant = true;
    api<{ decorations: Decoration[] }>("/decorations")
      .then((r) => vivant && setDecorations(r.decorations))
      .catch(() => {
        /* la décoration n'empêche pas de jouer : on retentera au prochain chargement */
      });
    return () => {
      vivant = false;
    };
  }, [player?.id]);

  /** Un geste de décoration envoyé au serveur ; la liste revient à jour. */
  async function gesteDeco(
    chemin: string,
    init: RequestInit,
    apres?: (r: { decoration?: Decoration; decorations: Decoration[]; player?: Player; rendu?: number }) => void,
  ) {
    setDecoBusy(true);
    try {
      const r = await api<{ decoration?: Decoration; decorations: Decoration[]; player?: Player; rendu?: number }>(
        chemin,
        init,
      );
      setDecorations(r.decorations);
      if (r.player) setPlayer(r.player);
      apres?.(r);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : "La décoration n'a pas pu être enregistrée", true);
    } finally {
      setDecoBusy(false);
    }
  }

  function poserDeco(pose: { x: number; z: number; rot: number }) {
    const main = decoMain;
    if (!main || decoBusy) return;
    if (main.deplace) {
      const id = main.deplace;
      void gesteDeco(`/decorations/${id}`, { method: "PATCH", body: JSON.stringify(pose) }, () => {
        setDecoMain(null);
        setDecoSel(id);
      });
      return;
    }
    // On garde l'article en main : une allée de lanternes se pose d'un clic
    // par lanterne, comme dans les Sims.
    void gesteDeco("/decorations", {
      method: "POST",
      body: JSON.stringify({ code: main.article.code, ...pose, ...(main.teinte != null ? { teinte: main.teinte } : {}) }),
    });
  }

  function fermerDeco() {
    setDecoOuvert(false);
    setDecoMain(null);
    setDecoSel(null);
    setDecoRaison(null);
  }

  // R pour tourner ce qu'on tient, Échap pour le lâcher. En capture : le
  // clavier du jeu (R y tourne un bâtiment) ne doit pas le voir passer.
  useEffect(() => {
    if (!decoOuvert) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        e.stopImmediatePropagation();
        const delta = (e.shiftKey ? -1 : 1) * (Math.PI / 4);
        if (decoMain) setDecoMain({ ...decoMain, rot: normaliserCap(decoMain.rot + delta) });
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (decoMain) setDecoMain(null);
        else if (decoSel) setDecoSel(null);
        else fermerDeco();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [decoOuvert, decoMain, decoSel]);
  const [guideFlags, setGuideFlags] = useState<GuideFlags>({ ...EMPTY_GUIDE_FLAGS });
  const [pulseCells, setPulseCells] = useState<{ x: number; y: number }[]>([]);
  /**
   * Les engins en train de traverser un champ — un par chantier.
   *
   * Comme le bandeau, l'animation n'avait qu'un emplacement : lancer un second
   * travail effaçait le premier engin en pleine traversée. La vue n'en montre
   * jamais qu'un — celui de la parcelle regardée — mais les autres continuent
   * de rouler pour quand on y reviendra.
   */
  const [activeWorks, setActiveWorks] = useState<{
    /** Le chantier auquel cet engin appartient. */
    jobId: string;
    type: MachineType;
    /**
     * La parcelle du chantier.
     *
     * Les coordonnées ci-dessous sont relatives au champ : sans cet
     * identifiant, un chantier se rejouait sur la parcelle **affichée** et non
     * sur la sienne. On changeait de champ pendant un labour, et le tracteur
     * retournait à l'écran une culture qui n'était pas concernée.
     */
    parcelId: string;
    cells: { x: number; y: number }[];
    condition?: number;
    cut?: "harvest" | "mow";
    haul?: boolean;
    cargo?: string;
    /** Palier de l'engin au garage : le mesh T5 se lit plus imposant. */
    tier?: Tier;
    /** Durée du chantier : l'engin doit traverser le champ en ce temps-là. */
    durationMs?: number;
  }[]>([]);
  const haulPendingRef = useRef<Set<string>>(new Set());
  const haulSeenRef = useRef<Set<string>>(new Set());
  const haulReadyRef = useRef(false);
  const playHaulRef = useRef<(commodity?: string) => void>(() => undefined);
  /** La case survolée, et où le curseur est dans la case (−½ à ½) — l'outil Berges vise un coin. */
  const [hoverCell, setHoverCell] = useState<{ x: number; y: number; fx?: number; fy?: number } | null>(null);
  /**
   * Le mode construction de la ferme libre.
   *
   * Un mode, pas un outil : on y entre, la grille et les lots à vendre
   * apparaissent, et tout ce qu'on touche se pose, se déplace ou s'achète.
   * On en sort, la ferme redevient une ferme — rien de ce décor n'encombre le
   * travail des champs.
   */
  const [construction, setConstruction] = useState(false);
  const [categorieConstruction, setCategorieConstruction] = useState<CategorieConstruction>("AGRICULTURE");
  /** L'élément du catalogue prêt à poser. */
  const [arme, setArme] = useState<string | null>(null);
  const [rotationArme, setRotationArme] = useState(0);
  /** Le tracé de terrain en cours, avant qu'on lâche. */
  const [apercuTerrain, setApercuTerrain] = useState<{ x: number; y: number }[]>([]);
  /** L'élément posé qu'on a touché : on peut le déplacer, le tourner, le retirer. */
  const [choixConstruction, setChoixConstruction] = useState<{ kind: "OBJET" | "BATIMENT"; id: string } | null>(
    null,
  );
  /** L'objet de décor en cours de déménagement. */
  const [deplaceObjet, setDeplaceObjet] = useState<string | null>(null);
  /** Menu contextuel de case — bureau seulement, le doigt n'a pas de clic droit. */
  const [cellMenu, setCellMenu] = useState<CellContext | null>(null);
  /** Saison affichée la dernière fois : sert à annoncer le passage. */
  const lastSeasonRef = useRef<Season | null>(null);
  const [toastTick, setToastTick] = useState(0);
  const [toastTone, setToastTone] = useState<"good" | "warn">("good");
  const [worldContinents, setWorldContinents] = useState<WorldContinent[]>([]);
  const [continentDetail, setContinentDetail] = useState<ContinentDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [barns, setBarns] = useState<BarnState[]>([]);
  /**
   * Les étables de **toute** la ferme, et pas seulement de la parcelle active.
   *
   * `barns` reste celle de la parcelle active : il sert à ce qui se dessine
   * sur son île — les tas de fumier, les signaux d'enclos —, qui n'a de sens
   * que là où il est posé. Mais le menu Élevage, son panneau et les alertes
   * parlent du troupeau, pas de la parcelle.
   *
   * Tant qu'on changeait de parcelle rarement, par un bouton, personne ne le
   * voyait. Depuis qu'un clic sur un champ voisin le rend actif, aller semer à
   * côté faisait disparaître « Élevage » du menu — les bêtes semblaient
   * s'évanouir dès qu'on s'éloignait de l'étable.
   */
  const [barnsFerme, setBarnsFerme] = useState<BarnState[]>([]);
  /** Les parcelles de la ferme qui portent une étable — relues au chargement. */
  const parcellesAEtable = useRef<string[]>([]);
  const [orphanYards, setOrphanYards] = useState<OrphanYard[]>([]);
  /** Le calendrier des cultures, ouvert depuis la pastille en bas à droite. */
  const [showCalendrier, setShowCalendrier] = useState(false);
  /**
   * Les commandes passées au négociant, en route ou posées dans la cour.
   *
   * L'achat ne verse plus au silo : il envoie un camion. La caisse existe donc
   * sur la ferme, et c'est le joueur qui la rentre — voir `SupplyOrder` côté
   * serveur pour le pourquoi.
   */
  const [supplies, setSupplies] = useState<SupplyCrate[]>([]);

  /**
   * Les transports en cours vers un bâtiment.
   *
   * Une entrée est un **signal de départ**, pas un état : la vue lance la
   * caisse à son apparition et n'y revient plus. On les efface donc au bout
   * d'une seconde et demie, le temps du vol, pour que la liste ne grossisse
   * pas à chaque ration distribuée.
   */
  const [hauls, setHauls] = useState<{ id: string; x: number; y: number; commodity: string }[]>([]);

  function lancerTransport(buildingId: string, commodity: string) {
    const b = (parcel?.buildings ?? []).find((x) => x.id === buildingId);
    if (!b) return;
    const id = `${buildingId}:${Date.now()}`;
    const def = BUILDING_DEFS[b.type];
    setHauls((prev) => [
      ...prev,
      {
        id,
        x: b.originX + Math.floor(def.w / 2),
        y: b.originY + Math.floor(def.h / 2),
        commodity,
      },
    ]);
    window.setTimeout(() => setHauls((prev) => prev.filter((h) => h.id !== id)), 1500);
  }
  /** Cases assombries après un épandage de fumier, jusqu'à cette date. */
  const [manureStain, setManureStain] = useState<Record<string, number>>({});
  const [listings, setListings] = useState<Listing[]>([]);
  const [deliveries, setDeliveries] = useState<MarketDelivery[]>([]);
  const [onlinePlayers, setOnlinePlayers] = useState<
    { id: string; name: string; online: boolean; lastSeenAt: number | null }[]
  >([]);
  const onlineSeenRef = useRef<Set<string>>(new Set());
  const onlineReadyRef = useRef(false);
  const [showMarket, setShowMarket] = useState(false);
  const [confirmRequest, setConfirmRequest] = useState<ConfirmRequest | null>(null);
  const [showArrival, setShowArrival] = useState(false);
  const arrivalShownRef = useRef(false);

  function applyAuth(payload: { token: string; player: Player; resume?: SessionResume | null }) {
    localStorage.setItem(TOKEN_KEY, payload.token);
    // Le vol d'approche doit être décidé dans le même rendu que l'arrivée du
    // joueur : sinon la ferme s'affiche une fraction de seconde, puis
    // l'animation se déclenche par-dessus, ce qui n'a aucun sens.
    if (payload.player.farm?.parcels?.length) {
      arrivalShownRef.current = true;
      setShowArrival(true);
      setActiveParcelId(payload.player.farm.parcels[0].id);
    }
    setPlayer(payload.player);
    const poids = resumeImportance(payload.resume);
    if (poids === "modale") {
      setResumeBanner(payload.resume!.hint);
      setAbsenceLines((payload.resume!.absenceLog ?? []).map((l) => l.text));
    } else if (poids === "toast") {
      setMsg(payload.resume!.hint);
    }
  }

  const playerIdRef = useRef<string | null>(null);
  playerIdRef.current = player?.id ?? null;

  const refreshMeta = useCallback(async () => {
    const uid = playerIdRef.current;
    const [z, m, c, w, labor, peers] = await Promise.all([
      api<Zone[]>("/zones"),
      api<MarketPrice[]>("/market"),
      api<{ contracts: Contract[]; active: Contract | null }>(
        uid ? `/contracts?userId=${encodeURIComponent(uid)}` : "/contracts",
      ),
      api<WeatherSnap[]>("/weather"),
      uid
        ? api<{ orders: LaborOrderView[]; active: LaborOrderView | null; posted: LaborOrderView[] }>(
            `/labor-orders?userId=${encodeURIComponent(uid)}`,
          )
        : Promise.resolve({ orders: [] as LaborOrderView[], active: null, posted: [] as LaborOrderView[] }),
      uid
        ? api<{ players: { id: string; name: string; online: boolean; lastSeenAt: number | null }[] }>(
            `/players?userId=${encodeURIComponent(uid)}`,
          )
        : Promise.resolve({ players: [] }),
    ]);
    setPrevPrices((prev) => {
      if (Object.keys(prev).length === 0) {
        return Object.fromEntries(m.map((x) => [x.commodity, x.price]));
      }
      return prev;
    });
    // Zones, contrats et météo ne bougent presque jamais, mais chaque sondage
    // en livrait des objets neufs : React voyait un changement, invalidait les
    // mémos et rerendait tout l'écran pour des données identiques.
    setZones((prev) => keepIfSame(prev, z));
    setMarket((prev) => keepIfSame(prev, m));
    setContracts((prev) => keepIfSame(prev, c.contracts));
    setLaborBoard((prev) => keepIfSame(prev, labor.orders));
    setMyPostedLabor((prev) => keepIfSame(prev, labor.posted));
    setOnlinePlayers((prev) => keepIfSame(prev, peers.players));
    const liveNow = peers.players.filter((p) => p.online);
    if (onlineReadyRef.current) {
      const arrived = liveNow.find((p) => !onlineSeenRef.current.has(p.id));
      if (arrived) {
        setErr(null);
        setMsg(`${arrived.name} vient de se connecter`);
        setToastTick((n) => n + 1);
      }
    }
    onlineReadyRef.current = true;
    onlineSeenRef.current = new Set(liveNow.map((p) => p.id));
    if (labor.active) {
      setVisitOrder((prev) => (prev?.id === labor.active!.id ? prev : labor.active));
    }
    if (c.active && c.active.cells) {
      const work = (c.active.work ??
        (c.active.jobType === "HARVEST"
          ? "HARVEST"
          : c.active.jobType === "SOW"
            ? "PLANT"
            : c.active.jobType === "FERTILIZE"
              ? "FERTILIZE"
              : "PLOW")) as FarmWork;
      setActiveMission({
        id: c.active.id,
        title: c.active.title,
        jobType: c.active.jobType,
        rewardCrd: c.active.rewardCrd,
        regionNote: c.active.regionNote,
        cells: c.active.cells,
        work,
        machineType: c.active.machineType,
        rented: c.active.rented,
        rentalFee: c.active.rentalFee,
        netCrd: c.active.netCrd,
      });
    }
    setWeather((prev) => keepIfSame(prev, w));
  }, []);

  const loadWorld = useCallback(async () => {
    const w = await api<{ continents: WorldContinent[] }>("/world");
    setWorldContinents(w.continents);
  }, []);

  const loadContinent = useCallback(async (code: string) => {
    setDetailLoading(true);
    try {
      const d = await api<ContinentDetail>(`/world/${code}`);
      setContinentDetail(d);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const refreshPlayer = useCallback(async () => {
    const me = await api<{ player: Player }>("/auth/me");
    if (me.player.grainDump && me.player.grainDump.soldTons > 0) {
      const dump = me.player.grainDump;
      const money = dump.revenue ? ` · +${Math.round(dump.revenue)} €` : "";
      flashToast(
        dump.reason === "NO_SILO"
          ? `${dump.soldTons.toFixed(1)} t vendues au champ, faute de silo${money}`
          : `Silo plein : ${dump.soldTons.toFixed(1)} t vendues au champ${money}`,
        "warn",
      );
      markGuideFlag("sold");
    }
    setPlayer((prev) => keepIfSame(prev, me.player));
    if (!activeParcelId && me.player.farm?.parcels[0]) {
      setActiveParcelId(me.player.farm.parcels[0].id);
    }
    return me.player;
  }, [activeParcelId]);

  /**
   * L'équipe et le vivier, en une lecture.
   *
   * Les deux vont ensemble : le nombre d'employés décide de ce qu'on peut
   * encore embaucher, et les afficher depuis deux requêtes séparées les
   * laisserait se contredire le temps d'un aller-retour.
   */
  const loadStaff = useCallback(async () => {
    try {
      setStaff(
        await api<{
          employees: EmployeeRow[];
          candidates: CandidateRow[];
          lits: number;
          loges: number;
          masseSalariale: number;
          peutEmbaucher: boolean;
          sansLogement: number;
          preavisJours: number;
        }>("/employees"),
      );
    } catch {
      setStaff(null);
    }
  }, []);

  /**
   * Les commandes en cours, relues régulièrement.
   *
   * Un camion met douze secondes : il faut donc revenir voir. On sonde toutes
   * les cinq secondes tant qu'il en reste une en route, et on s'arrête sinon —
   * une ferme sans commande n'a aucune raison d'interroger le serveur.
   */
  const loadSupplies = useCallback(async (farmId: string) => {
    try {
      const r = await api<{ supplies: SupplyCrate[] }>(`/farms/${farmId}/supplies`);
      setSupplies(r.supplies);
    } catch {
      setSupplies([]);
    }
  }, []);

  const loadLivestock = useCallback(async (parcelId: string) => {
    const ici = await (async (): Promise<BarnState[]> => {
      try {
        const r = await api<{ barns: BarnState[]; orphanYards?: OrphanYard[] }>(
          `/parcels/${parcelId}/livestock`,
        );
        // Réponse d'une parcelle qu'on a quittée : elle compte pour la ferme,
        // pas pour l'île qu'on regarde.
        if (parcelleAffichee.current !== parcelId) return r.barns;
        setBarns((prev) => keepIfSame(prev, r.barns));
        setOrphanYards((prev) => keepIfSame(prev, r.orphanYards ?? []));
        return r.barns;
      } catch {
        // Un échec sur une parcelle qu'on a quittée ne doit pas vider les
        // étables de celle qu'on regarde.
        if (parcelleAffichee.current !== parcelId) return [];
        setBarns([]);
        setOrphanYards([]);
        return [];
      }
    })();
    /*
     * Puis les étables des autres parcelles de la ferme.
     *
     * Seulement celles qui en portent une : la plupart des fermes n'ont qu'une
     * parcelle d'élevage, et interroger chaque champ toutes les quatre
     * secondes pour n'y trouver aucune bête serait payer pour rien. Aucun
     * garde de parcelle ici : cette liste-là ne dépend pas de celle qu'on
     * regarde.
     */
    const autres = parcellesAEtable.current.filter((id) => id !== parcelId);
    const resultats = await Promise.all(
      autres.map((id) =>
        api<{ barns: BarnState[] }>(`/parcels/${id}/livestock`)
          .then((r) => r.barns)
          .catch(() => [] as BarnState[]),
      ),
    );
    const ferme = [...ici, ...resultats.flat()];
    setBarnsFerme((prev) => keepIfSame(prev, ferme));
  }, []);

  const farmId = player?.farm?.id;
  useEffect(() => {
    if (!farmId) return;
    void loadSupplies(farmId);
    // On ne sonde que s'il y a de quoi attendre : soit une commande en route,
    // soit une caisse posée qu'on n'a pas encore rentrée.
    const t = window.setInterval(() => void loadSupplies(farmId), 5000);
    return () => window.clearInterval(t);
  }, [farmId, loadSupplies]);

  // L'équipe ne se lit qu'à l'ouverture de l'écran : le vivier ne change qu'au
  // changement de jour, il n'y a rien à sonder entre-temps.
  const staffOuvert = isMobile ? sheet === "STAFF" : showStaff;
  useEffect(() => {
    if (!farmId || !staffOuvert) return;
    void loadStaff();
  }, [farmId, staffOuvert, loadStaff]);

  useEffect(() => {
    if (player?.dev || player?.unlimitedCrd) {
      setDevEnabled(true);
      return;
    }
    api<{ enabled: boolean }>("/dev/status")
      .then((r) => setDevEnabled(r.enabled))
      .catch(() => setDevEnabled(false));
  }, [player?.id, player?.dev, player?.unlimitedCrd]);

  async function devGrant(grant: DevGrant) {
    setBusy(true);
    try {
      const r = await api<{ done: string[] }>("/dev/grant", {
        method: "POST",
        body: JSON.stringify(grant),
      });
      await refreshPlayer().catch(() => undefined);
      if (activeParcelId) await loadParcel(activeParcelId).catch(() => undefined);
      flashToast(r.done.length ? `Test : ${r.done.join(" · ")}` : "Rien à faire");
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  async function devTick() {
    setBusy(true);
    try {
      await api("/sim/tick", { method: "POST" });
      await Promise.all([refreshMeta(), refreshPlayer()]);
      flashToast("Monde avancé d’un tick");
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  const [futures, setFutures] = useState<FuturesContract[]>([]);

  const loadFutures = useCallback(async () => {
    try {
      const r = await api<{ contracts: FuturesContract[] }>("/futures");
      setFutures((prev) => keepIfSame(prev, r.contracts));
    } catch {
      /* Une lecture ratée garde la liste d'avant : la vider faisait croire,
         le temps d'une coupure réseau, que tout avait disparu. */
    }
  }, []);

  async function openFuture(commodity: TradeGood, tons: number, horizonH: number) {
    setBusy(true);
    try {
      const r = await api<{ pricePerTon: number }>("/futures", {
        method: "POST",
        body: JSON.stringify({ commodity, tons, horizonH }),
      });
      await loadFutures();
      flashToast(`Engagé ${tons} t à ${r.pricePerTon.toFixed(0)} €/t`);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  async function deliverFuture(id: string) {
    setBusy(true);
    try {
      const r = await api<{ revenue: number; outcome: { delta: number; better: boolean } }>(
        `/futures/${id}/deliver`,
        { method: "POST" },
      );
      await Promise.all([refreshPlayer(), loadFutures()]);
      const verdict =
        r.outcome.delta === 0
          ? ""
          : r.outcome.better
            ? ` · ${r.outcome.delta} € de mieux que le comptant`
            : ` · ${Math.abs(r.outcome.delta)} € de moins que le comptant`;
      flashToast(`Livré · +${r.revenue} €${verdict}`);
      jouerSon("livraison");
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  const loadPriceHistory = useCallback(async (commodity: TradeGood) => {
    const r = await api<{ series: Record<string, { at: string; price: number }[]> }>(
      `/market/history?commodity=${encodeURIComponent(commodity)}&hours=3`,
    );
    return r.series[commodity] ?? [];
  }, []);

  const loadListings = useCallback(async (playerId: string) => {
    try {
      const r = await api<{ listings: Listing[] }>(
        `/market/listings?userId=${encodeURIComponent(playerId)}`,
      );
      setListings((prev) => keepIfSame(prev, r.listings));
    } catch {
      /* Une lecture ratée garde la liste d'avant : la vider faisait croire,
         le temps d'une coupure réseau, que tout avait disparu. */
    }
  }, []);

  const loadDeliveries = useCallback(async (playerId: string) => {
    try {
      const r = await api<{ deliveries: MarketDelivery[] }>(
        `/deliveries?userId=${encodeURIComponent(playerId)}`,
      );
      setDeliveries((prev) => keepIfSame(prev, r.deliveries));
      for (const d of r.deliveries) {
        if (d.role !== "BUYER") continue;
        if (d.status === "PENDING") {
          haulPendingRef.current.add(d.id);
          continue;
        }
        if (d.status !== "DELIVERED") continue;
        const wasPending = haulPendingRef.current.has(d.id);
        haulPendingRef.current.delete(d.id);
        if (wasPending && haulReadyRef.current && !haulSeenRef.current.has(d.id)) {
          haulSeenRef.current.add(d.id);
          playHaulRef.current(d.commodity);
        } else {
          haulSeenRef.current.add(d.id);
        }
      }
      haulReadyRef.current = true;
    } catch {
      /* Une lecture ratée garde la liste d'avant : la vider faisait croire,
         le temps d'une coupure réseau, que tout avait disparu. */
    }
  }, []);

  const loadParcel = useCallback(async (id: string) => {
    const d = await api<typeof parcelDetail>(`/parcels/${id}`);
    // Réponse d'une parcelle qu'on ne regarde plus : on la jette. Sans ce
    // garde, elle écrasait celle qu'on venait d'ouvrir.
    if (parcelleAffichee.current !== id) return;
    // Réunie à une autre depuis (un autre appareil, un onglet resté ouvert) :
    // on va sur l'île qui l'a reçue plutôt que de montrer une parcelle vide.
    const hote = (d?.parcel as { fusionneeDans?: string | null } | undefined)?.fusionneeDans;
    if (hote) {
      setActiveParcelId(hote);
      return;
    }
    setParcelDetail((prev) => keepIfSame(prev, d));
  }, []);

  /*
   * La commune autour de la parcelle.
   *
   * Elle se recharge bien plus lentement que la parcelle — un voisin change de
   * culture une fois par jour de jeu, pas toutes les quatre secondes, et le
   * décor se reconstruit à chaque changement. `keepIfSame` fait le reste : une
   * réponse identique ne déclenche aucun rendu.
   */
  const loadVoisinage = useCallback(async (id: string) => {
    const d = await api<{ parcelles: VoisinReel[]; quart?: 0 | 1 | 2 | 3 | null }>(`/parcels/${id}/voisinage`);
    if (parcelleAffichee.current !== id) return;
    setVoisinage((prev) => keepIfSame(prev, d.parcelles));
    // L'orientation de la commune, fixée par le siège : la même vue d'où qu'on regarde.
    setQuartTrame(d.quart ?? null);
  }, []);

  useEffect(() => {
    refreshMeta().catch((e) => setErr(String(e.message ?? e)));
    loadWorld().catch(() => undefined);
    const t = setInterval(() => {
      refreshMeta().catch(() => undefined);
      // Le stock aussi vieillit : le lait et la viande se dégradent sur le
      // tick du serveur, et sans ce rappel le silo restait figé à l'écran
      // pendant des minutes — d'où l'impression qu'ils ne périmaient jamais.
      //
      // Mais seulement une fois connecté : sans jeton, `/auth/me` répond 401,
      // et l'écran de connexion accumulait une erreur toutes les dix secondes
      // dans la console pour une requête qui ne pouvait pas aboutir.
      if (localStorage.getItem(TOKEN_KEY)) refreshPlayer().catch(() => undefined);
    }, 10000);
    return () => clearInterval(t);
  }, [refreshMeta, loadWorld, refreshPlayer]);

  /**
   * `R` tourne, `Échap` renonce.
   *
   * L'idiome est celui de tous les jeux de construction : on n'apprend pas une
   * touche, on la connaît déjà. Les boutons de la barre de pose font la même
   * chose, pour qui ne la connaît pas.
   */
  useEffect(() => {
    if (tool !== "BUILD") return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      if (e.key === "r" || e.key === "R") {
        setBuildRotation((r) => (r + 1) % 4);
      } else if (e.key === "Escape" && pendingBuild) {
        // Échap sort du déménagement comme il annule une pose : le bâtiment
        // reste où il est, et rien n'a été débité.
        if (movingBuildingId) cancelMoveBuilding();
        else setPendingBuild(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tool, pendingBuild, movingBuildingId]);

  /**
   * Raccourcis de bureau.
   *
   * Le jeu n'en avait que deux, `R` et `Échap`, et uniquement en mode
   * construction : impossible de changer d'outil, de vider une sélection ou
   * d'ouvrir un panneau sans la souris. Ils sont volontairement absents au
   * téléphone — un clavier logiciel n'a pas de Ctrl, et rien ne doit changer
   * de comportement selon qu'un clavier Bluetooth est branché ou non.
   *
   * Chaque touche est affichée quelque part dans l'interface : le rail porte
   * les chiffres, la barre de sélection porte Entrée et Échap.
   */
  useEffect(() => {
    if (isMobile || !player || construction) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      if (el?.isContentEditable) return;

      const ctrl = e.ctrlKey || e.metaKey;

      // Ctrl+A : tout ce que l'outil courant peut travailler.
      if (ctrl && (e.key === "a" || e.key === "A")) {
        if (!isFieldWorkTool(tool)) return;
        e.preventDefault();
        setSelectedCells(eligibleCells(tool));
        return;
      }
      // Les autres raccourcis ne doivent jamais voler un Ctrl+C, Ctrl+R…
      if (ctrl || e.altKey) return;

      // Échap dégrade : d'abord le menu, puis la sélection, puis l'outil.
      if (e.key === "Escape") {
        if (cellMenu) setCellMenu(null);
        else if (selectedCells.length) setSelectedCells([]);
        else if (tool !== "SELECT") setTool("SELECT");
        return;
      }
      if (e.key === "Enter") {
        if (selectedCells.length && !busy) {
          e.preventDefault();
          runSelectionAction();
        }
        return;
      }

      const group = groupOf(tool);
      const options = optionsFor(group);
      // Q et E font défiler les options de la famille courante — c'est ce qui
      // remplace, au clavier, la rangée horizontale devenue inatteignable.
      if ((e.key === "q" || e.key === "e") && options.length > 1) {
        const i = options.findIndex((o) => o.tool === tool);
        const step = e.key === "e" ? 1 : -1;
        const next = options[(i + step + options.length) % options.length];
        if (next) setTool(next.tool);
        return;
      }
      if (e.key === "[" || e.key === "]") {
        setBrush((b) => {
          const n = e.key === "]" ? b + 1 : b - 1;
          return (Math.min(3, Math.max(1, n)) as 1 | 2 | 3);
        });
        return;
      }

      const digit = TOOL_GROUPS.find((g) => g.hotkey === e.key);
      if (digit) {
        if (digit.id === "SELL") setShowMarket(true);
        else if (digit.entry) pickTool(digit.entry);
        return;
      }

      if (e.key === "g" || e.key === "G") setShowGarage((v) => !v);
      // « P » comme personnel. Pas « E » : la touche fait déjà défiler les
      // options de l'outil courant, et le badge du rail promettrait un
      // raccourci qui ferait autre chose.
      else if (e.key === "p" || e.key === "P") setShowStaff((v) => !v);
      else if (e.key === "t" || e.key === "T") setShowEta((v) => !v);
      else if (e.key === "m" || e.key === "M") setShowMarket((v) => !v);
      else if (e.key === "c" || e.key === "C") setShowSkills((v) => !v);
      else if ((e.key === "d" || e.key === "D") && !visiting) {
        if (decoOuvert) fermerDeco();
        else setDecoOuvert(true);
      }
      else if (e.key === "?") setShowGuide(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMobile, player?.id, tool, selectedCells, cellMenu, busy, construction, decoOuvert]);

  // Changer de bâtiment ne garde pas la place retenue — un fantôme de silo
  // resté après le passage au poulailler poserait le mauvais. Mais on ne
  // revient pas à rien pour autant : on propose aussitôt une place tenable,
  // sans quoi choisir un bâtiment n'affichait rien du tout sur un écran sans
  // survol, et il fallait deviner qu'il restait une case à toucher.
  //
  // La rotation n'est volontairement pas dans les dépendances : tourner doit
  // faire pivoter le bâtiment sur place, pas le renvoyer au centre.
  //
  // Uniquement sans souris : sur un écran de bureau le survol montre déjà le
  // fantôme à l'instant où l'on passe sur le champ, et le figer d'office
  // retirerait ce suivi sans rien régler.
  useEffect(() => {
    /* Un déménagement pose déjà son fantôme sur la place actuelle du bâtiment :
       le renvoyer au centre de la parcelle ferait perdre au joueur celle qu'il
       cherche justement à quitter. */
    if (movingBuildingId) return;
    const propose = isMobile && tool === "BUILD" ? firstFreeSpot(buildType, buildRotation) : null;
    setPendingBuild(propose);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool, buildType, activeParcelId, isMobile, movingBuildingId]);

  useEffect(() => {
    setPrevPrices((prev) => {
      const next = { ...prev };
      for (const m of market) {
        if (prev[m.commodity] === undefined) next[m.commodity] = m.price;
      }
      return next;
    });
    const t = setTimeout(() => {
      setPrevPrices(Object.fromEntries(market.map((x) => [x.commodity, x.price])));
    }, 4000);
    return () => clearTimeout(t);
  }, [market]);

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      localStorage.removeItem("farmsim_player");
      setBooting(false);
      return;
    }
    api<{ player: Player }>("/auth/me")
      .then(async (me) => {
        // Le monde d'abord : le vol d'approche a besoin du globe peuplé.
        await loadWorld().catch(() => undefined);
        if (me.player.farm?.parcels?.length) {
          arrivalShownRef.current = true;
          setShowArrival(true);
          setActiveParcelId(me.player.farm.parcels[0].id);
        }
        setPlayer(me.player);
        const resume = await api<SessionResume>("/session/resume");
        const poids = resumeImportance(resume);
        if (poids === "modale") {
          setResumeBanner(resume.hint);
          setAbsenceLines((resume.absenceLog ?? []).map((l) => l.text));
        } else if (poids === "toast") {
          setMsg(resume.hint);
        }
        await api("/session/heartbeat", { method: "POST", body: "{}" });
      })
      .catch(() => {
        clearSession();
        setPlayer(null);
      })
      .finally(() => setBooting(false));
  }, []);

  /**
   * Le tutoriel s'ouvre à l'arrivée **sur la ferme**, pas à la connexion.
   *
   * Il se déclenchait dès que `player` existait. Or un compte tout neuf a un
   * joueur bien avant d'avoir une terre : le temps de choisir son continent,
   * sa région et sa parcelle, `player` est déjà là. Le tutoriel s'ouvrait
   * donc **pendant l'installation**, sous l'écran qui la mène — et le moindre
   * geste qui le refermait écrivait sa clé. Il ne revenait jamais.
   *
   * D'où le signalement : « le tuto ne s'affiche pas lors de la première
   * entrée en jeu ». Il s'affichait, mais trop tôt et au mauvais endroit,
   * ce qui revient au même et se voit moins.
   *
   * La dépendance est donc `surSaFerme` : le premier rendu où le joueur a
   * vraiment une parcelle sous les yeux.
   */
  const installe = Boolean(player?.farm?.parcels?.length);
  /**
   * N'a-t-il **jamais rien fait** ?
   *
   * L'expérience est cumulative et ne retombe jamais : un joueur qui a labouré
   * une fois en a. C'est la seule preuve que le serveur détient, et c'est
   * justement ce qu'il fallait — voir le commentaire ci-dessous.
   */
  const debutant = (player?.xp ?? 0) === 0;
  useEffect(() => {
    if (!player) return;
    setGuideFlags(readGuideFlags(player.id));
    if (!installe) return;
    /*
     * Le tutoriel ne se rejoue pas parce qu'on a changé de navigateur.
     *
     * Son marque-page vit dans le stockage local, donc dans **ce** navigateur.
     * C'était sans conséquence tant qu'on revenait toujours par le même — et
     * le lien de réinitialisation vient de casser cette hypothèse : ouvert
     * depuis une application de courrier, il s'affiche dans un navigateur
     * intégré, avec un stockage vierge. Signalé aussitôt : « faut pas
     * renvoyer le tuto quand on réinitialise le mdp, là je viens de l'avoir ».
     *
     * Le même défaut valait déjà pour un nouveau téléphone ou des données de
     * site effacées ; il était seulement plus rare.
     *
     * L'expérience du joueur tranche donc en second recours. Elle vient du
     * serveur, elle suit le compte et non l'appareil, et elle ne peut pas se
     * tromper dans le sens gênant : on ne gagne pas d'expérience sans avoir
     * joué. Le cas inverse — inscrit hier, revenu aujourd'hui sans avoir rien
     * fait — revoit le tutoriel, ce qui est exactement ce qu'il lui faut.
     */
    const dejaVu = localStorage.getItem(playerStorageKey(TUTORIAL_KEY, player.id)) != null;
    if (dejaVu || !debutant) {
      /* Le marque-page manquant est posé maintenant : sans cela, ce navigateur
         reposerait la question à chaque visite, et le « Quoi de neuf » ne
         saurait jamais où il en est. */
      if (!dejaVu) {
        try {
          localStorage.setItem(playerStorageKey(TUTORIAL_KEY, player.id), "1");
        } catch {
          /* Stockage refusé : le tutoriel ne s'affichera pas pour autant,
             c'est l'expérience du joueur qui l'a écarté. */
        }
      }
      /*
       * Le « Quoi de neuf », et seulement pour qui n'a pas besoin du tutoriel.
       *
       * Les deux s'ouvrent au même moment et au même endroit de l'écran : les
       * empiler accueillerait un joueur neuf par deux panneaux superposés. Le
       * tutoriel passe d'abord ; les nouveautés attendent la visite suivante,
       * où elles seront encore là.
       */
      setNouveautes(
        nouveautesNonLues({
          vue: lireNouveauteVue(player.id),
          compteCreeLe: player.createdAt,
        }),
      );
      return;
    }
    const t = window.setTimeout(() => setShowTutorial(true), 600);
    return () => window.clearTimeout(t);
  }, [installe, debutant, player?.id]);

  /*
   * Le serveur sait-il envoyer du courrier ?
   *
   * Une seule fois, au montage, et sans jeton : la porte d'entrée en a besoin
   * avant toute connexion. Un échec vaut « non » — mieux vaut ne pas proposer
   * le lien que promettre un courriel dont on ignore s'il partira.
   */
  useEffect(() => {
    api<{ disponible: boolean }>("/auth/courriel")
      .then((r) => setCourrielDisponible(Boolean(r.disponible)))
      .catch(() => setCourrielDisponible(false));
  }, []);

  useEffect(() => {
    if (!player) return;
    const beat = () => {
      api("/session/heartbeat", { method: "POST", body: "{}" }).catch(() => undefined);
    };
    const t = setInterval(beat, 30_000);
    window.addEventListener("pagehide", beat);
    return () => {
      clearInterval(t);
      window.removeEventListener("pagehide", beat);
    };
  }, [player]);

  /*
   * Toutes ses parcelles de la région, dessinées ensemble depuis le siège.
   *
   * La vue ne dépend plus de la parcelle active : elle part toujours du siège,
   * et chaque parcelle s'y pose à sa case de trame (voir `ferme-composee`).
   * La parcelle active ne dit plus que **où** part le prochain travail.
   */
  const siegeParcelle = player?.farm?.parcels[0] ?? null;
  const enVisite = Boolean(visitOrder && activeParcelId && visitOrder.parcelId === activeParcelId);
  const morceaux = useMemo((): Morceau[] | null => {
    if (!siegeParcelle || quartTrame == null) return null;
    const m = composerFerme(siegeParcelle, player?.farm?.parcels ?? [], quartTrame);
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siegeParcelle?.id, quartTrame, (player?.farm?.parcels ?? []).map((p) => `${p.id}:${p.mapX},${p.mapY},${p.gridW}x${p.gridH}`).join("|")]);
  /** Peut-on composer la vue ? Seulement chez soi, sur une parcelle de la composition. */
  const composable = Boolean(
    morceaux && morceaux.length > 1 && !enVisite && activeParcelId && morceaux.some((m) => m.id === activeParcelId),
  );
  /** La parcelle depuis laquelle on charge la commune : le siège, dès qu'on peut composer. */
  const parcelleDeCommune = composable ? siegeParcelle!.id : activeParcelId;
  /** Le détail des autres parcelles de la composition, tenu à jour. */
  const [detailsAutres, setDetailsAutres] = useState<Record<string, NonNullable<typeof parcelDetail>>>({});
  const idsAutres = composable ? morceaux!.map((m) => m.id).filter((id) => id !== activeParcelId) : [];
  const cleAutres = idsAutres.join("|");
  useEffect(() => {
    if (!cleAutres) return;
    let vivant = true;
    const charger = () => {
      for (const id of cleAutres.split("|")) {
        api<NonNullable<typeof parcelDetail>>(`/parcels/${id}`)
          .then((d) => {
            if (!vivant || !d) return;
            setDetailsAutres((avant) => (avant[id] && JSON.stringify(avant[id]) === JSON.stringify(d) ? avant : { ...avant, [id]: d }));
          })
          .catch(() => undefined);
      }
    };
    charger();
    const t = setInterval(charger, 6000);
    return () => {
      vivant = false;
      clearInterval(t);
    };
  }, [cleAutres]);
  /* La parcelle qu'on quitte garde sa dernière lecture : elle reste dessinée
     telle quelle, sans trou le temps d'une requête. */
  useEffect(() => {
    if (parcelDetail?.parcel?.id) {
      const id = parcelDetail.parcel.id;
      setDetailsAutres((avant) => (avant[id] === parcelDetail ? avant : { ...avant, [id]: parcelDetail }));
    }
  }, [parcelDetail]);
  /*
   * La vue ne se compose qu'une fois **toutes** les parcelles lues.
   *
   * Composée au fil des réponses, l'île grandissait morceau par morceau au
   * chargement — quatre reconstructions de la scène, et des champs qui
   * surgissaient un à un. On attend qu'elles soient toutes là : une seule
   * bascule, d'un coup.
   */
  const composee = composable && idsAutres.every((id) => detailsAutres[id]);
  /** La parcelle depuis laquelle on dessine. */
  const parcelleDeVue = composee ? siegeParcelle!.id : activeParcelId;
  /** Le décalage de la parcelle active dans la vue. */
  const decalActif = (composee && morceaux?.find((m) => m.id === activeParcelId)) || { dx: 0, dy: 0 };
  /** Le détail d'une parcelle de la composition : l'active en direct, les autres en cache. */
  const detailDe = (id: string) => (id === activeParcelId ? parcelDetail : detailsAutres[id]) ?? null;
  /** Qui possède chaque case de la vue. */
  const proprio = useMemo(
    () =>
      composee && morceaux
        ? proprietaires(morceaux, (id) => (id === activeParcelId ? parcelDetail?.parcel?.cells : detailsAutres[id]?.parcel?.cells))
        : new Map<string, string>(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [composee, morceaux, activeParcelId, parcelDetail?.parcel?.cells, detailsAutres],
  );
  /** Une case de la vue, dans le repère de sa parcelle. */
  const caseLocale = (gx: number, gy: number) =>
    composee && morceaux
      ? versLocal(gx, gy, morceaux, proprio, activeParcelId ?? "")
      : { id: activeParcelId ?? "", x: gx, y: gy };
  /**
   * Passer la main à une autre parcelle, sans rien changer à l'écran.
   *
   * Son détail est déjà là (la vue le dessine) : on le pose tout de suite,
   * pour que l'outil sache sur-le-champ quelles cases sont libres.
   */
  const garderSelection = useRef(false);
  /** La case survolée, dans le repère de la vue (toutes parcelles). */
  const [survolVue, setSurvolVue] = useState<{ x: number; y: number } | null>(null);
  function prendreParcelle(id: string, garder = false) {
    if (id === activeParcelId) return;
    const d = detailsAutres[id];
    if (d) setParcelDetail(d);
    /*
     * La sélection se vide **ici**, pas dans l'effet de changement de parcelle.
     *
     * L'effet passait après celui qui rejoue le geste : la case touchée était
     * retenue, puis effacée dans la même image — il fallait toucher deux fois
     * l'autre parcelle pour qu'elle prenne. On vide tout de suite, et l'effet
     * laisse faire.
     */
    if (!garder) setSelectedCells([]);
    garderSelection.current = true;
    parcelleAffichee.current = id;
    setActiveParcelId(id);
  }

  /**
   * Le geste fait sur une autre de ses parcelles, rejoué une fois qu'elle est là.
   *
   * Toucher une case de sa parcelle voisine la rend active — la vue compense
   * le déplacement, rien ne saute à l'écran. Mais l'outil ne peut agir qu'avec
   * les données de **cette** parcelle : quelles cases sont semées, lesquelles
   * sont libres. On garde donc le geste, et on le rejoue quand elles arrivent.
   *
   * Sans cela il aurait fallu toucher deux fois : une pour « aller » sur la
   * parcelle, une pour agir. C'est précisément la démarche qu'on supprime.
   */
  const gesteApresBascule = useRef<{
    parcelId: string;
    x: number;
    y: number;
    mods: PointerMods;
    /** Un clic du mode construction (poser, peindre, acheter un lot). */
    construction?: boolean;
    frac?: { fx: number; fy: number };
    /** Un tracé du mode construction, à reprendre en entier. */
    trace?: { x: number; y: number }[];
  } | null>(null);
  useEffect(() => {
    const attente = gesteApresBascule.current;
    if (!attente || parcelDetail?.parcel.id !== attente.parcelId) return;
    gesteApresBascule.current = null;
    if (attente.trace) void finirTraceConstruction(attente.trace);
    else if (attente.construction) cliqueConstruction(attente.x, attente.y, attente.mods, attente.frac);
    else void applyToolOnCell(attente.x, attente.y, attente.mods);
    // `applyToolOnCell` change à chaque rendu : c'est l'arrivée de la parcelle
    // qui déclenche, rien d'autre.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parcelDetail]);

  useEffect(() => {
    if (!activeParcelId) return;
    loadParcel(activeParcelId).catch((e) => setErr(String(e.message ?? e)));
    loadLivestock(activeParcelId);
    const t = setInterval(() => {
      loadParcel(activeParcelId).catch(() => undefined);
      loadLivestock(activeParcelId);
    }, 4000);
    return () => clearInterval(t);
  }, [activeParcelId, loadParcel, loadLivestock]);

  /*
   * Une sélection appartient à sa parcelle.
   *
   * Les cases retenues sont des coordonnées nues — « 4,7 », « 5,7 ». Elles ne
   * disent pas sur quel champ elles ont été prises, si bien qu'en changeant de
   * parcelle on emportait les cent trente-cinq cases de la précédente : elles
   * se rallumaient sur le nouveau champ, la barre proposait toujours
   * « Semer · 135 cases », et valider aurait travaillé ici ce qu'on avait
   * désigné là-bas. Reproduit en jeu, sélection héritée à l'écran.
   *
   * Le survol, le menu de case et le fantôme de bâtiment sont du même bois :
   * ils pointent une case d'un champ qu'on ne regarde plus.
   */
  useEffect(() => {
    setHoverCell(null);
    setCellMenu(null);
    if (garderSelection.current) {
      garderSelection.current = false;
      return;
    }
    setSelectedCells([]);
    setCellMenu(null);
    setPendingBuild(null);
  }, [activeParcelId]);

  useEffect(() => {
    if (!parcelleDeCommune) {
      setVoisinage([]);
      return;
    }
    /*
     * La commune change de parcelle : on la **recentre** sur la nouvelle.
     *
     * On la vidait, pour ne pas laisser un instant les voisins de l'ancienne
     * autour de la nouvelle. Mais une commune vide fait retomber la campagne
     * sur son damier de décor, tiré au sort : passer à sa parcelle d'à côté
     * faisait apparaître une seconde un paysage inventé, puis le vrai.
     *
     * Or les cases de la carte sont relatives à la parcelle active : si la
     * nouvelle y figure, il suffit de décaler toutes les autres de sa place.
     * Le résultat est exact, et le serveur n'a plus qu'à le confirmer. Une
     * parcelle hors de la commune connue — un nom cliqué dans « Mes
     * parcelles », loin d'ici — repart de rien, comme avant.
     */
    setVoisinage((avant) => {
      const cible = avant.find((v) => v.id === parcelleDeCommune);
      if (!cible) return [];
      return avant.map((v) => ({ ...v, col: v.col - cible.col, rang: v.rang - cible.rang }));
    });
    loadVoisinage(parcelleDeCommune).catch(() => undefined);
    const t = setInterval(() => loadVoisinage(parcelleDeCommune).catch(() => undefined), 45_000);
    return () => clearInterval(t);
  }, [parcelleDeCommune, loadVoisinage]);

  useEffect(() => {
    if (!player || !activeParcelId) return;
    const beat = () => {
      const cell = selectedCells[0] ?? { x: 0, y: 0 };
      api(`/parcels/${activeParcelId}/presence`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id, x: cell.x, y: cell.y }),
      }).catch(() => undefined);
    };
    beat();
    const t = setInterval(beat, 8000);
    return () => clearInterval(t);
  }, [player?.id, activeParcelId, selectedCells]);

  // L’hôtel des ventes bouge sans nous : d'autres joueurs déposent et achètent.
  useEffect(() => {
    if (!player) return;
    loadListings(player.id);
    loadDeliveries(player.id);
    loadFutures();
    const t = setInterval(() => {
      loadListings(player.id);
      loadDeliveries(player.id);
      loadFutures();
    }, 8000);
    return () => clearInterval(t);
  }, [player?.id, loadListings, loadDeliveries]);
  const freeParcels = useMemo(
    () =>
      zones.flatMap((z) =>
        z.parcels
          .filter((p) => !p.farmId || p.npc)
          .map((p) => ({ ...p, zone: { code: z.code, name: z.name, koppen: z.koppen } })),
      ),
    [zones],
  );

  const ownedParcels = player?.farm?.parcels ?? [];
  /** Le siège, et si l'on joue ailleurs (une autre de ses parcelles). */
  const siegeId = ownedParcels[0]?.id ?? null;
  const horsDuSiege = Boolean(siegeId && activeParcelId && activeParcelId !== siegeId && ownedParcels.some((p) => p.id === activeParcelId));
  /**
   * Le joueur est-il vraiment installé ?
   *
   * Un compte existe bien avant d'avoir une terre — tout le temps de choisir
   * son continent et sa parcelle. Distinguer les deux est ce qui décide quand
   * la musique démarre et quand le tutoriel s'ouvre.
   */
  const surSaFerme = Boolean(player && ownedParcels.length);
  parcellesAEtable.current = ownedParcels
    .filter((p) => (p.buildings ?? []).some((b) => kindForBarn(b.type) !== null))
    .map((p) => p.id);
  const visiting = Boolean(
    visitOrder && activeParcelId && visitOrder.parcelId === activeParcelId,
  );
  const homeOwner =
    parcelDetail?.parcel?.farm?.user?.displayName ?? visitOrder?.clientName ?? null;

  /** Parcelles libres ou PNJ des régions déjà exploitées — tout le voisinage, pas seulement collé. */
  const expandableParcelIds = useMemo(() => {
    const ownedZones = new Set(ownedParcels.map((op) => op.zone?.code));
    const ids = freeParcels
      .filter((fp) =>
        ownedParcels.length === 0 ? !fp.farmId : ownedZones.has(fp.zone?.code),
      )
      .map((p) => p.id);
    return new Set(ids);
  }, [freeParcels, ownedParcels]);

  const parcel = parcelDetail?.parcel;
  const gw = parcel?.gridW ?? 12;
  const gh = parcel?.gridH ?? 12;
  const grid = useMemo(() => {
    const cells = parcel?.cells ?? [];
    return cells.map((c) => ({ ...c, manuredUntil: manureStain[`${c.x},${c.y}`] }));
  }, [parcel?.cells, manureStain]);

  /*
   * Le domaine et sa grille d'occupation.
   *
   * La même fonction que le serveur : un fantôme vert ici est une pose que le
   * serveur accepte, et la raison d'un refus est la sienne, mot pour mot.
   */
  const domaine = parcelDetail?.domaine ?? null;
  const amenagements = useMemo(() => parcel?.amenagements ?? [], [parcel?.amenagements]);
  const bornesIci = useMemo(
    (): BornesDomaine => domaine?.bornes ?? { minX: 0, minY: 0, maxX: gw, maxY: gh },
    [domaine?.bornes, gw, gh],
  );
  const grilleDomaine = useMemo(
    () => construireGrille({ bornes: bornesIci, cells: grid, amenagements }),
    [bornesIci, grid, amenagements],
  );
  /**
   * Ce que la vue dessine quand toutes ses parcelles sont ensemble.
   *
   * Chaque parcelle apporte ses cases, ses bâtiments, sa pousse et son décor,
   * décalés à sa place dans le repère du siège. Nul hors composition : la vue
   * reçoit alors la parcelle active seule, comme avant.
   */
  const vueComposee = useMemo(() => {
    if (!composee || !morceaux || !siegeParcelle) return null;
    const cells: (Cell & { manuredUntil?: number })[] = [];
    const buildings: Building[] = [];
    const sims: NonNullable<typeof parcelDetail>["cellSims"] = [];
    const amen: ObjetPose[] = [];
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const etendre = (x0: number, y0: number, x1: number, y1: number) => {
      minX = Math.min(minX, x0); minY = Math.min(minY, y0);
      maxX = Math.max(maxX, x1); maxY = Math.max(maxY, y1);
    };
    for (const m of morceaux) {
      const d = m.id === activeParcelId ? parcelDetail : detailsAutres[m.id];
      const cs = m.id === activeParcelId ? grid : (d?.parcel.cells ?? []);
      if (!d) continue;
      cells.push(...decaler(cs, m.dx, m.dy));
      buildings.push(...decalerOrigines(d.parcel.buildings ?? [], m.dx, m.dy));
      sims.push(...decaler(d.cellSims ?? [], m.dx, m.dy));
      amen.push(...decalerOrigines(d.parcel.amenagements ?? [], m.dx, m.dy));
      const b = d.domaine?.bornes;
      if (b) etendre(b.minX + m.dx, b.minY + m.dy, b.maxX + m.dx, b.maxY + m.dy);
      etendre(m.dx, m.dy, m.dx + m.w, m.dy + m.h);
      for (const c of cs) etendre(c.x + m.dx, c.y + m.dy, c.x + m.dx + 1, c.y + m.dy + 1);
    }
    const dSiege = siegeParcelle.id === activeParcelId ? parcelDetail : detailsAutres[siegeParcelle.id];
    if (!dSiege) return null;
    const bSiege = dSiege.domaine?.bornes ?? { minX: 0, minY: 0, maxX: siegeParcelle.gridW, maxY: siegeParcelle.gridH };
    return {
      cells,
      buildings,
      sims,
      amenagements: amen,
      bornes: { minX, minY, maxX, maxY } as BornesDomaine,
      fricheDans: bSiege as BornesDomaine,
      gridW: siegeParcelle.gridW,
      gridH: siegeParcelle.gridH,
      domaineSiege: dSiege.domaine ?? null,
    };
  }, [composee, morceaux, siegeParcelle, activeParcelId, parcelDetail, detailsAutres, grid]);
  /** La campagne du siège : c'est depuis lui que la vue composée se dessine. */
  const campagneDuSiege = useMemo(
    () =>
      (vueComposee?.domaineSiege?.campagne ?? []).map((c) => ({
        x: c.x,
        y: c.y,
        sol: c.sol,
        revetement: null,
        kind: "EMPTY",
        forme: c.forme,
        niveau: c.niveau,
        boiseDepuis: c.boiseDepuis,
        fleurie: c.fleurie,
      })),
    [vueComposee?.domaineSiege?.campagne],
  );
  /**
   * À quelle parcelle s'adresse un geste du mode construction.
   *
   * Une case d'une de ses parcelles : celle-là. Ailleurs, c'est la campagne,
   * et la campagne appartient au domaine du siège.
   */
  const parcelleDeConstruction = (gx: number, gy: number): { id: string; x: number; y: number } => {
    if (!composee || !morceaux || !siegeParcelle) return { id: activeParcelId ?? "", x: gx - decalActif.dx, y: gy - decalActif.dy };
    if (proprio.has(`${gx},${gy}`)) return caseLocale(gx, gy);
    return { id: siegeParcelle.id, x: gx, y: gy };
  };
  /** Un tracé de construction, une fois la bonne parcelle active. */
  function finirTraceConstruction(cells: { x: number; y: number }[]) {
    if (armeTracable) return tracerObjets(cells);
    return peindreTerrain(cells);
  }
  /**
   * Les cases d'un tracé, pour la parcelle où il a commencé.
   *
   * Un tracé qui part d'une autre de ses parcelles la fait passer active
   * (sans rien changer à l'écran) ; il s'arrête au bord de celle-ci.
   */
  const casesDuTrace = (vues: readonly { x: number; y: number }[]) => {
    const premiere = vues[0];
    if (!premiere || !composee) return decaler(vues, -decalActif.dx, -decalActif.dy);
    const id = caseLocale(premiere.x, premiere.y).id;
    if (id && id !== activeParcelId) {
      strokeBase.current = [];
      prendreParcelle(id, true);
    }
    return casesDe(vues, id);
  };
  /** La sélection, posée dans la vue (une même liste tant qu'elle ne change pas). */
  const selectionVue = useMemo(
    () => decaler(selectedCells, decalActif.dx, decalActif.dy),
    [selectedCells, decalActif.dx, decalActif.dy],
  );
  /** La commune, sans les parcelles que la vue dessine déjà avec le siège. */
  const voisinageVue = useMemo(
    () =>
      composee && morceaux && siegeParcelle
        ? voisinage.map((v) =>
            v.id !== siegeParcelle.id && morceaux.some((m) => m.id === v.id) ? { ...v, fusionneeDans: siegeParcelle.id } : v,
          )
        : voisinage,
    [composee, morceaux, siegeParcelle, voisinage],
  );
  // Pour les essais : ce que la vue composée a posé, et où.
  (window as unknown as { __fermeComposee?: unknown }).__fermeComposee = {
    composee,
    morceaux,
    actif: activeParcelId,
    cases: vueComposee?.cells.length ?? 0,
    autres: Object.keys(detailsAutres),
  };
  /** Une liste de cases de la parcelle active, posée dans la vue. */
  const enVue = <T extends { x: number; y: number }>(l: readonly T[]): T[] => decaler(l, decalActif.dx, decalActif.dy);
  /** Cases touchées dans la vue, gardées pour la parcelle `id` et rendues dans son repère. */
  const casesDe = (l: readonly { x: number; y: number }[], id: string) =>
    l.flatMap((c) => {
      const loc = caseLocale(c.x, c.y);
      return loc.id === id ? [{ x: loc.x, y: loc.y }] : [];
    });

  /** Les habitats de la ferme, lus comme le serveur les lit : pour la carte. */
  const lectureHabitats = useMemo(() => {
    const ferme = lireHabitats({ cells: grid, amenagements, courante: hydrologie(grid).courante });
    const camp = domaine?.campagne ?? [];
    if (!camp.length) return ferme;
    const dehors = lireHabitats({ cells: camp, campagne: true, courante: hydrologie(camp).courante });
    const surfaces = { ...ferme.surfaces };
    for (const h of Object.keys(surfaces) as Habitat[]) surfaces[h] += dehors.surfaces[h];
    return { parCase: new Map([...ferme.parCase, ...dehors.parCase]), surfaces, diversite: Math.max(ferme.diversite, dehors.diversite) };
  }, [grid, amenagements, domaine?.campagne]);
  const [carteHabitats, setCarteHabitats] = useState(false);
  const [carnetOuvert, setCarnetOuvert] = useState(false);
  /*
   * Une première observation se fête. On compare le carnet à celui de la
   * lecture d'avant : la première lecture ne fête rien (c'est l'état de la
   * ferme, pas une découverte), les suivantes fêtent ce qui est nouveau.
   */
  const carnetPrec = useRef<Set<string> | null>(null);
  const carnetIci = domaine?.biodiversite?.carnet;
  useEffect(() => {
    if (!carnetIci) return;
    const codes = new Set(Object.keys(carnetIci));
    const avant = carnetPrec.current;
    carnetPrec.current = codes;
    if (!avant) return;
    const neuves = [...codes].filter((c) => !avant.has(c));
    neuves.forEach((code, i) => {
      const e = espece(code);
      if (!e) return;
      window.setTimeout(() => {
        jouerSon("decouverte");
        flashToast(`${e.icone} Première observation : ${e.nom} ! · entrée au carnet de nature`);
      }, 400 + i * 2600);
    });
  }, [carnetIci]);
  /** L'eau du domaine, et la forme des coins de chaque case d'eau. */
  const eauxSet = useMemo(
    () =>
      new Set([
        ...grid.filter((c) => c.sol === "EAU").map((c) => cleCase(c.x, c.y)),
        // La campagne est hors des bornes de la ferme : les deux ne se touchent pas.
        ...(domaine?.campagne ?? []).filter((c) => c.sol === "EAU").map((c) => cleCase(c.x, c.y)),
      ]),
    [grid, domaine?.campagne],
  );
  /** La campagne façonnée autour de la ferme, et ce qu'on n'y peut pas toucher. */
  const campagneCases = useMemo(() => domaine?.campagne ?? [], [domaine?.campagne]);
  const [campagneBloquee, setCampagneBloquee] = useState<ReadonlySet<string>>(() => new Set());
  /** La campagne telle que la vue la dessine. */
  const campagneTerrain = useMemo(
    () =>
      campagneCases.map((c) => ({
        x: c.x,
        y: c.y,
        sol: c.sol,
        revetement: null,
        kind: "EMPTY",
        forme: c.forme,
        niveau: c.niveau,
        boiseDepuis: c.boiseDepuis,
        fleurie: c.fleurie,
      })),
    [campagneCases],
  );
  const formeDe = (x: number, y: number) =>
    grid.find((c) => c.x === x && c.y === y)?.forme ?? campagneCases.find((c) => c.x === x && c.y === y)?.forme ?? 0;
  /** La plus grande étendue d'eau, en cases — pour fêter les paliers. */
  const plusGrandLac = (cells: readonly { x: number; y: number; sol?: string | null }[]) =>
    Math.max(0, ...etenduesEau(cells).map((z) => z.length));

  /**
   * Seules les cases de champ se cultivent : un pré, un étang, un chemin non.
   *
   * Sauf la charrue sur un pré nu : le labourer le remet en champ. C'est ce
   * qui rend leur terre aux carrés où s'élevaient d'anciens bâtiments.
   */
  const surChamps = useCallback(
    (cells: { x: number; y: number }[]) =>
      cells.filter((c) => {
        const k = grilleDomaine.cases.get(cleCase(c.x, c.y));
        if (k == null || k.revetement) return false;
        if (k.sol === "CHAMP") return true;
        return tool === "PLOW" && k.sol === "PRE" && grid.some((g) => g.x === c.x && g.y === c.y && g.kind === "EMPTY");
      }),
    [grilleDomaine, tool, grid],
  );

  /**
   * Le parc de la ferme, tel qu'il se voit sur la cour.
   *
   * Un engin garé occupait une case de champ ; il est maintenant rangé sur une
   * aire hors grille. Seule exception : la machine rentrée au hangar, qui est
   * sous un toit et n'a rien à faire dehors.
   */
  const parkedMachines = useMemo(() => {
    const machines = visiting ? (parcel?.machines ?? []) : (player?.farm?.machines ?? []);
    return machines
      .filter((m) => !(m as { storedInBuildingId?: string | null }).storedInBuildingId)
      .map((m) => ({
        id: m.id,
        type: (m.type as MachineType) ?? "TRACTOR",
        tier: asTier((m as { tier?: number }).tier),
        // Sur la parcelle d'un voisin, l'API ne donne que le type : l'état
        // reste au propriétaire, et la machine s'affiche alors comme neuve.
        condition: (m as { condition?: number }).condition,
      }));
  }, [parcel?.machines, player?.farm?.machines, visiting]);
  const zoneName = parcel?.zone?.name ?? ownedParcels[0]?.zone?.name ?? "Votre région";
  const koppen = parcel?.zone?.koppen ?? "Cfb";
  const homeCity = parcel?.zone?.city ?? ownedParcels[0]?.zone?.city ?? "";
  const climateLabel = parcel?.zone?.climateLabel ?? "";
  /**
   * L'horloge du jeu, relue chaque minute.
   *
   * La saison se calcule à partir de l'heure courante ; sans rien pour
   * redessiner, elle ne changeait à l'écran qu'au prochain rafraîchissement
   * venu d'ailleurs. Une minute suffit largement pour une journée de quinze.
   */
  const [horloge, setHorloge] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setHorloge(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  /**
   * Pendant un chantier, l'horloge bat à la seconde.
   *
   * Le compte à rebours du bandeau lisait la même horloge que les saisons —
   * relue chaque minute. Sur un chantier d'une minute quarante, il affichait
   * donc « 1 min 40 » d'un bout à l'autre, puis « terminé ». Un temps qui ne
   * descend pas ne se lit pas comme une attente, mais comme un blocage. La
   * seconde ne bat que le temps du chantier : hors de là, rien à redessiner.
   */
  /*
   * L'arbre se relit à l'ouverture de l'écran des compétences.
   *
   * Plusieurs gestes l'ouvrent — l'onglet du bandeau, une touche, un lien.
   * Charger depuis chacun d'eux, c'était garantir l'oubli du suivant : on
   * écoute donc l'état, pas le geste.
   */
  useEffect(() => {
    if (!showSkills || !player) return;
    let vivant = true;
    void api<{ skills: SkillView[]; bonuses?: SkillBonusView }>(`/players/${player.id}/skills`)
      .then((r) => {
        if (!vivant) return;
        setSkills(r.skills ?? []);
        // Le serveur borne déjà chaque levier : l'écran affiche sa somme, il
        // n'en refait pas une deuxième qui pourrait diverger.
        setSkillBonuses(r.bonuses ?? null);
      })
      .catch(() => {
        /* L'écran reste ouvert et le dit : refermer la fenêtre sur un échec
           réseau ferait croire à un clic manqué. */
      });
    return () => {
      vivant = false;
    };
  }, [showSkills, player?.id, player?.xp]);

  /**
   * Remonte la scène quand le joueur change la qualité graphique.
   *
   * Ombres, anticrénelage et densité de pixels se fixent à la création du
   * contexte WebGL : un rendu déjà monté ne les relit jamais. Sans ce
   * compteur dans la clé de la vue, choisir « Élevée » ne changerait rien à
   * l'écran, et le réglage passerait pour cassé.
   */
  const [qualiteVue, setQualiteVue] = useState(0);

  const chantierEnCours = chantiers.length > 0;
  useEffect(() => {
    if (!chantierEnCours) return;
    setHorloge(Date.now());
    const t = setInterval(() => setHorloge(Date.now()), 1_000);
    return () => clearInterval(t);
  }, [chantierEnCours]);

  const continentName = parcel?.zone?.continentName ?? "";
  const homeContinentCode =
    parcel?.zone?.continentCode ?? ownedParcels[0]?.zone?.continentCode ?? null;
  const hemisphere = (parcel?.zone?.hemisphere as "N" | "S" | undefined) ?? "N";
  const season = currentSeason(hemisphere, horloge);
  /**
   * Où l'on en est dans la saison — « jour 3 sur 7 ».
   *
   * Le rail n'affichait que le nom de la saison. Elle durait quinze minutes,
   * soit un seul jour de jeu, et personne ne pouvait s'en rendre compte : on
   * lisait « Été » puis « Automne » sans avoir rien fait entre les deux. Une
   * saison de dix heures ne se voit pas davantage si on ne la compte pas —
   * surtout depuis qu'elle ne tombe plus sur un jour de la semaine, et qu'on
   * ne peut donc plus la déduire du calendrier réel.
   */
  const jourDeSaison = dayOfSeason(horloge, hemisphere);
  const zoneCode =
    parcel?.zone?.code ??
    ownedParcels[0]?.zone?.code ??
    zones[0]?.code ??
    "FR-BEAUCE";
  const localWeather =
    parcelDetail?.weather?.state ??
    weather.find((w) => w.zoneCode === zoneCode)?.state ??
    "CLEAR";
  const weatherLabel = WEATHER_LABELS[localWeather] ?? localWeather;

  /** Les autres joueurs présents — jamais soi-même. */
  const voisinsEnLigne = onlinePlayers.filter((p) => p.online && p.id !== player?.id);

  /**
   * Annonce le passage d'une saison à l'autre.
   *
   * Le ciel change tout seul, mais un changement de décor sans un mot laisse
   * douter de ce qu'on vient de voir — d'autant que la saison décide de la
   * pousse de l'herbe et du froid que subissent les bêtes. On ne l'annonce
   * pas au premier rendu : arriver en été n'est pas « passer à l'été ».
   */
  useEffect(() => {
    if (!player) return;
    const avant = lastSeasonRef.current;
    lastSeasonRef.current = season;
    if (avant === null || avant === season) return;
    flashToast(`${SEASON_NAMES[season]} — ${SEASON_HINTS[season]}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [season, player?.id]);

  /**
   * Le son se réveille au premier geste, jamais avant.
   *
   * Un navigateur refuse de faire du bruit sur une page où l'on n'a pas
   * encore cliqué — et il a raison : une page qui se met à jouer de la
   * musique toute seule est une page qu'on ferme. On attend donc le premier
   * clic ou la première touche, puis on n'écoute plus.
   */
  useEffect(() => {
    const reveil = () => reveillerAudio();
    const opts = { once: true, passive: true } as const;
    window.addEventListener("pointerdown", reveil, opts);
    window.addEventListener("keydown", reveil, opts);
    return () => {
      window.removeEventListener("pointerdown", reveil);
      window.removeEventListener("keydown", reveil);
    };
  }, []);

  /**
   * La musique suit la saison.
   *
   * On l'annonce à chaque rendu où la saison est connue : le moteur ignore
   * les répétitions et ne déclenche le fondu qu'au vrai changement. C'est
   * plus sûr que de guetter la transition ici, où un rechargement de partie
   * la ferait manquer.
   */
  useEffect(() => {
    if (!surSaFerme) return;
    saisonAudio(season);
  }, [season, surSaFerme]);

  /**
   * On n'entend que les bêtes qu'on possède.
   *
   * Une poule sur une exploitation sans volaille est un mensonge, et un
   * mensonge sonore décrédibilise tout le décor autour.
   */
  useEffect(() => {
    const especes = new Set<SonId>();
    for (const b of barns) {
      const k = b.herd?.kind;
      if (k === "COW") especes.add("vache");
      else if (k === "SHEEP") especes.add("mouton");
      else if (k === "PIG") especes.add("cochon");
      else if (k === "HEN") especes.add("poule");
    }
    reglerCheptel([...especes]);
  }, [barns]);

  const avgProgress = useMemo(() => {
    const sims = parcelDetail?.cellSims ?? [];
    if (!sims.length) return 0;
    return sims.reduce((a, s) => a + s.sim.progress, 0) / sims.length;
  }, [parcelDetail]);

  /** Troupeaux visibles : à l’étable, ou dehors dans l’enclos. */
  const grazingHerds = useMemo((): GrazingHerd[] => {
    const all = parcel?.buildings ?? [];
    const now = Date.now();
    const out: GrazingHerd[] = [];
    for (const barn of barns) {
      const herd = barn.herd;
      if (!herd || herd.size <= 0) continue;
      const barnB = all.find((b) => b.id === barn.buildingId);
      if (!barnB) continue;
      const barnDef = BUILDING_DEFS[barnB.type];
      // L'adjacence se juge sur l'emprise **posée**, orientation comprise —
      // comme le fait déjà le serveur. Lire `def.w × def.h` déclarait collés
      // deux bâtiments qui ne se touchent pas, ou l'inverse, dès qu'un des
      // deux était tourné d'un quart : une porcherie 2×3 tournée occupe 3×2.
      const barnBox = {
        originX: barnB.originX,
        originY: barnB.originY,
        ...orientedFootprint(barnB.type, barnB.rotation ?? 0),
      };
      const yardType = barn.yardType;
      const paddockB = all.find((b) => {
        if (b.type !== yardType) return false;
        return isPaddockAdjacent(barnBox, {
          originX: b.originX,
          originY: b.originY,
          ...orientedFootprint(yardType, b.rotation ?? 0),
        });
      });
      const outside = Boolean(herd.grazingUntil && herd.grazingUntil > now && paddockB);
      const pDef = paddockB ? BUILDING_DEFS[yardType] : barnDef;
      out.push({
        buildingId: barn.buildingId,
        animals: herd.size,
        kind: herd.kind,
        sheared: herd.kind === "SHEEP" && !herd.canShear,
        // Ce que la simulation sait déjà de l'élevage, la parcelle le montre :
        // le poil terne et l'échine creuse d'un lot mal tenu, le pis plein
        // d'un lot qu'on n'a pas trait. Ces deux jauges n'étaient visibles
        // que dans un panneau.
        welfare: Math.max(
          0,
          Math.min(1, welfareIndex(herd.happiness) - (herd.hungry ? 0.3 : 0) - (herd.atRisk ? 0.3 : 0)),
        ),
        yield: herd.collectProgress ?? 0,
        out: outside,
        barn: barnBox,
        paddock: paddockB
          ? {
              originX: paddockB.originX,
              originY: paddockB.originY,
              w: pDef.w,
              h: pDef.h,
            }
          : barnBox,
      });
    }
    return out;
  }, [barns, parcel?.buildings]);
  /** Les troupeaux de la parcelle active, posés dans la vue (même liste tant qu'ils ne bougent pas). */
  const troupeauxVue = useMemo(
    () =>
      !decalActif.dx && !decalActif.dy
        ? grazingHerds
        : grazingHerds.map((g) => ({
            ...g,
            barn: { ...g.barn, originX: g.barn.originX + decalActif.dx, originY: g.barn.originY + decalActif.dy },
            paddock: { ...g.paddock, originX: g.paddock.originX + decalActif.dx, originY: g.paddock.originY + decalActif.dy },
          })),
    [grazingHerds, decalActif.dx, decalActif.dy],
  );

  const hayInStock = useMemo(
    () => (player?.farm?.inventory ?? []).find((i) => i.itemCode === "HAY")?.qty ?? 0,
    [player?.farm?.inventory],
  );

  const maizeInStock = useMemo(
    () => (player?.farm?.inventory ?? []).find((i) => i.itemCode === "MAIZE")?.qty ?? 0,
    [player?.farm?.inventory],
  );

  const barleyInStock = useMemo(
    () => (player?.farm?.inventory ?? []).find((i) => i.itemCode === "BARLEY")?.qty ?? 0,
    [player?.farm?.inventory],
  );

  const wheatInStock = useMemo(
    () => (player?.farm?.inventory ?? []).find((i) => i.itemCode === "WHEAT")?.qty ?? 0,
    [player?.farm?.inventory],
  );

  const silageInStock = useMemo(
    () => (player?.farm?.inventory ?? []).find((i) => i.itemCode === "SILAGE")?.qty ?? 0,
    [player?.farm?.inventory],
  );

  /** Paille en silo : la litière du troupeau, achetée au céréalier ou pressée. */
  const strawInStock = useMemo(
    () => (player?.farm?.inventory ?? []).find((i) => i.itemCode === "STRAW")?.qty ?? 0,
    [player?.farm?.inventory],
  );

  /** Tonnage total en silo — affiché sur le bouton pour appeler à vendre. */
  const totalStockTons = useMemo(
    () => (player?.farm?.inventory ?? []).reduce((sum, i) => sum + i.qty, 0),
    [player?.farm?.inventory],
  );

  /** Cases réellement récoltables : mûres et pas encore perdues. */
  const readyCellCount = useMemo(
    () => (parcelDetail?.cellSims ?? []).filter((s) => s.sim.ready && !s.sim.lost).length,
    [parcelDetail],
  );

  const silageReadyCount = useMemo(
    () =>
      (parcelDetail?.cellSims ?? []).filter((s) => {
        const cell = (parcel?.cells ?? []).find((c) => c.x === s.x && c.y === s.y);
        return cell?.crop === "MAIZE" && !s.sim.lost && s.sim.progress >= SILAGE_MIN_PROGRESS;
      }).length,
    [parcelDetail, parcel?.cells],
  );

  /**
   * L'ensileuse au hangar — c'est elle, et non un bouton, qui fait l'ensilage.
   * Une machine en panne ou trop usée ne compte pas : le serveur la refuserait.
   */
  const hasForageHarvester = useMemo(
    () =>
      (player?.farm?.machines ?? []).some(
        (m) =>
          m.type === "FORAGE_HARVESTER" &&
          !m.breakdown &&
          m.condition >= (MACHINE_DEFS.FORAGE_HARVESTER?.minCondition ?? 15),
      ),
    [player?.farm?.machines],
  );

  const strawCellCount = useMemo(
    () => (parcel?.cells ?? []).filter((c) => (c.strawTons ?? 0) > 0).length,
    [parcel?.cells],
  );
  const baleCellCount = useMemo(
    () => (parcel?.cells ?? []).filter((c) => (c.baleCount ?? 0) > 0).length,
    [parcel?.cells],
  );

  const guideSnapshot: GuideSnapshot = useMemo(() => {
    const cells = parcel?.cells ?? [];
    const inv = player?.farm?.inventory ?? [];
    const stock = (code: string) => inv.filter((i) => i.itemCode === code).reduce((s, i) => s + i.qty, 0);
    return {
      spec: player?.specialization ?? "CEREALIER",
      plantedCells: cells.filter((c) => c.kind === "CROP").length,
      readyCells: readyCellCount,
      stubbleCells: cells.filter((c) => c.hasStubble).length,
      peaCells: cells.filter((c) => c.kind === "CROP" && c.crop === "PEA").length,
      buildings: (parcel?.buildings ?? []).map((b) => b.type),
      machines: (player?.farm?.machines ?? []).map((m) => m.type as MachineType),
      stockTons: totalStockTons,
      hayTons: stock("HAY"),
      milkOrMeat: stock("MILK") + stock("MEAT"),
      animals: barnsFerme.reduce((n, b) => n + (b.herd?.size ?? 0), 0),
      hasSold: guideFlags.sold,
      // Un stock peut avoir été acheté ou offert au départ : il ne prouve
      // jamais qu'une récolte a eu lieu. Seul le geste réussi (ou les chaumes
      // encore visibles d'une ancienne récolte) valide cet objectif.
      hasHarvested: guideFlags.harvested || cells.some((c) => c.hasStubble),
      hasContract: guideFlags.contract,
    };
  }, [
    player?.specialization,
    player?.farm?.inventory,
    player?.farm?.machines,
    parcel?.cells,
    parcel?.buildings,
    readyCellCount,
    totalStockTons,
    barnsFerme,
    guideFlags,
  ]);

  const nextGoal = useMemo(() => currentObjective(guideSnapshot), [guideSnapshot]);
  const allGoalsDone = useMemo(
    () => evaluateObjectives(guideSnapshot).every((g) => g.done),
    [guideSnapshot],
  );

  /**
   * Alerte de fenêtre de récolte. Sans elle, la décote serait une punition
   * invisible : le joueur perdrait des tonnes sans jamais savoir pourquoi.
   */
  const harvestAlert = useMemo(() => {
    const sims = parcelDetail?.cellSims ?? [];
    let lost = 0;
    let poor = 0;
    let declining = 0;
    let soonestLossMs = Number.POSITIVE_INFINITY;
    for (const s of sims) {
      const r = s.sim.ripeness;
      if (!r) continue;
      if (r.stage === "LOST") lost += 1;
      else if (r.stage === "POOR") poor += 1;
      else if (r.stage === "DECLINING") declining += 1;
      if (r.stage !== "LOST") soonestLossMs = Math.min(soonestLossMs, r.msToLoss);
    }
    if (lost) {
      return {
        level: "bad" as const,
        title: `${lost} case(s) perdue(s)`,
        detail: "Trop tard pour récolter — passez l’outil Labour pour les libérer.",
      };
    }
    // Les chaumes ne sont pas une urgence, mais laisser le joueur chercher
    // pourquoi son semis est refusé n'aurait aucun intérêt.
    const stubble = (parcel?.cells ?? []).filter((c) => c.hasStubble);
    if (stubble.length) {
      const mustPlow = stubble.filter(
        (c) => (c.harvestsSincePlow ?? 0) >= MAX_HARVESTS_BEFORE_PLOW,
      ).length;
      return {
        level: mustPlow ? ("warn" as const) : ("soft" as const),
        title: `${stubble.length} case(s) en chaumes`,
        detail: mustPlow
          ? `${mustPlow} exigent la charrue : trois récoltes sans labour.`
          : "Déchaumez pour le rendement, labourez pour repartir à neuf, ou semez direct.",
      };
    }
    if (poor || declining) {
      const mins = Math.max(0, Math.round(soonestLossMs / 60000));
      return {
        level: poor ? ("warn" as const) : ("soft" as const),
        title: poor
          ? `${poor} case(s) presque perdue(s)`
          : `${declining} case(s) se dégradent`,
        detail:
          mins > 0
            ? `Récoltez sous ${mins} min avant la perte totale.`
            : "Récoltez immédiatement.",
      };
    }
    return null;
  }, [parcelDetail, parcel?.cells]);

  /**
   * Ce que coûterait le semis en cours de préparation, du fait du précédent
   * cultural. Le joueur doit voir la facture de sa facilité avant de semer,
   * pas la découvrir à la moisson.
   */
  const rotationAlert = useMemo(() => {
    const crop = cropFromPlantTool(tool);
    if (!crop) return null;
    if (!selectedCells.length) return null;
    const cells = parcel?.cells ?? [];
    let worst = 1;
    let repeated = 0;
    for (const sel of selectedCells) {
      const cell = cells.find((c) => c.x === sel.x && c.y === sel.y);
      if (!cell) continue;
      const factor = rotationFactor(
        { lastCrop: (cell.lastCrop as CropCode | null) ?? null, cropStreak: cell.cropStreak ?? 0 },
        crop,
      );
      if (factor < 1) {
        repeated += 1;
        worst = Math.min(worst, factor);
      }
    }
    if (!repeated) return null;
    return {
      cells: repeated,
      malus: Math.round((1 - worst) * 100),
    };
  }, [tool, selectedCells, parcel?.cells]);

  /**
   * Classe d'un panneau latéral. Sur petit écran il devient un tiroir du bas,
   * visible seulement quand son onglet est actif : la place manque pour
   * border la ferme de colonnes, et la masquer serait absurde.
   */
  function logout() {
    clearSession();
    setPlayer(null);
    setParcelDetail(null);
    setResumeBanner(null);
    setAbsenceLines([]);
    setActiveParcelId(null);
    setSheet(null);
  }

  /**
   * Referme un tiroir d'un glissement vers le bas.
   *
   * Viser le voile à côté du tiroir n'est pas un geste naturel au pouce ; le
   * balayage l'est, et c'est ce que fait toute application mobile.
   */
  const sheetDrag = useRef<number | null>(null);
  const sheetGesture = {
    onPointerDown: (e: ReactPointerEvent) => {
      sheetDrag.current = e.clientY;
    },
    onPointerUp: (e: ReactPointerEvent) => {
      const from = sheetDrag.current;
      sheetDrag.current = null;
      // Soixante pixels : assez pour ne pas déclencher sur un défilement de
      // liste, assez peu pour rester sans effort.
      if (from !== null && e.clientY - from > 60) setSheet(null);
    },
  };

  /**
   * Le catalogue de construction s'ouvre à la demande, sur bureau.
   *
   * Mesuré sur le jeu en marche : dix-neuf bâtiments en colonne unique dans un
   * rail de 292 px, cela faisait **1 665 px** de contenu — et le rail entier
   * 2 073 px pour 676 px de hauteur, trois écrans de défilement **en
   * permanence**, qu'on construise ou non. Un catalogue n'est pas un HUD.
   *
   * Il ne peut pas devenir une fenêtre comme le Garage : on choisit un
   * bâtiment, puis on le **pose sur la ferme** — une modale par-dessus le
   * terrain rendrait le geste impossible. On sépare donc les deux temps : le
   * choix est modal, la pose ne l'est pas. Le rail ne garde que le bâtiment
   * retenu et de quoi en changer.
   */
  const [showBuildPicker, setShowBuildPicker] = useState(false);



  function panelClass(base: string, key: SheetKey): string {
    if (!isMobile) return `glass ${base}`;
    return `glass ${base} sheet${sheet === key ? " open" : ""}`;
  }

  /**
   * Ce qui réclame l'attention, calculé une fois pour la barre d'onglets et
   * pour les notifications hors écran.
   */
  const alerts: FarmAlerts = useMemo(() => {
    const sims = parcelDetail?.cellSims ?? [];
    let ready = 0;
    let urgent = 0;
    let lost = 0;
    for (const s of sims) {
      const stage = s.sim.ripeness?.stage;
      if (stage === "LOST") lost += 1;
      else if (stage === "POOR" || stage === "DECLINING") urgent += 1;
      else if (s.sim.ready) ready += 1;
    }
    const herdsAtRisk = barnsFerme.filter((b) => b.herd?.atRisk).length;
    return { ready, urgent, lost, herdsAtRisk };
  }, [parcelDetail, barnsFerme]);

  const notifications = useNotificationState();
  useAwayAlerts(alerts, notifications.state === "granted");

  /**
   * Un message passager, et son **ton**.
   *
   * Il n'y avait que deux tons — vert « bon coup » et rouge « raté ». Une
   * vente forcée faute de silo s'affichait donc en vert, alors qu'elle
   * signale précisément qu'on a perdu de l'argent. Le ton `warn` dit ce
   * troisième cas : ça s'est fait, mais pas comme il aurait fallu.
   */
  function flashToast(text: string, isError: boolean | "warn" = false) {
    if (isError === true) {
      // Tous les refus du jeu passent par ici. Un seul branchement leur donne
      // donc à tous leur son, plutôt que d'espérer que chacun des cent
      // endroits qui refusent quelque chose y ait pensé.
      jouerSon("refus");
      setErr(text);
    } else {
      setErr(null);
      setMsg(text);
      setToastTone(isError === "warn" ? "warn" : "good");
    }
    setToastTick((n) => n + 1);
  }

  // Trois secondes deux, charte §8.1 #17 — et la barre de progression du toast
  // lit la même durée, sinon elle ment sur le temps qu'il reste.
  useEffect(() => {
    if (!msg) return;
    const t = window.setTimeout(() => setMsg(null), TOAST_MS);
    return () => window.clearTimeout(t);
  }, [msg, toastTick]);
  /*
   * L'erreur s'en va aussi.
   *
   * Seul le message vert avait sa minuterie : le rouge restait à l'écran
   * jusqu'à la prochaine action, alors que sa barre se vidait comme s'il
   * allait partir. Il dure un peu plus, le temps d'être lu.
   */
  useEffect(() => {
    if (!err) return;
    const t = window.setTimeout(() => setErr(null), TOAST_MS * 2);
    return () => window.clearTimeout(t);
  }, [err]);

  const onFarm = Boolean(player && ownedParcels.length);
  useEffect(() => {
    document.documentElement.classList.toggle("playing", onFarm);
    const meta = document.querySelector('meta[name="viewport"]');
    const viewportBase =
      "width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover";
    // iOS ignore souvent maximum-scale tant que user-scalable reste omis.
    if (meta) {
      meta.setAttribute("content", onFarm ? `${viewportBase}, user-scalable=no` : viewportBase);
    }
    if (!onFarm) return;

    const block = (e: Event) => e.preventDefault();
    const blockPinch = (e: TouchEvent) => {
      if (e.touches.length > 1) e.preventDefault();
    };
    const blockBrowserZoom = (e: WheelEvent) => {
      if (e.ctrlKey) e.preventDefault();
    };
    const opts: AddEventListenerOptions = { passive: false };
    document.addEventListener("gesturestart", block, opts);
    document.addEventListener("gesturechange", block, opts);
    document.addEventListener("gestureend", block, opts);
    document.addEventListener("touchmove", blockPinch, opts);
    document.addEventListener("wheel", blockBrowserZoom, opts);
    return () => {
      document.documentElement.classList.remove("playing");
      if (meta) meta.setAttribute("content", viewportBase);
      document.removeEventListener("gesturestart", block);
      document.removeEventListener("gesturechange", block);
      document.removeEventListener("gestureend", block);
      document.removeEventListener("touchmove", blockPinch);
      document.removeEventListener("wheel", blockBrowserZoom);
    };
  }, [onFarm]);

  function markGuideFlag(key: keyof GuideFlags) {
    if (!player) return;
    setGuideFlags((prev) => {
      if (prev[key]) return prev;
      const next = { ...prev, [key]: true };
      writeGuideFlags(player.id, next);
      return next;
    });
  }

  /**
   * Ce qu'il y a sur la case, dit dans cet ordre.
   *
   * La ligne commençait par « Case (6,3) · » — deux nombres qui n'apprennent
   * rien, en tête de la seule phrase qui réponde à « qu'est-ce que j'ai semé
   * ici ? ». Le sujet passe devant, les coordonnées disparaissent : on clique
   * sur une case, on sait déjà laquelle.
   */
  function describeCell(x: number, y: number): string {
    const cell = grid.find((c) => c.x === x && c.y === y);
    const sim = parcelDetail?.cellSims?.find((s) => s.x === x && s.y === y);

    /**
     * Ce qui **traîne** sur la case, avant ce qu'elle est.
     *
     * Un andain de paille et des bottes se voient de loin — ce sont les
     * rectangles dorés du champ moissonné — et le clic n'en disait pas un mot :
     * il répondait « chaumes · déchaumer ou labourer », qui décrit le sol et
     * pas ce qui est posé dessus. On regarde donc d'abord ce qu'il y a à
     * ramasser, puis l'état du sol.
     */
    // Le tas de fumier occupe la case sous le coin gauche de son bâtiment —
    // même règle de calcul que la vue 3D, pour que le clic tombe sur ce qu'on
    // voit. Il n'était descriptible par aucun geste.
    const tas = barns.find((b) => {
      const bd = (parcel?.buildings ?? []).find((x) => x.id === b.buildingId);
      if (!bd || (b.herd?.manureFill ?? 0) <= 0.02) return false;
      const def = BUILDING_DEFS[bd.type];
      return bd.originX === x && bd.originY + def.h === y;
    });
    if (tas) {
      const pct = Math.round((tas.herd?.manureFill ?? 0) * 100);
      return `Fosse à fumier · ${pct} % · épandez-le sur vos champs ou vendez-le`;
    }

    if ((cell?.baleCount ?? 0) > 0) {
      const n = cell?.baleCount ?? 0;
      return `${n} botte${n > 1 ? "s" : ""} de paille · à charger`;
    }
    if ((cell?.strawTons ?? 0) > 0) {
      return `Andain de paille · ${(cell?.strawTons ?? 0).toFixed(1)} t · à presser ou ramasser`;
    }

    if (!cell || cell.kind === "EMPTY") {
      const soil = cell
        ? soilSummary({
            harvestsSincePlow: cell.harvestsSincePlow ?? 0,
            residuePasses: cell.residuePasses ?? 0,
            hasStubble: cell.hasStubble ?? false,
          })
        : "vide";
      return soil;
    }
    if (cell.kind === "CROP") {
      const crop = cell.crop ? (CROP_DEFS[cell.crop]?.name ?? cell.crop) : "?";
      const fert = cell.fertilizedPasses ?? 0;
      const ripe = sim?.sim.ripeness;
      if (ripe) {
        const keep = Math.round(ripe.yieldFactor * 100);
        if (ripe.stage === "LOST") {
          return `${crop} perdu — à labourer`;
        }
        const mins = Math.max(1, Math.round(ripe.msToLoss / 60000));
        return `${crop} · ${ripe.label} · ${keep} % du rendement · perdu dans ${mins} min`;
      }
      const prog = sim ? `${Math.round(sim.sim.progress * 100)}%` : "—";
      /* L'état d'enherbement se dit ici, sinon les dix pour cent de rendement
         qu'il coûte restent invisibles — c'était tout le problème du booléen
         qu'il remplace. */
      const herbe = cell.weedPressure && cell.weedPressure > 0.15
        ? ` · ${weedLabel(cell.weedPressure)}`
        : "";
      return `${crop} · en croissance ${prog} · ferti ${fert}${herbe}`;
    }
    if (cell.kind === "BUILDING") {
      const b = parcel?.buildings?.find((bd) => bd.id === cell.buildingId);
      const name = b ? BUILDING_DEFS[b.type].name : "Bâtiment";
      return name;
    }
    if (cell.kind === "VEHICLE") {
      const mType = cell.machineType ?? "TRACTOR";
      const name = MACHINE_DEFS[mType]?.name ?? mType;
      return `${name} · stationné`;
    }
    return cell.kind;
  }

  /**
   * Emprise libre ET budget suffisant. Le fantôme rouge signalait déjà le
   * manque de €, mais le clic partait quand même et le serveur répondait
   * 402 : un aller-retour perdu, et une erreur rouge en console pour une
   * situation parfaitement prévisible côté client.
   */
  /** Le bâtiment qu'on déménage, tel que la parcelle le connaît. */
  const movingBuilding = useMemo(
    () => (parcel?.buildings ?? []).find((b) => b.id === movingBuildingId) ?? null,
    [parcel?.buildings, movingBuildingId],
  );

  /**
   * Ce que ce déménagement-là coûtera.
   *
   * Le serveur refera le calcul — c'est lui qui décide — mais la barre doit
   * annoncer le prix **avant** le clic. Les deux lisent la même fonction ; un
   * prix affiché qui ne serait pas le prix débité est le défaut qu'on a déjà
   * corrigé sur le prestataire, et qu'on ne réintroduit pas ici.
   */
  const moveCost = useMemo(() => {
    if (!movingBuilding) return null;
    const pose = movingBuilding.createdAt ? Date.parse(movingBuilding.createdAt) : NaN;
    return buildingMoveCost(
      movingBuilding.type,
      movingBuilding.level ?? 1,
      Number.isFinite(pose) ? Date.now() - pose : undefined,
    );
  }, [movingBuilding]);

  function canPlaceBuildingAt(x: number, y: number, rot = buildRotation, type = buildType): boolean {
    // Déménager se paie au tarif du déplacement, pas au prix du catalogue.
    const prix = movingBuildingId ? (moveCost ?? 0) : BUILDING_DEFS[type].cost;
    if (!canPay(player, prix)) return false;
    return refusPoseBatiment(x, y, rot, type) === null;
  }

  /**
   * Pourquoi ce bâtiment ne tient pas là — ou `null` s'il tient.
   *
   * Les règles partagées avec le serveur : l'emprise suit le quart de tour, la
   * friche et les cultures refusent, et ses propres cases ne gênent pas un
   * bâtiment qu'on déménage d'une case.
   */
  function refusPoseBatiment(x: number, y: number, rot: number, type: BuildingType): string | null {
    const def = defConstruction(`batiment:${type}`);
    if (!def) return "Bâtiment inconnu";
    const v = validerPose(grilleDomaine, def, { x, y, rotation: rot }, movingBuildingId ?? undefined);
    return v.ok ? null : LIBELLE_REFUS[v.raison ?? "HORS_DOMAINE"];
  }

  /**
   * Une place libre pour poser le fantôme dès le choix du bâtiment.
   *
   * Sans elle, choisir un bâtiment ne montrait rien : le fantôme suivait le
   * survol de la souris, et un téléphone n'a pas de survol. Il fallait fermer
   * le menu, puis toucher une case au hasard pour découvrir enfin ce qu'on
   * achetait. On propose maintenant une place d'emblée — la plus proche du
   * centre de la parcelle, là où on bâtit naturellement — que le joueur reste
   * libre de déplacer d'une touche.
   */
  function firstFreeSpot(type: BuildingType, rot: number): { x: number; y: number } | null {
    const foot = orientedFootprint(type, rot);
    // Pas tout à fait le centre : en vue isométrique, l'axe vertical de
    // l'écran suit x + y, et le bas de la parcelle passe sous la barre de
    // confirmation, la puce « À faire » et le dock — près de 40 % de la
    // hauteur sur un téléphone. Une proposition au centre géométrique
    // atterrissait donc à demi cachée, précisément au moment où il faut
    // regarder le bâtiment pour décider de le tourner. On recule des deux
    // côtés à la fois, ce qui le remonte tout droit dans la partie dégagée.
    const recul = 0.2;
    const cx = Math.max(0, (gw - foot.w) / 2 - gw * recul);
    const cy = Math.max(0, (gh - foot.h) / 2 - gh * recul);
    let best: { x: number; y: number } | null = null;
    let bestD = Infinity;
    for (let y = bornesIci.minY; y + foot.h <= bornesIci.maxY; y++) {
      for (let x = bornesIci.minX; x + foot.w <= bornesIci.maxX; x++) {
        const d = (x - cx) ** 2 + (y - cy) ** 2;
        if (d >= bestD) continue;
        if (!canPlaceBuildingAt(x, y, rot, type)) continue;
        best = { x, y };
        bestD = d;
      }
    }
    return best;
  }

  /**
   * Le fantôme de pose.
   *
   * Tant qu'aucune place n'est retenue, il suit la souris. Dès que le joueur a
   * cliqué, il se **fige** : c'est cette place-là qu'on tourne et qu'on
   * confirme. Un clic ne dépense plus rien par lui-même — l'ancienne version
   * postait aussitôt, et cinq clics involontaires posaient cinq silos.
   */
  const previewBuilding = useMemo((): PreviewBuilding | null => {
    if (tool !== "BUILD" && !movingBuilding) return null;
    const at = pendingBuild ?? hoverCell;
    if (!at) return null;
    // Déménagement : c'est le bâtiment existant qu'on promène, à son prix de
    // déplacement — pas un achat neuf au prix du catalogue.
    const type = movingBuilding ? movingBuilding.type : buildType;
    const prix = movingBuilding ? (moveCost ?? 0) : BUILDING_DEFS[type].cost;
    const spaceOk = canPlaceBuildingAt(at.x, at.y, buildRotation, type);
    return {
      type,
      originX: at.x,
      originY: at.y,
      rotation: buildRotation,
      valid: spaceOk && canPay(player, prix),
      pending: Boolean(pendingBuild),
    };
  }, [tool, buildType, buildRotation, pendingBuild, hoverCell, grilleDomaine, movingBuilding, moveCost, player?.crd, player?.dev, player?.unlimitedCrd]);

  /* ------------------------------------------------------------------ */
  /*  Le mode construction                                               */
  /* ------------------------------------------------------------------ */

  const defArme = useMemo(() => (arme ? (defConstruction(arme) ?? null) : null), [arme]);
  /** Un objet d'une case se trace au glissé : clôture, haie, rangée d'arbres. */
  const armeTracable = Boolean(defArme && defArme.pose === "OBJET" && defArme.emprise.w === 1 && defArme.emprise.h === 1);

  /** Les poses d'un tracé d'objets, dans l'ordre, comme le serveur les fera. */
  function poserLeLong(def: DefConstruction, cells: { x: number; y: number }[]) {
    const g = construireGrille({ bornes: bornesIci, cells: grid, amenagements });
    const ok: { x: number; y: number }[] = [];
    const verdicts: { x: number; y: number; ok: boolean }[] = [];
    let refus: string | undefined;
    for (const c of cells) {
      const v = validerPose(g, def, { x: c.x, y: c.y, rotation: rotationArme });
      verdicts.push({ x: c.x, y: c.y, ok: v.ok });
      if (!v.ok) {
        refus ??= LIBELLE_REFUS[v.raison ?? "HORS_DOMAINE"];
        continue;
      }
      ok.push(c);
      const k = g.cases.get(cleCase(c.x, c.y));
      if (k) k.volume = { type: "OBJET", id: `trace-${ok.length}`, defId: def.id };
    }
    return { ok, verdicts, refus };
  }

  /**
   * Ce que la vue montre en construction, et ce que dit la ligne d'état.
   *
   * Tout se calcule ici, d'un bloc, depuis la grille partagée : le fantôme
   * case par case (vert ou rouge), la silhouette de l'objet, le lot survolé et
   * son prix. La vue ne décide rien, elle dessine.
   */
  const vueConstruction = useMemo((): {
    etat: EtatConstruction;
    ligne: { texte: string; refus?: boolean; cout?: number | null };
  } | null => {
    if (!construction || !domaine) return null;
    const lots: LotAffiche[] = domaine.lots
      .filter((l) => l.etat !== "POSSEDE")
      .map((l) => ({ id: l.id, x: l.x, y: l.y, w: l.w, h: l.h, etat: l.etat, prix: l.prix }));
    const at = hoverCell;
    const enFriche = at != null && dansBornes(bornesIci, at.x, at.y) && !grilleDomaine.cases.has(cleCase(at.x, at.y));
    const lotIci =
      at && enFriche
        ? domaine.lots.find(
            (l) => l.etat !== "POSSEDE" && at.x >= l.x && at.x < l.x + l.w && at.y >= l.y && at.y < l.y + l.h,
          )
        : undefined;
    let fantome: EtatConstruction["fantome"] = [];
    let objetFantome: EtatConstruction["objetFantome"] = null;
    let berge: EtatConstruction["berge"] = null;
    let ligne: { texte: string; refus?: boolean; cout?: number | null } = {
      texte: "Choisissez un élément ci-dessous, ou touchez ce qui est posé pour le modifier.",
    };

    const objetDeplace = deplaceObjet ? amenagements.find((a) => a.id === deplaceObjet) : undefined;
    if (objetDeplace) {
      const def = defConstruction(objetDeplace.type);
      if (def && at && !enFriche) {
        const v = validerPose(grilleDomaine, def, { x: at.x, y: at.y, rotation: rotationArme }, objetDeplace.id);
        fantome = v.cases.map((c) => ({ x: c.x, y: c.y, ok: c.ok }));
        objetFantome = { type: objetDeplace.type, x: at.x, y: at.y, rotation: rotationArme, ok: v.ok };
        ligne = v.ok
          ? { texte: `Déplacer ${def.nom} ici — gratuit` }
          : { texte: LIBELLE_REFUS[v.raison ?? "HORS_DOMAINE"], refus: true };
      } else {
        ligne = { texte: `Touchez la nouvelle place de ${def?.nom ?? "l'élément"}.` };
      }
    } else if (tool === "BUILD") {
      const type = movingBuilding ? movingBuilding.type : buildType;
      const nom = BUILDING_DEFS[type].name;
      const ici = pendingBuild ?? at;
      const refus = ici ? refusPoseBatiment(ici.x, ici.y, buildRotation, type) : null;
      ligne = refus
        ? { texte: refus, refus: true }
        : {
            texte: movingBuilding
              ? `Déplacer ${nom} : touchez sa nouvelle place, puis confirmez.`
              : `${nom} : touchez une place, tournez-le, puis confirmez.`,
          };
    } else if (defArme?.pose === "OUTIL") {
      // Les berges : on vise un coin, il s'allume, et son contour à venir se dessine.
      // La ferme ou la campagne : l'eau des deux se façonne de même.
      if (at && eauxSet.has(cleCase(at.x, at.y))) {
        const coin = coinVise(at.fx ?? 0, at.fy ?? 0);
        const ok = coinFaconnable(eauxSet, at.x, at.y, coin);
        const forme = formeDe(at.x, at.y);
        const actuel = styleCoin(forme, coin);
        const suivant = styleSuivant(actuel);
        berge = { x: at.x, y: at.y, coin, ok, forme: avecStyleCoin(forme, coin, suivant) };
        ligne = ok
          ? { texte: `Coin ${NOMS_STYLE_COIN[actuel]} → ${NOMS_STYLE_COIN[suivant]} — touchez pour le façonner` }
          : { texte: "Ce coin continue dans l'eau : visez un coin de la rive", refus: true };
      } else {
        ligne = { texte: "Berges : visez le coin d'un lac — chaque clic l'arrondit, le taille en biseau ou le remet d'équerre." };
      }
    } else if (defArme?.pose === "TERRAIN") {
      const cells = apercuTerrain.length ? apercuTerrain : at ? [at] : [];
      if (cells.length) {
        const v = validerTerrain(defArme, cells);
        fantome = v.cases.filter((c) => c.raison !== "DEJA").map((c) => ({ x: c.x, y: c.y, ok: c.ok }));
        const n = v.cases.filter((c) => c.ok).length;
        const sautees = v.cases.filter((c) => !c.ok && c.raison !== "DEJA").length;
        // Un bois sous le doigt dit son âge : on sait quand revenir couper.
        const seule = cells.length === 1 ? grilleDomaine.cases.get(cleCase(cells[0]!.x, cells[0]!.y)) : undefined;
        const ageBois =
          seule?.sol === "BOIS" && v.cases[0] && !v.cases[0].ok
            ? (() => {
                const p = croissanceBois(seule.boiseDepuis);
                const reste = resteAvantCoupe(seule.boiseDepuis);
                return p >= 1 ? LIBELLE_STADE.FUTAIE : `${LIBELLE_STADE[stadeBois(p)]} · futaie dans ${dureeCourte(reste)}`;
              })()
            : null;
        if (!v.ok) {
          ligne = ageBois
            ? { texte: ageBois, refus: v.raison === "JEUNE" }
            : { texte: LIBELLE_REFUS[v.raison ?? "DEJA"], refus: v.raison !== "DEJA" };
        } else if (defArme.regle === "COUPE") {
          ligne = {
            texte: `${defArme.nom} · ${n} case${n > 1 ? "s" : ""} · +${(n * PRIX_COUPE).toLocaleString("fr-FR")} € à la scierie${sautees ? ` · ${sautees} ignorée${sautees > 1 ? "s" : ""}` : ""}`,
          };
        } else {
          const manque = !canPay(player, v.cout);
          ligne = {
            texte: manque
              ? `Il vous manque ${Math.ceil(v.cout - (player?.crd ?? 0))} €`
              : `${defArme.nom} · ${n} case${n > 1 ? "s" : ""}${sautees ? ` · ${sautees} ignorée${sautees > 1 ? "s" : ""}` : ""}`,
            refus: manque,
            cout: v.cout,
          };
        }
      } else {
        ligne = {
          texte:
            defArme.regle === "CHEMIN"
              ? `${defArme.nom} : glissez sur la ferme pour tracer le chemin.`
              : defArme.regle === "BOIS"
                ? `${defArme.nom} : glissez sur la ferme pour planter les arbres.`
                : defArme.regle === "COUPE"
                  ? `${defArme.nom} : glissez un rectangle sur une futaie, à la lisière.`
                  : `${defArme.nom} : glissez un rectangle sur la ferme.`,
        };
      }
    } else if (defArme?.pose === "OBJET" && apercuTerrain.length > 1) {
      const t = poserLeLong(defArme, apercuTerrain);
      fantome = t.verdicts;
      const cout = t.ok.length * defArme.prix;
      const manque = !canPay(player, cout);
      ligne = !t.ok.length
        ? { texte: t.refus ?? "Rien à poser ici", refus: true }
        : {
            texte: manque
              ? `Il vous manque ${Math.ceil(cout - (player?.crd ?? 0))} €`
              : `${defArme.nom} × ${t.ok.length}${t.ok.length < apercuTerrain.length ? ` · ${apercuTerrain.length - t.ok.length} case(s) sautée(s)` : ""}`,
            refus: manque,
            cout,
          };
    } else if (defArme?.pose === "OBJET") {
      if (at && !enFriche) {
        const v = validerPose(grilleDomaine, defArme, { x: at.x, y: at.y, rotation: rotationArme });
        fantome = v.cases.map((c) => ({ x: c.x, y: c.y, ok: c.ok }));
        const manque = v.ok && !canPay(player, defArme.prix);
        objetFantome = { type: defArme.id, x: at.x, y: at.y, rotation: rotationArme, ok: v.ok && !manque };
        ligne = !v.ok
          ? { texte: LIBELLE_REFUS[v.raison ?? "HORS_DOMAINE"], refus: true }
          : manque
            ? { texte: `Il vous manque ${Math.ceil(defArme.prix - (player?.crd ?? 0))} €`, refus: true }
            : { texte: `${defArme.nom} — touchez pour poser`, cout: defArme.prix };
      } else {
        ligne = {
          texte: armeTracable
            ? `${defArme.nom} : touchez une case, ou glissez pour en tracer une rangée.`
            : `${defArme.nom} : touchez une case de votre terrain.`,
          cout: defArme.prix,
        };
      }
    }
    // Survoler la friche parle du lot, quel que soit l'élément armé : c'est
    // là qu'on apprend ce que coûte le terrain d'à côté.
    if (lotIci && !objetDeplace && tool !== "BUILD") {
      const niveauOk = (player?.level ?? 1) >= lotIci.niveau;
      ligne =
        lotIci.etat === "ENCLAVE"
          ? { texte: "Lot enclavé — achetez d'abord un lot qui touche votre terrain", refus: true }
          : !niveauOk
            ? { texte: `Lot à vendre · ${lotIci.aAcheter} cases · niveau ${lotIci.niveau} requis`, refus: true }
            : {
                texte: `Lot à vendre · ${lotIci.aAcheter} cases — touchez pour l'acheter`,
                cout: lotIci.prix,
                refus: !canPay(player, lotIci.prix),
              };
    }

    let selection: EtatConstruction["selection"] = null;
    if (choixConstruction?.kind === "OBJET") {
      const a = amenagements.find((x) => x.id === choixConstruction.id);
      const def = a && defConstruction(a.type);
      if (a && def && !deplaceObjet) {
        const e = empriseOrientee(def, a.rotation);
        selection = { x: a.originX, y: a.originY, w: e.w, h: e.h };
      }
    } else if (choixConstruction?.kind === "BATIMENT" && !movingBuilding) {
      const b = (parcel?.buildings ?? []).find((x) => x.id === choixConstruction.id);
      if (b) {
        const e = orientedFootprint(b.type, b.rotation ?? 0);
        selection = { x: b.originX, y: b.originY, w: e.w, h: e.h };
      }
    }

    return {
      etat: {
        actif: true,
        lots,
        lotSurvole: lotIci?.id ?? null,
        fantome,
        objetFantome,
        selection,
        berge,
        // La carte des habitats : chaque case prend la couleur de son habitat principal.
        habitats: carteHabitats
          ? [...lectureHabitats.parCase].map(([k, hs]) => {
              const [x, y] = k.split(",").map(Number) as [number, number];
              return { x, y, couleur: HABITATS[hs[0]!].couleur };
            })
          : null,
      },
      ligne,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    construction,
    domaine,
    hoverCell,
    bornesIci,
    grilleDomaine,
    amenagements,
    deplaceObjet,
    rotationArme,
    tool,
    movingBuilding,
    buildType,
    buildRotation,
    pendingBuild,
    defArme,
    apercuTerrain,
    choixConstruction,
    parcel?.buildings,
    player?.crd,
    player?.level,
    player?.dev,
    player?.unlimitedCrd,
    carteHabitats,
    lectureHabitats,
    campagneCases,
    campagneBloquee,
    eauxSet,
  ]);

  /** Ce que le panneau montre de l'élément touché. */
  const selectionConstruction = useMemo((): SelectionConstruction | null => {
    if (!choixConstruction) return null;
    if (choixConstruction.kind === "OBJET") {
      const a = amenagements.find((x) => x.id === choixConstruction.id);
      const def = a && defConstruction(a.type);
      if (!a || !def) return null;
      const recent = Date.now() - Date.parse((a as ObjetPose & { createdAt?: string }).createdAt ?? "") < BUILDING_REGRET_MS;
      return {
        kind: "OBJET",
        id: a.id,
        nom: def.nom,
        revente: recent ? def.prix : Math.round(def.prix * def.revente),
        tournable: def.rotations.length > 1,
      };
    }
    const b = (parcel?.buildings ?? []).find((x) => x.id === choixConstruction.id);
    return b ? { kind: "BATIMENT", id: b.id, nom: BUILDING_DEFS[b.type].name } : null;
  }, [choixConstruction, amenagements, parcel?.buildings]);

  /** Entrer en construction : la ferme se vide de ses sélections de travail. */
  function entrerConstruction() {
    if (visiting || !domaine) {
      flashToast("La construction se fait chez vous", true);
      return;
    }
    setSelectedCells([]);
    selectionAnchor.current = null;
    setCellMenu(null);
    setShowBuildPicker(false);
    if (movingBuildingId) cancelMoveBuilding();
    setPendingBuild(null);
    setTool("SELECT");
    setConstruction(true);
    if (isMobile) setSheet(null);
    playUiSound("click");
  }

  /**
   * Acheter la parcelle d'à côté, entière.
   *
   * Le paysage se recharge tout de suite : sans cela, la terre achetée
   * resterait « à vendre » jusqu'au sondage suivant, et un clic dessus
   * rouvrirait la fiche d'achat au lieu d'y mener. Son chemin d'accès se
   * construit alors sous les yeux du joueur.
   */
  async function acheterParcelleVoisine(parcelId: string) {
    if (!player) return;
    setBusy(true);
    try {
      const r = await api<{ paid: number }>(`/parcels/${parcelId}/buy`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id }),
      });
      const apres = await refreshPlayer().catch(() => undefined);
      const achetee = apres?.farm?.parcels.find((p) => p.id === parcelId);
      /* On y va tout de suite : on l'a achetée pour la travailler. Le paysage
         recule d'autant, et la même terre reste sous le même pixel. */
      if (achetee) setActiveParcelId(parcelId);
      else if (activeParcelId) await loadVoisinage(activeParcelId).catch(() => undefined);
      flashToast(
        achetee
          ? `${achetee.label} est à vous — ${hectaresDeGrille(achetee.gridW, achetee.gridH).toLocaleString("fr-FR")} ha pour ${r.paid.toLocaleString("fr-FR")} €. « Ma ferme » vous ramène chez vous.`
          : "Parcelle achetée",
      );
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  /**
   * Réunir une de ses parcelles à celle qu'on regarde.
   *
   * Le chemin de terre entre les deux devient du champ, et l'une passe dans
   * l'autre. On se retrouve sur l'île réunie — celle du siège s'il en est.
   */
  async function reunirParcelles(avec: string) {
    if (!player || !activeParcelId) return;
    setBusy(true);
    try {
      const r = await api<{ hote: string; cases: number; prix: number }>(`/parcels/${activeParcelId}/reunir`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id, avec }),
      });
      await refreshPlayer().catch(() => undefined);
      if (r.hote !== activeParcelId) setActiveParcelId(r.hote);
      else {
        await loadParcel(r.hote).catch(() => undefined);
        await loadVoisinage(r.hote).catch(() => undefined);
      }
      playUiSound("place");
      flashToast(
        `Parcelles réunies : ${r.cases} cases de chemin rendues au champ${r.prix ? ` · −${r.prix.toLocaleString("fr-FR")} €` : ""}`,
      );
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  /**
   * « Agrandir ma ferme » : la terre s'achète dans le paysage, parcelle par
   * parcelle. On ramène la vue chez soi, d'où l'on voit les pancartes.
   */
  function agrandirMaFerme() {
    setShowEta(false);
    flashToast("Touchez une parcelle voisine marquée « À vendre » dans le paysage pour l'acheter entière");
  }
  function quitterConstruction() {
    setConstruction(false);
    setArme(null);
    setApercuTerrain([]);
    setChoixConstruction(null);
    setDeplaceObjet(null);
    if (movingBuildingId) cancelMoveBuilding();
    setPendingBuild(null);
    setTool("SELECT");
  }

  /** Choisir une carte du catalogue. La rechoisir la repose. */
  function choisirConstruction(def: DefConstruction) {
    setChoixConstruction(null);
    setDeplaceObjet(null);
    setApercuTerrain([]);
    if (def.pose === "BATIMENT" && def.batiment) {
      if (movingBuildingId) cancelMoveBuilding();
      setArme(def.id);
      setBuildType(def.batiment as BuildingType);
      setTool("BUILD");
      return;
    }
    if (tool === "BUILD") {
      setPendingBuild(null);
      setTool("SELECT");
    }
    setArme((a) => (a === def.id ? null : def.id));
    setRotationArme(0);
  }

  /** Un geste de construction a abouti : on rafraîchit l'argent et la ferme. */
  async function apresConstruction(message: string, son: "place" | "click" = "place") {
    flashToast(message);
    playUiSound(son);
    await refreshPlayer().catch(() => undefined);
    if (activeParcelId) await loadParcel(activeParcelId).catch(() => undefined);
  }

  async function peindreTerrain(cells: { x: number; y: number }[]) {
    if (!player || !activeParcelId || !defArme || defArme.pose !== "TERRAIN") return;
    const v = validerTerrain(defArme, cells);
    if (!v.ok) {
      if (v.raison !== "DEJA") flashToast(LIBELLE_REFUS[v.raison ?? "FRICHE"], true);
      return;
    }
    const faites = v.cases.filter((c) => c.ok).map((c) => ({ x: c.x, y: c.y }));
    // La ferme et la campagne ont chacune leur route.
    const aPeindre = faites.filter((c) => dansBornes(bornesIci, c.x, c.y));
    const dehors = faites.filter((c) => !dansBornes(bornesIci, c.x, c.y));
    const def = defArme;
    // Creuser se voit tout de suite : la ferme n'attend pas la réponse du
    // serveur pour lancer la pelle. Si le serveur refuse, on recharge.
    const monde = [...grid, ...campagneCases] as { x: number; y: number; sol?: string | null; niveau?: number | null }[];
    const lacAvant = plusGrandLac(monde);
    const chutesAvant = hydrologie(monde).chutes.length;
    if (dehors.length) modifierCampagneLocalement(def, dehors);
    // Le relief monte (ou descend) d'un cran sous le doigt, sans attendre.
    if (def.regle === "RELIEF") {
      const sens = def.id === "surelever" ? 1 : -1;
      const cles = new Set(aPeindre.map((c) => cleCase(c.x, c.y)));
      setParcelDetail((d) =>
        d
          ? {
              ...d,
              parcel: {
                ...d.parcel,
                cells: d.parcel.cells?.map((c) => (cles.has(cleCase(c.x, c.y)) ? { ...c, niveau: (c.niveau ?? 0) + sens } : c)),
              },
            }
          : d,
      );
    }
    const maintenant = new Date().toISOString();
    const patch =
      def.regle === "EAU"
        ? { sol: "EAU" as const, revetement: null, forme: 0, boiseDepuis: null }
        : def.regle === "PRE"
          ? { sol: "PRE" as const, revetement: null, forme: 0, boiseDepuis: null }
          : def.regle === "BOIS"
            ? { sol: "BOIS" as const, revetement: null, forme: 0, boiseDepuis: maintenant }
            : def.regle === "COUPE"
              ? { boiseDepuis: maintenant }
              : null;
    if (patch && aPeindre.length) modifierCasesLocalement(aPeindre, patch);
    setBusy(true);
    try {
      type Reponse = { peintes: number; ignorees: number; cout: number; gain?: number };
      const envoyer = (route: string, cases: { x: number; y: number }[]): Promise<Reponse> =>
        cases.length
          ? api<Reponse>(`/parcels/${activeParcelId}/${route}`, {
              method: "POST",
              body: JSON.stringify({ userId: player.id, outil: def.id, cells: cases }),
            })
          : Promise.resolve({ peintes: 0, ignorees: 0, cout: 0, gain: 0 });
      const [rf, rc] = await Promise.all([envoyer("terrain", aPeindre), envoyer("campagne", dehors)]);
      const r = {
        peintes: rf.peintes + rc.peintes,
        cout: rf.cout + rc.cout,
        gain: (rf.gain ?? 0) + (rc.gain ?? 0),
      };
      if (def.regle === "BOIS") jouerSon("plante");
      await apresConstruction(
        def.regle === "COUPE"
          ? `Coupe vendue à la scierie · ${r.peintes} case${r.peintes > 1 ? "s" : ""} · +${(r.gain ?? 0).toLocaleString("fr-FR")} € — le bois repousse`
          : `${def.nom} · ${r.peintes} case${r.peintes > 1 ? "s" : ""}${r.cout ? ` · −${r.cout} €` : ""}`,
      );
      // Une première cascade se fête : c'est le clou d'un jardin d'eau.
      if (def.regle === "EAU" || def.regle === "RELIEF") {
        const cles = new Set(faites.map((c) => cleCase(c.x, c.y)));
        const sens = def.id === "surelever" ? 1 : def.id === "abaisser" ? -1 : 0;
        const avecNeuves = [
          ...monde,
          ...dehors.filter((c) => !monde.some((m) => m.x === c.x && m.y === c.y)).map((c) => ({ ...c, sol: "PRE", niveau: 0 })),
        ];
        const apres = avecNeuves.map((c) =>
          cles.has(cleCase(c.x, c.y))
            ? def.regle === "EAU"
              ? { ...c, sol: "EAU" as const }
              : { ...c, niveau: (c.niveau ?? 0) + sens }
            : c,
        );
        const chutes = hydrologie(apres).chutes.length;
        if (chutes > chutesAvant) {
          window.setTimeout(() => {
            jouerSon("lac");
            flashToast(
              chutesAvant === 0
                ? "Votre première cascade — l'eau coule ; un bief peut l'amener à la roue d'un moulin"
                : `Une cascade de plus · charme +${(chutes - chutesAvant) * 3}`,
            );
          }, 1500);
        }
      }
      if (def.regle === "EAU") {
        const cles = new Set(faites.map((c) => cleCase(c.x, c.y)));
        const apres = [
          ...monde.map((c) => (cles.has(cleCase(c.x, c.y)) ? { ...c, sol: "EAU" } : c)),
          ...dehors.filter((c) => !monde.some((m) => m.x === c.x && m.y === c.y)).map((c) => ({ ...c, sol: "EAU" })),
        ];
        const palier = palierFranchi(lacAvant, plusGrandLac(apres));
        // La fête attend que l'eau soit montée : on la voit, puis on l'entend.
        if (palier) {
          window.setTimeout(() => {
            jouerSon("lac");
            flashToast(
              palier === 1
                ? "Votre premier plan d'eau — les canards viendront quand il fera six cases"
                : `Un lac de ${palier} cases prend forme · charme +${palier}`,
            );
          }, 1300);
        }
      }
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
      if ((patch || def.regle === "RELIEF" || dehors.length) && activeParcelId) void loadParcel(activeParcelId).catch(() => undefined);
    } finally {
      setBusy(false);
      setApercuTerrain([]);
    }
  }

  /** Change des cases dans la parcelle affichée, sans attendre le serveur. */
  function modifierCasesLocalement(cells: { x: number; y: number }[], patch: Partial<Cell>) {
    const cles = new Set(cells.map((c) => cleCase(c.x, c.y)));
    setParcelDetail((d) =>
      d
        ? {
            ...d,
            parcel: {
              ...d.parcel,
              cells: (d.parcel.cells ?? []).map((c) => (cles.has(cleCase(c.x, c.y)) ? { ...c, ...patch } : c)),
            },
          }
        : d,
    );
  }

  /** Change la campagne affichée, sans attendre le serveur — comme la ferme. */
  function modifierCampagneLocalement(def: DefConstruction, cells: { x: number; y: number }[], forme?: number) {
    const maintenant = new Date().toISOString();
    setParcelDetail((d) => {
      if (!d?.domaine) return d;
      const parCle = new Map((d.domaine.campagne ?? []).map((c) => [cleCase(c.x, c.y), c]));
      for (const p of cells) {
        const k = cleCase(p.x, p.y);
        const c = parCle.get(k) ?? { x: p.x, y: p.y, sol: "PRE", fleurie: false, niveau: 0, forme: 0, boiseDepuis: null };
        let n: CaseCampagneVue = c;
        if (forme !== undefined) n = { ...c, forme };
        else if (def.regle === "EAU") n = { ...c, sol: "EAU", fleurie: false, forme: 0, boiseDepuis: null };
        else if (def.regle === "BOIS") n = { ...c, sol: "BOIS", fleurie: false, forme: 0, boiseDepuis: maintenant };
        else if (def.regle === "PRAIRIE") n = { ...c, sol: "PRE", fleurie: true, forme: 0, boiseDepuis: null };
        else if (def.regle === "COUPE") n = { ...c, boiseDepuis: maintenant };
        else if (def.regle === "RELIEF") n = { ...c, niveau: c.niveau + (def.id === "surelever" ? 1 : -1) };
        else if (def.regle === "PRE") n = { ...c, sol: "PRE", fleurie: false, forme: 0, boiseDepuis: null };
        if (n.sol === "PRE" && !n.fleurie && n.niveau === 0) parCle.delete(k);
        else parCle.set(k, n);
      }
      return { ...d, domaine: { ...d.domaine, campagne: [...parCle.values()] } };
    });
  }

  /**
   * Les cases de campagne qu'un redessin du pays a recouvertes.
   *
   * Quand la ferme grandit, la route peut glisser d'un couloir, un voisin
   * s'installer : la vue signale ce qui se retrouve dessous. Ces cases
   * disparaissent aussitôt de l'écran, et le serveur les rend à l'herbe en
   * remboursant le travail qu'elles portaient.
   */
  const enfouiesEnCours = useRef(new Set<string>());
  async function rendreCampagneEnfouie(cells: { x: number; y: number }[]) {
    if (!player || !activeParcelId) return;
    const parcelId = activeParcelId;
    const neuves = cells.filter((c) => !enfouiesEnCours.current.has(`${parcelId}:${cleCase(c.x, c.y)}`));
    if (!neuves.length) return;
    const cles = new Set(neuves.map((c) => cleCase(c.x, c.y)));
    for (const k of cles) enfouiesEnCours.current.add(`${parcelId}:${k}`);
    setParcelDetail((d) =>
      d?.domaine && d.parcel.id === parcelId
        ? { ...d, domaine: { ...d.domaine, campagne: (d.domaine.campagne ?? []).filter((c) => !cles.has(cleCase(c.x, c.y))) } }
        : d,
    );
    try {
      const r = await api<{ rendues: number; rendu: number; bois: number }>(`/parcels/${parcelId}/campagne/enfouies`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id, cells: neuves }),
      });
      if (r.rendues > 0) {
        const s = r.rendues > 1 ? "s" : "";
        flashToast(
          `${r.rendues} case${s} de campagne sous le nouveau tracé du pays : rendue${s} à l'herbe, +${r.rendu + r.bois} € remboursés`,
        );
        void refreshPlayer();
      }
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
      void loadParcel(parcelId).catch(() => undefined);
    } finally {
      for (const k of cles) enfouiesEnCours.current.delete(`${parcelId}:${k}`);
    }
  }

  /**
   * Valider un geste de terrain, sur la ferme **et** dans la campagne.
   *
   * Chaque zone a sa règle : le gros terraformage se fait dehors, les champs
   * et chemins dedans. Dans la campagne, une case non façonnée est de
   * l'herbe, et une case sous une route, la cour, le village ou un champ
   * voisin se refuse — c'est la vue qui les connaît.
   */
  function validerTerrain(def: DefConstruction, cells: readonly { x: number; y: number }[]) {
    const ferme = cells.filter((c) => dansBornes(bornesIci, c.x, c.y));
    const dehors = cells.filter((c) => !dansBornes(bornesIci, c.x, c.y));
    const parts = [] as ReturnType<typeof validerPeinture>[];
    if (ferme.length) parts.push(validerPeinture(grilleDomaine, def, ferme));
    if (dehors.length) {
      const connues = new Set(campagneCases.map((c) => cleCase(c.x, c.y)));
      const grille = construireGrille({
        bornes: {
          minX: bornesIci.minX - PORTEE_CAMPAGNE,
          minY: bornesIci.minY - PORTEE_CAMPAGNE,
          maxX: bornesIci.maxX + PORTEE_CAMPAGNE,
          maxY: bornesIci.maxY + PORTEE_CAMPAGNE,
        },
        cells: [
          ...campagneCases.map((c) => ({ ...c, sol: c.sol as "PRE" | "EAU" | "BOIS" })),
          ...dehors
            .filter((c) => !connues.has(cleCase(c.x, c.y)) && !campagneBloquee.has(cleCase(c.x, c.y)))
            .map((c) => ({ x: c.x, y: c.y, sol: "PRE" as const })),
        ],
        zone: "CAMPAGNE",
      });
      const v = validerPeinture(grille, def, dehors);
      // Une case absente de la grille est sous un obstacle, ou trop loin.
      const cases = v.cases.map((c) =>
        c.raison === "FRICHE" ? { ...c, raison: campagneBloquee.has(cleCase(c.x, c.y)) ? ("OCCUPE" as const) : ("HORS_DOMAINE" as const) } : c,
      );
      parts.push({ ...v, cases });
    }
    const cases = parts.flatMap((p) => p.cases);
    const ok = cases.some((c) => c.ok && c.change);
    const refus = cases.find((c) => !c.ok && c.raison !== "DEJA") ?? cases.find((c) => !c.ok);
    return { ok, raison: ok ? undefined : (refus?.raison ?? "DEJA"), cases, cout: parts.reduce((s, p) => s + p.cout, 0) };
  }

  /** L'outil Berges : le coin visé passe au style suivant. Gratuit et instantané. */
  async function faconnerBerge(x: number, y: number, coin: Coin) {
    if (!player || !activeParcelId) return;
    if (!coinFaconnable(eauxSet, x, y, coin)) {
      flashToast("Ce coin continue dans l'eau : visez un coin de la rive", true);
      return;
    }
    const forme = formeDe(x, y);
    const suivant = styleSuivant(styleCoin(forme, coin));
    const dehors = !dansBornes(bornesIci, x, y);
    if (dehors) modifierCampagneLocalement(defConstruction("berge")!, [{ x, y }], avecStyleCoin(forme, coin, suivant));
    else modifierCasesLocalement([{ x, y }], { forme: avecStyleCoin(forme, coin, suivant) });
    try {
      await api(`/parcels/${activeParcelId}/${dehors ? "campagne/berges" : "berges"}`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id, x, y, coin, style: suivant }),
      });
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
      void loadParcel(activeParcelId).catch(() => undefined);
    }
  }

  async function poserObjet(def: DefConstruction, x: number, y: number) {
    if (!player || !activeParcelId) return;
    const v = validerPose(grilleDomaine, def, { x, y, rotation: rotationArme });
    if (!v.ok) {
      flashToast(LIBELLE_REFUS[v.raison ?? "HORS_DOMAINE"], true);
      return;
    }
    if (!canPay(player, def.prix)) {
      flashToast(`Il vous manque ${Math.ceil(def.prix - player.crd)} €`, true);
      return;
    }
    setBusy(true);
    try {
      await api(`/parcels/${activeParcelId}/amenagements`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id, type: def.id, x, y, rotation: rotationArme }),
      });
      await apresConstruction(`${def.nom} posé · −${def.prix} €`);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  /** Une rangée d'objets tracée au glissé : ce qui tient se pose, d'un seul paiement. */
  async function tracerObjets(cells: { x: number; y: number }[]) {
    if (!player || !activeParcelId || !defArme || !armeTracable) return;
    const def = defArme;
    const t = poserLeLong(def, cells);
    setApercuTerrain([]);
    if (!t.ok.length) {
      flashToast(t.refus ?? "Rien à poser ici", true);
      return;
    }
    setBusy(true);
    try {
      const r = await api<{ poses: number; cout: number }>(`/parcels/${activeParcelId}/amenagements/trace`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id, type: def.id, cells: t.ok, rotation: rotationArme }),
      });
      await apresConstruction(`${def.nom} × ${r.poses} · −${r.cout.toLocaleString("fr-FR")} €`);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  async function deplacerObjet(id: string, x: number, y: number, rotation: number, message: string) {
    if (!player) return;
    setBusy(true);
    try {
      await api(`/amenagements/${id}/move`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id, x, y, rotation }),
      });
      setDeplaceObjet(null);
      await apresConstruction(message);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  async function retirerObjet(id: string) {
    if (!player) return;
    const a = amenagements.find((x) => x.id === id);
    const nom = (a && defConstruction(a.type)?.nom) ?? "Élément";
    setBusy(true);
    try {
      const r = await api<{ value: number }>(`/amenagements/${id}/sell`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id }),
      });
      setChoixConstruction(null);
      await apresConstruction(`${nom} retiré · +${r.value} €`, "click");
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  function acheterLot(lot: DomaineVue["lots"][number]) {
    if (!player || !activeParcelId) return;
    if (lot.etat === "ENCLAVE") {
      flashToast("Lot enclavé — achetez d'abord un lot qui touche votre terrain", true);
      return;
    }
    if (player.level < lot.niveau) {
      flashToast(`Ce lot s'achète au niveau ${lot.niveau}`, true);
      return;
    }
    if (!canPay(player, lot.prix)) {
      flashToast(`Il vous manque ${Math.ceil(lot.prix - player.crd)} € pour ce lot`, true);
      return;
    }
    const parcelleId = activeParcelId;
    setConfirmRequest({
      title: `Acheter ce lot de ${lot.aAcheter} cases ?`,
      detail: `${lot.prix.toLocaleString("fr-FR")} € · la friche devient un pré à vous, prêt à aménager. Ce que vous avez façonné dans la campagne sur ce lot passe dans la ferme tel quel.`,
      confirmLabel: `Acheter · ${lot.prix.toLocaleString("fr-FR")} €`,
      onConfirm: async () => {
        try {
          const r = await api<{ paid: number; cases: number }>(`/parcels/${parcelleId}/lots/buy`, {
            method: "POST",
            body: JSON.stringify({ userId: player.id, lot: lot.id }),
          });
          jouerSon("construction");
          await apresConstruction(`Lot acheté · ${r.cases} cases de plus · −${r.paid.toLocaleString("fr-FR")} €`);
        } catch (e) {
          flashToast(e instanceof Error ? e.message : String(e), true);
        }
      },
    });
  }

  /** Un toucher sur la ferme, en construction. */
  function cliqueConstruction(x: number, y: number, mods: PointerMods, frac?: { fx: number; fy: number }) {
    if (defArme?.pose === "OUTIL" && !deplaceObjet) {
      if (!eauxSet.has(cleCase(x, y))) {
        flashToast("Berges : visez le coin d'un lac", true);
        return;
      }
      void faconnerBerge(x, y, coinVise(frac?.fx ?? hoverCell?.fx ?? 0, frac?.fy ?? hoverCell?.fy ?? 0));
      return;
    }
    if (tool === "BUILD") {
      void applyToolOnCell(x, y, mods);
      return;
    }
    const k = grilleDomaine.cases.get(cleCase(x, y));
    if (deplaceObjet) {
      const a = amenagements.find((o) => o.id === deplaceObjet);
      const def = a && defConstruction(a.type);
      if (!a || !def) return setDeplaceObjet(null);
      const v = validerPose(grilleDomaine, def, { x, y, rotation: rotationArme }, a.id);
      if (!v.ok) return flashToast(LIBELLE_REFUS[v.raison ?? "HORS_DOMAINE"], true);
      void deplacerObjet(a.id, x, y, rotationArme, `${def.nom} déplacé`);
      return;
    }
    // La campagne autour de la ferme : on y façonne le terrain.
    if (!dansBornes(bornesIci, x, y)) {
      if (defArme?.pose === "TERRAIN") return void peindreTerrain([{ x, y }]);
      flashToast("La campagne se façonne : relief, eau, bois, prairie — choisissez un outil de terraformage", true);
      return;
    }
    if (!k) {
      // La friche : c'est un lot à vendre.
      const lot = domaine?.lots.find(
        (l) => l.etat !== "POSSEDE" && x >= l.x && x < l.x + l.w && y >= l.y && y < l.y + l.h,
      );
      if (lot) acheterLot(lot);
      return;
    }
    if (defArme?.pose === "OBJET") return void poserObjet(defArme, x, y);
    if (defArme?.pose === "TERRAIN") return void peindreTerrain([{ x, y }]);
    // Rien d'armé : toucher un élément le choisit.
    if (k.volume?.type === "OBJET") {
      setChoixConstruction({ kind: "OBJET", id: k.volume.id });
      playUiSound("click");
    } else if (k.volume?.type === "BATIMENT") {
      setChoixConstruction({ kind: "BATIMENT", id: k.volume.id });
      playUiSound("click");
    } else {
      setChoixConstruction(null);
    }
  }

  function tournerChoix() {
    if (deplaceObjet || (defArme && defArme.pose === "OBJET")) {
      setRotationArme((r) => (r + 1) % 4);
      return;
    }
    if (tool === "BUILD") {
      setBuildRotation((r) => (r + 1) % 4);
      return;
    }
    if (choixConstruction?.kind === "OBJET") {
      const a = amenagements.find((x) => x.id === choixConstruction.id);
      const def = a && defConstruction(a.type);
      if (!a || !def || def.rotations.length < 2) return;
      const i = def.rotations.indexOf(a.rotation);
      const next = def.rotations[(i + 1) % def.rotations.length] ?? 0;
      void deplacerObjet(a.id, a.originX, a.originY, next, `${def.nom} tourné`);
    } else if (choixConstruction?.kind === "BATIMENT") {
      const b = (parcel?.buildings ?? []).find((x) => x.id === choixConstruction.id);
      if (b) void rotateBuilding(b.id, BUILDING_DEFS[b.type].name);
    }
  }

  function deplacerChoix() {
    if (choixConstruction?.kind === "OBJET") {
      const a = amenagements.find((x) => x.id === choixConstruction.id);
      if (!a) return;
      setArme(null);
      setRotationArme(a.rotation);
      setDeplaceObjet(a.id);
      setChoixConstruction(null);
    } else if (choixConstruction?.kind === "BATIMENT") {
      const id = choixConstruction.id;
      setArme(null);
      setChoixConstruction(null);
      startMoveBuilding(id);
    }
  }

  /**
   * `R` tourne, `Échap` recule d'un cran, `B` entre et sort.
   *
   * En capture : Échap ne doit pas, en plus, vider une sélection ou changer
   * d'outil par le raccourci général du bureau.
   */
  useEffect(() => {
    if (!player) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (!construction) {
        if ((e.key === "b" || e.key === "B") && !isMobile && !visiting) {
          e.preventDefault();
          entrerConstruction();
        }
        return;
      }
      if (e.key === "r" || e.key === "R") {
        if (tool === "BUILD") return; // l'effet de pose s'en charge
        e.stopImmediatePropagation();
        tournerChoix();
      } else if (e.key === "Escape") {
        e.stopImmediatePropagation();
        if (tool === "BUILD") {
          if (movingBuildingId) cancelMoveBuilding();
          setPendingBuild(null);
          setTool("SELECT");
          setArme(null);
        } else if (deplaceObjet) setDeplaceObjet(null);
        else if (apercuTerrain.length) setApercuTerrain([]);
        else if (arme) setArme(null);
        else if (choixConstruction) setChoixConstruction(null);
        else quitterConstruction();
      } else if (e.key === "b" || e.key === "B") {
        quitterConstruction();
      } else if ((e.key === "Delete" || e.key === "Backspace") && choixConstruction?.kind === "OBJET") {
        void retirerObjet(choixConstruction.id);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [construction, player?.id, tool, deplaceObjet, apercuTerrain, arme, choixConstruction, movingBuildingId, isMobile, visiting, domaine, amenagements, defArme]);

  // Changer de parcelle, ou partir chez un voisin, sort de la construction.
  useEffect(() => {
    if (construction && (visiting || !domaine)) quitterConstruction();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visiting, domaine == null, activeParcelId]);

  /** Le bâtiment dont la fiche est ouverte, et le troupeau qu'il abrite. */
  /** Où en est le joueur dans son palier — pour la jauge du bandeau. */
  const xpHere = useMemo(() => levelProgress(player?.xp ?? 0), [player?.xp]);


  const openBuilding = useMemo(
    () => (parcel?.buildings ?? []).find((b) => b.id === openBuildingId) ?? null,
    [parcel?.buildings, openBuildingId],
  );
  const openBuildingHerd = useMemo(() => {
    if (!openBuilding) return null;
    const barn = barns.find((b) => b.buildingId === openBuilding.id);
    if (!barn?.herd) return null;
    return {
      id: barn.herd.id,
      size: barn.herd.size,
      label: barn.herd.label,
      // Le lieu de vie est un état durable ; la fenêtre de sortie ne sert plus
      // qu'à jouer l'animation. La fiche lisait la seconde et affichait donc
      // « les bêtes sont à l'intérieur » pour un troupeau qui vivait au pré.
      out:
        barn.herd.housing === "OUTSIDE" ||
        Boolean(barn.herd.grazingUntil && barn.herd.grazingUntil > Date.now()),
      canGraze: barn.canLiveOutside ?? barn.canGraze,
      grazeRefusal: barn.outsideRefusal ?? barn.grazeRefusal,
      outsideCount: barn.outsideCount,
      shelteredCount: barn.shelteredCount,
    };
  }, [openBuilding, barns]);

  function brushCells(x: number, y: number): { x: number; y: number }[] {
    const cells: { x: number; y: number }[] = [];
    for (let dy = 0; dy < brush; dy++) {
      for (let dx = 0; dx < brush; dx++) {
        const cx = x + dx;
        const cy = y + dy;
        if (grilleDomaine.cases.has(cleCase(cx, cy))) cells.push({ x: cx, y: cy });
      }
    }
    return cells;
  }

  /**
   * Chaque case d'un tracé grossie au pinceau, sans borne de grille.
   *
   * `expandBrush` s'arrête à 0..gridW : un domaine agrandi a des champs en
   * coordonnées négatives, qu'il ne voyait pas. Le tri se fait ensuite, sur ce
   * qu'on possède vraiment (`surChamps`).
   */
  function etaler(cells: { x: number; y: number }[]): { x: number; y: number }[] {
    const vus = new Set<string>();
    const out: { x: number; y: number }[] = [];
    for (const c of cells) {
      for (let dy = 0; dy < brush; dy++) {
        for (let dx = 0; dx < brush; dx++) {
          const k = cleCase(c.x + dx, c.y + dy);
          if (vus.has(k)) continue;
          vus.add(k);
          out.push({ x: c.x + dx, y: c.y + dy });
        }
      }
    }
    return out;
  }

  /**
   * Sélection retenue au début d'un tracé.
   *
   * Le geste s'applique toujours à **cet** état, jamais au précédent aperçu :
   * sinon un tracé additif se dédoublerait à chaque image, et un tracé qui
   * retire effacerait sa propre trace au fur et à mesure. Le mode du geste
   * (ajouter, retirer, remplacer) est décidé par `ui/selection`.
   */
  const strokeBase = useRef<{ x: number; y: number }[]>([]);

  /**
   * Dernière case posée : point d'ancrage de Maj+clic.
   *
   * C'est l'idiome de toutes les listes de bureau — cliquer, puis Maj+cliquer
   * plus loin pour prendre tout ce qu'il y a entre les deux. Sur une grille,
   * « entre les deux » est le rectangle plein.
   */
  const selectionAnchor = useRef<{ x: number; y: number } | null>(null);

  /**
   * Pose un lot de cases selon le mode du geste.
   *
   * Un seul chemin pour le clic, le tracé et Ctrl+A : c'est ce qui garantit
   * que les trois se comportent pareil, ce qui n'était pas le cas avant —
   * le clic basculait, le tracé ajoutait toujours, et rien ne retirait.
   */
  function commitSelection(block: { x: number; y: number }[], mode: SelectMode) {
    setSelectedCells((prev) => applySelection(prev, block, mode));
  }

  /**
   * Change d'outil et décide du sort de la sélection.
   *
   * Passer de « Blé » à « Orge » garde les cases retenues — c'est le même
   * geste, on change d'avis sur la graine. Passer de « Semer » à « Labourer »
   * les vide : la sélection ne veut plus rien dire. Les deux coques appellent
   * cette même fonction, sinon clavier et souris divergeraient.
   */
  function pickTool(t: Tool) {
    const keep =
      (isPlantTool(tool) && isPlantTool(t)) ||
      (isSoilTool(tool) && isSoilTool(t)) ||
      (tool === "HARVEST" && t === "HARVEST");
    setTool(t);
    // Changer d'outil abandonne un déménagement en cours : sans ce ménage,
    // l'état survivrait sans fantôme ni barre, et le prochain « Construire »
    // partirait sur la route du déplacement.
    if (t !== "BUILD" && movingBuildingId) cancelMoveBuilding();
    if (!keep && t !== "BUILD") {
      setSelectedCells([]);
      selectionAnchor.current = null;
    }
  }

  /** Cases éligibles à l'outil courant — sert à « Tout sélectionner ». */
  function eligibleCells(t: Tool): { x: number; y: number }[] {
    const out: { x: number; y: number }[] = [];
    for (const c of grid) {
      if (c.kind === "BUILDING" || c.kind === "VEHICLE") continue;
      // Un pré, un étang ou un chemin ne se travaillent pas.
      if (c.revetement) continue;
      // Le pré nu ne se propose qu'à la charrue, qui le remet en champ.
      if ((c.sol ?? "CHAMP") !== "CHAMP" && !(t === "PLOW" && c.sol === "PRE" && c.kind === "EMPTY")) continue;
      if (isPlantTool(t) && c.kind === "CROP") continue;
      if (t === "HARVEST" && c.kind !== "CROP") continue;
      // Presser, ramasser et désherber ne concernent qu'une poignée de cases :
      // tout sélectionner enverrait le reste au serveur pour se faire refuser.
      if (t === "BALE" && (c.strawTons ?? 0) <= 0) continue;
      if (t === "COLLECT" && (c.baleCount ?? 0) <= 0) continue;
      if (t === "WEED" && (c.weedPressure ?? 0) <= 0) continue;
      out.push({ x: c.x, y: c.y });
    }
    return out;
  }

  /** Crée le compte seul : le métier et la terre se choisissent juste après. */
  async function register() {
    setBusy(true);
    setErr(null);
    try {
      const r = await api<{
        token: string;
        player: Player;
        resume?: SessionResume;
      }>("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          email,
          displayName: name.trim(),
          // Pas de repli : un compte créé avec un mot de passe deviné
          // d'avance n'est pas un compte protégé, et la route est publique.
          accessCode,
        }),
      });
      applyAuth(r);
      await Promise.all([refreshMeta(), loadWorld()]);
      setMsg(null);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  /**
   * Pailler l'étable.
   *
   * On ne passe pas de tonnage : le serveur étale ce qu'il faut pour le cycle,
   * borné par la place et par le stock. Calculer des tonnes de paille de tête
   * n'a aucun intérêt de jeu.
   */
  async function spreadBedding(herdId: string) {
    if (!player) return;
    setBusy(true);
    try {
      const r = await api<{ tons: number; beddingTons: number }>(`/herds/${herdId}/bedding`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id }),
      });
      flashToast(`Litière refaite · ${r.tons.toFixed(2)} t de paille étalée`);
      await refreshPlayer().catch(() => undefined);
      if (activeParcelId) await loadLivestock(activeParcelId);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  /** Fin de l'installation guidée : métier + parcelle offerte. */
  async function claimStarterParcel(opts: {
    specialization: Specialization;
    parcelId: string;
    appearance: CharacterAppearance;
  }) {
    setBusy(true);
    setErr(null);
    try {
      const r = await api<{ player: Player }>("/world/claim", {
        method: "POST",
        body: JSON.stringify(opts),
      });
      await Promise.all([refreshMeta(), loadWorld()]);
      // Un seul rendu : le vol d'approche, puis la ferme. Jamais l'inverse.
      arrivalShownRef.current = true;
      setShowArrival(true);
      if (r.player.farm?.parcels[0]) setActiveParcelId(r.player.farm.parcels[0].id);
      setPlayer(r.player);
      setMsg("Bienvenue chez vous !");
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function login() {
    setBusy(true);
    setErr(null);
    try {
      if (!email) throw new Error("Email requis");
      const r = await api<{
        token: string;
        player: Player;
        resume?: SessionResume;
      }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, accessCode }),
      });
      await loadWorld().catch(() => undefined);
      applyAuth(r);
      // Compte créé avant que le code de secours existe : le serveur vient
      // d'en remettre un. C'est la seule occasion de le montrer.
      await refreshMeta();
      if (!r.resume || r.resume.awayMs < 30_000) setMsg("Connexion OK");
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }


  /**
   * Demander un lien de réinitialisation.
   *
   * Le serveur répond la même chose pour une adresse connue et pour une
   * inconnue — c'est ce qui empêche l'écran de devenir un annuaire des comptes
   * qui jouent. L'écran doit donc afficher ce message **tel quel**, sans
   * chercher à le nuancer selon ce qu'il croit savoir.
   */
  async function demanderLienMdp() {
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const r = await api<{ message: string }>("/auth/forgot", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setMsg(r.message);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  /**
   * Poser le nouveau mot de passe, depuis le lien reçu.
   *
   * Le jeton ne vient pas d'un champ : il est dans l'adresse. On le retire de
   * la barre d'adresse dès qu'il a servi — un jeton qui reste dans
   * l'historique du navigateur, dans un signet ou dans le `Referer` d'une
   * requête suivante est un secret qui voyage plus loin que prévu. Il est
   * certes déjà brûlé côté serveur à ce moment-là ; l'effacer coûte une ligne
   * et referme le cas où la réponse n'arriverait pas.
   */
  async function poserNouveauMdp() {
    if (!jetonReinit) return;
    setBusy(true);
    setErr(null);
    try {
      const r = await api<{
        token: string;
        player: Player;
        resume?: SessionResume;
      }>("/auth/reset", {
        method: "POST",
        body: JSON.stringify({ jeton: jetonReinit, accessCode }),
      });
      await loadWorld().catch(() => undefined);
      applyAuth(r);
      await refreshMeta();
      setMsg("Nouveau mot de passe enregistré");
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setJetonReinit(null);
      effacerJetonDeLAdresse();
      setBusy(false);
    }
  }

  /**
   * Rentrer une caisse livrée.
   *
   * On la retire de la liste **avant** la réponse du serveur : c'est ce retrait
   * qui déclenche l'animation de rangement dans la vue 3D — la caisse s'envole
   * vers le bâtiment qui la stocke. Attendre l'aller-retour réseau ferait
   * démarrer le geste une demi-seconde après le doigt.
   */
  async function collectSupply(id: string) {
    setSupplies((prev) => prev.filter((s) => s.id !== id));
    try {
      const r = await api<{ collected: string; tons: number }>(`/supplies/${id}/collect`, {
        method: "POST",
      });
      const nom = GOOD_DEFS[r.collected as TradeGood]?.name ?? r.collected;
      /* Rentrer une caisse est un transport, pas une téléportation — « on
         clique sur le paquet pour l'envoyer au silo et là c'est l'engin qui
         l'amène ». C'est la vue qui joue le convoi, dès le toucher : elle seule
         sait où la caisse est posée, où attend l'attelage et où est la porte
         du bâtiment. Le passer par le moteur des chantiers le faisait partir
         d'un coin du champ, en allers-retours de labour. */
      flashToast(`${r.tons} t de ${nom.toLowerCase()} · l'attelage vient la chercher`);
      await refreshPlayer().catch(() => undefined);
    } catch (e) {
      // Refusée — le camion n'était pas là, ou la caisse n'est plus : on
      // remet la liste au clair plutôt que de laisser un trou.
      if (farmId) void loadSupplies(farmId);
      flashToast(e instanceof Error ? e.message : String(e), true);
    }
  }

  async function applyToolOnCell(x: number, y: number, mods: PointerMods = DEFAULT_MODS) {
    if (!player || !activeParcelId) return;
    playUiSound("click");

    // Cliquer une construction ouvre sa fiche — c'est là qu'on la tourne, qu'on
    // l'améliore, qu'on la démolit, et qu'on fait sortir ou rentrer les bêtes.
    // Jusqu'ici un bâtiment n'était cliquable nulle part : tout passait par un
    // panneau latéral où il fallait le retrouver dans une liste.

    if (tool === "SELECT") {
      const cell = grid.find((c) => c.x === x && c.y === y);
      if (cell?.kind === "BUILDING" && cell.buildingId) {
        setOpenBuildingId(cell.buildingId);
        return;
      }
    }

    if (tool === "SELECT") {
      const block = brushCells(x, y);
      setSelectedCells(block);
      flashToast(describeCell(x, y));
      return;
    }

    if (isFieldWorkTool(tool)) {
      // Maj+clic prend tout le rectangle depuis la dernière case posée. Sans
      // ancre — premier clic de la partie — il n'y a rien à étendre, on pose.
      const anchor = selectionAnchor.current;
      const block = surChamps(
        mods.extend && anchor ? etaler(rectangleCases(anchor, { x, y }, bornesIci)) : brushCells(x, y),
      );
      commitSelection(block, mods.mode);
      if (!mods.extend) selectionAnchor.current = { x, y };
      return;
    }

    if (tool === "BUILD") {
      if (visiting) {
        flashToast("Pas de construction chez le voisin", true);
        return;
      }
      const def = BUILDING_DEFS[buildType];
      if (!canPlaceBuildingAt(x, y)) {
        const reason =
          refusPoseBatiment(x, y, buildRotation, buildType) ??
          (!canPay(player, def.cost) ? `€ insuffisants (${def.cost})` : "Place occupée");
        flashToast(reason, true);
        return;
      }
      // Le clic **retient** la place, il ne dépense pas. La construction part
      // du bouton « Construire », donc jamais par accident.
      setPendingBuild({ x, y });
      return;
    }

  }

  /**
   * Clic droit sur une case — bureau seulement.
   *
   * Il ne duplique pas la barre d'outils : il propose ce qui est **propre à
   * cette case-là**, c'est-à-dire ce qu'on ne peut pas faire autrement sans la
   * retrouver dans une liste latérale.
   */
  function openCellMenu(cell: { x: number; y: number }, screen: { x: number; y: number }) {
    if (isMobile) return;
    const c = grid.find((g) => g.x === cell.x && g.y === cell.y);
    const items: CellContextItem[] = [];

    if (c?.kind === "BUILDING" && c.buildingId) {
      const b = (parcel?.buildings ?? []).find((x) => x.id === c.buildingId);
      items.push({
        label: "Ouvrir la fiche",
        hint: "Tourner, améliorer, démolir",
        onPick: () => setOpenBuildingId(c.buildingId!),
      });
      if (b && !visiting) {
        items.push({
          label: "Tourner d’un quart",
          onPick: () => void rotateBuilding(b.id, BUILDING_DEFS[b.type].name),
        });
        items.push({
          label: "Déplacer",
          hint: "il garde son niveau et son contenu",
          onPick: () => startMoveBuilding(b.id),
        });
      }
    } else {
      items.push({
        label: "Ajouter à la sélection",
        hint: "comme Ctrl+clic",
        onPick: () => commitSelection(brushCells(cell.x, cell.y), "add"),
      });
      items.push({
        label: "Retirer de la sélection",
        hint: "comme Alt+clic",
        disabled: selectedCells.length === 0,
        onPick: () => commitSelection(brushCells(cell.x, cell.y), "remove"),
      });
      items.push({
        label: "Sélectionner la ligne",
        onPick: () =>
          commitSelection(
            Array.from({ length: gw }, (_, x) => ({ x, y: cell.y })),
            "add",
          ),
      });
      items.push({
        label: "Sélectionner la colonne",
        onPick: () =>
          commitSelection(
            Array.from({ length: gh }, (_, y) => ({ x: cell.x, y })),
            "add",
          ),
      });
    }
    items.push({
      label: "Vider la sélection",
      disabled: selectedCells.length === 0,
      onPick: () => setSelectedCells([]),
    });

    setCellMenu({ cell, screen, title: describeCell(cell.x, cell.y), items });
  }

  /** Le prestataire n'est proposé que là où il a un sens : sur du travail aux champs. */
  const selectedAreGrass = useMemo(() => {
    if (!selectedCells.length) return false;
    return selectedCells.every((sel) => {
      const cell = parcel?.cells?.find((c) => c.x === sel.x && c.y === sel.y);
      return isMowCrop(cell?.crop);
    });
  }, [selectedCells, parcel?.cells]);

  /**
   * Y a-t-il de la paille à espérer ici ?
   *
   * L'option n'est proposée que si au moins une case concernée porte une
   * culture pailleuse. Sur de l'herbe seule, cocher « laisser l'andain »
   * n'aurait aucun effet — et un réglage sans effet fait douter de tous les
   * autres. Faute de sélection, on regarde ce qui est mûr : c'est ce que
   * « Tout récolter » va prendre.
   */
  const swathUsefulHere = useMemo(() => {
    const cible = selectedCells.length
      ? selectedCells.map((sel) => parcel?.cells?.find((c) => c.x === sel.x && c.y === sel.y))
      : (parcelDetail?.cellSims ?? [])
          .filter((s) => s.sim.ready)
          .map((s) => parcel?.cells?.find((c) => c.x === s.x && c.y === s.y));
    return cible.some((cell) => leavesSwath(cell?.crop));
  }, [selectedCells, parcel?.cells, parcelDetail?.cellSims]);

  const readyAreGrass = useMemo(() => {
    const ready = (parcelDetail?.cellSims ?? []).filter((s) => s.sim.ready);
    if (!ready.length) return false;
    return ready.every((s) => {
      const cell = parcel?.cells?.find((c) => c.x === s.x && c.y === s.y);
      return isMowCrop(cell?.crop);
    });
  }, [parcelDetail?.cellSims, parcel?.cells]);

  /**
   * Combien de cases de la sélection répondent à un critère de maturité.
   *
   * Le nombre de cases mûres affiché est celui de la **parcelle** ; la route,
   * elle, ne juge que la sélection. « Récolter 4 cases » restait donc actif sur
   * quatre cases vertes, et refusait en 409 après le chantier.
   */
  const dansSelection = useCallback(
    (predicat: (s: { ready: boolean; lost?: boolean }) => boolean) =>
      (parcelDetail?.cellSims ?? []).filter(
        (c) => selectedCells.some((sel) => sel.x === c.x && sel.y === c.y) && predicat(c.sim),
      ).length,
    [parcelDetail?.cellSims, selectedCells],
  );

  /**
   * Le maïs bon à ensiler **dans la sélection**.
   *
   * `silageReadyCount` compte la parcelle entière : il sert à allumer l'outil.
   * Le devis du prestataire, lui, ne porte que sur les cases retenues.
   */
  const silageDansSelection = useMemo(
    () =>
      (parcelDetail?.cellSims ?? []).filter((s) => {
        if (!selectedCells.some((sel) => sel.x === s.x && sel.y === s.y)) return false;
        const cell = (parcel?.cells ?? []).find((c) => c.x === s.x && c.y === s.y);
        return cell?.crop === "MAIZE" && !s.sim.lost && s.sim.progress >= SILAGE_MIN_PROGRESS;
      }).length,
    [parcelDetail?.cellSims, parcel?.cells, selectedCells],
  );

  const contractorOffer = useMemo(() => {
    /*
     * Le travail se déduit de l'outil, une seule fois.
     *
     * Cette cascade était écrite à la main et ne connaissait pas le
     * désherbage : le devis valait `null`, le bouton disparaissait, et rien à
     * l'écran ne le disait. C'est exactement la moitié du signalement « il y a
     * des chantiers que tu peux faire faire par le pnj et d'autres non ? » —
     * l'autre moitié étant la liste des travaux acceptés, côté serveur.
     */
    let work = workOfTool(tool);
    /*
     * Le maïs qui n'est pas mûr en grain mais qui est bon à ensiler part en
     * ensilage — c'est la machine qui décide, ici comme au garage du joueur.
     * Sans cette bascule, le prestataire facturerait le barème moisson pour
     * un travail d'ensileuse, et repartirait bredouille sur un champ qui ne
     * demandait qu'à être coupé.
     */
    if (
      work === "HARVEST" &&
      dansSelection((sim) => sim.ready && !sim.lost) === 0 &&
      silageDansSelection > 0
    ) {
      work = "SILAGE";
    }
    if (!work || !selectedCells.length) return null;
    /* L'outil qu'il faut se lit dans le catalogue : un outil neuf y entre sans
       que cette ligne ait à l'apprendre. */
    const needed: MachineType =
      (Object.keys(MACHINE_DEFS) as MachineType[]).find((m) =>
        MACHINE_DEFS[m].works.includes(work as never),
      ) ?? "TRACTOR";
    const hasMachine = (player?.farm?.machines ?? []).some(
      (m) => m.type === needed && m.condition >= (MACHINE_DEFS[needed]?.minCondition ?? 15),
    );
    /*
     * Ce qui empêcherait le prestataire d'intervenir.
     *
     * Il vient avec son matériel : la question n'est donc pas le garage mais
     * la sélection. « Faire faire » restait cliquable sur des cases où il n'y
     * avait rien à récolter, et le devis payé partait en 409.
     */
    const retenues = (parcel?.cells ?? []).filter((c) =>
      selectedCells.some((sel) => sel.x === c.x && sel.y === c.y),
    );
    const blocage =
      work === "HARVEST" || work === "MOW"
        ? dansSelection((sim) => sim.ready && !sim.lost) === 0
          ? "Rien de mûr dans la sélection — le prestataire n’aurait rien à récolter."
          : null
        : work === "PLOW"
          ? dansSelection((sim) => Boolean(sim.lost)) === 0
            ? "Aucune culture perdue à labourer dans la sélection."
            : null
          : /* Les quatre travaux que le dépannage vient de reprendre. Chacun a
               sa condition, et chacun doit la dire avant le clic : un devis
               payé qui repart en 409 est pire qu'un bouton absent. */
            work === "BALE"
            ? retenues.every((c) => (c.strawTons ?? 0) <= 0)
              ? "Aucun andain dans la sélection — rien à presser."
              : null
            : work === "COLLECT"
              ? retenues.every((c) => (c.baleCount ?? 0) <= 0)
                ? "Aucune botte dans la sélection — rien à ramasser."
                : null
              : work === "SILAGE"
                ? silageDansSelection === 0
                  ? "Aucun maïs assez avancé pour l’ensilage dans la sélection."
                  : null
                : work === "WEED"
                  ? retenues.every((c) => (c.weedPressure ?? 0) <= 0)
                    ? "Ces cases sont déjà propres — rien à désherber."
                    : null
                  : work === "STUBBLE"
                    ? /* Le déchaumeur reprend deux choses : un chaume, et une
                         terre nue à remettre en herbe. Refuser ne se dit que
                         si aucune des deux n'est là — la même règle que le
                         serveur, lue depuis `shared`. */
                      retenues.every(
                        (c) =>
                          c.kind !== "EMPTY" ||
                          (!canStubble({
                            harvestsSincePlow: c.harvestsSincePlow ?? 0,
                            residuePasses: c.residuePasses ?? 0,
                            hasStubble: Boolean(c.hasStubble),
                          }).ok &&
                            !canRegrass({
                              hasStubble: Boolean(c.hasStubble),
                              hasCrop: Boolean(c.crop),
                              worked: c.fieldStage !== "EMPTY",
                            })),
                      )
                      ? "Ni chaumes ni terre nue dans la sélection — rien à déchaumer."
                      : null
                    : null;
    /*
     * Le prix, ou rien du tout.
     *
     * L'entreprise de dépannage ne prend pas le déchaumage, la presse ni le
     * ramassage — c'est l'entraide entre joueurs qui les prend. On chiffrait
     * quand même, et le bouton « Payer · 428 € » s'affichait sur une presse
     * pour ne pouvoir que refuser : par un message pour la presse, par une
     * erreur de validation informe pour le déchaumage. Un bouton qui ne peut
     * qu'échouer ne doit pas exister ; `cost: null` l'efface des deux coques.
     */
    return {
      work,
      hasMachine,
      blocage,
      /*
       * Le prix **complet**, semences comprises.
       *
       * Le bouton annonçait le seul service et le serveur débitait le service
       * plus le sac : « Faire faire · 1 325 € » puis, au clic, « €
       * insuffisants — 3 737 requis ». Les deux côtés lisent désormais la
       * même fonction.
       */
      cost: acceptsUrgentContractor(work)
        ? contractorTotal(work, selectedCells.length, cropFromPlantTool(tool)).total
        : null,
    };
  }, [tool, selectedCells, selectedAreGrass, player?.farm?.machines, dansSelection, silageDansSelection]);

  /**
   * Ce qui manque au parc pour l'outil en main.
   *
   * Même fonction que le serveur — c'est le point : l'écran doit dire avant le
   * clic ce que la route répondrait après, mot pour mot. Un débutant pouvait
   * lancer sept travaux sur dix qui ne pouvaient que refuser en 409.
   */
  const machineManquante = useMemo(() => {
    const work = workOfTool(tool);
    if (!work) return null;
    /* `horloge` est passée plutôt que laissée par défaut : le message compte à
       rebours le retour de l'engin, et cette horloge bat à la seconde tant
       qu'un chantier tourne. Sans elle en dépendance, « de retour dans 2 min »
       resterait figé jusqu'au prochain rafraîchissement du parc. */
    const parc = explainNoMachine(
      (player?.farm?.machines ?? []) as MachineForWork[],
      work,
      horloge,
    );
    if (parc) return parc;
    /* Hors saison, le serveur refuse le semis : le bouton le dit avant, au
       lieu d'un clic qui ne donne rien. La culture était déjà barrée dans la
       liste, mais « Semer Blé · 3 cases » restait cliquable. */
    if (work === "PLANT") {
      const crop = cropFromPlantTool(tool);
      const verdict = crop ? canSowInSeason(crop, season) : null;
      if (verdict && !verdict.ok) return verdict.reason ?? "Hors saison";
    }
    // La machine est là ; reste à savoir si la sélection a de quoi l'occuper.
    if ((work === "HARVEST" || work === "MOW") && selectedCells.length) {
      if (dansSelection((sim) => sim.ready && !sim.lost) === 0) {
        return "Rien de mûr dans la sélection.";
      }
    }
    return null;
  }, [tool, player?.farm?.machines, selectedCells.length, dansSelection, horloge, season]);

  const laborQuote = useMemo(() => {
    if (visiting || !contractorOffer) return null;
    const n = selectedCells.length;
    if (n < MISSION_CELLS_MIN) return null;
    const crop: CropCode | undefined = cropFromPlantTool(tool) ?? undefined;
    return laborEscrow(contractorOffer.work, n, crop).escrow;
  }, [visiting, contractorOffer, selectedCells.length, tool]);

  /**
   * Pourquoi « Demander de l'aide » n'est pas sur l'écran.
   *
   * L'entraide ne se demande qu'entre 8 et 24 cases. Au-delà, le bouton
   * disparaît — sans un mot. Avec 73 cases retenues, une presse et pas de
   * presse au garage, le joueur se retrouvait donc devant un bouton grisé,
   * aucun recours visible, et un message qui lui disait de « publier un
   * chantier » : un mot qui n'est écrit nulle part dans le jeu, pour un
   * bouton qui n'était pas à l'écran. On dit le nombre, et la borne.
   */
  const laborBlocage = useMemo(() => {
    if (visiting || !contractorOffer || laborQuote !== null) return null;
    /* Le désherbage ne se publie pas en entraide : il se traite à la case, sur
       des surfaces plus petites que la fenêtre de huit. Le bouton disparaissait
       alors sans un mot — la même absence muette que le dépannage avait sur la
       presse, et qui a valu la question « il y a des chantiers que tu peux
       faire faire par le pnj et d'autres non ? ». */
    if (!acceptsLaborOrder(contractorOffer.work)) {
      return `${WORK_LABELS[contractorOffer.work]} ne se confie pas à un autre joueur — mais « Faire faire » l’envoie à une entreprise.`;
    }
    const n = selectedCells.length;
    if (!n || n >= MISSION_CELLS_MIN) return null;
    return `L’entraide se demande à partir de ${MISSION_CELLS_MIN} cases — vous en avez retenu ${n}.`;
  }, [visiting, contractorOffer, laborQuote, selectedCells.length]);

  async function publishLaborOrder() {
    if (!player || !activeParcelId || !contractorOffer || laborQuote == null) return;
    setBusy(true);
    try {
      const crop = cropFromPlantTool(tool) ?? undefined;
      const r = await api<{ escrow: number }>(`/parcels/${activeParcelId}/labor-orders`, {
        method: "POST",
        body: JSON.stringify({
          userId: player.id,
          work: contractorOffer.work,
          crop,
          cells: selectedCells,
        }),
      });
      flashToast("Cet argent est bloqué jusqu’à la fin (ou l’annulation).");
      setSelectedCells([]);
      await refreshPlayer().catch(() => undefined);
      await refreshMeta();
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  async function acceptLaborOrder(id: string) {
    if (!player) return;
    setBusy(true);
    try {
      const r = await api<{ order: LaborOrderView }>(`/labor-orders/${id}/accept`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id }),
      });
      setVisitOrder(r.order);
      setActiveParcelId(r.order.parcelId);
      setSheet(null);
      setShowEta(false);
      flashToast(`Chez ${r.order.clientName} — ${WORK_LABELS[r.order.work]}`);
      await loadParcel(r.order.parcelId).catch(() => undefined);
      await refreshMeta();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function abandonVisit() {
    if (!player || !visitOrder) return;
    setBusy(true);
    try {
      await api(`/labor-orders/${visitOrder.id}/abandon`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id }),
      });
      setVisitOrder(null);
      const home = player.farm?.parcels[0]?.id;
      if (home) setActiveParcelId(home);
      flashToast("Chantier relâché");
      await refreshMeta();
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  function goHome() {
    const home = player?.farm?.parcels[0]?.id;
    if (home) setActiveParcelId(home);
    setVisitOrder(null);
  }

  async function callContractor() {
    if (!player || !activeParcelId || !contractorOffer) return;
    if (contractorOffer.cost === null) {
      /* Le dépannage prend désormais les dix travaux : ce chemin n'a plus de
         cas connu. Il reste comme filet — un devis nul vaut mieux qu'un clic
         qui part sans prix. */
      flashToast(
        `Personne ne vient ${toolBareVerb(tool, selectedAreGrass).toLowerCase()} dans l’heure — passez par « Demander de l’aide ».`,
        true,
      );
      return;
    }
    setBusy(true);
    setErr(null);
    const workCells = selectedCells.slice();
    /* L'entreprise n'ouvre pas de chantier : son travail est fait au clic.
       Un identifiant fixe suffit donc — un second appel remplace le premier,
       ce qui est exactement ce qu'on veut d'une intervention instantanée.

       L'engin se déduit de l'outil en main, comme pour un chantier du joueur :
       une presse est une presse, y compris quand c'est le dépanneur qui la
       tire. La paire écrite à la main ne connaissait que la moissonneuse, et
       aurait envoyé un tracteur nu presser un andain. */
    flashWork(
      "prestataire",
      workMachineForTool(tool),
      workCells,
      contractorOffer.work === "MOW"
        ? "mow"
        : contractorOffer.work === "HARVEST" || contractorOffer.work === "SILAGE"
          ? "harvest"
          : undefined,
    );
    try {
      const r = await api<{ cost: number; cells: number; totalTons?: number }>(
        `/parcels/${activeParcelId}/contractor`,
        {
          method: "POST",
          body: JSON.stringify({
            userId: player.id,
            work: contractorOffer.work,
            crop: cropFromPlantTool(tool) ?? undefined,
            cells: workCells,
          }),
        },
      );
      /*
       * L'entreprise a fait ces cases : notre propre chantier dessus n'a plus
       * d'objet.
       *
       * Lancer un chantier puis appeler l'entreprise dans la seconde laissait
       * tourner le minuteur du premier jusqu'au bout, sur un champ déjà fait.
       * On l'annule (le gazole revient à la cuve), son bandeau s'en va, et sa
       * fin ne déclenchera plus rien.
       */
      for (const c of chantiers) {
        if (c.parcelId !== activeParcelId) continue;
        if (!c.cells.some((k) => workCells.some((w) => w.x === k.x && w.y === k.y))) continue;
        chantiersRepris.current.add(c.id);
        clore(c.id);
        stopWork(c.id);
        void api(`/jobs/${c.id}/cancel`, { method: "POST", body: JSON.stringify({ userId: player.id }) }).catch(() => undefined);
      }
      const tons = r.totalTons ? ` · ${r.totalTons.toFixed(2)} t` : "";
      flashToast(`C’est fait : ${WORK_LABELS[contractorOffer.work]} ×${r.cells}${tons} · −${r.cost} €`);
      setSelectedCells([]);
      await refreshPlayer().catch(() => undefined);
      await loadParcel(activeParcelId).catch(() => undefined);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
      stopWork();
    } finally {
      setBusy(false);
    }
  }

  /**
   * L'engin qu'on voit partir au champ.
   *
   * Cette fonction listait les correspondances à la main, avec les hypothèses
   * du tracteur à tout faire — « fertiliser, c'est un tracteur si l'on n'a pas
   * d'épandeur ». Depuis la séparation porteur / outil, un travail appartient à
   * exactement un outil, et le catalogue le dit déjà : le déduire évite qu'un
   * nouvel outil arrive sans que l'écran le sache.
   */
  function workMachineForTool(t: Tool): MachineType {
    const work = workOfTool(t);
    if (!work) return "TRACTOR";
    const outil = (Object.keys(MACHINE_DEFS) as MachineType[]).find((m) =>
      MACHINE_DEFS[m].works.includes(work as never),
    );
    return outil ?? "TRACTOR";
  }

  /**
   * Minuteries de l'engin au travail.
   *
   * Deux chantiers lancés coup sur coup partageaient les mêmes minuteries
   * anonymes : celle du premier effaçait l'engin du second en plein parcours.
   * On les garde pour pouvoir les annuler.
   */
  /**
   * Les minuteries d'animation, **par chantier**.
   *
   * Elles vivaient dans une seule liste, vidée à chaque nouveau départ : lancer
   * un travail sur une seconde parcelle coupait l'engin de la première en
   * pleine traversée. Une entrée par chantier, et chacun s'éteint tout seul.
   */
  const workTimers = useRef<Map<string, number[]>>(new Map());

  function flashWork(
    jobId: string,
    type: MachineType,
    cells: { x: number; y: number }[],
    cut?: "harvest" | "mow",
    extra?: { haul?: boolean; cargo?: string; jobMs?: number; delayMs?: number },
  ) {
    for (const t of workTimers.current.get(jobId) ?? []) window.clearTimeout(t);
    const minuteries: number[] = [];
    workTimers.current.set(jobId, minuteries);
    /*
     * La parcelle est retenue **maintenant**, pas au moment où l'engin entre.
     *
     * Le matériel met quelques secondes à arriver, et le joueur peut avoir
     * changé de champ entre-temps : lire la parcelle courante dans la
     * minuterie enverrait l'engin sur celle qu'on regarde. C'est le champ sur
     * lequel on a cliqué qui décide, et lui seul.
     */
    const parcelleDuChantier = activeParcelId;
    if (!parcelleDuChantier) return;
    // L'engin envoyé au chantier est celui du garage : il arrive avec son
    // usure, visible sur sa carrosserie.
    const used = (player?.farm?.machines ?? []).find((m) => m.type === type);
    // La traversée dure exactement ce que dure le chantier. Sans cela, une
    // moissonneuse T3 — deux fois plus rapide au compteur — traverserait le
    // champ comme une T1, et le palier ne se verrait nulle part.
    const duree = workAnimationMs(cells.length, extra?.jobMs);
    /*
     * Le temps d'amener le matériel.
     *
     * Le champ ne s'allume pas non plus pendant ce temps-là : « le matériel
     * arrive au champ » et un engin déjà en train de presser, ce serait dire
     * une chose et en montrer une autre. Les cases s'allument quand l'engin
     * y entre.
     */
    const attente = Math.max(0, extra?.delayMs ?? 0);
    /*
     * L'engin est annoncé tout de suite, le travail commence après l'attente.
     *
     * Le chantier n'était publié qu'à la fin du délai : pendant l'acheminement
     * la vue n'avait rien à dessiner, et la machine se matérialisait sur sa
     * première case. « Quand on fait une action avec le tracteur faudrait
     * qu'il arrive tranquillement sur le champ, pas pop d'un coup. »
     *
     * La vue reçoit donc le chantier immédiatement, avec le temps qu'il reste
     * avant le premier sillon : elle s'en sert pour amener l'attelage depuis
     * la cour. Les cases, elles, ne s'allument qu'au premier sillon — annoncer
     * un travail commencé pendant que le tracteur roule encore, ce serait dire
     * une chose et en montrer une autre.
     */
    const annoncer = () => {
      setActiveWorks((liste) => [
        ...liste.filter((w) => w.jobId !== jobId),
        {
          jobId,
          type,
          parcelId: parcelleDuChantier,
          cells,
          cut,
          haul: extra?.haul,
          cargo: extra?.cargo,
          condition: used?.condition,
          tier: asTier(used?.tier),
          durationMs: duree,
          approcheMs: attente,
        },
      ]);
    };
    const partir = () => {
      setPulseCells(cells);
      // Un peu de marge sur la durée du parcours : l'engin doit atteindre la
      // dernière case avant qu'on ne l'efface.
      minuteries.push(
        window.setTimeout(() => {
          setPulseCells([]);
          setActiveWorks((liste) => liste.filter((w) => w.jobId !== jobId));
          workTimers.current.delete(jobId);
        }, duree + 250),
      );
    };
    annoncer();
    if (attente === 0) partir();
    else minuteries.push(window.setTimeout(partir, attente));
  }

  /**
   * Rappeler l'engin — y compris celui qui n'est pas encore entré.
   *
   * Un travail refusé après l'ouverture du chantier laissait sinon arriver,
   * quelques secondes plus tard, une machine dont le travail n'aura pas lieu :
   * elle attend son tour dans une minuterie, et remettre l'état à zéro ne la
   * retient pas.
   */
  function stopWork(jobId?: string) {
    /* Sans identifiant, on rappelle tout : c'est le cas des travaux qui
       n'ouvrent pas de chantier, et celui d'une déconnexion. */
    const cibles = jobId ? [jobId] : [...workTimers.current.keys()];
    for (const id of cibles) {
      for (const t of workTimers.current.get(id) ?? []) window.clearTimeout(t);
      workTimers.current.delete(id);
    }
    setPulseCells([]);
    setActiveWorks((liste) =>
      jobId ? liste.filter((w) => w.jobId !== jobId) : [],
    );
  }

  /** Tracteur + remorque sur la parcelle d’arrivée, comme chez le voisin. */
  /**
   * @param depuis La case d'où part l'attelage.
   *
   * Absent pour une livraison qui arrive de l'extérieur : le camion entre par
   * le bord. Renseigné quand le joueur clique une caisse posée dans sa cour —
   * « on clique sur le paquet pour l'envoyer au silo et là c'est l'engin qui
   * l'amène ». Sans ce point de départ, l'attelage se serait matérialisé au
   * bord du champ pendant que la caisse disparaissait ailleurs.
   */
  function flashDeliveryArrival(commodity?: string) {
    if (visiting) return;
    const destBuilding = (parcel?.buildings ?? []).find(
      (b) =>
        b.type === "SILO" ||
        b.type === "HAY_BARN" ||
        b.type === "FARMHOUSE" ||
        b.type === "CATTLE_BARN",
    );
    const cells = deliveryHaulPath(
      gw,
      gh,
      destBuilding
        ? { x: destBuilding.originX, y: destBuilding.originY }
        : null,
    );
    if (cells.length < 2) return;
    setShowMarket(false);
    // Une livraison à la fois : le camion suivant remplace le précédent.
    flashWork("livraison", "TRACTOR", cells, undefined, { haul: true, cargo: commodity });
  }
  playHaulRef.current = flashDeliveryArrival;

  /** Travail de champ correspondant à l'outil en main. */
  function workOfTool(t: Tool): FarmWork | null {
    if (isPlantTool(t)) return "PLANT";
    if (t === "FERTILIZE") return "FERTILIZE";
    if (t === "PLOW") return "PLOW";
    if (t === "STUBBLE") return "STUBBLE";
    if (t === "WEED") return "WEED";
    if (t === "BALE") return "BALE";
    if (t === "COLLECT") return "COLLECT";
    if (t === "HARVEST") return selectedAreGrass ? "MOW" : "HARVEST";
    return null;
  }

  /**
   * Ouvre un chantier et attend qu'il soit fait.
   *
   * C'est aussi le seul endroit d'où part le bruit d'une machine : le son
   * suit le travail demandé, jamais l'outil choisi dans le rail. Un chantier
   * refusé par le serveur ne fait donc aucun bruit — ce qui est bien ce
   * qu'on veut, un moteur qui démarre pour rien étant un mensonge.
   *
   * Un travail de champ ne part plus au clic : il réserve ses cases, immobilise
   * son attelage, et prend le temps que sa largeur de travail impose. Tout est
   * vérifié à l'ouverture — l'attelage, la saison, les cases — pour que le
   * joueur sache tout de suite si son champ partira, plutôt qu'au bout de sept
   * minutes d'attente.
   */
  async function ouvrirChantier(
    work: FarmWork,
    cells: { x: number; y: number }[],
    crop?: CropCode,
  ): Promise<{
    id: string;
    durationMs: number;
    endsAt: number;
    cells: { x: number; y: number }[];
  } | null> {
    if (!player || !activeParcelId) return null;
    const r = await api<{
      job: {
        id: string;
        endsAt: string;
        durationMs: number;
        cells: { x: number; y: number }[];
        skipped?: number;
        machine?: { id: string; type: MachineType };
      };
    }>(`/parcels/${activeParcelId}/jobs`, {
      method: "POST",
      body: JSON.stringify({ userId: player.id, work, cells, ...(crop ? { crop } : {}) }),
    });
    const fin = new Date(r.job.endsAt).getTime();
    /*
     * Le chantier dit quelles cases il a retenues.
     *
     * Elles ne sont pas forcément celles demandées : une case déjà prise par
     * un autre chantier est laissée de côté plutôt que de faire refuser tout
     * le lot. C'est cette liste-là qu'il faut travailler et animer — envoyer
     * les cases demandées ferait refuser le travail au motif qu'elles ne font
     * pas partie du chantier.
     */
    const retenues = r.job.cells?.length ? r.job.cells : cells;
    jouerSon(SON_DU_TRAVAIL[work] ?? "tracteur");
    if (r.job.skipped) {
      flashToast(
        r.job.skipped === 1
          ? "1 case déjà sur un chantier — laissée de côté."
          : `${r.job.skipped} cases déjà sur un chantier — laissées de côté.`,
      );
    }
    setChantiers((liste) => [
      ...liste,
      {
        id: r.job.id,
        work,
        // La parcelle sur laquelle la route a réellement ouvert le chantier.
        parcelId: activeParcelId ?? "",
        cells: retenues,
        endsAt: fin,
        durationMs: r.job.durationMs,
        machine: r.job.machine?.type,
      },
    ]);
    return { id: r.job.id, durationMs: r.job.durationMs, endsAt: fin, cells: retenues };
  }

  /**
   * Attendre la fin du chantier — **après** avoir lancé l'engin.
   *
   * L'attente vivait dans `ouvrirChantier`, qui ne rendait la main qu'une fois
   * le travail terminé. L'animation, appelée juste après, ne partait donc
   * qu'à ce moment-là : « le chrono s'écoule, puis le véhicule apparaît à la
   * fin du chrono ». On voyait une attente sans engin, puis un engin sans
   * attente — exactement l'inverse de ce qui se passe dans un champ.
   *
   * Ouvrir et attendre sont deux gestes séparés : entre les deux, l'appelant
   * met l'engin en route, et il traverse pendant tout le chrono.
   */
  async function attendreChantier(jobId: string, endsAt: number): Promise<void> {
    const reste = endsAt - Date.now();
    if (reste > 0) await new Promise((resolve) => window.setTimeout(resolve, reste + 60));
    clore(jobId);
  }

  /**
   * Ouvre un travail sur des cases, puis le mène jusqu'au bout.
   *
   * `busy` couvrait toute la fonction, attente comprise : pendant les trois
   * minutes d'un semis, **tous** les boutons du jeu restaient éteints, sur
   * toutes les parcelles. Un joueur qui achetait une deuxième terre pour la
   * travailler ne pouvait rien y faire tant que la première tournait.
   *
   * Le verrou ne couvre plus que l'ouverture — l'aller-retour avec le serveur
   * qui réserve les cases et sort l'attelage. Il ne protège que d'un double
   * clic, et c'est tout ce qu'on lui demandait : une fois le chantier ouvert,
   * ses cases sont retenues côté serveur et un second travail ne peut plus les
   * reprendre. L'attente qui suit est libre, et c'est elle qui rend deux
   * chantiers possibles.
   */
  async function runWorkOnCells(cells: { x: number; y: number }[]) {
    if (!player || !activeParcelId || !cells.length || busy) return;
    setBusy(true);
    /** Le verrou est-il déjà rendu ? (il l'est dès le chantier ouvert). */
    let verrouRendu = false;
    const rendreLeVerrou = () => {
      if (verrouRendu) return;
      verrouRendu = true;
      setBusy(false);
    };
    setErr(null);
    // Réaffecté juste après l'ouverture du chantier : seules les cases qu'il a
    // retenues partent au travail.
    let workCells = cells.slice();
    const plantCrop = cropFromPlantTool(tool);
    const harvestCut = tool === "HARVEST" ? (selectedAreGrass ? "mow" : "harvest") : undefined;
    type LaborBit = { remaining: number; completed: boolean; payout?: number };
    let labor: LaborBit | undefined;
    let jobId: string | undefined;
    try {
      const work = workOfTool(tool);
      if (work) {
        const chantierOuvert = await ouvrirChantier(work, workCells, plantCrop ?? undefined);
        if (!chantierOuvert) return;
        jobId = chantierOuvert.id;
        workCells = chantierOuvert.cells;
        /* Les cases sont réservées, l'attelage est sorti : le jeu peut
           reprendre. C'est ici, et pas à la fin, que le verrou tombe. */
        rendreLeVerrou();
        /*
         * L'engin part **avec** le chrono, pas après lui.
         *
         * Le début du chrono, c'est le matériel qui arrive au champ : le
         * bandeau le dit, et l'engin n'entre qu'ensuite. Il traverse alors
         * tout le reste du chantier — même durée des deux côtés, pas deux
         * horloges qui divergent.
         */
        const arrivee = jobArrivalMs(chantierOuvert.durationMs);
        flashWork(
          chantierOuvert.id,
          tool === "HARVEST" && selectedAreGrass ? "TRACTOR" : workMachineForTool(tool),
          workCells,
          harvestCut,
          { jobMs: chantierOuvert.durationMs - arrivee, delayMs: arrivee },
        );
        await attendreChantier(chantierOuvert.id, chantierOuvert.endsAt);
        // Repris par l'entreprise pendant l'attente : il n'y a plus rien à faire.
        if (chantiersRepris.current.has(chantierOuvert.id)) {
          chantiersRepris.current.delete(chantierOuvert.id);
          return;
        }
      }
      if (plantCrop) {
        const crop = plantCrop;
        const sowingDirect = workCells.some((p) =>
          grid.some((c) => c.x === p.x && c.y === p.y && c.hasStubble),
        );
        const r = await api<{
          machine?: {
            wearApplied: number;
            condition: number;
            type: string;
            broke?: boolean;
            breakdown?: string | null;
          };
          labor?: LaborBit;
          directSeeded?: boolean;
        }>(`/parcels/${activeParcelId}/plant`, {
          method: "POST",
          body: JSON.stringify({
            userId: player.id,
            jobId,
            crop,
            cells: workCells,
            directSeed: sowingDirect,
          }),
        });
        setMsg(
          `Semé ${CROP_DEFS[crop].name} ×${workCells.length}${r.directSeeded || sowingDirect ? " en direct" : ""}` +
            wearNote(r.machine),
        );
        labor = r.labor;
      } else if (tool === "WEED") {
        const r = await api<{
          weeded: number;
          cost: number;
          machine?: { condition: number; type: string; broke?: boolean; breakdown?: string | null };
          labor?: LaborBit;
        }>(`/parcels/${activeParcelId}/weed`, {
          method: "POST",
          body: JSON.stringify({ userId: player.id, jobId, cells: workCells }),
        });
        setMsg(`Désherbé ×${r.weeded} · −${Math.round(r.cost)} €` + wearNote(r.machine));
        labor = r.labor;
      } else if (tool === "FERTILIZE") {
        const r = await api<{
          machine?: {
            condition: number;
            type: string;
            broke?: boolean;
            breakdown?: string | null;
          };
          labor?: { remaining: number; completed: boolean; payout?: number };
          usedManure?: boolean;
        }>(`/parcels/${activeParcelId}/fertilize`, {
          method: "POST",
          body: JSON.stringify({ userId: player.id, jobId, cells: workCells }),
        });
        setMsg((r.usedManure ? "Fumier épandu" : "Fertilisé") + wearNote(r.machine));
        if (r.usedManure) {
          const until = Date.now() + 60_000;
          setManureStain((prev) => {
            const next = { ...prev };
            for (const c of workCells) next[`${c.x},${c.y}`] = until;
            return next;
          });
          if (activeParcelId) await loadLivestock(activeParcelId);
        }
        labor = r.labor;
      } else if (tool === "HARVEST") {
        const r = await api<{
          machine?: {
            condition: number;
            type: string;
            broke?: boolean;
            breakdown?: string | null;
          };
          totalTons?: number;
          lostCells?: number;
          soldTons?: number;
          soldRevenue?: number;
          hayTons?: number;
          grassRegrew?: number;
          soldReason?: "NO_SILO" | "SILO_FULL" | null;
          labor?: { remaining: number; completed: boolean; payout?: number };
        }>(`/parcels/${activeParcelId}/harvest`, {
          method: "POST",
          body: JSON.stringify({ userId: player.id, jobId, cells: workCells, swath: keepSwath }),
        });
        const lost = r.lostCells ? ` · ${r.lostCells} perdue(s)` : "";
        setMsg(harvestGrainNote(r) + lost + wearNote(r.machine));
        markGuideFlag("harvested");
        if (r.soldTons) markGuideFlag("sold");
        labor = r.labor;
      } else if (tool === "BALE") {
        const r = await api<{
          baled: number;
          bales: number;
          machine?: { condition: number; type: string };
          labor?: { remaining: number; completed: boolean; payout?: number };
        }>(`/parcels/${activeParcelId}/bale`, {
          method: "POST",
          body: JSON.stringify({ userId: player.id, jobId, cells: workCells }),
        });
        setMsg(`Pressé ×${r.baled} · ${r.bales} botte(s)` + wearNote(r.machine));
        labor = r.labor;
      } else if (tool === "COLLECT") {
        const r = await api<{
          collected: number;
          tons: number;
          machine?: { condition: number; type: string };
          labor?: { remaining: number; completed: boolean; payout?: number };
        }>(`/parcels/${activeParcelId}/collect`, {
          method: "POST",
          body: JSON.stringify({ userId: player.id, jobId, cells: workCells }),
        });
        setMsg(`Ramassé ${r.tons.toFixed(2)} t de paille`);
        labor = r.labor;
      } else if (tool === "PLOW") {
        const r = await api<{
          plowed: number;
          cost: number;
          fertilityDelta: number;
          machine?: {
            condition: number;
            type: string;
            broke?: boolean;
            breakdown?: string | null;
          };
          labor?: { remaining: number; completed: boolean; payout?: number };
        }>(`/parcels/${activeParcelId}/plow`, {
          method: "POST",
          body: JSON.stringify({ userId: player.id, jobId, cells: workCells }),
        });
        const fert = r.fertilityDelta;
        const fertNote =
          Math.abs(fert) < 0.0005
            ? ""
            : ` · fertilité ${fert > 0 ? "+" : "−"}${Math.abs(fert * 100).toFixed(1)} pt`;
        setMsg(
          `Labouré ×${r.plowed} · −${r.cost} €${fertNote} · sol remis à zéro` + wearNote(r.machine),
        );
        labor = r.labor;
      } else if (tool === "STUBBLE") {
        const r = await api<{
          stubbled: number;
          /** Cases nues rendues à l'herbe — le même outil fait les deux. */
          regrassed: number;
          cost: number;
          nextBonus: number | null;
          machine?: {
            condition: number;
            type: string;
            broke?: boolean;
            breakdown?: string | null;
          };
          labor?: { remaining: number; completed: boolean; payout?: number };
        }>(`/parcels/${activeParcelId}/stubble`, {
          method: "POST",
          body: JSON.stringify({ userId: player.id, jobId, cells: workCells }),
        });
        /*
         * Le déchaumeur fait deux choses, et le message n'en disait qu'une.
         *
         * Sur une terre labourée puis laissée là, il n'y a pas de chaumes à
         * enfouir : le serveur remet la case en herbe et renvoie `regrassed`.
         * Le client ne lisait que `stubbled`, d'où « Sol déchaumé ×0 · −360 €
         * · +0 % sur la prochaine récolte » — le joueur payait, son champ
         * reverdissait, et le jeu lui annonçait que rien n'avait eu lieu.
         * Signalé comme une fonctionnalité disparue : « je peux plus nettoyer
         * le terrain pour qu'après labour ça redevienne vert ».
         */
        const faits = [
          r.stubbled ? `Sol déchaumé ×${r.stubbled}` : "",
          r.regrassed ? `Remis en herbe ×${r.regrassed}` : "",
        ].filter(Boolean);
        const bonus =
          r.stubbled && r.nextBonus
            ? ` · +${Math.round(r.nextBonus * 100)} % sur la prochaine récolte`
            : "";
        setMsg(`${faits.join(" · ")} · −${r.cost} €${bonus}` + wearNote(r.machine));
        labor = r.labor;
      }
      setSelectedCells([]);
      await refreshPlayer().catch(() => undefined);
      await loadParcel(activeParcelId).catch(() => undefined);
      if (labor?.completed) {
        flashToast(`Chantier terminé · +${Math.round(labor.payout ?? 0)} €`);
        jouerSon("recolte");
        setVisitOrder(null);
        const home = player.farm?.parcels[0]?.id;
        if (home) setActiveParcelId(home);
      } else if (labor) {
        setVisitOrder((prev) => (prev ? { ...prev, remaining: labor!.remaining } : prev));
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
      flashToast(e instanceof Error ? e.message : String(e), true);
      // On ne rappelle que **son** engin : les autres chantiers continuent.
      stopWork(jobId);
    } finally {
      /* Le bandeau de ce chantier ne survit jamais à la sortie : ouvrir et
         attendre étant deux gestes séparés, un échec entre les deux le
         laisserait tourner à vide. Les bandeaux des autres restent. */
      if (jobId) clore(jobId);
      rendreLeVerrou();
    }
  }

  async function runSelectionAction() {
    await runWorkOnCells(selectedCells);
  }

  async function harvestAll() {
    if (!player || !activeParcelId) return;
    setBusy(true);
    // Même règle que `runWorkOnCells` : le verrou tombe dès le chantier ouvert.
    let verrouRendu = false;
    let jobId: string | undefined;
    const rendreLeVerrou = () => {
      if (verrouRendu) return;
      verrouRendu = true;
      setBusy(false);
    };
    try {
      // Le maïs bon à ensiler compte comme prêt **si l'on a l'ensileuse** :
      // il se récolte avant maturité grain, et « Tout récolter » doit le
      // prendre au lieu de le laisser sur pied. Sans la machine, il attend sa
      // maturité comme n'importe quelle céréale.
      const readyCells = (parcelDetail?.cellSims ?? [])
        .filter((s) => {
          if (s.sim.ready) return true;
          if (!hasForageHarvester || s.sim.lost) return false;
          const cell = (parcel?.cells ?? []).find((c) => c.x === s.x && c.y === s.y);
          return cell?.crop === "MAIZE" && s.sim.progress >= SILAGE_MIN_PROGRESS;
        })
        .map((s) => ({ x: s.x, y: s.y }))
        .filter((c) =>
          visiting && visitOrder
            ? visitOrder.cellList.some((r) => r.x === c.x && r.y === c.y)
            : true,
        );
      if (!readyCells.length) {
        setMsg("Rien n'est mûr sur cette parcelle.");
        return;
      }
      /*
       * Le chantier d'abord, comme pour n'importe quel travail.
       *
       * « Tout récolter » appelait la route directement. Depuis que les travaux
       * passent par un sas, elle répondait « Il faut lancer le chantier avant
       * de le terminer » — le bouton ne pouvait plus aboutir, quel que soit
       * l'état du champ. Il faut aussi nommer les cases : le sas ne travaille
       * que celles qu'il a réservées.
       */
      const work: FarmWork = readyAreGrass ? "MOW" : "HARVEST";
      const chantier = await ouvrirChantier(work, readyCells);
      if (!chantier) return;
      jobId = chantier.id;
      rendreLeVerrou();
      const cellsDuChantier = chantier.cells;
      const arrivee = jobArrivalMs(chantier.durationMs);
      flashWork(
        chantier.id,
        readyAreGrass ? "TRACTOR" : "HARVESTER",
        cellsDuChantier,
        readyAreGrass ? "mow" : "harvest",
        { jobMs: chantier.durationMs - arrivee, delayMs: arrivee },
      );
      await attendreChantier(chantier.id, chantier.endsAt);
      const r = await api<{
        totalTons: number;
        soldTons?: number;
        soldRevenue?: number;
        hayTons?: number;
        grassRegrew?: number;
        soldReason?: "NO_SILO" | "SILO_FULL" | null;
        labor?: { remaining: number; completed: boolean; payout?: number };
      }>(`/parcels/${activeParcelId}/harvest`, {
        method: "POST",
        body: JSON.stringify({
          userId: player.id,
          jobId: chantier.id,
          cells: cellsDuChantier,
          swath: keepSwath,
        }),
      });
      setMsg(harvestGrainNote(r));
      markGuideFlag("harvested");
      if (r.soldTons) markGuideFlag("sold");
      if (r.labor?.completed) {
        flashToast(`Chantier terminé · +${Math.round(r.labor.payout ?? 0)} €`);
        jouerSon("recolte");
        setVisitOrder(null);
        const home = player.farm?.parcels[0]?.id;
        if (home) setActiveParcelId(home);
      }
      await refreshPlayer().catch(() => undefined);
      await loadParcel(activeParcelId).catch(() => undefined);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
      stopWork(jobId);
    } finally {
      if (jobId) clore(jobId);
      rendreLeVerrou();
    }
  }


  /** Rachat immédiat par le négociant : prix bas, mais toujours preneur. */
  async function sellToDealer(commodity: TradeGood, tons: number) {
    if (!player) return;
    setBusy(true);
    try {
      const r = await api<{ revenue: number; pricePerTon: number }>("/market/dealer", {
        method: "POST",
        body: JSON.stringify({ userId: player.id, commodity, tons }),
      });
      flashToast(`Négociant : ${tons.toFixed(2)} t · +${r.revenue} €`);
      jouerSon("piece");
      markGuideFlag("sold");
      await refreshPlayer().catch(() => undefined);
      await refreshMeta();
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  /** Jeter le négoce d'un lot : il ne se revend pas aux joueurs, on peut s'en défaire. */
  function discardNegoce(commodity: TradeGood) {
    if (!player) return;
    const nom = nomNegoce(commodity);
    setConfirmRequest({
      title: `Jeter ${nom.toLowerCase()} ?`,
      detail: "Il quitte le silo pour de bon, sans rien rapporter. Votre production n’est pas touchée.",
      confirmLabel: "Jeter",
      destructive: true,
      onConfirm: () => void doDiscardNegoce(commodity, nom),
    });
  }

  async function doDiscardNegoce(commodity: TradeGood, nom: string) {
    if (!player) return;
    setBusy(true);
    try {
      const r = await api<{ discarded: number }>("/inventory/discard", {
        method: "POST",
        body: JSON.stringify({ userId: player.id, commodity }),
      });
      flashToast(`${nom} jeté · ${r.discarded.toFixed(2)}`);
      await refreshPlayer().catch(() => undefined);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  async function createListing(commodity: TradeGood, tons: number, pricePerTon: number) {
    if (!player) return;
    setBusy(true);
    try {
      const r = await api<{ fee: number }>("/market/listings", {
        method: "POST",
        body: JSON.stringify({ userId: player.id, commodity, tons, pricePerTon }),
      });
      flashToast(`Lot mis en vente · frais ${r.fee} €`);
      await refreshPlayer().catch(() => undefined);
      await loadListings(player.id);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  async function cancelListing(id: string) {
    if (!player) return;
    setBusy(true);
    try {
      const r = await api<{ returned: number }>(`/market/listings/${id}/cancel`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id }),
      });
      flashToast(`${r.returned.toFixed(2)} t revenues au silo`);
      await refreshPlayer().catch(() => undefined);
      await loadListings(player.id);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  async function buyListing(id: string) {
    if (!player) return;
    setBusy(true);
    try {
      const r = await api<{ bought: number; paid: number }>(`/market/listings/${id}/buy`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id }),
      });
      flashToast("Pas encore chez vous : quelqu’un doit livrer.");
      await refreshPlayer().catch(() => undefined);
      await loadListings(player.id);
      await loadDeliveries(player.id);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  async function deliverLot(id: string) {
    if (!player) return;
    setBusy(true);
    try {
      const r = await api<{ delivered: number }>(`/deliveries/${id}/deliver`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id }),
      });
      flashToast(`Livré ${r.delivered.toFixed(2)} t`);
      await refreshPlayer().catch(() => undefined);
      await loadDeliveries(player.id);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  async function autoDeliverLot(id: string) {
    if (!player) return;
    setBusy(true);
    try {
      const r = await api<{ delivered: number; autoFee: number; commodity?: string }>(
        `/deliveries/${id}/auto`,
        {
          method: "POST",
          body: JSON.stringify({ userId: player.id }),
        },
      );
      flashToast(`Arrivé · −${r.autoFee} €`);
      haulSeenRef.current.add(id);
      flashDeliveryArrival(r.commodity);
      await refreshPlayer().catch(() => undefined);
      await loadDeliveries(player.id);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  /**
   * Quel lot attend sa ration.
   *
   * Posé quand le joueur part acheter depuis une alerte de faim, consommé dès
   * que la marchandise arrive. Sans lui, l'achat s'arrêtait au silo.
   */
  const [nourrirApres, setNourrirApres] = useState<string | null>(null);

  /** La denrée derrière chaque ration — c'est elle qui porte la valeur nutritive. */
  const RATION_GOOD: Record<"hay" | "maize" | "barley" | "wheat" | "silage", TradeGood> = {
    hay: "HAY",
    maize: "MAIZE",
    barley: "BARLEY",
    wheat: "WHEAT",
    silage: "SILAGE",
  };

  /* `RATION_DE` — la table inverse de `RATION_GOOD` — vivait ici pour
     enchaîner l'achat sur la distribution. L'enchaînement a été retiré : il
     servait un stock qui n'était pas encore rentré, et échouait à tous les
     coups. La table part avec lui plutôt que de rester à attendre un usage
     qui n'existe plus ; elle se réécrit en cinq lignes le jour où la
     distribution différée sera faite pour de bon. */

  /** Achat d'un intrant au négociant — du fourrage, pour l'instant. */
  async function buyInput(commodity: TradeGood, tons: number) {
    if (!player) return;
    setBusy(true);
    try {
      const r = await api<{
        bought: number;
        cost: number;
        /** La commande part en camion : elle n'est pas au stock. */
        delivery?: { id: string; arrivesAt: number };
      }>("/market/buy", {
        method: "POST",
        body: JSON.stringify({ userId: player.id, commodity, tons }),
      });
      const nom = GOOD_DEFS[commodity]?.name ?? commodity;
      const pourLeLot = nourrirApres;
      await refreshPlayer().catch(() => undefined);
      /*
       * Le négociant livre, il ne remplit pas le silo.
       *
       * Le message annonçait « 5 t de paille · −360 € » comme si la
       * marchandise était rentrée, et le commentaire d'ici affirmait « la
       * marchandise est au silo ». C'est faux : la route crée une commande
       * qui voyage, se pose en caisse dans la cour, et n'entre au stock qu'une
       * fois rentrée — à la main, ou d'elle-même trois minutes plus tard.
       *
       * D'où les trois symptômes d'un seul défaut, signalés en jouant : « je
       * clique mais on dirait que j'ai rien », « ça va se stocker où ? », et
       * « quand je clique sur nourrir du coup je peux pas ». Le dernier était
       * le plus sûr : l'enchaînement achat → distribution servait un stock
       * qui n'existait pas encore, et échouait.
       *
       * On dit donc ce qui se passe vraiment, et où regarder.
       */
      const secondes = r.delivery
        ? Math.max(1, Math.round((r.delivery.arrivesAt - Date.now()) / 1000))
        : 0;
      const quand = secondes ? `dans ${secondes} s` : "dans un instant";
      const livraison =
        `Le colis sera livré sur ta parcelle ${quand} — clique dessus pour l’envoyer au silo.`;
      if (pourLeLot) {
        // On ne distribue pas ce qui n'est pas encore là. On dit quoi faire.
        setNourrirApres(null);
        flashToast(
          `${r.bought} t de ${nom.toLowerCase()} · −${r.cost} €. ${livraison} Tu pourras nourrir le lot ensuite.`,
          "warn",
        );
        return;
      }
      flashToast(`${r.bought} t de ${nom.toLowerCase()} · −${r.cost} €. ${livraison}`);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  async function sell(commodity: TradeGood, tons: number) {
    if (!player) return;
    setBusy(true);
    try {
      const r = await api<{ revenue: number }>(`/market/sell`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id, commodity, tons }),
      });
      await refreshPlayer().catch(() => undefined);
      await refreshMeta();
      setMsg(`Vendu pour ${r.revenue} €`);
      jouerSon("piece");
      markGuideFlag("sold");
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function dryStock(itemId: string) {
    if (!player) return;
    setBusy(true);
    try {
      const r = await api<{ cost: number; moisture: number; reduction: number }>(`/inventory/dry`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id, itemId, passes: 1 }),
      });
      await refreshPlayer().catch(() => undefined);
      setMsg(
        `Séché (−${(r.reduction * 100).toFixed(0)} pts) · ${(r.moisture * 100).toFixed(0)} % · −${r.cost} €`,
      );
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  /**
   * Prendre un chantier du tableau, avec son matériel ou en location.
   *
   * `rented` n'est jamais deviné : sans le drapeau, un joueur sans
   * moissonneuse verrait son salaire amputé de 45 % sans avoir rien choisi.
   * C'est le second bouton du tableau qui le pose, et il annonce son chiffre.
   */
  async function acceptContract(id: string, rented = false) {
    if (!player) return;
    setBusy(true);
    try {
      const r = await api<{ contract: MissionPlayContract }>(`/contracts/${id}/accept`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id, rented }),
      });
      setActiveMission(r.contract);
      await refreshMeta();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function finishMission() {
    if (!player || !activeMission) return;
    setBusy(true);
    try {
      const r = await api<{
        reward: number;
        rented?: boolean;
        rentalFee?: number;
        machine?: { type: string; condition: number; wearApplied: number } | null;
      }>(
        `/contracts/${activeMission.id}/complete`,
        {
          method: "POST",
          body: JSON.stringify({ userId: player.id }),
        },
      );
      await refreshPlayer().catch(() => undefined);
      await refreshMeta();
      // Louer, c'est ne pas user son matériel : il n'y a donc pas d'usure à
      // annoncer, mais il y a une location — et c'est elle qui explique
      // l'écart avec le salaire affiché au tableau.
      const note = r.machine
        ? ` · ${r.machine.type} −${r.machine.wearApplied.toFixed(1)}%`
        : r.rented
          ? ` · location −${r.rentalFee ?? 0} €`
          : "";
      flashToast(`Chantier honoré · +${r.reward} €${note}`);
      jouerSon("piece");
      setActiveMission(null);
      markGuideFlag("contract");
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function abandonMission() {
    if (!player || !activeMission) return;
    setBusy(true);
    try {
      await api(`/contracts/${activeMission.id}/abandon`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id }),
      });
      setActiveMission(null);
      await refreshMeta();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  /** Remplir la cuve. Le prix suit la région, comme les cours. */
  async function loadCredit() {
    if (!player) return;
    try {
      setCredit(await api<CreditView>(`/farm/credit?userId=${player.id}`));
    } catch {
      /* la banque est un écran de plus : son absence ne bloque pas le Bureau */
    }
  }

  /** Ce que font les ateliers de transformation, et à quelle marge. */
  async function loadAteliers() {
    if (!player) return;
    try {
      const r = await api<{ ateliers: ProcessingView[] }>(
        `/farm/processing?userId=${player.id}`,
      );
      setAteliers(r.ateliers);
    } catch {
      /* une ferme sans atelier n'a rien à montrer ici */
    }
  }

  async function borrow(amount: number) {
    if (!player) return;
    setBusy(true);
    try {
      await api("/farm/loan", {
        method: "POST",
        body: JSON.stringify({ userId: player.id, amount }),
      });
      flashToast(`Emprunté ${Math.round(amount)} €`);
      await refreshPlayer().catch(() => undefined);
      await loadCredit();
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  async function repay(amount: number) {
    if (!player) return;
    setBusy(true);
    try {
      const r = await api<{ repaid: number }>("/farm/repay", {
        method: "POST",
        body: JSON.stringify({ userId: player.id, amount }),
      });
      flashToast(`Remboursé ${Math.round(r.repaid)} €`);
      await refreshPlayer().catch(() => undefined);
      await loadCredit();
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  async function buyFuel(liters: number) {
    if (!player) return;
    setBusy(true);
    setErr(null);
    try {
      const r = await api<{ fuelL: number; liters: number; cost: number }>("/farm/fuel", {
        method: "POST",
        body: JSON.stringify({ userId: player.id, liters }),
      });
      flashToast(`${Math.round(r.liters)} L de gazole · −${Math.round(r.cost)} €`);
      await refreshPlayer().catch(() => undefined);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  async function buyMachine(type: MachineType, tier: Tier = 1) {
    if (!player) return;
    setBusy(true);
    setErr(null);
    try {
      await api(`/machines/buy`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id, type, tier }),
      });
      await refreshPlayer().catch(() => undefined);
      if (activeParcelId) await loadParcel(activeParcelId).catch(() => undefined);
      setMachinePreview(null);
      setMsg(`${machineVariant(type, tier).label} acheté`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function upgradeMachine(id: string) {
    if (!player) return;
    setBusy(true);
    setErr(null);
    try {
      const r = await api<{ cost: number; tier: number; label: string }>(`/machines/${id}/upgrade`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id }),
      });
      flashToast(`${r.label} · palier ${r.tier} — ${r.cost.toLocaleString("fr-FR")} €`);
      setMachinePreview(null);
      await refreshPlayer().catch(() => undefined);
      if (activeParcelId) await loadParcel(activeParcelId).catch(() => undefined);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  async function upgradeBuilding(id: string) {
    if (!player) return;
    setBusy(true);
    setErr(null);
    try {
      const r = await api<{ cost: number; levelName: string; building: { level: number } }>(
        `/buildings/${id}/upgrade`,
        { method: "POST", body: JSON.stringify({ userId: player.id }) },
      );
      flashToast(`Niveau ${r.building.level} · ${r.levelName} — ${r.cost} €`);
      await refreshPlayer().catch(() => undefined);
      if (activeParcelId) await loadParcel(activeParcelId).catch(() => undefined);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  async function buyAnimals(buildingId: string, count: number, young = false) {
    if (!player) return;
    setBusy(true);
    try {
      const r = await api<{
        added: number;
        cost: number;
        young?: boolean;
        /** Non nul dès qu'on dépasse les places — voir `crowdingWarning`. */
        crowding?: string | null;
      }>(`/buildings/${buildingId}/animals`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id, count, young }),
      });
      flashToast(`+${r.added} ${young ? "jeune(s)" : "bête(s)"} · −${r.cost} €`);
      /*
       * Entasser est permis, pas gratuit — et ça se dit tout de suite.
       *
       * Sans cet avertissement, le joueur découvrirait la perte une heure
       * plus tard sur une courbe de production qui baisse, sans faire le lien
       * avec l'achat. On le prévient à la seconde où il dépasse.
       */
      if (r.crowding) flashToast(r.crowding, "warn");
      await refreshPlayer().catch(() => undefined);
      if (activeParcelId) await loadLivestock(activeParcelId);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  async function grazeHerd(herdId: string) {
    if (!player) return;
    setBusy(true);
    try {
      const r = await api<{ animals: number }>(`/herds/${herdId}/graze`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id }),
      });
      flashToast(`${r.animals} bête(s) sortent au pré`);
      if (activeParcelId) await loadLivestock(activeParcelId);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  const loadQuests = useCallback(async () => {
    if (!player?.id) return;
    try {
      const r = await api<{ quests: QuestView[] }>(`/quests?userId=${player.id}`);
      setQuests(r.quests);
    } catch {
      // Le carnet d'objectifs n'est pas vital : son absence ne doit pas
      // empêcher de travailler la parcelle.
    }
  }, [player?.id]);

  useEffect(() => {
    void loadQuests();
  }, [loadQuests, player?.xp]);

  /**
   * La montée de palier s'annonce.
   *
   * On la guette sur le niveau du joueur plutôt que dans la réponse de chaque
   * route : le niveau peut monter en semant, en moissonnant, en vendant, en
   * encaissant une quête — six endroits à ne pas oublier, contre une seule
   * sentinelle ici.
   */
  const lastLevel = useRef<number | null>(null);
  useEffect(() => {
    const level = player?.level;
    if (level == null) return;
    const before = lastLevel.current;
    lastLevel.current = level;
    if (before == null || level <= before) return;
    const opened = levelUnlocks().find((u) => u.level === level);
    flashToast(opened ? `Niveau ${level} — ${opened.label}` : `Niveau ${level}`);
    jouerSon("niveau");
  }, [player?.level]);

  async function claimQuest(id: string) {
    if (!player) return;
    setBusy(true);
    try {
      const r = await api<{ reward: { xp: number; crd: number } }>(`/quests/${id}/claim`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id }),
      });
      flashToast(`Objectif tenu · +${r.reward.crd} € · +${r.reward.xp} XP`);
      jouerSon("piece");
      await refreshPlayer().catch(() => undefined);
      await loadQuests();
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  /** Rentrer le troupeau avant la fin de sa sortie. */
  async function shelterHerd(herdId: string) {
    if (!player) return;
    setBusy(true);
    try {
      const r = await api<{ animals: number }>(`/herds/${herdId}/shelter`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id }),
      });
      flashToast(`${r.animals} bête(s) rentrent`);
      if (activeParcelId) await loadLivestock(activeParcelId);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  /**
   * Distribue une ration complète : le joueur choisit l'aliment, pas la dose.
   * Le maïs nourrit mieux, mais c'est du maïs qu'il ne vendra pas.
   */
  async function feedHerd(
    herdId: string,
    ration: "hay" | "maize" | "barley" | "wheat" | "silage",
    /**
     * Ce dont on dispose vraiment, quand l'appelant en sait plus que l'état.
     *
     * Après un achat, `player` n'a pas encore été rendu à nouveau : les stocks
     * fermés dans cette closure valent encore zéro, et la distribution partait
     * avec zéro tonne — refusée par le serveur. L'appelant passe donc ce qu'il
     * vient d'acheter.
     */
    stockConnu?: number,
  ) {
    if (!player) return;
    setBusy(true);
    try {
      const barn = barnsFerme.find((b) => b.herd?.id === herdId);
      const size = barn?.herd?.size ?? 1;
      /**
       * Ce qu'il manque, pas une tonne de plus.
       *
       * La quantité était `taille / 3` arrondie au supérieur : un chiffre
       * commode qui ne regardait ni la faim du lot ni la valeur nutritive de
       * la ration. Un troupeau presque rassasié recevait autant qu'un troupeau
       * à jeun, et une tonne d'ensilage — soixante pour cent plus nourrissante
       * que le foin — comptait comme une tonne de foin.
       *
       * On distribue donc le **manque** : de quoi remplir la mangeoire, moins
       * ce qui y reste, converti en tonnes par la valeur de la ration
       * choisie.
       */
      /**
       * Un clic remplit la mangeoire. Un seul.
       *
       * Il servait de quoi tenir un jour réel quand l'auge en tient deux — et
       * la jauge de l'écran, elle, se mesure sur la capacité. Passé un jour,
       * le manque tombait à zéro et le plancher de cent kilos prenait le
       * relais : le joueur cliquait, la jauge ne bougeait presque pas, il
       * recliquait. « Faut cliquer 300 000 fois », et ce n'était pas une
       * grande exagération — remplir la seconde moitié demandait des dizaines
       * d'allers-retours au serveur.
       *
       * Le plancher part avec le défaut : une mangeoire pleine se dit, elle ne
       * se sert pas. Prendre cent kilos de grain pour ne rien changer à l'état
       * du lot est un vol silencieux, et c'était le seul effet du plancher une
       * fois la cible corrigée.
       */
      const besoinKg = rationToServe({
        besoinParCycle: barn?.herd?.feedNeed ?? size * 14,
        feedStock: barn?.herd?.feedStock ?? 0,
      });
      const valeur = FEED_VALUE[RATION_GOOD[ration]] ?? 1;
      const wanted = Math.round((besoinKg / 1000 / valeur) * 100) / 100;
      if (wanted <= 0) {
        flashToast("La mangeoire est pleine — reviens quand les bêtes auront mangé.", "warn");
        return;
      }
      const stock = stockConnu ?? (
        ration === "maize"
          ? maizeInStock
          : ration === "barley"
            ? barleyInStock
            : ration === "wheat"
              ? wheatInStock
              : ration === "silage"
                ? silageInStock
                : hayInStock);
      const tons = Math.min(stock, wanted);
      // Réserve vide : la route refuserait avec « Indiquez une quantité »,
      // un message qui parle de l'appel et non de la ferme. On dit ce qui
      // manque, et où en trouver.
      if (tons <= 0) {
        flashToast(
          "Plus rien de cette ration en réserve — achètes-en au négociant.",
          "warn",
        );
        return;
      }
      const r = await api<{ units: number; quality: number }>(`/herds/${herdId}/feed`, {
        method: "POST",
        body: JSON.stringify({
          userId: player.id,
          hayTons: ration === "hay" ? tons : 0,
          maizeTons: ration === "maize" ? tons : 0,
          barleyTons: ration === "barley" ? tons : 0,
          wheatTons: ration === "wheat" ? tons : 0,
          silageTons: ration === "silage" ? tons : 0,
        }),
      });
      lancerTransport(barn?.buildingId ?? "", RATION_GOOD[ration]);
      const label =
        ration === "maize"
          ? "Maïs"
          : ration === "barley"
            ? "Orge"
            : ration === "wheat"
              ? "Blé"
              : ration === "silage"
                ? "Ensilage"
                : "Foin";
      flashToast(`${label} distribué · ${tons.toFixed(1)} t · ${r.units} kg`);
      await refreshPlayer().catch(() => undefined);
      if (activeParcelId) await loadLivestock(activeParcelId);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  async function milkHerd(herdId: string) {
    if (!player) return;
    setBusy(true);
    try {
      const r = await api<{ hectolitres: number; litres: number }>(`/herds/${herdId}/milk`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id }),
      });
      flashToast(`Traite : ${r.litres} L au silo`);
      await refreshPlayer().catch(() => undefined);
      if (activeParcelId) await loadLivestock(activeParcelId);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  /**
   * Rentre ou sort le troupeau, durablement.
   *
   * Le seul geste que le joueur n'avait pas : « Sortir les bêtes » ouvrait
   * une séance de trois heures, puis tout rentrait tout seul. C'est ici que
   * se prend la décision « est-ce que je les laisse dehors ? », et le serveur
   * répond avec la température, pour qu'elle ne soit pas prise à l'aveugle.
   */
  async function setHerdHousing(herdId: string, housing: "INSIDE" | "OUTSIDE") {
    if (!player) return;
    setBusy(true);
    try {
      const r = await api<{ housing: string; tempC: number | null; warning: string | null }>(
        `/herds/${herdId}/housing`,
        { method: "POST", body: JSON.stringify({ userId: player.id, housing }) },
      );
      const ou = r.housing === "OUTSIDE" ? "Bêtes sorties" : "Bêtes rentrées";
      const temp = r.tempC !== null ? ` · ${r.tempC} °C` : "";
      flashToast(r.warning ? `${ou}${temp} — ${r.warning}` : `${ou}${temp}`, r.warning ? "warn" : false);
      await refreshPlayer().catch(() => undefined);
      if (activeParcelId) loadLivestock(activeParcelId);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  function spreadManure(_buildingId: string) {
    setTool("FERTILIZE");
    setSelectedCells([]);
    flashToast("Sélectionnez les cultures, puis Faire — le fumier part de la fosse");
  }

  async function sellManure(buildingId: string) {
    if (!player) return;
    setBusy(true);
    try {
      const r = await api<{ tons: number; proceeds: number }>(
        `/buildings/${buildingId}/manure/sell`,
        { method: "POST", body: JSON.stringify({ userId: player.id }) },
      );
      flashToast(`Fumier vendu au voisin · ${r.tons.toFixed(2)} t · +${r.proceeds} €`);
      await refreshPlayer().catch(() => undefined);
      if (activeParcelId) await loadLivestock(activeParcelId);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  async function collectEggs(herdId: string) {
    if (!player) return;
    setBusy(true);
    try {
      const r = await api<{ crates: number }>(`/herds/${herdId}/collect-eggs`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id }),
      });
      flashToast(`Œufs : ${r.crates} caisse(s) au stock`);
      await refreshPlayer().catch(() => undefined);
      if (activeParcelId) await loadLivestock(activeParcelId);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  async function shearHerd(herdId: string) {
    if (!player) return;
    setBusy(true);
    try {
      const r = await api<{ tons: number }>(`/herds/${herdId}/shear`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id }),
      });
      flashToast(`Tonte : ${r.tons.toFixed(3)} t de laine`);
      await refreshPlayer().catch(() => undefined);
      if (activeParcelId) await loadLivestock(activeParcelId);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  /* ---------------------------------------------------------------- */
  /* Le personnel                                                       */
  /* ---------------------------------------------------------------- */

  async function hireEmployee(candidateId: string) {
    setBusy(true);
    try {
      const r = await api<{ employee: { name: string; salaire: number } }>("/employees/hire", {
        method: "POST",
        body: JSON.stringify({ candidateId }),
      });
      flashToast(`${r.employee.name} embauché(e) · ${r.employee.salaire} € par jour de jeu`);
      await loadStaff();
      await refreshPlayer().catch(() => undefined);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  async function setEmployeePost(id: string, poste: "CHAMP" | "ELEVAGE") {
    setBusy(true);
    try {
      await api(`/employees/${id}/post`, { method: "POST", body: JSON.stringify({ poste }) });
      await loadStaff();
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  function fireEmployee(id: string, nom: string) {
    /* Se séparer de quelqu'un se confirme : le geste est irréversible, et le
       vivier du jour aura peut-être déjà tourné quand on le regrettera. */
    setConfirmRequest({
      title: `Se séparer de ${nom} ?`,
      detail: "Le poste se libère tout de suite. Il faudra réembaucher dans le vivier du jour.",
      confirmLabel: "Se séparer",
      destructive: true,
      onConfirm: () => void doFireEmployee(id, nom),
    });
  }

  async function doFireEmployee(id: string, nom: string) {
    setBusy(true);
    try {
      await api(`/employees/${id}/fire`, { method: "POST" });
      flashToast(`${nom} quitte la ferme`);
      await loadStaff();
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  function slaughterHerd(herdId: string, count: number) {
    if (!player) return;
    setConfirmRequest({
      title: `Abattre ${count} bête(s) ?`,
      detail: "La viande part au silo, les bêtes ne reviennent pas.",
      confirmLabel: "Abattre",
      destructive: true,
      onConfirm: () => void doSlaughter(herdId, count),
    });
  }

  async function doSlaughter(herdId: string, count: number) {
    if (!player) return;
    setBusy(true);
    try {
      const r = await api<{ kg: number; maturity: number; remaining: number }>(
        `/herds/${herdId}/slaughter`,
        { method: "POST", body: JSON.stringify({ userId: player.id, count }) },
      );
      flashToast(`Abattu · ${r.kg} kg de viande · maturité ${r.maturity} %`);
      await refreshPlayer().catch(() => undefined);
      if (activeParcelId) await loadLivestock(activeParcelId);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  function sellMachine(id: string, label: string, reprise: number) {
    if (!player) return;
    setConfirmRequest({
      title: `Reprise de ${label} ?`,
      detail: `Le concessionnaire en donne ${reprise} €, tout de suite. C’est moins que la cote entre joueurs : c’est le prix de ne pas attendre. L’engin quitte le garage définitivement.`,
      confirmLabel: "Reprendre",
      destructive: true,
      onConfirm: () => void doSellMachine(id, label),
    });
  }

  /**
   * Mise en vente d'occasion.
   *
   * L'engin quitte la ferme dès l'annonce publiée — c'est ce qui empêche de
   * continuer à labourer avec un tracteur qu'on est en train de vendre, et ce
   * qui garantit qu'un seul exemplaire existe à tout instant.
   */
  function listMachine(id: string, label: string, cote: number) {
    if (!player) return;
    const min = Math.round(cote * MACHINE_LISTING_MIN_RATE);
    const max = Math.round(cote * MACHINE_LISTING_MAX_RATE);
    setConfirmRequest({
      title: `Mettre ${label} en vente ?`,
      detail: `Cote ${cote} €. Vous fixerez un prix entre ${min} et ${max} €. L’engin quitte la ferme le temps de l’annonce et revient si personne ne l’achète.`,
      confirmLabel: `Publier à ${cote} €`,
      onConfirm: () => void doListMachine(id, label, cote),
    });
  }

  async function doListMachine(id: string, label: string, priceCrd: number) {
    if (!player) return;
    setBusy(true);
    setErr(null);
    try {
      await api(`/machines/${id}/list`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id, priceCrd }),
      });
      flashToast(`${label} en vente · ${priceCrd} €`);
      await refreshPlayer().catch(() => undefined);
      await loadMachineListings();
      if (activeParcelId) await loadParcel(activeParcelId).catch(() => undefined);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  /* Le marché d'occasion se recharge à l'ouverture du garage : une annonce
     vendue entre-temps ne doit pas rester affichée comme disponible. */
  /* La ligne de crédit se recharge à l'ouverture du Bureau : une dette qui a
     couru pendant qu'on jouait doit se voir en arrivant. */
  useEffect(() => {
    if (showEta) {
      void loadCredit();
      void loadAteliers();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showEta, player?.id]);

  useEffect(() => {
    const ouvert = isMobile ? sheet === "GARAGE" : showGarage;
    if (ouvert) void loadMachineListings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showGarage, sheet, isMobile]);

  async function loadMachineListings() {
    try {
      const r = await api<{ listings: MachineListing[] }>("/machines/listings");
      setMachineListings(r.listings ?? []);
    } catch {
      /* le marché d'occasion est un bonus : son absence ne bloque pas le garage */
    }
  }

  async function buyUsedMachine(listingId: string, label: string) {
    if (!player) return;
    setBusy(true);
    setErr(null);
    try {
      await api(`/machines/listings/${listingId}/buy`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id }),
      });
      flashToast(`${label} acheté d’occasion`);
      await refreshPlayer().catch(() => undefined);
      await loadMachineListings();
      if (activeParcelId) await loadParcel(activeParcelId).catch(() => undefined);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  async function cancelMachineListing(listingId: string) {
    if (!player) return;
    setBusy(true);
    try {
      await api(`/machines/listings/${listingId}/cancel`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id }),
      });
      flashToast("Annonce retirée");
      await refreshPlayer().catch(() => undefined);
      await loadMachineListings();
      if (activeParcelId) await loadParcel(activeParcelId).catch(() => undefined);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  async function doSellMachine(id: string, label: string) {
    if (!player) return;
    setBusy(true);
    setErr(null);
    try {
      const r = await api<{ value: number }>(`/machines/${id}/sell`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id }),
      });
      flashToast(`${label} vendu · +${r.value} €`);
      await refreshPlayer().catch(() => undefined);
      if (activeParcelId) await loadParcel(activeParcelId).catch(() => undefined);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  function sellBuilding(id: string, label: string) {
    if (!player) return;
    const b = (parcel?.buildings ?? []).find((x) => x.id === id);
    const fresh = withinRegret(b?.createdAt ? Date.now() - Date.parse(b.createdAt) : undefined);
    setConfirmRequest({
      title: `Démolir ${label} ?`,
      // Une erreur de clic ne se paie pas : tant que la construction est
      // fraîche, la démolition rend tout. Le dire ici évite l'hésitation.
      detail: fresh
        ? "Posé à l'instant : vous récupérez la totalité de la dépense."
        : "Vous récupérez une partie des matériaux. Les niveaux payés sont perdus.",
      confirmLabel: "Démolir",
      destructive: !fresh,
      onConfirm: () => void doSellBuilding(id, label),
    });
  }

  /** Quart de tour d'un bâtiment déjà posé. */
  async function rotateBuilding(id: string, label: string) {
    if (!player) return;
    setBusy(true);
    setErr(null);
    try {
      await api(`/buildings/${id}/rotate`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id }),
      });
      flashToast(`${label} tourné d'un quart`);
      jouerSon("porte");
      if (activeParcelId) await loadParcel(activeParcelId).catch(() => undefined);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  /**
   * Commencer un déménagement.
   *
   * On arme le mode « bâtir » avec le bâtiment existant : à partir de là, tout
   * le geste de pose s'applique — le fantôme, le quart de tour, la barre de
   * confirmation. La place de départ est retenue d'emblée, pour que la barre
   * s'affiche tout de suite avec son prix plutôt qu'après un premier clic.
   */
  function startMoveBuilding(id: string) {
    const b = (parcel?.buildings ?? []).find((x) => x.id === id);
    if (!b) return;
    setOpenBuildingId(null);
    setCellMenu(null);
    setMovingBuildingId(id);
    setBuildRotation(b.rotation ?? 0);
    setPendingBuild({ x: b.originX, y: b.originY });
    setTool("BUILD");
    flashToast(`Choisissez la nouvelle place de ${BUILDING_DEFS[b.type].name}.`);
  }

  /** Sortir du déménagement sans rien changer ni rien débiter. */
  function cancelMoveBuilding() {
    setMovingBuildingId(null);
    setPendingBuild(null);
  }

  /** Déménagement confirmé. Le bâtiment garde son niveau et son contenu. */
  async function confirmMoveBuilding() {
    if (!player || !pendingBuild || !movingBuilding || !activeParcelId) return;
    const nom = BUILDING_DEFS[movingBuilding.type].name;
    setBusy(true);
    setErr(null);
    try {
      const r = await api<{ cost: number }>(`/buildings/${movingBuilding.id}/move`, {
        method: "POST",
        body: JSON.stringify({
          userId: player.id,
          x: pendingBuild.x,
          y: pendingBuild.y,
          rotation: buildRotation,
        }),
      });
      flashToast(r.cost > 0 ? `${nom} déplacé · −${r.cost} €` : `${nom} déplacé`);
      playUiSound("place");
      cancelMoveBuilding();
      await refreshPlayer().catch(() => undefined);
      await loadParcel(activeParcelId).catch(() => undefined);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  /** Pose confirmée : c'est le seul endroit d'où part la dépense. */
  async function confirmBuild() {
    if (!player || !pendingBuild || !activeParcelId) return;
    const def = BUILDING_DEFS[buildType];
    setBusy(true);
    setErr(null);
    try {
      await api(`/parcels/${activeParcelId}/build`, {
        method: "POST",
        body: JSON.stringify({
          userId: player.id,
          type: buildType,
          x: pendingBuild.x,
          y: pendingBuild.y,
          rotation: buildRotation,
        }),
      });
      flashToast(`${def.name} bâti · −${def.cost} €`);
      jouerSon("construction");
      setPendingBuild(null);
      await refreshPlayer().catch(() => undefined);
      await loadParcel(activeParcelId).catch(() => undefined);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  async function doSellBuilding(id: string, label: string) {
    if (!player) return;
    setBusy(true);
    setErr(null);
    try {
      const r = await api<{ value: number }>(`/buildings/${id}/sell`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id }),
      });
      flashToast(`${label} démoli · +${r.value} €`);
      await refreshPlayer().catch(() => undefined);
      if (activeParcelId) await loadParcel(activeParcelId).catch(() => undefined);
    } catch (e) {
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  async function repairMachine(id: string, extent: "half" | "full") {
    if (!player) return;
    setBusy(true);
    setErr(null);
    try {
      const r = await api<{ condition: number; cost: number }>(`/machines/${id}/repair`, {
        method: "POST",
        body: JSON.stringify({ userId: player.id, extent }),
      });
      await refreshPlayer().catch(() => undefined);
      setMsg(
        extent === "half"
          ? `Rafistolé → ${r.condition.toFixed(0)}% (−${r.cost} €)`
          : `Révisé → ${r.condition.toFixed(0)}% (−${r.cost} €)`,
      );
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function finishCare() {
    if (!player || !care) return;
    setBusy(true);
    setErr(null);
    try {
      if (care.mode === "grease") {
        const r = await api<{ cost: number }>(`/machines/${care.machineId}/grease`, {
          method: "POST",
          body: JSON.stringify({ userId: player.id }),
        });
        setMsg(`Graissé · −${r.cost} €`);
      } else if (care.mode === "clean") {
        const r = await api<{ cost: number }>(`/machines/${care.machineId}/clean`, {
          method: "POST",
          body: JSON.stringify({ userId: player.id }),
        });
        setMsg(`Nettoyé · −${r.cost} €`);
      } else {
        const kind = care.kind ?? "BELT";
        const r = await api<{ condition: number; cost: number }>(`/machines/${care.machineId}/service`, {
          method: "POST",
          body: JSON.stringify({ userId: player.id, kind }),
        });
        setMsg(`Réparé → ${r.condition.toFixed(0)}% (−${r.cost} €)`);
      }
      setCare(null);
      await refreshPlayer().catch(() => undefined);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
      flashToast(e instanceof Error ? e.message : String(e), true);
    } finally {
      setBusy(false);
    }
  }

  if (showSplash) {
    return <SplashScreen onComplete={() => setShowSplash(false)} />;
  }

  if (booting) {
    return (
      <div className="auth-loading">
        <p className="muted">Chargement de la session…</p>
      </div>
    );
  }

  if (!player) {
    return (
      <>
        <AuthScreen
          authMode={authMode}
          onAuthModeChange={(m) => {
            setAuthMode(m);
            setErr(null);
            setMsg(null);
          }}
          name={name}
          onNameChange={setName}
          email={email}
          onEmailChange={setEmail}
          accessCode={accessCode}
          onAccessCodeChange={setAccessCode}
          busy={busy}
          msg={msg}
          err={err}
          onRegister={register}
          onLogin={login}
          courrielDisponible={courrielDisponible}
          onForgot={demanderLienMdp}
          onReset={poserNouveauMdp}
        />
      </>
    );
  }

  /**
   * « Améliorer » : la même description pour ses deux hôtes.
   *
   * Elle a quitté le rail pour la fenêtre — trois bâtiments y faisaient déjà
   * 519 px et la liste grandit avec la ferme. Mais la fenêtre n'existe pas au
   * doigt : sans cette variable partagée, le téléphone perdait purement et
   * simplement l'amélioration, la rotation et la revente des bâtiments.
   */
  const blocAmeliorer = (parcel?.buildings?.length ?? 0) > 0 && (
            <>
              <h3 className="spaced">Améliorer</h3>
              <div className="build-list">
                {(parcel?.buildings ?? []).map((b) => {
                  const d = BUILDING_DEFS[b.type];
                  const lvl = b.level ?? 1;
                  const cost = buildingUpgradeCost(b.type, lvl);
                  const next = lvl < MAX_BUILDING_LEVEL ? buildingLevelDef(lvl + 1) : null;
                  const blocked = next ? player.level < next.requiredLevel : false;
                  // Le montant affiché est celui qu'on touchera vraiment : dans
                  // la fenêtre de regret, la démolition rend l'intégralité.
                  const age = b.createdAt ? Date.now() - Date.parse(b.createdAt) : undefined;
                  const refund = buildingResaleValue(b.type, lvl, age);
                  return (
                    <div key={b.id} className="upgrade-item">
                      <img className="build-art small" src={BUILDING_ART[b.type]} alt="" />
                      <span className="build-text">
                        <strong>{d.name}</strong>
                        <span className="level-row">
                          {Array.from({ length: MAX_BUILDING_LEVEL }, (_, i) => (
                            <i key={i} className={`pip ${i < lvl ? "on" : ""}`} />
                          ))}
                          <em>
                            Nv.{lvl} · {buildingLevelDef(lvl).name}
                          </em>
                        </span>
                      </span>
                      <span className="upgrade-actions">
                        {cost === null ? (
                          <span className="upgrade-max">Niveau max</span>
                        ) : blocked ? (
                          <span className="upgrade-locked">Nv. joueur {next?.requiredLevel}</span>
                        ) : !canPay(player, cost) ? (
                          <span className="upgrade-locked poor">{cost} €</span>
                        ) : (
                          <button
                            type="button"
                            className="upgrade-btn"
                            disabled={busy}
                            title={`Passer au niveau ${lvl + 1} — ${buildingLevelDef(lvl + 1).name}`}
                            onClick={() => upgradeBuilding(b.id)}
                          >
                            ↑ {cost} €
                          </button>
                        )}
                        <button
                          type="button"
                          className="upgrade-btn"
                          disabled={busy}
                          title="Tourner d'un quart de tour"
                          onClick={() => void rotateBuilding(b.id, d.name)}
                        >
                          ⟳
                        </button>
                        <button
                          type="button"
                          className={`sell-btn${age != null && withinRegret(age) ? " regret" : ""}`}
                          disabled={busy}
                          title={
                            age != null && withinRegret(age)
                              ? `Posé à l'instant — démolition intégralement remboursée (${refund} €)`
                              : `Démolir et récupérer ${refund} €`
                          }
                          onClick={() => sellBuilding(b.id, d.name)}
                        >
                          Démolir {refund}
                        </button>
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          );

  /** Le catalogue de construction, décrit une fois pour ses deux hôtes. */
  const catalogueBatiments = (Object.keys(BUILDING_DEFS) as BuildingType[]).map((t) => {
    const d = BUILDING_DEFS[t];
    return (
      <button
        key={t}
        type="button"
        className={`build-item art ${tool === "BUILD" && buildType === t ? "on" : ""}`}
        onClick={() => {
          // Choisir un bâtiment neuf abandonne le déménagement en cours : on
          // ne peut pas promener deux fantômes à la fois.
          if (movingBuildingId) cancelMoveBuilding();
          setTool("BUILD");
          setBuildType(t);
          setSelectedCells([]);
          // Le fantôme se pose tout seul (voir l'effet plus haut) ; ici on
          // s'efface, car le menu couvrait précisément la ferme qu'il fallait
          // regarder. Même raison sur bureau : le choix fait, la fenêtre part.
          if (isMobile) setSheet(null);
          setShowBuildPicker(false);
        }}
      >
        <img className="build-art" src={BUILDING_ART[t]} alt="" loading="lazy" />
        <span className="build-text">
          <strong>{d.name}</strong>
          <span>
            {d.w}×{d.h} · {d.cost} €
          </span>
          <span className="muted tiny">{d.description}</span>
        </span>
      </button>
    );
  });

  // Pas encore de terre : on déroule l'installation guidée avant le jeu.
  if (!ownedParcels.length) {
    return (
      <Suspense fallback={<SceneLoading label="Préparation du globe…" />}>
        <Onboarding
          playerName={player.displayName}
          continents={worldContinents}
          detail={continentDetail}
          detailLoading={detailLoading}
          onLoadContinent={loadContinent}
          onConfirm={claimStarterParcel}
          busy={busy}
          err={err}
        />
      </Suspense>
    );
  }

  if (showArrival) {
    return (
      <Suspense fallback={<SceneLoading label="Approche…" />}>
        <ArrivalTransition
          continents={worldContinents}
          continentCode={homeContinentCode}
          regionName={zoneName}
          cityName={homeCity}
          onDone={() => setShowArrival(false)}
        />
      </Suspense>
    );
  }

  /**
   * Bandeau du chantier en cours — écrit une fois, accroché à deux endroits.
   *
   * Les deux coques ne le posent pas au même endroit : le bureau le laisse
   * flotter au-dessus de sa barre de sélection, où rien ne le recouvre ; le
   * téléphone l'empile dans son dock, parce que ce dock fait treize rem de
   * haut et passait par-dessus. Le contenu, lui, est le même — d'où une seule
   * écriture.
   */
  const chantierBar = chantiers.length ? (
    <div className="chantier-pile">
      {chantiers.map((chantier) => (
    <div key={chantier.id} className="chantier-bar" role="status" aria-live="polite">
      <span className="chantier-nom">
        {horloge - (chantier.endsAt - chantier.durationMs) < jobArrivalMs(chantier.durationMs)
          ? /*
             * « Le matériel arrive au champ » se lisait comme une livraison :
             * « pourquoi pour labourer j'ai besoin de recevoir du matériel ? »
             * Rien n'arrive de l'extérieur — c'est la charrue du joueur qui
             * sort de sa cour. On la nomme, et le trajet devient le sien.
             */
            `${MACHINE_DEFS[chantier.machine ?? "TRACTOR"]?.name ?? "L’attelage"} en route vers le champ…`
          : `${WORK_LABELS[chantier.work] ?? chantier.work} · ${chantier.cells.length} cases`}
        {chantier.parcelId !== activeParcelId && (
          /* Le chantier tourne ailleurs : sans ce rappel, la barre se lisait
             comme si elle décrivait le champ qu'on a sous les yeux. */
          <em className="chantier-ailleurs">
            {" "}
            sur{" "}
            {ownedParcels.find((p) => p.id === chantier.parcelId)?.label ?? "une autre parcelle"}
          </em>
        )}
      </span>
      <span className="chantier-piste">
        <span
          className="chantier-avance"
          style={{ animationDuration: `${Math.max(1, chantier.durationMs)}ms` }}
        />
      </span>
      <span className="chantier-reste">{formatChantierReste(chantier.endsAt, horloge)}</span>
    </div>
      ))}
    </div>
  ) : null;

  return (
    <div className={`game-stage${isMobile ? " mobile" : ""}${construction ? " en-construction" : ""}`}>
      {/* Le ciel, derrière la scène 3D. Le fond était un dégradé fixe : la
          saison était calculée et écrite dans le rail, mais jamais donnée à
          voir. */}
      <SeasonSky season={season} weather={localWeather} />
      {decoOuvert && !visiting && (
        <DecoPanel
          niveau={player.level}
          argent={player.crd}
          illimite={hasUnlimitedFunds(player)}
          decorations={decorations}
          main={decoMain}
          selection={decoSel}
          raison={decoRaison}
          busy={decoBusy}
          onPrendre={(m) => {
            setDecoMain(m);
            setDecoSel(null);
          }}
          onTourner={(d) => decoMain && setDecoMain({ ...decoMain, rot: normaliserCap(decoMain.rot + d) })}
          onTeinte={(t) => decoMain && setDecoMain({ ...decoMain, teinte: t })}
          onDeplacer={(id) => {
            const d = decorations.find((x) => x.id === id);
            const article = d ? articleDeco(d.code) : undefined;
            if (!d || !article) return;
            setDecoMain({ article, rot: d.rot, teinte: d.teinte, deplace: id });
          }}
          onTournerPosee={(id, delta) => {
            const d = decorations.find((x) => x.id === id);
            if (d) void gesteDeco(`/decorations/${id}`, { method: "PATCH", body: JSON.stringify({ rot: d.rot + delta }) });
          }}
          onTeintePosee={(id, t) =>
            void gesteDeco(`/decorations/${id}`, { method: "PATCH", body: JSON.stringify({ teinte: t ?? null }) })
          }
          onVendre={(id) =>
            void gesteDeco(`/decorations/${id}`, { method: "DELETE" }, (r) => {
              setDecoSel(null);
              if (r.rendu) flashToast(`Revendu · +${r.rendu} €`);
            })
          }
          onDeselectionner={() => setDecoSel(null)}
          onFermer={fermerDeco}
        />
      )}
      <div className="iso-layer">
        {parcel ? (
          <Suspense fallback={<SceneLoading label="Chargement de la ferme…" />}>
            <IsoFarmView
              key={`qualite-${qualiteVue}`}
              parcelId={parcelleDeVue ?? ""}
              controle={vueControle}
              onEgare={setVueEgaree}
              voisinage={voisinageVue}
              quartTrame={quartTrame}
              /*
               * Cliquer sur sa propre parcelle y emmène — le bouton devient
               * facultatif.
               *
               * « On est obligé de cliquer sur un bouton pour changer de
               * parcelle », puis « aller sur sa parcelle en cliquant
               * dessus ». Le paysage montrait bien les siennes, mais le seul
               * geste qu'il offrait dessus ouvrait une fiche dont le texte
               * était « Cette parcelle est déjà la vôtre » : une impasse, au
               * bout du geste le plus naturel de l'écran.
               *
               * Les pastilles « Mes parcelles » restent : ce sont elles qu'on
               * emploie pour rejoindre une parcelle d'une autre région, que le
               * paysage ne montre pas.
               */
              onVoisinClick={(v) => {
                /* Une des siennes qu'on peut réunir à celle-ci : la fiche
                   propose d'y aller ou de les réunir. Réunie à une autre : on
                   va sur l'île qui l'a reçue. */
                if (v.statut === "MOI" && v.reunion?.prix != null) setVoisinOuvert(v);
                else if (v.statut === "MOI") setActiveParcelId(v.fusionneeDans ?? v.id);
                else setVoisinOuvert(v);
              }}
              /* Le village sert : la coopérative mène au marché, la
                 concession au garage, la mairie au Bureau et ses terres. */
              onLieuClick={(genre) => {
                if (genre === "COOPERATIVE") setShowMarket(true);
                else if (genre === "CONCESSION") {
                  if (isMobile) setSheet("GARAGE");
                  else setShowGarage(true);
                } else if (genre === "MAIRIE") {
                  // Le Bureau est une fenêtre sur les deux coques : un tiroir
                  // « OFFICE » n'affiche plus rien au téléphone depuis que la
                  // bourse des chantiers l'a absorbé.
                  setSheet(null);
                  setShowEta(true);
                } else {
                  // Le décor répond : un mot, un son, des oiseaux qui s'envolent.
                  const mots = CURIOSITES[genre];
                  if (mots) {
                    jouerSon(genre === "ETANG" ? "eau" : genre === "RUCHER" ? "decouverte" : "plante");
                    flashToast(mots[Math.floor(Math.random() * mots.length)]!);
                  }
                }
              }}
              onOwnedCellClick={(parcelId, x, y, mods) => {
                gesteApresBascule.current = { parcelId, x, y, mods };
                setActiveParcelId(parcelId);
              }}
              /* Le siège : la première parcelle acquise. L'ordre d'acquisition
                 est stable côté serveur, ce siège ne change donc pas d'une
                 session à l'autre. */
              homeParcelId={player?.farm?.parcels[0]?.id}
              decorations={visiting ? undefined : decorations}
              deco={
                decoOuvert && !visiting
                  ? {
                      article: decoMain?.article ?? null,
                      rot: decoMain?.rot ?? 0,
                      teinte: decoMain?.teinte,
                      deplace: decoMain?.deplace ?? null,
                      selection: decoSel,
                    }
                  : null
              }
              onDecoPoser={poserDeco}
              onDecoToucher={(id) => setDecoSel(id)}
              onDecoRaison={setDecoRaison}
              gridW={vueComposee?.gridW ?? gw}
              gridH={vueComposee?.gridH ?? gh}
              cells={vueComposee?.cells ?? grid}
              buildings={vueComposee?.buildings ?? parcel.buildings ?? []}
              cellSims={vueComposee?.sims ?? parcelDetail?.cellSims ?? []}
              selected={selectionVue}
              hoverCell={survolVue ?? (hoverCell ? enVue([hoverCell])[0] : hoverCell)}
              previewBuilding={
                previewBuilding
                  ? { ...previewBuilding, originX: previewBuilding.originX + decalActif.dx, originY: previewBuilding.originY + decalActif.dy }
                  : previewBuilding
              }
              pulseCells={enVue(pulseCells)}
              /* La vue ne montre qu'un champ : elle ne reçoit donc que
                 l'engin qui y travaille. Les autres roulent sans être
                 dessinés, et réapparaissent quand on revient sur leur
                 parcelle. */
              activeWork={(() => {
                const w = activeWorks.find((x) => x.parcelId === activeParcelId);
                return w ? { ...w, cells: enVue(w.cells) } : null;
              })()}
              grazing={troupeauxVue}
              manurePiles={barns.flatMap((barn) => {
                const b = (parcel?.buildings ?? []).find((x) => x.id === barn.buildingId);
                const fill = barn.herd?.manureFill ?? 0;
                if (!b || fill <= 0.02) return [];
                const def = BUILDING_DEFS[b.type];
                return [
                  {
                    buildingId: b.id,
                    originX: b.originX + decalActif.dx,
                    originY: b.originY + decalActif.dy,
                    w: def.w,
                    h: def.h,
                    fill,
                  },
                ];
              })}
              yardSignals={barns.flatMap((barn) => {
                const b = (parcel?.buildings ?? []).find((x) => x.id === barn.buildingId);
                if (!b || !barn.herd) return [];
                const def = BUILDING_DEFS[b.type];
                const out: { kind: "eggs" | "wool"; originX: number; originY: number; w: number; h: number }[] =
                  [];
                if (barn.herd.canCollectEggs) {
                  out.push({
                    kind: "eggs",
                    originX: b.originX + decalActif.dx,
                    originY: b.originY + decalActif.dy,
                    w: def.w,
                    h: def.h,
                  });
                }
                if (barn.herd.canShear) {
                  out.push({
                    kind: "wool",
                    originX: b.originX + decalActif.dx,
                    originY: b.originY + decalActif.dy,
                    w: def.w,
                    h: def.h,
                  });
                }
                return out;
              })}
              workers={[]}
              parked={parkedMachines}
              onParkedClick={(id) => {
                if (visiting) return;
                const m = player?.farm?.machines.find((x) => x.id === id);
                if (!m) return;
                setMachinePreview({
                  mode: "inspect",
                  machineId: m.id,
                  type: m.type as MachineType,
                  currentTier: asTier(m.tier),
                });
              }}
              machineSlots={slotsMachines}
              weather={localWeather}
              /* La saison ne réglait que le ciel CSS ; la ferme, elle, était
                 éclairée pareil toute l'année. C'est la lumière qui fait la
                 différence entre un hiver et un été. */
              season={season}
              strokeWork={visiting}
              // Chez soi, tout outil qui travaille des cases se trace au doigt.
              // « Il faudrait pouvoir le glisser au lieu de devoir cliquer » :
              // vingt-quatre touchers pour une bande de blé, c'était le geste
              // le plus répété du jeu.
              strokeSelect={
                construction
                  ? (defArme?.pose === "TERRAIN" || armeTracable) && !deplaceObjet
                  : !visiting && isFieldWorkTool(tool)
              }
              // Un chemin, une clôture, une haie se tracent au doigt ; un
              // champ, un pré, un étang se tirent en rectangle — c'est la
              // forme qu'on leur veut.
              // L'eau aussi se trace à main levée : une rivière, une mare qui serpente.
              strokeRect={
                construction
                  ? defArme?.pose === "TERRAIN" && defArme.regle !== "CHEMIN" && defArme.regle !== "EAU" && defArme.regle !== "BOIS"
                  : dragRect
              }
              onStrokeStart={() => {
                strokeBase.current = selectedCells;
                if (construction) setApercuTerrain([]);
              }}
              // L'aperçu part toujours de la sélection **d'avant le geste** :
              // sinon un tracé en mode « retirer » mangerait sa propre trace au
              // fur et à mesure, et un tracé additif se dédoublerait.
              onStrokePreview={(vues, mods) => {
                if (construction) {
                  setApercuTerrain(decaler(vues, -decalActif.dx, -decalActif.dy));
                  return;
                }
                const cells = casesDuTrace(vues);
                setSelectedCells(applySelection(strokeBase.current, surChamps(etaler(cells)), mods.mode));
              }}
              onStrokeSelect={(vues, mods) => {
                if (construction) {
                  const premiere = vues[0];
                  const cible = premiere ? parcelleDeConstruction(premiere.x, premiere.y) : null;
                  const m = (cible && morceaux?.find((x) => x.id === cible.id)) || decalActif;
                  const cells = decaler(vues, -m.dx, -m.dy);
                  if (cible?.id && cible.id !== activeParcelId) {
                    gesteApresBascule.current = { parcelId: cible.id, x: cible.x, y: cible.y, mods, trace: cells };
                    prendreParcelle(cible.id);
                    return;
                  }
                  void finirTraceConstruction(cells);
                  return;
                }
                const cells = casesDuTrace(vues);
                const next = applySelection(
                  strokeBase.current,
                  surChamps(etaler(cells)),
                  mods.mode,
                );
                setSelectedCells(next);
                const last = cells[cells.length - 1];
                if (last) selectionAnchor.current = last;
              }}
              onWorkStroke={(cells) => {
                if (busy) return;
                void runWorkOnCells(decaler(cells, -decalActif.dx, -decalActif.dy));
              }}
              supplies={supplies}
              onCollectSupply={(id) => void collectSupply(id)}
              hauls={enVue(hauls)}
              onCellClick={(gx, gy, mods, frac) => {
                if (construction) {
                  // Une case d'une autre parcelle, ou la campagne (qui est celle
                  // du siège) : cette parcelle prend la main, puis le clic part.
                  const cible = parcelleDeConstruction(gx, gy);
                  if (cible.id && cible.id !== activeParcelId) {
                    gesteApresBascule.current = { parcelId: cible.id, x: cible.x, y: cible.y, mods, frac, construction: true };
                    prendreParcelle(cible.id);
                    return;
                  }
                  void cliqueConstruction(cible.x, cible.y, mods, frac);
                  return;
                }
                const loc = caseLocale(gx, gy);
                if (loc.id && loc.id !== activeParcelId) {
                  // Une autre de ses parcelles : elle prend la main, et le geste
                  // part dès que ses cases sont lues (souvent tout de suite).
                  gesteApresBascule.current = { parcelId: loc.id, x: loc.x, y: loc.y, mods };
                  prendreParcelle(loc.id);
                  return;
                }
                void applyToolOnCell(loc.x, loc.y, mods);
              }}
              onCellHover={(c) => {
                // Le survol s'allume sur toutes ses parcelles, pas seulement
                // l'active : c'est la case qu'on va toucher.
                setSurvolVue(composee && c ? { x: c.x, y: c.y } : null);
                if (!c) return setHoverCell(null);
                const loc = caseLocale(c.x, c.y);
                setHoverCell(loc.id === activeParcelId ? { ...c, x: loc.x, y: loc.y } : null);
              }}
              onCellContext={(c, ecran) => {
                const loc = caseLocale(c.x, c.y);
                if (loc.id === activeParcelId) openCellMenu({ x: loc.x, y: loc.y }, ecran);
              }}
              bornes={vueComposee?.bornes ?? domaine?.bornes ?? null}
              fricheDans={vueComposee?.fricheDans ?? null}
              amenagements={vueComposee?.amenagements ?? amenagements}
              floraison={(domaine?.biodiversite?.faune.POLLINISATEURS ?? 0) / 100}
              faune={domaine?.biodiversite?.faune}
              campagne={vueComposee ? campagneDuSiege : campagneTerrain}
              onCampagneBloquee={setCampagneBloquee}
              onCampagneEnfouie={rendreCampagneEnfouie}
              construction={decalerConstruction(vueConstruction?.etat ?? null, decalActif.dx, decalActif.dy)}
            />
          </Suspense>
        ) : (
          <div className="iso-viewport empty-farm">
            <p>Achetez une parcelle pour ouvrir la grille {gw}×{gh}.</p>
          </div>
        )}
      </div>

      {/* Bandeau, pastilles et cotations vivaient en trois calques posés à des
          décalages fixes : dès que l'un s'allongeait, il recouvrait le suivant.
          Empilés en flux, ils ne peuvent plus se marcher dessus. */}
      <div className="hud-stack">
        {visiting && visitOrder && (
          <div className="visit-banner">
            <strong>Chez {homeOwner ?? visitOrder.clientName}</strong>
            <span>
              {WORK_LABELS[visitOrder.work]} · {visitOrder.remaining} case(s) · {visitOrder.payoutCrd}{" "}
              €
            </span>
            <button type="button" className="chip" onClick={goHome}>
              Rentrer
            </button>
            <button type="button" className="chip" onClick={() => void abandonVisit()}>
              Abandonner
            </button>
          </div>
        )}
        <header className="hud-top">
          <div className="brand-row">
            <img className="brand-logo" src="/logo.webp" alt="" width={36} height={36} />
            <div className="brand-mark">Farming Navigateur</div>
            <span className="mvp-badge" title="Build jouable minimale">
              Première version · MVP
            </span>
            <button
              type="button"
              className="help-btn"
              title="Guide de ferme"
              aria-label="Ouvrir le guide"
              onClick={() => setShowGuide(true)}
            >
              <img src="/assets/icons/jeu/guide.svg" alt="" width={26} height={26} />
            </button>
          </div>
          {/*
            L'onglet des compétences, au milieu du bandeau.

            Il est seul à cet endroit, et c'est voulu : le milieu du haut est
            la place la plus visible de l'écran, celle qu'on ne donne pas à un
            panneau de plus. L'arbre y avait droit — c'est la progression de la
            partie, la seule chose qu'un joueur consulte pour savoir où il en
            est. Les autres panneaux restent dans le rail, où ils sont chez
            eux.
          */}
          <div className="hud-center">
            <button
              type="button"
              className={`skills-tab${showSkills ? " on" : ""}`}
              aria-haspopup="dialog"
              aria-expanded={showSkills}
              title="Compétences (C)"
              onClick={() => setShowSkills((v) => !v)}
            >
              {/* L'étoile est tracée ici plutôt que chargée en `<img>` : une
                  image ne peut pas suivre `currentColor`, et il fallait donc
                  la teindre au filtre — un noir qu'on éclaircit n'est jamais
                  tout à fait la couleur voulue. Tracée, elle prend l'or de la
                  charte, et le blanc quand l'onglet est ouvert. */}
              <img className="skills-tab-icon" src="/assets/icons/jeu/competences.svg" alt="" width={26} height={26} />
              <span className="skills-tab-label long">Compétences</span>
              <span className="skills-tab-label court">Comp.</span>
              {/* Le compte n'apparaît qu'une fois l'arbre lu : afficher
                  « 0 / 39 » avant la première réponse du serveur annoncerait
                  une ferme sans aucun acquis, ce qui est faux dès le deuxième
                  chantier. */}
              {skills.length > 0 && (
                <span className="skills-tab-count">
                  {skills.filter((s) => s.unlocked).length}/{skills.length}
                </span>
              )}
            </button>
          </div>

          {/* Les boutons de panneaux ont quitté cette barre pour le rail de
              gauche : ils s'y perdaient entre le nom du jeu, le niveau et la
              bourse, et un testeur a demandé pourquoi ils n'étaient pas à
              gauche avec le reste des commandes. Voir `ToolRail`. */}
          <div className="hud-stats">
            <span className="stat-name">{player.displayName}</span>
            {/*
              Le métier a quitté le bandeau en même temps qu'il a quitté le jeu.
              Il ne verrouillait déjà aucune mécanique, et l'arbre de
              compétences lui a retiré son dernier effet — un bonus de rendement
              de +2 % qui ne s'affichait nulle part et qu'un éleveur ne pouvait
              pas obtenir. Continuer à l'annoncer à côté du niveau laissait
              croire qu'il décide encore de quelque chose, ce qui est
              exactement l'impression qu'on vient de défaire : ce que la ferme
              sait faire se lit dans « Compétences », au centre.
            */}
            <span
              className="stat-xp"
              title={
                xpHere.toNext > 0
                  ? `${xpHere.into} / ${xpHere.span} XP — encore ${xpHere.toNext} pour le niveau ${xpHere.level + 1}`
                  : "Dernier palier atteint"
              }
            >
              <img key={player.xp} className="hud-ico" src="/assets/icons/jeu/etoile.svg" alt="" width={22} height={22} />
              Nv.{player.level} · {player.xp} XP
              <Gains valeur={player.xp} unite="XP" />
              {/* Une jauge, sinon « 0 XP » ne dit pas où l'on en est. */}
              <i
                className="stat-xp-bar"
                aria-hidden="true"
                style={{ ["--fill" as string]: `${Math.round((xpHere.into / xpHere.span) * 100)}%` }}
              />
            </span>
            <span className="gold" title={hasUnlimitedFunds(player) ? "Trésorerie illimitée (compte développeur)" : "Terrons (€)"}>
              {/* La clé relance le saut de la pièce à chaque mouvement d'argent. */}
              <img
                key={Math.round(player.crd)}
                className="hud-ico"
                src="/assets/icons/jeu/piece.svg"
                alt=""
                width={22}
                height={22}
              />
              {walletLabel(player)}
              {!hasUnlimitedFunds(player) && <Gains valeur={player.crd} />}
            </span>
            <button
              type="button"
              className={`hud-puce saison-btn s-${season.toLowerCase()}`}
              title={`${SEASON_LABELS[season]} — calendrier des cultures`}
              aria-label={`Saison : ${SEASON_LABELS[season]}`}
              onClick={() => setShowCalendrier((v) => !v)}
            >
              <SeasonMark season={season} />
              <span className="saison-nom">{SEASON_SHORT[season]}</span>
            </button>
            {player.bonuses && (
              <span className="stat-bonus">
                grain {player.bonuses.storageGrain}t · +
                {Math.round(player.bonuses.yieldBonus * 100)}%
              </span>
            )}
            {/* Au téléphone, tout ce qui précède sauf les € passe dans un
                tiroir : le bandeau doit tenir sur une ligne. */}
            {/*
              Météo, saison, voisins : des icônes dans la barre, plus des
              pastilles de mots. Un tap sur la saison ouvre le calendrier.
            */}
            {isMobile && (
              <span className="hud-puce meteo-puce" title={`Météo · ${weatherLabel}`}>
                <WeatherMark weather={localWeather} />
              </span>
            )}
            {isMobile && voisinsEnLigne.length > 0 && (
              <button
                type="button"
                className="hud-puce voisins-puce"
                title={`${voisinsEnLigne.map((p) => p.name).join(", ")} — ${
                  voisinsEnLigne.length > 1 ? "connectés" : "connecté"
                }`}
                aria-label={`${voisinsEnLigne.length} voisin${voisinsEnLigne.length > 1 ? "s" : ""} en ligne`}
                onClick={() => setShowEta(true)}
              >
                <i className="who-dot on" aria-hidden="true" />
                {voisinsEnLigne.length}
              </button>
            )}
            <button
              type="button"
              className="profile-btn"
              aria-label="Profil et réglages"
              onClick={() => setSheet((cur) => (cur === "PROFILE" ? null : "PROFILE"))}
            >
              <img src="/assets/icons/jeu/reglages.svg" alt="" width={24} height={24} />
            </button>
            <button
              className="ghost logout-btn"
              type="button"
              onClick={logout}
            >
              Déconnexion
            </button>
          </div>
        </header>

        {/* Les cotations ont quitté la ferme pour le marché.
            Un bandeau permanent en haut de l'écran — trente pixels de hauteur,
            sur bureau comme au téléphone — pour une information qu'on consulte
            **avant de vendre**, pas pendant qu'on laboure. Elle est désormais
            en tête du panneau Marché, à côté du bouton qui vend. */}
        {!isMobile && onlinePlayers.some((p) => p.online && p.id !== player.id) && (
          <button
            type="button"
            className="who-now-bar"
            onClick={() => setShowEta((v) => !v)}
          >
            <i className="who-dot on" aria-hidden="true" />
            {voisinsEnLigne.map((p) => p.name).join(", ")}{" "}
            {voisinsEnLigne.length > 1 ? "sont connectés" : "est connecté"}
          </button>
        )}
        {/* Par portail : la notification suit souvent un geste fait dans une
            fenêtre — un achat au marché — et doit se lire par-dessus elle. */}
        {(msg || err) && (
          <Portail>
            <div
              key={err ? `e-${err}` : toastTick}
              className={`toast ${err ? "bad long" : toastTone}`}
              role="status"
              // Un toucher le referme : on n'attend pas qu'une erreur lue s'efface.
              onClick={() => (err ? setErr(null) : setMsg(null))}
            >
              <span>{err ?? msg}</span>
              <i className="toast-bar" />
            </div>
          </Portail>
        )}
      </div>

      {/* Le bilan d'absence annonce parfois huit cultures perdues : il mérite
          d'être lu, donc acquitté, plutôt que de flotter sur la ferme. */}
      {resumeBanner && (
        <Portail>
          <div className="resume-backdrop" role="dialog" aria-modal="true">
            <div className="resume-card glass">
              <strong>Pendant votre absence</strong>
              <p>{resumeBanner}</p>
              {absenceLines.length > 0 && (
                <ul className="list">
                  {absenceLines.map((line, i) => (
                    <li key={i}>
                      <span className="muted tiny">{line}</span>
                    </li>
                  ))}
                </ul>
              )}
              <button
                type="button"
                className="accent"
                onClick={() => {
                  setResumeBanner(null);
                  setAbsenceLines([]);
                }}
              >
                J’ai vu
              </button>
            </div>
          </div>
        </Portail>
      )}

      <PanelHost
        mobile={isMobile}
        open={sheet === "PROFILE"}
        title={player.displayName}
        subtitle="Réglages"
        onClose={() => setSheet(null)}
      >
        {sheet === "PROFILE" && (
          <ProfilePanel
            className={panelClass("profile-panel", "PROFILE")}
            gesture={isMobile ? sheetGesture : undefined}
            embedded={!isMobile}
            player={player}
            notifications={notifications}
            onClose={() => setSheet(null)}
            onGuide={() => setShowGuide(true)}
            onTutorial={() => {
              setTutorielComplet(true);
              setShowTutorial(true);
            }}
            onLogout={logout}
            onPatchAccount={async (body) => {
              const r = await api<{ player: Player }>("/auth/me", {
                method: "PATCH",
                body: JSON.stringify(body),
              });
              setPlayer(r.player);
              if (r.player.email) setEmail(r.player.email);
              if (body.displayName) setName(body.displayName);
              return r.player;
            }}
            onFlash={flashToast}
            onQualityChange={() => setQualiteVue((n) => n + 1)}
          />
        )}
      </PanelHost>



      {/*
        Barre de pose. Elle n'apparaît qu'une fois la place retenue, et c'est
        d'elle seule que part la dépense : un clic sur la parcelle ne bâtit
        plus rien tout seul. C'est la réponse directe aux cinq silos posés
        par accident, sans moyen d'annuler.
      */}
      {construction && vueConstruction && player && (
        <PanneauConstruction
          categorie={categorieConstruction}
          onCategorie={(c) => {
            setCategorieConstruction(c);
            setArme(null);
            setApercuTerrain([]);
            if (tool === "BUILD") {
              if (movingBuildingId) cancelMoveBuilding();
              setPendingBuild(null);
              setTool("SELECT");
            }
          }}
          arme={tool === "BUILD" && !movingBuilding ? `batiment:${buildType}` : arme}
          onChoisir={choisirConstruction}
          niveau={player.level}
          argent={hasUnlimitedFunds(player) ? Infinity : player.crd}
          etat={vueConstruction.ligne}
          charme={domaine ? { valeur: domaine.charme, libelle: domaine.charmeLibelle } : null}
          biodiversite={domaine?.biodiversite ?? null}
          habitats={(Object.entries(lectureHabitats.surfaces) as [Habitat, number][])
            .filter(([, n]) => n > 0)
            .sort((a, b) => b[1] - a[1])
            .map(([id, surface]) => ({ id, surface }))}
          carteHabitats={carteHabitats}
          onCarteHabitats={() => setCarteHabitats((v) => !v)}
          onCarnet={() => setCarnetOuvert(true)}
          selection={selectionConstruction}
          onDeplacer={deplacerChoix}
          onTourner={tournerChoix}
          onRetirer={() => {
            if (choixConstruction?.kind === "OBJET") void retirerObjet(choixConstruction.id);
          }}
          onFiche={() => {
            if (choixConstruction?.kind === "BATIMENT") setOpenBuildingId(choixConstruction.id);
          }}
          onQuitter={quitterConstruction}
          mobile={isMobile}
        />
      )}

      {pendingBuild && !visiting && (() => {
        // Déménager ou bâtir : le même geste, le même fantôme, la même barre.
        // Seuls le bâtiment concerné, le prix et le verbe changent.
        const type = movingBuilding ? movingBuilding.type : buildType;
        const def = BUILDING_DEFS[type];
        const prix = movingBuilding ? (moveCost ?? 0) : def.cost;
        const foot = orientedFootprint(type, buildRotation);
        const placeOk = canPlaceBuildingAt(pendingBuild.x, pendingBuild.y, buildRotation, type);
        const bouge =
          !movingBuilding ||
          pendingBuild.x !== movingBuilding.originX ||
          pendingBuild.y !== movingBuilding.originY ||
          buildRotation !== movingBuilding.rotation;
        // Un bouton grisé ne dit pas ce qui cloche. Les empêchements possibles
        // se nomment, et la barre le dit à la place du bouton.
        const souci =
          (player?.crd ?? 0) < prix
            ? `Il vous manque ${prix - Math.round(player?.crd ?? 0)} €`
            : !placeOk
              ? "Place occupée — touchez une autre case"
              : !bouge
                ? "Il est déjà là — choisissez une autre case"
                : null;
        return (
          <div className={`build-confirm glass ${souci ? "blocked" : ""}${construction ? " sur-construction" : ""}`}>
            <div className="build-confirm-what">
              <img className="build-confirm-art" src={BUILDING_ART[type]} alt="" />
              <span className="build-confirm-lines">
                <strong>{movingBuilding ? `Déplacer ${def.name}` : def.name}</strong>
                <span className="build-confirm-meta">
                  {foot.w}×{foot.h} cases · face {["nord", "est", "sud", "ouest"][buildRotation % 4]}
                  {movingBuilding && prix === 0 && " · tout juste posé, déplacement offert"}
                </span>
                {souci && <span className="build-confirm-why">{souci}</span>}
              </span>
              {/* Tourner monte sur la ligne du titre : la place est libre à
                  droite du nom, et chaque rangée de boutons en moins, c'est
                  autant de ferme qui reste visible sous la barre. */}
              <button
                type="button"
                className="ghost build-turn"
                onClick={() => setBuildRotation((r) => (r + 1) % 4)}
                title="Tourner d'un quart de tour (R)"
              >
                <span aria-hidden="true">⟳</span> Tourner
              </button>
            </div>
            <div className="build-confirm-actions">
              <button
                type="button"
                className="ghost"
                onClick={() => (movingBuilding ? cancelMoveBuilding() : setPendingBuild(null))}
              >
                Annuler
              </button>
              <button
                type="button"
                className="primary build-go"
                disabled={busy || !placeOk || !bouge}
                onClick={() => void (movingBuilding ? confirmMoveBuilding() : confirmBuild())}
              >
                {movingBuilding ? "Déplacer" : "Construire"} <b>{prix} €</b>
              </button>
            </div>
          </div>
        );
      })()}


      {/*
        Les deux rails.

        Les panneaux flottaient chacun en absolu, ancrés à des `top`/`bottom`
        en rem : le garage et l'élevage démarraient l'un dans l'autre, les
        missions percutaient le garage sous mille pixels de haut, et le bandeau
        du haut leur passait dessus dès que les cotations passaient à la ligne.
        Ils vivent maintenant dans deux colonnes qui défilent — la grille de
        `.game-shell` réserve leur largeur, la scène 3D reste plein écran
        derrière. Sur téléphone les rails s'effacent (`display: contents`) et
        les panneaux redeviennent des tiroirs.
      */}
      <div className="rail rail-left">
        <PanelHost
          mobile={isMobile}
          open={showGarage}
          title="Garage"
          subtitle={`${(player.farm?.machines ?? []).length} machine(s)`}
          width="wide"
          onClose={() => setShowGarage(false)}
        >
        {(isMobile ? sheet === "GARAGE" : showGarage) && (
          <aside className={panelClass("garage-panel", "GARAGE")} {...(isMobile ? sheetGesture : {})}>
            <div className="panel-head only-mobile">
              <h3>Garage</h3>
              <MenuClose onClose={() => setSheet(null)} />
            </div>
            {/* Six lignes d'explication repoussaient la première machine sous
                le pli au téléphone : elles se déplient à la demande. */}
            <details className="emp-details">
              <summary>Comment ça marche</summary>
              <p className="muted tiny">
                Graissez et nettoyez : la machine s’use moins et récolte un peu plus.
                Réparer ramène à mi-chemin, remettre à neuf va jusqu’à 100 %. Le
                compteur horaire, lui, ne se répare pas : c’est ce qui fixe la cote
                d’un engin et ce qui rend l’occasion moins chère. Chaque engin a
                cinq paliers : cliquez son nom ou <b>Améliorer</b> pour voir le
                suivant — illustration, caractéristiques, bonus, prix.
              </p>
            </details>
            <ul className="list">
              {(player.farm?.machines ?? []).map((m) => {
                const def = MACHINE_DEFS[m.type as MachineType];
                const low = def ? m.condition < def.minCondition : m.condition < 15;
                const dirty = (m.dirt ?? 0) >= DIRT_DIRTY_THRESHOLD;
                const panne = isBreakdownKind(m.breakdown) ? BREAKDOWN_LABELS[m.breakdown] : null;
                // La graisse est une jauge et non un interrupteur : « pas
                // graissé » n'apparaissait qu'une fois à sec, sans jamais
                // prévenir. Le booléen reste le repli des bases d'avant.
                const grease = m.grease ?? (m.greased === false ? 0 : GREASE_FULL);
                const eta = true;
                const halfTarget = repairHalfwayTarget(m.condition);
                const palier = asTier(m.tier);
                const fiche = def ? machineVariant(m.type as MachineType, palier) : null;
                const halfQuote = def
                  ? repairQuote({
                      condition: m.condition,
                      repairCostPerPoint: machineRepairPerPoint(m.type as MachineType, palier),
                      targetCondition: halfTarget,
                    })
                  : null;
                const fullQuote = def
                  ? repairQuote({
                      condition: m.condition,
                      repairCostPerPoint: machineRepairPerPoint(m.type as MachineType, palier),
                      targetCondition: 100,
                    })
                  : null;
                const rendement = conditionYieldFactor(m.condition);
                const salete = Math.max(0, Math.min(100, m.dirt ?? 0));
                const compteur = m.hours ?? 0;
                const ageFactor = machineAgeYieldFactor(compteur);
                const heuresRestantes = def
                  ? hoursBeforeWorkshop({
                      condition: m.condition,
                      minCondition: def.minCondition,
                      lifeHours: machineLifeHours(m.type as MachineType, palier),
                      careMult: careWearMultiplier({ grease, dirt: salete }),
                      inShed: Boolean(m.storedInBuildingId),
                    })
                  : 0;
                const heuresParChamp = def
                  ? jobHours(machineHoursPerHectare(m.type as MachineType, palier), gw * gh)
                  : 0;
                const champsRestants =
                  heuresParChamp > 0 ? Math.floor(heuresRestantes / heuresParChamp) : 0;
                const etat = { condition: m.condition, hours: compteur, tier: palier };
                const cote = machineResaleValue(m.type as MachineType, etat);
                const reprise = machineDealerValue(m.type as MachineType, etat);
                const canHalf = Boolean(halfQuote && halfQuote.points > 0.5 && m.condition < 99.5);
                const canFull = Boolean(fullQuote && fullQuote.points > 0.5 && m.condition < 99.5);
                return (
                  <li key={m.id}>
                    <span>
                      <button
                        type="button"
                        className="machine-name-btn"
                        onClick={() =>
                          setMachinePreview({
                            mode: "inspect",
                            machineId: m.id,
                            type: m.type as MachineType,
                            currentTier: palier,
                          })
                        }
                      >
                        <strong>
                          {fiche?.label ?? `${def?.name ?? m.type} ${TIER_LABELS[palier]}`}
                        </strong>
                      </button>
                      <MachineTierPips tier={palier} />
                      {/* Ce qui décide de tout depuis la séparation porteur /
                          outil : les chevaux d'un tracteur, la largeur d'un
                          outil. Sans ces deux nombres, on ne peut pas savoir
                          si un achat sera tractable. */}
                      {def && (
                        <div className="muted tiny">
                          {def.kind === "TRACTOR"
                            ? `Porteur · ${machinePower(m.type as MachineType, palier)} ch`
                            : def.kind === "SELF_PROPELLED"
                              ? `Automoteur · ${machineWidth(m.type as MachineType, palier)} m de largeur`
                              : `Outil · ${machineWidth(m.type as MachineType, palier)} m · demande ${machineRequiredHp(m.type as MachineType, palier)} ch`}
                        </div>
                      )}
                      <div className={`muted tiny ${low || panne ? "warn" : ""}`}>
                        État {m.condition.toFixed(0)}% ·{" "}
                        {m.condition <= 0
                          ? "HS"
                          : m.condition < 15
                            ? "à réparer"
                            : m.condition < 40
                              ? "usé"
                              : m.condition < 70
                                ? "correct"
                                : m.condition < 90
                                  ? "bon"
                                  : "neuf"}
                        {/* Ce que l'usure coûte, en clair.
                            La perte de rendement existait désormais dans la
                            simulation, mais nulle part à l'écran : une
                            mécanique qu'on ne voit pas ne décide de rien, et
                            le joueur aurait continué de repousser la révision
                            sans savoir ce qu'elle lui rapportait. */}
                        {rendement < 1 && (
                          <> · <b className="wear-cost">rendement −{Math.round((1 - rendement) * 100)} %</b></>
                        )}
                        {grease >= GREASE_OK && !dirty && !panne ? " · propre et graissé (+)" : ""}
                        {dirty ? " · sale" : ""}
                        {panne ? ` · panne ${panne}` : ""}
                        {/* Où dort l'engin décide de sa longévité : sous un toit
                            il s'use 15 % moins vite. La règle existait dans la
                            simulation sans jamais s'afficher — donc elle ne
                            décidait de rien. */}
                        {m.storedInBuildingId ? (
                          <>
                            {" · "}
                            <b title="Sous un toit : 15 % d’usure en moins">à l’abri</b>
                          </>
                        ) : (
                          <span title="Dehors, la machine s’use 15 % plus vite qu’au hangar">
                            {" · à la cour"}
                          </span>
                        )}
                      </div>
                      <div
                        className={`grease-gauge ${grease <= 0 ? "empty" : grease < GREASE_OK ? "low" : ""}`}
                        title={`Graisse ${grease.toFixed(0)} % — plus la jauge baisse, plus l’usure monte`}
                      >
                        <span className="grease-label">Graisse</span>
                        <span className="grease-track">
                          <span className="grease-fill" style={{ width: `${Math.max(0, Math.min(100, grease))}%` }} />
                        </span>
                        <span className="grease-num">{grease.toFixed(0)}%</span>
                      </div>
                      {/* La saleté pesait plus lourd que la graisse sur l'usure
                          et n'avait pourtant aucune jauge : elle n'apparaissait
                          qu'en un mot, « sale », une fois le mal fait. Même
                          gabarit que la graisse, remplissage inversé — ici
                          c'est le vide qui est bon signe. */}
                      <div
                        className={`grease-gauge dirt-gauge ${dirty ? "empty" : salete >= DIRT_DIRTY_THRESHOLD / 2 ? "low" : ""}`}
                        title={`Saleté ${salete.toFixed(0)} % — au-delà de ${DIRT_DIRTY_THRESHOLD} %, un nettoyage s’impose`}
                      >
                        <span className="grease-label">Saleté</span>
                        <span className="grease-track">
                          <span className="grease-fill" style={{ width: `${Math.max(0, Math.min(100, salete))}%` }} />
                        </span>
                        <span className="grease-num">{salete.toFixed(0)}%</span>
                      </div>
                      {/* La question que le joueur se pose avant de lancer un
                          chantier — « est-ce que je peux y aller ? » — ne se
                          déduisait d'aucun des chiffres affichés. */}
                      {/* Le compteur horaire, comme sur un vrai engin : il ne
                          recule pas, pas même après une révision, et c'est lui
                          qui fixe la cote à la revente. */}
                      <div className="muted tiny">
                        Compteur <b>{compteur.toFixed(0)} h</b>
                        {/* Un porteur n'a pas de cadence à lui : il prend celle
                            de l'outil qu'il tire. Afficher « 0,0 h par champ »
                            puis « plus de quoi faire un champ » sur un tracteur
                            neuf était un mensonge pur et simple. */}
                        {heuresParChamp > 0 && ` · ${heuresParChamp.toFixed(1)} h par champ entier`}
                        {/* Le malus d'âge ne se répare pas : s'il n'était pas
                            écrit ici, le joueur réviserait sa machine en
                            croyant récupérer un rendement qui ne revient pas. */}
                        {ageFactor < 1 && (
                          <> · <b className="wear-cost">−{Math.round((1 - ageFactor) * 100)} % d’usure moteur</b></>
                        )}
                      </div>
                      {def && !panne && (
                        <div className={`muted tiny ${heuresRestantes <= 20 ? "warn" : ""}`}>
                          {heuresRestantes <= 0
                            ? "À bout de course — passez à l’atelier."
                            : heuresParChamp > 0
                              ? `Encore ${heuresRestantes} h de travail, soit ${champsRestants} champ${champsRestants > 1 ? "s" : ""} entier${champsRestants > 1 ? "s" : ""} à ce rythme d’entretien.`
                              : `Encore ${heuresRestantes} h de travail à ce rythme d’entretien.`}
                        </div>
                      )}
                    </span>
                    {/* Chacun de ces gestes se grisait en rangeant sa raison
                        dans un `title` — invisible au doigt. Mesuré au
                        téléphone : trente-deux boutons du seul Garage étaient
                        muets. `Geste` les rend touchables : ils n'agissent
                        pas, mais ils répondent. */}
                    <span className="row-actions">
                      {(() => {
                        const suivant = nextMachineTier(palier);
                        const coutUp = def ? machineUpgradeCost(m.type as MachineType, palier) : null;
                        if (!suivant || coutUp == null) {
                          return <span className="upgrade-max">Niveau max</span>;
                        }
                        return (
                          <button
                            type="button"
                            className="upgrade-btn"
                            disabled={busy}
                            title={`Prévisualiser le ${TIER_LABELS[suivant]} · ${TIER_ROLE_LABELS[suivant]}`}
                            onClick={() =>
                              setMachinePreview({
                                mode: "upgrade",
                                machineId: m.id,
                                type: m.type as MachineType,
                                currentTier: palier,
                              })
                            }
                          >
                            Améliorer · {coutUp.toLocaleString("fr-FR")} €
                          </button>
                        );
                      })()}
                      {/* Un geste sans objet ne s'affiche plus : quatre boutons
                          « déjà fait » par engin noyaient les deux qui comptent.
                          Une machine à jour le dit en une ligne. */}
                      {grease >= GREASE_FULL - 0.5 && (m.dirt ?? 0) < 8 && !canHalf && !canFull && (
                        <span className="entretien-ok">✓ Entretien à jour</span>
                      )}
                      {grease < GREASE_FULL - 0.5 && (
                      <Geste
                        busy={busy}
                        blocage={
                          grease >= GREASE_FULL - 0.5
                            ? "Le graisseur est déjà au plein."
                            : !canPay(player, GREASE_COST_CRD)
                              ? `Il vous manque ${Math.ceil(GREASE_COST_CRD - player.crd)} € pour graisser.`
                              : null
                        }
                        hint={`Refaire le plein de graisse · ${GREASE_COST_CRD} €`}
                        label={
                          <>
                            <span>Graisser · {GREASE_COST_CRD} €</span>
                            <em>ralentit l’usure</em>
                          </>
                        }
                        onDo={() => setCare({ mode: "grease", machineId: m.id })}
                        onExplain={(raison) => flashToast(raison, "warn")}
                      />
                      )}
                      {(m.dirt ?? 0) >= 8 && (
                      <Geste
                        busy={busy}
                        blocage={
                          (m.dirt ?? 0) < 8
                            ? "Cette machine est propre — rien à nettoyer."
                            : !canPay(player, CLEAN_COST_CRD)
                              ? `Il vous manque ${Math.ceil(CLEAN_COST_CRD - player.crd)} € pour le nettoyage.`
                              : null
                        }
                        hint={`${CLEAN_COST_CRD} €`}
                        label={
                          <>
                            <span>Nettoyer · {CLEAN_COST_CRD} €</span>
                            <em>rend son rendement</em>
                          </>
                        }
                        onDo={() => setCare({ mode: "clean", machineId: m.id })}
                        onExplain={(raison) => flashToast(raison, "warn")}
                      />
                      )}
                      {canHalf && (
                      <Geste
                        busy={busy}
                        blocage={
                          !canHalf
                            ? "L’état est encore bon : il n’y a rien à rafistoler."
                            : halfQuote != null && !canPay(player, halfQuote.cost)
                              ? `Il vous manque ${Math.ceil(halfQuote.cost - player.crd)} € pour ce rafistolage.`
                              : null
                        }
                        hint={halfQuote ? `État → ${halfTarget.toFixed(0)} %` : undefined}
                        /* « Rafistoler » et « Réviser » ne disaient pas ce
                           qu'ils font ni en quoi ils diffèrent : deux verbes
                           de garagiste, deux prix, et au joueur de deviner.
                           Le bouton annonce maintenant l'état d'arrivée —
                           c'est la seule chose qui distingue les deux.
                           Sur une machine neuve les devis valent zéro : le
                           bouton annonçait « Rafistoler 0 € », un prix nul
                           pour un travail impossible. */
                        label={
                          canHalf ? (
                            <>
                              <span>Réparer · {halfQuote?.cost ?? 0} €</span>
                              <em>
                                état {m.condition.toFixed(0)} → {halfTarget.toFixed(0)} %
                              </em>
                            </>
                          ) : (
                            "Rien à réparer"
                          )
                        }
                        onDo={() => repairMachine(m.id, "half")}
                        onExplain={(raison) => flashToast(raison, "warn")}
                      />
                      )}
                      {canFull && (
                      <Geste
                        busy={busy}
                        blocage={
                          !canFull
                            ? "Cette machine est déjà à neuf."
                            : fullQuote != null && !canPay(player, fullQuote.cost)
                              ? `Il vous manque ${Math.ceil(fullQuote.cost - player.crd)} € pour la révision.`
                              : null
                        }
                        hint="Révision complète"
                        label={
                          canFull ? (
                            <>
                              <span>Remettre à neuf · {fullQuote?.cost ?? 0} €</span>
                              <em>état {m.condition.toFixed(0)} → 100 %</em>
                            </>
                          ) : (
                            "Déjà à neuf"
                          )
                        }
                        onDo={() => repairMachine(m.id, "full")}
                        onExplain={(raison) => flashToast(raison, "warn")}
                      />
                      )}
                      {/* Deux sorties, et c'est un vrai arbitrage : l'argent
                          tout de suite en reprise, ou la cote pleine mais il
                          faut qu'un joueur passe. Repliées sous « Vendre » : la
                          reprise rouge, à côté de « Graisser », se touchait
                          par mégarde. */}
                      <details className="vendre-engin">
                        <summary>Vendre…</summary>
                      <button
                        type="button"
                        className="sell-btn"
                        disabled={busy}
                        title={`Le concessionnaire reprend tout de suite, sous la cote (${cote} €)`}
                        onClick={() => sellMachine(m.id, fiche?.label ?? def?.name ?? m.type, reprise)}
                      >
                        Reprise · {reprise} €
                      </button>
                      <button
                        type="button"
                        className="ghost-btn"
                        disabled={busy}
                        title={`Cote ${cote} € — l’engin quitte la ferme le temps de l’annonce`}
                        onClick={() => listMachine(m.id, fiche?.label ?? def?.name ?? m.type, cote)}
                      >
                        Mettre en vente · cote {cote} €
                      </button>
                      </details>
                    </span>
                  </li>
                );
              })}
              {(player.farm?.machines.length ?? 0) === 0 && (
                <li className="muted">Aucune machine</li>
              )}
            </ul>
            {/* Le marché de l'occasion. Il précède le neuf : c'est là que
                démarre un joueur sans trésorerie, et c'est la sortie qui donne
                sa valeur au compteur horaire. */}
            {/* La cuve.
                Elle est au garage plutôt qu'au marché parce que c'est là qu'on
                pense au matériel — et parce qu'un chantier refusé faute de
                gazole renvoie ici. */}
            <h3 className="spaced">Gazole</h3>
            <div className="grease-gauge" title={`Cuve ${Math.round(cuveL)} L sur ${FUEL_TANK_L} L`}>
              <span className="grease-label">Cuve</span>
              <span className="grease-track">
                <span
                  className="grease-fill"
                  style={{ width: `${Math.max(0, Math.min(100, (cuveL / FUEL_TANK_L) * 100))}%` }}
                />
              </span>
              <span className="grease-num">{Math.round(cuveL)} L</span>
            </div>
            <p className="muted tiny">
              Chaque chantier fait son plein ici. Un tracteur surdimensionné pour son outil
              tourne au ralenti et brûle davantage — atteler juste, c’est ce qui se voit sur
              cette jauge.
            </p>
            <div className="build-choice">
              {[500, 1500, FUEL_TANK_L].map((l) => {
                const place = Math.max(0, FUEL_TANK_L - cuveL);
                const litres = Math.min(l, place);
                const prix = fuelCost(litres, 1);
                return (
                  <button
                    key={l}
                    type="button"
                    disabled={busy || litres <= 0 || player.crd < prix}
                    title={
                      litres <= 0
                        ? "Cuve déjà pleine"
                        : `${Math.round(litres)} L pour environ ${Math.round(prix)} €`
                    }
                    onClick={() => void buyFuel(l)}
                  >
                    +{l === FUEL_TANK_L ? "plein" : `${l} L`}
                  </button>
                );
              })}
            </div>

            <h3 className="spaced">Occasion</h3>
            {machineListings.length === 0 ? (
              <p className="muted tiny">
                Aucune annonce pour l’instant. Le matériel mis en vente par les autres
                fermes apparaît ici, avec son compteur et sa cote.
              </p>
            ) : (
              <ul className="list used-list">
                {machineListings.map((l) => {
                  const mien = l.sellerId === player.id;
                  const affaire = l.priceCrd <= l.quote;
                  return (
                    <li key={l.id}>
                      <span>
                        <strong>{l.name}</strong>
                        <div className="muted tiny">
                          {TIER_LABELS[asTier(l.tier)]} · {l.hours.toFixed(0)} h au compteur · état{" "}
                          {l.condition.toFixed(0)} %
                          {/* Ce qu'un acheteur doit savoir avant de payer : les
                              heures coûtent du rendement, et la révision ne les
                              efface pas. */}
                          {machineAgeYieldFactor(l.hours) < 1 &&
                            ` · rendement −${Math.round((1 - machineAgeYieldFactor(l.hours)) * 100)} %`}
                          {l.breakdown ? " · en panne" : ""}
                          {mien ? " · votre annonce" : ` · ${l.seller?.displayName ?? "un voisin"}`}
                        </div>
                        <div className={`muted tiny ${affaire ? "wear-cost" : ""}`}>
                          {l.priceCrd} € — cote {l.quote} €
                          {affaire ? " (sous la cote)" : " (au-dessus de la cote)"}
                        </div>
                      </span>
                      {mien ? (
                        <button
                          type="button"
                          className="ghost-btn"
                          disabled={busy}
                          onClick={() => void cancelMachineListing(l.id)}
                        >
                          Retirer
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busy || player.crd < l.priceCrd}
                          title={
                            player.crd < l.priceCrd
                              ? "€ insuffisants"
                              : `Reprend l’engin tel quel : ${l.hours.toFixed(0)} h, état ${l.condition.toFixed(0)} %`
                          }
                          onClick={() => void buyUsedMachine(l.id, l.name)}
                        >
                          Acheter · {l.priceCrd} €
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            <h3 className="spaced">Acheter neuf</h3>
            {/* Cinq modèles par famille, calés sur des engins réels. Un palier
                plus haut n'est pas « cinq fois mieux » : il attelle plus large,
                et il coûte — à l'achat comme à la cuve. */}
            <p className="muted tiny">
              {TIER_ROLE_LABELS[tierAchat]} · <strong>{TIER_LABELS[tierAchat]}</strong>. Cliquez un
              engin pour le prévisualiser — silhouette, caractéristiques, bonus,
              prix — avant d’acheter. Un outil plus large va plus vite, mais exige
              plus de chevaux ; un T5 se paie aussi à l’entretien et à la cuve.
            </p>
            <div className="age-switch" role="radiogroup" aria-label="Palier de matériel">
              {MACHINE_TIERS.map((t) => (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  className={tierAchat === t ? "on" : ""}
                  aria-checked={tierAchat === t}
                  title={TIER_ROLE_LABELS[t]}
                  onClick={() => setTierAchat(t)}
                >
                  {TIER_LABELS[t]}
                </button>
              ))}
            </div>
            {/* Le compte des places, avant le catalogue : c'est la contrainte
                qui décide de tout ce qui suit. */}
            <p className={`muted tiny${placeAuGarage ? "" : " perte"}`}>
              {placeAuGarage
                ? `${parcMachines}/${slotsMachines} emplacements occupés`
                : `Garage plein — ${parcMachines}/${slotsMachines}. Bâtissez ou agrandissez un hangar matériel, ou revendez un engin.`}
            </p>
            <div className="build-list">
              {(Object.keys(MACHINE_DEFS) as MachineType[]).map((t) => {
                const d = MACHINE_DEFS[t];
                const fiche = machineVariant(t, tierAchat);
                const prix = fiche.cost;
                const largeur = fiche.widthM;
                const besoin = fiche.requiredHp ?? 0;
                // Un outil qu'aucun tracteur de la ferme ne peut tirer reste
                // achetable — on prépare parfois son parc — mais il le dit.
                const tractable =
                  d.kind !== "IMPLEMENT" ||
                  (player.farm?.machines ?? []).some(
                    (m) =>
                      MACHINE_DEFS[m.type as MachineType]?.kind === "TRACTOR" &&
                      canPull(
                        { type: m.type as MachineType, tier: asTier(m.tier) },
                        { type: t, tier: tierAchat },
                      ),
                  );
                const stats =
                  d.kind === "TRACTOR"
                    ? `${fiche.powerHp ?? 0} ch`
                    : d.kind === "SELF_PROPELLED"
                      ? `${largeur} m · automoteur${fiche.capacityL ? ` · ${fiche.capacityL.toLocaleString("fr-FR")} L` : ""}`
                      : `${largeur} m · ${besoin} ch requis${fiche.capacityL ? ` · ${fiche.capacityL.toLocaleString("fr-FR")} L` : ""}`;
                return (
                  <button
                    key={t}
                    type="button"
                    className={`build-item art${player.crd < prix || !placeAuGarage ? " dim" : ""}`}
                    /* On ouvre la fiche même sans les fonds : c'est là qu'on
                       compare les paliers. Le bouton d'achat, lui, se grise. */
                    disabled={busy}
                    title={
                      !placeAuGarage
                        ? `Garage plein — ${parcMachines}/${slotsMachines} emplacements. Agrandissez ou bâtissez un hangar matériel, ou revendez un engin.`
                        : player.crd < prix
                          ? `€ insuffisants — ${prix} requis`
                          : tractable
                            ? fiche.bonus
                            : `Aucun de vos tracteurs ne donne les ${besoin} ch nécessaires`
                    }
                    onClick={() => setMachinePreview({ mode: "buy", type: t, tier: tierAchat })}
                  >
                    <img className="build-art" src={MACHINE_ART[t]} alt="" loading="lazy" />
                    <span className="build-text">
                      <strong>{fiche.label}</strong>
                      <MachineTierPips tier={tierAchat} />
                      <span>{prix.toLocaleString("fr-FR")} €</span>
                      <span className="muted tiny">
                        {stats}
                        {!tractable ? " · rien pour le tirer" : ""}
                      </span>
                      <span className="muted tiny">{fiche.bonus}</span>
                      <span className="muted tiny">
                        {fiche.fuelLPerHour} L/h · révision{" "}
                        {machineOverhaulCost(prix).toLocaleString("fr-FR")} €
                      </span>
                      <span className="muted tiny">{fiche.constraints}</span>
                      <MachineStarStrip stars={fiche.stars} />
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>
        )}
        </PanelHost>

        <PanelHost
          mobile={isMobile}
          open={showStaff}
          title="Personnel"
          subtitle={
            staff
              ? `${staff.employees.length} employé(s) · ${staff.masseSalariale} € / jour`
              : "Équipe et candidats"
          }
          onClose={() => setShowStaff(false)}
        >
        {(isMobile ? sheet === "STAFF" : showStaff) && staff && (
          <EmployeesPanel
            className={panelClass("staff-panel", "STAFF")}
            embedded={!isMobile}
            gesture={isMobile ? sheetGesture : undefined}
            busy={busy}
            employees={staff.employees}
            candidates={staff.candidates}
            lits={staff.lits}
            loges={staff.loges}
            masseSalariale={staff.masseSalariale}
            peutEmbaucher={staff.peutEmbaucher}
            sansLogement={staff.sansLogement}
            preavisJours={staff.preavisJours}
            onClose={() => (isMobile ? setSheet(null) : setShowStaff(false))}
            onHire={(id) => void hireEmployee(id)}
            onPost={(id, poste) => void setEmployeePost(id, poste)}
            onFire={fireEmployee}
            onExplain={(raison) => flashToast(raison, "warn")}
          />
        )}
        </PanelHost>

        <PanelHost
          mobile={isMobile}
          open={showHerd}
          title="Élevage"
          subtitle={`${barnsFerme.reduce((n, b) => n + (b.herd?.size ?? 0), 0)} bête(s) · ${barnsFerme.length} bâtiment(s)`}
          width="wide"
          onClose={() => setShowHerd(false)}
        >
        {(isMobile ? sheet === "HERD" : showHerd) && (
        <LivestockPanel
          orphanYards={orphanYards}
          className={panelClass("livestock-panel", "HERD")}
          gesture={isMobile ? sheetGesture : undefined}
          unSeulBatiment={isMobile}
          onClose={() => {
            if (isMobile) setSheet(null);
            else setShowHerd(false);
          }}
          barns={barnsFerme}
          busy={busy}
          crd={player.crd}
          onBuyAnimals={buyAnimals}
          onGraze={grazeHerd}
          onFeed={feedHerd}
          onMilk={milkHerd}
          onCollectEggs={collectEggs}
          onShear={shearHerd}
          onSlaughter={slaughterHerd}
          onSpreadBedding={spreadBedding}
          strawTons={strawInStock}
          onSpreadManure={spreadManure}
          onSellManure={sellManure}
          onHousing={setHerdHousing}
          /* Un geste empêché doit dire pourquoi : au téléphone, l'attribut
             `title` n'est jamais lu, et le joueur ne voyait qu'une rangée de
             boutons gris qui ne répondaient pas. */
          onExplain={(raison) => flashToast(raison, "warn")}
          onBuyFeed={(herdId) => {
            /**
             * Acheter puis distribuer, sans y penser.
             *
             * Le seul geste qui reste quand la réserve est vide, c'est d'aller
             * au négociant — l'alerte y mène au lieu de distribuer du vide.
             * Mais l'achat s'arrêtait là : le fourrage entrait au silo et les
             * bêtes continuaient de dépérir, parce qu'il fallait revenir
             * appuyer sur « Nourrir ». Rien ne le disait, et le joueur en
             * concluait — à raison — qu'il avait acheté pour rien.
             *
             * On retient donc le lot qui a demandé : dès que la marchandise
             * arrive, la ration part.
             */
            setNourrirApres(herdId);
            if (isMobile) setSheet(null);
            setShowMarket(true);
          }}
          hayTons={hayInStock}
          maizeTons={maizeInStock}
          barleyTons={barleyInStock}
          wheatTons={wheatInStock}
          /* Oublié au branchement : faute de valeur, le panneau retombait sur
             son défaut de 0 et le bouton « Ration ensilage » restait gris même
             avec un silo plein. */
          silageTons={silageInStock}
          onBuildPaddock={(yardType) => {
            if (movingBuildingId) cancelMoveBuilding();
            setTool("BUILD");
            setBuildType(yardType);
            setSelectedCells([]);
            // Second chemin vers la construction, et il avait été oublié : la
            // feuille d'élevage restait ouverte par-dessus la scène, si bien
            // qu'on ne voyait pas que la demande avait été prise en compte. Le
            // fantôme se pose tout seul derrière (voir l'effet plus haut) —
            // encore faut-il pouvoir le regarder.
            if (isMobile) setSheet(null);
            flashToast(
              yardType === "PIG_YARD"
                ? "Posez la courette contre un bord de la porcherie"
                : yardType === "HEN_YARD"
                  ? "Posez la courette contre un bord du poulailler"
                  : "Posez l’enclos contre un bord de l’étable",
            );
          }}
        />
        )}
        </PanelHost>

        {/* Le panneau « Missions » a été supprimé, pas déplacé.
            Il s'ouvrait sur la même touche que la bourse des chantiers, donc
            **en même temps** qu'elle : deux fenêtres superposées dont celle-ci
            répétait les chantiers, les offres postées et les terres que la
            bourse montre déjà, en mieux. Mesuré : 5 411 px de contenu pour
            redire ce qui tient là-bas en cinq onglets. Ce qu'elle avait en
            propre — les objectifs et la présence des voisins — a rejoint la
            bourse sous l'onglet « Objectifs ». */}
      </div>

      {/* Le catalogue en grand, à la demande. `PanelHost` ne convient pas ici :
          au doigt le catalogue vit déjà dans le tiroir du rail, il ne doit pas
          exister en double. */}
      {!isMobile && (
        <Window
          open={showBuildPicker}
          title="Bâtiments"
          subtitle={`${Object.keys(BUILDING_DEFS).length} bâtiments à poser · ${parcel?.buildings?.length ?? 0} sur la ferme`}
          width="wide"
          onClose={() => setShowBuildPicker(false)}
        >
          <h3 className="spaced">Construire</h3>
          <div className="build-list">{catalogueBatiments}</div>
          {blocAmeliorer}
        </Window>
      )}

      <div className="rail rail-right">
        <aside className={panelClass("geo-panel", "INFO")} {...(isMobile ? sheetGesture : {})}>
          <div className="panel-head">
            <h3>{homeCity || zoneName}</h3>
            {isMobile && <MenuClose onClose={() => setSheet(null)} />}
          </div>
          <dl>
            <div>
              <dt>Région</dt>
              <dd>{zoneName}</dd>
            </div>
            <div>
              <dt>Continent</dt>
              <dd>{continentName || "—"}</dd>
            </div>
            <div>
              <dt>Climat</dt>
              <dd title={koppen}>{climateLabel || koppen}</dd>
            </div>
            <div>
              <dt>Saison</dt>
              <dd>
                {SEASON_LABELS[season]} · jour {jourDeSaison}/{seasonLengthDays(season)}
              </dd>
            </div>
            <div>
              <dt>Heure</dt>
              <dd>
                {formatHeure(heureCourante(season as Saison, horloge))} ·{" "}
                {momentDuJour(heureCourante(season as Saison, horloge), season as Saison)}
              </dd>
            </div>
            <div>
              <dt>Météo</dt>
              <dd className="wx">{weatherLabel}</dd>
            </div>
            <div>
              <dt>Fertilité</dt>
              <dd>{Math.round((parcel?.fertility ?? 0.7) * 100)} %</dd>
            </div>
            <div>
              <dt>Parcelle</dt>
              <dd>
                {/* Ce qu'on possède vraiment : la ferme grandit par lots, sa
                    surface n'est plus celle de la grille d'origine. */}
                {hectaresDeGrille(grid.length || gw * gh, 1).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Ha
                {" "}({(grid.length || gw * gh).toLocaleString("fr-FR")} cases)
              </dd>
            </div>
          </dl>
          <div className="progress">
            <span style={{ width: `${Math.round(avgProgress * 100)}%` }} />
          </div>
          <p className="muted tiny">Occupation cultures · {Math.round(avgProgress * 100)}%</p>

          {rotationAlert && (
            <div className="harvest-alert warn">
              <strong>
                Même culture sur {rotationAlert.cells} case
                {rotationAlert.cells > 1 ? "s" : ""}
              </strong>
              <span>
                Jusqu’à −{rotationAlert.malus} % de rendement : les maladies du sol s’installent.
                Alternez pour retrouver l’effet précédent.
              </span>
            </div>
          )}
          {harvestAlert && (
            <div className={`harvest-alert ${harvestAlert.level}`}>
              <strong>{harvestAlert.title}</strong>
              <span>{harvestAlert.detail}</span>
            </div>
          )}

          {/* Plus de pastilles « Mes parcelles » : on va sur une de ses
              parcelles en la touchant dans le paysage, et « Ma ferme » ramène
              au siège. Deux façons de faire la même chose, c'était une de
              trop — et la liste se désynchronisait de ce qu'on voyait. */}
        </aside>
        {/* Au doigt seulement.

            Sur bureau, cette carte était le seul menu du jeu qu'on n'ouvrait
            pas : elle restait plantée dans le rail de droite pendant que
            Garage, Bureau et Élevage s'ouvraient depuis un bouton. « Ça n'a
            aucun sens » — et c'est vrai. Le bouton « Construire » du rail de
            gauche ouvre désormais directement le catalogue, comme les autres.
            Au doigt la carte reste : c'est elle qui porte le tiroir. */}
        {isMobile && (
          <aside className={panelClass("build-panel", "BUILD")} {...(isMobile ? sheetGesture : {})}>
            <div className="panel-head">
              <h3>Construire</h3>
              <MenuClose onClose={() => setSheet(null)} />
            </div>
            {/* Au doigt, le catalogue reste dans le tiroir : il y occupe tout
                l'écran, ce qui est le bon geste sur un téléphone. Sur bureau il
                passe dans une fenêtre, et le rail ne garde que le choix courant.
                Voir `showBuildPicker` pour le pourquoi, plus haut. */}
            {isMobile ? (
              <div className="build-list">{catalogueBatiments}</div>
            ) : (
              <div className="build-choice">
                {tool === "BUILD" && buildType ? (
                  <span className="build-current">
                    <img className="build-art small" src={BUILDING_ART[buildType]} alt="" />
                    <span className="build-text">
                      <strong>{BUILDING_DEFS[buildType].name}</strong>
                      <span>
                        {BUILDING_DEFS[buildType].w}×{BUILDING_DEFS[buildType].h} ·{" "}
                        {BUILDING_DEFS[buildType].cost} €
                      </span>
                      <span className="muted tiny">Cliquez la ferme pour le poser.</span>
                    </span>
                  </span>
                ) : (
                  <p className="muted tiny">
                    Choisissez un bâtiment, puis cliquez la case où le poser.
                  </p>
                )}
                <button
                  type="button"
                  className="build-open"
                  onClick={() => setShowBuildPicker(true)}
                >
                  {tool === "BUILD" && buildType ? "Changer de bâtiment" : "Choisir un bâtiment"}
                  <em>{Object.keys(BUILDING_DEFS).length} bâtiments</em>
                </button>
              </div>
            )}

            {/* « Améliorer » a suivi le catalogue dans la fenêtre sur bureau :
                trois bâtiments y faisaient déjà 519 px, et la liste grandit
                avec la ferme. Améliorer ne demande pas de viser une case, rien
                n'oblige ce bloc à rester au-dessus du terrain. Au doigt, en
                revanche, il n'y a pas de fenêtre : le tiroir le garde. */}
            {isMobile && blocAmeliorer}
          </aside>
        )}
      </div>

      {/*
        Les deux coques.

        Le même état de jeu, deux interfaces qui ne partagent pas un pixel :
        au doigt la barre du bas, qui marchait déjà et n'a pas bougé ; à la
        souris un rail vertical qui montre **toutes** les options d'un coup, et
        une barre de sélection pleine largeur. C'est l'aiguillage demandé —
        `useIsMobile()` choisit une coque entière, jamais un attribut passé à
        un composant qui bifurque huit fois à l'intérieur.
      */}
      {/* Le chantier en cours.
            Un travail qui prend sept minutes sans rien afficher se lit comme
            une panne. La barre dit ce qui se fait, sur combien de cases, et
            combien de temps il reste.

            Au doigt, elle ne flotte plus : elle entre dans la pile du dock.
            Flottante, elle était calée à `bottom: 4.6rem` — une hauteur de
            dock devinée une fois. Le dock tactile en fait treize, et il
            se dessine par-dessus (même plan, plus loin dans le document).
            La seule chose qui expliquait l'écran gris passait donc **sous**
            l'écran gris. Empilée, elle ne peut plus être recouverte, et la
            hauteur du dock n'a plus besoin d'être devinée. */}
      {!isMobile && chantierBar}
      {isMobile ? (
        <FieldDock
          chantierBar={chantierBar}
          machineManquante={machineManquante}
          tool={tool}
          season={season}
          brush={brush}
          dragRect={dragRect}
          onDragRect={() => setDragRect((v) => !v)}
          onClearSelection={() => {
            setSelectedCells([]);
            selectionAnchor.current = null;
          }}
          onSelectAll={() => {
            setSelectedCells(eligibleCells(tool));
            selectionAnchor.current = null;
          }}
          eligibleCount={eligibleCells(tool).length}
          isMobile={isMobile}
          isEta={visiting}
          visiting={visiting}
          busy={busy}
          selectedCount={selectedCells.length}
          readyCount={
            visiting ? Math.min(readyCellCount, visitOrder?.remaining ?? 0) : readyCellCount
          }
          strawCount={strawCellCount}
          baleCount={baleCellCount}
          silageReadyCount={silageReadyCount}
          contractorAffordable={canPay(player, contractorOffer?.cost ?? 0)}
          laborAffordable={canPay(player, laborQuote ?? 0)}
          keepSwath={keepSwath}
          swathUseful={swathUsefulHere}
          contractor={visiting ? null : contractorOffer}
          laborQuote={laborQuote}
          laborBlocage={laborBlocage}
          objective={nextGoal}
          allGoalsDone={allGoalsDone}
          onTool={pickTool}
          onBrush={setBrush}
          onKeepSwath={() => setKeepSwath((v) => !v)}
          onConfirm={runSelectionAction}
          onHarvestAll={harvestAll}
          mowSelected={selectedAreGrass}
          mowReadyAll={readyAreGrass}
          onContractor={callContractor}
          onPublishLabor={publishLaborOrder}
          onGuide={() => setShowGuide(true)}
          hasHerd={barnsFerme.length > 0}
          moreOpen={moreOpen}
          /* Refermé, « Plus » porte la somme de ce qui attend derrière lui :
             sinon cacher les panneaux cacherait aussi leurs alertes. */
          moreBadge={SHEET_TABS.reduce((n, t) => n + tabBadge(alerts, t.key), 0)}
          onMore={() => {
            setMoreOpen((v) => !v);
            setSheet(null);
          }}
        />
      ) : (
        <>
          <ToolRail
            tool={tool}
            season={season}
            brush={brush}
            dragRect={dragRect}
            onDragRect={() => setDragRect((v) => !v)}
            keepSwath={keepSwath}
            swathUseful={swathUsefulHere}
            readyCount={
              visiting ? Math.min(readyCellCount, visitOrder?.remaining ?? 0) : readyCellCount
            }
            strawCount={strawCellCount}
            baleCount={baleCellCount}
            onTool={pickTool}
            onBrush={setBrush}
            onKeepSwath={() => setKeepSwath((v) => !v)}
            onGuide={() => setShowGuide(true)}
            panneaux={[
              {
                id: "BUILD",
                label: "Construire",
                icon: "/assets/icons/jeu/construire.svg",
                hotkey: "B",
                on: construction || showBuildPicker,
                // Chez soi, « Construire » ouvre le mode construction ; chez
                // un voisin il n'y a rien à bâtir, le catalogue suffit.
                onOpen: () =>
                  domaine && !visiting
                    ? construction
                      ? quitterConstruction()
                      : entrerConstruction()
                    : setShowBuildPicker((v) => !v),
              },
              ...(visiting
                ? []
                : [
                    {
                      id: "DECOR",
                      label: "Décorer",
                      icon: "/assets/icons/nav/decorer.svg",
                      hotkey: "D",
                      on: decoOuvert,
                      onOpen: () => (decoOuvert ? fermerDeco() : setDecoOuvert(true)),
                    },
                  ]),
              /*
               * Ventes, Garage et Bureau, aussi au menu sur PC.
               *
               * Ils ne s'ouvraient plus qu'au village — coopérative,
               * concession, mairie. « On n'a plus du tout de menu sur PC,
               * c'est pas normal » : les bâtiments restent une porte d'entrée,
               * le menu redevient l'autre, celle qu'on trouve sans chercher.
               */
              ...(visiting
                ? []
                : [
                    {
                      id: "MARKET",
                      label: "Ventes",
                      icon: "/assets/icons/jeu/ventes.svg",
                      hotkey: "5",
                      on: showMarket,
                      onOpen: () => setShowMarket((v) => !v),
                    },
                  ]),
              {
                id: "GARAGE",
                label: "Garage",
                icon: "/assets/icons/jeu/garage.svg",
                hotkey: "G",
                on: showGarage,
                onOpen: () => setShowGarage((v) => !v),
              },
              {
                id: "OFFICE",
                label: "Bureau",
                icon: "/assets/icons/jeu/bureau.svg",
                hotkey: "T",
                on: showEta,
                onOpen: () => setShowEta((v) => !v),
              },
              {
                id: "STAFF",
                label: "Personnel",
                icon: "/assets/icons/jeu/personnel.svg",
                hotkey: "P",
                on: showStaff,
                onOpen: () => setShowStaff((v) => !v),
              },
              ...(barnsFerme.length > 0
                ? [
                    {
                      id: "HERD",
                      label: "Élevage",
                      icon: "/assets/icons/jeu/elevage.svg",
                      on: showHerd,
                      onOpen: () => setShowHerd((v) => !v),
                    },
                  ]
                : []),
              ...(devEnabled
                ? [
                    {
                      id: "DEV",
                      label: "Test",
                      icon: "/assets/icons/jeu/test.svg",
                      on: false,
                      onOpen: () => setShowDev(true),
                    },
                  ]
                : []),
            ]}
          />
        <SelectionBar
            tool={tool}
            machineManquante={machineManquante}
              selectedCount={selectedCells.length}
            readyCount={
              visiting ? Math.min(readyCellCount, visitOrder?.remaining ?? 0) : readyCellCount
            }
            busy={busy}
            contractorCost={visiting ? null : (contractorOffer?.cost ?? null)}
            contractorAffordable={canPay(player, contractorOffer?.cost ?? 0)}
            contractorBlocage={visiting ? null : (contractorOffer?.blocage ?? null)}
            laborQuote={laborQuote}
            laborAffordable={canPay(player, laborQuote ?? 0)}
            laborBlocage={laborBlocage}
            visiting={visiting}
            mowSelected={selectedAreGrass}
            mowReadyAll={readyAreGrass}
            onConfirm={runSelectionAction}
            onHarvestAll={harvestAll}
            onContractor={callContractor}
            onPublishLabor={publishLaborOrder}
            onSelectAll={() => setSelectedCells(eligibleCells(tool))}
            onClear={() => setSelectedCells([])}
          />
          <CellContextMenu context={cellMenu} onClose={() => setCellMenu(null)} />
        </>
      )}
      {/* Le calendrier des cultures.
        **Hors** du choix mobile / bureau, et c'est le fond du sujet : posé dans
        la branche de bureau, le bouton n'existait tout simplement pas sur
        téléphone — j'avais écrit une règle d'affichage étroite pour un panneau
        qu'aucun doigt ne pouvait ouvrir. Savoir ce qui se sème aujourd'hui est
        une question qu'on se pose d'autant plus qu'on joue par petites visites,
        c'est-à-dire précisément sur mobile.

        En bas à droite, hors du dock : c'est une consultation, pas un geste de
        la boucle. La pastille porte la couleur de la saison du jour, de sorte
        qu'on sait où l'on en est sans même l'ouvrir. */}
      {/* Revenir sur sa ferme. Il n'apparaît qu'une fois la vue vraiment
          éloignée : permanent, il ne servirait à rien neuf fois sur dix, et on
          cesserait de le voir. */}
      <button
        type="button"
        className={`vue-recentrer${vueEgaree || horsDuSiege ? " visible" : ""}`}
        onClick={() => {
          // Sur une autre de ses parcelles : « Ma ferme » ramène au siège.
          // La vue glisse jusqu'au siège : c'est le seul déplacement de
          // caméra que le jeu fasse de lui-même, parce qu'on l'a demandé.
          if (horsDuSiege && siegeId) setActiveParcelId(siegeId);
          vueControle.current?.recentrer();
        }}
        tabIndex={vueEgaree || horsDuSiege ? 0 : -1}
        aria-hidden={!(vueEgaree || horsDuSiege)}
        title="Revenir sur ma ferme"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3" strokeLinecap="round" />
        </svg>
        <span>Ma ferme</span>
      </button>
      <button
        type="button"
        className="calendrier-ouvrir"
        aria-expanded={showCalendrier}
        title={`Calendrier des cultures — ${SEASON_LABELS[season]}`}
        onClick={() => setShowCalendrier((v) => !v)}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <rect x="3" y="5" width="18" height="16" rx="3" />
          <path d="M3 10h18M8 3v4M16 3v4" strokeLinecap="round" />
          <path d="M7.5 14h3M13.5 14h3M7.5 17.5h3" strokeLinecap="round" />
        </svg>
        <span className={`saison-puce s-${season.toLowerCase()}`} aria-hidden="true" />
      </button>
      {showCalendrier && (
        <CropCalendarPanel hemisphere={hemisphere} onClose={() => setShowCalendrier(false)} />
      )}


      <MarketPanel
        prevPrices={prevPrices}
        open={showMarket}
        onClose={() => {
          // Repartir sans rien acheter annule l'intention : sans cela, le
          // prochain achat de fourrage, fait pour tout autre chose, serait
          // versé d'office à un troupeau qu'on n'a plus en tête.
          setNourrirApres(null);
          setShowMarket(false);
        }}
        stock={player.farm?.inventory ?? []}
        listings={listings}
        deliveries={deliveries}
        marketPrices={market}
        crd={player.crd}
        busy={busy}
        onSellDealer={sellToDealer}
        onSellMarket={sell}
        onList={createListing}
        onBuyListing={buyListing}
        onCancelListing={cancelListing}
        onDeliverLot={deliverLot}
        onAutoDeliverLot={autoDeliverLot}
        onDry={dryStock}
        onDiscard={discardNegoce}
        onBuyInput={buyInput}
        onLoadHistory={loadPriceHistory}
        futures={futures}
        onOpenFuture={openFuture}
        onDeliverFuture={deliverFuture}
      />

      <DevPanel
        open={showDev}
        onClose={() => setShowDev(false)}
        busy={busy}
        onGrant={devGrant}
        onTick={devTick}
      />

      {machinePreview && player && (
        <MachineSheet
          preview={machinePreview}
          crd={player.crd}
          busy={busy}
          placeAuGarage={placeAuGarage}
          onClose={() => setMachinePreview(null)}
          onBuy={(type, tier) => void buyMachine(type, tier)}
          onUpgrade={(id) => void upgradeMachine(id)}
          onWantUpgrade={() => {
            if (machinePreview.mode === "inspect" || machinePreview.mode === "upgrade") {
              setMachinePreview({ ...machinePreview, mode: "upgrade" });
            }
          }}
        />
      )}

      {openBuilding && (
        <BuildingSheet
          building={openBuilding}
          herd={openBuildingHerd}
          playerLevel={player.level}
          crd={player.crd}
          busy={busy}
          visiting={visiting}
          onClose={() => setOpenBuildingId(null)}
          onRotate={() => void rotateBuilding(openBuilding.id, BUILDING_DEFS[openBuilding.type].name)}
          onMove={() => startMoveBuilding(openBuilding.id)}
          onUpgrade={() => void upgradeBuilding(openBuilding.id)}
          onDemolish={() => {
            setOpenBuildingId(null);
            sellBuilding(openBuilding.id, BUILDING_DEFS[openBuilding.type].name);
          }}
          /* Un seul mécanisme pour une seule décision : la fiche commande le
             lieu de vie, comme l'interrupteur du panneau d'élevage. Elle
             ouvrait auparavant une séance de trois heures, après quoi le
             troupeau rentrait seul — deux comportements pour un même geste. */
          onGrazeOut={() => openBuildingHerd && void setHerdHousing(openBuildingHerd.id, "OUTSIDE")}
          onShelter={() => openBuildingHerd && void setHerdHousing(openBuildingHerd.id, "INSIDE")}
        />
      )}

      {/* On achetait la terre dans un plan du Bureau, sans l'avoir jamais vue.
          Ici on l'achète parce qu'on l'a regardée. */}
      <ParcelleVoisineSheet
        voisin={voisinOuvert}
        enCours={busy}
        onAcheter={async (id) => {
          await acheterParcelleVoisine(id);
          setVoisinOuvert(null);
        }}
        /* Le paysage n'ouvre plus cette fiche sur une parcelle à soi — il y
           emmène directement. Le bouton reste pour les autres chemins qui
           l'ouvrent, afin qu'aucun ne retombe dans l'impasse. */
        onAller={(id) => {
          setActiveParcelId(id);
          setVoisinOuvert(null);
        }}
        onReunir={async (id) => {
          await reunirParcelles(id);
          setVoisinOuvert(null);
        }}
        onFermer={() => setVoisinOuvert(null)}
      />
      <NouveautesPanel
        nouveautes={nouveautes}
        onFermer={() => {
          if (player) ecrireNouveauteVue(player.id, DERNIERE_NOUVEAUTE);
          setNouveautes([]);
        }}
      />
      {carnetOuvert && domaine?.biodiversite?.carnet && (
        <CarnetNature carnet={domaine.biodiversite.carnet} onClose={() => setCarnetOuvert(false)} />
      )}
      <ConfirmDialog request={confirmRequest} onCancel={() => setConfirmRequest(null)} />
      {care && player && (() => {
        const m = player.farm?.machines.find((x) => x.id === care.machineId);
        const def = m ? MACHINE_DEFS[m.type as MachineType] : null;
        return (
          <MachineCareOverlay
            mode={care.mode}
            machineName={def?.name ?? "Machine"}
            machineType={(m?.type as MachineType) ?? "TRACTOR"}
            kind={care.kind}
            busy={busy}
            onCancel={() => setCare(null)}
            onDone={() => void finishCare()}
          />
        );
      })()}

      {activeMission && (
        <MissionPlay
          contract={activeMission}
          busy={busy}
          onCancel={() => void abandonMission()}
          onDone={() => void finishMission()}
        />
      )}

      <PremiersPas
        actif={!showTutorial && !visiting && !construction && !activeMission}
        etat={{
          objectif: nextGoal?.id ?? null,
          outilSemer: isPlantTool(tool),
          outilRecolte: tool === "HARVEST",
          selection: selectedCells.length,
          mures: readyCellCount,
          chantierEnCours: chantiers.length > 0,
        }}
      />
      <TutorialOverlay
        open={showTutorial}
        complet={tutorielComplet}
        playerId={player.id}
        onClose={() => setShowTutorial(false)}
      />
      <PlayGuide
        open={showGuide}
        snapshot={guideSnapshot}
        xp={player.xp}
        onClose={() => setShowGuide(false)}
      />
      <SkillsScreen
        open={showSkills}
        skills={skills}
        bonuses={skillBonuses}
        onClose={() => setShowSkills(false)}
      />

      {/* La bourse des chantiers s'ouvre par une décision, sur les deux
          coques. Elle était liée à `sheet === "OFFICE"` sur téléphone, si bien
          que l'onglet « Missions » ouvrait à la fois le tiroir des missions et
          cette modale par-dessus : deux panneaux pour un toucher, dont l'un
          restait invisible avec tout ce qu'il contenait. */}
      <OfficePanel
        credit={credit}
        onLoan={(n) => void borrow(n)}
        onRepay={(n) => void repay(n)}
        ateliers={ateliers}
        open={showEta}
        // Fermer la bourse ne ferme plus le tiroir : ce sont deux surfaces
        // distinctes, et l'on revient au tiroir d'où l'on est parti.
        onClose={() => setShowEta(false)}
        crd={player.crd}
        consignes={player.consignes ?? DEFAULT_CONSIGNES}
        busy={busy}
        board={laborBoard}
        posted={myPostedLabor}
        active={visitOrder}
        ghost={contracts}
        takeLocked={Boolean(activeMission)}
        onTake={(id) => void acceptLaborOrder(id)}
        onCancelPosted={(id) =>
          void api(`/labor-orders/${id}/cancel`, {
            method: "POST",
            body: JSON.stringify({ userId: player.id }),
          })
            .then(() => refreshMeta())
            .catch((e) => flashToast(e instanceof Error ? e.message : String(e), true))
        }
        onAbandonActive={() => void abandonVisit()}
        onTakeGhost={(id, rented) => {
          void acceptContract(id, rented);
          setShowEta(false);
          setSheet(null);
        }}
        onSaveConsignes={async (next) => {
          const r = await api<{ consignes: NonNullable<Player["consignes"]> }>("/me/consignes", {
            method: "POST",
            body: JSON.stringify(next),
          });
          setPlayer((p) => (p ? { ...p, consignes: r.consignes } : p));
          flashToast("Consignes enregistrées");
        }}
        zones={zones.filter(
          (z) =>
            ownedParcels.length === 0 ||
            ownedParcels.some((op) => op.zone?.code === z.code) ||
            z.parcels.some((p) => expandableParcelIds.has(p.id)),
        )}
        myFarmId={player.farm?.id}
        expandableIds={expandableParcelIds}
        onBuyLand={() => {
          setShowEta(false);
          agrandirMaFerme();
        }}
        ledger={journal.page?.lignes ?? []}
        ledgerJours={journal.jours}
        ledgerPage={journal.page}
        ledgerLoading={journal.loading}
        ledgerError={journal.error}
        onLedgerPeriod={journal.setJours}
        onLedgerMore={journal.more}
        onLedgerRetry={journal.retry}
        cropPrices={market}
        quests={quests}
        onClaimQuest={(id) => void claimQuest(id)}
        onlinePlayers={onlinePlayers}
      />

      {isMobile && (
        <>
          {/* Un voile referme le tiroir d'une tape hors de lui : sur un
              téléphone, chercher la bonne croix est une corvée. */}
          {sheet || moreOpen ? (
            <button
              type="button"
              className="sheet-scrim"
              aria-label="Fermer le panneau"
              onClick={() => {
                setSheet(null);
                setMoreOpen(false);
              }}
            />
          ) : null}
          {moreOpen && (
            <nav className="tab-drawer" aria-label="Panneaux">
              {/* Pas de croix ici : la case « Fermer » de la barre et le
                  voile font déjà ce geste, et la croix flottait par-dessus. */}
              {SHEET_TABS.map((t, i) => {
                const disabled = t.key === "HERD" && !barnsFerme.length;
                const badge = tabBadge(alerts, t.key);
                return (
                  <button
                    key={t.key}
                    type="button"
                    className={`tab${sheet === t.key ? " on" : ""}`}
                    disabled={disabled}
                    /* Entrée en cascade, 45 ms par carte — charte §8.1 #7. */
                    style={{ animationDelay: `${i * 45}ms` }}
                    title={disabled ? "Aucun bâtiment d’élevage sur la parcelle" : t.label}
                    aria-expanded={sheet === t.key}
                    onClick={() => {
                      setMoreOpen(false);
                      // « Bâtir » ouvre le mode construction chez soi : le
                      // catalogue en tiroir couvrait la ferme qu'on aménage.
                      if (t.key === "BUILD" && domaine && !visiting) {
                        setSheet(null);
                        entrerConstruction();
                        return;
                      }
                      setSheet((cur) => (cur === t.key ? null : t.key));
                    }}
                  >
                    <img className="tab-icon" src={t.icon} alt="" aria-hidden="true" />
                    <span className="tab-label">{t.label}</span>
                    {badge > 0 && (
                      <span className="tab-badge" aria-label="à traiter">
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}
              {!visiting && (
                <button
                  type="button"
                  className={`tab${decoOuvert ? " on" : ""}`}
                  style={{ animationDelay: `${SHEET_TABS.length * 45}ms` }}
                  onClick={() => {
                    setMoreOpen(false);
                    setSheet(null);
                    if (decoOuvert) fermerDeco();
                    else setDecoOuvert(true);
                  }}
                >
                  <img className="tab-icon" src="/assets/icons/nav/decorer.svg" alt="" aria-hidden="true" />
                  <span className="tab-label">Décorer</span>
                </button>
              )}
              {devEnabled && (
                <button
                  type="button"
                  className="tab"
                  style={{ animationDelay: `${SHEET_TABS.length * 45}ms` }}
                  onClick={() => {
                    setShowDev(true);
                    setMoreOpen(false);
                  }}
                >
                  <span className="tab-icon" aria-hidden="true">
                    🛠
                  </span>
                  <span className="tab-label">Test</span>
                </button>
              )}
            </nav>
          )}
        </>
      )}
    </div>
  );
}
