import { ImageSourcePropType } from 'react-native';

const images = {
  garden: require('../assets/images/catalog/user/IMG_1420_1787739965469.jpeg'),
  puzzles: require('../assets/images/catalog/user/IMG_1419_1787739972555.jpeg'),
  'face-drawing': require('../assets/images/catalog/user/IMG_1394_1787740041450.jpeg'),
  food: require('../assets/images/catalog/user/IMG_1381_1787723260336.jpeg'),
  cookies: require('../assets/images/catalog/user/IMG_1393_1787740041450.jpeg'),
  scrapbook: require('../assets/images/catalog/user/IMG_1392_1787740041450.jpeg'),
  painting: require('../assets/images/catalog/user/IMG_1400_1787740013072.jpeg'),
  guitar: require('../assets/images/catalog/user/IMG_1406_1787740002407.jpeg'),
  singing: require('../assets/images/catalog/user/IMG_1407_1787740002406.jpeg'),
  bedazzling: require('../assets/images/catalog/user/IMG_1408_1787739990534.jpeg'),
  birds: require('../assets/images/catalog/user/IMG_1421_1787741103933.jpeg'),
  picnic: require('../assets/images/catalog/user/IMG_1423_1787741103933.jpeg'),
  soap: require('../assets/images/catalog/user/IMG_1424_1787741103933.jpeg'),
  hiking: require('../assets/images/catalog/user/IMG_1425_1787741103933.jpeg'),
  paddle: require('../assets/images/catalog/user/IMG_1426_1787741103933.jpeg'),
  market: require('../assets/images/catalog/user/IMG_1427_1787741103933.jpeg'),
  thrift: require('../assets/images/catalog/user/IMG_1428_1787741103933.jpeg'),
  cinnamon: require('../assets/images/catalog/user/IMG_1429_1787741103933.jpeg'),
  room: require('../assets/images/catalog/user/IMG_1434_1787741103932.jpeg'),
  makeup: require('../assets/images/catalog/user/IMG_1435_1787741103932.jpeg'),
  nails: require('../assets/images/catalog/user/IMG_1436_1787741103932.jpeg'),
  slime: require('../assets/images/catalog/user/IMG_1438_1787741103932.jpeg'),
  altoid: require('../assets/images/catalog/user/IMG_1450_1787741626340.jpeg'),
  stickers: require('../assets/images/catalog/user/IMG_1449_1787741626341.jpeg'),
  tanning: require('../assets/images/catalog/user/IMG_1448_1787741626341.jpeg'),
  scrub: require('../assets/images/catalog/user/IMG_1447_1787741626341.jpeg'),
  selfcare: require('../assets/images/catalog/user/IMG_1444_1787741626341.jpeg'),
  reading: require('../assets/images/catalog/user/IMG_1443_1787741626341.jpeg'),
  gym: require('../assets/images/catalog/user/IMG_1442_1787741626341.jpeg'),
  yoga: require('../assets/images/catalog/user/IMG_1441_1787741626341.jpeg'),
  journaling: require('../assets/images/catalog/user/IMG_1440_1787741626341.jpeg'),
  pillows: require('../assets/images/catalog/user/IMG_1451_1787741810292.jpeg'),
  flags: require('../assets/images/catalog/user/IMG_1453_1787741810292.jpeg'),
  frames: require('../assets/images/catalog/user/IMG_1454_1787741810291.jpeg'),
  bookmarks: require('../assets/images/catalog/user/IMG_1452_1787741810292.jpeg'),
  squishies: require('../assets/images/catalog/user/IMG_1456_1787741971759.jpeg'),
  bulletin: require('../assets/images/catalog/user/IMG_1457_1787742060581.jpeg'),
} as const;

export function catalogImageFor(name: string, _category = ''): ImageSourcePropType | undefined {
  const value = name.toLowerCase();
  if (value.includes('bedazzl')) return images.bedazzling;
  if (value.includes('bird') || value.includes('nature journal')) return images.birds;
  if (value.includes('pizza')) return images.food;
  if (value.includes('cookie')) return images.cookies;
  if (value.includes('scrapbook')) return images.scrapbook;
  if (value.includes('cinnamon')) return images.cinnamon;
  if (value.includes('picnic')) return images.picnic;
  if (value.includes('soap')) return images.soap;
  if (value.includes('hiking') || value.includes('mountain')) return images.hiking;
  if (value.includes('paddle')) return images.paddle;
  if (value.includes('market')) return images.market;
  if (value.includes('thrift')) return images.thrift;
  if (value.includes('room') || value.includes('home styling')) return images.room;
  if (value.includes('makeup')) return images.makeup;
  if (value.includes('nail')) return images.nails;
  if (value.includes('slime')) return images.slime;
  if (value.includes('altoid') || /(^|\s)tin(s)?(\s|$)/.test(value)) return images.altoid;
  if (value.includes('sticker')) return images.stickers;
  if (value.includes('tan')) return images.tanning;
  if (value.includes('scrub')) return images.scrub;
  if (value.includes('self-care') || value.includes('self care')) return images.selfcare;
  if (value.includes('read')) return images.reading;
  if (value.includes('gym') || value.includes('workout')) return images.gym;
  if (value.includes('yoga')) return images.yoga;
  if (value.includes('journal')) return images.journaling;
  if (value.includes('pillow')) return images.pillows;
  if (value.includes('name flag') || value.includes('felt flag')) return images.flags;
  if (value.includes('picture frame') || value.includes('painted frame')) return images.frames;
  if (value.includes('bookmark')) return images.bookmarks;
  if (value.includes('squish')) return images.squishies;
  if (value.includes('bulletin board')) return images.bulletin;
  if (value.includes('paint')) return images.painting;
  if (value.includes('draw')) return images['face-drawing'];
  if (value.includes('garden') || value.includes('plant')) return images.garden;
  if (value.includes('puzzle')) return images.puzzles;
  if (value.includes('guitar')) return images.guitar;
  if (value.includes('sing') || value.includes('song')) return images.singing;
  return undefined;
}