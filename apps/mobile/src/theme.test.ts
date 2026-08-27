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
