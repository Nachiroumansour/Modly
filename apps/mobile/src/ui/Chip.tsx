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
