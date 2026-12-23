# Jeu de ferme en ligne — audit et cahier des charges pour repartir de zéro

Ce document suffit à lui seul. Il est écrit pour une session qui part d'un dépôt vide et n'a accès ni à l'ancien code, ni à l'ancienne conversation.

**Comment le lire**

- Les chiffres de la partie 2 viennent de l'ancien jeu, lancé et mesuré le 23 décembre 2026.
- **[Décidé]** : choix du propriétaire du jeu ou demande de ses testeurs. À respecter.
- **[Proposé]** : recommandation issue de l'audit. À suivre par défaut ; si tu fais mieux, dis pourquoi en une phrase et avance.
- Tout le reste (langage, moteur, bibliothèques, organisation du code) est libre dans les limites de la partie 11.

**Sommaire**

0. [Message de départ à coller](#0-message-de-départ-à-coller-dans-la-nouvelle-session)
1. [Le jeu en une page](#1-le-jeu-en-une-page)
2. [Audit de la version actuelle](#2-audit-de-la-version-actuelle)
3. [Les règles qui priment](#3-les-règles-qui-priment)
4. [Boucle de jeu et rythme](#4-boucle-de-jeu-et-rythme)
5. [Les systèmes de jeu](#5-les-systèmes-de-jeu)
6. [Économie et progression](#6-économie-et-progression)
7. [Jouer avec les autres](#7-jouer-avec-les-autres)
8. [Direction artistique](#8-direction-artistique)
9. [Interface et écrans](#9-interface-et-écrans)
10. [Textes et vocabulaire](#10-textes-et-vocabulaire)
11. [Technique](#11-technique)
12. [Ordre de réalisation](#12-ordre-de-réalisation)
13. [Ce qu'on ne fait pas](#13-ce-quon-ne-fait-pas)
14. [Grille de comparaison avec l'ancien jeu](#14-grille-de-comparaison-avec-lancien-jeu)

---

## 0. Message de départ à coller dans la nouvelle session

> Le fichier `BRIEF.md` à la racine décrit un jeu de ferme en ligne à construire de zéro. Lis-le en entier avant d'écrire du code.
>
> Avance jalon par jalon, dans l'ordre de la partie 12. À la fin de chaque jalon : lance le jeu dans un vrai navigateur, joue le scénario du jalon, prends les captures demandées en 1440×900 et en 390×844, regarde-les, corrige ce qui ne va pas, puis montre-les-moi avant de continuer.
>
> Commence par le jalon 0 : une seule scène, belle et finie. Ne passe pas au jalon 1 tant que je ne l'ai pas validée.
>
> Réponds en français. Ne mets jamais de mot de passe, de clé ou d'adresse e-mail dans le code.

---

## 1. Le jeu en une page

### L'idée

Un jeu de ferme **en ligne et persistant**, dans le navigateur, sur ordinateur et sur téléphone. On sème, on élève, on vend, on agrandit. La ferme continue de vivre quand on ferme l'onglet. Les autres joueurs sont de vrais voisins : ils achètent, vendent et s'entraident.

### La phrase à garder en tête

> **Je sème, ça pousse pendant que je vis ma vie, je reviens récolter, et ma ferme est plus belle qu'hier.**

Tout système qui ne sert pas cette phrase attend, ou disparaît.

### Pour qui

Un adulte ou un adolescent qui joue **deux ou trois fois par jour, cinq à quinze minutes**, souvent sur téléphone. Il aime voir sa ferme grandir. Il ne connaît pas forcément l'agriculture et n'a pas envie de lire un manuel.

### Les cinq objectifs

| # | Objectif | Comment on sait que c'est réussi |
|---|---|---|
| 1 | **Compris sans aide** | Un débutant récolte, vend et resème en moins de 5 minutes, sans ouvrir de guide |
| 2 | **Beau au premier regard** | Une capture prise au hasard donne envie de cliquer |
| 3 | **Agréable en 5 minutes** | Chaque visite permet au moins une récolte, une décision et un progrès visible |
| 4 | **Juste en l'absence du joueur** | On ne perd jamais sa ferme pour avoir dormi, travaillé ou pris un week-end |
| 5 | **Vivant à plusieurs** | On peut vendre à un joueur et aller travailler sur son champ |

### Les deux métiers

- **Céréalier** : vit du champ. Beaucoup de surface, grosses machines, revenus par vagues.
- **Éleveur** : vit du troupeau. Peu de surface, bâtiments, revenus réguliers.

Le métier donne un **départ différent**, jamais une interdiction : un céréalier peut avoir des vaches. **[Décidé]** : pas de troisième métier. Aider les voisins est un revenu d'appoint ouvert à tous.

---

## 2. Audit de la version actuelle

### 2.1 Ce qui existe

Le jeu est riche et fonctionne : 6 continents et 36 régions à climats distincts, 11 cultures, 4 espèces animales, 23 bâtiments à 5 niveaux, 11 familles de machines à 5 paliers, marché à cours variable, ventes entre joueurs, entraide, employés, crédit, transformation (fromage, farine), 39 compétences, 14 quêtes, village, décoration, relief et rivières, biodiversité, cycle jour/nuit, météo, sons et musique.

Le code est testé : 987 tests de règles, 1 283 tests d'interface et toute la suite du serveur passent. La fluidité sur un vrai téléphone n'a pas été mesurée pendant cet audit.

**Le problème n'est donc pas un manque de contenu. C'est un empilement :** chaque système a été ajouté sur le précédent sans que l'ensemble soit redessiné.

### 2.2 À garder — ce sont de bonnes idées

| Idée | Pourquoi elle marche |
|---|---|
| Le serveur décide de tout, et la ferme avance en l'absence du joueur | Pas de triche, vraie persistance |
| Des saisons de 10 h réelles qui glissent dans la journée | Celui qui ne joue que le week-end voit toutes les saisons |
| Le maraîchage court à côté des céréales longues | On peut semer et récolter dans la même soirée |
| L'attelage roule vraiment sur les cases, la culture tombe derrière lui | C'est le moment le plus satisfaisant du jeu |
| Une cour de livraison hors du champ | On n'est plus bloqué d'avoir trop construit |
| Un village qu'on voit et où l'on clique (coopérative, concession, mairie) | Le monde existe, ce n'est pas qu'un menu |
| Aider un joueur se fait sur son vrai champ | L'entraide a un sens |
| Les arbres ronds, la mare, les étals, le moulin | C'est la bonne direction visuelle (partie 8) |
| Des parcelles voisines à acheter, qu'on peut réunir | On voit son domaine s'étendre |

### 2.3 Ce qui ne va pas, constaté en jouant

**Première impression**

| Constat | Conséquence |
|---|---|
| Trois écrans d'entrée, trois styles : collines de dessin animé, globe sombre de science-fiction, formulaire beige | Le joueur ne sait pas à quel jeu il joue |
| Le globe montre la vraie Terre (on reconnaît l'Afrique) avec des continents aux noms inventés | Incohérent |
| Le titre du globe recouvre la ligne d'aide ; la région choisie s'écrit en vert foncé sur vert foncé ; le bouton principal est sous le bas de l'écran en 1440×900 | Trois défauts visibles avant même de jouer |
| On choisit un continent, une région puis une parcelle avant d'avoir vu un champ | Trois décisions sans rien pour décider |
| On arrive sur un champ **vide** ; la culture la plus rapide demande 2 h | Aucune récolte possible pendant la première visite |
| Le tutoriel est une suite de 6 fiches de texte | On lit au lieu de jouer |

**Image**

| Constat | Conséquence |
|---|---|
| Presque tout est vert olive foncé : champ, haies, prairie, toits | Rien ne ressort, la ferme se fond dans le décor |
| Sous la pluie ou le matin, la scène devient terne et sombre | La moitié du temps, le jeu est triste |
| Les machines sont minuscules à la distance par défaut | On ne voit pas ce qu'on a acheté |
| Les cultures sont des rangées de touffes espacées sur un aplat | De près, le champ paraît maigre |
| Toits presque lisses, bâtiments très semblables entre eux | On distingue mal une étable d'un hangar |
| Assez peu de couleurs vives, et mal placées : les buissons rouges attirent plus l'œil que la ferme | Le regard va au mauvais endroit |

**Interface**

| Constat | Conséquence |
|---|---|
| La fenêtre Garage s'ouvre **derrière** l'Hôtel des ventes au clavier, et Échap ne ferme pas ce dernier | On croit que le bouton ne marche pas |
| Sur téléphone, aucun bouton Ventes, Garage ou Bureau : il faut trouver le bon bâtiment du village | Les fonctions les plus utiles sont cachées |
| L'élevage affiche « Épanouies 99 % » juste au-dessus de « Affamées, la mangeoire est vide » | Le jeu se contredit |
| Après un achat de bêtes, six alertes s'empilent aussitôt | Une corvée au lieu d'une décision |
| Le Garage liste les machines sans aucune image | On n'a pas envie de les collectionner |
| L'écran de vente montre 21 cours et une vitrine vide, avant de montrer son propre stock | On ne trouve pas comment vendre sa récolte |
| « Grain 0t · +1 % », « Compétences », « Occupation cultures 0 % » : des chiffres sans explication | Du bruit |
| Le bandeau des connectés occupe le centre de l'écran | Cache le jeu |

**Règles**

| Constat | Conséquence |
|---|---|
| Une moissonneuse coûte 200 000 € et remplace une prestation à 1 520 € par champ de 120 cases | Environ **130 moissons** pour la rembourser |
| Un champ de blé de 120 cases rapporte environ 4 800 € net en 28 h ; la parcelle suivante coûte 72 800 € **et** demande le niveau 6 | Environ 15 récoltes, plus de deux semaines, pour le premier vrai achat |
| Les prix copient la réalité au lieu de suivre le rythme du jeu | Tout paraît inaccessible |
| Un contrat de voisin PNJ consiste à glisser le doigt sur une grille de couleurs, pour environ 80 à 200 € | Ce n'est pas du travail à la ferme, et ça ne vaut pas le coup |
| Deux calendriers : jours de jeu de 86 minutes et heures réelles, mélangés dans les textes | « 45 minutes de quoi ? » |
| Les 39 compétences s'ouvrent toutes seules, sans aucun choix | Un écran que personne ne regarde |
| Les bâtiments mangent des cases de champ | On hésite à construire, donc à progresser |

**Technique**

| Constat | Conséquence |
|---|---|
| Un fichier serveur de 15 989 lignes, un fichier d'écran de 9 629 lignes | Chaque correction en casse une autre |
| 5 feuilles de style (environ 11 000 lignes), 337 couleurs différentes, 43 `!important` | Trois générations de design qui se battent |
| 29 Mo de fichiers publics, dont 11 images de machines de plus de 2 Mo chacune | Lourd sur téléphone |
| Une ligne de base de données par case de champ | Près de 90 000 lignes pour un monde presque vide |
| L'inscription dit qu'aucun e-mail n'est envoyé, alors qu'un lien de réinitialisation existe | Le joueur ne sait pas s'il pourra revenir |
| Adresse e-mail d'administrateur écrite dans le code | À ne pas refaire |

### 2.4 Les leçons, en une ligne chacune

1. Un système de plus n'a jamais réparé un premier quart d'heure raté.
2. Les volumes simples assemblés par code ont été critiqués à répétition : toits plats, portes détachées du mur, visages ratés. Il faut de vraies formes modelées.
3. Une règle juste mais non expliquée est vécue comme un bug.
4. Ce qui n'a pas été regardé dans un vrai navigateur, sur un vrai format de téléphone, est faux.
5. Si deux écrans font la même chose, l'un des deux finit par mentir.

### 2.5 Les améliorations demandées, en liste

À cocher au fur et à mesure. La partie qui les détaille est entre parenthèses.

**Menus et écrans**

- [ ] Tous les menus et panneaux à gauche, y compris Construire (9.2)
- [ ] Récolte placée après Sol (5.4)
- [ ] Un seul panneau à la fois, Échap ferme toujours (9.1)
- [ ] Vendre accessible en un geste sur téléphone, et toutes les fonctions présentes (9.3)
- [ ] Chaque durée dite en temps réel, sans ambiguïté (3 et 10)
- [ ] Mot de passe oublié par e-mail (11.2)

**Élevage**

- [ ] Une ration tient un jour réel (5.6)
- [ ] Traite et ramassage automatiques dès le niveau 2 (5.6)
- [ ] Le mécontentement dit toujours sa cause et son remède (5.6)
- [ ] Des ouvertures de chaque côté des bâtiments, et des bêtes qui les empruntent (8.6)
- [ ] De vrais toits en relief, plus de toits plats (8.6)

**Commerce**

- [ ] Le négociant vend de la RTM et de la paille, avec des mots simples (5.8)
- [ ] Vendre moins cher : dire clairement que l'acheteur est un marchand du jeu (5.8)
- [ ] Une aire de livraison de 10 places, toujours libre, hors du champ (5.1)
- [ ] Livraison visible, qui finit de toute façon au stock (5.8)
- [ ] Pas de contrats à terme (13)

**Contrats des voisins**

- [ ] Du vrai travail au champ, avec ses propres machines et un mini-jeu (5.9)

**Améliorations issues de l'audit**

- [ ] Un champ mûr dès l'arrivée, première vente en moins de 5 minutes (4.1)
- [ ] Un seul style du premier au dernier écran (8.1)
- [ ] Une scène lumineuse par tous les temps, des toits de couleurs différentes (8.3 et 8.4)
- [ ] Des machines plus grandes à l'écran, montrées en 3D au garage (8.2 et 8.8)
- [ ] Des prix calés sur le rythme du jeu (6)
- [ ] La cour séparée du champ (5.1)

---

## 3. Les règles qui priment

En cas de doute, ces règles tranchent, dans cet ordre.

1. **Une seule horloge : l'heure réelle.** Toute durée affichée est en minutes, heures ou jours réels : « prêt dans 3 h 20 », « prêt demain vers 8 h ». Aucun « jour de jeu », « cycle » ou « tour » à l'écran.
2. **Rien d'irréversible par absence.** S'absenter coûte du revenu, jamais des bêtes, des bâtiments ni des terres.
3. **On dit toujours pourquoi.** Tout chiffre qui baisse et tout bouton gris indiquent leur cause et le geste qui règle le problème.
4. **Une seule corvée par bâtiment et par jour, au plus.** Et elle s'automatise dès le deuxième niveau.
5. **On voit ce qu'on fait.** Chaque action change quelque chose dans la scène avant de changer un chiffre.
6. **Une fonction = un seul endroit.** Un raccourci peut y mener, jamais une deuxième version de l'écran.
7. **Tout geste coûteux s'annule** pendant 30 secondes ou se confirme.
8. **Le téléphone d'abord.** Si ça ne tient pas dans 390×844 au pouce, ce n'est pas fini.
9. **Belle avant grande.** On ajoute du contenu quand l'existant est fini, pas avant.

---

## 4. Boucle de jeu et rythme

### 4.1 Les cinq premières minutes [Proposé]

Aucun choix de monde, aucun formulaire long. Le joueur arrive **directement sur sa ferme, avec un champ déjà mûr**.

| Temps | Ce qu'il fait | Ce qu'il voit |
|---|---|---|
| 0:00 | Clique « Jouer ». Compte invité créé en silence | La ferme au soleil du matin, la caméra descend doucement |
| 0:15 | Une bulle pointe le blé doré : « Votre blé est mûr. Touchez-le. » | 36 cases de blé qui ondulent |
| 0:30 | Touche **Récolter** | La moissonneuse de l'entreprise arrive par le chemin et coupe, la paille vole, le compteur de tonnes monte |
| 1:30 | Clique la remorque pleine | Elle part à la coopérative et revient avec **+2 770 €** |
| 2:00 | Choisit une culture entre deux : radis (2 h) ou blé (demain) | Deux cartes, deux heures de retour |
| 2:30 | Trace la zone du doigt, touche **Semer** | Son tracteur sème, les sillons se dessinent |
| 3:30 | Pose son premier silo, offert | Chantier, poussière, le silo se dresse |
| 4:30 | « Revenez vers 21 h, vos radis seront prêts. » | Choix : nommer sa ferme et enregistrer son compte |

Le nom, l'e-mail, le mot de passe et le personnage se demandent **après** la première récolte. Le métier se choisit à la fin de la première visite, entre deux cadeaux : *un petit troupeau* ou *un deuxième lot de semences et un semoir plus large*.

### 4.2 Une visite type, le lendemain

1. **Retour** : une carte unique, « Pendant votre absence » : 3 lignes maximum et un bouton « Tout ramasser ».
2. **Récolter** ce qui est mûr.
3. **Vendre** maintenant ou attendre un meilleur cours.
4. **Resemer** en choisissant selon l'heure de son prochain retour.
5. **Dépenser** : un bâtiment, une bête, une machine, un décor.
6. **S'il reste du temps** : un contrat chez un voisin.

### 4.3 Le calendrier

| Élément | Durée réelle |
|---|---|
| Printemps, été, automne | 10 h chacun |
| Hiver | 6 h **[Décidé]** : court |
| Année complète | 36 h |
| Jour et nuit à l'écran | 90 min, dont 70 de jour |

- L'année de 36 h décale les saisons : à la même heure, on ne tombe pas toujours sur la même.
- La saison décide de **ce qu'on peut semer** et de la vitesse de pousse. Une culture semée hors saison est refusée avec une phrase simple : « Le maïs se sème au printemps ou en été — prochain printemps dans 7 h. »
- La nuit est **bleue et lisible**, jamais noire.
- L'heure de maturité est calculée au semis et **affichée telle quelle**. Elle ne bouge plus ensuite. La météo joue sur le rendement, pas sur l'heure : sinon la promesse « prêt à 21 h » devient un mensonge.

### 4.4 L'absence

| Durée | Ce qui se passe |
|---|---|
| Moins de 24 h | Rien de négatif |
| 1 à 2 jours | Les cultures mûres attendent. Les bêtes finissent leur mangeoire |
| Au-delà de 2 jours | Une culture mûre perd peu à peu, jusqu'à un plancher de 50 %. Les bêtes ne produisent plus, mais ne meurent pas |
| Au-delà de 7 jours | La ferme se met en pause d'elle-même. Tout reprend au retour |

---

## 5. Les systèmes de jeu

### 5.1 Le terrain

- **Un champ = une grille carrée de cases.** Champ de départ : 12×12, soit 144 cases. Les parcelles voisines vont de 8×8 à 16×16.
- **[Proposé] La ferme a deux zones séparées :**
  - le **champ** : uniquement des cultures ;
  - la **cour de ferme** (16×10 au départ, agrandissable) : bâtiments, enclos, stationnement, décor.
  
  Construire ne coûte ainsi plus de cases de blé, et les accès sont dessinés une fois pour toutes.
- **[Décidé] Une aire de livraison de 10 places**, hors du champ et hors de la zone constructible. On ne peut rien y bâtir. Une livraison n'est donc **jamais** refusée faute de place : au-delà de 10 caisses, elles rentrent directement au stock.
- Un chemin relie toujours la route, la cour et chaque champ. Les machines l'empruntent.

### 5.2 Les cultures

Huit cultures et l'herbe au lancement. Chacune a **une raison d'être différente**.

| Culture | Pousse | On la sème | Rendement par case | Prix de base | Semence par case | Pourquoi la choisir |
|---|---|---|---|---|---|---|
| Radis | 2 h | Print., été, aut. | 0,09 t | 250 €/t | 16,5 € | Récolter dans la même soirée |
| Salade | 4 h | Print., été, aut. | 0,12 t | 260 €/t | 18 € | Un peu mieux payée, périssable |
| Pomme de terre | 9 h | Print., été | 0,35 t | 180 €/t | 20 € | Une nuit de sommeil, se conserve |
| Herbe | 8 h, puis 5 h après chaque coupe | Print., aut. | 0,20 t de foin | 95 €/t | 6 € pour 3 coupes | Nourrit le troupeau |
| Pois | 12 h | Print., été | 0,21 t | 285 €/t | 12 € | Enrichit le sol : +10 % sur la culture suivante |
| Orge | 14 h | Aut., hiver | 0,32 t | 195 €/t | 13 € | Donne aussi de la paille, base des porcs et poules |
| Blé | 20 h | Aut., hiver | 0,35 t | 220 €/t | 15 € | La valeur sûre, avec beaucoup de paille |
| Colza | 22 h | Été, aut. | 0,22 t | 460 €/t | 16 € | Le plus payé à la tonne ; le champ jaune |
| Maïs | 24 h | Print., été | 0,55 t | 200 €/t | 18 € | Le plus gros tonnage ; peut devenir de l'ensilage |

**La règle qui tient ce tableau :** toutes les cultures rapportent entre 2,8 et 3,3 € net par case et par heure. Une culture courte ne paie pas mieux, elle demande plus de gestes. On choisit donc selon l'heure de son retour et la saison, pas selon un calcul.

**Les stades, tous visibles à l'œil :** terre travaillée → semée → levée → feuillage → floraison ou épi → mûre → chaume.

### 5.3 Le sol, simple

Un seul indicateur par case : **la terre est « riche », « correcte » ou « fatiguée »**, traduit par sa couleur.

- Même culture deux fois de suite : la terre perd un cran.
- Changer de culture, semer du pois, épandre du fumier : elle regagne un cran.
- Effet : +10 %, 0 %, −15 % sur la récolte.

Quatre outils sous **Sol**, dans cet ordre :

| Outil | Quand | Effet |
|---|---|---|
| Déchaumer | Après une céréale | Obligatoire pour resemer, rapide |
| Labourer | Facultatif | Plus lent, remet la terre à « correcte » |
| Fertiliser | Avant ou pendant la pousse | +12 % de récolte, une fois par culture |
| Désherber | Quand des herbes apparaissent | Évite de perdre jusqu'à 15 % |

Pas de taux de fertilité à deux chiffres, pas de pourcentage d'humidité, pas de cumul de passages.

### 5.4 Les gestes au champ

Ordre des outils **[Décidé]** : **Voir · Semer · Sol · Récolte**. Récolte vient après Sol.

1. On choisit l'outil.
2. On glisse le doigt ou la souris pour tracer la zone. « Tout le champ » est à un bouton.
3. Une étiquette suit la sélection : « 48 cases de blé · 720 € · 2 min · prêt demain vers 14 h ».
4. On valide. L'attelage part du hangar, prend le chemin, travaille en allers-retours et rentre.

Le travail avance avec la machine, case par case, et **continue si l'on ferme l'onglet**. On peut annuler : les cases non faites sont remboursées.

**Sans la bonne machine**, le bouton ne se grise pas. Il propose « Faire venir l'entreprise · 1 728 € » pour un champ entier à moissonner.

### 5.5 Les machines

**[Proposé]** Trois paliers au lieu de cinq, pour que chacun ait une vraie silhouette.

| Machine | Sert à | Palier 1 | Palier 2 | Palier 3 |
|---|---|---|---|---|
| Tracteur | Tire les outils | Fourni | 28 000 € | 90 000 € |
| Semoir | Semer | Fourni | 14 000 € | 48 000 € |
| Déchaumeur | Rouvrir le sol | Fourni | 12 000 € | 40 000 € |
| Charrue | Labourer | 8 000 € | 18 000 € | 55 000 € |
| Épandeur | Engrais, fumier | 7 000 € | 16 000 € | 45 000 € |
| Pulvérisateur | Désherber | 9 000 € | 20 000 € | 60 000 € |
| Moissonneuse | Récolter les grains | 45 000 € | 110 000 € | 280 000 € |
| Faucheuse et presse | Foin et bottes | 15 000 € | 32 000 € | 85 000 € |
| Ensileuse | Maïs entier pour les vaches | 38 000 € | 95 000 € | 240 000 € |
| Remorque | Transporter | Fournie | 12 000 € | 35 000 € |
| Planteuse-arracheuse | Légumes | 10 000 € | 24 000 € | 70 000 € |

- **Un palier supérieur fait gagner du temps**, pas du rendement. Pour un champ de 144 cases : environ 4 min, 2 min 30, 1 min 30.
- **Deux jauges seulement** par machine : *état* et *carburant*. Le graissage et le lavage sont un petit plaisir facultatif à l'atelier (+10 % d'état), jamais une obligation qui bloque un semis.
- Une machine usée **ralentit**. Elle ne tombe pas en panne au milieu d'un champ.
- Un hangar plein n'empêche jamais d'acheter : la machine reste dans la cour et s'use un peu plus vite.
- **Aucune marque réelle**, ni nom, ni logo, ni couleurs identiques à celles d'un constructeur. Inventer trois maisons fictives avec leurs couleurs (partie 8.8).

### 5.6 Les animaux

| Espèce | Bâtiment | Places au niveau 1 | Prix de la bête | Produit | Dehors |
|---|---|---|---|---|---|
| Poules | Poulailler | 24 | 25 € | Œufs | Parcours enherbé |
| Moutons | Bergerie | 16 | 220 € | Laine | Pré |
| Porcs | Porcherie | 20 | 120 € | Viande, au bout de 30 h | Courette |
| Vaches | Étable | 12 | 900 € | Lait | Pré |

**Nourrir**
- **[Décidé]** Une ration tient **un jour réel**, et la mangeoire en contient deux. On remplit en **un seul geste**, jusqu'au bord, pour tout le bâtiment.
- Aliments : la **RTM** (ration totale mélangée, « tout-en-un ») achetée au négociant, ou ses propres récoltes, moins chères.
- **La paille n'est pas de la nourriture.** C'est la litière. Elle se met en même temps que la ration, dans le même geste.

**Automatiser**
- **[Décidé]** Dès le **niveau 2** du bâtiment, la traite, le ramassage et la tonte se font seuls et vont au stock.
- Au niveau 3, la mangeoire se remplit seule depuis le stock.

**Le bien-être, honnête**
- Un seul visage par bâtiment, avec trois états : *contentes*, *tranquilles*, *mécontentes*.
- Il est **toujours** accompagné de sa cause principale et d'un bouton : « Mécontentes : plus de paille depuis 3 h. [Remettre de la paille] ».
- L'état affiché est calculé à partir des mêmes causes que la liste : une bête affamée ne peut pas être « épanouie ».
- Effet sur la production : 115 %, 100 %, 60 %.
- Les bêtes sortent seules le jour quand il fait beau, par la porte, vers l'enclos, et rentrent le soir.
- **Pas de mort par négligence.** Pas de carcasse, pas de scène d'abattage : les porcs partent en camion.

**Reproduction**
- Un bâtiment bien tenu, avec une place libre, donne un petit de temps en temps. Les petits sont visibles et grandissent en 10 h.

### 5.7 Les bâtiments

Trois niveaux chacun. Chaque niveau **change la silhouette** et ajoute **une chose qu'on peut nommer**.

| Bâtiment | Taille | Prix | Sert à | Niveau 2 | Niveau 3 |
|---|---|---|---|---|---|
| Silo | 2×2 | 3 000 € (premier offert) | 60 t de grain | 150 t | 400 t et séchage |
| Hangar à fourrage | 3×2 | 4 000 € | Foin, paille, ensilage | Double | Quadruple |
| Hangar à machines | 4×2 | 6 000 € | 4 machines à l'abri | 8 | 14 |
| Poulailler | 2×2 | 4 000 € | 24 poules | 48 et ramassage seul | 90 et nourrissage seul |
| Bergerie | 3×2 | 8 000 € | 16 moutons | 32 et tonte seule | 60 et nourrissage seul |
| Porcherie | 3×2 | 11 000 € | 20 porcs | 40 et départs automatiques | 75 et nourrissage seul |
| Étable | 4×3 | 14 000 € | 12 vaches | 24 et salle de traite | 45 et nourrissage seul |
| Enclos | 3×3 et plus | 1 500 € | Sortie des bêtes | — | — |
| Atelier | 2×2 | 5 000 € | Réparer, −25 % | Améliorer sur place | Réparation seule |
| Chambre froide | 2×2 | 7 000 € | Lait, œufs, légumes se gardent 5 fois plus | Double | Quadruple |
| Moulin | 2×2 | 16 000 € | Blé → farine, +35 % de valeur | Débit double | Débit quadruple |
| Laiterie | 3×2 | 30 000 € | Lait → fromage, +50 % de valeur | Débit double | Débit quadruple |
| Maison | 3×2 | Fournie | La vitrine de sa réussite | Plus grande | Corps de ferme |

**Construire**
- Aperçu transparent posé au sol, vert si c'est possible, rouge avec la raison sinon. Rotation par quarts de tour, porte toujours visible.
- Un bâtiment à la fois. Il faut re-choisir pour en poser un deuxième.
- **Annuler** rembourse à 100 % pendant 3 minutes, puis 60 %. Déplacer est gratuit.
- Améliorer coûte 1,5 fois puis 4 fois le prix de base.

### 5.8 Stocker et vendre

**[Décidé]** Tout va dans **un stock unique**, lisible d'un coup d'œil. Trois façons de vendre, sur un seul écran, avec le montant exact de chacune :

| Vendre à | Prix | Délai | Texte affiché |
|---|---|---|---|
| **La coopérative** | Le cours du jour | Immédiat | « Au cours du jour : 11 088 € » |
| **Le négociant** (marchand non joueur) | 80 % du cours | Immédiat, sans silo, sans transport | « Tout de suite, moins cher : 8 870 €. C'est un marchand du jeu, pas un joueur. » |
| **Un joueur** | Le prix que vous fixez | Quand quelqu'un achète, 48 h au plus | « Votre prix, si un joueur est preneur » |

- **Sans silo**, la récolte ne disparaît pas : elle attend **6 h** en tas bâché au bord du champ, puis part au négociant. Le joueur est prévenu au moment de récolter.
- Le cours varie de ±25 % autour de sa base, lentement, avec **une raison affichée** : « Le colza monte : mauvaise récolte en Kortavie. »
- Une grosse vente fait baisser le cours de 10 % au maximum. Il remonte en quelques heures.

**Acheter au négociant [Décidé]**
- Il vend de la **RTM** (130 €/t), de la **paille** (90 €/t), des semences, de l'engrais, du carburant.
- Pas de « fourrage » sans précision, pas de foin.
- Texte : « Achat direct, livré à votre ferme. » Rien d'autre.
- La livraison arrive en 15 secondes par camion. On clique la caisse pour la rentrer. Sinon elle rentre seule au bout de 3 minutes.

### 5.9 Les contrats chez les voisins

**[Décidé] C'est du vrai travail au champ, jamais une grille abstraite.**

1. Le panneau de la mairie propose 3 contrats : « Labourer le champ de la ferme Moreau · 96 cases · 400 € · environ 3 min ».
2. On accepte : la caméra part sur le champ du voisin, **qu'il nous prête**.
3. On travaille avec **ses propres machines**, son carburant, son usure. Sans la bonne machine : louer celle du voisin, 30 % du salaire.
4. **Mini-jeu, facultatif, un seul doigt** : on tient la trajectoire du tracteur dans la bande. Trois pastilles jalonnent le parcours.
5. À la fin, le voisin commente et paie : 100 % du prix, jusqu'à **+25 %** si la conduite était propre. On ne peut pas échouer.
6. On rentre chez soi.

| Travail | Mini-jeu |
|---|---|
| Labour, semis | Garder la ligne |
| Moisson | Suivre le bord du blé et vider la trémie au bon moment |
| Engrais | Ouvrir et fermer en bout de rang |
| Livraison | Conduire la remorque sur le chemin sans rien renverser |

Limite : 3 contrats par jour réel. Salaire : 70 % du prix de l'entreprise pour le même travail. Le même mini-jeu est proposé sur son propre champ, pour ceux qui aiment conduire. Il donne alors 10 % de carburant en moins.

### 5.10 Les employés

À partir de deux champs. **Un employé = un chantier de plus en même temps**, s'il reste une machine libre. On l'embauche à la mairie parmi trois candidats qui ont un visage et un trait de caractère. Salaire de 250 € par jour réel, prélevé seulement si la ferme a tourné. Au niveau 2, on peut lui laisser des consignes simples : « récolter dès que c'est mûr », « resemer la même chose ».

### 5.11 Décorer

Une ferme belle est un objectif en soi.

- Environ 40 objets au départ : barrières, haies, arbres, fleurs, mare, bancs, lampions, étal, puits, moulin décoratif.
- Pose libre, rotation, couleur au choix parmi 6. Revente à 100 %.
- Un **score de charme** visible par les visiteurs. Il débloque des objets, jamais du rendement.

---

## 6. Économie et progression

### 6.1 Le principe [Proposé]

**Un prix se cale sur un temps de retour, jamais sur le prix réel d'un tracteur.**

| Achat | Doit se rembourser en |
|---|---|
| Petit bâtiment, première espèce | 5 jours |
| Champ de plus | 3 à 4 jours au début, 12 pour le dernier |
| Bâtiment d'élevage rempli | 6 à 8 jours |
| Moissonneuse | 26 champs moissonnés (moins de 9 jours avec 3 champs) |

### 6.2 Les chiffres de départ

Le joueur commence avec **12 000 €**, 36 cases de blé mûr, un tracteur, un semoir, un déchaumeur, une remorque et un silo offert.

**Revenu net d'un champ de 144 cases** (semence, sol et engrais déduits ; moisson par l'entreprise **non** déduite) :

| Radis | Salade | Pois | Pomme de terre | Orge | Blé | Colza | Maïs |
|---|---|---|---|---|---|---|---|
| 860 € | 1 900 € | 4 900 € | 4 200 € | 6 600 € | 8 900 € | 10 300 € | 11 200 € |

**Prix de l'entreprise, par case** : moisson 12 €, semis 8 €, engrais 6 €, labour 6 €, déchaumage 4 €, désherbage 5 €.

**Troupeaux au niveau 1, bien tenus** :

| Bâtiment plein | Investissement | Net par jour réel | Remboursé en |
|---|---|---|---|
| 24 poules | 4 600 € | 930 € | 5 jours |
| 20 porcs | 13 400 € | 2 080 € | 6 jours |
| 12 vaches | 24 800 € | 3 500 € | 7 jours |
| 16 moutons | 11 520 € | 1 550 € | 7 jours |

**Production par bête et par jour réel** : poule 1,5 caisse d'œufs à 30 €, mouton 130 € de laine, vache 6 hL de lait à 60 €. Un porc se vend 330 € après 30 h.

**Prix des champs** : le deuxième 25 000 €, puis +35 % à chaque fois (34 000, 45 500, 61 500, 83 000…), 16 champs au plus. **Aucun niveau exigé** : le prix suffit. Le paiement s'étale en 3 fois si on le souhaite.

### 6.3 Le rythme attendu

Une simulation simplifiée de ces chiffres (blé partout, une étable, contrats payés 600 € en moyenne ; sans carburant, réparations, pertes ni améliorations) donne :

| Joueur | 2ᵉ champ | Moissonneuse | 5 champs | 10 champs | 16 champs |
|---|---|---|---|---|---|
| Tranquille, 3 récoltes en 4 jours | jour 4 | jour 11 | jour 16 | jour 33 | jour 94 |
| Régulier, 1 récolte et 1 contrat par jour | jour 3 | jour 9 | jour 12 | jour 25 | jour 71 |
| Actif, 3 contrats par jour | jour 2 | jour 7 | jour 10 | jour 21 | jour 60 |

Les vrais délais seront un peu plus longs. **À faire dès le jalon 3 :** un script de simulation dans les tests, qui vérifie que ces dates restent à ±30 % quand on change un prix.

### 6.4 Niveaux

L'expérience se gagne **en produisant** (tonnes récoltées, lait, contrats), pas en cliquant. Un niveau s'obtient environ chaque jour au début, puis chaque semaine. Trente niveaux.

Un niveau **ouvre quelque chose qu'on voit**, jamais un pourcentage :

| Niveau | Ouvre |
|---|---|
| 1 | Radis, blé, pomme de terre, silo, poules |
| 2 | Salade, orge, contrats de voisins |
| 3 | Herbe, moutons, hangars, vente entre joueurs |
| 4 | Pois, colza, bâtiments niveau 2 |
| 5 | Vaches, porcs, atelier, premier employé |
| 7 | Maïs, moissonneuse, chambre froide |
| 9 | Machines palier 2, moulin |
| 12 | Laiterie, ensileuse, bâtiments niveau 3 |
| 16 | Machines palier 3, deuxième région |
| 20 et plus | Décors rares, tenues, titres |

### 6.5 Talents

Un **choix entre deux**, tous les 3 niveaux. Dix choix en tout, modifiables contre une petite somme. Exemples : *Lève-tôt* (tout pousse 5 % plus vite) ou *Main verte* (+5 % de récolte). *Bon voisin* (+15 % sur les contrats) ou *Négociateur* (+5 % sur les ventes).

### 6.6 Objectifs

**Un seul objectif affiché à la fois**, en une ligne, avec sa récompense et un bouton « Me montrer » qui déplace la caméra au bon endroit. S'y ajoutent trois petites commandes par jour de la coopérative : « Livrer 8 t d'orge : +15 % sur le cours ».

### 6.7 Emprunter

Un seul prêt à la fois, 30 000 € au plus au début. Le coût total est annoncé en clair : « Vous recevez 20 000 €, vous rendrez 21 000 € en 10 jours. » Les mensualités se prennent sur les ventes. Pas de saisie.

---

## 7. Jouer avec les autres

| Fonction | Description |
|---|---|
| **Voisins réels** | Les parcelles autour de la vôtre appartiennent à d'autres joueurs ou à des fermes du jeu, et on voit leurs vraies cultures |
| **Visiter** | Se promener chez un voisin, laisser un « Belle ferme ! », voir son charme |
| **Vendre entre joueurs** | Annonce à prix fixe, 48 h, bornée entre 50 % et 200 % du cours. L'argent est bloqué à l'achat, versé à la livraison |
| **Demander un coup de main** | « Moissonner mes 144 cases · 1 400 € ». L'autre vient travailler sur votre champ avec sa machine |
| **Coopérative de joueurs** (plus tard) | 10 fermes, une commande commune chaque semaine |

- Si personne n'a pris une demande au bout de 30 minutes, proposer l'entreprise. Un joueur ne doit jamais rester bloqué parce que le serveur est vide.
- Pas de discussion libre au lancement : messages prêts à l'emploi et émojis. Ni modération à gérer, ni insultes.
- Aucune fonction ne permet de nuire à un autre joueur.
- On ne montre jamais l'e-mail d'un joueur. Seulement son nom de ferme.

---

## 8. Direction artistique

### 8.1 L'intention

> **Une maquette de ferme en bois peint et en pâte à modeler, posée sur une table, un matin d'été.**

On doit avoir envie de **prendre les objets entre les doigts**. Tout est rond, mat, un peu trop gros, bien rangé et ensoleillé.

Trois mots pour juger chaque élément : **rond · lumineux · fabriqué**.

| On veut | On ne veut pas |
|---|---|
| L'arrondi d'un jouet en bois | Des boîtes à arêtes vives |
| Des aplats de couleur francs | Des photos de textures, du bruit, des salissures |
| Une ombre douce qui pose l'objet au sol | Des objets qui flottent |
| Peu de détails, mais lisibles de loin | Beaucoup de petits détails gris |
| Un seul style du premier écran au dernier | Un globe sombre, puis un formulaire beige, puis un champ vert |

**Univers proches :** jeux de construction d'îles paisibles, dioramas de papier, jouets en bois, affiches agricoles des années 1950 pour l'interface. **À éviter :** le simulateur réaliste, le style « blocs », le jeu mobile criard avec dégradés brillants.

### 8.2 La composition

- **Caméra** : orthographique, isométrique. Azimut 45°, inclinaison d'environ 35°. Rotation par quarts de tour, facultative.
- **Zoom** : trois crans confortables (domaine, ferme, détail), avec passage continu. **Au cran par défaut, un tracteur mesure au moins 60 px de long**, et la ferme occupe 60 % de l'écran.
- **Le sol est un gâteau** : le champ et la cour sont des plateaux légèrement surélevés, avec un flanc de terre rousse et un bourrelet d'herbe. Le domaine se lit comme une île.
- **Hiérarchie de l'œil** : 1. ce qui est prêt (doré, animé) ; 2. la ferme du joueur (couleurs franches) ; 3. les voisins (mêmes objets, 25 % moins saturés) ; 4. l'horizon (brume claire).
- **Règle des couleurs vives** : le rouge, l'orange et le jaune sont réservés à la ferme du joueur et à ce qui est à faire. Le décor sauvage reste vert, crème et lavande.

### 8.3 La palette de la scène

| Rôle | Couleur | Code |
|---|---|---|
| Herbe au soleil | Vert tendre | `#9CCB5A` |
| Herbe à l'ombre, haies | Vert feuille | `#6FA343` |
| Prairie lointaine | Vert pâle | `#BBD98A` |
| Terre travaillée | Roux chaud | `#9C5F3A` |
| Terre claire, chemins | Miel | `#D9B27A` |
| Sable, cour | Sable | `#E9D9A4` |
| Pierre | Gris chaud | `#CBC6BC` |
| Bois clair | Miel | `#CF9F68` |
| Bois sombre | Noisette | `#6F4A31` |
| Murs | Chaux | `#F1EADB` |
| Toits de l'élevage | Tuile | `#C4583F` |
| Toits des cultures et du stockage | Ardoise bleue | `#5D7C94` |
| Toits des machines et de l'atelier | Vert sauge | `#7F9E7A` |
| Eau | Turquoise doux | `#6CC9D6` |
| Accent nature | Lavande | `#8B7BD0` |
| Ombre portée | Violet-brun à 28 %, jamais noire | `#3A2A4A` |

**Le champ ne doit pas être de la même couleur que la prairie.** Un champ vide est roux, jamais vert.

**Le toit donne la famille du bâtiment** : tuile = animaux, ardoise = stockage, sauge = machines. On reconnaît sans lire.

**Cultures mûres** : blé `#E8BE4A`, orge `#DCC98A` avec reflets roses, maïs `#5E9A3E` avec épis `#F2C53D`, colza `#F5D21E`, pois `#8CC26A` avec fleurs blanches, pomme de terre `#5F9A4C` avec fleurs violettes, salade `#A6D860`, radis `#6FB24A` avec collets `#D93A5E`, herbe `#84C95F`.

**Saisons**

| Saison | Feuillage | Herbe | Signe |
|---|---|---|---|
| Printemps | `#8CCC57` et arbres en fleurs `#F4C6D2` | `#A4D463` | Pétales qui volent |
| Été | `#6FAE45` | `#9CCB5A` | Papillons, air chaud |
| Automne | `#E08A35`, `#C9572E`, `#E9B44C` | `#B9BE5C` | Feuilles au sol |
| Hiver | Arbres nus, sapins `#4D8A4A` | Neige `#F3F6FA`, ombres bleutées | Fumée des cheminées |

### 8.4 La lumière

| Moment | Soleil | Ambiance | Remarque |
|---|---|---|---|
| Matin | Doré `#FFD9A0`, bas à gauche | Bleu très pâle | Longues ombres |
| Midi | Blanc chaud `#FFF3D6` | `#CFE6F5` au ciel, `#B9CF93` au sol | **C'est la référence** : toute validation se fait ici |
| Soir | Orange `#FF9A56`, bas à droite | Rose `#F2B8A8` | Fenêtres allumées |
| Nuit | Lune `#B4C6FF` | Bleu `#4A62A8` | Lisible sans effort ; lampes chaudes `#FFC86B` |

- **Pluie et nuages ne doivent pas éteindre l'image.** Jamais plus de 20 % de luminosité en moins qu'à midi. On traduit la pluie par le sol plus brillant, des ronds dans l'eau et de fines traînées claires.
- Ombres douces, plus une ombre de contact sous chaque objet.
- Occlusion ambiante cuite dans les modèles : le dessous des toits et le creux des feuillages sont plus sombres.
- Rendu des hautes lumières réglé une fois pour toutes, pour tout le jeu.

### 8.5 Le langage des formes

1. **Aucune arête vive.** Biseau d'au moins 4 % de la plus petite dimension.
2. **Tout est trapu** : largeur exagérée de 15 %, hauteur réduite de 10 %, sauf les repères (moulin, silo).
3. **Les éléments utiles sont trop gros** : portes, roues, poignées, têtes, à 130 %.
4. **Trois tailles de détail** par objet : une masse, deux ou trois formes moyennes, quelques petits accents. Pas plus.
5. **Rien n'est parfaitement droit ni identique** : ±3° et ±5 % de variation sur les objets répétés.
6. **Matières mates.** Seules l'eau, les vitres et la peinture des machines brillent, un peu.
7. **Rien ne flotte, rien ne traverse rien.** À vérifier par un test automatique.

**Budget par objet**

| Type | Triangles au plus |
|---|---|
| Touffe, fleur, caillou (répétés par centaines) | 300 |
| Arbre, buisson | 2 500 |
| Bête | 3 000 |
| Personnage | 5 000 |
| Machine | 9 000 |
| Bâtiment | 9 000 |
| Repère unique (moulin, coopérative) | 14 000 |

**Méthode.** Ne pas assembler des boîtes à la main dans le code : c'est ce qui a donné les toits plats et les visages ratés de l'ancienne version. Modeler avec de vraies formes arrondies : scripts Blender exportés en `.glb` compressés, ou géométrie arrondie équivalente. Chaque modèle passe par une page de contrôle où on le voit seul, à midi, sous quatre angles, à côté d'un personnage pour l'échelle.

### 8.6 Les bâtiments

**Règles communes**

- Une dalle ou une terre battue au ras du sol. Pas de fossé, pas de plancher creux.
- Un soubassement de pierre, un corps de bois ou de chaux, un **toit épais qui déborde**. Le toit n'est jamais une plaque lisse : faîtage, rangées de tuiles ou de bardeaux en relief, une rive visible, une cheminée ou une lucarne.
- **[Décidé] Tout bâtiment d'élevage a des ouvertures sur les deux côtés**, à la taille des bêtes, plus la grande porte de façade. Une bête n'entre et ne sort **que** par une ouverture, et celle-ci donne sur l'enclos.
- La porte fait partie du mur, avec un encadrement et un seuil. Elle s'ouvre vraiment.
- Une activité visible à distance : fumée, vache à la fenêtre, tapis à grain, ailes qui tournent, lampe allumée.

| Bâtiment | Ce qui le fait reconnaître en silhouette |
|---|---|
| Étable | Long toit de tuiles, grenier à foin ouvert, grande porte rouge, mangeoire dehors |
| Bergerie | Basse, toit qui descend presque au sol, clôture de lattes, laine qui sèche |
| Porcherie | Muret de pierre, courette de boue, toits en demi-lune |
| Poulailler | Petite maison sur pilotis, rampe, nichoirs en saillie, girouette-coq |
| Silo | Deux cylindres à chapeau pointu, échelle, élévateur en biais |
| Hangar à fourrage | Ouvert de tous côtés, on voit les bottes et leur nombre réel |
| Hangar à machines | Grandes portes coulissantes, machines visibles à l'intérieur |
| Atelier | Porte ouverte, établi, pneus empilés, enseigne à clé |
| Chambre froide | Murs blancs arrondis, porte épaisse, givre, ventilateur |
| Moulin | Tour ronde en pierre et ailes de toile |
| Laiterie | Façade carrelée, cuve de cuivre à la fenêtre, bidons |
| Maison | Volets de couleur, cheminée, fleurs, linge ; grandit à chaque niveau |

**Niveaux** : le 1 est modeste, en bois. Le 2 s'agrandit d'un volume et gagne de la pierre. Le 3 devient un ensemble, avec une annexe et une enseigne. La différence doit se voir **au cran de zoom le plus éloigné**.

### 8.7 Les cultures

- Un champ mûr est une **masse dense**, qu'on a envie de caresser. Pas des touffes espacées.
- Vent : une vague lente traverse tout le champ, dans une seule direction.
- La hauteur se lit en vue de dessus : salade au ras du sol, blé à la taille, maïs au-dessus du tracteur.
- Au passage de la machine : la culture se couche, tombe, laisse un chaume et des andains. Un petit nuage de paille retombe.
- Une culture prête a un éclat doré discret et une étincelle toutes les quelques secondes. **Aucune barre de progression posée sur le champ** : l'heure s'affiche au survol ou au toucher.
- Terre riche : sombre et grasse. Terre fatiguée : pâle, craquelée.

### 8.8 Les machines

- Le plaisir du jouet : **grosses roues, petite cabine, nez rond**. Elles rebondissent un peu, les roues tournent à la bonne vitesse, le pot fume au démarrage, l'outil descend avant de travailler.
- Trois maisons fictives, une par palier : **Tilleul** (vert sapin et crème, rétro), **Garance** (rouge brique et gris clair, solide), **Orion** (bleu nuit et cuivre, moderne).
- Un palier se reconnaît à la **silhouette** : simple et fine, puis large et double roue, puis longue, à chenilles ou articulée.
- Phares la nuit. Boue sur les roues quand il pleut.
- Le Garage les montre **en 3D, sur un socle qui tourne**.

### 8.9 Les animaux

- Corps en poire, grosse tête (35 % du corps), petites pattes, yeux noirs ronds avec un point blanc.
- Trois variantes de robe par espèce. Les petits ont une tête encore plus grosse.
- Animations obligatoires : marcher, brouter ou picorer, se coucher, cligner, réagir quand on touche. Une vache lève la tête, une poule sursaute.
- Elles marchent à terre, suivent les ouvertures, contournent les obstacles et se couchent la nuit.
- Mécontentes : tête basse, pas lent. Contentes : elles gambadent, un petit cœur de temps en temps.

### 8.10 Les personnages

- Hauteur de 3 têtes. Mains en moufles, bottes larges. Tête d'une seule forme, sans couture visible.
- Visage simple : deux yeux, sourcils expressifs, petit nez, bouche fine **posée sur la peau**. La barbe suit la mâchoire. Le chapeau s'adapte à la coiffure et la remplace au besoin.
- Choix au départ : 6 corpulences ou tenues, 8 teints, 8 coiffures, 6 chapeaux, 4 barbes, couleurs. Mêmes choix pour tout le monde, sans case « homme » ou « femme ».
- L'écran de création montre le personnage **en grand**, qui bouge et réagit à chaque choix. Les options sont des vignettes, pas une liste.
- Le personnage **vit dans la ferme** : il marche vers le bâtiment touché, conduit le tracteur, salue les visiteurs.

### 8.11 Le monde et le village

- Pas de globe à l'arrivée. Plus tard, la carte du monde est une **mappemonde de papier** aux continents inventés, dans le même style que le reste.
- Le village a une place, trois bâtiments utiles et des passants :
  - **Coopérative** : tour à grain, balance, tas de blé → vendre et acheter
  - **Concession** : vitrine ronde, machines dehors → machines
  - **Mairie** : horloge, panneau d'affichage → contrats, employés, terres
- Une seule route, deux ou trois virages, un pont, une rivière. Les parcelles ont des tailles différentes et des haies irrégulières, pas un quadrillage.

### 8.12 L'interface

**Idée : le papier et l'émail de la coopérative.** Des étiquettes de semences, des tickets de pesée, des plaques émaillées. Plat, net, chaleureux. Pas de verre flou, pas de dégradé brillant, pas de faux bois.

| Rôle | Code | Contraste mesuré |
|---|---|---|
| Papier (fond des panneaux) | `#FBF6EA` | |
| Lin (cartes, zones) | `#F1E8D3` | |
| Trait | `#D9CBA9` | |
| Encre (texte) | `#26302A` | 12,7 sur papier |
| Encre douce (texte secondaire) | `#5A6459` | 5,7 sur papier |
| Vert champ (bouton normal, en-têtes) | `#2F6B3C` | 5,9 avec texte papier |
| Vert profond (survol, titres) | `#214D2C` | 9,0 sur papier |
| **Blé (l'action principale)** | `#E5AE34` | 6,9 avec texte `#3A2A06` |
| Brique (perte, danger) | `#A93F2A` | 5,7 sur papier |
| Ambre (attention) | `#8A5A0B` | 5,5 sur papier |
| Bleu (information) | `#27648C` | 5,9 sur papier |
| Sauge (élément choisi) | `#DCE9D2` | 7,7 avec vert profond |

- **Un seul bouton couleur blé par écran.** C'est lui qu'on doit toucher.
- Ces couleurs, et elles seules. Aucune valeur écrite en dur dans un écran.

**Typographie** : deux familles, hébergées avec le jeu. Titres : une ronde et charnue (Baloo 2, 600 et 700). Textes et chiffres : une sans-serif douce et très lisible (Nunito ou équivalent) avec des **chiffres de même largeur** ; si la police choisie n'en a pas, en prendre une autre pour les nombres.

| Usage | Ordinateur | Téléphone |
|---|---|---|
| Titre de panneau | 24 px | 22 px |
| Titre de carte | 18 px | 18 px |
| Texte | 16 px | 16 px |
| Secondaire | 14 px | 14 px |
| Minimum absolu | 13 px | 13 px |

**Formes** : rayon de 14 px pour les panneaux, 10 px pour les cartes et boutons. Trait de 1,5 px. Une seule ombre, courte et chaude. Espacements : 4, 8, 12, 16, 24, 32.

**Boutons** : hauteur de 48 px, 56 px pour l'action principale. Bord inférieur plus sombre de 3 px, qui s'enfonce au toucher. États à dessiner : normal, survol, enfoncé, en cours, réussi, impossible (avec la raison dessous).

**Icônes** : une seule famille, dessinée sur 24 px, trait de 2 px à bouts ronds, une seule couleur d'accent. **Toujours accompagnées d'un mot.** Pas d'émoji dans l'interface.

**Images d'objets** : marchandises, machines et bâtiments sont des **rendus des vrais modèles 3D du jeu**, au même angle et sous la même lumière. WebP de 40 Ko au plus. Pas d'illustrations d'un autre style.

### 8.13 Le mouvement

| Moment | Ce qui se passe | Durée |
|---|---|---|
| Ouvrir un panneau | Glisse de 12 px et apparaît | 180 ms |
| Toucher un bouton | S'enfonce, petit « clac » de bois | 90 ms |
| Gagner de l'argent | Des pièces partent **du lieu** vers le compteur, qui défile | 700 ms |
| Récolter | Chaque passage fait monter le tonnage sur la remorque | Tout le chantier |
| Construire | Poussière, le bâtiment pousse avec un léger rebond | 900 ms |
| Monter de niveau | Fanions, lumière, **ce qui est débloqué est montré dans la scène** | 2,5 s, passable |
| Rien à faire | Vent, oiseaux, fumée, ombres de nuages | En continu |

Respecter le réglage système « réduire les animations ». Jamais plus d'une animation importante à la fois.

### 8.14 Le son

- **Ambiance** selon le lieu, l'heure et la saison : oiseaux, grillons, vent, pluie sur le toit.
- **Gestes** en matières réelles : bois, toile, grain qui coule, métal. Sons courts et doux.
- **Moteurs** propres à chaque palier, qui s'éloignent avec le zoom.
- **Musique** acoustique légère (guitare, contrebasse, accordéon discret), un thème par saison, avec de vrais silences.
- Trois volumes : musique, ambiance, effets. Rien ne démarre avant le premier toucher.

### 8.15 Contrôle de la DA

Avant de dire qu'un élément visuel est fini, répondre oui à tout :

1. On le reconnaît en silhouette, au zoom le plus éloigné ?
2. Il est rond, mat, et n'utilise que la palette ?
3. Il touche le sol, avec son ombre ?
4. Il ne traverse rien ?
5. Il est beau à midi, le soir, la nuit et sous la pluie ?
6. Il a une petite vie propre ?
7. À côté des autres, il semble fait par la même main ?

---

## 9. Interface et écrans

### 9.1 Le principe

La ferme prend toute la place. L'interface borde l'écran et ne se superpose jamais à elle-même : **un seul panneau ouvert à la fois**. En ouvrir un ferme l'autre. Échap, le bouton retour et un clic sur la ferme ferment toujours.

### 9.2 Sur ordinateur

**[Décidé] Tous les menus sont à gauche, et tous les panneaux s'ouvrent à gauche**, collés au menu. Rien ne s'ouvre à droite ni en haut.

```
┌──────────┬───────────────────────────────────────────────────┐
│ MA FERME │  Ferme des Tilleuls · 12 000 € · Niv. 3   Été ☀ 2 h│
│ Stock    ├───────────────┬───────────────────────────────────┤
│ Vendre   │               │                                   │
│ Construire│   PANNEAU    │                                   │
│ Machines │   (420 px)    │             LA FERME              │
│ Élevage  │               │                                   │
│ Village  │               │                                   │
│──────────│               │                                   │
│ AU CHAMP │               │                                   │
│ Voir     │               │                                   │
│ Semer    │               │     ┌─────────────────────────┐   │
│ Sol      │               │     │ 48 cases · 720 € [Semer]│   │
│ Récolte  │               │     └─────────────────────────┘   │
└──────────┴───────────────┴───────────────────────────────────┘
```

- En haut : nom de la ferme, argent, niveau, saison avec le temps restant. C'est tout.
- Sous la barre, une seule ligne d'objectif, repliable.
- Raccourcis : 1 à 4 pour les outils, une lettre par panneau, Échap pour fermer.

### 9.3 Sur téléphone

```
┌──────────────────────┐
│ 12 000 €  Niv.3  Été │
│ ▸ Récoltez vos radis │
│                      │
│       LA FERME       │
│                      │
│ [ 48 cases · Semer ] │
├──────────────────────┤
│ Semer Sol Récolte    │
│      Vendre  Plus    │
└──────────────────────┘
```

- **Cinq boutons** en bas : Semer, Sol, Récolte, Vendre, Plus. Hauteur de 56 px.
- **Plus** ouvre : Stock, Construire, Machines, Élevage, Village, Réglages. **Toutes les fonctions de l'ordinateur y sont.**
- Les panneaux montent du bas, aux deux tiers de l'écran, et se ferment en tirant vers le bas.
- Un doigt déplace la vue, deux doigts zooment. Avec un outil choisi, un doigt trace la zone, deux doigts déplacent.
- Respecter les encoches. Tester aussi en paysage.

### 9.4 Les écrans

| Écran | Contient | Première chose qu'on voit |
|---|---|---|
| **Accueil** | La vraie ferme animée en fond, le logo, « Jouer », « J'ai déjà une ferme » | Le bouton Jouer |
| **Retour** | Ce qui s'est passé, 3 lignes, « Tout ramasser » | L'argent et les récoltes |
| **Semer** | Cartes de cultures de saison d'abord : image, heure de récolte, gain estimé. Les autres repliées, avec leur date | « Prêt aujourd'hui vers 21 h » |
| **Stock** | Une grille : image, quantité, valeur. Place restante | Ce qui est plein ou va se gâter |
| **Vendre** | **Son stock d'abord.** On touche un produit, on règle la quantité, on voit les trois montants côte à côte | « Vendre 50 t · 11 088 € » |
| **Acheter** | RTM, paille, semences, engrais, carburant, puis annonces des joueurs | Ce qui manque à la ferme |
| **Construire** | Vignettes 3D par famille : Cultures, Élevage, Machines, Décor | Ce qu'on peut s'offrir |
| **Machines** | Les siennes en 3D, deux jauges, un bouton. Puis le catalogue | Celle qui a besoin de soin |
| **Élevage** | Une carte par bâtiment : visage, cause, **un seul bouton** « S'occuper de tout · 240 € » | Le bâtiment à problème |
| **Village** | Contrats, employés, terres, prêt, joueurs | Trois contrats |
| **Fiche** (toucher un objet) | Une bulle près de l'objet : nom, état, 1 à 3 gestes | Le geste utile |
| **Réglages** | Son, qualité d'image, taille du texte, compte, aide | |

### 9.5 Les messages

- Un seul à la fois, en bas, 4 secondes. Les messages identiques se regroupent.
- Rouge seulement s'il y a perte. Un message de perte dit la cause et propose le geste.
- « Untel est connecté » ne s'affiche pas sur la ferme.

### 9.6 Accessibilité

- Contraste d'au moins 4,5. Aucune information portée par la seule couleur.
- Tout fonctionne au clavier. Le focus est visible.
- Zones tactiles d'au moins 48 px, espacées de 8.
- Texte agrandissable à 130 % sans rien casser.

---

## 10. Textes et vocabulaire

**[Décidé]** Un joueur qui ne connaît pas l'agriculture doit tout comprendre. Phrases courtes, « vous », verbe d'abord.

| Ne pas écrire | Écrire |
|---|---|
| Fourrage | RTM (nourriture) ou paille (litière), selon le cas |
| Décote de 20 % | « Le négociant achète moins cher : 8 870 € au lieu de 11 088 € » |
| Ration : 45 min | « De quoi manger jusqu'à demain, 14 h » |
| Bonheur 0,62 | « Tranquilles » et la raison |
| Adventices, TRN, T1, Nv, Ha | Mauvaises herbes, €, le nom de la machine, Niveau, cases |
| Bête(s), machine(s) | Le vrai pluriel : « 1 vache », « 12 vaches » |
| Erreur 409 | « Il manque 340 € pour ce silo. » |
| Installation de votre exploitation | « Votre ferme » |

- Monnaie : **l'euro (€)**, partout. Pas de nom inventé à côté.
- Durée réelle, toujours : « dans 3 h 20 » sous 12 h, « demain vers 8 h » au-delà.
- Première apparition d'un terme de métier : une explication de cinq mots. « RTM — le repas complet des bêtes ».
- Tous les textes sont dans un seul endroit du code, prêts à être traduits.

---

## 11. Technique

### 11.1 Liberté et contraintes

Choix du moteur et des bibliothèques libre. Point de départ conseillé, connu pour convenir : TypeScript partout, React pour l'interface, three.js pour la scène, un serveur Node, **PostgreSQL dès le premier jour**.

| Contrainte | Détail |
|---|---|
| Le serveur décide | Le navigateur demande, le serveur vérifie, calcule et répond. Aucun montant envoyé par le client n'est cru |
| Les règles sont pures | Dans un module sans base ni écran, partagé par le serveur, l'interface et les tests |
| Le temps se calcule | On enregistre l'heure de maturité, pas une progression. Pas de tâche qui parcourt toutes les fermes toutes les 20 secondes |
| Le champ est compact | Une donnée par champ, pas une ligne par case |
| Chaque dépense est atomique | Double clic et deux onglets ne dépensent ni ne gagnent deux fois. À tester |
| Aucun fichier de plus de 500 lignes | Un système = un dossier |
| Un seul fichier de couleurs et tailles | Interface **et** scène 3D y puisent |
| Le registre d'argent | Chaque mouvement est enregistré avec son motif |

### 11.2 Comptes et sécurité

- Jeu immédiat en invité. Le compte se rattache ensuite à un e-mail et un mot de passe.
- Mots de passe hachés avec un algorithme lent. **Lien de réinitialisation par e-mail [Décidé]**, valable 30 minutes, une seule fois. Réponse identique que l'adresse existe ou non.
- Tant que l'envoi d'e-mails n'est pas branché, l'écran le dit et ne promet rien.
- Limitation des tentatives de connexion et du nombre d'actions.
- **Aucun secret, aucune adresse personnelle dans le code**, les journaux ou les messages d'erreur. Les droits d'administration se donnent en base.
- Outils de test absents de la version publique.

### 11.3 Performance

| Mesure | Objectif |
|---|---|
| Premier écran jouable, téléphone moyen en 4G | 5 s |
| Téléchargement avant de jouer | 3 Mo |
| Tout le jeu | 12 Mo |
| Fluidité, téléphone moyen | 30 images/s, 60 sur ordinateur |
| Appels de dessin, vue par défaut | 250 |
| Triangles, vue par défaut | 400 000 |
| Réponse du serveur à une action | 150 ms |

La qualité d'image s'ajuste seule. Quand l'onglet est caché, la scène s'arrête. Changer de parcelle ou recevoir une réponse du serveur **ne reconstruit jamais la scène**.

### 11.4 Tests

- **Règles** : chaque système, plus la simulation d'économie de la partie 6.3.
- **Serveur** : chaque route, avec un joueur qui essaie d'agir sur la ferme d'un autre, et des actions simultanées.
- **Vrai navigateur** : les scénarios de la partie 12, sur les deux formats. Échec si une erreur apparaît en console, si deux panneaux se chevauchent ou si un bouton sort de l'écran.
- **Modèles 3D** : rien ne flotte, rien ne se traverse, budget respecté.
- Aucun test ne dépend de la vitesse de la machine : l'horloge du jeu est injectée.

### 11.5 Mise en ligne

- Un fichier de composition : le jeu et sa base. Une seule commande pour lancer en local.
- L'image se construit dans l'intégration continue, pas sur le serveur. Retour automatique à la version précédente si le contrôle de santé échoue.
- Sauvegarde quotidienne de la base, **copiée hors du serveur**, avec une restauration réellement testée.
- Journaux à taille limitée. Mémoire bornée, mesurée sous charge.

---

## 12. Ordre de réalisation

Chaque jalon est **jouable, beau et testé** avant le suivant. On montre les captures à chaque fois.

### Jalon 0 — L'image

Une seule scène, sans règles : un champ 12×12 moitié blé mûr et moitié terre, la cour, l'étable, le silo, le tracteur, trois vaches, un personnage, des arbres, la route.

**Fini quand** : les 7 questions de la partie 8.15 ont un oui, à midi, le soir, la nuit et sous la pluie, sur les deux formats. La fluidité est tenue. **Le propriétaire a validé.** Rien d'autre ne commence avant.

### Jalon 1 — Semer, récolter, vendre

Compte invité, champ, quatre cultures (radis, salade, pomme de terre, blé), attelage animé, stock, silo, vente à la coopérative et au négociant, sauvegarde sur le serveur.

**Fini quand** : le parcours de la partie 4.1 se joue en moins de 5 minutes sur téléphone. On ferme l'onglet au milieu d'un semis, on revient, il est terminé.

### Jalon 2 — Une vraie ferme

Cour, construction avec annulation et déplacement, niveaux de bâtiments, sol et rotation, le reste des cultures, saisons, jour et nuit, météo, livraisons, niveaux, objectif unique.

**Fini quand** : on tient trois jours simulés sans impasse. Un joueur sans argent peut toujours repartir.

### Jalon 3 — Les animaux et les machines

Quatre espèces, ration d'un jour, litière, automatisation au niveau 2, enclos, machines sur trois paliers, atelier, entreprise, simulation d'économie.

**Fini quand** : aucune bête ne traverse un mur en 10 minutes d'observation. La cause d'une baisse est toujours affichée. Les dates de la partie 6.3 sont tenues à ±30 %.

### Jalon 4 — Le village et les voisins

Contrats au champ avec mini-jeu, employés, achat de parcelles, prêt, fermes voisines du jeu.

**Fini quand** : un contrat se joue de bout en bout chez le voisin avec sa propre machine et son usure.

### Jalon 5 — Les autres joueurs

E-mail et mot de passe, réinitialisation, visites, annonces, demandes de coup de main, mise en ligne, sauvegardes.

**Fini quand** : deux navigateurs échangent des marchandises et un travail sans perte ni doublon. Une sauvegarde a été restaurée pour de vrai.

### Jalon 6 — Le plaisir

Décoration, création de personnage complète, talents, sons et musique, moulin, laiterie, chambre froide, décors rares.

### Plus tard, si le jeu tient

Autres régions et mappemonde, coopératives de joueurs, ruches, serres, relief et rivières, concours de la plus belle ferme, version installable sur téléphone.

---

## 13. Ce qu'on ne fait pas

| Exclu | Raison |
|---|---|
| **Contrats à terme** **[Décidé]** | Trop poussé |
| Mini-jeu sur grille abstraite | Remplacé par le vrai champ |
| Code de secours à noter sur papier | Remplacé par le lien e-mail |
| Troisième métier | Une activité d'appoint suffit |
| Choix du continent à l'arrivée | On ne peut pas choisir ce qu'on ne connaît pas |
| Taux d'humidité, pourcentages de fertilité, indices divers | Illisible |
| Bêtes qui meurent, saisie de la ferme | Punit l'absence |
| Achats qui rendent plus fort | Jamais. Éventuellement des décors, plus tard |
| Relief, rivières et biodiversité au lancement | Coûteux, et inutiles tant que la base n'est pas parfaite |
| Marques réelles de machines | Risque juridique |

---

## 14. Grille de comparaison avec l'ancien jeu

À remplir en jouant 20 minutes à chaque version, sur téléphone puis sur ordinateur. Idéalement par deux personnes qui n'ont pas suivi le développement.

| Critère | Points | Ancien | Nouveau |
|---|---|---|---|
| **Beauté** : la capture donne envie, un seul style partout | 20 | | |
| **Clarté** : on sait quoi faire sans aide | 20 | | |
| **Première visite** : récolté, vendu et resemé en 5 min | 15 | | |
| **Plaisir du geste** : semer, récolter, construire | 15 | | |
| **Téléphone** : tout est faisable au pouce | 10 | | |
| **Équilibre** : chaque visite fait avancer, les prix sont atteignables | 10 | | |
| **Solidité** : aucune erreur, aucun blocage | 10 | | |
| **Total** | **100** | | |

**Repères mesurés sur l'ancienne version**

| Mesure | Ancien | Objectif |
|---|---|---|
| Première récolte possible | 2 h | 1 min |
| Styles visuels avant d'entrer dans le jeu | 3 | 1 |
| Moissons pour rembourser la moissonneuse | environ 130 | 26 |
| Récoltes de blé pour la 2ᵉ parcelle | environ 15, plus un niveau 6 exigé | 3 à 4, aucun niveau |
| Couleurs différentes dans les styles | 337 | 30 au plus |
| Plus gros fichier de code | 15 989 lignes | 500 |
| Fichiers publics | 29 Mo | 12 Mo |
| Fonctions absentes des menus du téléphone | 3 (ventes, garage, bureau) | 0 |

**Pour que la comparaison soit juste :** l'ancienne version a reçu des mois de demandes et de corrections. Comparer d'abord le **jalon 1** du nouveau jeu aux 20 premières minutes de l'ancien, et non la quantité de contenu.
