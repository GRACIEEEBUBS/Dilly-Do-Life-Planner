import { ImageSourcePropType } from 'react-native';

const images = {
  garden: require('../assets/images/catalog/user/IMG_1420_1787739965469.jpeg'),
  puzzles: require('../assets/images/catalog/user/IMG_1419_1787739972555.jpeg'),
  'face-drawing': require('../assets/images/catalog/user/IMG_1394_1787740041450.jpeg'),
  food: require('../assets/images/catalog/user/IMG_1381_1787723260336.jpeg'),
  cookies: require('../assets/images/catalog/user/IMG_1393_1787740041450.jpeg'),
  scrapbook: require('../assets/images/catalog/user/IMG_1392_1787747614944.jpeg'),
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
  piano: require('../assets/images/catalog/user/IMG_1474_1787747489545.jpeg'),
  chess: require('../assets/images/catalog/user/IMG_1475_1787747489545.jpeg'),
  vlogging: require('../assets/images/catalog/user/IMG_1476_1787747489545.jpeg'),
  story: require('../assets/images/catalog/user/IMG_1477_1787747489545.jpeg'),
  donate: require('../assets/images/catalog/user/IMG_1478_1787747489546.jpeg'),
  organize: require('../assets/images/catalog/user/IMG_1479_1787747489546.jpeg'),
  oats: require('../assets/images/catalog/user/IMG_1481_1787747489546.jpeg'),
  posters: require('../assets/images/catalog/user/IMG_1482_1787747489546.jpeg'),
  fan: require('../assets/images/catalog/user/IMG_1437_1787747572702.jpeg'),
  colouring: require('../assets/images/catalog/user/IMG_1418_1787747572703.jpeg'),
  knitting: require('../assets/images/catalog/user/IMG_1414_1787747572703.jpeg'),
  calendar: require('../assets/images/catalog/user/IMG_1413_1787747572703.jpeg'),
  sewing: require('../assets/images/catalog/user/IMG_1403_1787747572703.jpeg'),
  calligraphy: require('../assets/images/catalog/user/IMG_1398_1787747614944.jpeg'),
  berries: require('../assets/images/catalog/user/IMG_1483_1787748257138.jpeg'),
  rockClimbing: require('../assets/images/catalog/user/IMG_1484_1787748257138.jpeg'),
  clothingDesign: require('../assets/images/catalog/user/IMG_1485_1787748257138.jpeg'),
  firstAid: require('../assets/images/catalog/user/IMG_1486_1787748257139.jpeg'),
  colourByNumber: require('../assets/images/catalog/user/IMG_1487_1787748257139.jpeg'),
  timeCapsule: require('../assets/images/catalog/user/IMG_1491_1787749581455.jpeg'),
  crosswords: require('../assets/images/catalog/user/IMG_1490_1787749581455.jpeg'),
  rockPainting: require('../assets/images/catalog/user/IMG_1489_1787749581455.jpeg'),
  tieDye: require('../assets/images/catalog/user/IMG_1488_1787749581455.jpeg'),
  flowerCrowns: require('../assets/images/catalog/user/IMG_1492_1787751664360.jpeg'),
  feltCrowns: require('../assets/images/catalog/user/IMG_1493_1787751664360.jpeg'),
  flowerPots: require('../assets/images/catalog/user/IMG_1494_1787751664360.jpeg'),
  flowerPressing: require('../assets/images/catalog/user/IMG_1495_1787751664361.jpeg'),
  springPicnic: require('../assets/images/catalog/user/IMG_1496_1787751664361.jpeg'),
  easterEggHunt: require('../assets/images/catalog/user/IMG_1497_1787751664361.jpeg'),
  shellFlowerCross: require('../assets/images/catalog/user/IMG_1498_1787751664361.jpeg'),
  springNatureWalk: require('../assets/images/catalog/user/IMG_1499_1787751664361.jpeg'),
  summerIceCream: require('../assets/images/catalog/user/IMG_1500_1787751785517.jpeg'),
  summerSunsetPicnic: require('../assets/images/catalog/user/IMG_1501_1787751785517.jpeg'),
  summerSnorkel: require('../assets/images/catalog/user/IMG_1502_1787751785517.jpeg'),
  summerScrapbook: require('../assets/images/catalog/user/IMG_1503_1787751785517.jpeg'),
  summerBeachDay: require('../assets/images/catalog/user/IMG_1504_1787751785517.jpeg'),
  summerStringJewelry: require('../assets/images/catalog/user/IMG_1507_1787751785517.jpeg'),
  summerShellOrganizer: require('../assets/images/catalog/user/IMG_1508_1787751785517.jpeg'),
  summerShellAnimals: require('../assets/images/catalog/user/IMG_1509_1787751785517.jpeg'),
  summerShellCandles: require('../assets/images/catalog/user/IMG_1510_1787751785517.jpeg'),
  autumnCarvePumpkins: require('../assets/images/catalog/user/IMG_1511_1787788882433.jpeg'),
  autumnFallBaking: require('../assets/images/catalog/user/IMG_1512_1787788882435.jpeg'),
  autumnMovieNight: require('../assets/images/catalog/user/IMG_1513_1787788882435.jpeg'),
  autumnScentedCandle: require('../assets/images/catalog/user/IMG_1514_1787788882435.jpeg'),
  autumnClayCharms: require('../assets/images/catalog/user/IMG_1516_1787788882435.jpeg'),
  autumnYarnPumpkin: require('../assets/images/catalog/user/IMG_1517_1787788882435.jpeg'),
  autumnKnitSocks: require('../assets/images/catalog/user/IMG_1518_1787788882435.jpeg'),
  autumnBucketList: require('../assets/images/catalog/user/IMG_1532_1787789091957.jpeg'),
  autumnPickApples: require('../assets/images/catalog/user/IMG_1533_1787789091957.jpeg'),
  autumnCaramelisedApples: require('../assets/images/catalog/user/IMG_1534_1787789091957.jpeg'),
  autumnReadUnderTree: require('../assets/images/catalog/user/IMG_1535_1787789091957.jpeg'),
  autumnBikePark: require('../assets/images/catalog/user/IMG_1536_1787789091957.jpeg'),
  autumnLibrary: require('../assets/images/catalog/user/IMG_1537_1787789353131.jpeg'),
  autumnPumpkinPatch: require('../assets/images/catalog/user/IMG_1538_1787789353130.jpeg'),
  autumnRakeLeaves: require('../assets/images/catalog/user/IMG_1539_1787789491204.jpeg'),
  autumnCinnamonPancakes: require('../assets/images/catalog/user/IMG_1540_1787789491181.jpeg'),
  winterCookies: require('../assets/images/catalog/user/IMG_1519_1787789955875.jpeg'),
  winterGingerbreadHouse: require('../assets/images/catalog/user/IMG_1520_1787789955876.jpeg'),
  winterTree: require('../assets/images/catalog/user/IMG_1521_1787789955876.jpeg'),
  winterFeltOrnaments: require('../assets/images/catalog/user/IMG_1522_1787789955876.jpeg'),
  winterCandle: require('../assets/images/catalog/user/IMG_1523_1787789955876.jpeg'),
  winterKnitwear: require('../assets/images/catalog/user/IMG_1524_1787789955876.jpeg'),
  winterHotChocolate: require('../assets/images/catalog/user/IMG_1525_1787789955876.jpeg'),
  winterMovies: require('../assets/images/catalog/user/IMG_1526_1787789955876.jpeg'),
  winterPlaylist: require('../assets/images/catalog/user/IMG_1527_1787789955876.jpeg'),
  winterStarbucks: require('../assets/images/catalog/user/IMG_1528_1787789955876.jpeg'),
  winterAdventCalendar: require('../assets/images/catalog/user/IMG_1529_1787789955877.jpeg'),
  winterSecretSanta: require('../assets/images/catalog/user/IMG_1530_1787789955877.jpeg'),
  winterSnowman: require('../assets/images/catalog/user/IMG_1542_1787790354592.jpeg'),
  winterSledding: require('../assets/images/catalog/user/IMG_1543_1787790354592.jpeg'),
  winterMarket: require('../assets/images/catalog/user/IMG_1544_1787790354592.jpeg'),
  winterWalk: require('../assets/images/catalog/user/IMG_1545_1787790354592.jpeg'),
  winterIceSkating: require('../assets/images/catalog/user/IMG_1547_1787790354592.jpeg'),
  winterSnowAngels: require('../assets/images/catalog/user/IMG_1548_1787790354592.jpeg'),
} as const;

export function catalogImageFor(name: string, _category = ''): ImageSourcePropType | undefined {
  const value = name.toLowerCase();
  if (value.includes('carve pumpkins')) return images.autumnCarvePumpkins;
  if (value.includes('fall baking')) return images.autumnFallBaking;
  if (value.includes('cozy movie night')) return images.autumnMovieNight;
  if (value.includes('fall scented candle')) return images.autumnScentedCandle;
  if (value.includes('spratt clay fall charms')) return images.autumnClayCharms;
  if (value.includes('crochet a pumpkin')) return images.autumnYarnPumpkin;
  if (value.includes('pair of socks')) return images.autumnKnitSocks;
  if (value.includes('pick apples')) return images.autumnPickApples;
  if (value.includes('caramelised apples')) return images.autumnCaramelisedApples;
  if (value.includes('read under a tree')) return images.autumnReadUnderTree;
  if (value.includes('bike in the park')) return images.autumnBikePark;
  if (value.includes('fall bucket list')) return images.autumnBucketList;
  if (value.includes('local library')) return images.autumnLibrary;
  if (value.includes('pumpkin patch')) return images.autumnPumpkinPatch;
  if (value.includes('rake leaves')) return images.autumnRakeLeaves;
  if (value.includes('cinnamon pancakes')) return images.autumnCinnamonPancakes;
  if (value.includes('christmas cookies')) return images.winterCookies;
  if (value.includes('gingerbread houses')) return images.winterGingerbreadHouse;
  if (value.includes('xmas tree')) return images.winterTree;
  if (value.includes('felt ornaments')) return images.winterFeltOrnaments;
  if (value.includes('winter smelling candle')) return images.winterCandle;
  if (value.includes('sweater or scarf')) return images.winterKnitwear;
  if (value.includes('hot chocolate')) return images.winterHotChocolate;
  if (value.includes('christmas movies')) return images.winterMovies;
  if (value.includes('winter play list')) return images.winterPlaylist;
  if (value.includes('xmas starbux')) return images.winterStarbucks;
  if (value.includes('advent calander')) return images.winterAdventCalendar;
  if (value.includes('secret santa')) return images.winterSecretSanta;
  if (value.includes('snowman')) return images.winterSnowman;
  if (value.includes('sledding')) return images.winterSledding;
  if (value.includes('xmas market')) return images.winterMarket;
  if (value.includes('winter walk')) return images.winterWalk;
  if (value.includes('ice skating')) return images.winterIceSkating;
  if (value.includes('snow angels')) return images.winterSnowAngels;
  if (value.includes('homemade ice cream')) return images.summerIceCream;
  if (value.includes('beach sunset picnic')) return images.summerSunsetPicnic;
  if (value.includes('snorkel in the ocean')) return images.summerSnorkel;
  if (value.includes('summer scrapbook')) return images.summerScrapbook;
  if (value.includes('beach day') && value.includes('bring food')) return images.summerBeachDay;
  if (value.includes('string anklets') && value.includes('bracelets')) return images.summerStringJewelry;
  if (value.includes('shell') && value.includes('jewellery organizer')) return images.summerShellOrganizer;
  if (value.includes('shell animals')) return images.summerShellAnimals;
  if (value.includes('shell candles')) return images.summerShellCandles;
  if (value.includes('time capsule')) return images.timeCapsule;
  if (value.includes('crossword')) return images.crosswords;
  if (value.includes('rock paint') || value.includes('paint a rock')) return images.rockPainting;
  if (value.includes('tie dye') || value.includes('tie-dye')) return images.tieDye;
  if (value.includes('flower crown')) return images.flowerCrowns;
  if (value.includes('felt crown')) return images.feltCrowns;
  if (value.includes('flower pot')) return images.flowerPots;
  if (value.includes('flower press')) return images.flowerPressing;
  if (value.includes('spring picnic')) return images.springPicnic;
  if (value.includes('easter egg')) return images.easterEggHunt;
  if (value.includes('shell') && value.includes('cross')) return images.shellFlowerCross;
  if (value.includes('spring nature walk')) return images.springNatureWalk;
  if (value.includes('berry')) return images.berries;
  if (value.includes('rock climb') || value.includes('climbing')) return images.rockClimbing;
  if (value.includes('design clothing') || value.includes('clothing design')) return images.clothingDesign;
  if (value.includes('first aid') || value.includes('first-aid')) return images.firstAid;
  if (value.includes('colour by number') || value.includes('color by number')) return images.colourByNumber;
  if (value.includes('piano')) return images.piano;
  if (value.includes('chess')) return images.chess;
  if (value.includes('vlog')) return images.vlogging;
  if (value.includes('story')) return images.story;
  if (value.includes('donat')) return images.donate;
  if (value.includes('organis') || value.includes('organiz')) return images.organize;
  if (value.includes('oat')) return images.oats;
  if (value.includes('poster')) return images.posters;
  if (value.includes('fan paint')) return images.fan;
  if (value.includes('colour') || value.includes('coloring')) return images.colouring;
  if (value.includes('knit')) return images.knitting;
  if (value.includes('calendar') || value.includes('calander')) return images.calendar;
  if (value.includes('sew')) return images.sewing;
  if (value.includes('calligraph')) return images.calligraphy;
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