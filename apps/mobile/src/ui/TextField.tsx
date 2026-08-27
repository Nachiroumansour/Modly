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
