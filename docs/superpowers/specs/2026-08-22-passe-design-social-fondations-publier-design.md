# Passe design « app sociale » — Fondations + Publier (Phases 0 & 1) — Design

> Spec de référence pour la première tranche de la refonte visuelle « feel Instagram ».
> Phases 2–4 (feed, profil, détail, commerce) réutiliseront ce système via des plans ultérieurs.

## Contexte & objectif

L'app Moodly est fonctionnellement complète (MVP1 clôturé : M1–M6 + M8, cœur M7). Manou veut
désormais **épurer le design pour qu'il ait le feel d'une vraie app sociale**, avec Instagram
comme étoile du nord : respirations généreuses, publication galerie→composition, bottom sheets
qui remontent, icônes fines, typo neutre lisible.

Le chantier est découpé en phases, chacune une PR testable sur téléphone. **Ce spec couvre les
Phases 0 (fondations) et 1 (flux Publier, pilote)** — le design system clair + la première
implémentation de référence du motif Instagram.

## Décisions de direction (verrouillées avec Manou, 21–22/08/2026)

1. **Étoile du nord = feel Instagram** (ressenti à l'usage, pas copie pixel).
2. **Base claire** pour feed / publication / profil ; **détail modèle reste sombre immersif**
   (la photo en majesté). Le jeu de tokens sombres survit pour cet écran.
3. **Typographie** : Fraunces (serif éditoriale) réservée à la **marque « Modly »** et aux
   **grands titres H1 en haut d'écran** ; **Manrope neutre partout ailleurs** (UI, feed,
   formulaires, boutons). Garde le caractère premium sans casser la lisibilité.
4. **Un seul accent** : terracotta (`#BF572E`) — inchangé.
5. **Découpage** : Phase 0 fondations → Phase 1 Publier (pilote) → Phases 2–4 propagation.
   Pas de big-bang.

## Contrainte d'architecture centrale : migration incrémentale sans état cassé

L'app référence aujourd'hui les tokens sombres (`colors.ink*`, `colors.textOnDark*`)
directement dans ~30 écrans. On ne peut pas « basculer » les tokens en Phase 0 sous peine de
casser visuellement tous les écrans non encore migrés.

**Règle : les changements de tokens sont ADDITIFS.** Phase 0 **n'enlève aucun token**. Elle
ajoute ce qui manque (ombres) et documente les deux contextes (clair / sombre immersif). Chaque
écran migre à sa phase en optant pour les rôles clairs. Les tokens sombres devenus morts ne
seront supprimés qu'à la toute fin (sauf ceux que le détail immersif conserve). Conséquence :
**toute la suite de tests reste verte entre chaque phase**, et l'app est toujours démontrable.

---

## Phase 0 — Fondations

### A. `theme.ts` — tokens

Les tokens clairs existent déjà (`surface #F6F1E9`, `surfaceWarm #FBF7F0`, `textPrimary`,
`textSecondary`, `border`, `accent`, `accentSoft`). Ce qui manque :

- **Ombres / élévation** : nouveau bloc `shadow` avec au moins `card` et `sheet`. Douces,
  chaudes, faible opacité. Chaque entrée porte les clés iOS (`shadowColor`, `shadowOffset`,
  `shadowOpacity`, `shadowRadius`) **et** `elevation` (Android). Exemple de forme :

  ```ts
  export const shadow = {
    card: {
      shadowColor: '#17120F', shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
    },
    sheet: {
      shadowColor: '#17120F', shadowOffset: { width: 0, height: -2 },
      shadowOpacity: 0.12, shadowRadius: 20, elevation: 12,
    },
  } as const;
  ```

  Ajouter `shadow` à l'export `theme`.

- **Documentation des deux contextes** en tête de fichier (commentaire) : *contexte clair* =
  `surface`/`surfaceWarm`/`textPrimary`/`textSecondary`/`border`/`accent`/`accentSoft`/`shadow` ;
  *contexte sombre immersif* = `ink`/`inkElevated`/`inkLine`/`textOnDark`/`textOnDarkMuted`.

- **Typographie** : les rôles restent (`display`/`title` = Fraunces ; `heading`/`label`/`body`/
  `caption` = Manrope). L'intention « Fraunces = marque + H1 seulement » est documentée ;
  l'audit d'usage réel se fait écran par écran aux phases suivantes. Rien à casser en Phase 0.

### B. Primitives UI (`src/ui/`)

Principe : **chaque primitive de Phase 0 a un consommateur immédiat en Phase 1** (pas de
primitive spéculative). Deux primitives sont donc reportées à la phase-écran qui les consomme :

- **`BottomSheet` partagé** (signature « sheet qui remonte » d'Insta) — l'écran Publier est
  plein écran, aucun sheet ici → créé à la première phase-écran qui en a besoin (feed/profil),
  avec refonte des 3 sheets existants à ce moment-là.
- **Variantes claires de `Button`** — le CTA « Partager » de Publier est un **texte inline**
  (façon Insta, en haut à droite), pas un bouton pilule → `Button` n'est **pas modifié** en
  Phase 1 ; ses variantes claires viendront quand un écran aura besoin d'un CTA pilule clair.

1. **`TextField.tsx`** — variante claire via `tone?: 'dark' | 'light'` (**défaut `'dark'`**,
   comportement actuel préservé) : fond `surfaceWarm`, bordure `border` discrète, texte
   `textPrimary`, placeholder `textSecondary`. API existante inchangée.
   → consommé par Titre / Source / Description de Publier.

2. **`Chip.tsx` (nouveau)** — extrait du motif chip inline du PublishWizard, en primitive
   réutilisable (contexte clair) : `label`, `active`, `onPress`.
   → consommé par la sélection de catégorie de Publier.

3. **`SegmentedControl.tsx` (nouveau)** — extrait du motif segmented inline du PublishWizard :
   `options`, `value`, `onChange` (contexte clair).
   → consommé par la bascule Inspiration / Création originale de Publier.

### C. Tests Phase 0

- Tests pour `Chip` (rendu + `active` + `onPress`) et `SegmentedControl` (rendu options +
  `onChange`).
- Les variantes `Button`/`TextField` sont couvertes indirectement par les tests de Publier
  (Phase 1) ; un test direct minimal est optionnel.
- `npm run typecheck -w @moodly/mobile` + `npm test -w @moodly/mobile` verts.

---

## Phase 1 — Flux Publier (pilote)

### Objectif

Remplacer l'assistant 3 étapes à points (`PublishWizard`) par le flux Instagram en **2 temps** :
galerie → **un seul écran de composition**. C'est le point de douleur nommé par Manou et la
**preuve du motif** clair/Instagram pour les phases suivantes.

### Comportement

- **Temps 1 — Galerie** : au montage (tap ⊕ Publier), ouverture du picker `expo-image-picker`
  (`mediaTypes: ['images']`, multi 1–5, comportement M8 conservé). Annulation sans sélection →
  état vide engageant clair (bouton « Choisir des photos »).
- **Temps 2 — Composer (`PublishComposer`)**, un seul écran clair, **sans dots** :
  - **Bande photos** en haut : couverture large + rangée de vignettes (ajouter / retirer),
    la 1re = couverture.
  - **Titre** (`TextField`, `maxLength=120`, placeholder « Boubou brodé, Robe wax… »).
  - **Catégorie** : `Chip` en flow (`DESIGN_CATEGORIES` / `CATEGORY_LABELS`).
  - **Type de publication** : `SegmentedControl` Inspiration / Création originale.
    - Inspiration (défaut) → champ **Source** (`TextField`, `maxLength=200`, optionnel) +
      aide « Contenu de découverte. Ajoute la source si tu la connais. ».
    - Création originale → aide « Ta création. Un filigrane © {atelier} protégera tes photos. »
      (pas de champ source).
  - **Description** (`TextField` multiligne, optionnel).
  - **CTA « Partager »** unique, en **haut à droite** (façon Insta), actif quand
    `uris.length ≥ 1 && title.trim() && category !== null`, état `loading` pendant l'envoi.
  - **Bouton retour** en haut à gauche.

### Contrats préservés (aucun changement backend / data)

- Envoi via `usePublishDesign().publish({ uris, title, category, description?, postType,
  sourceCredit? })` — **inchangé**.
- `buildDesignForm` — **inchangé** (source envoyée seulement pour Inspiration créditée).
- Cohérence M8 : Création originale ⇒ `sourceCredit` **non envoyé** (`undefined`).
- Succès → `router.replace('/(tabs)/profile')`. Échec → message d'erreur inline.
- `app/publish.tsx` reste un **ré-export** : `export { default } from '../src/publish/PublishComposer';`
  Le fichier `PublishWizard.tsx` est renommé/remplacé par `PublishComposer.tsx`.

### Tests Phase 1 (TDD)

Réécrire `PublishWizard.test.tsx` → `PublishComposer.test.tsx` pour le flux 1 écran, en
gardant les **mêmes garanties comportementales** :

1. Galerie renvoie 1 photo → l'écran composer s'affiche → remplir titre + catégorie →
   passer en Création originale → « Partager » → `publish` appelé avec `postType: 'ORIGINAL'`
   et `sourceCredit === undefined` → `router.replace('/(tabs)/profile')`.
2. Défaut Inspiration → renseigner Source → « Partager » → `publish` appelé avec
   `postType: 'INSPIRATION'`, `sourceCredit: '<saisie>'`.
3. CTA « Partager » désactivé tant que titre/catégorie manquent.

Réutiliser le garde-fou `pressUntilVisible` (waitFor + retry) si le premier press post-montage
no-op (config `disabled` du Pressable en retard d'un tick — gotcha M8 connu).

### Hors périmètre (phases ultérieures)

Migration visuelle du feed/home, profil/social, détail (reste sombre, affiné plus tard),
commandes, mesures, notifications, auth ; nettoyage des tokens sombres morts ; refonte du fond
clair des 3 sheets dans leurs écrans hôtes ; occasions/villes (M7, → MVP3).

## Critères de réussite

- Publier une photo passe par **galerie → 1 écran → Partager** (plus d'étapes à dots).
- Le design system clair (tokens + primitives) est en place et réutilisable.
- **Aucune régression** : `npm test -w @moodly/mobile` + `npm run typecheck -w @moodly/mobile`
  verts ; API inchangée.
- Validation visuelle sur Expo Go par Manou (le rendu ne se juge pas ici).
