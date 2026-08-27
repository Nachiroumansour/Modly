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
