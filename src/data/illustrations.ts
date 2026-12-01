import type { IllustrationTheme } from '../types/worksheet';

export interface IllustrationAsset {
  theme: IllustrationTheme;
  label: string;
  src: string;
  alt: string;
}

export const ILLUSTRATION_ASSETS: Record<IllustrationTheme, IllustrationAsset> = {
  woodland: {
    theme: 'woodland',
    label: 'Woodland',
    src: '/src/assets/images/illo_woodland_animals_1796100334334.jpg',
    alt: 'Black ink line illustration of a friendly fox, a hedgehog, and a robin by an oak tree',
  },
  space: {
    theme: 'space',
    label: 'Outer Space',
    src: '/src/assets/images/illo_space_explorer_1796100335678.jpg',
    alt: 'Black ink line illustration of a little rocket flying past a crescent moon and ringed planet',
  },
  garden: {
    theme: 'garden',
    label: 'Garden',
    src: '/src/assets/images/illo_garden_kitchen_1796100336233.jpg',
    alt: 'Black ink line illustration of sunflowers, butterflies, a watering can, and a basket of fruit',
  },
  ocean: {
    theme: 'ocean',
    label: 'Ocean',
    src: '/src/assets/images/illo_ocean_friends_1796100336192.jpg',
    alt: 'Black ink line illustration of a sea turtle swimming with little striped fish above coral',
  },
};

export const ILLUSTRATION_LIST: IllustrationAsset[] = [
  ILLUSTRATION_ASSETS.woodland,
  ILLUSTRATION_ASSETS.garden,
  ILLUSTRATION_ASSETS.space,
  ILLUSTRATION_ASSETS.ocean,
];
