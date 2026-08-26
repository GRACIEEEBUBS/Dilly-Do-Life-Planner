import { ImageSourcePropType } from 'react-native';

const images = {
  garden: require('../assets/images/catalog/user/IMG_1420_1787739965469.jpeg'),
  puzzles: require('../assets/images/catalog/user/IMG_1419_1787739972555.jpeg'),
  'face-drawing': require('../assets/images/catalog/user/IMG_1394_1787740041450.jpeg'),
  food: require('../assets/images/catalog/user/IMG_1381_1787723260336.jpeg'),
  cookies: require('../assets/images/catalog/user/IMG_1393_1787740041450.jpeg'),
  painting: require('../assets/images/catalog/user/IMG_1400_1787740013072.jpeg'),
  guitar: require('../assets/images/catalog/user/IMG_1406_1787740002407.jpeg'),
  singing: require('../assets/images/catalog/user/IMG_1407_1787740002406.jpeg'),
  bedazzling: require('../assets/images/catalog/user/IMG_1408_1787739990534.jpeg'),
} as const;

export function catalogImageFor(name: string, _category = ''): ImageSourcePropType | undefined {
  const value = name.toLowerCase();
  if (value.includes('bedazzl')) return images.bedazzling;
  if (value.includes('pizza')) return images.food;
  if (value.includes('cookie')) return images.cookies;
  if (value.includes('paint')) return images.painting;
  if (value.includes('draw')) return images['face-drawing'];
  if (value.includes('garden') || value.includes('plant')) return images.garden;
  if (value.includes('puzzle')) return images.puzzles;
  if (value.includes('guitar')) return images.guitar;
  if (value.includes('sing') || value.includes('song')) return images.singing;
  return undefined;
}