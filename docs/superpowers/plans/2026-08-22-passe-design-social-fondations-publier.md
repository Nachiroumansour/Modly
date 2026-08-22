# Passe design social — Fondations + Publier (Phases 0-1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Poser le design system « clair » (tokens d'ombre + primitives `Chip`/`SegmentedControl` + variante claire de `TextField`) et refondre le flux Publier en un écran unique de composition façon Instagram.

**Architecture:** Changements de tokens strictement ADDITIFS (aucun retrait) → les écrans non migrés gardent leurs tokens sombres, la suite reste verte entre chaque tâche. Chaque primitive de Phase 0 a un consommateur immédiat dans le `PublishComposer` de Phase 1. La refonte de Publier est purement UI/flux : les contrats data (`usePublishDesign`, `buildDesignForm`, `postType`/`sourceCredit`) sont inchangés.

**Tech Stack:** React Native / Expo (SDK 54), expo-router, expo-image, expo-image-picker, TypeScript strict, Jest + `@testing-library/react-native`.

**Spec:** `docs/superpowers/specs/2026-08-22-passe-design-social-fondations-publier-design.md`

## Global Constraints

- **Tokens additifs** : ne retirer aucun token de `theme.ts` ; on ajoute seulement `shadow` et une variante claire. Les écrans sombres existants ne doivent pas changer d'apparence.
- **Contexte clair via opt-in** : `TextField` gagne `tone?: 'dark' | 'light'` avec **défaut `'dark'`** (comportement actuel préservé). Le composer passe `tone="light"`.
- **Contrats M8 préservés** : envoi via `publish({ uris, title, category, description?, postType, sourceCredit? })` ; Création originale ⇒ `sourceCredit` **non envoyé** (`undefined`) ; succès ⇒ `router.replace('/(tabs)/profile')`.
- **Copie FR exacte** (tests s'y appuient) : placeholders `Boubou brodé, Robe wax…`, `Crédit ou lien (optionnel)`, `Tissu, coupe, détails…` ; libellés segment `Inspiration` / `Création originale` ; CTA `Partager` ; titre écran `Nouvelle publication`.
- **maxLength** : titre `120`, source `200`.
- **Photos seulement** : picker `mediaTypes: ['images']`, 1 à 5, la 1re = couverture.
- **ASCII dans les `.ts`** : pas d'apostrophe courbe U+2019 dans un string literal d'un fichier `.ts` (casse babel-preset-expo) ; les `.tsx` la tolèrent.
- Commits fréquents, un par tâche, en français, préfixe conventionnel. Terminer chaque message par :
  `Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>`

---

### Task 1: Tokens d'ombre + documentation des deux contextes (`theme.ts`)

**Files:**
- Modify: `apps/mobile/src/theme.ts`
- Test: `apps/mobile/src/theme.test.ts` (créer)

**Interfaces:**
- Produces: `export const shadow` avec `shadow.card` et `shadow.sheet` (chacun : `shadowColor`, `shadowOffset`, `shadowOpacity`, `shadowRadius`, `elevation`) ; `shadow` ajouté à l'export `theme`.

- [ ] **Step 1: Écrire le test qui échoue**

Créer `apps/mobile/src/theme.test.ts` :

```ts
import { shadow, theme } from './theme';

describe('shadow tokens', () => {
  it('expose card et sheet avec une elevation Android > 0', () => {
    expect(shadow.card.elevation).toBeGreaterThan(0);
    expect(shadow.sheet.elevation).toBeGreaterThan(0);
  });

  it('shadow est inclus dans l objet theme', () => {
    expect(theme.shadow).toBe(shadow);
  });
});
```

- [ ] **Step 2: Lancer le test, vérifier qu'il échoue**

Run: `npm test -w @moodly/mobile -- theme`
Expected: FAIL — `shadow` non exporté (`undefined`).

- [ ] **Step 3: Implémenter**

Dans `apps/mobile/src/theme.ts`, ajouter juste après le bloc `radius` (avant `typography`) :

```ts
/**
 * Ombres douces et chaudes pour poser cartes/sheets sur fond CLAIR.
 * iOS via shadow*, Android via elevation.
 */
export const shadow = {
  card: {
    shadowColor: '#17120F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  sheet: {
    shadowColor: '#17120F',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 12,
  },
} as const;
```

Compléter le commentaire d'en-tête du fichier avec les deux contextes (juste sous le bloc de doc existant) :

```ts
// Deux contextes d'usage :
//  - CLAIR (feed/publier/profil) : surface, surfaceWarm, textPrimary, textSecondary,
//    border, accent, accentSoft, shadow.
//  - SOMBRE immersif (detail modele) : ink, inkElevated, inkLine, textOnDark, textOnDarkMuted.
```

Modifier la ligne d'export `theme` pour inclure `shadow` :

```ts
export const theme = { colors, fonts, spacing, radius, typography, shadow } as const;
```

- [ ] **Step 4: Lancer le test, vérifier qu'il passe**

Run: `npm test -w @moodly/mobile -- theme`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add apps/mobile/src/theme.ts apps/mobile/src/theme.test.ts
git commit -m "feat(mobile): tokens d ombre (card/sheet) + doc des deux contextes (passe design)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 2: Primitive `Chip`

**Files:**
- Create: `apps/mobile/src/ui/Chip.tsx`
- Test: `apps/mobile/src/ui/Chip.test.tsx`

**Interfaces:**
- Consumes: tokens `colors`, `fonts`, `radius`, `spacing`.
- Produces: `export function Chip(props: { label: string; active?: boolean; onPress: () => void })`.

- [ ] **Step 1: Écrire le test qui échoue**

Créer `apps/mobile/src/ui/Chip.test.tsx` :

```tsx
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Chip } from './Chip';

describe('Chip', () => {
  it('rend le label et déclenche onPress', () => {
    const onPress = jest.fn();
    render(<Chip label="Robe" onPress={onPress} />);
    fireEvent.press(screen.getByText('Robe'));
    expect(onPress).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Lancer le test, vérifier qu'il échoue**

Run: `npm test -w @moodly/mobile -- Chip`
Expected: FAIL — module `./Chip` introuvable.

- [ ] **Step 3: Implémenter**

Créer `apps/mobile/src/ui/Chip.tsx` :

```tsx
import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, fonts, radius, spacing } from '../theme';

type Props = { label: string; active?: boolean; onPress: () => void };

export function Chip({ label, active = false, onPress }: Props) {
  return (
    <Pressable style={[styles.chip, active && styles.chipActive]} onPress={onPress}>
      <Text style={[styles.text, active && styles.textActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: 'transparent',
  },
  chipActive: { backgroundColor: colors.accentSoft, borderColor: colors.accentSoft },
  text: { color: colors.textSecondary, fontFamily: fonts.bodyBold, fontSize: 13 },
  textActive: { color: colors.accent },
});
```

- [ ] **Step 4: Lancer le test, vérifier qu'il passe**

Run: `npm test -w @moodly/mobile -- Chip`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add apps/mobile/src/ui/Chip.tsx apps/mobile/src/ui/Chip.test.tsx
git commit -m "feat(mobile): primitive Chip (contexte clair) (passe design)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 3: Primitive `SegmentedControl`

**Files:**
- Create: `apps/mobile/src/ui/SegmentedControl.tsx`
- Test: `apps/mobile/src/ui/SegmentedControl.test.tsx`

**Interfaces:**
- Consumes: tokens `colors`, `fonts`, `radius`, `spacing`, `shadow` (Task 1).
- Produces: `export function SegmentedControl<T extends string>(props: { options: { value: T; label: string }[]; value: T; onChange: (value: T) => void })`.

- [ ] **Step 1: Écrire le test qui échoue**

Créer `apps/mobile/src/ui/SegmentedControl.test.tsx` :

```tsx
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SegmentedControl } from './SegmentedControl';

describe('SegmentedControl', () => {
  it('rend les options et remonte le choix sélectionné', () => {
    const onChange = jest.fn();
    render(
      <SegmentedControl
        options={[
          { value: 'A', label: 'Un' },
          { value: 'B', label: 'Deux' },
        ]}
        value="A"
        onChange={onChange}
      />,
    );
    expect(screen.getByText('Un')).toBeTruthy();
    fireEvent.press(screen.getByText('Deux'));
    expect(onChange).toHaveBeenCalledWith('B');
  });
});
```

- [ ] **Step 2: Lancer le test, vérifier qu'il échoue**

Run: `npm test -w @moodly/mobile -- SegmentedControl`
Expected: FAIL — module `./SegmentedControl` introuvable.

- [ ] **Step 3: Implémenter**

Créer `apps/mobile/src/ui/SegmentedControl.tsx` :

```tsx
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius, shadow, spacing } from '../theme';

type Option<T extends string> = { value: T; label: string };
type Props<T extends string> = {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
};

export function SegmentedControl<T extends string>({ options, value, onChange }: Props<T>) {
  return (
    <View style={styles.track}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            style={[styles.item, active && styles.itemActive]}
            onPress={() => onChange(opt.value)}
          >
            <Text style={[styles.label, active && styles.labelActive]}>{opt.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xs,
  },
  item: { flex: 1, paddingVertical: spacing.sm, borderRadius: radius.sm, alignItems: 'center' },
  itemActive: { backgroundColor: colors.surface, ...shadow.card },
  label: { color: colors.textSecondary, fontFamily: fonts.bodyBold, fontSize: 14 },
  labelActive: { color: colors.textPrimary },
});
```

- [ ] **Step 4: Lancer le test, vérifier qu'il passe**

Run: `npm test -w @moodly/mobile -- SegmentedControl`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add apps/mobile/src/ui/SegmentedControl.tsx apps/mobile/src/ui/SegmentedControl.test.tsx
git commit -m "feat(mobile): primitive SegmentedControl (contexte clair) (passe design)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 4: Variante claire de `TextField`

**Files:**
- Modify: `apps/mobile/src/ui/TextField.tsx`
- Test: `apps/mobile/src/ui/TextField.test.tsx` (créer)

**Interfaces:**
- Consumes: tokens `colors`, `fonts`, `radius`, `spacing`.
- Produces: `TextField` gagne `tone?: 'dark' | 'light'` (défaut `'dark'`). API existante (prop `label: string`, `...TextInputProps`, `style`) inchangée.

- [ ] **Step 1: Écrire le test qui échoue**

Créer `apps/mobile/src/ui/TextField.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react-native';
import { TextField } from './TextField';

describe('TextField', () => {
  it('rend le label et le placeholder en tone light', () => {
    render(<TextField label="Titre" tone="light" placeholder="Boubou brodé, Robe wax…" />);
    expect(screen.getByText('Titre')).toBeTruthy();
    expect(screen.getByPlaceholderText('Boubou brodé, Robe wax…')).toBeTruthy();
  });
});
```

- [ ] **Step 2: Lancer le test, vérifier qu'il échoue**

Run: `npm test -w @moodly/mobile -- TextField`
Expected: FAIL — TypeScript refuse la prop `tone` (n'existe pas encore).

- [ ] **Step 3: Implémenter**

Remplacer le contenu de `apps/mobile/src/ui/TextField.tsx` par :

```tsx
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { colors, fonts, radius, spacing } from '../theme';

type Props = TextInputProps & {
  label: string;
  tone?: 'dark' | 'light';
};

export function TextField({ label, tone = 'dark', style, ...rest }: Props) {
  const light = tone === 'light';
  return (
    <View style={styles.wrap}>
      <Text style={[styles.label, light && styles.labelLight]}>{label}</Text>
      <TextInput
        placeholderTextColor={light ? colors.textSecondary : colors.textOnDarkMuted}
        style={[styles.input, light && styles.inputLight, style]}
        {...rest}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.lg },
  label: {
    color: colors.textOnDarkMuted,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  labelLight: { color: colors.textSecondary },
  input: {
    height: 54,
    borderRadius: radius.md,
    backgroundColor: colors.inkElevated,
    color: colors.textOnDark,
    paddingHorizontal: spacing.lg,
    fontFamily: fonts.body,
    fontSize: 16,
  },
  inputLight: {
    backgroundColor: colors.surfaceWarm,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
```

- [ ] **Step 4: Lancer le test + non-régression des écrans qui utilisent TextField**

Run: `npm test -w @moodly/mobile -- TextField SignupWizard LoginScreen`
Expected: PASS (le défaut `tone="dark"` préserve le rendu actuel de SignupWizard/LoginScreen).

- [ ] **Step 5: Typecheck**

Run: `npm run typecheck -w @moodly/mobile`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add apps/mobile/src/ui/TextField.tsx apps/mobile/src/ui/TextField.test.tsx
git commit -m "feat(mobile): TextField variante claire (tone light, défaut dark inchangé) (passe design)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 5: `PublishComposer` — flux Publier en un écran (remplace `PublishWizard`)

**Files:**
- Create: `apps/mobile/src/publish/PublishComposer.tsx`
- Create: `apps/mobile/src/publish/PublishComposer.test.tsx`
- Delete: `apps/mobile/src/publish/PublishWizard.tsx`, `apps/mobile/src/publish/PublishWizard.test.tsx`
- Modify: `apps/mobile/app/publish.tsx` (ré-export)

**Interfaces:**
- Consumes: `usePublishDesign()` (inchangé), `Chip` (Task 2), `SegmentedControl` (Task 3), `TextField` tone light (Task 4), `shadow` (Task 1), `CATEGORY_LABELS`/`DESIGN_CATEGORIES`.
- Produces: `export default function PublishComposer()` — écran clair unique ; `app/publish.tsx` ré-exporte ce composant.

- [ ] **Step 1: Écrire le test qui échoue**

Créer `apps/mobile/src/publish/PublishComposer.test.tsx` :

```tsx
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import PublishComposer from './PublishComposer';
import { usePublishDesign } from '../designs/hooks';

jest.mock('../designs/hooks');
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
const mockReplace = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ replace: mockReplace, back: jest.fn() }) }));

// La galerie renvoie 1 photo choisie au montage.
jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest.fn().mockResolvedValue({ granted: true }),
  launchImageLibraryAsync: jest.fn().mockResolvedValue({
    canceled: false,
    assets: [{ uri: 'file:///photo1.jpg' }],
  }),
}));

const mockedUsePublish = usePublishDesign as jest.MockedFunction<typeof usePublishDesign>;

// Le CTA « Partager » est `disabled` tant que titre+catégorie manquent. Sa config
// interne (disabled -> enabled) prend un cycle d'effet supplémentaire après le
// setState synchrone du chip : on retente la pression dans un waitFor jusqu'à ce
// que publish soit appelé, sans alléger les assertions finales.
async function pressUntilCalled(label: string, fn: jest.Mock) {
  await waitFor(() => {
    fireEvent.press(screen.getByText(label));
    expect(fn).toHaveBeenCalled();
  });
}

describe('PublishComposer', () => {
  beforeEach(() => mockReplace.mockClear());

  it('publie une création originale en un écran (sourceCredit non envoyé)', async () => {
    const publish = jest.fn().mockResolvedValue(undefined);
    mockedUsePublish.mockReturnValue({ publish, publishing: false });
    render(<PublishComposer />);

    // La galerie a renvoyé 1 photo → l'écran de composition s'affiche.
    await waitFor(() =>
      expect(screen.getByPlaceholderText('Boubou brodé, Robe wax…')).toBeTruthy(),
    );
    fireEvent.changeText(screen.getByPlaceholderText('Boubou brodé, Robe wax…'), 'Ma création');
    fireEvent.press(screen.getByText('Robe'));
    fireEvent.press(screen.getByText('Création originale'));

    await pressUntilCalled('Partager', publish);
    expect(publish.mock.calls[0][0]).toMatchObject({
      uris: ['file:///photo1.jpg'],
      title: 'Ma création',
      category: 'ROBE',
      postType: 'ORIGINAL',
    });
    expect(publish.mock.calls[0][0].sourceCredit).toBeUndefined();
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/(tabs)/profile'));
  });

  it('publie une inspiration avec source', async () => {
    const publish = jest.fn().mockResolvedValue(undefined);
    mockedUsePublish.mockReturnValue({ publish, publishing: false });
    render(<PublishComposer />);

    await waitFor(() =>
      expect(screen.getByPlaceholderText('Boubou brodé, Robe wax…')).toBeTruthy(),
    );
    fireEvent.changeText(screen.getByPlaceholderText('Boubou brodé, Robe wax…'), 'Inspiration');
    fireEvent.press(screen.getByText('Boubou'));
    // Inspiration est le défaut → le champ Source est visible.
    fireEvent.changeText(screen.getByPlaceholderText('Crédit ou lien (optionnel)'), 'Pinterest');

    await pressUntilCalled('Partager', publish);
    expect(publish.mock.calls[0][0]).toMatchObject({
      postType: 'INSPIRATION',
      sourceCredit: 'Pinterest',
    });
  });
});
```

- [ ] **Step 2: Lancer le test, vérifier qu'il échoue**

Run: `npm test -w @moodly/mobile -- PublishComposer`
Expected: FAIL — module `./PublishComposer` introuvable.

- [ ] **Step 3: Implémenter le composant**

Créer `apps/mobile/src/publish/PublishComposer.tsx` :

```tsx
import type { DesignCategory, PostType } from '@moodly/shared';
import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CATEGORY_LABELS, DESIGN_CATEGORIES } from '../designs/categories';
import { usePublishDesign } from '../designs/hooks';
import { colors, fonts, radius, shadow, spacing } from '../theme';
import { Chip } from '../ui/Chip';
import { SegmentedControl } from '../ui/SegmentedControl';
import { TextField } from '../ui/TextField';

export default function PublishComposer() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { publish, publishing } = usePublishDesign();

  const [uris, setUris] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DesignCategory | null>(null);
  const [description, setDescription] = useState('');
  const [postType, setPostType] = useState<PostType>('INSPIRATION');
  const [sourceCredit, setSourceCredit] = useState('');
  const [error, setError] = useState<string | null>(null);

  const canPublish = uris.length >= 1 && title.trim().length > 0 && category !== null;

  async function pickImages() {
    setError(null);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setError('Autorise l’accès aux photos pour choisir des images.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: 5,
      quality: 0.9,
    });
    if (!res.canceled) {
      setUris(res.assets.slice(0, 5).map((a) => a.uri));
    }
  }

  // La galerie s'ouvre au montage (tap ⊕ Publier). Annulation sans sélection →
  // l'état vide engageant reste affiché.
  useEffect(() => {
    void pickImages();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit() {
    if (!canPublish) return;
    setError(null);
    try {
      await publish({
        uris,
        title: title.trim(),
        category: category!,
        description: description.trim() || undefined,
        postType,
        sourceCredit:
          postType === 'INSPIRATION' && sourceCredit.trim() ? sourceCredit.trim() : undefined,
      });
      router.replace('/(tabs)/profile');
    } catch {
      setError('La publication a échoué. Réessaie.');
    }
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top + spacing.sm }]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} accessibilityLabel="Retour">
          <Feather name="chevron-left" size={28} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Nouvelle publication</Text>
        <Pressable onPress={submit} disabled={!canPublish || publishing} hitSlop={12}>
          {publishing ? (
            <ActivityIndicator color={colors.accent} />
          ) : (
            <Text style={[styles.share, !canPublish && styles.shareDisabled]}>Partager</Text>
          )}
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        {uris.length === 0 ? (
          <Pressable style={styles.emptyPicker} onPress={pickImages}>
            <Feather name="camera" size={30} color={colors.accent} />
            <Text style={styles.emptyText}>Choisir des photos</Text>
            <Text style={styles.emptyHint}>Jusqu’à 5 · la 1re sera la couverture</Text>
          </Pressable>
        ) : (
          <>
            <View style={styles.photoCard}>
              <Image source={{ uri: uris[0] }} style={styles.cover} contentFit="cover" />
              <View style={styles.thumbs}>
                {uris.map((u, i) => (
                  <Pressable
                    key={u + i}
                    testID="remove-thumb"
                    onPress={() => setUris((prev) => prev.filter((_, idx) => idx !== i))}
                  >
                    <Image source={{ uri: u }} style={styles.thumb} contentFit="cover" />
                    <View style={styles.thumbRemove}>
                      <Feather name="x" size={12} color={colors.textOnDark} />
                    </View>
                  </Pressable>
                ))}
                <Pressable style={styles.addThumb} onPress={pickImages} accessibilityLabel="Ajouter des photos">
                  <Feather name="plus" size={20} color={colors.accent} />
                </Pressable>
              </View>
            </View>

            <TextField
              label="Titre"
              tone="light"
              value={title}
              onChangeText={setTitle}
              placeholder="Boubou brodé, Robe wax…"
              maxLength={120}
            />

            <Text style={styles.section}>Catégorie</Text>
            <View style={styles.chips}>
              {DESIGN_CATEGORIES.map((c) => (
                <Chip
                  key={c}
                  label={CATEGORY_LABELS[c]}
                  active={category === c}
                  onPress={() => setCategory(c)}
                />
              ))}
            </View>

            <Text style={styles.section}>Type de publication</Text>
            <SegmentedControl
              options={[
                { value: 'INSPIRATION', label: 'Inspiration' },
                { value: 'ORIGINAL', label: 'Création originale' },
              ]}
              value={postType}
              onChange={setPostType}
            />
            {postType === 'INSPIRATION' ? (
              <>
                <Text style={styles.hint}>Contenu de découverte. Ajoute la source si tu la connais.</Text>
                <TextField
                  label="Source"
                  tone="light"
                  value={sourceCredit}
                  onChangeText={setSourceCredit}
                  placeholder="Crédit ou lien (optionnel)"
                  maxLength={200}
                />
              </>
            ) : (
              <Text style={styles.hint}>Ta création. Un filigrane © {'{'}atelier{'}'} protégera tes photos.</Text>
            )}

            <TextField
              label="Description (optionnel)"
              tone="light"
              value={description}
              onChangeText={setDescription}
              placeholder="Tissu, coupe, détails…"
              style={styles.multiline}
              multiline
            />
          </>
        )}

        {error && <Text style={styles.error}>{error}</Text>}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface, paddingHorizontal: spacing.xl },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 44,
  },
  headerTitle: { color: colors.textPrimary, fontFamily: fonts.bodyHeavy, fontSize: 16 },
  share: { color: colors.accent, fontFamily: fonts.bodyHeavy, fontSize: 16 },
  shareDisabled: { color: colors.textSecondary },
  body: { paddingTop: spacing.lg, paddingBottom: 120 },
  emptyPicker: {
    height: 320,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceWarm,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  emptyText: { color: colors.textPrimary, fontFamily: fonts.bodyHeavy, fontSize: 16 },
  emptyHint: { color: colors.textSecondary, fontFamily: fonts.bodyRegular, fontSize: 13 },
  photoCard: {
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceWarm,
    padding: spacing.sm,
    marginBottom: spacing.xl,
    ...shadow.card,
  },
  cover: { width: '100%', height: 300, borderRadius: radius.md, backgroundColor: colors.border },
  thumbs: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm, flexWrap: 'wrap' },
  thumb: { width: 54, height: 54, borderRadius: radius.sm, backgroundColor: colors.border },
  thumbRemove: {
    position: 'absolute',
    top: spacing.xs / 2,
    right: spacing.xs / 2,
    width: 18,
    height: 18,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(23,18,15,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addThumb: {
    width: 54,
    height: 54,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    color: colors.textSecondary,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.xl },
  hint: {
    color: colors.textSecondary,
    fontFamily: fonts.bodyRegular,
    fontSize: 13,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  multiline: { height: 100, paddingTop: spacing.md, textAlignVertical: 'top' },
  error: { color: colors.danger, fontFamily: fonts.bodyBold, textAlign: 'center', marginTop: spacing.lg },
});
```

- [ ] **Step 4: Convertir la route en ré-export et supprimer l'ancien wizard**

Remplacer **tout** le contenu de `apps/mobile/app/publish.tsx` par :

```tsx
export { default } from '../src/publish/PublishComposer';
```

Puis supprimer les fichiers de l'ancien assistant :

```bash
git rm apps/mobile/src/publish/PublishWizard.tsx apps/mobile/src/publish/PublishWizard.test.tsx
```

- [ ] **Step 5: Lancer le test, vérifier qu'il passe**

Run: `npm test -w @moodly/mobile -- PublishComposer`
Expected: PASS (2 cas).

- [ ] **Step 6: Typecheck + suite mobile complète (non-régression)**

Run: `npm run typecheck -w @moodly/mobile && npm test -w @moodly/mobile`
Expected: PASS (typecheck vert ; toutes les suites vertes — le flake connu SignupWizard/PublishComposer ne tombe qu'en parallèle, relancer en isolé si besoin).

- [ ] **Step 7: Commit**

```bash
git add apps/mobile/src/publish/PublishComposer.tsx apps/mobile/src/publish/PublishComposer.test.tsx apps/mobile/app/publish.tsx
git commit -m "feat(mobile): flux Publier en un écran (PublishComposer clair, remplace le wizard) (passe design)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Vérification finale (après toutes les tâches)

- [ ] **Mobile — suite complète + typecheck**

Run: `npm test -w @moodly/mobile && npm run typecheck -w @moodly/mobile`
Expected: PASS

- [ ] **Contrôle visuel (Manou, Expo Go)** — publier une photo passe bien par galerie → 1 écran clair → Partager, en Inspiration (avec source) et en Création originale.
