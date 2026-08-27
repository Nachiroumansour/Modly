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
    if (publishing) return;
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
                    accessibilityLabel="Retirer cette photo"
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
