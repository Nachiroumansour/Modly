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
