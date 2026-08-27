import { render, screen } from '@testing-library/react-native';
import { TextField } from './TextField';

describe('TextField', () => {
  it('rend le label et le placeholder en tone light', () => {
    render(<TextField label="Titre" tone="light" placeholder="Boubou brodé, Robe wax…" />);
    expect(screen.getByText('Titre')).toBeTruthy();
    expect(screen.getByPlaceholderText('Boubou brodé, Robe wax…')).toBeTruthy();
  });
});
