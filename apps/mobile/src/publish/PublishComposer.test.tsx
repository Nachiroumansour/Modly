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

  it('ne publie pas tant que titre et catégorie manquent (CTA désactivé)', async () => {
    const publish = jest.fn().mockResolvedValue(undefined);
    mockedUsePublish.mockReturnValue({ publish, publishing: false });
    render(<PublishComposer />);

    // La galerie a renvoyé 1 photo → l'écran de composition s'affiche, mais
    // titre + catégorie manquent → le CTA reste désactivé.
    await waitFor(() =>
      expect(screen.getByPlaceholderText('Boubou brodé, Robe wax…')).toBeTruthy(),
    );
    fireEvent.press(screen.getByText('Partager'));
    expect(publish).not.toHaveBeenCalled();
  });
});
