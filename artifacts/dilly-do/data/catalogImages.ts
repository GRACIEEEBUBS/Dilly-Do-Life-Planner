import { ImageSourcePropType } from 'react-native';

const images = {
  garden: require('../assets/images/catalog/user/IMG_1420_1787739965469.jpeg'),
  puzzles: require('../assets/images/catalog/user/IMG_1419_1787739972555.jpeg'),
  coloring: require('../assets/images/catalog/user/IMG_1418_1787739972555.jpeg'),
  embroidery: require('../assets/images/catalog/user/IMG_1417_1787739972555.jpeg'),
  candles: require('../assets/images/catalog/user/IMG_1416_1787739980813.jpeg'),
  'face-drawing': require('../assets/images/catalog/user/IMG_1394_1787740041450.jpeg'),
  sewing: require('../assets/images/catalog/user/IMG_1403_1787740002407.jpeg'),
  yarn: require('../assets/images/catalog/user/IMG_1415_1787739980813.jpeg'),
  food: require('../assets/images/catalog/user/IMG_1381_1787723260336.jpeg'),
  journal: require('../assets/images/catalog/user/IMG_1392_1787740041450.jpeg'),
  cookies: require('../assets/images/catalog/user/IMG_1393_1787740041450.jpeg'),
  painting: require('../assets/images/catalog/user/IMG_1400_1787740013072.jpeg'),
  jewelry: require('../assets/images/catalog/user/IMG_1402_1787740013072.jpeg'),
  'music-photo': require('../assets/images/catalog/user/IMG_1406_1787740002407.jpeg'),
  'color-crafts': require('../assets/images/catalog/user/IMG_1413_1787739980813.jpeg'),
  'food-color': require('../assets/images/catalog/user/IMG_1409_1787739990534.jpeg'),
  'sunset-photo': require('../assets/images/catalog/user/IMG_1410_1787739990534.jpeg'),
  'shadow-photo': require('../assets/images/catalog/user/IMG_1412_1787739990534.jpeg'),
  beads: require('../assets/images/catalog/user/IMG_1402_1787740013072.jpeg'),
  'craft-table': require('../assets/images/catalog/user/IMG_1408_1787739990534.jpeg'),
  'art-journal': require('../assets/images/catalog/user/IMG_1392_1787740041450.jpeg'),
} as const;

export function catalogImageFor(name: string, category = ''): ImageSourcePropType {
  const value = `${name} ${category}`.toLowerCase();
  if (/pizza|cooking|recipe|food|meal|spice|latte|drink/.test(value)) return images.food;
  if (/cookie|baking|cake|dessert|sweet/.test(value)) return images.cookies;
  if (/garden|plant|flower|nature|outdoor|herb/.test(value)) return images.garden;
  if (/puzzle|jigsaw/.test(value)) return images.puzzles;
  if (/coloring|colouring|marker|crayon/.test(value)) return images.coloring;
  if (/embroid|cross.stitch|needlepoint/.test(value)) return images.embroidery;
  if (/candle/.test(value)) return images.candles;
  if (/sew|quil|patchwork/.test(value)) return images.sewing;
  if (/knit|crochet|yarn|weav|textile/.test(value)) return images.yarn;
  if (/journal|scrapbook|travel album|memory book/.test(value)) return images.journal;
  if (/paint|stripe|abstract/.test(value)) return images.painting;
  if (/draw|sketch|illustrat|portrait/.test(value)) return images['face-drawing'];
  if (/jewel|bead|bracelet|necklace/.test(value)) return images.jewelry;
  if (/music|sing|song|guitar|piano|rhythm/.test(value)) return images['music-photo'];
  if (/craft|creative|making/.test(value)) return images['craft-table'];
  if (/photo|sunset|watch|walk/.test(value)) return images['sunset-photo'];
  if (/relax|calm|mindful/.test(value)) return images['shadow-photo'];
  if (/learn|study|language/.test(value)) return images['art-journal'];
  return images['color-crafts'];
}