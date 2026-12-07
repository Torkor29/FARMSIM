import { consignePremiersPas, type EtatPremiersPas } from "../PremiersPas";

const base: EtatPremiersPas = {
  objectif: "sow",
  outilSemer: false,
  outilRecolte: false,
  selection: 0,
  mures: 0,
  chantierEnCours: false,
};

describe("premiers pas guidés", () => {
  test("semer : d'abord l'outil, puis les cases, puis le bouton doré", () => {
    expect(consignePremiersPas(base)?.cible).toBe("PLANT");
    const outil = consignePremiersPas({ ...base, outilSemer: true });
    expect(outil?.cible).toBeNull();
    expect(outil?.texte).toMatch(/cases/);
    expect(consignePremiersPas({ ...base, outilSemer: true, selection: 4 })?.cible).toBe("go");
  });

  test("un chantier en cours : on attend, rien ne brille", () => {
    expect(consignePremiersPas({ ...base, outilSemer: true, selection: 4, chantierEnCours: true })?.cible).toBeNull();
  });

  test("récolter : rien tant que ce n'est pas mûr, puis l'outil, puis le bouton", () => {
    const h = { ...base, objectif: "harvest" };
    expect(consignePremiersPas(h)?.cible).toBeNull();
    expect(consignePremiersPas({ ...h, mures: 3 })?.cible).toBe("HARVEST");
    expect(consignePremiersPas({ ...h, mures: 3, outilRecolte: true })?.cible).toBe("go");
  });

  test("un objectif plus avancé : le guide se tait", () => {
    expect(consignePremiersPas({ ...base, objectif: "barn" })).toBeNull();
    expect(consignePremiersPas({ ...base, objectif: null })).toBeNull();
  });
});
