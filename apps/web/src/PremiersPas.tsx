import { useEffect, useState } from "react";

/**
 * Les premiers pas, guidés sur le vrai jeu.
 *
 * Le tutoriel était un diaporama de seize fiches à lire avant de jouer. Une
 * fois refermé, le joueur se retrouvait seul devant la carte, avec une ligne
 * « À faire » qu'il fallait savoir traduire en gestes. Ici, chaque objectif du
 * début se décompose en gestes, et le bouton à toucher **brille** — on
 * apprend en faisant, sur sa propre ferme.
 *
 * Le guide lit l'état du jeu à chaque rendu : il avance tout seul quand le
 * joueur a fait le geste, et se tait dès qu'il n'a rien d'utile à dire.
 */
export type CiblePremiersPas = "PLANT" | "HARVEST" | "go" | "tout" | null;

export type EtatPremiersPas = {
  /** L'objectif du moment (`currentObjective`), ou rien. */
  objectif: string | null;
  outilSemer: boolean;
  outilRecolte: boolean;
  selection: number;
  mures: number;
  chantierEnCours: boolean;
};

export type Consigne = { texte: string; cible: CiblePremiersPas };

/** Ce qu'il faut faire maintenant, déduit de l'état — `null` s'il n'y a rien à dire. */
export function consignePremiersPas(e: EtatPremiersPas): Consigne | null {
  if (e.objectif === "sow") {
    if (e.chantierEnCours) return { texte: "Le semoir est en route. La culture poussera en quelques minutes.", cible: null };
    if (!e.outilSemer) return { texte: "Touchez « Semer » pour choisir une culture.", cible: "PLANT" };
    if (e.selection === 0) return { texte: "Touchez des cases nues de votre champ — quatre suffisent.", cible: null };
    return { texte: `Touchez le bouton doré pour semer ${e.selection > 1 ? `ces ${e.selection} cases` : "cette case"}.`, cible: "go" };
  }
  if (e.objectif === "harvest") {
    if (e.chantierEnCours) return { texte: "La moissonneuse est au travail.", cible: null };
    if (e.mures === 0) return { texte: "Vos cultures poussent : elles se récoltent quand elles sont dorées.", cible: null };
    if (!e.outilRecolte) return { texte: `${e.mures > 1 ? `${e.mures} cases sont mûres` : "Une case est mûre"} : touchez « Récolte ».`, cible: "HARVEST" };
    if (e.selection === 0) return { texte: "Touchez « Tout récolter », ou les cases dorées une à une.", cible: "go" };
    return { texte: "Touchez le bouton doré pour récolter.", cible: "go" };
  }
  if (e.objectif === "sell") {
    return { texte: "Allez vendre : touchez la coopérative, les silos du village au bord de la route.", cible: null };
  }
  return null;
}

const CLE = "farmsim.premiers-pas.fermes";

function fermes(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(CLE) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
}

export function PremiersPas({ etat, actif }: { etat: EtatPremiersPas; actif: boolean }) {
  const [caches, setCaches] = useState<Set<string>>(() => fermes());
  const consigne = actif && etat.objectif && !caches.has(etat.objectif) ? consignePremiersPas(etat) : null;

  /* La cible brille par une marque posée sur le document : les boutons à
     faire briller vivent dans d'autres composants, on ne les touche pas. */
  useEffect(() => {
    const racine = document.documentElement;
    if (consigne?.cible) racine.dataset.premiersPas = consigne.cible;
    else delete racine.dataset.premiersPas;
    return () => {
      delete racine.dataset.premiersPas;
    };
  }, [consigne?.cible]);

  if (!consigne || !etat.objectif) return null;
  const objectif = etat.objectif;
  return (
    <div className="premiers-pas" role="status" aria-live="polite">
      <span className="premiers-pas-main" aria-hidden="true">👉</span>
      <span className="premiers-pas-texte">{consigne.texte}</span>
      <button
        type="button"
        className="premiers-pas-fermer"
        aria-label="Masquer ce conseil"
        onClick={() => {
          const n = new Set(caches);
          n.add(objectif);
          setCaches(n);
          try {
            localStorage.setItem(CLE, JSON.stringify([...n]));
          } catch {
            /* sans stockage, le conseil reviendra : ce n'est pas grave */
          }
        }}
      >
        ×
      </button>
    </div>
  );
}
