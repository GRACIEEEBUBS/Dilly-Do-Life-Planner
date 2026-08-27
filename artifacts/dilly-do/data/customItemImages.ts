import { ImageSourcePropType } from 'react-native';

const cleaningImage = require('../assets/images/custom/cleaning-sparkle.jpeg');

export function customItemImage(title = '', category = ''): ImageSourcePropType | undefined {
  const value = `${title} ${category}`.toLowerCase();
  if (/(clean|tidy|wash|vacuum|laundry|dishes|room reset)/.test(value)) return cleaningImage;
  return undefined;
}