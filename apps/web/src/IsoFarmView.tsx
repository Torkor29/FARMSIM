import {
  BOTTES_SOIL,
  CROP_LOOK,
  DIRT,
  DRY_SOIL,
  lookOf,
  PAILLE_SOIL,
  PLOWED_SOIL,
  PRE,
  PRE_SOMBRE,
  RESIDUE_SOIL,
  SOIL,
  SOIL_DARK,
  STUBBLE_SOIL,
  TERRE_SOUS_RANG,
} from "./teintes-cases";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { HAUTEUR_NIVEAU, NIVEAU_MAX, PORTEE_CAMPAGNE, croissanceBois, dansBornes, rectangleCases, type Faune, type Bornes as BornesDomaine } from "@farmsim/shared";
import { creerDalles, type Dalle } from "./cases3d";
import { creerDomaine3d, type CaseTerrain, type EtatConstruction, type ObjetPose } from "./domaine3d";
import {
  parkingLayout,
  YARD_W,
  GOOD_DEFS,
  type TradeGood,
  BUILDING_DEFS,
  RIPENESS_COLORS,
  artGroundFraction,
  billboardLift,
  opaqueRowSpans,
  workAnimationMs,
  type AnimalKind,
  type BuildingType,
  type CropCode,
  type MachineType,
  gameDayIndex,
  type RipenessStage,
  machineMeshScale,
  asTier,
  COTE_MAX,
  PAS_TRAME_CASES,
  GRILLE_STANDARD,
} from "@farmsim/shared";
import { disposeRenderer, disposeThreeScene, markShared } from "./three-cleanup";
import { applyHerdPose, meshForHerd } from "./animal-meshes";
import { createBuildingRig, nearestThreshold, type BuildingRig } from "./buildings3d";
import { createParkingRig, type ParkingRig } from "./parking3d";
import { createCountryside, type Campagne } from "./countryside";
import {
  LARGEUR_CHEMIN,
  COTE_LIEU,
  TALUS_PARCELLE,
  coteDeGrille,
  couloirRoute,
  orientationTrame,
  parcelleSous,
  tourner,
  type GenreLieu,
  type VoisinReel,
} from "./countryside-plan";
import { lieuUtile } from "./village3d";
import {
  bornesDeplacement,
  elastique,
  horsBornes,
  doigtRestantApresPincement,
  facteurMolette,
  panPourGarderLePoint,
  pasRetour,
  retenir,
  type Bornes,
} from "./cadrage";
import { geometrieHaie, makeArbre } from "./decor3d";
import { arbresDeCoin, chevauchent, type Occupant } from "./placement";
import { pansDeHaie, rectanglesDeCases } from "./contour-ile";
import { DecorJoueur, occupantsDeco } from "./decor-joueur";
import type { ArticleDeco, Decoration } from "@farmsim/shared";
import { MODELES_DISPONIBLES, poserArbreForge } from "./modeles-decor";
import { createCropField } from "./crop-field";
import { creerVieCampagne, type VieCampagne } from "./vie-campagne";
import type { CropShape } from "./crop-shapes";
import { attachStudioEnvironment } from "./machine-kit";
import {
  createDustTrail,
  createExhaustSmoke,
  createMachineRig,
  hitchTrailer,
  isTowedImplement,
  type MachineRig,
} from "./machines3d";
import { createSpray } from "./particles";
import { ambiance, heureCourante, meteoCourante, saisonCourante, type Ambiance } from "./ambiance";
import { creerMeteo3d } from "./meteo3d";
import { allumerLumieres, appliquerAmbiance } from "./lumieres";
import { buildCharacter } from "./character-mesh";
import { initialQuality, makeFrameGovernor, qualityForContext, type RenderQuality } from "./render-quality";
import {
  DEFAULT_MODS,
  readMods,
  rectBetween,
  TOUCH_STROKE_MODS,
  type PointerMods,
} from "./ui/selection";
import type { CharacterAppearance } from "@farmsim/shared";

export type IsoCell = {
  x: number;
  y: number;
  kind: "EMPTY" | "CROP" | "BUILDING" | "VEHICLE";
  crop?: CropCode | null;
  fieldStage?: string;
  fertilizedPasses?: number;
  /** Chaumes après moisson : la case n'est pas semable en l'état */
  hasStubble?: boolean;
  /** Désherbage fait ; sans lui, les adventices concurrencent la culture */
  /** Pression d'adventices, 0 à 1 : le peuplement s'en ressent. */
  weedPressure?: number;
  /** Déchaumages consécutifs — le sol s'assombrit à mesure qu'il s'enrichit */
  residuePasses?: number;
  strawTons?: number;
  baleCount?: number;
  /** Type machine si kind === VEHICLE (sinon TRACTOR par défaut) */
  machineType?: MachineType | null;
  /** État de la machine garée, 0 à 100 — il se lit sur sa carrosserie */
  machineCondition?: number | null;
  /** Coupes / moissons depuis le labour — l'herbe déjà fauchée est plus courte */
  harvestsSincePlow?: number;
  lastCrop?: CropCode | null;
  /** Épandage de fumier récent : la case s'assombrit une minute */
  manuredUntil?: number;
  /** Ferme libre : champ, pré ou étang. Absent : champ, comme avant. */
  sol?: "CHAMP" | "PRE" | "EAU" | "BOIS";
  /** Un bois : sa plantation, ou sa dernière coupe. */
  boiseDepuis?: string | null;
  /** Ferme libre : le chemin qui passe sur la case, s'il y en a un. */
  revetement?: string | null;
  /** Berges : la forme des coins d'une case d'eau. */
  forme?: number;
  /** Relief : 0 en plaine, une terrasse au-dessus. */
  niveau?: number;
  /** Campagne : une prairie fleurie. */
  fleurie?: boolean;
};

export type ManurePile = {
  buildingId: string;
  originX: number;
  originY: number;
  w: number;
  h: number;
  fill: number;
};

export type IsoBuilding = {
  id: string;
  type: BuildingType;
  originX: number;
  originY: number;
  /** 1 à 5 — le bâtiment grandit et se garnit à chaque palier */
  level?: number;
  /**
   * Quarts de tour, 0 à 3. La façade regarde `+z` au repos ; un quart impair
   * permute largeur et profondeur de l'empreinte.
   */
  rotation?: number;
  /** Bêtes dehors : les vantaux s'ouvrent et le troupeau franchit le seuil */
  doorOpen?: boolean;
};

export type IsoSim = {
  x: number;
  y: number;
  sim: {
    progress: number;
    ready: boolean;
    ripeness?: { stage: RipenessStage } | null;
    lost?: boolean;
    /**
     * Instant de maturité, en millisecondes epoch.
     *
     * C'est lui qui permet à la jauge de pousse d'avancer **entre** deux
     * sondages du serveur : la scène ne se reconstruit qu'à chaque dixième de
     * progression, une jauge qui n'aurait que `progress` avancerait par
     * à-coups de dix pour cent.
     */
    readyAt?: number;
  };
};

/**
 * Une caisse commandée au négociant, posée dans la cour.
 *
 * `arrivesAt` est dans le futur tant que le camion roule : on ne dessine rien
 * avant. Le joueur voit donc apparaître sa commande, il ne la trouve pas déjà
 * là — c'est toute la différence entre « recevoir » et « avoir ».
 */
export type SupplyCrate = {
  id: string;
  commodity: string;
  tons: number;
  arrivesAt: number;
  x: number;
  y: number;
};

export type ActiveWork = {
  type: MachineType;
  /**
   * La parcelle sur laquelle le chantier a lieu.
   *
   * Sans elle, un chantier lancé sur un champ se rejouait **sur celui qu'on
   * regarde**. Les coordonnées de `cells` sont relatives à la parcelle : le
   * tracteur, la poussière et les cases qui s'allument retrouvaient donc les
   * mêmes x et y sur le champ voisin, et labouraient à l'écran une culture
   * qui n'était pas concernée. Le joueur voyait sa parcelle se retourner sous
   * ses yeux — sans que le serveur, lui, n'y touche.
   */
  parcelId: string;
  cells: { x: number; y: number }[];
  /** Palier catalogue, pour l'échelle du mesh. */
  tier?: number;
  /** État de l'engin de chantier, 0 à 100 */
  condition?: number | null;
  /** La machine coupe : moisson (cache le plant) ou fauche (andain) */
  cut?: "harvest" | "mow";
  /** Livraison : tracteur + remorque, sans toucher aux cultures */
  haul?: boolean;
  cargo?: string;
  /**
   * Durée du chantier côté serveur. L'engin doit mettre exactement ce
   * temps-là à traverser le champ : sinon une moissonneuse T3, deux fois plus
   * rapide au compteur, le traverserait comme une T1.
   */
  durationMs?: number;
  /**
   * Temps d'acheminement avant le premier sillon.
   *
   * Le chantier est annoncé dès son ouverture, mais l'engin sort du garage :
   * pendant ce délai il fait le trajet au lieu d'apparaître sur sa première
   * case. Signalé en jouant : « faudrait qu'il arrive tranquillement sur le
   * champ, pas pop d'un coup ».
   */
  approcheMs?: number;
};

/** Un troupeau au pré : de quelle étable il sort, et vers quel enclos. */
export type GrazingHerd = {
  buildingId: string;
  animals: number;
  kind?: AnimalKind | string;
  /** Moutons tondus : la toison est partie, le corps dessous ne change pas. */
  sheared?: boolean;
  /**
   * Bien-être du lot, 0 à 1. Une bête mal tenue a le poil terne, l'échine
   * creuse et la tête basse — c'est le seul endroit où l'élevage se lit sans
   * ouvrir un menu.
   */
  welfare?: number;
  /** Production en attente (lait, œufs, laine), 0 à 1 : le pis se remplit. */
  yield?: number;
  /** Dehors dans l’enclos ; sinon collées à l’étable. */
  out?: boolean;
  barn: { originX: number; originY: number; w: number; h: number };
  paddock: { originX: number; originY: number; w: number; h: number };
};

/** Caisse d'œufs ou ballot de laine au pied du bâtiment, quand c'est prêt. */
export type YardSignal = {
  kind: "eggs" | "wool";
  originX: number;
  originY: number;
  w: number;
  h: number;
};

/** Un joueur présent sur la parcelle — soi-même ou un prestataire en mission. */
export type FieldWorker = {
  id: string;
  name: string;
  x: number;
  y: number;
  appearance: CharacterAppearance;
  specialization?: "CEREALIER" | "ELEVEUR";
  working?: boolean;
};

export type PreviewBuilding = {
  type: BuildingType;
  originX: number;
  originY: number;
  /** Quarts de tour, 0 à 3 */
  rotation?: number;
  valid: boolean;
  /** Place retenue et figée : le joueur doit encore confirmer la dépense */
  pending?: boolean;
};

/** Un engin au parc : ce qu'il faut pour le dessiner, rien de plus. */
export type ParkedMachine = {
  id: string;
  type: MachineType;
  /** Palier catalogue : le mesh T5 est un peu plus imposant. */
  tier?: number;
  /** État 0 à 100 : il se lit sur la carrosserie */
  condition?: number | null;
};

type Props = {
  /**
   * De quoi tirer la campagne alentour.
   *
   * Le décor des voisins descend d'une graine : deux joueurs qui regardent la
   * même ferme doivent voir les mêmes champs, et les revoir demain. Sans
   * identifiant stable, le voisinage se redessinerait à chaque rechargement,
   * et ce ne serait plus un lieu.
   */
  parcelId?: string;
  /**
   * La télécommande de la caméra, tenue par la coquille.
   *
   * Le bouton « ma ferme » ne peut pas vivre dans la vue : les deux rails
   * recouvrent la toile sur écran large et interceptent le pointeur, si bien
   * qu'un bouton posé dans un coin s'affiche parfaitement et ne se clique
   * jamais — mesuré. Il vit donc dans la coquille, avec le calendrier, et
   * commande la vue par ici.
   */
  controle?: MutableRefObject<{ recentrer(): void } | null>;
  /** Prévient quand la vue s'éloigne de la ferme, ou y revient. */
  onEgare?: (egare: boolean) => void;
  /**
   * La commune, telle que `/parcels/:id/voisinage` la rend.
   *
   * Vide, la campagne retombe sur son damier de décor : c'est ce qu'on voit le
   * temps que la route réponde, et la vue se monte donc sans réseau.
   */
  voisinage?: readonly VoisinReel[];
  /** L'orientation de la commune, donnée par le serveur (fixée par le siège). */
  quartTrame?: 0 | 1 | 2 | 3 | null;
  /** Un champ de voisin a été touché : la coquille en ouvre la fiche. */
  onVoisinClick?: (voisin: VoisinReel) => void;
  /**
   * Une case d'une **autre** parcelle du joueur a été touchée.
   *
   * Toucher une de ses propres parcelles ouvrait une fiche qui disait
   * « Cette parcelle est déjà la vôtre » — et rien d'autre. Pour y travailler
   * il fallait trouver « Mes parcelles », cliquer son nom, et retrouver sa
   * place dans un paysage qui venait de sauter d'une parcelle.
   *
   * La case touchée est donnée dans le repère de **sa** parcelle : c'est la
   * même que celle qu'on retrouvera sous le doigt une fois la parcelle
   * devenue active, puisque la vue compense le déplacement d'origine.
   */
  onOwnedCellClick?: (parcelId: string, x: number, y: number, mods: PointerMods) => void;
  /**
   * Un lieu du village touché dans le paysage : la coopérative, la
   * concession ou la mairie. Chacun ouvre ce qu'il abrite.
   */
  onLieuClick?: (genre: GenreLieu | "ARBRE") => void;
  /**
   * Le siège de l'exploitation : la parcelle où est la cour.
   *
   * La cour montre **tous** les engins de la ferme — c'est la cour de la
   * ferme, pas celle d'une parcelle. Elle doit donc rester au siège quand on
   * travaille ailleurs, au lieu de suivre la parcelle active et d'aller
   * recouvrir la voisine.
   */
  homeParcelId?: string;
  gridW: number;
  gridH: number;
  /**
   * Les bornes du domaine (ferme libre).
   *
   * L'île couvre alors tout le domaine, friche comprise : la ferme se voit
   * au milieu de la terre qu'elle pourra gagner. Les coordonnées peuvent être
   * négatives — la marge ouest et nord.
   */
  bornes?: BornesDomaine | null;
  /**
   * Où une case absente est de la friche.
   *
   * Toutes ses parcelles sont dessinées ensemble : les bornes couvrent alors
   * le rectangle qui les englobe, et ce qui sépare deux parcelles n'est pas de
   * la friche à acheter mais le paysage. Hors de ces bornes, une case absente
   * ne se dessine pas.
   */
  fricheDans?: BornesDomaine | null;
  /** Le décor posé sur le domaine. */
  amenagements?: ObjetPose[];
  /** La floraison de la réserve, 0 à 1 : elle suit les pollinisateurs. */
  floraison?: number;
  /** La faune installée, par groupe (0 à 100). */
  faune?: Partial<Faune>;
  /** La campagne façonnée autour de la ferme : ses cases, dans le repère de la ferme. */
  campagne?: CaseTerrain[];
  /**
   * Les cases de campagne qu'on ne peut pas façonner — une route, la cour,
   * le village ou le champ d'un voisin est là. Relu à chaque reconstruction
   * de la campagne.
   */
  onCampagneBloquee?: (cles: ReadonlySet<string>) => void;
  /** Les cases de campagne façonnées qu'un redessin du pays vient de recouvrir. */
  onCampagneEnfouie?: (cells: { x: number; y: number }[]) => void;
  /** Le mode construction : grille, lots, fantôme. Nul hors du mode. */
  construction?: EtatConstruction | null;
  cells: IsoCell[];
  buildings: IsoBuilding[];
  cellSims: IsoSim[];
  selected: { x: number; y: number }[];
  /** Case sous le curseur (survol) */
  hoverCell?: { x: number; y: number } | null;
  /** Emprise fantôme quand outil BUILD + survol */
  previewBuilding?: PreviewBuilding | null;
  /** Flash court sur cases après / pendant une action */
  pulseCells?: { x: number; y: number }[];
  /** Engin temporaire qui se déplace vers les cases travaillées */
  activeWork?: ActiveWork | null;
  /** Troupeaux dehors : une entrée par étable dont les bêtes pâturent */
  grazing?: GrazingHerd[];
  /** Commandes livrées, posées dans la cour en attendant qu'on les rentre */
  supplies?: SupplyCrate[];
  /**
   * Rentrer une caisse d'un clic dessus.
   *
   * La cour est hors grille : une caisse n'a plus de case, donc le clic sur le
   * sol ne peut plus la trouver. C'est l'objet lui-même qu'on vise.
   */
  onCollectSupply?: (id: string) => void;
  /**
   * Un transport en cours, du stockage vers un bâtiment.
   *
   * C'est le pendant du rangement : distribuer une ration, c'est sortir du
   * fourrage du hangar et l'amener à l'étable. Le geste était instantané et
   * invisible — un chiffre changeait dans un panneau. Une caisse qui traverse
   * la cour dit la même chose, et la dit sur la ferme.
   */
  hauls?: { id: string; x: number; y: number; commodity: string }[];
  /** Caisse d'œufs / ballot de laine au pied du bâtiment */
  yardSignals?: YardSignal[];
  /** Tas de fumier à côté des bâtiments d'élevage */
  manurePiles?: ManurePile[];
  /** Personnages présents (propriétaire, prestataire en mission) */
  workers?: FieldWorker[];
  /**
   * Engins garés à la ferme.
   *
   * Ils ne sont plus posés sur une case : la cour de stationnement est hors de
   * la grille, à l'ouest de l'île. Une machine au hangar ou en plein travail
   * n'est pas dans cette liste.
   */
  parked?: ParkedMachine[];
  /**
   * Clic sur un engin de la cour.
   *
   * La cour est hors grille : viser le tracteur tombait dans le vide, et le
   * palier ne se lisait que dans une liste. C'est l'objet lui-même qu'on
   * ouvre, comme un bâtiment.
   */
  onParkedClick?: (id: string) => void;
  /** Places du garage — hangar compris. C'est elle que la cour dessine. */
  machineSlots?: number;
  weather?: string;
  /** Saison courante — elle règle la lumière de toute la scène. */
  season?: string;
  /** `frac` : où, dans la case, le geste est tombé (−½ à ½) — l'outil Berges vise un coin. */
  onCellClick: (x: number, y: number, mods: PointerMods, frac?: { fx: number; fy: number }) => void;
  onCellHover?: (cell: { x: number; y: number; fx?: number; fy?: number } | null) => void;
  /**
   * Clic droit sur une case — menu contextuel du jeu.
   *
   * Sans lui, le bouton droit tombait dans le même chemin que le gauche : il
   * déplaçait la caméra **et** laissait le menu contextuel du navigateur
   * s'ouvrir par-dessus la ferme.
   */
  onCellContext?: (cell: { x: number; y: number }, screen: { x: number; y: number }) => void;
  /**
   * ETA au champ : un doigt glisse et travaille, deux doigts cadrent.
   * Le clic sans glisser reste une sélection.
   */
  strokeWork?: boolean;
  /**
   * Chez soi : un doigt glisse et **sélectionne**, sans rien déclencher.
   *
   * Il fallait jusqu'ici toucher chaque case l'une après l'autre pour semer ou
   * moissonner un carré — vingt-quatre gestes pour une bande de blé. Le tracé
   * existait déjà, mais uniquement chez un voisin, où il travaille aussitôt.
   */
  strokeSelect?: boolean;
  /**
   * Le glissé dessine un rectangle plein, pas la trace du doigt.
   *
   * « Quand je glisse le doigt j'aimerais pouvoir faire aussi un carré, pas
   * juste des zigzags. » Une bande de blé se prend en deux coins ; la trace
   * libre oblige à repasser sur chaque case, et le moindre écart du doigt se
   * voit dans la sélection.
   */
  strokeRect?: boolean;
  /** Début d'un tracé : le parent retient la sélection à laquelle l'ajouter. */
  onStrokeStart?: (mods: PointerMods) => void;
  onStrokePreview?: (cells: { x: number; y: number }[], mods: PointerMods) => void;
  onWorkStroke?: (cells: { x: number; y: number }[]) => void;
  onStrokeSelect?: (cells: { x: number; y: number }[], mods: PointerMods) => void;
  /** Ce que le joueur a posé autour de sa ferme (`decor-joueur.ts`). */
  decorations?: readonly Decoration[];
  /**
   * Le mode décoration, s'il est ouvert. `article` : ce qu'on a en main (le
   * fantôme suit le pointeur) ; `deplace` : la décoration qu'on déplace ;
   * `selection` : celle qu'on a touchée, entourée d'un halo.
   */
  deco?: ModeDeco | null;
  /** Un clic pose l'article en main à cette place (repère du siège). */
  onDecoPoser?: (pose: { x: number; z: number; rot: number }) => void;
  /** Une décoration touchée (ou `null` : un clic dans le vide). */
  onDecoToucher?: (id: string | null) => void;
  /** Pourquoi le fantôme est rouge, ou `null` quand il a sa place. */
  onDecoRaison?: (raison: string | null) => void;
};

export type ModeDeco = {
  article: ArticleDeco | null;
  rot: number;
  teinte?: number;
  deplace: string | null;
  selection: string | null;
};

/* Ferme libre : le pré, la friche à acheter, la berge d'un étang. */
const FRICHE = 0xa3ad62;
const FRICHE_SOMBRE = 0x98a35a;
const BERGE = 0x8a7a55;
const FAUNE_VIDE: Partial<Faune> = {};
const CAMPAGNE_VIDE: CaseTerrain[] = [];
/** Hauteur des dalles, centrées à y=0 : le dessus est à TILE_TOP. */
const TILE_THICK = 0.18;
/**
 * Le plus grand côté, en cases, que le cadrage fait tenir à l'écran.
 *
 * Seize : la plus grande parcelle du cadastre. Au-delà, la caméra
 * reculerait dans la brume (voir `layout`).
 */
const COTE_CADRE_MAX = 16;
const TILE_TOP = TILE_THICK / 2;
/** Pneus légèrement dans la dalle : un contact pile au sommet laisse un
 *  interstice d'un pixel iso, et l'engin a l'air de flotter. */
const MACHINE_GROUND = TILE_TOP - 0.012;
/** L'altitude du sol de la campagne, sous l'île : routes et chemins y courent. */
const CAMPAGNE_Y = -0.46;

/**
 * Échelle commune du parc matériel : une seule valeur pour toutes les
 * machines, c'est ce qui préserve leurs tailles relatives. Une moissonneuse
 * déborde légitimement sur la case voisine, un tracteur non.
 */
const MACHINE_SCALE = 0.72;

/** Écart d'angle ramené dans ]−π, π] — sinon un passage par ±π braque à fond. */
function shortestAngle(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

/** Force de la houle sur les épis, par météo. */
function windFor(weather: string): number {
  if (weather === "STORM") return 1.7;
  if (weather === "RAIN") return 1.0;
  if (weather === "CLOUDY") return 0.75;
  if (weather === "SNOW") return 0.45;
  return 0.55;
}

/**
 * Teinte de sélection.
 *
 * C'était un vert (`0x5ee08a`) appliqué à 35 % sur une dalle… verte. Sur une
 * capture à huit cases sélectionnées, on distinguait à peine quatre losanges :
 * à la souris, sur un champ de cent quarante-quatre cases, le joueur ne savait
 * pas ce qu'il venait de sélectionner. L'or du logo tranche sur toutes les
 * teintes de sol du jeu — terre nue, culture jeune, culture mûre.
 */

const SELECT_GLOW = 0xffd24a;
/**
 * Les cases retenues se **soulèvent**.
 *
 * Une différence de couleur seule ne suffit ni à un daltonien, ni à un écran
 * mal réglé, ni à un joueur qui regarde ailleurs. Un relief se lit d'un coup
 * d'œil en vue isométrique, et il survit à n'importe quelle teinte de sol.
 */
const SELECT_LIFT = 0.08;
const HOVER = 0x53c5f5;
const PREVIEW_OK = 0x2fc46a;
const PREVIEW_BAD = 0xef4444;

const PULSE = 0xfff2b0;


/** Terre labourée : brune et grasse, celle qui attend la semence. */
/** Terre sèche et craquelée, laissée par une culture perdue. */

/**
 * État visuel d'une case, tel qu'il doit se lire d'un coup d'œil.
 *
 * La couleur seule ne suffisait pas : rien ne distinguait une terre labourée
 * d'un champ en chaumes, si bien qu'un joueur à qui l'on refusait un semis
 * « il faut labourer » ne pouvait pas voir quelles cases traiter. Chaque état
 * porte donc aussi un relief.
 */
type SoilLook = "PLOWED" | "STUBBLE" | "RESIDUE" | "DRY" | "WEEDS" | "PLAIN" | "STRAW" | "BALES";

function soilLook(c: IsoCell): SoilLook {
  if (c.fieldStage === "SPOILED") return "DRY";
  if ((c.baleCount ?? 0) > 0) return "BALES";
  if ((c.strawTons ?? 0) > 0) return "STRAW";
  if (c.hasStubble) return "STUBBLE";
  // Les résidus se lisent avant l'état « préparé », que le déchaumage et le
  // labour partagent : c'est le compteur de résidus qui les distingue, le
  // labour le remettant à zéro. Sans cet ordre, une terre déchaumée aurait
  // l'aspect d'un labour et le joueur croirait son sol remis à neuf.
  if ((c.residuePasses ?? 0) > 0) return "RESIDUE";
  if (c.fieldStage === "PREPARED") return "PLOWED";
  return "PLAIN";
}

const SOIL_COLORS: Record<SoilLook, number> = {
  // Les adventices ne repeignent pas la case : elles s'y ajoutent. La teinte
  // ne sert que si la table est consultée pour elles.
  WEEDS: SOIL,
  PLOWED: PLOWED_SOIL,
  STUBBLE: STUBBLE_SOIL,
  STRAW: PAILLE_SOIL,
  BALES: BOTTES_SOIL,
  RESIDUE: RESIDUE_SOIL,
  DRY: DRY_SOIL,
  PLAIN: SOIL,
};

/**
 * Labour en texture, pas en planches 3D.
 *
 * Quatre billons hauts comme la dalle se lisaient comme un ponton : trop
 * gros, trop peu, et ils enterraient les pneus des engins. Ici le sillon
 * est un grain répété, teinté par la couleur de la case.
 */
function makeFurrowMap(): THREE.CanvasTexture {
  const n = 128;
  const stripes = 16;
  const canvas = document.createElement("canvas");
  canvas.width = n;
  canvas.height = n;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#737373";
    ctx.fillRect(0, 0, n, n);
    const step = n / stripes;
    for (let i = 0; i < stripes; i++) {
      const y = i * step;
      ctx.fillStyle = "#3a3a3a";
      ctx.fillRect(0, y, n, step * 0.4);
      ctx.fillStyle = "#c4c4c4";
      ctx.fillRect(0, y + step * 0.36, n, step * 0.2);
      ctx.fillStyle = "#8d8d8d";
      ctx.fillRect(0, y + step * 0.58, n, step * 0.16);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function cropColor(c: IsoCell, sim?: IsoSim): number {
  if (c.kind !== "CROP") return SOIL_COLORS[soilLook(c)];
  const look = lookOf(c.crop);
  if (c.fieldStage === "SPOILED") return RIPENESS_COLORS.LOST;

  // La maturité **teinte** l'espèce, elle ne la remplace plus.
  //
  // Un champ mûr prenait `RIPENESS_COLORS[stage]` tel quel : la même couleur
  // pour les six cultures, quelle que soit la plante. Blé, orge et maïs
  // devenaient rigoureusement identiques au moment précis où le joueur a le
  // plus besoin de les distinguer — celui de récolter.
  //
  // Le stade dit maintenant l'**état** — à point, qui passe, gâté — en tirant
  // la couleur d'espèce vers la sienne, d'autant plus fort qu'on s'éloigne du
  // point idéal. À `PEAK`, la plante garde sa couleur ; perdue, elle vire au
  // gris-brun quelle qu'elle soit.
  const etat = sim?.sim.ripeness?.stage;
  const base = new THREE.Color(
    c.fieldStage === "READY" || sim?.sim.ready
      ? look.ready
      : new THREE.Color(look.grow)
          .lerp(new THREE.Color(look.ready), Math.min(1, sim?.sim.progress ?? 0.3))
          .getHex(),
  );
  if (!etat || etat === "PEAK") return base.getHex();
  const vers = { DECLINING: 0.4, POOR: 0.68, LOST: 0.9 }[etat] ?? 0;
  return base.lerp(new THREE.Color(RIPENESS_COLORS[etat]), vers).getHex();
}

/**
 * Le sol d'une case cultivée — assombri, jamais de la couleur de la plante.
 *
 * Un champ mûr était un aplat de la teinte de la culture : sur du colza, un
 * rectangle de jaune pur, et par-dessus des tiges du même jaune. Rien ne se
 * détachait de rien, et le champ ne ressemblait plus à un champ mais à une
 * case peinte.
 *
 * En vrai on voit le sol **entre** les rangs : une terre chaude et sombre.
 * Le sol tire donc vers cette terre, et la plante garde sa couleur franche.
 * L'écart entre les deux est ce qui donne du relief à un champ, et ce qui
 * fait qu'on le reconnaît comme tel.
 */

function cropGroundColor(c: IsoCell, sim?: IsoSim): number {
  const plante = new THREE.Color(cropColor(c, sim));
  // Plus la culture est haute, plus le sol se devine, moins il compte : la
  // part de terre monte avec la pousse.
  const pousse = Math.min(1, sim?.sim.progress ?? 0);
  const part = 0.34 + pousse * 0.22;
  return plante.lerp(new THREE.Color(TERRE_SOUS_RANG), part).getHex();
}


/**
 * La caisse d'une commande livrée.
 *
 * Une palette de bois, sanglée, avec un dessus de la couleur de la denrée :
 * on reconnaît de loin qu'il s'agit de paille plutôt que de grain, sans
 * étiquette accrochée sur la ferme.
 */
function makeSupplyCrate(couleur: number, appel?: { nom: string }): THREE.Group {
  const g = new THREE.Group();
  const bois = new THREE.MeshLambertMaterial({ color: 0x8a6234, flatShading: true });
  const sangle = new THREE.MeshLambertMaterial({ color: 0x4a3320, flatShading: true });
  const dessus = new THREE.MeshLambertMaterial({ color: couleur, flatShading: true });
  const palette = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 0.34), bois);
  palette.position.y = 0.025;
  palette.castShadow = true;
  g.add(palette);
  const charge = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.28), dessus);
  charge.position.y = 0.15;
  charge.castShadow = true;
  g.add(charge);
  for (const dx of [-0.1, 0.1]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.21, 0.29), sangle);
    s.position.set(dx, 0.15, 0);
    g.add(s);
  }
  if (appel) {
    /*
     * Une caisse à ranger réclame un geste.
     *
     * Posée au parking, elle mesurait 40 cm sur une case d'un mètre, avec un
     * balancement que personne ne remarquait : « c'est sympa mais pas facile
     * à cliquer ». Elle porte maintenant une flèche dorée qui rebondit et
     * clignote, le nom de ce qu'elle contient, et une cible de clic près de
     * quatre fois plus large qu'elle — invisible, mais le rayon la trouve.
     */
    const fleche = new THREE.Group();
    fleche.name = "caisse-fleche";
    const or = new THREE.MeshBasicMaterial({ color: 0xf2c230, transparent: true, depthTest: false });
    const pointe = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.46, 4), or);
    pointe.rotation.x = Math.PI; // pointe vers la caisse
    pointe.rotation.y = Math.PI / 4;
    const hampe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.36, 0.16), or);
    hampe.position.y = 0.4;
    fleche.add(pointe, hampe);
    fleche.renderOrder = 21;
    for (const m of fleche.children) m.renderOrder = 21;
    fleche.position.y = 0.72;
    g.add(fleche);
    const etiquette = makeTag(appel.nom);
    etiquette.name = "caisse-etiquette";
    etiquette.scale.multiplyScalar(1.7);
    etiquette.position.y = 1.75;
    g.add(etiquette);
    const cible = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 2.2, 1.5),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }),
    );
    cible.name = "caisse-cible";
    cible.position.y = 1;
    g.add(cible);
  }
  return g;
}

/** Retire l'appel d'une caisse — flèche, nom, cible — dès qu'on l'a touchée. */
function eteindreCaisse(caisse: THREE.Object3D): void {
  for (const nom of ["caisse-fleche", "caisse-etiquette", "caisse-cible"]) {
    const o = caisse.getObjectByName(nom);
    if (o) o.visible = false;
  }
  caisse.userData.eteinte = true;
}

/** La couleur du dessus d'une caisse, par denrée. */
const SUPPLY_COLORS: Record<string, number> = {
  STRAW: 0xe0c268,
  STRAW_BALE: 0xe0c268,
  HAY: 0xc9a94e,
  SILAGE: 0x6f8f3f,
  WHEAT: 0xdcae3f,
  BARLEY: 0xe6d49a,
  MAIZE: 0xe8c245,
  PEA: 0x8fbf5c,
  RAPE: 0xf2d429,
  MANURE: 0x6b4a2c,
};

/** Caisse d'œufs au pied du poulailler. */
function makeEggCrate(): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({ color: 0xc4a06a, flatShading: true });
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.16), wood);
  crate.position.y = 0.04;
  crate.castShadow = true;
  g.add(crate);
  const egg = new THREE.MeshLambertMaterial({ color: 0xf4efe4, flatShading: true });
  for (const [x, z] of [
    [-0.05, -0.03],
    [0.05, -0.03],
    [0, 0.03],
  ]) {
    const e = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.04), egg);
    e.position.set(x, 0.1, z);
    g.add(e);
  }
  return g;
}

/** Ballot de laine près de la bergerie. */
/**
 * Jauge de pousse : où en est ce carré de blé.
 *
 * Rien ne disait si une culture était à deux minutes ou à deux heures de la
 * moisson. La couleur de la tige et la sortie de l'épi le racontent, mais de
 * loin et sans échelle : on voit qu'elle mûrit, jamais qu'elle est « bientôt
 * prête ».
 *
 * Une jauge par **parcelle semée**, pas par case : cent quarante-quatre
 * jauges sur un champ seraient un grillage, et toutes diraient la même chose
 * — les cases semées ensemble mûrissent ensemble.
 *
 * **Dessinée sur une toile, pas assemblée en sprites.** Le premier jet
 * empilait trois rectangles — cadre, fond, remplissage — et donnait à
 * l'écran une dalle sombre surmontée d'une barre : trois blocs aux
 * proportions fausses, impossibles à accorder. Une toile donne des bouts
 * arrondis, une bordure d'un pixel et un rapport de forme qu'on maîtrise.
 * Elle se redessine quand le pourcentage bouge d'un point — une cinquantaine
 * de fois sur toute la pousse, pour une image de 128 × 18.
 */
type GrowthBar = {
  sprite: THREE.Sprite;
  /** Maturité, en millisecondes epoch. */
  readyAt: number;
  /** Durée totale de la pousse, déduite de la progression observée. */
  totalMs: number;
  /** Dernier pourcentage dessiné, pour ne pas repeindre à chaque image. */
  dernier: number;
  hauteurMonde: number;
};

const BAR_W = 128;
const BAR_H = 18;

function peindreJauge(canvas: HTMLCanvasElement, p: number): void {
  const c = canvas.getContext("2d")!;
  const r = BAR_H / 2;
  c.clearRect(0, 0, BAR_W, BAR_H);
  // Le rail : sombre et translucide, il tient la barre lisible sur un champ
  // doré comme sur une herbe verte.
  c.fillStyle = "rgba(18, 32, 26, 0.62)";
  c.beginPath();
  c.roundRect(0, 0, BAR_W, BAR_H, r);
  c.fill();
  c.strokeStyle = "rgba(255, 255, 255, 0.22)";
  c.lineWidth = 1;
  c.beginPath();
  c.roundRect(0.5, 0.5, BAR_W - 1, BAR_H - 1, r);
  c.stroke();
  const marge = 3;
  const plein = Math.max(BAR_H - marge * 2, (BAR_W - marge * 2) * p);
  const mur = p >= 0.999;
  c.fillStyle = mur ? "#f4c94e" : p > 0.75 ? "#cfd25c" : "#7cc36b";
  c.beginPath();
  c.roundRect(marge, marge, plein, BAR_H - marge * 2, (BAR_H - marge * 2) / 2);
  c.fill();
}

function makeGrowthBar(hauteurMonde: number): GrowthBar {
  const canvas = document.createElement("canvas");
  canvas.width = BAR_W;
  canvas.height = BAR_H;
  peindreJauge(canvas, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }),
  );
  sprite.renderOrder = 18;
  sprite.scale.set((BAR_W / BAR_H) * hauteurMonde, hauteurMonde, 1);
  sprite.userData.canvas = canvas;
  return { sprite, readyAt: 0, totalMs: 0, dernier: -1, hauteurMonde };
}

/**
 * Fait avancer une jauge, à l'instant présent.
 *
 * La progression se recalcule à partir de `readyAt` plutôt que de se recopier
 * du serveur : la scène ne se reconstruit qu'à chaque dixième de progression,
 * une jauge qui n'aurait que `progress` avancerait par à-coups de dix pour
 * cent.
 *
 * Le battement une fois mûre est le seul moment où la jauge réclame quelque
 * chose ; tant qu'elle pousse, elle se tait.
 */
function updateGrowthBar(bar: GrowthBar, now: number, t: number): void {
  const p =
    bar.totalMs > 0 ? Math.max(0, Math.min(1, 1 - (bar.readyAt - now) / bar.totalMs)) : 1;
  const pct = Math.round(p * 100);
  if (pct !== bar.dernier) {
    bar.dernier = pct;
    peindreJauge(bar.sprite.userData.canvas as HTMLCanvasElement, p);
    (bar.sprite.material.map as THREE.CanvasTexture).needsUpdate = true;
  }
  bar.sprite.material.opacity = p >= 0.999 ? 0.82 + 0.18 * Math.sin(t * 3.2) : 0.92;
}

/**
 * Une étiquette flottante, dessinée sur une toile.
 *
 * « Je comprends pas ce que c'est devant l'étable » : le tas de fumier, la
 * caisse d'œufs et le ballot de laine apparaissent sur la ferme sans un mot.
 * Ils ne sont pas cliquables — la vue ne sélectionne que des cases — donc
 * rien, nulle part, ne dit ce qu'ils sont. Un panneau, et la question ne se
 * pose plus.
 *
 * `sizeAttenuation: false` : l'étiquette garde la même taille à l'écran quel
 * que soit le zoom, comme un panneau d'interface et non comme un objet du
 * décor.
 */
function makeTag(texte: string): THREE.Sprite {
  const dpi = 2;
  const police = 30 * dpi;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  ctx.font = `700 ${police}px Signika, system-ui, sans-serif`;
  const largeur = Math.ceil(ctx.measureText(texte).width) + 26 * dpi;
  const hauteur = 46 * dpi;
  canvas.width = largeur;
  canvas.height = hauteur;
  const c = canvas.getContext("2d")!;
  c.font = `700 ${police}px Signika, system-ui, sans-serif`;
  c.textBaseline = "middle";
  const r = 12 * dpi;
  c.fillStyle = "rgba(28, 46, 38, 0.86)";
  c.beginPath();
  c.roundRect(0, 0, largeur, hauteur, r);
  c.fill();
  c.fillStyle = "#f4efe3";
  c.fillText(texte, 13 * dpi, hauteur / 2 + dpi);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }),
  );
  sprite.renderOrder = 20;
  sprite.scale.set((largeur / hauteur) * 0.34, 0.34, 1);
  return sprite;
}

/** Tas brun à côté de l'étable : il grossit avec la fosse. */
function makeManurePile(fill: number): THREE.Group {
  const g = new THREE.Group();
  const t = Math.max(0.15, Math.min(1, fill));
  const dung = new THREE.MeshLambertMaterial({ color: 0x5a3d24, flatShading: true });
  const dark = new THREE.MeshLambertMaterial({ color: 0x3d2918, flatShading: true });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.42 * t + 0.18, 0.1 + 0.16 * t, 0.36 * t + 0.16), dung);
  base.position.y = 0.05 + 0.08 * t;
  base.castShadow = true;
  g.add(base);
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.22 * t + 0.1, 0.08 + 0.1 * t, 0.2 * t + 0.08), dark);
  top.position.set(0.04, 0.14 + 0.14 * t, 0.02);
  g.add(top);
  return g;
}

function makeWoolBale(): THREE.Group {
  const g = new THREE.Group();
  const wool = new THREE.MeshLambertMaterial({ color: 0xf0ebe3, flatShading: true });
  const wrap = new THREE.MeshLambertMaterial({ color: 0x8a6b3a, flatShading: true });
  const bale = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.2), wool);
  bale.position.y = 0.09;
  bale.castShadow = true;
  g.add(bale);
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, 0.22), wrap);
  band.position.y = 0.09;
  g.add(band);
  return g;
}

/**
 * Rapport hauteur/largeur des illustrations : elles sont carrées, mais le
 * bâtiment n'occupe pas tout le cadre et déborde vers le haut.
 */
const BUILDING_ART_RATIO = 1;

/**
 * Textures et matériaux des illustrations, mutualisés pour la session.
 *
 * La carte affiche désormais les images dessinées plutôt que des volumes
 * reconstitués en boîtes : c'est la seule façon d'obtenir le rendu soigné que
 * l'illustration promet. Un même bâtiment revenant souvent sur une parcelle,
 * on ne recharge ni ne recompile rien.
 */
const artCache = new Map<string, THREE.MeshBasicMaterial>();
const artAnchorCache = new Map<string, number>();
const artAnchorWaiters = new Map<string, Array<(t: number) => void>>();
let artLoader: THREE.TextureLoader | null = null;

/**
 * Tant que l'image n'est pas lue, on suppose une dalle isométrique typique
 * (équateur vers 66 % du cadre) pour les bâtiments et engins. Un arbre, lui,
 * touche déjà le bas du fichier.
 */
function guessArtGround(url: string): number {
  if (url.includes("/buildings/") || url.includes("/vehicles/") || url.includes("/animals/")) {
    return 0.66;
  }
  return 1;
}

function artAnchor(url: string): number {
  return artAnchorCache.get(url) ?? guessArtGround(url);
}

function onArtAnchor(url: string, cb: (t: number) => void): void {
  const hit = artAnchorCache.get(url);
  if (hit != null) {
    cb(hit);
    return;
  }
  let list = artAnchorWaiters.get(url);
  if (!list) {
    list = [];
    artAnchorWaiters.set(url, list);
  }
  list.push(cb);
}

function setArtAnchor(url: string, t: number): void {
  artAnchorCache.set(url, t);
  const list = artAnchorWaiters.get(url);
  artAnchorWaiters.delete(url);
  list?.forEach((cb) => cb(t));
}

function measureTextureGround(image: TexImageSource, url = ""): number {
  const w = (image as { width?: number }).width;
  const h = (image as { height?: number }).height;
  if (!w || !h) return guessArtGround(url);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return guessArtGround(url);
  try {
    ctx.drawImage(image as CanvasImageSource, 0, 0);
    const { data } = ctx.getImageData(0, 0, w, h);
    return artGroundFraction(opaqueRowSpans(data, w, h), w);
  } catch {
    return guessArtGround(url);
  }
}

function isTexImageSource(image: unknown): image is TexImageSource {
  if (!image || typeof image !== "object") return false;
  return "width" in image && "height" in image;
}

function rememberArtGround(url: string, image: unknown): void {
  if (!isTexImageSource(image) || artAnchorCache.has(url)) return;
  setArtAnchor(url, measureTextureGround(image, url));
}

function artMaterial(url: string): THREE.MeshBasicMaterial {
  const hit = artCache.get(url);
  if (hit) {
    rememberArtGround(url, hit.map?.image);
    return hit;
  }
  artLoader ??= new THREE.TextureLoader();
  const tex = artLoader.load(url, (loaded) => {
    rememberArtGround(url, loaded.image);
  });
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    // Le seuil alpha découpe le cadre : le vide autour du dessin ne masque
    // pas les tuiles. On ignore le z-buffer — les cases d'emprise, plus
    // proches de la caméra, mangeaient sinon tout le panneau.
    alphaTest: 0.35,
    // Les tuiles d'emprise sont plus proches de la caméra que le panneau
    // une fois celui-ci abaissé : sans ça, le hangar disparaît et il ne
    // reste que la terre brune.
    depthWrite: false,
    depthTest: false,
    side: THREE.DoubleSide,
  });
  mat.userData.shared = true;
  artCache.set(url, mat);
  return mat;
}

/**
 * Panneau d'illustration planté au sol.
 *
 * Recadrer l'image sous la dalle dessinée faisait disparaître le bâtiment :
 * les tuiles d'emprise, plus proches de la caméra, mangeaient le reste. On
 * garde le dessin entier, on abaisse le rang d'ancrage, et on avance un peu
 * le panneau vers la caméra pour qu'il passe devant la terre.
 */
function makeArtBillboard(
  url: string,
  camera: THREE.Camera,
  x: number,
  y: number,
  z: number,
  spanX: number,
  spanY: number,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(spanX, spanY), artMaterial(url));
  mesh.name = "art";
  mesh.renderOrder = 3;
  const token = { live: true };
  mesh.userData.anchorToken = token;

  const plant = (t: number) => {
    if (!token.live) return;
    const ground = Math.min(1, Math.max(0.2, t));
    mesh.quaternion.copy(camera.quaternion);
    mesh.position.set(x, y, z);
    mesh.translateY(billboardLift(spanY, ground));
    mesh.translateZ(-0.2);
  };

  plant(artAnchor(url));
  if (!artAnchorCache.has(url)) onArtAnchor(url, plant);
  return mesh;
}

/**
 * Géométrie des hexagones du décor, taillée une fois pour toutes.
 *
 * Le tapis de fond en compte quatre-vingt-onze, tous identiques et de taille
 * fixe. En créer un par tuile à chaque montage — deux fois de suite sous
 * StrictMode — allongeait la construction de la scène pour rien.
 */
let groundHexGeo: THREE.CylinderGeometry | null = null;
function groundHexGeometry(): THREE.CylinderGeometry {
  groundHexGeo ??= markShared(new THREE.CylinderGeometry(1.05, 1.05, 0.12, 6));
  return groundHexGeo;
}

function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((o) => {
    const token = o.userData.anchorToken as { live?: boolean } | undefined;
    if (token) token.live = false;
    if (o instanceof THREE.Mesh) {
      if (!o.geometry.userData.shared) o.geometry.dispose();
      if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
      else (o.material as THREE.Material).dispose();
    }
    /**
     * Les étiquettes sont des sprites, pas des maillages.
     *
     * Chacune porte une `CanvasTexture` qui lui est propre, et le tas de
     * fumier se redessine à chaque changement de remplissage — c'est-à-dire
     * souvent. Sans ces deux lignes, une texture s'accumulerait sur la carte
     * graphique à chaque tick de la fosse.
     */
    if (o instanceof THREE.Sprite) {
      o.material.map?.dispose();
      o.material.dispose();
    }
  });
}

export function IsoFarmView({
  parcelId = "",
  controle,
  onEgare,
  voisinage,
  quartTrame,
  onVoisinClick,
  onOwnedCellClick,
  onLieuClick,
  homeParcelId,
  gridW,
  gridH,
  bornes = null,
  fricheDans = null,
  amenagements = [],
  floraison = 0,
  faune = FAUNE_VIDE,
  campagne = CAMPAGNE_VIDE,
  onCampagneBloquee,
  onCampagneEnfouie,
  construction = null,
  cells,
  buildings,
  cellSims,
  selected,
  hoverCell = null,
  previewBuilding = null,
  pulseCells = [],
  activeWork = null,
  grazing = [],
  yardSignals = [],
  supplies = [],
  onCollectSupply,
  hauls = [],
  manurePiles = [],
  workers = [],
  parked = [],
  onParkedClick,
  machineSlots = 0,
  weather = "CLEAR",
  season = "SUMMER",
  onCellClick,
  onCellHover,
  onCellContext,
  strokeWork = false,
  strokeSelect = false,
  strokeRect = false,
  onStrokeStart,
  onStrokePreview,
  onWorkStroke,
  onStrokeSelect,
  decorations,
  deco = null,
  onDecoPoser,
  onDecoToucher,
  onDecoRaison,
}: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const onClickRef = useRef(onCellClick);
  onClickRef.current = onCellClick;
  const onHoverRef = useRef(onCellHover);
  onHoverRef.current = onCellHover;
  const onContextRef = useRef(onCellContext);
  onContextRef.current = onCellContext;
  const strokeWorkRef = useRef(strokeWork);
  strokeWorkRef.current = strokeWork;
  const strokeSelectRef = useRef(strokeSelect);
  strokeSelectRef.current = strokeSelect;
  const strokeRectRef = useRef(strokeRect);
  strokeRectRef.current = strokeRect;
  const onStrokeStartRef = useRef(onStrokeStart);
  onStrokeStartRef.current = onStrokeStart;
  const onStrokePreviewRef = useRef(onStrokePreview);
  onStrokePreviewRef.current = onStrokePreview;
  const onWorkStrokeRef = useRef(onWorkStroke);
  onWorkStrokeRef.current = onWorkStroke;
  const onCollectSupplyRef = useRef(onCollectSupply);
  onCollectSupplyRef.current = onCollectSupply;
  const onStrokeSelectRef = useRef(onStrokeSelect);
  onStrokeSelectRef.current = onStrokeSelect;
  const decorationsRef = useRef(decorations);
  decorationsRef.current = decorations;
  const decoRef = useRef(deco);
  decoRef.current = deco;
  const onDecoPoserRef = useRef(onDecoPoser);
  onDecoPoserRef.current = onDecoPoser;
  const onDecoToucherRef = useRef(onDecoToucher);
  onDecoToucherRef.current = onDecoToucher;
  const onDecoRaisonRef = useRef(onDecoRaison);
  onDecoRaisonRef.current = onDecoRaison;
  /** Le décor du joueur, tenu par le grand effet de montage. */
  const decorJoueurRef = useRef<DecorJoueur | null>(null);
  const layoutRef = useRef<(() => void) | null>(null);
  /** Repeint la scène quand la saison tourne, sans la reconstruire. */
  const relightRef = useRef<((saison: string) => void) | null>(null);
  /*
   * Ramener la vue au-dessus de la parcelle, sans glisser.
   *
   * Le déplacement de la caméra vit dans la fermeture du grand effet de
   * montage, qui ne tourne qu'une fois : changer de parcelle remplaçait tout
   * le monde autour, mais laissait la vue exactement là où le joueur l'avait
   * tirée. Sur la nouvelle carte, ce même décalage tombe chez un voisin —
   * « on ne voit plus les mêmes parcelles », et la sienne est hors champ.
   *
   * Séparé de `recentrer()` — le bouton « Ma ferme » — qui glisse : glisser
   * suppose qu'on revient d'un endroit qu'on a choisi, et ici on n'y est
   * jamais allé. On y est déjà.
   */
  const recadrerRef = useRef<(() => void) | null>(null);
  /*
   * Le recentrage se commande de l'extérieur.
   *
   * Le bouton a d'abord vécu dans la vue elle-même. Mesuré en jeu : posé en
   * bas à gauche il tombait sous le rail d'outils, en bas à droite sous le
   * rail de panneaux — les deux recouvrent la toile sur écran large et
   * interceptent le pointeur. Il vit donc là où vit déjà le bouton du
   * calendrier, dans la coquille, qui sait se placer.
   *
   * L'état « la vue s'est éloignée » vient de la boucle d'image, d'où le
   * miroir en `ref` : sans lui on demanderait un rendu React soixante fois
   * par seconde pour un booléen qui ne change qu'aux bouts du geste.
   */
  const egareRef = useRef(false);
  const onEgareRef = useRef(onEgare);
  onEgareRef.current = onEgare;
  /*
   * Le grand effet de montage ne dépend de rien : il ne tourne qu'une fois, et
   * `layout()` vit dans sa fermeture. Une propriété lue directement y serait
   * donc figée à sa valeur du premier rendu — la campagne resterait à jamais
   * celle du damier de décor, quoi que la route réponde ensuite.
   */
  const voisinageRef = useRef(voisinage);
  voisinageRef.current = voisinage;
  const quartTrameRef = useRef(quartTrame);
  quartTrameRef.current = quartTrame;
  const parcelIdRef = useRef(parcelId);
  parcelIdRef.current = parcelId;
  const onVoisinRef = useRef(onVoisinClick);
  onVoisinRef.current = onVoisinClick;
  const onLieuRef = useRef(onLieuClick);
  onLieuRef.current = onLieuClick;
  const onOwnedCellRef = useRef(onOwnedCellClick);
  onOwnedCellRef.current = onOwnedCellClick;
  const homeRef = useRef(homeParcelId);
  homeRef.current = homeParcelId;
  const onParkedRef = useRef(onParkedClick);
  onParkedRef.current = onParkedClick;
  const seasonAppliedRef = useRef<string | null>(null);
  const weatherRef = useRef(weather);
  weatherRef.current = weather;
  const seasonRef = useRef(season);
  seasonRef.current = season;

  /**
   * Rejoue le barème quand la saison tourne.
   *
   * La scène 3D est construite une seule fois ; sans cet effet, le grain de
   * lumière resterait celui du jour où l'on est arrivé, et le passage de
   * l'automne à l'hiver ne se verrait que dans le ciel CSS derrière.
   */
  useEffect(() => {
    if (seasonAppliedRef.current === season) return;
    relightRef.current?.(season);
    seasonAppliedRef.current = season;
  }, [season]);

  /*
   * Un chantier n'appartient qu'à sa parcelle.
   *
   * Les coordonnées de `cells` sont relatives au champ : sans ce filtre, un
   * labour lancé sur « Pré du Moulin » se rejouait à l'identique sur « Mas
   * d'Orme » dès qu'on y basculait — même tracteur, mêmes cases, mauvais
   * terrain. Le joueur voyait sa parcelle se retourner sous ses yeux, cultures
   * comprises, alors que le serveur n'y touchait pas. Rien n'était perdu, mais
   * rien ne le disait non plus, et c'est la panique légitime que ça provoque
   * qui coûte cher.
   */
  const chantierIci = activeWork && activeWork.parcelId === parcelId ? activeWork : null;

  const dataRef = useRef({
    cells,
    buildings,
    cellSims,
    supplies,
    hauls,
    selected,
    hoverCell,
    previewBuilding,
    pulseCells,
    activeWork: chantierIci,
    grazing,
    yardSignals,
    manurePiles,
    workers,
    parked,
    machineSlots,
    gridW,
    gridH,
    bornes,
    fricheDans,
    amenagements,
    floraison,
    faune,
    campagne,
    construction,
  });
  const onCampagneBloqueeRef = useRef(onCampagneBloquee);
  onCampagneBloqueeRef.current = onCampagneBloquee;
  const onCampagneEnfouieRef = useRef(onCampagneEnfouie);
  onCampagneEnfouieRef.current = onCampagneEnfouie;
  dataRef.current = {
    cells,
    buildings,
    cellSims,
    selected,
    hoverCell,
    previewBuilding,
    pulseCells,
    activeWork: chantierIci,
    grazing,
    yardSignals,
    supplies,
    hauls,
    manurePiles,
    workers,
    parked,
    machineSlots,
    gridW,
    gridH,
    bornes,
    fricheDans,
    amenagements,
    floraison,
    faune,
    campagne,
    construction,
  };

  const pulseStartRef = useRef(0);
  const workStartRef = useRef(0);
  const prevPulseKey = useRef("");
  const prevWorkKey = useRef("");

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const el = mount;

    const scene = new THREE.Scene();
    // Ciel de plein jour : la ferme doit rester lisible par tous les temps.
    const skyFor = (w: string) => {
      if (w === "STORM") return 0x8a9bb0;
      if (w === "RAIN") return 0xa4b8c8;
      if (w === "CLOUDY") return 0xc2d4e0;
      if (w === "SNOW") return 0xdce8f2;
      return 0xbfe4f5;
    };
    /**
     * Le ciel n'appartient plus à la scène 3D.
     *
     * Elle peignait son propre fond opaque — une couleur par temps qu'il
     * fait — ce qui masquait tout ce qu'on pouvait mettre derrière. Le décor
     * saisonnier (`ui/SeasonSky`) vit maintenant sous le canevas, en CSS : il
     * change avec la saison, il fait passer les nuages, et il ne coûte rien à
     * la carte graphique, déjà occupée par la ferme.
     *
     * Le brouillard, lui, reste : c'est lui qui fond le bord de la parcelle
     * dans le lointain, et il prend la teinte du ciel du moment pour que la
     * jointure ne se voie pas.
     */
    scene.background = null;
    /*
     * La brume porte sur un monde, plus sur une île.
     *
     * Réglée de 34 à 66, elle avalait tout ce qui dépassait la haie — donc la
     * campagne entière. Les bornes suivent les distances mesurées depuis la
     * caméra : les parcelles voisines tombent entre 39 et 50 unités, la
     * lisière vers 45. Rien ne se voile avant les voisins, et la lisière
     * reste nette — c'est elle qui fait la ligne d'horizon, et un horizon
     * délavé ne tient pas le haut du cadre. Ce qui s'étend derrière, jusqu'à
     * cent cinquante unités, se dissout au contraire complètement : ce sol-là
     * n'est là que pour n'avoir jamais de bord visible au dézoom.
     */
    scene.fog = new THREE.Fog(skyFor(weatherRef.current), 46, 92);

    let quality = initialQuality();
    const renderer = new THREE.WebGLRenderer({ antialias: quality.antialias, alpha: true });
    // Le contexte n'existe qu'une fois le rendu construit : c'est le premier
    // moment où l'on peut savoir qui rasterise, et le seul sans allouer de
    // contexte supplémentaire.
    quality = qualityForContext(renderer.getContext()) ?? quality;
    // Transparent : ce qui n'est pas la ferme laisse voir le ciel saisonnier.
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(quality.pixelRatio);
    renderer.shadowMap.enabled = quality.shadows;
    // PCFSoftShadowMap est déprécié depuis r185 : le renderer le remplace de
    // toute façon par PCFShadowMap en émettant un avertissement.
    renderer.shadowMap.type = THREE.PCFShadowMap;
    /*
     * Les ombres se recalculent une image sur trois.
     *
     * La passe d'ombres redessine toute la scène — toutes les parcelles, tous
     * les bâtiments — à chaque image : elle doublait le coût d'une image. Le
     * soleil est fixe, la carte d'ombres ne dépend donc pas de la caméra ;
     * seuls les engins et les bêtes qui bougent la font changer, et vingt
     * mises à jour par seconde suffisent à leurs ombres.
     */
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    let imageOmbre = 0;
    el.appendChild(renderer.domElement);

    const plowedMap = makeFurrowMap();
    plowedMap.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    /*
     * Les plans de coupe portent sur un pays, plus sur une île.
     *
     * Avec un plan lointain à cent et une caméra posée à une trentaine
     * d'unités de la ferme, la campagne se faisait couper net : le sol, qui
     * s'étend à soixante-douze unités, passait **derrière** la caméra du côté
     * du spectateur, et dépassait les cent unités de l'autre. Le paysage
     * s'arrêtait en plein cadre, sur une ligne droite.
     *
     * Le plan proche est donc **négatif**. Une projection orthographique le
     * permet, et c'est ce qu'il fallait : reculer la caméra aurait marché
     * aussi — l'échelle n'y dépend pas de la distance — mais le brouillard,
     * lui, se mesure depuis elle. Reculée de deux cents unités, la caméra
     * noyait le monde entier dans la brume ; l'écran devenait une nappe grise.
     * Le plan proche négatif ne déplace rien.
     */
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -400, 600);
    camera.position.set(18, 16, 18);
    camera.lookAt(0, 0, 0);

    const hemi = new THREE.HemisphereLight(0xffffff, 0x9ab87e, 1.25);
    scene.add(hemi);
    const ambient = new THREE.AmbientLight(0xfff6e4, 0.65);
    scene.add(ambient);
    const sun = new THREE.DirectionalLight(0xfff2d4, 1.55);
    sun.position.set(14, 24, 10);
    sun.castShadow = quality.shadows;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.bias = -0.0006;
    scene.add(sun);
    const bounce = new THREE.DirectionalLight(0xbfe0c8, 0.4);
    bounce.position.set(-10, 6, -8);
    scene.add(bounce);

    /*
     * L'ambiance du moment : l'heure du jeu, la saison et la météo en une
     * lumière (voir `ambiance.ts`). Le soleil se lève à gauche, se couche à
     * droite, rougit au ras de l'horizon ; la lune prend le relais la nuit.
     * Recalculée quatre fois par seconde — l'heure avance lentement — et
     * appliquée à chaque image, éclair d'orage compris.
     */
    let ambianceDuMoment: Ambiance | null = null;
    let ambianceCalculee = -1;
    const calculerAmbiance = (saison: string): Ambiance => {
      const s = saisonCourante(saison);
      return ambiance(heureCourante(s), s, meteoCourante(weatherRef.current));
    };
    const lumieres = { hemi, ambient, sun, bounce };
    const appliquer = (a: Ambiance, eclair = 0) =>
      appliquerAmbiance(lumieres, a, eclair, scene.fog instanceof THREE.Fog ? scene.fog : null);
    const eclairerPour = (saison: string) => {
      ambianceDuMoment = calculerAmbiance(saison);
      appliquer(ambianceDuMoment);
    };
    // Pluie, éclaboussures, neige et éclairs, dans la scène (voir `meteo3d.ts`).
    const meteo3d = creerMeteo3d({ pixelRatio: quality.pixelRatio, sobre: !quality.shadows });
    scene.add(meteo3d.objet);
    const centreMeteo = new THREE.Vector3();
    // Les fenêtres et les lampes suivent l'heure. Une traversée par seconde :
    // un bâtiment reconstruit en pleine nuit s'allume aussitôt.
    let lampesVerifiees = -1;
    eclairerPour(seasonRef.current);
    seasonAppliedRef.current = seasonRef.current;
    relightRef.current = eclairerPour;

    /*
     * Le sol de la campagne remplace le damier hexagonal.
     *
     * Ce damier faisait vingt-cinq unités de large et se cachait entièrement
     * **sous** la dalle de la ferme : il ne se voyait nulle part, et la
     * parcelle donnait l'impression de flotter dans le ciel. Ce qui l'entoure
     * maintenant est un damier de parcelles voisines, à la taille de la
     * sienne, sur un sol plat qui s'arrête sur une lisière. Voir
     * `countryside`.
     */
    const campagneGroup = new THREE.Group();
    scene.add(campagneGroup);
    // Ce que le joueur a posé, sur le sol de la campagne.
    const decorJoueur = new DecorJoueur(quality.shadows, CAMPAGNE_Y);
    scene.add(decorJoueur.group);
    decorJoueurRef.current = decorJoueur;
    let campagne: Campagne | null = null;
    /** Oiseaux, passants, ombres de nuages : voir `vie-campagne`. */
    let vie: VieCampagne | null = null;
    /** L'heure de scène de la dernière image, pour dater une envolée au clic. */
    let tScene = 0;
    let campagneCle = "";
    /** Les parcelles du voisinage précédent, et celles qui étaient déjà au joueur. */
    let dejaVus: Set<string> | null = null;
    let dejaMiens = new Set<string>();
    /**
     * Le repère de la ferme : orientation de la carte et place du siège.
     *
     * Tout ce qui appartient à la **ferme** et non à une parcelle — la cour,
     * son chemin d'accès, l'orientation du paysage — se calcule autour du
     * siège, quelle que soit la parcelle active. Passer d'une de ses parcelles
     * à l'autre n'est alors qu'une translation : rien ne tourne, rien ne
     * change de place, la vue compense le déplacement d'origine.
     *
     * Quand le siège est la parcelle active — le cas de presque toutes les
     * parties —, tout vaut zéro et le paysage est exactement celui d'avant.
     */
    let repere: { quart: 0 | 1 | 2 | 3; mx: number; mz: number } = { quart: 0, mx: 0, mz: 0 };
    /**
     * Le pas de la trame, le même que celui du plan de campagne.
     *
     * Taillé pour le plus grand lot du catalogue, il ne dépend pas de la
     * parcelle active : passer d'une 12×12 à une 16×16 de sa ferme ne fait
     * rien glisser. Une fonction et non une constante : `step` n'est déclaré
     * que plus bas.
     */
    const pasTrame = (): number => Math.max(PAS_TRAME_CASES * step, coteDeGrille(COTE_MAX, COTE_MAX, step) + LARGEUR_CHEMIN);
    /** Les dimensions du siège, là où est la cour — pas forcément la parcelle active. */
    function tailleSiege(gw: number, gh: number): { gw: number; gh: number } {
      const siege = voisinageRef.current?.find((v) => v.id === homeRef.current);
      /*
       * La grille d'origine du siège, pas le rectangle de son île : réuni à
       * sa voisine, il s'étend d'une case de trame, et la route — calée sous
       * sa cour — sauterait d'un couloir avec lui.
       */
      if (siege?.id === parcelIdRef.current && dataRef.current.gridW && dataRef.current.gridH) {
        return { gw: dataRef.current.gridW, gh: dataRef.current.gridH };
      }
      if (!siege?.gridW || !siege.gridH || siege.id === parcelIdRef.current) return { gw, gh };
      return { gw: siege.gridW, gh: siege.gridH };
    }
    function calculerRepere(): void {
      const voisins = voisinageRef.current ?? [];
      if (!voisins.length) {
        repere = { quart: 0, mx: 0, mz: 0 };
        return;
      }
      const maison = voisins.find((v) => v.id === homeRef.current);
      if (!maison) {
        repere = { quart: quartTrameRef.current ?? orientationTrame(voisins), mx: 0, mz: 0 };
        return;
      }
      const autourDuSiege = voisins.map((v) => ({
        ...v,
        col: v.col - maison.col,
        rang: v.rang - maison.rang,
      }));
      const quart = quartTrameRef.current ?? orientationTrame(autourDuSiege);
      const pas = pasTrame();
      const t = tourner(maison, quart);
      repere = { quart, mx: t.col * pas, mz: t.rang * pas };
    }

    const world = new THREE.Group();
    scene.add(world);

    const cellMeshes = new Map<string, THREE.Mesh>();
    /* Les dalles en instances, et ce que la ferme libre pose au sol. */
    const dalles = creerDalles(plowedMap);
    world.add(dalles.object);
    const domaine3d = creerDomaine3d({ shadows: quality.shadows });
    world.add(domaine3d.group);
    /* La campagne façonnée : même moteur, posé au niveau du sol de la
       campagne — son dessus de case y tombe pile. */
    const campagne3d = creerDomaine3d({ shadows: quality.shadows, campagne: true });
    campagne3d.group.position.y = CAMPAGNE_Y - TILE_TOP;
    world.add(campagne3d.group);
    let altitudesCampagne = new Map<string, number>();
    const altitudeCampagne = (x: number, y: number) => altitudesCampagne.get(key(x, y)) ?? 0;
    /** Les cases de campagne en occupants : le décor tiré au sort leur laisse la place. */
    const occupantsCampagne = (): Occupant[] =>
      (dataRef.current.campagne ?? []).map((c) => {
        const { px, pz } = cellWorldPos(c.x, c.y);
        return { id: `camp-${c.x},${c.y}`, genre: "parcelle", forme: { type: "boite", x: px, z: pz, w: step, d: step } };
      });
    /** Les cases de friche : visibles, mais qu'on ne vise qu'en construction. */
    const fricheCles = new Set<string>();
    let constructionMontee: EtatConstruction | null | undefined;
    // Le champ entier tient dans un seul maillage instancié : les brins y
    // ondulent au vent et s'y couchent au passage de la moissonneuse.
    // Sur une machine qui peine, on éclaircit le semis plutôt que d'appauvrir
    // la forme du brin : un champ moins dru reste un champ, un champ en
    // bâtonnets n'en est plus un.
    // Le budget de brins tient l'image légère quand toutes les parcelles sont
    // semées : 4 500 brins au plus, 2 500 en sobre. Plus bas, le colza perdait
    // visiblement ses fleurs (comparé à l'écran, avant et après).
    const cropField = createCropField(400, quality.shadows ? 1 : 0.62, quality.shadows ? 4500 : 2500);
    world.add(cropField.object);
    /**
     * Matériaux de culture indexés par couleur. Les cases ne prennent qu'une
     * poignée de teintes — les stades de maturité — alors qu'on en créait un
     * par case, avec le coût d'allocation et de compilation associé.
     */
    const cropMats = new Map<number, THREE.MeshLambertMaterial>();
    function cropMaterial(color: number): THREE.MeshLambertMaterial {
      let mat = cropMats.get(color);
      if (!mat) {
        mat = new THREE.MeshLambertMaterial({ color, flatShading: true });
        cropMats.set(color, mat);
      }
      return mat;
    }
    /** Engins garés au parc — moteur coupé, roues immobiles */
    const vehicleRigs = new Map<string, MachineRig>();
    const buildingGroup = new THREE.Group();
    world.add(buildingGroup);
    /** Bâtiments montés : leurs vantaux et extracteurs sont animés à chaque image */
    const buildingRigs: { rig: BuildingRig; id: string; type: BuildingType }[] = [];

    const workGroup = new THREE.Group();
    world.add(workGroup);
    let workRig: MachineRig | null = null;
    /**
     * L'engin qui regagne sa place, une fois le chantier fini.
     *
     * Il survit au chantier — voir `rentrerAuGarage` — donc il ne peut pas
     * rester accroché à `workRig`, que la disparition du chantier efface.
     */
    /**
     * L'engin en route vers son chantier, avant le premier sillon.
     *
     * Symétrique de `retour`, et pour la même raison : un attelage ne se
     * matérialise pas au milieu d'un champ. Il garde le `workRig` du travail
     * qui suit — c'est le même engin, il ne change pas de mains — et la
     * boucle de travail attend qu'il soit arrivé.
     */
    let arrivee: {
      chemin: { x: number; z: number; y: number }[];
      debut: number;
      fin: number;
      distance: number;
    } | null = null;
    let retour: {
      rig: MachineRig;
      chemin: { x: number; z: number; y: number }[];
      debut: number;
      distance: number;
      /** La place visée — celle dont la cour ne doit pas encore dessiner l'engin. */
      cible: number;
    } | null = null;
    /**
     * Les engins de la cour, dans l'ordre des places.
     *
     * Le serveur rend l'attelage dès que le client réclame son travail : la
     * cour se redessine donc avec l'engin **déjà garé**, alors qu'à l'écran il
     * traverse encore le champ. Sans cette liste pour le masquer le temps du
     * trajet, le joueur verrait la même machine à deux endroits.
     */
    let parkedSlotGroups: THREE.Object3D[] = [];
    /**
     * Durée du retour au garage, en secondes.
     *
     * 2,8 s traversaient la cour à une vitesse qu'aucun tracteur ne tient :
     * « au retour il repart beaucoup trop vite ». Un engin qui rentre roule
     * moins vite qu'il ne travaille, pas plus.
     */
    const RETOUR_S = 6.5;
    /** Distance cumulée du chantier — elle entraîne roues, disques, rabatteur */
    let workTravelled = 0;
    let workHeading: number | null = null;
    let lastWorkPos: { x: number; z: number } | null = null;
    /** Cases à parcourir, ordonnées en va-et-vient rang par rang. */
    let workPath: { x: number; y: number }[] = [];

    /*
     * Ce que l'engin soulève et projette.
     *
     * `rich` dimensionne les bassins : une machine modeste en garde moins.
     * Mais c'est `quality.sprays` qui décide si les gerbes **existent**, et
     * les deux ne se confondent plus. Elles étaient jusqu'ici accrochées aux
     * ombres, et disparaissaient donc au premier déclassement automatique —
     * signalé en jouant : « il n'y a plus les petits trucs de terre ».
     */
    const rich = quality.shadows;
    const projections = quality.sprays;
    const workDust = createDustTrail(rich ? 10 : 6);
    const workSmoke = createExhaustSmoke(rich ? 14 : 8);
    workGroup.add(workDust.object, workSmoke.object);
    const exhaustPoint = new THREE.Vector3();
    const anchorPoint = new THREE.Vector3();
    let emitClock = 0;

    const grainSpray = createSpray({ count: rich ? 70 : 34, color: 0xe8c65c, size: 0.028, life: 0.75 });
    const soilSpray = createSpray({ count: rich ? 60 : 30, color: 0x8a6141, size: 0.038, life: 0.85 });
    const fertSpray = createSpray({
      count: rich ? 90 : 40,
      color: 0xe6e0cd,
      size: 0.022,
      life: 0.7,
      gravity: 5,
    });
    workGroup.add(grainSpray.object, soilSpray.object, fertSpray.object);

    // La cheminée de la ferme fume : le seul signe de vie d'un bâtiment.
    const chimneySmoke = createExhaustSmoke(8);
    world.add(chimneySmoke.object);
    let chimneyPos: THREE.Vector3 | null = null;

    // Les engins sont en matières PBR : sans environnement, leur peinture
    // vernie et leur chrome rendraient comme de la peinture mate.
    const releaseEnvironment = rich ? attachStudioEnvironment(renderer, scene, 0.3) : () => {};

    const previewGroup = new THREE.Group();
    world.add(previewGroup);
    let prevPreviewKey = "";

    // Bêtes au pré : chaque vache garde sa propre trajectoire, sinon le
    // troupeau se déplace comme un bloc et l'illusion tombe.
    const grazeGroup = new THREE.Group();
    world.add(grazeGroup);
    let grazeIdKey = "";
    let grazeOutKey = "";
    let troupeauxVus: unknown = null;
    const clesTroupeaux = { id: "", out: "" };
    const cowWalkers: {
      mesh: THREE.Group;
      /** Place à l'intérieur du bâtiment : la bête y est masquée */
      stall: THREE.Vector3;
      /** Le seuil, franchi à l'aller comme au retour */
      gate: THREE.Vector3;
      /** Place dehors : le pré s'il existe, sinon la cour du bâtiment */
      paddock: THREE.Vector3;
      walkFrom: THREE.Vector3;
      walkTo: THREE.Vector3;
      walkT0: number;
      walkDur: number;
      wander: number;
      kind: string;
      buildingId: string;
      wantOut: boolean;
      /** Distance parcourue, dans le repère du modèle : elle règle la foulée */
      dist: number;
      last: THREE.Vector3;
      scale: number;
      /** Cette bête-là se couche quand le troupeau rentre */
      rests: boolean;
    }[] = [];
    const pickupGroup = new THREE.Group();
    world.add(pickupGroup);
    let pickupKey = "";

    /** Les jauges de pousse, une par parcelle semée. */
    const growthGroup = new THREE.Group();
    world.add(growthGroup);
    let growthBars: GrowthBar[] = [];

    /**
     * Les caisses livrées, et celles qu'on est en train de rentrer.
     *
     * Le rangement n'est pas piloté par une propriété : c'est la **disparition**
     * de la caisse de la liste qui le déclenche. L'application retire la
     * commande dès le toucher, sans attendre le serveur ; la vue voit qu'une
     * caisse qu'elle affichait n'est plus là et joue son vol vers le bâtiment
     * qui la stocke. Un geste, une conséquence, aucun état à synchroniser.
     */
    const supplyGroup = new THREE.Group();
    world.add(supplyGroup);
    /**
     * Vers quoi une caisse s'envole quand on la range.
     *
     * Le bâtiment de stockage le plus proche — un silo, un hangar, une grange.
     * À défaut, la caisse monte et disparaît sur place : mieux vaut un
     * escamotage franc qu'un vol vers un point arbitraire du terrain.
     */
    const storagePoint = (depuis: THREE.Vector3): THREE.Vector3 => {
      // Les types réels : « GRAIN_SILO » et « BARN » n'existent pas, et le vol
      // ne trouvait qu'un hangar ou la maison.
      const rangeurs = new Set(["SILO", "HAY_BARN", "MACHINE_SHED", "FARMHOUSE", "CATTLE_BARN"]);
      let best: THREE.Vector3 | null = null;
      let d2 = Infinity;
      for (const b of dataRef.current.buildings ?? []) {
        if (!rangeurs.has(b.type)) continue;
        const def = BUILDING_DEFS[b.type];
        const p = new THREE.Vector3(
          ox + (b.originX + def.w / 2) * step,
          0.3,
          oz + (b.originY + def.h / 2) * step,
        );
        const dd = p.distanceToSquared(depuis);
        if (dd < d2) { d2 = dd; best = p; }
      }
      return best ?? depuis.clone().setY(depuis.y + 1.2);
    };
    const crates = new Map<string, THREE.Group>();
    /** Transports déjà lancés : un signal ne doit partir qu'une fois. */
    const partis = new Set<string>();
    type Vol = { mesh: THREE.Group; from: THREE.Vector3; to: THREE.Vector3; t0: number };
    let vols: Vol[] = [];

    /*
     * Le convoi qui rentre une caisse.
     *
     * « Le tracteur qui vient chercher le fait pas parfaitement. » Il
     * empruntait le moteur des chantiers : la place de la caisse, lue comme
     * une case du champ, le faisait partir d'un coin du champ ; son trajet
     * était trié en allers-retours comme un labour ; et la caisse s'envolait
     * seule vers le silo pendant qu'il arrivait — deux animations qui ne se
     * parlaient pas.
     *
     * Le convoi est maintenant une seule histoire, en coordonnées du monde :
     * l'attelage quitte sa place, longe l'allée, s'arrête remorque contre la
     * caisse, la charge, passe le portail, se range devant le bâtiment qui
     * stocke, décharge, et rentre en reculant dans sa place.
     */
    type PointConvoi = { x: number; z: number; y: number; recul?: boolean };
    type EtapeConvoi =
      | { genre: "route"; pts: PointConvoi[]; longueurs: number[]; total: number; duree: number }
      | { genre: "charge" | "decharge"; duree: number };
    type Convoi = {
      rig: MachineRig;
      caisse: THREE.Group;
      echelle: number;
      etapes: EtapeConvoi[];
      rang: number;
      debut: number;
      cap: number;
      distance: number;
      /** La caisse est-elle sur la remorque ? */
      chargee: boolean;
      depart: THREE.Vector3;
      rangement: THREE.Vector3 | null;
    };
    const convois: Convoi[] = [];
    const VITESSE_CONVOI = 2.4;
    const routeConvoi = (pts: PointConvoi[]): EtapeConvoi => {
      const longueurs: number[] = [];
      let total = 0;
      for (let i = 1; i < pts.length; i++) {
        const l = Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.z - pts[i - 1]!.z);
        longueurs.push(l);
        total += l;
      }
      return { genre: "route", pts, longueurs, total, duree: Math.max(0.6, total / VITESSE_CONVOI + 0.5) };
    };
    /** Où se range ce que contient la caisse : le fourrage au hangar, le grain au silo. */
    const batimentPour = (commodite: string) => {
      const fourrage =
        commodite === "HAY" || commodite === "STRAW" || commodite === "STRAW_BALE" || commodite === "SILAGE";
      const prefere = fourrage
        ? ["HAY_BARN", "BUNKER_SILO", "CATTLE_BARN", "SHEEPFOLD", "MACHINE_SHED", "FARMHOUSE", "SILO"]
        : ["SILO", "HAY_BARN", "MACHINE_SHED", "FARMHOUSE", "CATTLE_BARN"];
      const bs = dataRef.current.buildings ?? [];
      for (const type of prefere) {
        const b = bs.find((x) => x.type === type);
        if (b) return { b, def: BUILDING_DEFS[b.type] };
      }
      return null;
    };
    function lancerConvoi(caisse: THREE.Group, commodite: string, t: number): boolean {
      if (!parkingSlots.length) return false;
      const place = parkingSlots[Math.min(dataRef.current.parked.length, parkingSlots.length - 1)];
      if (!place) return false;
      const rig = createMachineRig("TRACTOR", { shadows: quality.shadows });
      hitchTrailer(rig, commodite, { vide: true });
      const echelle = MACHINE_SCALE * machineMeshScale(asTier(1));
      rig.group.scale.setScalar(echelle);
      rig.group.position.set(place.x, yardDeck, place.z);
      rig.group.rotation.y = parkingHeading;
      workGroup.add(rig.group);
      // L'allée longe le bord du parc côté champ ; la remorque traîne derrière
      // le tracteur, d'où l'arrêt un peu au-delà de la caisse.
      const allee = courBoite.x + courBoite.w / 2 - 0.25;
      const recul = 0.62;
      const c = caisse.position;
      const arret = { x: allee, z: c.z - recul, y: yardDeck };
      const aller: PointConvoi[] = [
        { x: place.x, z: place.z, y: yardDeck },
        { x: allee, z: place.z, y: yardDeck },
        arret,
      ];
      const cible = batimentPour(commodite);
      const etapes: EtapeConvoi[] = [routeConvoi(aller), { genre: "charge", duree: 0.9 }];
      let rangement: THREE.Vector3 | null = null;
      // Le portail est derrière lui s'il s'est arrêté plus loin : il y recule.
      const sortie = { x: allee, z: parkingGateZ, y: yardDeck, recul: parkingGateZ > arret.z };
      const retourPlace: PointConvoi[] = [
        { x: allee, z: place.z, y: yardDeck },
        { x: place.x, z: place.z, y: yardDeck, recul: true },
      ];
      if (cible) {
        const cx = ox + (cible.b.originX + cible.def.w / 2) * step;
        const devant = oz + (cible.b.originY + cible.def.h) * step + 0.55 * step;
        rangement = new THREE.Vector3(cx, 0.3, oz + (cible.b.originY + cible.def.h / 2) * step);
        const porte = { x: courBoite.x + courBoite.w / 2 + 0.9, z: parkingGateZ, y: MACHINE_GROUND };
        etapes.push(
          routeConvoi([
            arret,
            sortie,
            porte,
            { x: cx, z: parkingGateZ, y: MACHINE_GROUND },
            { x: cx, z: devant, y: MACHINE_GROUND },
          ]),
          { genre: "decharge", duree: 0.9 },
          routeConvoi([
            { x: cx, z: devant, y: MACHINE_GROUND },
            { x: cx, z: parkingGateZ, y: MACHINE_GROUND },
            porte,
            { x: allee, z: parkingGateZ, y: yardDeck },
            ...retourPlace,
          ]),
        );
      } else {
        // Sans bâtiment pour la ranger, la caisse rentre au garage avec lui.
        etapes.push(routeConvoi([arret, sortie, ...retourPlace]), { genre: "decharge", duree: 0.6 });
      }
      convois.push({
        rig,
        caisse,
        echelle,
        etapes,
        rang: 0,
        debut: t,
        cap: parkingHeading,
        distance: 0,
        chargee: false,
        depart: caisse.position.clone(),
        rangement,
      });
      return true;
    }
    const lit = new THREE.Vector3();
    /** Le plateau de la remorque, dans le repère des caisses. */
    function plateau(rig: MachineRig): THREE.Vector3 {
      const remorque = rig.group.getObjectByName("remorque");
      if (!remorque) return rig.group.position.clone();
      lit.set(0, 0.22, 0);
      remorque.localToWorld(lit);
      return supplyGroup.worldToLocal(lit.clone());
    }
    function animerConvois(t: number, dt: number) {
      for (let k = convois.length - 1; k >= 0; k--) {
        const cv = convois[k]!;
        const etape = cv.etapes[cv.rang];
        const g = cv.rig.group;
        if (!etape) {
          workGroup.remove(g);
          cv.rig.dispose();
          supplyGroup.remove(cv.caisse);
          disposeObject3D(cv.caisse);
          convois.splice(k, 1);
          continue;
        }
        const brut = Math.min(1, (t - cv.debut) / etape.duree);
        if (etape.genre === "route") {
          const u = brut * brut * (3 - 2 * brut);
          let reste = u * etape.total;
          let i = 0;
          while (i < etape.longueurs.length - 1 && reste > etape.longueurs[i]!) {
            reste -= etape.longueurs[i]!;
            i++;
          }
          const a = etape.pts[i]!;
          const b = etape.pts[i + 1]!;
          const f = etape.longueurs[i]! > 1e-6 ? Math.min(1, reste / etape.longueurs[i]!) : 1;
          const px = a.x + (b.x - a.x) * f;
          const pz = a.z + (b.z - a.z) * f;
          const py = a.y + (b.y - a.y) * f;
          const avance = Math.hypot(px - g.position.x, pz - g.position.z);
          if (avance > 1e-5) {
            // En marche arrière, le tracteur regarde à l'opposé de son mouvement.
            let vise = Math.atan2(-(pz - g.position.z), px - g.position.x);
            if (b.recul) vise += Math.PI;
            cv.cap += shortestAngle(vise - cv.cap) * Math.min(1, dt * 9);
          }
          cv.distance += b.recul ? -avance : avance;
          g.position.set(px, py, pz);
          g.rotation.y = cv.cap;
          cv.rig.update({ t, distance: cv.distance, working: false, steer: 0 });
        } else {
          cv.rig.update({ t, distance: cv.distance, working: false, steer: 0 });
          const e = brut * brut * (3 - 2 * brut);
          const lit0 = plateau(cv.rig);
          if (etape.genre === "charge") {
            // La caisse monte en cloche sur le plateau, et s'y ajuste.
            cv.caisse.position.lerpVectors(cv.depart, lit0, e);
            cv.caisse.position.y += Math.sin(e * Math.PI) * 0.7;
            cv.caisse.scale.setScalar(1 + (cv.echelle - 1) * e);
            cv.caisse.rotation.y += (cv.cap - cv.caisse.rotation.y) * e;
            if (brut >= 1) cv.chargee = true;
          } else {
            cv.chargee = false;
            const vers = cv.rangement ?? lit0.clone().setY(lit0.y + 0.6);
            cv.caisse.position.lerpVectors(lit0, vers, e);
            cv.caisse.position.y += Math.sin(e * Math.PI) * 0.8;
            cv.caisse.scale.setScalar(cv.echelle * (1 - e * 0.8));
          }
        }
        if (cv.chargee) {
          cv.caisse.position.copy(plateau(cv.rig));
          cv.caisse.rotation.y = cv.cap;
          cv.caisse.scale.setScalar(cv.echelle);
        }
        if (brut >= 1) {
          if (etape.genre === "decharge") cv.caisse.visible = false;
          cv.rang += 1;
          cv.debut = t;
        }
      }
    }

    const farmerGroup = new THREE.Group();
    world.add(farmerGroup);
    const farmerMeshes = new Map<string, THREE.Group>();

    const platformMat = new THREE.MeshLambertMaterial({ color: 0x8a6b4a, flatShading: true });
    /*
     * Le socle de l'île, une dalle par rectangle de cases.
     *
     * C'était une seule dalle, à la taille du rectangle englobant. Une île
     * réunie peut être en L ou en T : la dalle unique aurait couvert
     * l'encoche — c'est-à-dire le champ du voisin qui l'occupe.
     */
    const platformGeo = markShared(new THREE.BoxGeometry(1, 0.45, 1));
    const platform = new THREE.Group();
    world.add(platform);
    /** L'île dans le monde, talus non compris : son centre et sa taille. */
    let ileMonde = { x: 0, z: 0, w: 1, d: 1 };
    /** Le milieu de l'île au dernier dessin du pays : la vue s'y comptait. */
    let ileVue = { x: 0, z: 0 };
    /** La parcelle que la vue montrait au dernier dessin du pays. */
    let ileVueId: string | null = null;
    /** Le débord de la cour au dernier dessin du pays : la visée en retranche la moitié. */
    let debordVue = 0;

    // La haie en boules (voir `geometrieHaie`) : couleurs de sommets, lisse.
    const hedgeMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const fenceGroup = new THREE.Group();
    world.add(fenceGroup);

    /**
     * La cour de stationnement, hors grille.
     *
     * Elle vit à côté de l'île et non dedans : les engins garés ne prennent
     * plus une case de champ, et le tracteur ne se retrouve plus planté au
     * milieu du blé.
     */
    const parkingGroup = new THREE.Group();
    world.add(parkingGroup);
    let parkingRig: ParkingRig | null = null;
    /** Emprise de la cour en coordonnées monde, renseignée par `buildParking`. */
    let courBoite = { x: 0, z: 0, w: 0, d: 0 };
    /** Places de livraison, en coordonnées monde : c'est là que tombent les caisses. */
    let deliverySpots: { x: number; z: number }[] = [];
    /** Hauteur du dessus de dalle de la cour, échelle monde. */
    let yardDeck = 0;
    /** Où la haie doit s'ouvrir, en z monde. */
    let parkingGateZ = 0;
    /** Les places du garage en coordonnées monde — c'est là que rentre l'engin. */
    let parkingSlots: { x: number; z: number }[] = [];
    /** Cap des engins garés : celui qui rentre se range dans le même sens. */
    let parkingHeading = 0;
    /**
     * Débord de la cour à l'ouest de l'île, en unités monde.
     *
     * Le cadrage se réglait sur la seule grille : la cour, posée en dehors,
     * serait tombée hors champ. On vise donc le milieu de l'ensemble, et on
     * recule d'autant — pas davantage, sinon le champ rapetisse pour rien.
     */
    let parkingOverhang = 0;

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    /** Uniquement les dalles de sol — les engins de la cour ont leur propre viseur. */
    const pickables: THREE.Object3D[] = [];
    /** Les caisses livrées : elles se visent directement, hors de la grille. */
    const crateTargets: THREE.Object3D[] = [];
    /** Engins de la cour : hors grille, comme les caisses. */
    const parkedTargets: THREE.Object3D[] = [];

    /**
     * Cadrage choisi par le joueur, conservé d'une reconstruction de scène à
     * l'autre. Le zoom vaut 1 quand la parcelle tient juste dans l'écran.
     */
    const view = { zoom: 1, panX: 0, panZ: 0 };
    /** Le premier cadrage est fait : ensuite, l'échelle à l'écran se garde. */
    let cadrePose = false;
    let viewSpan = 12;
    /*
     * Jusqu'où la vue peut aller. Recalculé par `layout()` à partir du monde
     * réellement rendu — l'île, la cour et les parcelles voisines — et non
     * plus d'un multiple de la taille de l'île.
     */
    let bornesVue: Bornes = { xMin: 0, xMax: 0, zMin: 0, zMax: 0 };
    /* Le doigt est-il encore posé ? Tant qu'il l'est, on ne rappelle pas. */
    let tientLaVue = false;
    /* Un retour demandé — le bouton « ma ferme ». Glissé, il s'annule. */
    let retourVers: { x: number; z: number } | null = null;

    let cellSize = 1;
    let step = 1.06;
    let ox = 0;
    let oz = 0;
    /**
     * Les dimensions de l'île : le domaine s'il y en a un, la grille sinon.
     *
     * Le décalage du domaine (sa marge ouest et nord) est replié dans `ox` et
     * `oz` : toutes les positions écrites `ox + x * step` restent justes sans
     * qu'on ait à les retoucher une à une.
     */
    function dimsIle(): { gw: number; gh: number; x0: number; y0: number } {
      const { gridW: w, gridH: h, bornes: b } = dataRef.current;
      return b
        ? { gw: b.maxX - b.minX, gh: b.maxY - b.minY, x0: b.minX, y0: b.minY }
        : { gw: w, gh: h, x0: 0, y0: 0 };
    }

    function key(x: number, y: number) {
      return `${x},${y}`;
    }

    // Les 144 dalles sont identiques : une seule géométrie suffit. En créer
    // une par case coûtait l'essentiel du temps de construction de la scène.
    let sharedTile: { size: number; geo: THREE.BoxGeometry } | null = null;
    function tileGeo(size: number): THREE.BoxGeometry {
      if (!sharedTile || sharedTile.size !== size) {
        sharedTile?.geo.dispose();
        sharedTile = { size, geo: markShared(new THREE.BoxGeometry(size, TILE_THICK, size)) };
      }
      return sharedTile.geo;
    }

    /** Le relief du sol, reconstruit à chaque `layout()`. */
    const reliefGroup = new THREE.Group();
    world.add(reliefGroup);

    /**
     * Donne du grain aux états du sol.
     *
     * La couleur seule ne suffit pas à lire un champ : « j'ai labouré et
     * pourtant je ne peux pas replanter » vient de là. On grave donc des
     * sillons sur la terre labourée, on laisse des tiges coupées sur les
     * chaumes, on craquelle la terre sèche.
     *
     * Tout passe par des maillages instanciés : un seul appel de dessin par
     * type de relief, quelle que soit la surface concernée.
     */
    function buildSoilRelief(
      details: { look: SoilLook; px: number; pz: number; py?: number }[],
      size: number,
    ) {
      while (reliefGroup.children.length) {
        const c = reliefGroup.children[0];
        reliefGroup.remove(c);
        disposeObject3D(c);
      }
      if (!details.length) return;

      // Tiges et craquelures seulement : le labour est une texture de dalle,
      // pas des planches 3D qui masquaient les machines.
      const kinds: {
        look: SoilLook;
        geo: THREE.BoxGeometry;
        color: number;
        /** Décalages, en fraction de case, des exemplaires posés par case */
        spots: [number, number][];
        /** Hauteur du relief ; sa base est posée sur le dessus de la dalle */
        h: number;
      }[] = [
        {
          look: "STUBBLE",
          geo: new THREE.BoxGeometry(size * 0.1, 0.28, size * 0.1),
          color: 0xb59a55,
          spots: [
            [-0.26, -0.22],
            [0.04, -0.28],
            [0.24, -0.04],
            [-0.1, 0.18],
            [0.22, 0.28],
          ],
          h: 0.28,
        },
        {
          look: "STRAW",
          geo: new THREE.BoxGeometry(size * 0.55, 0.08, size * 0.16),
          color: 0xd4c06a,
          spots: [
            [0, -0.12],
            [0.08, 0.14],
          ],
          h: 0.08,
        },
        {
          look: "BALES",
          geo: new THREE.BoxGeometry(size * 0.22, 0.2, size * 0.16),
          color: 0xc9a24a,
          spots: [
            [-0.16, 0.04],
            [0.18, -0.1],
          ],
          h: 0.2,
        },
        {
          look: "RESIDUE",
          geo: new THREE.BoxGeometry(size * 0.3, 0.1, size * 0.12),
          color: 0x4f3d22,
          spots: [
            [-0.2, -0.18],
            [0.18, 0.02],
            [-0.02, 0.26],
            [0.26, -0.26],
          ],
          h: 0.1,
        },
        {
          // Touffes d'adventices : basses, désordonnées, d'un vert cru qui
          // tranche avec la culture en place.
          look: "WEEDS",
          geo: new THREE.BoxGeometry(size * 0.12, 0.2, size * 0.12),
          color: 0x5f9c3a,
          spots: [
            [-0.3, 0.3],
            [0.31, -0.29],
            [0.34, 0.33],
          ],
          h: 0.2,
        },
        {
          look: "DRY",
          geo: new THREE.BoxGeometry(size * 0.66, 0.09, size * 0.07),
          color: 0x5f4c33,
          spots: [
            [0, -0.18],
            [0, 0.06],
            [0, 0.28],
          ],
          h: 0.09,
        },
      ];

      const m = new THREE.Matrix4();
      for (const kind of kinds) {
        const cells = details.filter((d) => d.look === kind.look);
        if (!cells.length) {
          kind.geo.dispose();
          continue;
        }
        const count = cells.length * kind.spots.length;
        const mesh = new THREE.InstancedMesh(
          kind.geo,
          new THREE.MeshLambertMaterial({ color: kind.color, flatShading: true }),
          count,
        );
        mesh.receiveShadow = true;
        let i = 0;
        for (const cellPos of cells) {
          for (const [dx, dz] of kind.spots) {
            // Une craquelure alternée d'une case à l'autre évite le damier
            // trop régulier qui trahit la génération.
            const jitter = kind.look === "DRY" ? ((cellPos.px + cellPos.pz) % 2 === 0 ? 0.08 : -0.08) : 0;
            // La dalle culmine à 0,09 : le relief se pose dessus, il ne s'y
            // enfonce pas.
            m.makeTranslation(
              cellPos.px + (dx + jitter) * size,
              0.09 + (cellPos.py ?? 0) + kind.h / 2,
              cellPos.pz + dz * size,
            );
            mesh.setMatrixAt(i++, m);
          }
        }
        mesh.instanceMatrix.needsUpdate = true;
        reliefGroup.add(mesh);
      }
    }

    /**
     * Coiffe les cultures mûres d'épis. Le blé en porte plusieurs, fins et
     * dorés ; le maïs un seul, trapu. C'est le signal « récoltable » le plus
     * direct qu'on puisse donner sur la grille elle-même.
     */
    /** Le relief de chaque case, relu à chaque `layout()` : la hauteur du sol. */
    let altitudes = new Map<string, number>();
    const altitude = (x: number, y: number) => altitudes.get(key(x, y)) ?? 0;

    function cellWorldPos(x: number, y: number) {
      return { px: ox + x * step, pz: oz + y * step };
    }


    /**
     * Monte la cour de stationnement et y range le parc.
     *
     * Elle se pose **contre** l'île, au sud-ouest, dans le prolongement de la
     * cour de ferme où arrivent les camions : c'est le coin d'où l'on entre.
     * Le chemin d'accès du modèle vient mordre le bord de l'île, sinon la cour
     * se lit comme un radeau à la dérive.
     */
    function buildParking() {
      const { parked, machineSlots } = dataRef.current;
      const { gw, gh } = dimsIle();
      // La cour se dessine sur la capacité du garage, pas sur ce qui y est
      // garé : une place vide doit être une place qu'on peut vraiment occuper.
      const plan = parkingLayout(Math.max(parked.length, machineSlots));
      const rig = createParkingRig(plan, { shadows: quality.shadows });
      rig.group.scale.setScalar(cellSize);

      calculerRepere();
      // La cour borde l'île du siège : ce sont ses dimensions à lui qui comptent.
      const siege = tailleSiege(gw, gh);
      let ileOuest = -(siege.gw * step + TALUS_PARCELLE) / 2;
      let ileSud = (siege.gh * step + TALUS_PARCELLE) / 2;
      /*
       * Chez soi, le vrai bord de l'île : la grille d'origine est calée au
       * centre, mais l'île a pu s'étendre (une parcelle réunie au nord, des
       * lots achetés jadis à l'ouest). La cour se cale sur le bord ouest des
       * rangées du siège, et sur son bord sud.
       */
      const { cells: casesIle, gridW: w0, gridH: h0 } = dataRef.current;
      if (!voisinageRef.current?.some((v) => v.id === homeRef.current) || homeRef.current === parcelIdRef.current) {
        // Le bord ouest des rangées du siège, le bord sud de ses colonnes : ce
        // qu'on lui a réuni à l'est ou au nord ne déplace pas la cour.
        let xMin = Infinity;
        let yMax = -Infinity;
        for (const c of casesIle) {
          if (c.y >= 0 && c.y < (h0 || gh) && c.x < xMin) xMin = c.x;
          if (c.x >= 0 && c.x < (w0 || gw) && c.y > yMax) yMax = c.y;
        }
        if (Number.isFinite(xMin)) ileOuest = ox + (xMin - 0.5) * step - TALUS_PARCELLE / 2;
        if (Number.isFinite(yMax)) ileSud = oz + (yMax + 0.5) * step + TALUS_PARCELLE / 2;
      }
      // Le chemin du modèle saille de 0,72 case au-delà de la dalle : on cale
      // la cour pour qu'il rejoigne exactement le bord de l'île — celle du
      // siège, décalée de sa place quand on travaille sur une autre parcelle.
      parkingOverhang = (0.72 + plan.w) * cellSize;
      const cx = repere.mx + ileOuest - (0.72 + plan.w / 2) * cellSize;
      const cz = repere.mz + ileSud - (plan.d / 2) * cellSize;
      rig.group.position.set(cx, 0, cz);
      parkingGroup.add(rig.group);
      parkingRig = rig;
      // L'emprise de la cour, retenue pour la campagne : c'est le seul endroit
      // qui la connaît, et un champ de voisin ne doit pas s'y poser.
      courBoite = { x: cx, z: cz, w: plan.w * cellSize, d: plan.d * cellSize };
      yardDeck = rig.deck * cellSize;
      parkingGateZ = cz + rig.gateZ * cellSize;
      deliverySpots = rig.deliveries.map((s) => ({
        x: cx + s.x * cellSize,
        z: cz + s.z * cellSize,
      }));
      parkingSlots = rig.slots.map((s) => ({
        x: cx + s.x * cellSize,
        z: cz + s.z * cellSize,
      }));
      parkingHeading = rig.heading;

      parkedTargets.length = 0;
      parkedSlotGroups = [];
      parked.forEach((machine, i) => {
        const slot = rig.slots[i];
        if (!slot) return;
        const mRig = createMachineRig(machine.type, {
          seed: i * 7 + 13,
          shadows: quality.shadows,
          condition: machine.condition ?? undefined,
          tier: asTier(machine.tier),
        });
        mRig.group.scale.setScalar(
          cellSize * MACHINE_SCALE * machineMeshScale(asTier(machine.tier)),
        );
        // Un parc rangé au cordeau sonne faux : chaque engin est de travers de
        // quelques degrés, toujours les mêmes.
        mRig.group.rotation.y = rig.heading + Math.sin(i * 3.7) * 0.06;
        mRig.group.position.set(
          cx + slot.x * cellSize,
          rig.deck * cellSize,
          cz + slot.z * cellSize,
        );
        mRig.group.userData.machineId = machine.id;
        mRig.group.traverse((o) => {
          o.userData.machineId = machine.id;
        });
        world.add(mRig.group);
        vehicleRigs.set(machine.id, mRig);
        parkedTargets.push(mRig.group);
        parkedSlotGroups[i] = mRig.group;
        // Sa place est encore occupée par l'engin qui rentre : on ne le
        // dessine qu'une fois arrivé.
        if (retour && retour.cible === i) mRig.group.visible = false;
      });
    }

    function clearWorkVehicle() {
      // L'acheminement appartient à l'engin qu'on efface : le laisser vivrait
      // sur un attelage disparu.
      arrivee = null;
      if (workRig) {
        workGroup.remove(workRig.group);
        workRig.dispose();
        workRig = null;
      }
    }

    /**
     * Le chantier fini, l'engin rentre au garage.
     *
     * Il s'éteignait sur place — `visible = false` à la dernière case — et le
     * joueur voyait sa moissonneuse s'évaporer au milieu du champ. Signalé en
     * jouant : « quand l'engin a fini dans le champ, au lieu qu'il disparaisse
     * faudrait qu'il aille à sa place au parking ».
     *
     * Le retour ne peut pas dépendre du chantier : celui-ci disparaît des
     * données dès que le client réclame son travail, soit quelques centaines
     * de millisecondes après la dernière case — bien avant que l'engin ait eu
     * le temps de traverser la cour. L'attelage change donc de mains ici :
     * `workRig` le lâche, `retour` le garde jusqu'à sa place, puis le rend.
     *
     * Le trajet est en équerre — descendre jusqu'à la hauteur du portail,
     * longer, puis se ranger — parce qu'un engin ne coupe pas à travers la
     * haie, et qu'une diagonale se lirait comme un vol plané.
     */
    /**
     * De la place de garage jusqu'à l'intérieur de la porte, par la route.
     *
     * Seulement pour une parcelle desservie par un chemin d'accès — une
     * parcelle achetée, quand ce n'est pas le siège. L'engin sort de la cour
     * par la desserte, suit la route jusqu'au chemin, le chemin jusqu'à la
     * porte, et monte la rampe. Route et chemin courent au niveau de la
     * campagne, plus bas que les champs du joueur.
     *
     * `null` ailleurs : sur le siège, la cour touche le champ, et l'équerre
     * par le portail reste le bon trajet.
     */
    function trajetParLaRoute(
      place: { x: number; z: number },
    ): { x: number; y: number; z: number }[] | null {
      if (!campagne) return null;
      const acces = campagne.plan.acces.find((a) => a.id === parcelIdRef.current);
      const [sortie, carrefour] = campagne.plan.desserte;
      if (!acces || !sortie || !carrefour) return null;
      const surRoute = CAMPAGNE_Y + 0.05;
      const porte = acces.points[acces.points.length - 1]!;
      return [
        { x: place.x, z: place.z, y: yardDeck },
        { x: sortie.x, z: sortie.z - 1.2, y: yardDeck },
        { x: sortie.x, z: sortie.z + 0.6, y: surRoute },
        { x: carrefour.x, z: carrefour.z, y: surRoute },
        ...acces.points.map((p) => ({ x: p.x, z: p.z, y: surRoute })),
        { x: porte.x - acces.cote * 1.2, z: porte.z, y: MACHINE_GROUND },
      ];
    }

    function rentrerAuGarage(t: number): boolean {
      if (!workRig || !parkingSlots.length) return false;
      const occupees = dataRef.current.parked.length;
      const cible = Math.min(occupees, parkingSlots.length - 1);
      const place = parkingSlots[cible];
      if (!place) return false;
      const depart = workRig.group.position;
      // Le retour d'une parcelle achetée reprend son chemin d'accès, à l'envers.
      const parRoute = trajetParLaRoute(place);
      const chemin = parRoute
        ? [{ x: depart.x, z: depart.z, y: MACHINE_GROUND }, ...parRoute.reverse()]
        : [
            { x: depart.x, z: depart.z, y: MACHINE_GROUND },
            { x: depart.x, z: parkingGateZ, y: MACHINE_GROUND },
            { x: place.x, z: parkingGateZ, y: yardDeck },
            { x: place.x, z: place.z, y: yardDeck },
          ];
      retour = { rig: workRig, chemin, debut: t, distance: workTravelled, cible };
      workRig = null;
      return true;
    }

    function layout() {
      const debutLayout = performance.now();
      try {
        layoutCorps();
      } finally {
        const w = window as unknown as { __layouts?: { n: number; ms: number[] } };
        w.__layouts ??= { n: 0, ms: [] };
        w.__layouts.n++;
        w.__layouts.ms.push(Math.round(performance.now() - debutLayout));
      }
    }
    function layoutCorps() {
      grazeIdKey = "";
      grazeOutKey = "";
      const cropStalks: {
        x: number;
        y: number;
        px: number;
        pz: number;
        py: number;
        height: number;
        shape: CropShape;
        color: number;
        density: number;
        droop: number;
        ripe: number;
      }[] = [];
      /**
       * Les cases semées ensemble, regroupées par culture et par échéance.
       *
       * La clé arrondit la maturité à la dizaine de secondes : deux cases
       * semées du même geste partagent leur `readyAt` à la milliseconde près,
       * mais deux semis séparés d'une minute doivent garder leur propre jauge.
       */
      const parcellesSemees = new Map<
        string,
        { sx: number; sz: number; n: number; readyAt: number; progress: number }
      >();
      const {
        cells: cs,
        buildings: bs,
        cellSims: sims,
        selected: sel,
      } = dataRef.current;
      const { gw, gh, x0: baseX, y0: baseY } = dimsIle();

      for (const m of cellMeshes.values()) {
        world.remove(m);
        // La géométrie est partagée : seul le matériau est propre à la dalle.
        (m.material as THREE.Material).dispose();
      }
      cellMeshes.clear();
      for (const rig of vehicleRigs.values()) {
        world.remove(rig.group);
        rig.dispose();
      }
      vehicleRigs.clear();
      parkedTargets.length = 0;
      if (parkingRig) {
        parkingGroup.remove(parkingRig.group);
        parkingRig.dispose();
        parkingRig = null;
      }
      chimneyPos = null;
      for (const b of buildingRigs) {
        buildingGroup.remove(b.rig.group);
        b.rig.dispose();
      }
      buildingRigs.length = 0;
      while (buildingGroup.children.length) {
        const c = buildingGroup.children[0];
        buildingGroup.remove(c);
        disposeObject3D(c);
      }
      while (fenceGroup.children.length) {
        const c = fenceGroup.children[0];
        fenceGroup.remove(c);
        disposeObject3D(c);
      }
      for (const g of farmerMeshes.values()) {
        farmerGroup.remove(g);
        disposeObject3D(g);
      }
      farmerMeshes.clear();
      pickables.length = 0;

      cellSize = 1;
      const gap = 0.06;
      step = cellSize + gap;
      /*
       * L'île est calée sur la grille d'origine de sa parcelle, pas sur son
       * rectangle englobant.
       *
       * C'est elle qui occupe sa case de la trame : une parcelle réunie à sa
       * voisine s'étend vers la case d'à côté, et c'est **là** que doit se
       * dessiner la partie réunie — pas l'île entière recentrée, qui ferait
       * glisser tout le paysage d'un demi-champ.
       */
      const g0 = { w: dataRef.current.gridW || gw, h: dataRef.current.gridH || gh };
      ox = -((g0.w - 1) * step) / 2;
      oz = -((g0.h - 1) * step) / 2;
      ileMonde = {
        x: ox + (baseX + gw / 2 - 0.5) * step,
        z: oz + (baseY + gh / 2 - 0.5) * step,
        w: gw * step,
        d: gh * step,
      };

      while (platform.children.length) platform.remove(platform.children[0]!);
      for (const r of rectanglesDeCases(dataRef.current.cells)) {
        const m = new THREE.Mesh(platformGeo, platformMat);
        m.receiveShadow = true;
        m.castShadow = true;
        m.scale.set((r.x1 - r.x0 + 1) * step + 1.4, 1, (r.y1 - r.y0 + 1) * step + 1.4);
        m.position.set(ox + ((r.x0 + r.x1) / 2) * step, -0.28, oz + ((r.y0 + r.y1) / 2) * step);
        platform.add(m);
      }

      // La cour d'abord : c'est elle qui dit où la haie doit s'ouvrir.
      buildParking();

      /*
       * Puis la campagne, qui a besoin de savoir où sont l'île et la cour.
       *
       * Elle ne se refait pas à chaque `layout()` : celui-ci tourne à chaque
       * redimensionnement de la fenêtre et à chaque changement de donnée, et
       * reconstruire vingt champs pour un pixel de large de plus serait payer
       * cher un décor qui n'a pas bougé. La clé dit ce dont le décor dépend
       * vraiment — la taille de l'île, la place de la cour, la parcelle.
       */
      /*
       * La clé dit ce dont le décor dépend vraiment. Le voisinage y entre par
       * ce qui se **voit** — la case, la culture, l'état, le bâti — et non par
       * la réponse entière : le prix d'une parcelle change avec le patrimoine
       * du joueur, et reconstruire trente champs parce qu'un devis a bougé de
       * deux euros serait payer cher un décor qui n'a pas changé.
       */
      const voisins = voisinageRef.current;
      const empreinteVoisins = (voisins ?? [])
        .map(
          (v) =>
            /* La grille en fait partie : c'est elle qui donne sa taille au
               champ. L'omettre laisserait le pays uniforme jusqu'au prochain
               changement de culture d'un voisin. */
            `${v.col},${v.rang}:${v.gridW ?? "-"}x${v.gridH ?? "-"}:${v.culture ?? "-"}:${v.stade ?? "-"}:${v.batiments.length}:${v.statut}:${v.fusionneeDans ?? ""}:${v.grille?.join("") ?? ""}`,
        )
        .join("|");
      /* Les décorations du joueur : les arbres et l'herbe tirés au sort leur
         laissent la place, il faut donc replanter quand elles bougent. */
      const empreinteDeco = (decorationsRef.current ?? [])
        .map((d) => `${d.id}:${d.code}:${d.x},${d.z},${d.rot}`)
        .join("|");
      // La campagne façonnée aussi : le décor tiré au sort lui laisse la place.
      const empreinteCampagne = (dataRef.current.campagne ?? []).map((c) => `${c.x},${c.y}`).join("|");
      const cle = `${gw}x${gh}@${ileMonde.x.toFixed(2)},${ileMonde.z.toFixed(2)}q${repere.quart}|${courBoite.x.toFixed(2)},${courBoite.z.toFixed(2)},${courBoite.w.toFixed(2)},${courBoite.d.toFixed(2)}|${parcelIdRef.current}|${empreinteVoisins}|${empreinteDeco}|${empreinteCampagne}`;
      if (cle !== campagneCle) {
        campagneCle = cle;
        /*
         * La parcelle active a-t-elle changé pour une autre qu'on voyait déjà ?
         *
         * C'est le cas quand on touche une case de sa parcelle voisine, et
         * aussi quand on clique son nom dans « Mes parcelles ». La nouvelle
         * parcelle devient l'origine du monde : tout ce qu'on voit recule donc
         * de sa position. La caméra recule d'autant, et la même terre reste
         * sous le même pixel — au lieu de voir le paysage sauter d'un champ.
         */
        const idActif = parcelIdRef.current;
        const ici = campagne?.plan.parcelles.find((v) => v.id === idActif);
        if (ici) {
          // La vue se compte depuis le milieu de l'île : celle d'avant et
          // celle d'arrivée n'ont pas forcément le même.
          view.panX += ileVue.x - ici.x - ileMonde.x;
          view.panZ += ileVue.z - ici.z - ileMonde.z;
          /* La visée retranche la moitié du débord de la cour (`applyCamera`).
             Le siège en a une, les autres parcelles non : sans ce terme, la
             vue sautait d'une demi-cour au changement de parcelle. */
          view.panX += (parkingOverhang - debordVue) / 2;
          /*
           * Et la vue ne bouge pas.
           *
           * Elle glissait jusqu'à la parcelle d'arrivée : à chaque clic sur
           * l'une des siennes, tout le pays défilait pour la recentrer —
           * « un effet atroce » (retour de joueur). On a cliqué la parcelle
           * là où on la voyait : elle y reste, active, et la caméra ne se
           * déplace que si le joueur la déplace (ou demande « Ma ferme »).
           */
        } else if (idActif !== ileVueId) {
          /* Une parcelle qu'on ne voyait pas — premier affichage, arrivée
             d'ailleurs : on la cadre d'emblée, sans glissement. */
          view.panX = 0;
          view.panZ = 0;
        } else {
          /*
           * Même parcelle, île redessinée.
           *
           * Le pays se refait une première fois dès le clic, l'île encore
           * celle d'avant ; puis une seconde quand la nouvelle arrive, avec
           * sa taille et sans cour. La visée se compte depuis le milieu de
           * l'île et retranche la moitié de la cour : sans ce terme, la vue
           * sautait de quelques mètres à la seconde reconstruction.
           */
          view.panX += ileVue.x - ileMonde.x + (parkingOverhang - debordVue) / 2;
          view.panZ += ileVue.z - ileMonde.z;
        }
        ileVueId = idActif;
        debordVue = parkingOverhang;
        ileVue = { x: ileMonde.x, z: ileMonde.z };
        /*
         * Les parcelles qui viennent de passer à nous : on les voyait déjà, à
         * un autre, et les voici au joueur. Leur chemin d'accès se construit
         * sous ses yeux. Au premier affichage, ou en arrivant dans un autre
         * coin de la commune, rien ne « vient » d'être acheté : pas de
         * chantier.
         */
        const chantiers: string[] = [];
        if (dejaVus) {
          for (const v of voisins ?? []) {
            if (v.statut === "MOI" && dejaVus.has(v.id) && !dejaMiens.has(v.id)) chantiers.push(v.id);
          }
        }
        if (voisins?.length) {
          dejaVus = new Set(voisins.map((v) => v.id));
          dejaMiens = new Set(voisins.filter((v) => v.statut === "MOI").map((v) => v.id));
        }
        campagne?.dispose();
        vie?.dispose();
        campagneGroup.clear();
        const siege = tailleSiege(gw, gh);
        campagne = createCountryside({
          quart: repere.quart,
          maison: homeRef.current,
          /*
           * Le chemin se cale sous la cour du siège, calculé comme si le siège
           * était l'origine puis ramené à sa place : il reste ainsi dans le
           * même couloir de la trame quelle que soit la parcelle active.
           */
          routeZ:
            couloirRoute(
              {
                graine: "",
                emprise: Math.max(siege.gw, siege.gh) * step + TALUS_PARCELLE,
                cour: { ...courBoite, x: courBoite.x - repere.mx, z: courBoite.z - repere.mz },
              },
              pasTrame(),
            ) + repere.mz,
          /* La graine du siège, pas de la parcelle active : le bois, les
             bosquets et les fleurs sont ceux de la ferme, et ne se retirent
             pas au sort quand on va travailler une autre de ses parcelles. */
          graine: homeRef.current || parcelIdRef.current || `${gw}x${gh}`,
          /*
           * L'île du joueur, et l'échelle du pays.
           *
           * `emprise` reste la sienne : c'est elle qui borde la cour et cale
           * le cadrage. `pasCase` est la nouveauté — le côté d'une **case**,
           * d'où chaque voisin tire le sien. Le passer plutôt que de recopier
           * l'emprise du joueur est ce qui fait que deux joueurs voient la
           * même ferme voisine à la même dimension, quelle que soit la taille
           * de la leur.
           */
          emprise: Math.max(gw, gh) * step + TALUS_PARCELLE,
          ile: { x: ileMonde.x, z: ileMonde.z, w: ileMonde.w + TALUS_PARCELLE, d: ileMonde.d + TALUS_PARCELLE },
          iles: dataRef.current.fricheDans
            ? rectanglesDeCases(dataRef.current.cells).map((r) => ({
                x: ox + ((r.x0 + r.x1) / 2) * step,
                z: oz + ((r.y0 + r.y1) / 2) * step,
                w: (r.x1 - r.x0 + 1) * step + TALUS_PARCELLE,
                d: (r.y1 - r.y0 + 1) * step + TALUS_PARCELLE,
              }))
            : undefined,
          pasCase: step,
          cases: Math.max(gw, gh),
          chantiers,
          voisins: voisins?.length ? voisins : undefined,
          decorations: [...occupantsDeco(decorationsRef.current ?? [], repere), ...occupantsCampagne()],
          cour: courBoite,
          shadows: quality.shadows,
          sobre: !quality.shadows,
          // Le pied de la dalle : la campagne passe dessous, de sorte que
          // l'île garde son talus de terre au lieu de flotter.
          y: CAMPAGNE_Y,
        });
        campagneGroup.add(campagne.object);
        vie = creerVieCampagne({
          plan: campagne.plan,
          y: CAMPAGNE_Y,
          yOmbres: TILE_TOP + 0.5,
          sobre: !quality.shadows,
        });
        campagneGroup.add(vie.object);
        decorJoueur.setTerrain(repere, [...campagne.plan.durs, ...occupantsCampagne()]);
        /*
         * Où la campagne se façonne : partout à portée, hors de l'île, sauf
         * sous une route, la cour, le village ou le champ d'un voisin.
         */
        {
          const b = dataRef.current.bornes;
          if (b) {
            const durs = campagne.plan.durs;
            const bloquees = new Set<string>();
            for (let y = b.minY - PORTEE_CAMPAGNE; y < b.maxY + PORTEE_CAMPAGNE; y++) {
              for (let x = b.minX - PORTEE_CAMPAGNE; x < b.maxX + PORTEE_CAMPAGNE; x++) {
                if (dansBornes(b, x, y)) continue;
                const { px, pz } = cellWorldPos(x, y);
                const f = { type: "boite" as const, x: px, z: pz, w: step * 0.92, d: step * 0.92 };
                if (durs.some((o) => chevauchent(o.forme, f))) bloquees.add(key(x, y));
              }
            }
            onCampagneBloqueeRef.current?.(bloquees);
            /*
             * Ce qu'on avait façonné et que le pays redessiné recouvre.
             *
             * Seulement une fois le voisinage connu : avant, le pays se
             * dessine autour de la parcelle active comme si elle était le
             * siège, et la route n'est pas encore à sa vraie place — on
             * rendrait à l'herbe des cases que rien ne recouvre.
             */
            if (voisinageRef.current?.length) {
              const enfouies = (dataRef.current.campagne ?? [])
                .filter((c) => !dansBornes(b, c.x, c.y) && bloquees.has(key(c.x, c.y)))
                .map((c) => ({ x: c.x, y: c.y }));
              if (enfouies.length) onCampagneEnfouieRef.current?.(enfouies);
            }
          }
        }
      }

      /*
       * Les bornes de déplacement suivent le monde, pas l'île.
       *
       * L'enveloppe de tout ce qui est rendu — l'île, la cour et chaque
       * parcelle voisine — élargie d'une demi-parcelle pour qu'on puisse
       * **centrer** la plus lointaine et pas seulement l'amener au bord.
       */
      {
        const ile = { x: ileMonde.x, z: ileMonde.z, w: ileMonde.w + 1.4, d: ileMonde.d + 1.4 };
        const boites = [ile, courBoite];
        if (campagne) {
          for (const v of campagne.plan.parcelles) {
            // Le côté de chaque parcelle, et non celui du joueur : depuis que
            // les lots n'ont plus tous la même taille, le second sous-estime
            // l'enveloppe des grands et surestime celle des petits.
            boites.push({ x: v.x, z: v.z, w: v.cote, d: v.cote });
          }
          // Le village aussi : on y va en faisant glisser la vue, elle doit pouvoir s'y poser
          // sans être rappelée aussitôt.
          for (const l of campagne.plan.lieux) {
            boites.push({ x: l.x, z: l.z, w: COTE_LIEU, d: COTE_LIEU });
          }
        }
        /* La vue se compte depuis le milieu de l'île : réunie à ses voisines,
           elle n'est plus centrée sur sa parcelle d'origine, et « Ma ferme »
           doit ramener sur toute l'île. */
        const b = bornesDeplacement(boites, ile.w / 2);
        bornesVue = { xMin: b.xMin - ileMonde.x, xMax: b.xMax - ileMonde.x, zMin: b.zMin - ileMonde.z, zMax: b.zMax - ileMonde.z };
      }

      const hedgeH = 0.55;
      const hedgeT = 0.28;
      const hw = gw * step + 0.9;
      const hh = gh * step + 0.9;
      /**
       * La haie, fendue à l'ouest.
       *
       * « Laisser une ouverture entre la parcelle et le parking pour aller
       * chercher ses livraisons » : une haie continue faisait de la cour un
       * enclos voisin sans porte. Le pan ouest est donc coupé en deux tronçons
       * qui réservent le passage, en face du chemin de la cour.
       */
      /*
       * Sur une parcelle achetée, la porte n'est plus face à la cour — la
       * cour est au siège, parfois à trois champs de là. Elle est au milieu
       * du côté où arrive son chemin d'accès.
       */
      const accesIci = campagne?.plan.acces.find((a) => a.id === parcelIdRef.current);
      const passage = accesIci ? 1.8 : 1.5;
      const passageZ = accesIci ? 0 : parkingGateZ;
      const cotePassage = accesIci?.cote ?? -1;
      /*
       * Les pans suivent le bord des cases : une île réunie n'est plus un
       * rectangle, et sa haie passe autour — jamais entre deux parcelles
       * qu'on vient de réunir. Le passage s'ouvre dans le pan le plus à
       * l'ouest (la cour) ou du côté du chemin d'accès, à sa hauteur.
       */
      const ecartHaie = 0.45 / step;
      const versX = (e: number) => ox + (e - 0.5) * step;
      const versZ = (e: number) => oz + (e - 0.5) * step;
      const hedges: [number, "x" | "z", [number, number, number]][] = [];
      const pans = pansDeHaie(dataRef.current.cells, ecartHaie);
      const candidats = pans
        .filter((p) => p.axe === "y" && p.normale === cotePassage)
        .filter((p) => versZ(p.debut) <= passageZ - passage / 2 && versZ(p.fin) >= passageZ + passage / 2)
        .sort((a, b) => cotePassage * (b.a - a.a));
      const fendu = candidats[0] ?? null;
      let xPassage = (cotePassage * hw) / 2;
      for (const p of pans) {
        if (p.axe === "x") {
          const x0 = versX(p.debut);
          const x1 = versX(p.fin);
          hedges.push([x1 - x0, "x", [(x0 + x1) / 2, 0, versZ(p.a)]]);
          continue;
        }
        const x = versX(p.a);
        const z0 = versZ(p.debut);
        const z1 = versZ(p.fin);
        if (p !== fendu) {
          hedges.push([z1 - z0, "z", [x, 0, (z0 + z1) / 2]]);
          continue;
        }
        xPassage = x;
        const avant = passageZ - passage / 2 - z0;
        const apres = z1 - (passageZ + passage / 2);
        if (avant > 0.05) hedges.push([avant, "z", [x, 0, z0 + avant / 2]]);
        if (apres > 0.05) hedges.push([apres, "z", [x, 0, z1 - apres / 2]]);
      }
      hedges.forEach(([longueur, axe, [px, py, pz]], i) => {
        // La haie de boules monte un peu plus que l'ancien pavé (0,15 + 0,55/2).
        const m = new THREE.Mesh(geometrieHaie(longueur, hedgeH + 0.28, hedgeT * 1.3, 11 + i), hedgeMat);
        m.position.set(px, py, pz);
        if (axe === "z") m.rotation.y = Math.PI / 2;
        m.castShadow = true;
        m.receiveShadow = true;
        fenceGroup.add(m);
      });
      // Deux montants de part et d'autre du passage : sans eux, la haie
      // s'interrompt sans raison lisible et l'ouverture passe pour un trou.
      for (const side of [-1, 1]) {
        // Une touffe plus haute que la haie, de chaque côté du passage.
        const pilier = new THREE.Mesh(geometrieHaie(hedgeT * 1.6, hedgeH + 0.42, hedgeT * 1.6, 30 + side), hedgeMat);
        pilier.position.set(xPassage, 0, passageZ + (side * passage) / 2);
        pilier.castShadow = true;
        fenceGroup.add(pilier);
      }
      // Les arbres étaient deux cubes empilés, ce qui jurait franchement avec
      // des bâtiments dessinés. Ils reçoivent leur illustration, comme le
      // reste de la carte.
      // Hors des coins, là où la place est libre (voir `arbresDeCoin`) : plus
      // d'arbre planté dans la haie ou dans le bitume du parking.
      const coins = arbresDeCoin(hw, hh, 2.1, [
        ...(campagne?.plan.occupants ?? []),
        { id: "cour", genre: "cour", forme: { type: "boite", ...courBoite } },
      ], { x: ileMonde.x, z: ileMonde.z });
      for (const { x: tx, z: tz } of coins) {
        const shade = new THREE.Mesh(
          new THREE.PlaneGeometry(0.8, 0.6),
          new THREE.MeshBasicMaterial({
            color: 0x2c3b2a,
            transparent: true,
            opacity: 0.2,
            depthWrite: false,
          }),
        );
        shade.rotation.x = -Math.PI / 2;
        shade.position.set(tx, 0.02, tz);
        fenceGroup.add(shade);

        /*
         * Un arbre en volume, taillé dans la même facette que les bâtiments.
         *
         * C'étaient des illustrations plates tournées vers la caméra. Ça
         * passait tant qu'elles décoraient quatre coins ; à côté d'une
         * campagne entière d'arbres en volume, elles se voyaient pour ce
         * qu'elles sont — des autocollants sans épaisseur, dont l'ombre au sol
         * ne correspond à rien.
         */
        // Le feuillu de la forge quand les modèles sont là ; l'arbre en code
        // sinon (et dans les tests).
        const graineCoin = ((tx * 31 + tz * 17) | 0) >>> 0;
        const enCode = () => {
          const arbre = makeArbre(2.1, graineCoin, quality.shadows);
          arbre.position.set(tx, 0, tz);
          fenceGroup.add(arbre);
        };
        if (!MODELES_DISPONIBLES) enCode();
        else {
          const groupeCoin = fenceGroup;
          poserArbreForge(2.1, graineCoin, quality.shadows)
            .then((arbre) => {
              arbre.position.set(tx, 0, tz);
              groupeCoin.add(arbre);
            })
            .catch(enCode);
        }
      }

      /** Relief à semer sur les cases une fois la grille posée. */
      const soilDetails: { look: SoilLook; px: number; pz: number; py?: number }[] = [];
      /** Épis des cultures arrivées à maturité. */

      /* Des tables plutôt que des recherches : un domaine de 24×24 faisait
         cinq cent soixante-seize `find` sur cinq cent soixante-seize cases. */
      const parCle = new Map(cs.map((c) => [key(c.x, c.y), c]));
      altitudes = new Map(cs.filter((c) => c.niveau).map((c) => [key(c.x, c.y), (c.niveau ?? 0) * HAUTEUR_NIVEAU]));
      const simParCle = new Map(sims.map((s) => [key(s.x, s.y), s]));
      const selCles = new Set(sel.map((s) => key(s.x, s.y)));
      const aPoser: Dalle[] = [];
      fricheCles.clear();
      for (let yy = 0; yy < gh; yy++) {
        for (let xx = 0; xx < gw; xx++) {
          const x = xx + baseX;
          const y = yy + baseY;
          const cell = parCle.get(key(x, y));
          const { px, pz } = cellWorldPos(x, y);
          if (!cell) {
            const fd = dataRef.current.fricheDans;
            if (fd && (x < fd.minX || x >= fd.maxX || y < fd.minY || y >= fd.maxY)) continue;
            // La friche : de l'herbe folle, à acheter.
            fricheCles.add(key(x, y));
            aPoser.push({ x, y, px, pz, couleur: (x + y) % 2 === 0 ? FRICHE : FRICHE_SOMBRE, labour: false, choisie: false });
            continue;
          }
          const sim = simParCle.get(key(x, y));
          const isSel = selCles.has(key(x, y));
          const solCase = cell.sol ?? "CHAMP";
          // Le relief : une terrasse porte sa dalle, ses cultures, ses engins.
          const py = (cell.niveau ?? 0) * HAUTEUR_NIVEAU;

          // Le damier ne vaut que pour une terre au repos. Dès qu'une case a
          // été travaillée ou moissonnée, sa couleur dit son état — sans quoi
          // rien ne distingue un labour de chaumes, et le joueur ne sait pas
          // quelles cases traiter.
          const look = cell ? soilLook(cell) : "PLAIN";
          let col = look === "PLAIN" ? ((x + y) % 2 === 0 ? SOIL : SOIL_DARK) : SOIL_COLORS[look];
          if (cell?.kind === "CROP") col = cropGroundColor(cell, sim);
          if (cell?.kind === "BUILDING") col = DIRT;
          if (cell?.manuredUntil && cell.manuredUntil > Date.now()) {
            const stain = new THREE.Color(col).lerp(new THREE.Color(0x3d2918), 0.45);
            col = stain.getHex();
          }
          // Le pré est de l'herbe, l'étang a sa berge : ni labour ni chaumes.
          if (solCase === "PRE" && cell.kind !== "BUILDING") col = (x + y) % 2 === 0 ? PRE : PRE_SOMBRE;
          // Sous l'eau : le fond du bassin, plus bas que le pré (voir `eau3d`).
          if (solCase === "EAU") col = 0x4b3d2c;
          // Le sous-bois : un sol de feuilles, plus sombre que le pré.
          if (solCase === "BOIS") col = (x + y) % 2 === 0 ? 0x5a6b34 : 0x55652f;
          if (cell && solCase === "CHAMP" && cell.kind === "EMPTY" && look !== "PLAIN" && look !== "PLOWED") {
            soilDetails.push({ look, px, pz, py });
          }
          // Les adventices restent sur la terre nue. Sur une culture elles
          // se lisaient comme un second plant — on ne les superpose plus.

          aPoser.push({
            x,
            y,
            px,
            pz,
            couleur: col,
            labour: solCase === "CHAMP" && look === "PLOWED" && cell?.kind === "EMPTY",
            choisie: isSel,
            hauteur: py + (solCase === "EAU" ? -0.2 : 0),
          });
          // Toutes les cases sont à la même hauteur, bâtiments compris : un
          // volume posé sur la dalle n'a pas à s'enfoncer pour paraître posé.

          if (cell?.kind === "CROP") {
            const progress = sim?.sim.progress ?? 0.25;
            const lost = cell.fieldStage === "SPOILED" || sim?.sim.ripeness?.stage === "LOST";
            // Le maïs monte plus haut et plus dru que le blé : c'est à la
            // silhouette qu'on reconnaît une culture de loin, pas à sa teinte.
            const tall = cell.crop === "MAIZE";
            const cuts = cell.crop === "GRASS" ? (cell.harvestsSincePlow ?? 0) : 0;
            const full = (tall ? 0.62 : 0.46) * (cuts > 0 ? 0.78 : 1);
            // Une culture desséchée s'affaisse. Elle doit se voir comme une
            // perte, pas comme une récolte qui attend. Et jamais plus haut
            // qu'un capot de tracteur : l'engin au travail doit rester
            // visible depuis le rang voisin.
            const h = lost ? 0.16 : 0.12 + progress * (full - 0.12);
            // Ce que la parcelle sait, la parcelle le montre. La fumure et le
            // désherbage font le peuplement ; la sur-maturité fait ployer les
            // tiges avant que la perte soit actée.
            const fed = Math.min(2, cell.fertilizedPasses ?? 0) / 2;
            // L'étouffement suivait un booléen : le champ était sain ou
            // envahi, sans milieu. Il suit maintenant la pression, donc il se
            // dégrade sous les yeux du joueur au lieu de basculer.
            const choked = Math.min(1, Math.max(0, cell.weedPressure ?? 0)) * 0.55;
            // Les quatre paliers de maturité du jeu : à son heure la tige
            // est droite, passé l'heure elle ploie, perdue elle verse.
            const stage = sim?.sim.ripeness?.stage;
            const droop =
              lost || stage === "LOST"
                ? 1
                : stage === "POOR"
                  ? 0.6
                  : stage === "DECLINING"
                    ? 0.28
                    : 0;
            cropStalks.push({
              x,
              y,
              px,
              pz,
              py,
              height: h,
              // La silhouette nomme la culture : barbe pour l'orge, grappe
              // jaune pour le colza, panache pour le maïs.
              shape: (cell.crop as CropShape | undefined) ?? "WHEAT",
              color: cropColor(cell, sim),
              /* Un champ mûr est dense — c'est ce qui le distingue d'un semis
                 clairsemé. La densité suivait la seule fertilisation ; elle
                 suit aussi la pousse, sans quoi une moisson prête gardait
                 l'allure d'un champ à peine levé. */
              density: Math.max(0.15, 0.4 + progress * 0.35 + fed * 0.35 - choked),
              droop,
              // L'épi sort avec la maturité. Un cube doré était posé au-dessus
              // de la case pour dire « prêt » ; un vrai épi qui grossit le dit
              // aussi bien, et il fait partie de la plante.
              ripe: lost ? 0.25 : Math.max(0, Math.min(1, (progress - 0.45) / 0.5)),
            });

            // Une culture perdue n'a plus d'échéance à annoncer.
            const echeance = sim?.sim.readyAt;
            if (!lost && stage !== "LOST" && echeance) {
              const cle = `${cell.crop ?? "?"}:${Math.round(echeance / 10_000)}`;
              const acc = parcellesSemees.get(cle);
              if (acc) {
                acc.sx += px;
                acc.sz += pz;
                acc.n += 1;
              } else {
                parcellesSemees.set(cle, {
                  sx: px,
                  sz: pz,
                  n: 1,
                  readyAt: echeance,
                  progress: sim?.sim.progress ?? 0,
                });
              }
            }
          }

        }
      }

      for (const worker of dataRef.current.workers) {
        const mesh = buildCharacter(worker.appearance, { spec: worker.specialization, prop: false });
        mesh.scale.setScalar(0.42);
        mesh.userData.workerId = worker.id;
        farmerGroup.add(mesh);
        farmerMeshes.set(worker.id, mesh);
      }

      buildSoilRelief(soilDetails, cellSize);
      dalles.poser(aPoser, cellSize, TILE_THICK);
      /* Ce que la ferme libre pose au sol : friche, limite, étangs, chemins,
         décor. Seulement sur un domaine — une parcelle annexe reste un champ. */
      {
        const b = dataRef.current.bornes;
        domaine3d.majTerrain(
          {
            // Toutes ses parcelles dessinées ensemble : les bornes englobent
            // aussi les chemins et les champs des voisins qui les séparent. La
            // friche et la limite du domaine restent celles du siège.
            bornes: dataRef.current.fricheDans ?? b ?? { minX: 0, minY: 0, maxX: gw, maxY: gh },
            cells: cs.map((c) => ({ x: c.x, y: c.y, sol: c.sol ?? "CHAMP", revetement: c.revetement ?? null, kind: c.kind, forme: c.forme ?? 0, niveau: c.niveau ?? 0, boiseDepuis: c.boiseDepuis ?? null, fleurie: c.fleurie ?? false })),
            amenagements: dataRef.current.amenagements,
            floraison: dataRef.current.floraison,
            faune: dataRef.current.faune,
          },
          cellWorldPos,
          step,
        );
        const camp = dataRef.current.campagne ?? [];
        altitudesCampagne = new Map(camp.filter((c) => c.niveau).map((c) => [key(c.x, c.y), (c.niveau ?? 0) * HAUTEUR_NIVEAU]));
        campagne3d.majTerrain(
          {
            // Ni friche ni limite : la campagne n'a que ce qu'on y a façonné.
            bornes: { minX: 0, minY: 0, maxX: 0, maxY: 0 },
            cells: camp,
            amenagements: [],
            floraison: dataRef.current.floraison,
            faune: dataRef.current.faune,
          },
          cellWorldPos,
          step,
        );
        constructionMontee = undefined;
      }
      cropField.setCells(cropStalks, cellSize);

      /**
       * Poser les jauges, une par parcelle semée.
       *
       * La durée totale se déduit de ce qu'on observe : à cet instant il reste
       * `readyAt − maintenant` pour couvrir `1 − progress` du chemin. C'est ce
       * qui permet ensuite à la barre d'avancer seule, sans redemander au
       * serveur — et donc de bouger vraiment, plutôt que de sauter d'un
       * dixième toutes les vingt secondes.
       */
      for (const bar of growthBars) {
        growthGroup.remove(bar.sprite);
        disposeObject3D(bar.sprite);
      }
      growthBars = [];
      const maintenant = Date.now();
      for (const parc of parcellesSemees.values()) {
        const reste = parc.readyAt - maintenant;
        const part = Math.max(0.001, 1 - parc.progress);
        const bar = makeGrowthBar(cellSize * 0.3);
        bar.readyAt = parc.readyAt;
        bar.totalMs = reste > 0 ? reste / part : 0;
        bar.sprite.position.set(parc.sx / parc.n, 0.1 + cellSize * 0.95, parc.sz / parc.n);
        growthGroup.add(bar.sprite);
        growthBars.push(bar);
      }

      // Les bâtiments : des volumes posés sur le terrain, plus des images
      // collées face caméra. C'est ce qui règle d'un coup le hangar qui
      // flottait — l'altitude n'est plus devinée en scannant un fichier, c'est
      // la hauteur du sol — et ce qui rend l'orientation possible.
      for (const b of bs) {
        const def = BUILDING_DEFS[b.type];
        const quarters = ((b.rotation ?? 0) % 4 + 4) % 4;
        // L'empreinte tourne avec le bâtiment : une case de plus en largeur
        // devient une case de plus en profondeur.
        const fw = quarters % 2 === 0 ? def.w : def.h;
        const fh = quarters % 2 === 0 ? def.h : def.w;
        const cx = ox + (b.originX + (fw - 1) / 2) * step;
        const cz = oz + (b.originY + (fh - 1) / 2) * step;

        const rig = createBuildingRig(b.type, {
          level: b.level ?? 1,
          // Deux silos voisins ne doivent pas être la photocopie l'un de
          // l'autre : la graine vient de la position, donc elle est stable.
          seed: b.originX * 7.3 + b.originY * 3.1,
          shadows: quality.shadows,
        });
        rig.group.scale.setScalar(cellSize);
        rig.group.position.set(cx, MACHINE_GROUND, cz);
        rig.group.rotation.y = quarters * (Math.PI / 2);
        rig.group.userData.buildingId = b.id;
        buildingGroup.add(rig.group);
        buildingRigs.push({ rig, id: b.id, type: b.type });

        // La maison d'exploitation fume : le conduit fait partie du modèle,
        // la fumée part donc de son aplomb exact, rotation comprise.
        if (b.type === "FARMHOUSE") {
          chimneyPos = new THREE.Vector3(cx, MACHINE_GROUND + rig.height * cellSize, cz);
        }
      }

      /*
       * Le cadrage se règle sur une parcelle standard, pas sur l'active.
       *
       * Cadrer sur l'active faisait changer l'échelle à chaque bascule : on
       * touchait une case de sa 16×16 et tout le paysage reculait d'un cran —
       * la terre ne restait plus sous le doigt. Une 16×16 tient quand même
       * dans ce cadre : la cour, à l'ouest, lui laisse la place.
       */
      // Une ferme qui a grandi se cadre en entier : c'est sa terre qu'on veut
      // voir, pas la friche autour. Jamais moins qu'une parcelle standard.
      let coteFerme: number = GRILLE_STANDARD.w;
      {
        const cs = dataRef.current.cells;
        if (cs.length) {
          let x0 = Infinity;
          let x1 = -Infinity;
          let y0 = Infinity;
          let y1 = -Infinity;
          for (const c of cs) {
            if (c.x < x0) x0 = c.x;
            if (c.x > x1) x1 = c.x;
            if (c.y < y0) y0 = c.y;
            if (c.y > y1) y1 = c.y;
          }
          coteFerme = Math.max(coteFerme, x1 - x0 + 1, y1 - y0 + 1);
        }
      }
      /*
       * Une île réunie de plusieurs parcelles ne se cadre pas en entier.
       *
       * Le cadre s'arrêtait à vingt-six cases : passer du siège à un champ
       * réuni faisait reculer la caméra de plus du double, jusque dans la
       * brume — tout le pays devenait un aplat rose, et le joueur croyait
       * changer de carte. Il s'arrête maintenant à une grande parcelle : on
       * arrive sur le champ à la même hauteur qu'au siège, et la molette fait
       * le reste.
       */
      const spanAvant = viewSpan;
      viewSpan = Math.min(coteFerme, COTE_CADRE_MAX) * step + parkingOverhang;
      /*
       * L'échelle à l'écran ne change pas avec l'île.
       *
       * Le cadre dépend de l'île active — douze cases et une cour au siège,
       * seize sur un grand champ. Passer de l'une à l'autre changeait donc
       * l'échelle : tout le pays semblait glisser vers le centre, un saut à
       * chaque clic sur l'une de ses parcelles. Une fois la vue posée, on
       * reporte l'écart sur le zoom : la même terre garde la même taille.
       */
      if (cadrePose && spanAvant !== viewSpan) view.zoom *= viewSpan / spanAvant;
      // Seulement une fois la ferme chargée : le cadrage d'une grille encore
      // vide ne doit pas fixer l'échelle d'une ferme qui a grandi.
      if (dataRef.current.cells.length) cadrePose = true;
      applyCamera();
    }

    /**
     * Cadre la caméra en tenant compte du zoom et du déplacement du joueur.
     *
     * Séparé de `layout()` : la scène se reconstruit à chaque changement de
     * données, et recadrer d'office renverrait le joueur au centre à chaque
     * fois — insupportable dès qu'on travaille sur un coin de la parcelle.
     */
    /**
     * Largeur des rails, lue sur la coquille.
     *
     * Le canevas couvre toute la fenêtre — sans quoi une couture de ciel
     * apparaît sur les bords de la colonne centrale. Mais la parcelle, elle,
     * doit tenir dans ce qui **reste visible** entre les rails : cadrée sur la
     * fenêtre entière, elle passait derrière eux des deux côtés.
     */
    /**
     * Largeur mangée par les panneaux, à gauche et à droite.
     *
     * On mesurait cela en découpant `grid-template-columns` et en prenant la
     * première et la **troisième** valeur. C'était juste tant que la coquille
     * avait exactement trois colonnes ; l'ajout du rail d'outils en a mis
     * quatre, et la troisième valeur est alors devenue la scène elle-même —
     * la caméra reculait comme si un panneau de mille pixels occupait la
     * droite, et la ferme disparaissait.
     *
     * On lit désormais les panneaux **réellement affichés** : leur position
     * décide de quel côté ils comptent. Aucune disposition future ne peut
     * reproduire la panne, et un panneau vide ne réserve rien parce qu'il ne
     * mesure rien.
     */
    function railInsets(): { left: number; right: number; bottom: number } {
      const shell = el.closest(".game-stage");
      if (!shell) return { left: 0, right: 0, bottom: 0 };
      const box = shell.getBoundingClientRect();
      const mid = box.left + box.width / 2;
      let left = 0;
      let right = 0;
      for (const panel of shell.querySelectorAll(".tool-rail, .rail-left, .rail-right")) {
        const r = panel.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) continue;
        if (r.left + r.width / 2 < mid) left = Math.max(left, r.right - box.left);
        else right = Math.max(right, box.right - r.left);
      }
      // Le panneau de construction mange le bas de l'écran : la ferme remonte
      // au-dessus, et recule juste assez pour y tenir.
      let bottom = 0;
      const panneau = shell.querySelector(".construction-panneau");
      if (panneau) {
        const r = panneau.getBoundingClientRect();
        if (r.height > 1) bottom = Math.max(0, box.bottom - r.top);
      }
      return { left, right, bottom };
    }

    function applyCamera() {
      const span = viewSpan;
      const w = Math.max(1, el.clientWidth);
      const h = Math.max(1, el.clientHeight);
      const aspect = w / h;
      const rails = railInsets();
      const stage = Math.max(120, w - rails.left - rails.right);
      // Le cadrage se réglait sur la hauteur seule. Sur un écran en portrait,
      // l'étendue horizontale — la hauteur multipliée par le rapport, donc
      // plus petite — ne suffisait pas à contenir la parcelle : on atterrissait
      // dans un coin, la grille coupée des deux côtés. On recule jusqu'à ce
      // qu'elle tienne dans la dimension la plus étroite, puis on recule encore
      // de ce que les rails mangent.
      // La demi-largeur visible en unités monde vaut `frustum × aspect ×
      // stage / w`, la demi-hauteur `frustum`. La parcelle doit tenir dans les
      // deux, d'où ce seul rapport — le premier essai divisait par le rapport
      // de la scène **et** remultipliait par celui de la fenêtre, ce qui
      // reculait deux fois et réduisait la ferme de moitié.
      // Six pour cent de marge quand c'est la largeur qui contraint : sinon la
      // parcelle vient toucher le rail, et sa dernière colonne de cases passe
      // sous le verre.
      /*
       * 0,79 plutôt que 0,72 : la ferme est désormais posée dans un pays, et
       * un cadrage collé à la haie n'en montrait rien — un test au 1536 × 864
       * ne laissait voir qu'un seul champ de voisin, coupé, dans un coin. Un
       * recul de dix pour cent dégage un anneau de campagne sur écran large
       * sans rendre la parcelle petite au téléphone, où la place est ce qu'on
       * vient justement de lui rendre. Le zoom du joueur reste souverain.
       */
      const recul = rails.bottom ? Math.min(1.3, h / Math.max(120, h - rails.bottom)) : 1;
      const frustum = ((span * 0.79) / Math.min(1, (stage * 0.94) / h) / view.zoom) * recul;
      camera.left = -frustum * aspect;
      camera.right = frustum * aspect;
      camera.top = frustum;
      camera.bottom = -frustum;
      // Recentrage sur la partie libre : avec un seul rail, le milieu de la
      // fenêtre n'est pas le milieu de ce qu'on voit.
      const shift = (rails.left - rails.right) / 2;
      const monte = rails.bottom / 2;
      if (shift || monte) camera.setViewOffset(w, h, -shift, monte, w, h);
      else camera.clearViewOffset();
      camera.updateProjectionMatrix();
      /*
       * La vue affichée n'est pas la vue demandée : au-delà des bornes du
       * monde, le dépassement est comprimé. `view.panX` garde la demande
       * brute, sans quoi comprimer une valeur déjà comprimée à chaque image
       * ferait dépendre la résistance de la cadence de l'écran.
       */
      const vueX = elastique(view.panX, bornesVue.xMin, bornesVue.xMax);
      const vueZ = elastique(view.panZ, bornesVue.zMin, bornesVue.zMax);
      const cibleX = vueX + ileMonde.x - parkingOverhang / 2;
      const cibleZ = vueZ + ileMonde.z;
      /*
       * La caméra est orthographique : sa distance ne change rien à la taille
       * à l'écran, elle ne règle que la brume, comptée depuis elle. Elle
       * reculait avec le cadre — un grand champ réuni noyait tout le pays.
       * Elle se tient maintenant à la distance d'une parcelle standard,
       * quelle que soit l'île regardée : la même lumière partout.
       */
      const portee = GRILLE_STANDARD.w * step + parkingOverhang;
      camera.position.set(portee * 0.95 + cibleX, portee * 0.85, portee * 0.95 + cibleZ);
      camera.lookAt(cibleX, 0, cibleZ);
      camera.updateMatrixWorld();
    }

    function resize() {
      const w = el.clientWidth;
      const h = el.clientHeight;
      renderer.setSize(w, h, false);
      layout();
    }

    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    /** La caisse sous le curseur, s'il y en a une. */
    function raycastCrate(): string | null {
      if (!crateTargets.length) return null;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(crateTargets, true);
      const id = hits[0]?.object.userData?.supplyId;
      return typeof id === "string" ? id : null;
    }

    function raycastParked(): string | null {
      if (!parkedTargets.length) return null;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(parkedTargets, true);
      const id = hits[0]?.object.userData?.machineId;
      return typeof id === "string" ? id : null;
    }

    /**
     * La case sous le pointeur, par le calcul et non par le lancer de rayon.
     *
     * Viser cinq cent soixante-seize dalles une à une à chaque mouvement de
     * souris coûtait plus que de les dessiner. Le plan des dalles suffit : on
     * le croise, et l'on arrondit à la case.
     */
    const planDalles = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TILE_TOP);
    const surDalle = new THREE.Vector3();
    // Outil de recette, en développement seulement : où tombe une case à
    // l'écran. Les scénarios automatisés visent ainsi une case, pas un pixel.
    if (/^(127\.0\.0\.1|localhost)$/.test(window.location.hostname)) {
      (window as unknown as { __caseEcran?: unknown }).__caseEcran = (x: number, y: number) => {
        const b = dataRef.current.bornes;
        const dehors = b ? !dansBornes(b, Math.round(x), Math.round(y)) : false;
        const h = dehors
          ? CAMPAGNE_Y + altitudeCampagne(Math.round(x), Math.round(y))
          : TILE_TOP + altitude(Math.round(x), Math.round(y));
        const v = new THREE.Vector3(ox + x * step, h, oz + y * step).project(camera);
        const r = renderer.domElement.getBoundingClientRect();
        return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
      };
      // Et le milieu d'une parcelle du pays, par son identifiant.
      (window as unknown as { __parcelleEcran?: unknown }).__parcelleEcran = (id: string) => {
        const p = campagne?.plan.parcelles.find((q) => q.reel?.id === id);
        if (!p) return null;
        const v = new THREE.Vector3(p.x, CAMPAGNE_Y, p.z).project(camera);
        const r = renderer.domElement.getBoundingClientRect();
        return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
      };
      // Un point quelconque du monde (une bête, un insecte…).
      (window as unknown as { __mondeEcran?: unknown }).__mondeEcran = (x: number, y: number, z: number) => {
        const v = new THREE.Vector3(x, y, z).project(camera);
        const r = renderer.domElement.getBoundingClientRect();
        return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
      };
      // Et un bâtiment du village (coopérative, concession, mairie…).
      (window as unknown as { __lieuEcran?: unknown }).__lieuEcran = (genre: string) => {
        const l = campagne?.plan.lieux.find((q) => q.genre === genre);
        if (!l) return null;
        const v = new THREE.Vector3(l.x, CAMPAGNE_Y + 0.6, l.z).project(camera);
        const r = renderer.domElement.getBoundingClientRect();
        return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
      };
    }
    function raycastCell(): { x: number; y: number; fx: number; fy: number } | null {
      raycaster.setFromCamera(pointer, camera);
      /* Le relief : on croise d'abord le plus haut plateau. Une case de
         terrasse touchée à sa hauteur est la bonne ; sinon le rayon passe
         au-dessus, et l'on descend d'un niveau — la plaine en dernier. */
      let gx = 0;
      let gy = 0;
      let x = 0;
      let y = 0;
      let trouve = false;
      for (let n = NIVEAU_MAX; n >= 0; n--) {
        if (n > 0 && !altitudes.size) continue;
        planDalles.constant = -(TILE_TOP + n * HAUTEUR_NIVEAU);
        if (!raycaster.ray.intersectPlane(planDalles, surDalle)) continue;
        gx = (surDalle.x - ox) / step;
        gy = (surDalle.z - oz) / step;
        x = Math.round(gx);
        y = Math.round(gy);
        if (n === 0 || Math.round(altitude(x, y) / HAUTEUR_NIVEAU) === n) {
          trouve = true;
          break;
        }
      }
      planDalles.constant = -TILE_TOP;
      const k = key(x, y);
      if (!trouve || !dalles.a(k)) {
        // Hors de l'île, en construction : la campagne autour.
        return dataRef.current.construction?.actif ? raycastCampagne() : null;
      }
      if (fricheCles.has(k) && !dataRef.current.construction?.actif) return null;
      return { x, y, fx: gx - x, fy: gy - y };
    }

    /** Une case de la campagne sous le curseur, relief compris. */
    function raycastCampagne(): { x: number; y: number; fx: number; fy: number } | null {
      const b = dataRef.current.bornes;
      if (!b) return null;
      for (let n = NIVEAU_MAX; n >= 0; n--) {
        if (n > 0 && !altitudesCampagne.size) continue;
        planDalles.constant = -(CAMPAGNE_Y + n * HAUTEUR_NIVEAU);
        const touche = raycaster.ray.intersectPlane(planDalles, surDalle);
        planDalles.constant = -TILE_TOP;
        if (!touche) continue;
        const gx = (surDalle.x - ox) / step;
        const gy = (surDalle.z - oz) / step;
        const x = Math.round(gx);
        const y = Math.round(gy);
        if (n > 0 && Math.round(altitudeCampagne(x, y) / HAUTEUR_NIVEAU) !== n) continue;
        if (dansBornes(b, x, y)) return null;
        return { x, y, fx: gx - x, fy: gy - y };
      }
      return null;
    }

    /**
     * La parcelle voisine sous le curseur, s'il y en a une.
     *
     * Les trente champs alentour tiennent dans **un** maillage : il n'y a donc
     * rien à interroger objet par objet. On croise la nappe, et la case se
     * déduit du point touché — la trame est régulière, c'est une division.
     *
     * Le maillage sert de masque autant que de cible : croiser un plan infini
     * rendrait aussi une parcelle quand le doigt est sur l'île du joueur, sur
     * la cour ou dans le ciel.
     */
    function raycastVoisin(): VoisinReel | null {
      return raycastParcelle()?.voisin ?? null;
    }

    /**
     * La parcelle voisine sous le curseur, et la case touchée dans son repère.
     *
     * Les cases d'une parcelle de la campagne sont posées exactement comme
     * celles de l'île — même pas, même origine centrée, `x` vers les `x` du
     * monde et `y` vers ses `z`. La case lue ici est donc celle qu'on
     * retrouvera sous le doigt une fois la parcelle devenue active.
     */
    /** Le lieu utile du village sous le curseur, s'il y en a un. */
    function raycastLieu(): GenreLieu | null {
      const village = campagne?.object.getObjectByName("campagne-lieux");
      if (!village) return null;
      raycaster.setFromCamera(pointer, camera);
      for (const hit of raycaster.intersectObject(village, true)) {
        let o: THREE.Object3D | null = hit.object;
        while (o && !o.userData.genre) o = o.parent;
        const genre = o?.userData.genre as GenreLieu | undefined;
        if (genre && lieuUtile(genre)) return genre;
      }
      return null;
    }

    /**
     * Un élément du décor sous le doigt : un lieu d'agrément, ou un arbre.
     *
     * Rien ne répondait hors des champs et des trois commerces : on touchait
     * l'étang, un pommier, et l'écran restait muet. Ces touchers ne font rien
     * au jeu ; ils disent seulement que le monde est là.
     */
    const planSol = new THREE.Plane(new THREE.Vector3(0, 1, 0), -CAMPAGNE_Y);
    const pointSol = new THREE.Vector3();
    function raycastCuriosite(arbres: boolean): { genre: GenreLieu | "ARBRE"; x: number; z: number } | null {
      if (!campagne) return null;
      raycaster.setFromCamera(pointer, camera);
      const village = campagne.object.getObjectByName("campagne-lieux");
      if (village) {
        for (const hit of raycaster.intersectObject(village, true)) {
          let o: THREE.Object3D | null = hit.object;
          while (o && !o.userData.genre) o = o.parent;
          const genre = o?.userData.genre as GenreLieu | undefined;
          if (genre && !lieuUtile(genre)) {
            const l = campagne.plan.lieux.find((x) => x.genre === genre);
            return { genre, x: l?.x ?? hit.point.x, z: l?.z ?? hit.point.z };
          }
        }
      }
      if (!arbres || !raycaster.ray.intersectPlane(planSol, pointSol)) return null;
      // Un arbre se touche par sa couronne, qui est plus haut que son pied à
      // l'écran : on cherche autour du point du sol, un peu vers le haut.
      let proche: { x: number; z: number } | null = null;
      let dMin = 1.6;
      for (const a of campagne.plan.arbres) {
        const d = Math.hypot(a.x - pointSol.x, a.z - pointSol.z);
        if (d < dMin) {
          dMin = d;
          proche = a;
        }
      }
      return proche ? { genre: "ARBRE", x: proche.x, z: proche.z } : null;
    }

    function raycastParcelle(): { voisin: VoisinReel; x: number; y: number } | null {
      if (!campagne) return null;
      const nappe = campagne.object.getObjectByName("campagne-parcelles-nappe");
      if (!nappe) return null;
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObject(nappe, false)[0];
      if (!hit) return null;
      const p = parcelleSous(campagne.plan, hit.point.x, hit.point.z);
      if (!p?.reel) return null;
      // Sa grille à elle : une 16×16 voisine n'a pas celle de l'île active.
      const gw = p.reel.gridW ?? GRILLE_STANDARD.w;
      const gh = p.reel.gridH ?? GRILLE_STANDARD.h;
      const x = Math.round((hit.point.x - p.x + ((gw - 1) * step) / 2) / step);
      const y = Math.round((hit.point.z - p.z + ((gh - 1) * step) / 2) / step);
      return { voisin: p.reel, x, y };
    }

    function setPointerFromEvent(ev: PointerEvent) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    }

    /**
     * Déplacement et zoom au doigt.
     *
     * Une grille de douze sur douze tient à peine sur un téléphone : sans
     * pouvoir approcher ni faire glisser, viser une case relève de la chance.
     *
     * Le clic ne part qu'au relâchement, et seulement si le doigt n'a
     * pratiquement pas bougé : autrement, chaque déplacement de la vue
     * sèmerait une case au passage.
     */
    const DRAG_SLOP_PX = 8;
    const pointers = new Map<number, { x: number; y: number }>();
    let dragged = false;
    let pinchStart = 0;
    let zoomStart = 1;
    /** Point du sol sous le milieu des deux doigts, figé au début du pincement. */
    let pinchAnchor: { x: number; z: number } | null = null;
    let lastX = 0;
    let lastY = 0;
    const strokeKeys = new Set<string>();
    const strokeCells: { x: number; y: number }[] = [];

    /**
     * Modificateurs du geste en cours, figés au moment où il commence.
     *
     * Relâcher Ctrl en cours de tracé ne doit pas transformer un ajout en
     * remplacement à mi-parcours : le geste garde le sens qu'il avait quand
     * le joueur l'a entamé.
     */
    let gestureMods: PointerMods = DEFAULT_MODS;

    /**
     * Les mods d'un **glissé**, qui ne sont pas ceux d'un toucher.
     *
     * Au doigt, un toucher ajoute — c'est ce qui permet de composer une
     * sélection case par case — mais un glissé délimite une zone, et c'est
     * celle-là qu'on veut. Tant que les deux partageaient les mêmes mods, la
     * sélection tactile ne pouvait que grossir d'un geste à l'autre.
     */
    let gestureTouch = false;
    function strokeMods(): PointerMods {
      return gestureTouch ? TOUCH_STROKE_MODS : gestureMods;
    }

    /**
     * Ce geste-ci déplace la vue, quel que soit l'outil armé.
     *
     * Au doigt, deux doigts cadrent pendant qu'un seul peint. À la souris il
     * n'existait aucun équivalent : dès qu'un outil de travail était armé, le
     * clic gauche traçait et plus rien ne recadrait la ferme — il fallait
     * repasser par « Voir ». Le bouton du milieu et la barre d'espace, deux
     * idiomes que tout joueur de jeu de gestion connaît déjà, comblent ce
     * trou sans coûter un bouton à l'écran.
     */
    let panGesture = false;
    let spaceHeld = false;

    function refreshCursor() {
      renderer.domElement.style.cursor = spaceHeld ? "grab" : "crosshair";
    }

    function onSpaceDown(e: KeyboardEvent) {
      if (e.code !== "Space" || spaceHeld) return;
      const el2 = e.target as HTMLElement | null;
      if (el2 && /^(INPUT|TEXTAREA|SELECT)$/.test(el2.tagName)) return;
      spaceHeld = true;
      refreshCursor();
    }
    function onSpaceUp(e: KeyboardEvent) {
      if (e.code !== "Space") return;
      spaceHeld = false;
      refreshCursor();
    }
    // Une fenêtre qui perd le focus garde sinon la barre d'espace « enfoncée »
    // pour toujours, et le clic gauche ne peint plus jamais.
    function onBlur() {
      spaceHeld = false;
      // La fenêtre perd le focus au milieu d'un glissé — changement d'onglet,
      // appel entrant : le `pointerup` n'arrivera jamais, et sans cela la vue
      // resterait tirée hors de ses bornes jusqu'au prochain geste.
      tientLaVue = false;
      refreshCursor();
    }

    /** Premier coin d'un glissé en rectangle — la case où le doigt s'est posé. */
    let strokeAnchor: { x: number; y: number } | null = null;

    function addStrokeCell(cell: { x: number; y: number } | null) {
      if (!cell) return;
      const k = `${cell.x},${cell.y}`;
      if (strokeKeys.has(k)) return;
      strokeKeys.add(k);
      strokeCells.push(cell);
      onStrokePreviewRef.current?.(strokeCells.slice(), strokeMods());
    }

    /**
     * Repose tout le tracé sur le rectangle des deux coins.
     *
     * Un rectangle n'est pas une trace qu'on allonge : c'est une forme qui se
     * redessine en entier à chaque image, sinon reculer le doigt laisserait
     * derrière lui les cases du plus grand rectangle atteint.
     */
    function setStrokeRect(corner: { x: number; y: number } | null) {
      if (!strokeAnchor || !corner) return;
      const bornesFerme = dataRef.current.bornes;
      // Un tracé commencé dans la campagne s'y étend, au-delà des bornes de la ferme.
      const bornesIci =
        bornesFerme && !dansBornes(bornesFerme, strokeAnchor.x, strokeAnchor.y)
          ? {
              minX: bornesFerme.minX - PORTEE_CAMPAGNE,
              minY: bornesFerme.minY - PORTEE_CAMPAGNE,
              maxX: bornesFerme.maxX + PORTEE_CAMPAGNE,
              maxY: bornesFerme.maxY + PORTEE_CAMPAGNE,
            }
          : bornesFerme;
      const bloc = bornesIci
        ? rectangleCases(strokeAnchor, corner, bornesIci)
        : rectBetween(strokeAnchor, corner, dataRef.current.gridW, dataRef.current.gridH);
      strokeKeys.clear();
      strokeCells.length = 0;
      for (const c of bloc) {
        strokeKeys.add(`${c.x},${c.y}`);
        strokeCells.push(c);
      }
      onStrokePreviewRef.current?.(strokeCells.slice(), strokeMods());
    }

    function clearStroke() {
      strokeKeys.clear();
      strokeCells.length = 0;
      strokeAnchor = null;
    }

    /** Unités du monde parcourues par un pixel d'écran, au zoom courant. */
    function worldPerPixel(): number {
      return (camera.right - camera.left) / Math.max(1, el.clientWidth);
    }

    /** Axes de l'écran ramenés au plan du sol, pour glisser dans le bon sens. */
    const dragRight = new THREE.Vector3();
    const dragUp = new THREE.Vector3();
    function panBy(dxPx: number, dyPx: number) {
      dragRight.setFromMatrixColumn(camera.matrix, 0).setY(0).normalize();
      dragUp.setFromMatrixColumn(camera.matrix, 1).setY(0).normalize();
      const k = worldPerPixel();
      // Le geste l'emporte sur le retour en cours : une vue qui continue de
      // glisser toute seule sous le doigt est insupportable.
      retourVers = null;
      view.panX -= dragRight.x * dxPx * k + dragUp.x * -dyPx * k;
      view.panZ -= dragRight.z * dxPx * k + dragUp.z * -dyPx * k;
      /*
       * On ne coupe pas au bord, on retient : la compression a lieu à
       * l'affichage, et ici on se contente de brider la demande brute pour
       * qu'un long glissement n'accumule pas des centaines d'unités que le
       * rappel devrait ensuite retraverser.
       */
      view.panX = retenir(view.panX, bornesVue.xMin, bornesVue.xMax);
      view.panZ = retenir(view.panZ, bornesVue.zMin, bornesVue.zMax);
      applyCamera();
    }

    const sol = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const solHit = new THREE.Vector3();

    function pointerFromClient(clientX: number, clientY: number) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    }

    /** Le point du sol sous un pixel, ou null s'il n'y en a pas. */
    function solSous(clientX: number, clientY: number): { x: number; z: number } | null {
      pointerFromClient(clientX, clientY);
      raycaster.setFromCamera(pointer, camera);
      if (!raycaster.ray.intersectPlane(sol, solHit)) return null;
      return { x: solHit.x, z: solHit.z };
    }

    /**
     * Change l'échelle en gardant un point du sol sous le même pixel.
     *
     * Zoomer autour du centre de l'écran déplace ce qu'on visait : on pince
     * un champ, on arrive sur la haie d'à côté. On ancre le point monde
     * sous le doigt (ou sous la molette), on change le frustum, on recale
     * le pan de ce que ce pixel regarde maintenant.
     */
    function setZoom(next: number, clientX?: number, clientY?: number, ancre?: { x: number; z: number } | null) {
      const hold =
        ancre ??
        (clientX !== undefined && clientY !== undefined ? solSous(clientX, clientY) : null);
      view.zoom = Math.max(0.6, Math.min(3.2, next));
      applyCamera();
      if (!hold || clientX === undefined || clientY === undefined) return;
      const apres = solSous(clientX, clientY);
      if (!apres) return;
      const suivant = panPourGarderLePoint(
        { x: view.panX, z: view.panZ },
        hold,
        apres,
      );
      view.panX = retenir(suivant.x, bornesVue.xMin, bornesVue.xMax);
      view.panZ = retenir(suivant.z, bornesVue.zMin, bornesVue.zMax);
      applyCamera();
    }

    function pinchDistance(): number {
      const [a, b] = [...pointers.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    }

    /** Un tracé est-il armé, quelle qu'en soit la suite ? */
    function tracable(): boolean {
      if (panGesture) return false;
      return strokeWorkRef.current || strokeSelectRef.current;
    }

    /** Milieu des deux doigts : c'est lui qui déplace la vue pendant un pincement. */
    function pinchMid(): { x: number; y: number } {
      const [a, b] = [...pointers.values()];
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    }

    /** Le sol de la campagne, où se posent les décorations. */
    const solDeco = new THREE.Plane(new THREE.Vector3(0, 1, 0), -CAMPAGNE_Y);
    const solDecoHit = new THREE.Vector3();
    /** Aimanté au quart d'unité : poser en ligne devient facile. */
    const aimanter = (v: number) => Math.round(v * 4) / 4;
    function suivreFantome(clientX: number, clientY: number): boolean {
      pointerFromClient(clientX, clientY);
      raycaster.setFromCamera(pointer, camera);
      const p = raycaster.ray.intersectPlane(solDeco, solDecoHit)
        ? { x: aimanter(solDecoHit.x), z: aimanter(solDecoHit.z) }
        : null;
      decorJoueur.bougerFantome(p);
      onDecoRaisonRef.current?.(p ? decorJoueur.raison() : null);
      return p !== null;
    }
    /** Un toucher sur l'écran touchant : la première fois il place le fantôme. */
    let dernierToucher: { x: number; y: number } | null = null;
    function clicDeco(ev: PointerEvent) {
      const mode = decoRef.current!;
      if (mode.article) {
        const toucher = ev.pointerType !== "mouse";
        const memePlace =
          dernierToucher && Math.hypot(ev.clientX - dernierToucher.x, ev.clientY - dernierToucher.y) < 24;
        suivreFantome(ev.clientX, ev.clientY);
        // Au doigt, pas de survol : un premier toucher montre où irait
        // l'objet, un second au même endroit le pose.
        if (toucher && !memePlace) {
          dernierToucher = { x: ev.clientX, y: ev.clientY };
          return;
        }
        dernierToucher = null;
        const pose = decorJoueur.poseFantome();
        if (pose) onDecoPoserRef.current?.(pose);
        return;
      }
      raycaster.setFromCamera(pointer, camera);
      const auSol = raycaster.ray.intersectPlane(solDeco, solDecoHit)
        ? { x: solDecoHit.x, z: solDecoHit.z }
        : null;
      onDecoToucherRef.current?.(decorJoueur.toucher(raycaster, auSol));
    }

    function onPointerDown(ev: PointerEvent) {
      tientLaVue = true;
      const touch = ev.pointerType !== "mouse";
      // Le bouton droit ne cadre pas et ne trace pas : il n'ouvre qu'un menu,
      // depuis `contextmenu`. Le prendre ici le ferait aussi déplacer la vue.
      if (!touch && ev.button === 2) return;
      // Le bouton du milieu et la barre d'espace cadrent, toujours.
      panGesture = !touch && (ev.button === 1 || spaceHeld);
      gestureMods = readMods(ev, touch);
      gestureTouch = touch;
      pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      renderer.domElement.setPointerCapture?.(ev.pointerId);
      lastX = ev.clientX;
      lastY = ev.clientY;
      dragged = false;
      clearStroke();
      if (tracable()) {
        // Le coin du rectangle se fige ici : c'est la case sous le doigt au
        // moment où il se pose, pas celle qu'il atteindra ensuite.
        setPointerFromEvent(ev);
        strokeAnchor = raycastCell();
        onStrokeStartRef.current?.(gestureMods);
      }
      if (pointers.size === 2) {
        pinchStart = pinchDistance();
        zoomStart = view.zoom;
        const mid = pinchMid();
        lastX = mid.x;
        lastY = mid.y;
        pinchAnchor = solSous(mid.x, mid.y);
        // Un pincement n'est jamais un clic, même si les doigts bougent peu.
        dragged = true;
        clearStroke();
      }
    }

    function onPointerMove(ev: PointerEvent) {
      if (!pointers.has(ev.pointerId)) {
        // Survol à la souris, sans bouton enfoncé.
        setPointerFromEvent(ev);
        if (decoRef.current) {
          // En décoration, le fantôme suit le pointeur ; les cases ne
          // s'allument pas.
          if (decoRef.current.article) suivreFantome(ev.clientX, ev.clientY);
          return;
        }
        onHoverRef.current?.(raycastCell());
        return;
      }
      pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });

      if (pointers.size >= 2) {
        ev.preventDefault();
        const mid = pinchMid();
        // Un seul geste : le point du sol ancré au départ reste sous le
        // milieu des doigts, que l'écart change (zoom) ou que le milieu
        // se déplace (cadrage). Ajouter un pan par-dessus recalerait deux
        // fois, et le champ visé glissait.
        if (pinchStart > 0) {
          setZoom((zoomStart * pinchDistance()) / pinchStart, mid.x, mid.y, pinchAnchor);
        }
        lastX = mid.x;
        lastY = mid.y;
        onHoverRef.current?.(null);
        return;
      }

      const depuisX = lastX;
      const depuisY = lastY;
      const dx = ev.clientX - lastX;
      const dy = ev.clientY - lastY;
      if (!dragged && Math.hypot(dx, dy) < DRAG_SLOP_PX) return;
      dragged = true;
      lastX = ev.clientX;
      lastY = ev.clientY;

      if (tracable()) {
        if (strokeRectRef.current) {
          // Deux coins suffisent : seule compte la case sous le doigt
          // maintenant. Rien à échantillonner, et aucun écart de trajet ne se
          // voit dans la sélection.
          setPointerFromEvent(ev);
          setStrokeRect(raycastCell());
          onHoverRef.current?.(null);
          return;
        }
        // On retient les cases **traversées**, pas seulement celles où le doigt
        // se trouve à chaque image : un glissement rapide franchit une case
        // entière entre deux images et en sauterait la moitié. On échantillonne
        // donc le segment tous les six pixels.
        const rect = renderer.domElement.getBoundingClientRect();
        const pas = Math.min(48, Math.max(1, Math.ceil(Math.hypot(dx, dy) / 6)));
        for (let i = 1; i <= pas; i++) {
          const px = depuisX + (dx * i) / pas;
          const py = depuisY + (dy * i) / pas;
          pointer.x = ((px - rect.left) / rect.width) * 2 - 1;
          pointer.y = -((py - rect.top) / rect.height) * 2 + 1;
          addStrokeCell(raycastCell());
        }
        onHoverRef.current?.(null);
        return;
      }

      panBy(dx, dy);
      onHoverRef.current?.(null);
    }

    function onPointerUp(ev: PointerEvent) {
      const had = pointers.delete(ev.pointerId);
      renderer.domElement.releasePointerCapture?.(ev.pointerId);
      // Dès le dernier doigt levé, la vue redevient libre de revenir dans ses
      // bornes. `pointercancel` passe aussi par ici, et c'est voulu : un geste
      // interrompu par le système ne doit pas laisser la vue coincée dehors.
      if (pointers.size === 0) tientLaVue = false;
      if (pointers.size < 2) {
        pinchStart = 0;
        pinchAnchor = null;
        // Le milieu des deux doigts n'est plus le point de glissement :
        // coller lastX/Y au doigt qui reste, sinon la vue saute.
        const pose = doigtRestantApresPincement([...pointers.values()], { x: lastX, y: lastY });
        lastX = pose.x;
        lastY = pose.y;
      }
      if (!had || pointers.size > 0) return;
      const wasPan = panGesture;
      panGesture = false;
      if (!wasPan && tracable() && dragged && strokeCells.length) {
        const done = strokeCells.slice();
        clearStroke();
        // Chez un voisin, un tracé **travaille** aussitôt — c'est le contrat de
        // la mission. Chez soi, il ne fait que **sélectionner** : la dépense
        // reste au bouton d'action, comme pour un clic.
        if (strokeWorkRef.current) onWorkStrokeRef.current?.(done);
        else onStrokeSelectRef.current?.(done, strokeMods());
        return;
      }
      if (dragged || wasPan) return;
      setPointerFromEvent(ev);
      if (decoRef.current) {
        clicDeco(ev);
        return;
      }
      // Une caisse passe avant le sol : elle est posée hors de la grille, et
      // c'est le geste le plus évident du jeu — il ne doit pas demander de
      // changer d'outil d'abord.
      const caisse = raycastCrate();
      if (caisse) {
        // La flèche s'éteint tout de suite : attendre la réponse du serveur
        // laisserait croire que le clic n'a pas pris.
        const touchee = crates.get(caisse);
        if (touchee) {
          eteindreCaisse(touchee);
          touchee.userData.cliquee = true;
        }
        onCollectSupplyRef.current?.(caisse);
        return;
      }
      const parkedId = raycastParked();
      if (parkedId) {
        onParkedRef.current?.(parkedId);
        return;
      }
      const cell = raycastCell();
      if (cell) {
        onClickRef.current(cell.x, cell.y, gestureMods, { fx: cell.fx, fy: cell.fy });
        return;
      }
      // Hors de sa grille : peut-être un champ de voisin. C'est le seul geste
      // qui porte au-delà de l'île, et il ne coûte rien puisqu'on n'y arrive
      // qu'après avoir manqué toutes les cases.
      // Un lieu du village : la coopérative, la concession, la mairie.
      const lieu = raycastLieu();
      if (lieu) {
        onLieuRef.current?.(lieu);
        return;
      }
      // Le décor répond lui aussi : l'étang, le verger, le rucher, un arbre.
      const reagir = (c: { genre: GenreLieu | "ARBRE"; x: number; z: number }) => {
        if (c.genre !== "ETANG") vie?.envol(c.x, c.z, tScene);
        onLieuRef.current?.(c.genre);
      };
      const curiosite = raycastCuriosite(false);
      if (curiosite) return reagir(curiosite);
      const touche = raycastParcelle();
      if (!touche) {
        // Ni champ ni lieu : un arbre, peut-être. Après les champs, pour
        // qu'un arbre en lisière ne prenne jamais le toucher d'une parcelle.
        const arbre = raycastCuriosite(true);
        if (arbre) reagir(arbre);
        return;
      }
      /*
       * Une de ses propres parcelles : on y travaille, on n'ouvre pas de fiche.
       *
       * La fiche ne disait que « Cette parcelle est déjà la vôtre ». Le geste
       * attendu est évident — on a touché une case de son champ, on veut
       * travailler cette case. Hors de la grille (le talus, le coin), on garde
       * la fiche : il n'y a pas de case à désigner.
       */
      const largeur = touche.voisin.gridW ?? GRILLE_STANDARD.w;
      const hauteur = touche.voisin.gridH ?? GRILLE_STANDARD.h;
      if (
        touche.voisin.statut === "MOI" &&
        // À réunir, ou déjà réunie à une autre : la fiche d'abord (voir App).
        !touche.voisin.reunion &&
        !touche.voisin.fusionneeDans &&
        onOwnedCellRef.current &&
        touche.x >= 0 && touche.x < largeur &&
        touche.y >= 0 && touche.y < hauteur
      ) {
        onOwnedCellRef.current(touche.voisin.id, touche.x, touche.y, gestureMods);
        return;
      }
      onVoisinRef.current?.(touche.voisin);
    }

    function onPointerLeave() {
      onHoverRef.current?.(null);
    }

    /**
     * Zoom molette et pincement trackpad.
     *
     * Ctrl+molette est le zoom du navigateur : si on le laisse passer, le HUD
     * entier gonfle et on ne voit plus les menus. On le prend pour soi, la
     * carte seule change d'échelle.
     */
    function onWheel(ev: WheelEvent) {
      ev.preventDefault();
      // Deux doigts tiennent déjà la vue : le zoom pointer a tout dit.
      // Un second passage ici recalerait autour d'un autre pixel.
      if (pointers.size >= 2) return;
      // Safari iOS transforme le pincement en `wheel` + ctrlKey, avec des
      // coordonnées qui ne sont pas le milieu des doigts. Chaque cran
      // décalait la ferme. Le pincement pointer suffit sur un écran tactile.
      if (ev.ctrlKey && window.matchMedia("(pointer: coarse)").matches) return;
      const rect = renderer.domElement.getBoundingClientRect();
      const dans =
        ev.clientX >= rect.left &&
        ev.clientX <= rect.right &&
        ev.clientY >= rect.top &&
        ev.clientY <= rect.bottom;
      const x = dans ? ev.clientX : rect.left + rect.width / 2;
      const y = dans ? ev.clientY : rect.top + rect.height / 2;
      setZoom(view.zoom * facteurMolette(ev.deltaY, ev.ctrlKey), x, y);
    }

    /**
     * Menu contextuel du jeu, à la place de celui du navigateur.
     *
     * Le bouton droit ouvrait jusqu'ici le menu « Enregistrer l'image sous… »
     * de Chrome par-dessus la ferme, tout en déplaçant la caméra dans le même
     * geste. Il désigne maintenant une case, et rien d'autre.
     */
    function onContextMenu(ev: MouseEvent) {
      ev.preventDefault();
      if (!onContextRef.current) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      const cell = raycastCell();
      if (cell) onContextRef.current(cell, { x: ev.clientX, y: ev.clientY });
    }

    refreshCursor();
    // Sans cela, le navigateur intercepte le glissement pour faire défiler la
    // page et le zoom à deux doigts ne parvient jamais jusqu'ici.
    renderer.domElement.style.touchAction = "none";
    function onTouchMove(ev: TouchEvent) {
      if (ev.touches.length >= 2) ev.preventDefault();
    }
    renderer.domElement.addEventListener("contextmenu", onContextMenu);
    window.addEventListener("keydown", onSpaceDown);
    window.addEventListener("keyup", onSpaceUp);
    window.addEventListener("blur", onBlur);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointercancel", onPointerUp);
    renderer.domElement.addEventListener("pointerleave", onPointerLeave);
    renderer.domElement.addEventListener("wheel", onWheel, { passive: false });
    renderer.domElement.addEventListener("touchmove", onTouchMove, { passive: false });
    /* Le toucher fantôme. Au doigt, le navigateur rejoue un `click` à la
       même place ~0 ms après `touchend` — or le toucher a déjà ouvert un
       panneau (la mairie, le marché) : le clic retombait dedans et ouvrait
       une liste ou appuyait un bouton que le joueur n'avait jamais visé.
       La vue n'écoute que les événements « pointer » : on peut annuler les
       clics de compatibilité sans rien lui retirer. */
    const sansClicFantome = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
    };
    renderer.domElement.addEventListener("touchend", sansClicFantome, { passive: false });

    let raf = 0;
    // THREE.Clock est déprécié depuis r183 au profit de Timer, qui doit être
    // avancé explicitement à chaque image.
    const timer = new THREE.Timer();
    const tmpColor = new THREE.Color();
    const pulseColor = new THREE.Color(PULSE);
    const hoverColor = new THREE.Color(HOVER);
    const selectColor = new THREE.Color(SELECT_GLOW);

    function syncPreviewFootprint() {
      const pb = dataRef.current.previewBuilding;
      const pk = pb ? `${pb.type}:${pb.originX}:${pb.originY}:${pb.rotation ?? 0}:${pb.valid}:${pb.pending ? 1 : 0}` : "";
      if (pk === prevPreviewKey) return;
      prevPreviewKey = pk;
      while (previewGroup.children.length) {
        const c = previewGroup.children[0];
        previewGroup.remove(c);
        disposeObject3D(c);
      }
      if (!pb) return;

      // L'emprise du fantôme suit le quart de tour : sans cela le joueur
      // valide une forme et en pose une autre.
      const quarters = ((pb.rotation ?? 0) % 4 + 4) % 4;
      const def = BUILDING_DEFS[pb.type];
      const fw = quarters % 2 === 0 ? def.w : def.h;
      const fh = quarters % 2 === 0 ? def.h : def.w;
      const gap = 0.06;
      const col = pb.valid ? PREVIEW_OK : PREVIEW_BAD;
      const ghostMat = new THREE.MeshLambertMaterial({
        color: col,
        flatShading: true,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      });
      const edgeMat = new THREE.MeshLambertMaterial({
        color: col,
        flatShading: true,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
      });

      /**
       * Le côté de l'empreinte où donne la façade.
       *
       * Tous les modèles sont bâtis façade vers les z croissants — portes,
       * seuils et auvents y sont posés. Après `quarters` quarts de tour, ce
       * côté se retrouve ici, en pas de case.
       *
       * Sans ce repère, on lit mal l'orientation d'un modèle translucide vu de
       * trois quarts, et on pose la grange dos à la cour sans s'en apercevoir.
       * Un mot d'orientation dans la barre ne suffit pas : il faut le voir sur
       * la parcelle, là où on regarde.
       */
      const devant = [
        { dx: 0, dz: 1 },
        { dx: 1, dz: 0 },
        { dx: 0, dz: -1 },
        { dx: -1, dz: 0 },
      ][quarters];
      const seuilMat = new THREE.MeshBasicMaterial({
        color: pb.valid ? 0xffffff : col,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      });

      for (let dy = 0; dy < fh; dy++) {
        for (let dx = 0; dx < fw; dx++) {
          const cx = pb.originX + dx;
          const cy = pb.originY + dy;
          const { px, pz } = cellWorldPos(cx, cy);
          const tile = new THREE.Mesh(new THREE.BoxGeometry(cellSize * 0.92, 0.22, cellSize * 0.92), ghostMat);
          tile.position.set(px, 0.14, pz);
          previewGroup.add(tile);
          const rim = new THREE.Mesh(new THREE.BoxGeometry(cellSize, 0.04, cellSize), edgeMat);
          rim.position.set(px, 0.26, pz);
          previewGroup.add(rim);
          // Une case du bord avant reçoit son liseré : le seuil du bâtiment.
          const bordAvant =
            (devant.dx === 1 && dx === fw - 1) ||
            (devant.dx === -1 && dx === 0) ||
            (devant.dz === 1 && dy === fh - 1) ||
            (devant.dz === -1 && dy === 0);
          if (!bordAvant) continue;
          const long = devant.dx ? 0.12 : cellSize * 0.8;
          const large = devant.dx ? cellSize * 0.8 : 0.12;
          const seuil = new THREE.Mesh(new THREE.BoxGeometry(long, 0.05, large), seuilMat);
          seuil.position.set(
            px + devant.dx * cellSize * 0.42,
            0.3,
            pz + devant.dz * cellSize * 0.42,
          );
          previewGroup.add(seuil);
        }
      }

      // Le fantôme est le vrai modèle, translucide.
      //
      // Il l'a longtemps été *repeint* : chaque matière remplacée par un seul
      // vert plat. Le modèle était donc là, mais aplati en silhouette — on ne
      // voyait ni la pente du toit, ni où était la façade, donc rien à quoi
      // rattacher le bouton « Tourner ». On garde désormais les vraies
      // matières, simplement rendues translucides et lavées vers la couleur de
      // validité : le toit reste rouge, le bardage crème, et le vert (ou le
      // rouge) ne fait que dire si la place convient.
      const centerX = ox + (pb.originX + (fw - 1) / 2) * step;
      const centerZ = oz + (pb.originY + (fh - 1) / 2) * step;
      const ghost = createBuildingRig(pb.type, { level: 1, shadows: false });
      // Une place refusée doit se voir sans lire le texte : on lave fort vers
      // le rouge. Une place valable garde ses couleurs, à peine verdies.
      const lavage = pb.valid ? 0.22 : 0.6;
      const teinte = new THREE.Color(col);
      // Les matières sont mutualisées par le rig (une par matière, pas une par
      // maillage) : on les remplace une seule fois chacune, sinon vingt
      // maillages fabriquent vingt copies identiques.
      const remplacees = new Map<THREE.Material, THREE.Material>();
      ghost.group.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh || !(mesh.material instanceof THREE.Material)) return;
        const src = mesh.material;
        let copie = remplacees.get(src);
        if (!copie) {
          const base = (src as THREE.MeshLambertMaterial).color?.clone() ?? new THREE.Color(col);
          copie = new THREE.MeshLambertMaterial({
            color: base.lerp(teinte, lavage),
            flatShading: true,
            transparent: true,
            opacity: pb.pending ? 0.72 : 0.55,
            // Sans écriture de profondeur, on voit à travers le bâtiment : les
            // pièces du fond restent lisibles et la case visée dessous aussi.
            depthWrite: false,
          });
          remplacees.set(src, copie);
        }
        mesh.material = copie;
      });
      // Les matières d'origine sont propres à ce rig (créées pour lui) : on
      // les libère, les copies partent avec le fantôme.
      for (const m of remplacees.keys()) m.dispose();
      ghost.group.scale.setScalar(cellSize);
      ghost.group.position.set(centerX, MACHINE_GROUND, centerZ);
      ghost.group.rotation.y = quarters * (Math.PI / 2);
      previewGroup.add(ghost.group);
    }

    /**
     * Repasse la scène en réglage sobre sans la reconstruire. Couper la carte
     * d'ombres change le code des shaders : il faut demander leur
     * recompilation, ce qui provoque un à-coup unique, largement remboursé dès
     * l'image suivante.
     */
    const applyQuality = (next: RenderQuality) => {
      quality = next;
      renderer.setPixelRatio(next.pixelRatio);
      renderer.shadowMap.enabled = next.shadows;
      renderer.shadowMap.needsUpdate = true;
      sun.castShadow = next.shadows;
      scene.traverse((o) => {
        const mats = (o as Partial<THREE.Mesh>).material;
        if (Array.isArray(mats)) for (const m of mats) m.needsUpdate = true;
        else if (mats) mats.needsUpdate = true;
      });
    };
    /* Ramène la vue sur la ferme, en glissant plutôt qu'en sautant : un saut
       fait perdre le fil de là d'où l'on venait. */
    if (controle) {
      controle.current = {
        recentrer() {
          tientLaVue = false;
          retourVers = { x: 0, z: 0 };
        },
      };
    }

    /* Recadrage sec, pour un changement de parcelle : pas de rappel en cours,
       pas de doigt qui tient la vue, et le bouton « Ma ferme » retiré puisque
       la ferme est de nouveau au centre. */
    recadrerRef.current = () => {
      tientLaVue = false;
      retourVers = null;
      view.panX = 0;
      view.panZ = 0;
      applyCamera();
      if (egareRef.current) {
        egareRef.current = false;
        onEgareRef.current?.(false);
      }
    };

    const governor = makeFrameGovernor(applyQuality);
    let lastFrame = 0;

    function tick() {
      raf = requestAnimationFrame(tick);
      // Un onglet caché continue de recevoir des images sur certains
      // navigateurs : rien ne sert de peindre une scène que personne ne voit.
      if (document.hidden) return;
      const now = performance.now();
      // La toute première image n'a pas de précédente à comparer : la laisser
      // passer sans condition. La version d'avant lui appliquait un délai de
      // repli inférieur au seuil, sortait avant d'avoir horodaté l'image, et
      // se retrouvait à refuser indéfiniment de peindre — grille noire sur
      // tout appareil passé en réglage sobre.
      if (lastFrame && quality.maxFps && now - lastFrame < 1000 / quality.maxFps - 1) return;
      const delta = lastFrame ? now - lastFrame : 16;
      lastFrame = now;
      governor(delta);

      /*
       * Le rappel, une fois le doigt levé.
       *
       * Tant qu'on tient la vue, elle reste où on l'a tirée : rappeler sous le
       * doigt donnerait une image qui se débat contre le geste.
       */
      if (!tientLaVue) {
        const vise = retourVers;
        if (vise) {
          view.panX = pasRetour(view.panX, vise.x, delta, 190);
          view.panZ = pasRetour(view.panZ, vise.z, delta, 190);
          if (view.panX === vise.x && view.panZ === vise.z) retourVers = null;
          applyCamera();
        } else {
          const { dehors, cibleX, cibleZ } = horsBornes(view.panX, view.panZ, bornesVue);
          if (dehors) {
            view.panX = pasRetour(view.panX, cibleX, delta);
            view.panZ = pasRetour(view.panZ, cibleZ, delta);
            applyCamera();
          }
        }
        // Le bouton n'existe que quand il sert à quelque chose. Le seuil est
        // large : à une demi-parcelle près, la ferme est encore au centre.
        const loin = Math.hypot(view.panX, view.panZ) > 7;
        if (loin !== egareRef.current) {
          egareRef.current = loin;
          onEgareRef.current?.(loin);
        }
      }

      timer.update();
      const t = timer.getElapsed();
      if (!ambianceDuMoment || t - ambianceCalculee > 0.25) {
        ambianceDuMoment = calculerAmbiance(seasonRef.current);
        ambianceCalculee = t;
      }
      // Le volume de pluie suit le point visé, et couvre ce que l'on voit.
      centreMeteo.set(camera.position.x - viewSpan * 0.95, 0, camera.position.z - viewSpan * 0.95);
      const eclair = meteo3d.mettreAJour(
        delta / 1000,
        t,
        meteoCourante(weatherRef.current),
        centreMeteo,
        Math.max(30, (camera.right - camera.left) * 1.7),
      );
      appliquer(ambianceDuMoment, eclair);
      if (t - lampesVerifiees > 1) {
        lampesVerifiees = t;
        allumerLumieres(scene, ambianceDuMoment.lampes);
      }
      // La campagne suit le jour et la saison : un voisin moissonne le même
      // jour pour tout le monde, et l'hiver gèle ses champs comme les nôtres.
      if (campagne) {
        campagne.setJour(gameDayIndex(), seasonRef.current as never);
        /*
         * Ce que le joueur regarde décide de ce qui passe en détail plein.
         * On passe le point visé et non la position brute : au-delà des
         * bornes la vue est comprimée, et détailler ce qu'on ne voit pas
         * serait payer pour rien. `setCentreVue` ne travaille que si le choix
         * change — appelé à chaque image, il ne coûte qu'un tri de trente
         * distances.
         */
        campagne.setCentreVue(
          elastique(view.panX, bornesVue.xMin, bornesVue.xMax) + ileMonde.x,
          elastique(view.panZ, bornesVue.zMin, bornesVue.zMax) + ileMonde.z,
        );
        campagne.update(t);
        tScene = t;
        vie?.update(t, ambianceDuMoment.lampes, seasonRef.current === "WINTER");
      }
      decorJoueur.update(t);

      // Engins garés : moteur coupé. Ni roue, ni gyrophare, ni flottement —
      // c'est le contraste avec l'engin au travail qui dit lequel est occupé.
      for (const rig of vehicleRigs.values()) {
        rig.update({ t, distance: 0, working: false });
      }

      // Le champ respire : la houle suit la météo.
      cropField.update(t, windFor(weatherRef.current));

      // Les jauges avancent d'elles-mêmes : c'est leur raison d'être.
      if (growthBars.length > 0) {
        const now = Date.now();
        for (const bar of growthBars) updateGrowthBar(bar, now, t);
      }

      // Troupeaux : deux poses, et une vraie marche entre la porte et le pré.
      const herds = dataRef.current.grazing ?? [];
      // Les clés ne se refont que si la liste a changé : les bâtir à chaque
      // image nourrissait le ramasse-miettes, d'où des micro-saccades.
      if (herds !== troupeauxVus) {
        troupeauxVus = herds;
        clesTroupeaux.id = herds
          .map((h) => `${h.buildingId}:${h.animals}:${h.kind ?? "COW"}:${h.sheared ? 1 : 0}`)
          .join("|");
        clesTroupeaux.out = herds.map((h) => `${h.buildingId}:${h.out ? 1 : 0}`).join("|");
      }
      const nextIdKey = clesTroupeaux.id;
      const nextOutKey = clesTroupeaux.out;

      if (nextIdKey !== grazeIdKey) {
        grazeIdKey = nextIdKey;
        grazeOutKey = nextOutKey;
        for (const w of cowWalkers) {
          grazeGroup.remove(w.mesh);
          disposeObject3D(w.mesh);
        }
        cowWalkers.length = 0;

        for (const herd of herds) {
          const shown = Math.min(8, herd.animals);
          const kind = herd.kind ?? "COW";
          const barn = buildingRigs.find((b) => b.id === herd.buildingId)?.rig ?? null;
          barn?.group.updateMatrixWorld(true);
          const centre = new THREE.Vector3(
            ox + (herd.barn.originX + (herd.barn.w - 1) / 2) * step,
            0.1,
            oz + (herd.barn.originY + (herd.barn.h - 1) / 2) * step,
          );
          const hasPaddock = herd.paddock.w > 0 && herd.paddock.h > 0;
          const pre = hasPaddock
            ? new THREE.Vector3(
                ox + (herd.paddock.originX + (herd.paddock.w - 1) / 2) * step,
                0.1,
                oz + (herd.paddock.originY + (herd.paddock.h - 1) / 2) * step,
              )
            : null;
          // Les seuils appartiennent au bâtiment : ils tournent avec lui, et
          // ils tiennent compte des ouvertures réelles. Une étable en porte
          // trois — la façade et les deux flancs —, et l'enclos peut être de
          // n'importe quel côté : on retient donc celui qui lui fait face.
          // Prendre systématiquement le premier envoyait le troupeau dans le
          // bardage dès que le pré n'était pas devant.
          const seuils = barn
            ? barn.anchors("threshold").map((a) => a.getWorldPosition(new THREE.Vector3()))
            : [];
          const gate = nearestThreshold(seuils, pre);
          const gx = gate?.x ?? centre.x;
          const gz = gate?.z ?? centre.z + herd.barn.h * 0.4 * step;
          // Direction de sortie : du centre du bâtiment vers son seuil. Elle
          // suit donc la rotation, sans que la vue ait à la recalculer.
          const outward = new THREE.Vector3(gx - centre.x, 0, gz - centre.z);
          if (outward.lengthSq() < 1e-6) outward.set(0, 0, 1);
          outward.normalize();
          const side = new THREE.Vector3(outward.z, 0, -outward.x);

          for (let i = 0; i < shown; i++) {
            const rank = Math.floor(i / 4);
            const along = ((i % 4) - 1.5) * 0.26 * step;
            // Dedans : rangée de stalles derrière la façade. La bête y est
            // masquée une fois la porte refermée.
            const stall = new THREE.Vector3(gx, 0.1, gz)
              .addScaledVector(outward, -0.35 * step - rank * 0.3 * step)
              .addScaledVector(side, along);
            const spreadX = (((i % 3) - 1) * 0.55 + ((i * 0.13) % 0.4)) * step;
            const spreadZ = ((Math.floor(i / 3) - 1) * 0.55 + ((i * 0.21) % 0.4)) * step;
            // Dehors : le pré s'il en existe un, sinon la cour du bâtiment —
            // dans tous les cas, sur une case qui appartient à l'élevage.
            const paddock = pre
              ? new THREE.Vector3(pre.x + spreadX, 0.1, pre.z + spreadZ)
              : new THREE.Vector3(gx, 0.1, gz)
                  .addScaledVector(outward, 0.12 * step + rank * 0.24 * step)
                  .addScaledVector(side, along * 1.3);
            const mesh = meshForHerd(kind, Boolean(herd.sheared), {
              welfare: herd.welfare,
              // Chaque bête n'est pas au même point du cycle : sans ce décalage
              // huit pis identiques trahissent la copie.
              yield: Math.max(0, Math.min(1, (herd.yield ?? 0) * (0.7 + ((i * 0.37) % 0.6)))),
            });
            const base = kind === "HEN" ? 0.55 : kind === "SHEEP" ? 0.75 : 0.85;
            mesh.scale.setScalar(cellSize * base);
            const here = herd.out ? paddock : stall;
            mesh.position.copy(here);
            mesh.visible = Boolean(herd.out);
            grazeGroup.add(mesh);
            cowWalkers.push({
              mesh,
              stall: stall.clone(),
              gate: new THREE.Vector3(gx, 0.1, gz).addScaledVector(side, along * 0.5),
              paddock: paddock.clone(),
              walkFrom: here.clone(),
              walkTo: here.clone(),
              walkT0: -10,
              walkDur: 2.6,
              wander: i * 1.7,
              kind,
              buildingId: herd.buildingId,
              wantOut: Boolean(herd.out),
              // Le pas se règle sur la distance parcourue, comme les roues des
              // engins : deux bêtes à la même vitesse posent le pied ensemble.
              dist: 0,
              last: here.clone(),
              scale: cellSize * base,
              // À l'étable, une bête sur trois est couchée. Un troupeau
              // entièrement debout dans le noir n'a jamais existé.
              rests: i % 3 === 0,
            });
          }
        }
      } else if (nextOutKey !== grazeOutKey) {
        grazeOutKey = nextOutKey;
        let wi = 0;
        for (const herd of herds) {
          const shown = Math.min(8, herd.animals);
          for (let i = 0; i < shown; i++) {
            const w = cowWalkers[wi++];
            if (!w) continue;
            const nextOut = Boolean(herd.out);
            if (w.wantOut === nextOut) continue;
            w.wantOut = nextOut;
            w.walkFrom.set(w.mesh.position.x, 0.1, w.mesh.position.z);
            w.walkTo.copy(nextOut ? w.paddock : w.stall);
            // Le troupeau s'écoule par la porte : chaque bête part un peu
            // après la précédente, et la marche laisse le temps au vantail de
            // s'ouvrir devant elle.
            w.walkT0 = t + 0.45 + i * 0.38;
            w.walkDur = 2.6;
          }
        }
      }

      const signals = dataRef.current.yardSignals ?? [];
      /* —— Les caisses livrées ——
         Elles ne passent pas par la reconstruction de scène : une commande
         arrive et repart au rythme du joueur, pas à celui des dixièmes de
         progression des cultures. On les tient donc à jour ici, chaque image. */
      {
        const maintenant = Date.now();
        const attendues = (dataRef.current.supplies ?? []).filter(
          (c) => c.arrivesAt <= maintenant,
        );
        const vues = new Set(attendues.map((c) => c.id));
        for (const c of attendues) {
          let mesh = crates.get(c.id);
          if (!mesh) {
            mesh = makeSupplyCrate(SUPPLY_COLORS[c.commodity] ?? 0xcbbf9a, {
              nom: GOOD_DEFS[c.commodity as TradeGood]?.name ?? "Livraison",
            });
            mesh.scale.setScalar(cellSize);
            supplyGroup.add(mesh);
            crates.set(c.id, mesh);
            mesh.userData.pose = maintenant;
            mesh.userData.supplyId = c.id;
            mesh.userData.commodite = c.commodity;
            mesh.traverse((o) => {
              o.userData.supplyId = c.id;
            });
            crateTargets.push(mesh);
          }
          // `x` et `y` d'une livraison désignent une place de la cour, hors
          // grille : plus une case de champ. Sans place connue — une commande
          // d'avant la sortie de la cour —, on la pose devant l'ouverture.
          const place = deliverySpots[c.y * YARD_W + c.x] ?? deliverySpots[0];
          const px = place ? place.x : ox - step;
          const pz = place ? place.z : parkingGateZ;
          // Elle tombe du ciel sur un tiers de seconde, puis rebondit une fois :
          // c'est ce qui dit « on vient de la déposer » sans camion à animer.
          const age = (maintenant - (mesh.userData.pose as number)) / 1000;
          const chute = age < 0.34 ? (1 - age / 0.34) ** 2 * 1.6 * cellSize : 0;
          const rebond = age >= 0.34 && age < 0.7 ? Math.sin((age - 0.34) / 0.36 * Math.PI) * 0.06 * cellSize : 0;
          mesh.position.set(px, yardDeck + 0.02 + chute + rebond, pz);
          // Un léger balancement tant qu'elle attend : elle réclame un geste.
          mesh.rotation.y = Math.sin(t * 1.4 + c.x) * 0.08;
          // La flèche rebondit et clignote, en phase d'une caisse à l'autre
          // décalée pour qu'une rangée de livraisons ne batte pas d'un bloc.
          const fleche = mesh.getObjectByName("caisse-fleche");
          if (fleche && !mesh.userData.eteinte) {
            const phase = t * 3.2 + c.x * 0.7;
            fleche.position.y = 0.72 + Math.abs(Math.sin(phase)) * 0.3;
            fleche.rotation.y = -mesh.rotation.y;
            const m = (fleche.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial;
            m.opacity = 0.55 + 0.45 * (0.5 + 0.5 * Math.cos(phase * 0.5));
          }
        }
        /* Les transports : du stockage vers le bâtiment qui reçoit. On les
           lance une fois, à leur apparition, et on les oublie ensuite — la
           liste côté application n'est qu'un signal de départ. */
        for (const h of dataRef.current.hauls ?? []) {
          if (partis.has(h.id)) continue;
          partis.add(h.id);
          const cible = new THREE.Vector3(ox + (h.x + 0.5) * step, 0.25, oz + (h.y + 0.5) * step);
          const mesh = makeSupplyCrate(SUPPLY_COLORS[h.commodity] ?? 0xcbbf9a);
          mesh.scale.setScalar(cellSize * 0.8);
          supplyGroup.add(mesh);
          vols.push({ mesh, from: storagePoint(cible), to: cible, t0: t });
        }

        for (const [id, mesh] of crates) {
          if (vues.has(id)) continue;
          crates.delete(id);
          eteindreCaisse(mesh);
          const rang = crateTargets.indexOf(mesh);
          if (rang >= 0) crateTargets.splice(rang, 1);
          // Rentrée à la main : l'attelage vient la chercher. Rangée d'elle-même
          // au bout du délai, elle s'envole comme avant — personne n'a rien
          // demandé, inutile de sortir un tracteur.
          if (mesh.userData.cliquee && lancerConvoi(mesh, String(mesh.userData.commodite ?? ""), t)) {
            continue;
          }
          // Rangée : elle s'envole vers le bâtiment qui la stocke.
          const cible = storagePoint(mesh.position);
          vols.push({ mesh, from: mesh.position.clone(), to: cible, t0: t });
        }
        animerConvois(t, delta / 1000);
        if (vols.length > 0) {
          vols = vols.filter((v) => {
            const u = Math.min(1, (t - v.t0) / 0.9);
            const e = u * u * (3 - 2 * u);
            v.mesh.position.lerpVectors(v.from, v.to, e);
            // Une trajectoire en cloche : une caisse qui glisse au sol n'a pas
            // l'air rangée, elle a l'air poussée.
            v.mesh.position.y += Math.sin(e * Math.PI) * 0.9 * cellSize;
            v.mesh.scale.setScalar(cellSize * (1 - e * 0.75));
            v.mesh.rotation.y += 0.14;
            if (u >= 1) {
              supplyGroup.remove(v.mesh);
              disposeObject3D(v.mesh);
              return false;
            }
            return true;
          });
        }
      }

      const piles = dataRef.current.manurePiles ?? [];
      const nextPickupKey = [
        ...signals.map((s) => `${s.kind}:${s.originX}:${s.originY}`),
        ...piles.map((p) => `m:${p.buildingId}:${p.fill.toFixed(2)}`),
      ].join("|");
      if (nextPickupKey !== pickupKey) {
        pickupKey = nextPickupKey;
        while (pickupGroup.children.length) {
          const c = pickupGroup.children[0];
          pickupGroup.remove(c);
          disposeObject3D(c);
        }
        for (const sig of signals) {
          const mesh = sig.kind === "eggs" ? makeEggCrate() : makeWoolBale();
          const px = ox + (sig.originX + sig.w / 2) * step + 0.28 * step;
          const pz = oz + (sig.originY + sig.h) * step + 0.12 * step;
          mesh.position.set(px, 0.1, pz);
          mesh.scale.setScalar(cellSize);
          // Une caisse posée sur l'herbe ne dit pas ce qu'elle contient.
          const tag = makeTag(sig.kind === "eggs" ? "Œufs à ramasser" : "Laine à ramasser");
          tag.position.set(px, 0.1 + 0.42 * cellSize, pz);
          pickupGroup.add(tag);
          pickupGroup.add(mesh);
        }
        for (const pile of piles) {
          if (pile.fill <= 0.02) continue;
          const mesh = makeManurePile(pile.fill);
          /**
           * Le tas se pose au **centre d'une case**, pas entre deux.
           *
           * Il était décalé de 0,38 case : posé à cheval, aucun clic ne
           * pouvait le désigner — on touchait le tas et le jeu répondait
           * « sol labouré », ce qui décrit la case voisine. Une chose qu'on
           * voit doit occuper une case, sans quoi elle n'est pas dans le
           * jeu, elle est dessus.
           */
          const px = ox + (pile.originX + 0.5) * step;
          const pz = oz + (pile.originY + pile.h + 0.5) * step;
          mesh.position.set(px, 0.1, pz);
          mesh.scale.setScalar(cellSize);
          // Le tas brun n'a plus d'étiquette permanente : elle répondait à
          // « je comprends pas ce que c'est » en accrochant un panneau sur la
          // ferme, ce qui est cher payé pour une question qu'on ne se pose
          // qu'une fois. C'est le clic qui répond maintenant, comme pour tout
          // le reste — voir `describeCell`.
          pickupGroup.add(mesh);
        }
      }

      for (const w of cowWalkers) {
        const raw = (t - w.walkT0) / w.walkDur;
        const progress = Math.min(1, Math.max(0, raw));
        const eased = progress * progress * (3 - 2 * progress);
        const walking = progress > 0.02 && progress < 0.98;
        // Le trajet s'incurve vers le seuil : en ligne droite, une bête sort
        // par le pignon. La porte est le point de passage, pas une décoration.
        const u = eased;
        const bend = 2 * (1 - u) * u;
        w.mesh.position.set(
          (1 - u) * w.walkFrom.x + u * w.walkTo.x + bend * (w.gate.x - (w.walkFrom.x + w.walkTo.x) / 2),
          0.1,
          (1 - u) * w.walkFrom.z + u * w.walkTo.z + bend * (w.gate.z - (w.walkFrom.z + w.walkTo.z) / 2),
        );
        // Une bête rentrée n'est pas plantée devant la grange : elle est
        // dedans, donc invisible une fois le vantail refermé.
        w.mesh.visible = w.wantOut || progress < 0.9;
        if (walking) {
          w.mesh.position.y = 0.1 + Math.abs(Math.sin(t * 9 + w.wander)) * 0.04 * step;
        } else if (w.wantOut) {
          w.mesh.position.x += Math.sin(t * 0.35 + w.wander) * 0.1 * step;
          w.mesh.position.z += Math.cos(t * 0.28 + w.wander) * 0.1 * step;
        } else {
          w.mesh.position.x += Math.sin(t * 0.25 + w.wander) * 0.03 * step;
          w.mesh.position.z += Math.cos(t * 0.2 + w.wander) * 0.03 * step;
        }
        const graze =
          w.wantOut && !walking ? Math.min(1, Math.max(0, (t - w.walkT0 - w.walkDur) / 0.4)) : 0;
        // Distance réellement parcourue, ramenée à l'échelle de la bête : la
        // foulée est cotée dans le repère du modèle, pas dans celui du monde.
        w.dist += w.mesh.position.distanceTo(w.last) / Math.max(0.0001, w.scale);
        w.last.copy(w.mesh.position);
        applyHerdPose(w.mesh, w.kind, graze, walking, t, w.wander, w.dist, w.rests && !w.wantOut);
        const dir = walking
          ? w.walkTo.clone().sub(w.walkFrom)
          : new THREE.Vector3(w.wantOut ? 1 : 0.2, 0, w.wantOut ? 0.2 : 1);
        w.mesh.rotation.y = Math.atan2(dir.x, dir.z) + (walking ? Math.sin(t * 8 + w.wander) * 0.12 : 0);
        w.mesh.rotation.x = 0;
      }

      // Les vantaux appartiennent au bâtiment : c'est lui qu'on ouvre, pas un
      // panneau posé devant. Une porte reste ouverte tant qu'une bête est
      // dehors ou en chemin, et se referme derrière la dernière rentrée.
      for (const b of buildingRigs) {
        const mine = cowWalkers.filter((w) => w.buildingId === b.id);
        const open = mine.some((w) => {
          const p = Math.min(1, Math.max(0, (t - w.walkT0) / w.walkDur));
          return w.wantOut || p < 1;
        });
        b.rig.update({ t, doorOpen: open ? 1 : 0 });
      }

      // Pulse cases (flash ~0.55s)
      const { pulseCells: pc, activeWork: aw } = dataRef.current;
      const pulseKey = pc.map((c) => `${c.x},${c.y}`).join("|");
      if (pulseKey !== prevPulseKey.current) {
        prevPulseKey.current = pulseKey;
        if (pulseKey) pulseStartRef.current = t;
      }
      const pulseAge = t - pulseStartRef.current;
      const pulseActive = pulseKey.length > 0 && pulseAge < 0.55;
      const pulseSet = new Set(pc.map((c) => key(c.x, c.y)));
      const { hoverCell: hc, selected: sel } = dataRef.current;
      const hoverKey = hc ? key(hc.x, hc.y) : null;
      const selSet = new Set(sel.map((s) => key(s.x, s.y)));
      const hoverPulse = 0.45 + Math.sin(t * 7) * 0.18;
      const selPulse = 0.55 + Math.sin(t * 4.5) * 0.14;

      syncPreviewFootprint();

      const enConstruction = Boolean(dataRef.current.construction?.actif);
      dalles.animer((k, repos, out) => {
        out.copy(repos);
        const friche = fricheCles.has(k);
        const picked = !friche && selSet.has(k);
        if (picked) out.lerp(selectColor, selPulse);
        // La friche ne se vise qu'en construction : c'est là qu'on l'achète.
        if (k === hoverKey && (!friche || enConstruction)) out.lerp(hoverColor, hoverPulse);
        if (pulseActive && pulseSet.has(k)) {
          const w = Math.sin((pulseAge / 0.55) * Math.PI);
          out.lerp(pulseColor, 0.55 * w);
        }
        // Le relief suit la sélection.
        return picked ? SELECT_LIFT : 0;
      });
      /* Le mode construction se redessine quand son état change — le parent
         en garde l'identité tant que rien ne bouge. */
      const etatConstruction = dataRef.current.construction ?? null;
      if (etatConstruction !== constructionMontee) {
        // Entrer ou sortir du mode recadre : le panneau paraît ou s'en va.
        if (Boolean(etatConstruction?.actif) !== Boolean(constructionMontee?.actif)) {
          applyCamera();
          window.setTimeout(applyCamera, 380);
        }
        constructionMontee = etatConstruction;
        const { gw: w2, gh: h2, x0: bx, y0: by } = dimsIle();
        const etat = etatConstruction ?? { actif: false, lots: [], lotSurvole: null, fantome: [], objetFantome: null, selection: null };
        const bornesIle = dataRef.current.bornes ?? { minX: bx, minY: by, maxX: bx + w2, maxY: by + h2 };
        domaine3d.majConstruction(etat, bornesIle, cellWorldPos, step);
        campagne3d.majConstruction(etat, bornesIle, cellWorldPos, step);
      }
      domaine3d.animer(t);
      campagne3d.animer(t);

      // Engin de travail : parcours des cases, rang par rang.
      const workKey = aw
        ? `${aw.type}:${aw.haul ? "H" : ""}:${aw.cargo ?? ""}:${aw.tier ?? 1}:${aw.cells.map((c) => `${c.x},${c.y}`).join("|")}`
        : "";
      if (workKey !== prevWorkKey.current) {
        prevWorkKey.current = workKey;
        clearWorkVehicle();
        if (aw && aw.cells.length) {
          workStartRef.current = t;
          // Un outil traîné arrive attelé : un déchaumeur qui traverse le
          // champ tout seul ne trompe personne.
          workRig = createMachineRig(aw.haul ? "TRACTOR" : aw.type, {
            towed: !aw.haul && isTowedImplement(aw.type),
            shadows: quality.shadows,
            condition: aw.condition ?? undefined,
            tier: asTier(aw.tier),
          });
          if (aw.haul) hitchTrailer(workRig, aw.cargo);
          workRig.group.scale.setScalar(
            MACHINE_SCALE * machineMeshScale(asTier(aw.tier)),
          );
          workGroup.add(workRig.group);
          workTravelled = 0;
          workHeading = null;
          lastWorkPos = null;
          // On ne traverse pas un champ en diagonale. L'engin descend un rang
          // d'un bout à l'autre, tourne, et remonte le suivant en sens
          // inverse : c'est le va-et-vient d'un vrai chantier, et cela se lit
          // immédiatement comme un travail méthodique plutôt qu'un vol plané.
          workPath = [...aw.cells].sort((p, q) =>
            p.y !== q.y ? p.y - q.y : (p.y % 2 === 0 ? p.x - q.x : q.x - p.x),
          );
          /*
           * L'acheminement : la cour, le portail, puis la première case.
           *
           * Le travail ne commence qu'au bout — `workStartRef` est décalé
           * d'autant — et le trajet est en équerre, comme le retour. Sans
           * cour bâtie, il n'y a pas d'où partir : l'engin se pose alors sur
           * sa première case, comme avant.
           */
          const approcheS = Math.max(0, aw.approcheMs ?? 0) / 1000;
          workStartRef.current = t + approcheS;
          arrivee = null;
          if (approcheS > 0.2 && parkingSlots.length && workPath.length) {
            // La place qu'il vient de quitter — et celle où `rentrerAuGarage`
            // le ramènera. Même calcul des deux côtés, sinon il partirait
            // d'une case et reviendrait dans une autre.
            const place =
              parkingSlots[
                Math.min(dataRef.current.parked.length, parkingSlots.length - 1)
              ];
            const premiere = cellWorldPos(workPath[0]!.x, workPath[0]!.y);
            if (place) {
              workRig.group.position.set(place.x, yardDeck, place.z);
              workRig.group.rotation.y = parkingHeading;
              /*
               * Sur une parcelle achetée, la route et son chemin d'accès.
               *
               * L'équerre du siège — descendre au portail, traverser — ne
               * vaut que là où la cour touche le champ. Une parcelle achetée
               * est parfois à trois champs de là : en équerre, l'engin
               * traversait les cultures des voisins. Il prend la desserte,
               * la route, puis le chemin d'accès de la parcelle.
               */
              const parRoute = trajetParLaRoute(place);
              arrivee = {
                chemin: parRoute
                  ? [...parRoute, { x: premiere.px, z: premiere.pz, y: MACHINE_GROUND }]
                  : [
                      { x: place.x, z: place.z, y: yardDeck },
                      { x: place.x, z: parkingGateZ, y: yardDeck },
                      { x: premiere.px, z: parkingGateZ, y: MACHINE_GROUND },
                      { x: premiere.px, z: premiere.pz, y: MACHINE_GROUND },
                    ],
                debut: t,
                fin: t + approcheS,
                distance: 0,
              };
            }
          }
        } else {
          workPath = [];
          arrivee = null;
        }
      }
      if (arrivee && workRig) {
        /*
         * L'acheminement, avant le premier sillon. Même interpolation que le
         * retour : vitesse adoucie aux deux bouts, roues entraînées par la
         * distance réellement parcourue, cap donné par le déplacement.
         */
        const brut = Math.min(1, (t - arrivee.debut) / Math.max(0.001, arrivee.fin - arrivee.debut));
        const u = brut * brut * (3 - 2 * brut);
        const segments = arrivee.chemin.length - 1;
        const f = u * segments;
        const i0 = Math.min(segments - 1, Math.floor(f));
        const local = f - i0;
        const a = arrivee.chemin[i0]!;
        const b = arrivee.chemin[i0 + 1]!;
        const px = a.x + (b.x - a.x) * local;
        const pz = a.z + (b.z - a.z) * local;
        const py = a.y + (b.y - a.y) * local;
        const g = workRig.group;
        const avance = Math.hypot(px - g.position.x, pz - g.position.z);
        arrivee.distance += avance;
        if (avance > 1e-5) g.rotation.y = Math.atan2(-(pz - g.position.z), px - g.position.x);
        g.position.set(px, py, pz);
        g.visible = true;
        // `working: false` : l'outil est relevé tant qu'on roule sur la route.
        workRig.update({ t, distance: arrivee.distance, working: false, steer: 0 });
        workDust.update(delta / 1000, px, py + 0.03, pz, brut < 1);
        if (workRig.exhaust) {
          workRig.exhaust.getWorldPosition(exhaustPoint);
          workGroup.worldToLocal(exhaustPoint);
          workSmoke.update(delta / 1000, exhaustPoint.x, exhaustPoint.y, exhaustPoint.z, true);
        }
        if (brut >= 1) arrivee = null;
      } else if (workRig && workPath.length) {
        const dt = delta / 1000;
        const duration = workAnimationMs(workPath.length, aw?.durationMs) / 1000;
        const raw = Math.min(1, (t - workStartRef.current) / duration);
        // Démarrage et arrêt adoucis : un engin ne passe pas de zéro à sa
        // vitesse de travail en une image. Les roues suivent la distance,
        // elles accélèrent donc avec lui.
        const u = raw * raw * (3 - 2 * raw);
        const n = workPath.length;
        const f = u * Math.max(1, n - 1);
        const i0 = Math.min(n - 1, Math.floor(f));
        const i1 = Math.min(n - 1, i0 + 1);
        const local = f - i0;
        const a = workPath[i0];
        const b = workPath[i1];
        const pa = cellWorldPos(a.x, a.y);
        const pb = cellWorldPos(b.x, b.y);
        const px = pa.px + (pb.px - pa.px) * local;
        const pz = pa.pz + (pb.pz - pa.pz) * local;

        // La distance réellement parcourue entraîne roues, disques et
        // rabatteur : ils tournent à la vitesse de l'engin, et calent avec lui.
        const stepX = lastWorkPos ? px - lastWorkPos.x : 0;
        const stepZ = lastWorkPos ? pz - lastWorkPos.z : 0;
        workTravelled += Math.hypot(stepX, stepZ);
        // Cap : l'engin regarde vers +X dans son repère, d'où le −dz.
        const fallback = workHeading ?? Math.atan2(-(pb.pz - pa.pz), pb.px - pa.px);
        const heading = Math.hypot(stepX, stepZ) > 1e-5 ? Math.atan2(-stepZ, stepX) : fallback;
        const steer = workHeading === null ? 0 : shortestAngle(heading - workHeading);
        workHeading = heading;
        lastWorkPos = { x: px, z: pz };

        const working = u < 1;
        const ha = altitude(a.x, a.y);
        const py = ha + (altitude(b.x, b.y) - ha) * local;
        workRig.group.position.set(px, MACHINE_GROUND + py, pz);
        workRig.group.rotation.y = heading;
        workRig.group.visible = true;
        workRig.update({
          t,
          distance: workTravelled,
          working,
          steer: Math.max(-1, Math.min(1, steer * 6)),
          // Moissonneuse : la trémie se vide sur la fin du chantier.
          unloading: aw?.type === "HARVESTER" && u > 0.62,
        });

        // La coupe se voit : les brins des cases franchies se couchent au
        // passage, au lieu que le champ entier disparaisse d'un coup.
        if (aw?.type === "HARVESTER" || aw?.cut === "harvest" || aw?.cut === "mow") {
          for (let i = 0; i <= i0; i++) cropField.cut(workPath[i].x, workPath[i].y, t);
        }

        // Poussière au sol, fumée au pot : tant que l'engin roule.
        const rear =
          workRig.length * MACHINE_SCALE * machineMeshScale(asTier(aw?.tier)) * 0.5;
        workDust.update(
          dt,
          px - Math.cos(heading) * rear,
          MACHINE_GROUND + py + 0.03,
          pz + Math.sin(heading) * rear,
          working,
        );
        if (workRig.exhaust) {
          workRig.exhaust.getWorldPosition(exhaustPoint);
          workGroup.worldToLocal(exhaustPoint);
          workSmoke.update(dt, exhaustPoint.x, exhaustPoint.y, exhaustPoint.z, working);
        }

        // Projections : chaque machine lance ce qu'elle travaille, depuis la
        // pièce qui le produit. Cadencées, jamais une gerbe par image.
        emitClock += dt;
        if (working && projections && emitClock > 0.045) {
          emitClock = 0;
          const rearX = -Math.cos(heading);
          const rearZ = Math.sin(heading);
          const anchorWorld = (node: THREE.Object3D) => {
            node.getWorldPosition(anchorPoint);
            workGroup.worldToLocal(anchorPoint);
            return anchorPoint;
          };

          if (aw?.type === "HARVESTER") {
            // Le grain saute du bec de coupe vers la trémie, en parabole.
            for (const reel of workRig.anchors("reel")) {
              const q = anchorWorld(reel);
              for (let k = 0; k < 3; k++) {
                grainSpray.emit(
                  q.x + (Math.random() - 0.5) * 0.3,
                  q.y,
                  q.z + (Math.random() - 0.5) * 0.3,
                  rearX * (0.5 + Math.random() * 0.4),
                  1.5 + Math.random() * 0.5,
                  rearZ * (0.5 + Math.random() * 0.4),
                );
              }
            }
            // Vidange : le grain coule de la vis en flux serré.
            if (u > 0.62) {
              for (const auger of workRig.anchors("auger")) {
                const q = anchorWorld(auger);
                grainSpray.emit(
                  q.x + (Math.random() - 0.5) * 0.06,
                  q.y - 0.05,
                  q.z + (Math.random() - 0.5) * 0.06,
                  0,
                  -0.4,
                  0,
                );
              }
            }
          } else if (aw?.type === "DISC_HARROW") {
            // La terre part vers l'arrière, à ras du sol.
            for (const gang of workRig.anchors("gang")) {
              const q = anchorWorld(gang);
              for (let k = 0; k < 2; k++) {
                soilSpray.emit(
                  q.x,
                  q.y + 0.02,
                  q.z,
                  rearX * (0.6 + Math.random() * 0.6) + (Math.random() - 0.5) * 0.3,
                  0.7 + Math.random() * 0.6,
                  rearZ * (0.6 + Math.random() * 0.6) + (Math.random() - 0.5) * 0.3,
                );
              }
            }
          } else if (aw?.type === "SPREADER") {
            // Engrais : chaque disque envoie son éventail dans son sens.
            for (const disc of workRig.anchors("spinner")) {
              const q = anchorWorld(disc);
              const dir = (disc.userData.spin as number) || 1;
              for (let k = 0; k < 4; k++) {
                const spread = heading + Math.PI + dir * (0.4 + Math.random() * 1.1);
                const speed = 1.2 + Math.random() * 0.9;
                fertSpray.emit(
                  q.x,
                  q.y,
                  q.z,
                  Math.cos(spread) * speed,
                  0.5 + Math.random() * 0.4,
                  -Math.sin(spread) * speed,
                );
              }
            }
          }
        }
        /*
         * Dernière case franchie : l'engin change de mains.
         *
         * Le passage se fait **à la fin** du bloc, une fois tous les usages de
         * `workRig` derrière nous : `rentrerAuGarage` le met à `null`, et le
         * lire plus haut planterait la boucle de rendu.
         */
        if (!working && !retour && !rentrerAuGarage(t)) {
          // Pas de cour où se ranger — elle n'est pas encore bâtie. On en
          // revient au comportement d'avant, faute de destination.
          workRig.group.visible = false;
        }
      } else {
        workDust.update(delta / 1000, 0, 0, 0, false);
        workSmoke.update(delta / 1000, 0, 0, 0, false);
      }

      if (retour) {
        /*
         * Trajet en équerre, à vitesse adoucie aux deux bouts. Les roues
         * tournent de la distance vraiment parcourue, comme au champ : un
         * engin qui glisse sans que ses roues suivent se remarque tout de
         * suite.
         */
        // La cour a pu se redessiner depuis le départ : on remasque à chaque
        // image plutôt que de retenir un objet qui n'existe peut-être plus.
        const dejaGaree = parkedSlotGroups[retour.cible];
        if (dejaGaree) dejaGaree.visible = false;
        const brut = Math.min(1, (t - retour.debut) / RETOUR_S);
        const u = brut * brut * (3 - 2 * brut);
        const segments = retour.chemin.length - 1;
        const f = u * segments;
        const i0 = Math.min(segments - 1, Math.floor(f));
        const local = f - i0;
        const a = retour.chemin[i0];
        const b = retour.chemin[i0 + 1];
        const px = a.x + (b.x - a.x) * local;
        const pz = a.z + (b.z - a.z) * local;
        const py = a.y + (b.y - a.y) * local;
        const g = retour.rig.group;
        const dx = px - g.position.x;
        const dz = pz - g.position.z;
        const avance = Math.hypot(dx, dz);
        retour.distance += avance;
        // Arrivé à sa place, il se range dans le sens des autres ; en chemin,
        // il regarde où il va. Le cap n'est pas repris quand il ne bouge plus,
        // sinon l'engin pivoterait au hasard sur les derniers centimètres.
        if (brut >= 1) g.rotation.y = parkingHeading;
        else if (avance > 1e-5) g.rotation.y = Math.atan2(-dz, dx);
        g.position.set(px, py, pz);
        retour.rig.update({ t, distance: retour.distance, working: false, steer: 0 });
        if (brut >= 1) {
          // La donnée a rattrapé l'animation : l'engin garé est désormais
          // dessiné par la cour, celui-ci n'a plus lieu d'être.
          if (dejaGaree) dejaGaree.visible = true;
          workGroup.remove(retour.rig.group);
          retour.rig.dispose();
          retour = null;
        }
      }

      grainSpray.update(delta / 1000);
      soilSpray.update(delta / 1000);
      fertSpray.update(delta / 1000);
      // La cheminée de la ferme fume en continu, doucement.
      chimneySmoke.update(
        delta / 1000,
        chimneyPos?.x ?? 0,
        chimneyPos?.y ?? 0,
        chimneyPos?.z ?? 0,
        chimneyPos !== null,
      );

      const { workers: fieldWorkers } = dataRef.current;
      for (const worker of fieldWorkers) {
        const mesh = farmerMeshes.get(worker.id);
        if (!mesh) continue;
        let px: number;
        let pz: number;
        let facing = 0;
        let py = 0;
        if (worker.working && workRig && workPath.length && workRig.group.visible) {
          px = workRig.group.position.x + 0.38;
          pz = workRig.group.position.z + 0.22;
          py = workRig.group.position.y - MACHINE_GROUND;
          facing = workRig.group.rotation.y;
        } else {
          const pos = cellWorldPos(worker.x, worker.y);
          px = pos.px;
          pz = pos.pz;
          py = altitude(worker.x, worker.y);
        }
        mesh.position.set(px, TILE_TOP + py, pz);
        mesh.rotation.y = facing + Math.sin(t * 2.4) * 0.08;
        mesh.position.y = TILE_TOP + py + Math.abs(Math.sin(t * (worker.working ? 8 : 2.2))) * (worker.working ? 0.04 : 0.015);
      }

      if (renderer.shadowMap.enabled) {
        imageOmbre = (imageOmbre + 1) % 3;
        if (imageOmbre === 0) renderer.shadowMap.needsUpdate = true;
      }
      renderer.render(scene, camera);
      // Pour les essais : la scène, pour compter ce qui pèse.
      (window as unknown as { __scene?: unknown }).__scene = scene;
      // Pour les essais : le coût de l'image (appels de dessin, triangles).
      (window as unknown as { __rendu?: unknown }).__rendu = {
        appels: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        geometries: renderer.info.memory.geometries,
        ombres: renderer.shadowMap.enabled,
        resolution: renderer.getPixelRatio(),
      };
    }
    tick();

    // Un minuteur rappelait `layout()` trois fois par seconde, ce qui
    // reconstruisait dalles, cultures, engins et bâtiments en continu et
    // annulait purement et simplement la signature de scène censée l'éviter.
    // Tout ce qui change l'apparence figure dans cette signature ; le reste —
    // survol, sélection, aperçu de pose, météo, troupeaux au pré — est animé
    // image par image dans `tick`, sans reconstruction.
    layoutRef.current = layout;

    return () => {
      cancelAnimationFrame(raf);
      decorJoueur.dispose();
      decorJoueurRef.current = null;
      layoutRef.current = null;
      recadrerRef.current = null;
      if (controle) controle.current = null;
      for (const cv of convois) {
        workGroup.remove(cv.rig.group);
        cv.rig.dispose();
        disposeObject3D(cv.caisse);
      }
      convois.length = 0;
      // La vue disparaît : le bouton de recentrage n'a plus rien à commander.
      if (egareRef.current) {
        egareRef.current = false;
        onEgareRef.current?.(false);
      }
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointercancel", onPointerUp);
      renderer.domElement.removeEventListener("pointerleave", onPointerLeave);
      renderer.domElement.removeEventListener("contextmenu", onContextMenu);
      window.removeEventListener("keydown", onSpaceDown);
      window.removeEventListener("keyup", onSpaceUp);
      window.removeEventListener("blur", onBlur);
      renderer.domElement.removeEventListener("wheel", onWheel);
      renderer.domElement.removeEventListener("touchmove", onTouchMove);
      renderer.domElement.removeEventListener("touchend", sansClicFantome);
      while (previewGroup.children.length) {
        const c = previewGroup.children[0];
        previewGroup.remove(c);
        disposeObject3D(c);
      }
      // La campagne : deux modèles d'engin, quatre voitures et trois nappes.
      // Sans cela, chaque changement de parcelle en laissait un jeu derrière.
      campagne?.dispose();
      campagne = null;
      vie?.dispose();
      vie = null;
      scene.remove(campagneGroup);
      clearWorkVehicle();
      // L'engin qui rentrait au garage n'appartient plus à `workRig` : sans
      // cette ligne, sa géométrie survivrait au démontage de la scène.
      if (retour) {
        workGroup.remove(retour.rig.group);
        retour.rig.dispose();
        retour = null;
      }
      workDust.dispose();
      workSmoke.dispose();
      grainSpray.dispose();
      meteo3d.dispose();
      soilSpray.dispose();
      fertSpray.dispose();
      chimneySmoke.dispose();
      cropField.dispose();
      releaseEnvironment();
      // Marquée partagée pour survivre aux reconstructions de scène, la
      // géométrie de dalle doit être libérée explicitement au démontage.
      sharedTile?.geo.dispose();
      sharedTile = null;
      dalles.dispose();
      domaine3d.dispose();
      campagne3d.dispose();
      plowedMap.dispose();
      disposeThreeScene(scene);
      disposeRenderer(renderer, el);
    };
  }, []);

  /**
   * Signature de ce qui change réellement la scène.
   *
   * La parcelle est rechargée toutes les quatre secondes et renvoie des objets
   * neufs à chaque fois, même quand rien n'a bougé. Or `layout()` détruit et
   * reconstruit les 144 dalles, les cultures, les engins et les bâtiments :
   * sans ce garde-fou, le jeu s'interrompait un tiers de seconde à chaque
   * sondage, indéfiniment.
   */
  const sceneKey = useMemo(() => {
    const c = cells
      .map(
        (x) =>
          `${x.x},${x.y},${x.kind},${x.crop ?? ""},${x.fieldStage ?? ""},${x.machineType ?? ""},${x.hasStubble ? 1 : 0},${x.residuePasses ?? 0},${Math.round((x.weedPressure ?? 0) * 10)},${x.harvestsSincePlow ?? 0},${Math.round((x.strawTons ?? 0) * 10)},${x.baleCount ?? 0},${x.sol ?? ""},${x.revetement ?? ""},${x.forme ?? 0},${x.niveau ?? 0},${x.fleurie ? 1 : 0},${x.sol === "BOIS" ? `${x.boiseDepuis ?? ""}:${Math.floor(croissanceBois(x.boiseDepuis ?? null) * 20)}` : ""}`,
      )
      .join("|");
    const b = buildings
      .map((x) => `${x.id},${x.type},${x.level ?? 1},${x.originX},${x.originY},${x.rotation ?? 0}`)
      .join("|");
    // Le palier de maturité donne la couleur, la progression donne la hauteur
    // du plant. Cette dernière est continue : on l'arrondit au dixième, sans
    // quoi la scène se reconstruirait à chaque sondage pour un plant qui a
    // grandi d'un pixel. Un blé pousse en trois minutes, soit un redimen-
    // sionnement toutes les vingt secondes — largement assez pour qu'on le
    // voie pousser.
    const s = cellSims
      .map(
        (x) =>
          `${x.x},${x.y},${x.sim.ripeness?.stage ?? (x.sim.ready ? "R" : "G")},${Math.round(
            x.sim.progress * 10,
          )}`,
      )
      .join("|");
    // La sélection n'en fait pas partie : elle se peint à chaque image depuis
    // `dataRef` (voir `dalles.animer`). La compter ici reconstruisait toute la
    // scène — toutes les parcelles, plantes et bâtiments — à chaque case
    // touchée, et c'est ce qu'on voyait « charger » sous le doigt.
    const w = workers.map((x) => x.id).join("|");
    // Le parc fait partie du décor : une machine achetée doit apparaître sur la
    // cour sans attendre qu'une case du champ change.
    const p = parked
      .map((x) => `${x.id}:${x.type}:${x.tier ?? 1}:${Math.round((x.condition ?? 100) / 5)}`)
      .join("|");
    // La commune fait partie de la scène depuis qu'elle est réelle : sans elle
    // ici, la campagne resterait le décor tiré au sort jusqu'au prochain coup
    // de bêche du joueur.
    const v = (voisinage ?? [])
      .map((x) => `${x.col},${x.rang}:${x.culture ?? "-"}:${x.stade ?? "-"}:${x.statut}:${x.fusionneeDans ?? ""}:${(x.grille ?? []).join("")}`)
      .join("|");
    // Le domaine et son décor font partie de la scène.
    const dom =
      (bornes ? `${bornes.minX},${bornes.minY},${bornes.maxX},${bornes.maxY}` : "") +
      (fricheDans ? `/${fricheDans.minX},${fricheDans.minY},${fricheDans.maxX},${fricheDans.maxY}` : "");
    const am = amenagements.map((x) => `${x.id}:${x.type}:${x.originX},${x.originY}:${x.rotation}`).join("|");
    // La floraison change par paliers : la réserve refleurit quand les pollinisateurs s'installent.
    const fl = Math.round(floraison * 10);
    const fa = Object.values(faune).map((x) => Math.round((x ?? 0) / 10)).join(",");
    const ca = campagne
      .map((x) => `${x.x},${x.y}:${x.sol}:${x.fleurie ? 1 : 0}:${x.niveau ?? 0}:${x.forme ?? 0}:${x.sol === "BOIS" ? `${x.boiseDepuis ?? ""}:${Math.floor(croissanceBois(x.boiseDepuis ?? null) * 20)}` : ""}`)
      .join("|");
    return `${gridW}x${gridH}#${dom}#${c}#${b}#${s}#${w}#${p}#${v}#${am}#${fl}#${fa}#${ca}`;
  }, [cells, buildings, cellSims, workers, parked, gridW, gridH, voisinage, bornes, fricheDans, amenagements, floraison, faune, campagne]);

  useEffect(() => {
    // Pour les essais : les deux dernières signatures, pour voir ce qui a bougé.
    const w = window as unknown as { __cles?: string[] };
    w.__cles = [...(w.__cles ?? []).slice(-1), sceneKey];
    layoutRef.current?.();
  }, [sceneKey]);

  /*
   * La décoration : la liste posée, et le fantôme de ce qu'on a en main. Une
   * liste qui change replante aussi la campagne (ses arbres cèdent la place),
   * d'où le `layout` — il ne reconstruit que si la signature a bougé.
   */
  useEffect(() => {
    decorJoueurRef.current?.setDecorations(decorations ?? [], deco?.selection ?? null);
    layoutRef.current?.();
  }, [decorations, deco?.selection]);
  useEffect(() => {
    decorJoueurRef.current?.setFantome(deco?.article ?? null, deco?.rot ?? 0, deco?.teinte, deco?.deplace ?? null);
    onDecoRaisonRef.current?.(decorJoueurRef.current?.raison() ?? null);
  }, [deco?.article, deco?.rot, deco?.teinte, deco?.deplace]);

  /*
   * La vue suit la parcelle.
   *
   * Sans cela, changer de parcelle gardait le décalage de caméra de la
   * précédente : le joueur atterrissait sur le champ d'un voisin, sa propre
   * parcelle hors cadre, avec le bouton « Ma ferme » allumé. Reproduit en
   * jeu — on tire la vue, on bascule, on ne voit plus rien de chez soi.
   */
  /*
   * Plus de recadrage d'office au changement de parcelle.
   *
   * Il remettait la vue au milieu de la nouvelle parcelle, puis la
   * compensation du pays (dans `layout`) la ramenait sous le doigt : un saut,
   * puis un glissement, à chaque clic sur l'une de ses parcelles. La
   * compensation suffit — la terre cliquée reste sous le doigt — et une
   * parcelle qu'on ne voyait pas est cadrée là-bas.
   */

  return <div className="iso-viewport" ref={mountRef} aria-label="Vue isométrique de la ferme" />;
}
