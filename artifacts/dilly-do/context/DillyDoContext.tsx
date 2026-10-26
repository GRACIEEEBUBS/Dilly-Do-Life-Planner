import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import React, { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { ImageSourcePropType, Platform } from 'react-native';
import { SeasonalTag } from '../data/activityCatalog';
import { DoodleScene, getDoodleScene } from '../components/DoodleIllustration';
import { catalogImageFor } from '../data/catalogImages';
import { daySectionFor, DaySection } from '../data/daySections';
import { localDateKey } from '../data/dateKeys';
import { SeasonalAvailability, springAvailability, summerAvailability, autumnAvailability, winterAvailability, easterAvailability, isIdeaAvailable } from '../data/seasonalAvailability';
import { useCurrentLocalDate } from '../hooks/useCurrentLocalDate';
import { customItemIcon } from '../data/customIcons';
import { CrazyDayAnswers, crazyDayMatchScore, personalizeCrazyDay } from '../data/crazyDay';

export type Task = {
  id: string;
  title: string;
  date: string;
  time?: string;
  endTime?: string;
  category: string;
  priority: 'low' | 'medium' | 'high';
  completed: boolean;
  notes?: string;
  repeat?: 'none' | 'daily' | 'weekly' | 'monthly';
  reminder?: boolean;
  notificationId?: string;
  icon?: string;
  image?: ImageSourcePropType;
  doodle?: DoodleScene;
  createdAt?: string;
  sourceType?: 'custom' | 'catalog' | 'project';
};
export type ProjectSubtask = { id: string; title: string; completed: boolean; taskId?: string };
export type ProjectStatus = 'active' | 'completed' | 'archived';
export type Project = {
  id: string;
  title: string;
  description: string;
  deadline?: string;
  priority?: 'low' | 'medium' | 'high';
  icon?: string;
  subtasks: ProjectSubtask[];
  createdAt?: string;
  category?: string;
  startDate?: string;
  targetDate?: string;
  notes?: string;
  status?: ProjectStatus;
  tags?: string[];
  relatedHobbyIds?: string[];
  relatedActivityIds?: string[];
};
export type ImportantProject = {
  id: string;
  title: string;
  description: string;
  priority: 'top' | 'high' | 'normal';
  completed: boolean;
  sourceType: 'custom' | 'project' | 'hobby' | 'activity' | 'challenge';
  sourceId?: string;
  icon?: string;
  image?: ImageSourcePropType;
  doodle?: DoodleScene;
  order: number;
  createdAt?: string;
};
export type JournalEntry = { id: string; title: string; body: string; mood: string; date: string; tags?: string[] };
export type BucketItem = { id: string; title: string; category: string; completed: boolean; deadline?: string; notes?: string };
export type Hobby = {
  id: string; name: string; reason: string; difficulty: string; time: string; cost: string; icon: string; tags: string[]; indoor: boolean; group: boolean; category?: string;
  image?: ImageSourcePropType; doodle?: DoodleScene; materials?: string[]; instructions?: string[]; details?: string; beginnerFriendly?: boolean; relatedIds?: string[]; seasons?: SeasonalTag[]; availability?: SeasonalAvailability;
};
export type Activity = {
  id: string; name: string; description: string; category: string; time: string; cost: string; indoor: boolean; group: boolean; icon: string;
  image?: ImageSourcePropType; doodle?: DoodleScene; materials?: string[]; instructions?: string[]; details?: string; difficulty?: string; beginnerFriendly?: boolean; tags?: string[]; relatedIds?: string[]; seasons?: SeasonalTag[]; availability?: SeasonalAvailability;
};
export type RoutineStep = { id: string; title: string; minutes: number; completed: boolean; time?: string };
export type Routine = { id: string; name: string; wakeTime: string; reminder: boolean; notificationId?: string; stepNotificationIds?: string[]; steps: RoutineStep[] };
export type LongTermProjectMilestone = { id: string; title: string; completed: boolean };
export type LongTermProjectEntry = { id: string; note: string; date: string };
export type LongTermProject = {
  id: string;
  title: string;
  description: string;
  targetDate?: string;
  progress: number;
  completed: boolean;
  archived: boolean;
  milestones: LongTermProjectMilestone[];
  entries: LongTermProjectEntry[];
  scrapbookEntryId?: string;
  scrapbookSavedForUserId?: string;
  createdAt: string;
  updatedAt: string;
};
const checklistProgress = (items: LongTermProjectMilestone[]) =>
  items.length ? Math.round(items.filter(item => item.completed).length / items.length * 100) : 0;
export type RecommendationAnswers = Record<string, string[]>;
export type FocusSettings = { enabled: boolean; minutes: number; message: string };
export type CustomPalette = {
  background: string; foreground: string; card: string; cardForeground: string; primary: string; primaryForeground: string;
  secondary: string; secondaryForeground: string; muted: string; mutedForeground: string; accent: string; accentForeground: string;
  destructive: string; destructiveForeground: string; border: string; input: string;
};
type State = {
  tasks: Task[]; projects: Project[]; importantProjects: ImportantProject[]; longTermProjects: LongTermProject[]; journal: JournalEntry[]; bucket: BucketItem[]; savedHobbies: string[];
  displayName: string; theme: string; routines: Routine[]; focusSettings: FocusSettings;
  customPalette?: CustomPalette;
  onboardingComplete: boolean; chosenActivityIds: string[];
  recommendationAnswers: RecommendationAnswers; generatedHobbies: Hobby[]; generatedActivities: Activity[];
};
const ThemeContext = createContext<{ theme: string; customPalette?: CustomPalette }>({ theme: 'classic' });

const key = 'dilly-do-state-v2';
const legacyKey = 'dilly-do-state-v1';
export function getCategoryDoodle(category: string): DoodleScene {
  return getDoodleScene('', category);
}

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

const starter: State = {
  displayName: 'Gracie',
  theme: 'auto',
  tasks: [],
  projects: [],
  importantProjects: [],
  longTermProjects: [],
  journal: [],
  bucket: [],
  savedHobbies: [],
  routines: [],
  focusSettings: { enabled: false, minutes: 25, message: 'A little quiet space for what matters.' },
  customPalette: undefined,
  onboardingComplete: false,
  chosenActivityIds: [],
  recommendationAnswers: {},
  generatedHobbies: [],
  generatedActivities: [],
};

const materialsFor = (name: string): string[] => {
  const value = name.toLowerCase();
  if (value.includes('christmas cookies')) return ['1½ cups (190 g) plain flour', '½ tsp baking soda', '¼ tsp salt', '½ cup (115 g) softened butter', '½ cup (100 g) sugar', '1 large egg', '1 tsp vanilla', '½ cup decorations or chocolate chips', 'Baking tray and parchment'];
  if (value.includes('gingerbread houses')) return ['Gingerbread house pieces or 1 baked house kit', '2 cups (240 g) icing sugar', '1 pasteurized egg white or 3 tbsp meringue-powder icing', 'Sweets and sprinkles', 'Piping bag', 'Firm cake board'];
  if (value.includes('xmas tree')) return ['Tree and stable stand', 'Tested indoor lights', 'Lightweight ornaments', 'Tree skirt', 'Step stool with a helper'];
  if (value.includes('felt ornaments')) return ['Felt sheets', 'Paper templates', 'Fabric scissors', 'Embroidery thread and needle or fabric glue', 'Ribbon', 'Soft stuffing (optional)'];
  if (value.includes('winter smelling candle')) return ['Candle wax', 'Heat-safe jar', 'Pre-tabbed wick', 'Candle-safe pine, orange, or spice fragrance', 'Double boiler', 'Thermometer'];
  if (value.includes('sweater or scarf')) return ['Yarn suited to the pattern', 'Matching knitting needles', 'Tape measure', 'Stitch markers', 'Yarn needle', 'Beginner sweater or scarf pattern'];
  if (value.includes('hot chocolate')) return ['2 cups (480 ml) milk', '2 tbsp unsweetened cocoa powder', '2 tbsp sugar', '¼ cup (45 g) chopped chocolate', 'Pinch of salt', '½ tsp vanilla', 'Small saucepan and whisk'];
  if (value.includes('christmas movies')) return ['One or two favorite Christmas films', 'Blankets', 'Simple snacks', 'Warm drink', 'Soft lighting'];
  if (value.includes('winter play list')) return ['Music app or owned music', 'Headphones or speaker', 'A 45–90 minute time limit', 'Notes for song ideas'];
  if (value.includes('xmas starbux')) return ['Current local menu or app', 'Budget', 'Friends to share tastes with', 'Water', 'Notes for ratings'];
  if (value.includes('advent calander')) return ['24 small envelopes or paper pockets', 'Cardstock or sturdy backing', 'Pens', 'Tape or glue', 'Small notes or treats', 'Ribbon (optional)'];
  if (value.includes('secret santa')) return ['Participant list', 'Agreed budget', 'Private name-draw method', 'Gift ideas', 'Wrapping supplies'];
  if (value.includes('snowman')) return ['Packable snow', 'Waterproof gloves and boots', 'Hat and scarf', 'Natural decorations', 'Warm layers'];
  if (value.includes('sledding')) return ['Purpose-made sled', 'Helmet', 'Waterproof winter clothing', 'Gloves and boots', 'Safe designated hill', 'Adult supervision where needed'];
  if (value.includes('xmas market')) return ['Warm layers', 'Comfortable shoes', 'Reusable bag', 'Small budget', 'Charged phone'];
  if (value.includes('winter walk')) return ['Warm layers', 'Weatherproof shoes', 'Reflective item or light', 'Water', 'Charged phone'];
  if (value.includes('ice skating')) return ['Properly fitted skates', 'Helmet', 'Gloves', 'Warm flexible layers', 'Admission or rink booking'];
  if (value.includes('snow angels')) return ['Waterproof winter clothing', 'Gloves and boots', 'Safe clean snow', 'Warm dry clothes afterward'];
  if (value.includes('overnight oats')) return ['½ cup (45 g) rolled oats', '½ cup (120 ml) milk', '¼ cup (60 g) yogurt', '1 tsp chia seeds (optional)', '1–2 tsp maple syrup or honey', '½ cup fruit or other toppings', 'Jar or covered container'];
  if (value.includes('carve pumpkins')) return ['Pumpkin', 'Pumpkin carving tools', 'Large spoon', 'Washable marker', 'Battery tea light'];
  if (value.includes('fall baking')) return ['Flour', 'Butter or baking spread', 'Brown sugar', 'Cinnamon and fall spices', 'Baking tin'];
  if (value.includes('cozy movie night')) return ['A favorite film', 'Blankets and cushions', 'Warm drink', 'Simple snacks', 'Soft lighting'];
  if (value.includes('fall scented candle')) return ['Candle wax', 'Heat-safe candle jar', 'Pre-tabbed wick', 'Candle-safe fall fragrance', 'Double boiler'];
  if (value.includes('spratt clay fall charms')) return ['Spratt clay or another suitable craft clay', 'Clay tools or toothpick', 'Fall-color paint', 'Small jump rings or string', 'Craft sealant (optional)'];
  if (value.includes('crochet a pumpkin')) return ['Orange yarn', 'Knitting needles or crochet hook', 'Stuffing', 'Yarn needle', 'Green or brown yarn for the stem'];
  if (value.includes('pair of socks')) return ['Sock yarn', 'Knitting needles', 'Stitch markers', 'Yarn needle', 'Beginner sock pattern'];
  if (value.includes('bike in the park')) return ['Roadworthy bicycle', 'Properly fitted helmet', 'Water', 'Visible clothing or lights', 'Small repair kit'];
  if (value.includes('read under a tree')) return ['Book or e-reader', 'Blanket or waterproof mat', 'Water', 'Warm layer', 'Bookmark'];
  if (value.includes('caramelised apples')) return ['Firm apples', 'Sugar', 'Butter', 'Cinnamon', 'Heavy frying pan'];
  if (value.includes('pick apples')) return ['Basket or reusable bag', 'Comfortable shoes', 'Water', 'Weather-ready layers', 'Orchard booking details'];
  if (value.includes('fall bucket list')) return ['Notebook or cardstock', 'Pen or markers', 'Calendar', 'Favorite fall ideas', 'Stickers (optional)'];
  if (value.includes('pumpkin patch')) return ['Comfortable shoes', 'Weather-ready layers', 'Reusable bag or wagon', 'Water', 'Small budget'];
  if (value.includes('local library')) return ['Library card or identification', 'Reusable book bag', 'A short reading wish list', 'Phone or notebook'];
  if (value.includes('cinnamon pancakes')) return ['Flour', 'Milk', 'Egg', 'Cinnamon', 'Apples', 'Butter or cooking oil'];
  if (value.includes('rake leaves')) return ['Garden rake', 'Work gloves', 'Leaf bags or compost bin', 'Closed-toe shoes', 'Water'];
  if (value.includes('homemade ice cream')) return ['Cream or coconut milk', 'Sugar', 'Vanilla or another flavoring', 'Fruit, chocolate, or other mix-ins', 'Freezer-safe container', 'Ice and salt if using a churn-free method'];
  if (value.includes('beach sunset picnic')) return ['Blanket', 'Simple food and snacks', 'Water', 'Cooler and ice pack', 'Napkins and rubbish bag', 'Sunset-friendly layers'];
  if (value.includes('snorkel in the ocean')) return ['Well-fitting mask and snorkel', 'Fins (optional)', 'Swimsuit or rash guard', 'Reef-safe sunscreen', 'Water and a buddy', 'A supervised, safe swimming area'];
  if (value.includes('summer scrapbook')) return ['Notebook or scrapbook', 'Printed summer photos', 'Paper scraps or postcards', 'Glue stick', 'Scissors', 'Pens and stickers'];
  if (value.includes('beach day') && value.includes('bring food')) return ['Beach blanket or towels', 'Packed food in a cooler', 'Water', 'Sun protection', 'Reusable containers', 'Rubbish bag'];
  if (value.includes('string anklets') && value.includes('bracelets')) return ['Embroidery thread or cord', 'Scissors', 'Tape or clipboard', 'Beads (optional)', 'A ruler', 'A small box for finished pieces'];
  if (value.includes('shell') && value.includes('jewellery organizer')) return ['Clean, dry shells', 'Small wooden board or sturdy backing', 'Craft glue', 'Jewellery hooks or small dishes', 'Tweezers', 'Paper or tray for small pieces'];
  if (value.includes('shell animals')) return ['Clean, dry shells', 'Air-dry clay or small wooden beads', 'Craft glue', 'Acrylic paint and fine brush', 'Paper or tray', 'Newspaper to protect the surface'];
  if (value.includes('shell candles')) return ['Clean, heat-safe shells', 'Candle wax', 'Pre-tabbed wicks', 'Heat-safe pouring jug', 'Wooden sticks or wick holders', 'A double boiler or other safe melting setup'];
  if (value.includes('flower crown')) return ['Fresh flowers or sturdy greenery', 'Plain headband or floral wire', 'Floral tape', 'Scissors', 'Small water spray (optional)'];
  if (value.includes('felt crown')) return ['Felt sheets', 'Paper for a crown template', 'Fabric scissors', 'Fabric glue or needle and thread', 'Ribbon or elastic'];
  if (value.includes('flower pot')) return ['Terracotta flower pot', 'Acrylic paint', 'Small brushes', 'Water cup', 'Paper towel', 'Outdoor sealant (optional)'];
  if (value.includes('flower press')) return ['Fresh, dry flowers', 'Plain paper', 'Heavy books or a flower press', 'Tweezers (optional)', 'A dry storage envelope'];
  if (value.includes('easter egg')) return ['Reusable eggs or clean empty shells', 'Small basket or bag', 'Small treats or notes', 'Clue cards (optional)', 'A safe place to hide them'];
  if (value.includes('shell') && value.includes('cross')) return ['Clean, dry shells or pressed flowers', 'Cardboard or a wooden cross shape', 'Craft glue', 'Tweezers', 'Paper or tray to catch small pieces'];
  if (value.includes('nature walk')) return ['Comfortable shoes', 'Water', 'Sun or rain protection', 'Notebook or phone for notes', 'Small rubbish bag (optional)'];
  if (value.includes('time capsule')) return ['Sturdy box or container', 'Paper and pens', 'A few meaningful keepsakes', 'Labels or date card', 'Tape or ribbon'];
  if (value.includes('crossword')) return ['Crossword book or printable', 'Pencil or erasable pen', 'Quiet place', 'Dictionary (optional)'];
  if (value.includes('rock paint') || value.includes('paint a rock')) return ['Clean, dry smooth rocks', 'Acrylic paint', 'Small brushes', 'Water cup', 'Paper towel', 'Outdoor sealant (optional)'];
  if (value.includes('tie dye') || value.includes('tie-dye')) return ['Washable cotton item', 'Fabric dye', 'Rubber bands', 'Gloves', 'Plastic covering', 'Rinse water'];
  if (value.includes('berry')) return ['Basket or shallow container', 'Sun protection', 'Water', 'Comfortable shoes', 'A way to check which berries are ripe'];
  if (value.includes('rock climb') || value.includes('climbing')) return ['Climbing gym or supervised climbing area', 'Harness and climbing shoes', 'Belay equipment from the facility', 'Water', 'Qualified instructor or experienced belayer'];
  if (value.includes('design clothing') || value.includes('clothing design')) return ['Sketchbook or fashion templates', 'Pencil and eraser', 'Colored pencils or markers', 'Ruler', 'Fabric swatches (optional)'];
  if (value.includes('first aid') || value.includes('first-aid')) return ['First-aid box or pouch', 'Plasters and sterile dressings', 'Disposable gloves', 'Antiseptic wipes', 'Emergency contact and local guidance'];
  if (value.includes('colour by number') || value.includes('color by number')) return ['Colour-by-number page or canvas', 'Numbered paints or colored pencils', 'Small brushes or pencils', 'Water cup', 'Paper towel'];
  if (value.includes('piano')) return ['Piano or keyboard', 'A comfortable bench or chair', 'One beginner-friendly song'];
  if (value.includes('chess')) return ['Chess board and pieces', 'A clear table', 'Chess clock (optional)', 'Notebook (optional)'];
  if (value.includes('vlog')) return ['Phone or camera', 'Small tripod or steady surface', 'One simple idea', 'Charger or spare battery'];
  if (value.includes('story')) return ['Notebook or document', 'Pen or keyboard', 'A place to write', 'A short prompt (optional)'];
  if (value.includes('donat')) return ['Clean clothes or useful items', 'Reusable bag or box', 'Donation center details', 'Labels (optional)'];
  if (value.includes('organis') || value.includes('organiz')) return ['Drawer or organizer', 'Small boxes or trays', 'Cleaning cloth', 'Donation or recycling bag'];
  if (value.includes('oat')) return ['Rolled oats', 'Milk or yogurt', 'Fruit or nuts', 'Jar with a lid', 'Spoon'];
  if (value.includes('poster')) return ['Paper or poster board', 'Pencils and eraser', 'Markers or paint', 'Ruler', 'Tape or putty'];
  if (value.includes('fan paint')) return ['Paper hand fan', 'Acrylic paint', 'Small brushes', 'Water cup', 'Paper towel'];
  if (value.includes('colour') || value.includes('coloring')) return ['Coloring book or printed page', 'Colored pencils or markers', 'Sharpener', 'Comfortable surface'];
  if (value.includes('knit')) return ['Yarn', 'Knitting needles', 'Scissors', 'Simple beginner pattern'];
  if (value.includes('calendar') || value.includes('calander')) return ['Paper or cardstock', 'Ruler', 'Pen or markers', 'Colored pencils', 'Tape (optional)'];
  if (value.includes('sew')) return ['Fabric scraps', 'Thread', 'Needle or sewing machine', 'Fabric scissors', 'Pins or clips'];
  if (value.includes('calligraph')) return ['Smooth paper', 'Calligraphy pen or brush pen', 'Ink or cartridges', 'Pencil and ruler', 'Scrap paper for practice'];
  if (value.includes('pizza')) return ['Pizza dough or flour and yeast', 'Tomato sauce', 'Cheese', 'Favorite toppings', 'Baking tray'];
  if (value.includes('cookie')) return ['1¼ cups (160 g) plain flour', '½ tsp baking soda', '¼ tsp salt', '½ cup (115 g) softened butter', '½ cup (100 g) brown sugar', '¼ cup (50 g) white sugar', '1 large egg', '1 tsp vanilla', '¾ cup (130 g) chocolate chips', 'Baking tray and parchment'];
  if (value.includes('cinnamon')) return ['Flour', 'Yeast', 'Butter', 'Cinnamon', 'Sugar'];
  if (value.includes('paint')) return ['Paper or canvas', 'Three paint colors', 'Brushes', 'Water cup', 'Paper towel'];
  if (value.includes('draw')) return ['Paper', 'Pencil', 'Eraser', 'Colored pencils or markers'];
  if (value.includes('garden') || value.includes('plant')) return ['Plant or seeds', 'Pot or garden space', 'Fresh soil', 'Water'];
  if (value.includes('puzzle')) return ['Jigsaw puzzle', 'Clear table', 'Small tray for pieces'];
  if (value.includes('bedazzl')) return ['Small item to decorate', 'Flat-back gems', 'Craft glue', 'Tweezers'];
  if (value.includes('sing')) return ['Phone or music player', 'Water', 'A comfortable space'];
  if (value.includes('guitar')) return ['Guitar', 'Tuner or tuning app', 'Pick (optional)', 'Music or chord sheet'];
  if (value.includes('song')) return ['Paper and pen', 'Voice memo app', 'Optional instrument'];
  if (value.includes('bird')) return ['Bird guide or app', 'Notebook', 'Binoculars (optional)'];
  if (value.includes('soap')) return ['Melt-and-pour soap base', 'Soap mold', 'Skin-safe scent', 'Microwave-safe jug'];
  if (value.includes('picnic')) return ['Blanket', 'Water', 'Simple snacks', 'Reusable bag'];
  if (value.includes('hike')) return ['Comfortable shoes', 'Water', 'Sun protection', 'Phone'];
  if (value.includes('paddle')) return ['Two paddles', 'Ball', 'Open safe space', 'Water'];
  if (value.includes('market')) return ['Reusable tote', 'Small budget', 'Water'];
  if (value.includes('thrift')) return ['Small budget', 'Reusable tote', 'A short wish list'];
  if (value.includes('room') || value.includes('style')) return ['Items already in the room', 'Cleaning cloth', 'Optional basket'];
  if (value.includes('makeup')) return ['Makeup you already own', 'Mirror', 'Makeup remover'];
  if (value.includes('nail')) return ['Nail file', 'Base coat', 'One polish color', 'Hand cream'];
  if (value.includes('slime')) return ['Kid-safe slime kit or recipe', 'Mixing bowl', 'Spoon', 'Sealed container'];
  if (value.includes('scrapbook')) return ['Notebook or scrapbook', 'Printed photos', 'Paper scraps', 'Glue stick', 'Scissors', 'Pens'];
  if (value.includes('altoid') || /(^|\s)tin(s)?(\s|$)/.test(value)) return ['Clean empty tin', 'Paper or fabric', 'Scissors', 'Glue', 'Small items to store'];
  if (value.includes('sticker')) return ['Sticker paper', 'Pens or markers', 'Scissors', 'Clear tape or laminating sheets'];
  if (value.includes('tan')) return ['Broad-spectrum SPF 30+ sunscreen', 'Sun hat', 'Water', 'Towel', 'Shade nearby'];
  if (value.includes('scrub')) return ['Sugar or fine salt', 'Coconut or olive oil', 'Small bowl', 'Clean jar', 'Optional gentle scent'];
  if (value.includes('self-care') || value.includes('self care')) return ['Face or body moisturizer', 'Water', 'Comfortable clothes', 'One calming activity'];
  if (value.includes('read')) return ['Book or e-reader', 'Comfortable spot', 'Optional bookmark'];
  if (value.includes('gym') || value.includes('workout')) return ['Comfortable workout clothes', 'Trainers', 'Water bottle', 'Towel'];
  if (value.includes('yoga')) return ['Yoga mat or soft rug', 'Comfortable clothes', 'Water', 'Optional block or cushion'];
  if (value.includes('journal')) return ['Journal or notebook', 'Pen', 'Comfortable spot', 'Optional tea or calming music'];
  if (value.includes('pillow')) return ['Fabric', 'Pillow stuffing', 'Thread', 'Needle or sewing machine', 'Scissors'];
  if (value.includes('name flag') || value.includes('felt flag')) return ['Felt sheets', 'Paper letters or letter templates', 'Fabric scissors', 'Fabric glue', 'Ribbon'];
  if (value.includes('picture frame') || value.includes('painted frame')) return ['Wooden picture frame', 'Acrylic paint', 'Paint brushes', 'Painter’s tape', 'Optional sealant'];
  if (value.includes('bookmark')) return ['Cardstock or thick paper', 'Pens or markers', 'Scissors', 'Hole punch', 'Ribbon or yarn'];
  if (value.includes('squish')) return ['Paper or cardstock', 'Markers', 'Clear tape', 'Soft stuffing or scrap paper', 'Scissors'];
  if (value.includes('bulletin board')) return ['Bulletin board', 'Photos or notes', 'Push pins or clips', 'Paper', 'Optional border trim'];
  return ['A clear surface', 'Something to write with', 'Water'];
};

type Tutorial = { details: string; instructions: string[] };
const tutorialFor = (name: string): Tutorial => {
  const value = name.toLowerCase();
  if (value.includes('christmas cookies')) return {
    details: 'Makes about 18 small cookies. This is a complete butter-cookie base with one egg; never taste raw dough because uncooked flour and egg can carry harmful bacteria.',
    instructions: ['Heat the oven to 350°F (175°C) and line two baking trays.', 'Whisk 1½ cups flour, ½ teaspoon baking soda, and ¼ teaspoon salt.', 'Beat ½ cup softened butter with ½ cup sugar, then beat in 1 egg and 1 teaspoon vanilla.', 'Stir in the dry ingredients just until combined, then fold in decorations or chocolate chips.', 'Chill the dough for 20 minutes, scoop 1-tablespoon portions, and space them 5 cm apart.', 'Bake for 9–11 minutes until the edges are lightly golden.', 'Cool on the tray for 5 minutes, then move to a rack; store cooled cookies airtight for up to 4 days.'],
  };
  if (value.includes('gingerbread houses')) return {
    details: 'Build one small house on a firm board. Royal icing sets hard enough to act as glue; use pasteurized egg white or a meringue-powder recipe if the icing will be eaten.',
    instructions: ['Check that every gingerbread panel is flat, fully cool, and fits before mixing icing.', 'Beat 2 cups icing sugar with pasteurized egg white or prepared meringue powder until very thick.', 'Pipe icing along two wall edges and hold them together against cans or cups for support.', 'Attach the remaining walls, let them set for 20–30 minutes, then add the roof.', 'Wait until the structure is firm before decorating with sweets and extra icing.', 'Let the house dry overnight and keep it away from pets, heat, and moisture.'],
  };
  if (value.includes('xmas tree')) return {
    details: 'Use a stable stand, indoor-rated lights, and a helper for anything above shoulder height. Keep real trees watered and all trees away from heat and exits.',
    instructions: ['Place the tree in a stable stand away from heaters, candles, and walkways.', 'Check light strings for damaged wires and use only indoor-rated lights.', 'Wrap lights from bottom to top without overloading outlets.', 'Hang light ornaments first and heavier ones on strong lower branches.', 'Use a helper and proper step stool for higher decorations.', 'Switch lights off before bed or leaving home and water a real tree daily.'],
  };
  if (value.includes('felt ornaments')) return {
    details: 'Make a simple two-layer felt shape. Keep needles, scissors, beads, and small pieces away from young children and pets.',
    instructions: ['Trace a simple star, tree, or mitten template twice onto felt.', 'Cut both shapes and arrange any stitched or glued decorations.', 'Sew or glue around the edge, leaving a small opening if adding stuffing.', 'Add a little stuffing, close the opening, and secure every thread end.', 'Attach a ribbon loop firmly and let glue cure before hanging.'],
  };
  if (value.includes('winter smelling candle')) return {
    details: 'An adult should melt and pour candle wax. Use only candle-safe fragrance at the supplier’s stated percentage and temperature, never essential oil amounts guessed from a craft recipe.',
    instructions: ['Secure a wick in the center of a clean heat-safe jar.', 'Weigh the wax and candle-safe fragrance according to the supplier label.', 'Melt wax in a double boiler while monitoring the temperature.', 'Cool to the recommended fragrance-addition temperature, stir gently, and pour.', 'Center the wick and let the candle cure for the label’s full time.', 'Trim the wick and burn only on a heat-safe surface under constant supervision.'],
  };
  if (value.includes('sweater or scarf')) return {
    details: 'A scarf is the simplest first project; a sweater needs a measured gauge swatch and pattern size. Follow yarn-care directions and account for every needle.',
    instructions: ['Choose a pattern labelled for your skill level and buy the stated yarn amount.', 'Knit a gauge swatch and measure it before starting the final piece.', 'For a scarf, cast on the pattern width and repeat the stitch evenly; for a sweater, follow the sized sections in order.', 'Check measurements every few rows rather than stretching the fabric.', 'Bind off without pulling tight and weave in all ends.', 'Block or wash exactly as the yarn label recommends.'],
  };
  if (value.includes('hot chocolate')) return {
    details: 'Makes 2 mugs. Real chopped chocolate gives body while cocoa adds depth; heat gently so the milk does not scorch.',
    instructions: ['Whisk 2 cups milk, 2 tablespoons cocoa, 2 tablespoons sugar, and a pinch of salt in a small saucepan.', 'Warm over medium-low heat, whisking, until steaming but not boiling.', 'Add ¼ cup chopped chocolate and whisk until completely melted.', 'Remove from heat and stir in ½ teaspoon vanilla.', 'Taste carefully after cooling a spoonful and adjust sweetness if needed.', 'Pour into two mugs, let cool to a safe drinking temperature, and refrigerate leftovers within 2 hours.'],
  };
  if (value.includes('christmas movies')) return {
    details: 'Choose a comfortable film plan that suits everyone watching and prepare food before the screen time begins.',
    instructions: ['Choose one or two films and check their ratings and running times.', 'Set up a clear, comfortable viewing area without blocking walkways.', 'Prepare drinks and easy snacks first.', 'Dim lights safely and put phones away.', 'Pause between films for water and movement.', 'Clear food and switch off decorations before bed.'],
  };
  if (value.includes('winter play list')) return {
    details: 'Build one focused winter playlist rather than an endless queue, balancing familiar favorites with a few new discoveries.',
    instructions: ['Choose a mood such as cozy, bright, snowy, or party.', 'Add five anchor songs you already love.', 'Add new songs in groups of three and remove anything that breaks the mood.', 'Order the opening, middle, and final songs for a gentle flow.', 'Keep the total around 45–90 minutes and save it with a clear title.'],
  };
  if (value.includes('xmas starbux')) return {
    details: 'Treat this as a shared tasting, not a challenge to drink every full-size item. Check the current local menu, caffeine, allergens, cost, and nutrition information before ordering.',
    instructions: ['Check the current local seasonal menu and note caffeine and allergen information.', 'Choose a small group and agree on a budget.', 'Order the smallest available sizes or share sample cups rather than one full drink each.', 'Include water and food, and avoid combining more caffeine than is safe for you.', 'Rate aroma, sweetness, and flavor in a few notes.', 'Stop when you feel full or overstimulated and refrigerate only drinks the store says can be safely kept.'],
  };
  if (value.includes('advent calander')) return {
    details: 'Create 24 lightweight pockets with notes, activities, or wrapped treats. Check allergies and keep tiny items away from children and pets.',
    instructions: ['Number 24 envelopes or pockets and arrange them on a sturdy backing.', 'Write a mix of kind notes, tiny activities, and simple treats.', 'Distribute larger or more exciting ideas evenly through the month.', 'Seal each pocket and attach it securely.', 'Hang the calendar away from heat and where small children cannot pull it down.', 'Open one pocket each day from December 1 through 24.'],
  };
  if (value.includes('secret santa')) return {
    details: 'Agree on the budget and boundaries before drawing names. Participation should be optional, private, and welcoming.',
    instructions: ['Confirm who wants to participate and agree on a firm spending limit.', 'Collect a few gift preferences and any allergy or accessibility notes.', 'Draw names privately so nobody receives themselves.', 'Set a clear exchange date and decide whether gifts are anonymous.', 'Choose a thoughtful gift within budget and keep receipts where useful.', 'Exchange gifts without pressuring anyone to guess or perform.'],
  };
  if (value.includes('snowman')) return {
    details: 'Use clean, packable snow in a safe open area away from roads, roofs, and frozen water. Dress warmly and take breaks indoors.',
    instructions: ['Check weather, daylight, and the area for ice or hidden hazards.', 'Roll three manageable snowballs and lift with help rather than straining.', 'Stack the largest on the bottom and stabilize each layer with packed snow.', 'Use safe natural decorations and avoid sharp sticks at face height.', 'Add a hat or scarf only if it can be retrieved later.', 'Warm up indoors and collect every non-natural decoration when the snow melts.'],
  };
  if (value.includes('sledding')) return {
    details: 'Use a designated hill with a flat run-out, no traffic, trees, water, fences, or jumps. Wear a helmet and sit facing forward.',
    instructions: ['Inspect the hill and run-out before starting and follow posted rules.', 'Wear a helmet, waterproof layers, gloves, and boots.', 'Use a purpose-made sled and ride seated, facing forward.', 'Wait until the path is completely clear before starting.', 'Walk back up at the side of the hill, never through the sledding lane.', 'Stop before dark or when conditions become icy or crowded.'],
  };
  if (value.includes('xmas market')) return {
    details: 'Check hours, accessibility, transport, and weather before visiting. Keep valuables secure and agree on a meeting point in crowded areas.',
    instructions: ['Check opening hours, tickets, weather, and transport.', 'Wear warm layers and comfortable shoes and bring a reusable bag.', 'Set a small spending and food budget before browsing.', 'Stay aware in crowds and keep children or companions close.', 'Choose one local item or treat rather than rushing every stall.', 'Use the agreed route home and carry hot drinks carefully.'],
  };
  if (value.includes('winter walk')) return {
    details: 'Choose a maintained route that matches the weather and daylight. Avoid frozen water and turn back if surfaces become icy.',
    instructions: ['Check the forecast, daylight, route conditions, and local warnings.', 'Wear warm layers and shoes with reliable grip.', 'Tell someone your route if walking alone and carry a charged phone.', 'Walk slowly on shaded or wet surfaces and keep away from frozen ponds.', 'Pause to notice winter light, trees, or sounds without leaving the path.', 'Return before dark and change out of wet clothing promptly.'],
  };
  if (value.includes('ice skating')) return {
    details: 'Use a staffed rink or officially opened outdoor surface. Wear a helmet and never skate on unapproved natural ice.',
    instructions: ['Book a suitable session and confirm the rink rules.', 'Fit skates snugly with toes able to move and wear a helmet and gloves.', 'Warm up off the ice, then enter at the rail.', 'Practise marching, gliding, and stopping in the beginner area.', 'Skate in the posted direction and keep space from faster skaters.', 'Leave the ice if tired, cold, or hurt and dry the skates afterward.'],
  };
  if (value.includes('snow angels')) return {
    details: 'Choose clean, soft snow in a flat area away from roads, branches, frozen water, and hidden objects. Wear waterproof layers.',
    instructions: ['Check the snow area for ice, debris, and hidden obstacles.', 'Zip up waterproof clothing and put on gloves and boots.', 'Sit down carefully, roll onto your back, and keep your face clear of snow.', 'Sweep arms and legs slowly to form the angel.', 'Stand by rolling to the side or accepting a hand so the shape stays intact.', 'Go indoors to warm up and change any wet layers.'],
  };
  if (value.includes('overnight oats')) return {
    details: 'Makes 1 breakfast serving. Rolled oats soften overnight in milk and yogurt; keep the jar refrigerated and eat within 2 days.',
    instructions: ['Add ½ cup rolled oats, ½ cup milk, ¼ cup yogurt, and 1 teaspoon chia seeds to a clean jar.', 'Stir in 1–2 teaspoons maple syrup or honey and a pinch of salt.', 'Cover and refrigerate for at least 6 hours or overnight; do not leave dairy at room temperature.', 'Stir in the morning and add a splash of milk if the oats are thicker than you like.', 'Top with up to ½ cup washed fruit, nuts, seeds, or cinnamon, checking allergies.', 'Eat cold or warm in a microwave-safe bowl until steaming, stirring halfway; refrigerate leftovers promptly and discard after 2 days.'],
  };
  if (value.includes('carve pumpkins')) return {
    details: 'Choose a stable pumpkin and use purpose-made carving tools on a clear surface. Children should draw the design and scoop seeds while an adult handles cutting.',
    instructions: ['Wash and dry the pumpkin, then set it on a stable covered surface.', 'Draw a simple design and mark a lid or opening large enough for your hand.', 'Have an adult cut the opening, angle the blade inward, and remove the lid.', 'Scoop out seeds and loose fibers with a large spoon.', 'Carve the largest shapes first with short, controlled movements away from hands.', 'Use a battery tea light rather than an open flame and keep the pumpkin on a stable surface.'],
  };
  if (value.includes('fall baking')) return {
    details: 'Choose one simple seasonal bake and read the full recipe before starting. Use oven mitts and ask for help with hot trays or sharp tools.',
    instructions: ['Choose a tested recipe and check ingredients, allergies, oven temperature, and baking time.', 'Measure ingredients before mixing and prepare the tin as directed.', 'Mix only until the batter or dough comes together.', 'Bake on the center rack and check near the earliest stated time.', 'Use oven mitts to move the hot tin to a stable cooling rack.', 'Let the bake cool before slicing, decorating, or storing.'],
  };
  if (value.includes('cozy movie night')) return {
    details: 'Make a small, comfortable movie setup with safe lighting, a film everyone can enjoy, and snacks that do not need constant kitchen attention.',
    instructions: ['Choose the film and agree on a start time.', 'Tidy one comfortable viewing area and add blankets or cushions.', 'Prepare drinks and simple snacks before the film begins.', 'Dim the room without blocking walkways or exits.', 'Put phones aside and pause halfway for water or a stretch.', 'Clear cups and food away when the film ends.'],
  };
  if (value.includes('fall scented candle')) return {
    details: 'Hot wax and fragrance need careful handling. An adult should melt and pour the wax, use only candle-safe fragrance, and follow every supplier temperature and dosage instruction.',
    instructions: ['Clean and dry a heat-safe candle jar, then secure the wick in the center.', 'Measure wax and candle-safe fragrance according to the supplier guidance.', 'Melt wax gently in a double boiler while an adult monitors the temperature.', 'Remove from heat, add fragrance at the recommended temperature, and stir slowly.', 'Pour into the jar, keep the wick centered, and let the candle cure undisturbed.', 'Trim the wick before lighting and never leave the burning candle unattended.'],
  };
  if (value.includes('spratt clay fall charms')) return {
    details: 'Make tiny leaf, acorn, or pumpkin charms from the craft clay named in your materials. Follow that clay’s drying or baking directions and keep small pieces away from children and pets.',
    instructions: ['Condition a small piece of clay according to its package directions.', 'Shape simple fall forms such as leaves, acorns, or pumpkins.', 'Make a hanging hole before the clay sets and smooth rough edges.', 'Dry or bake only as directed for the clay product.', 'Paint details after the charm is fully cool and dry.', 'Add string or a jump ring and check that every small piece is secure.'],
  };
  if (value.includes('crochet a pumpkin')) return {
    details: 'Use a beginner pattern with simple increases and decreases. Keep the shape small for a first project and stuff it lightly so the stitches do not stretch.',
    instructions: ['Choose a beginner knitted or crocheted pumpkin pattern and make a small tension swatch.', 'Work the body in orange yarn, counting stitches at the end of each row or round.', 'Leave a long yarn tail and add soft stuffing before closing.', 'Pull the yarn around the shape to form gentle pumpkin sections.', 'Make a short stem in green or brown yarn.', 'Weave in every end securely and keep pins or needles accounted for.'],
  };
  if (value.includes('pair of socks')) return {
    details: 'A first pair of socks is easiest with a well-reviewed beginner pattern and yarn intended for socks. Measure carefully and try the work against the foot without pulling.',
    instructions: ['Measure the foot and choose the matching size in a beginner sock pattern.', 'Make a tension swatch so the finished socks fit.', 'Knit the cuff and leg while checking stitch count regularly.', 'Follow the pattern carefully for the heel turn and gusset.', 'Continue the foot to the measured length, then shape the toe.', 'Weave in ends, make the second sock, and wash according to the yarn label.'],
  };
  if (value.includes('bike in the park')) return {
    details: 'Use permitted park paths, wear a properly fitted helmet, and choose a route that matches your confidence. Check brakes and tires before leaving.',
    instructions: ['Check tires, brakes, chain, helmet fit, weather, and park cycling rules.', 'Choose a familiar loop with safe crossings and tell someone your route.', 'Start slowly and keep both hands ready for braking.', 'Yield to walkers, signal turns, and slow down around children, pets, and blind corners.', 'Take a water break before you feel tired.', 'Finish before dark unless you have required lights and reflective gear.'],
  };
  if (value.includes('read under a tree')) return {
    details: 'Choose a permitted, dry spot away from falling branches, traffic, and insect nests. Bring a warm layer and leave the ground as you found it.',
    instructions: ['Check the weather and choose a safe tree in a park, garden, or yard you may use.', 'Look overhead for damaged branches and check the ground for insects or dampness.', 'Spread a blanket without covering delicate plants.', 'Read for a chapter or a short timer and take a screen-free pause.', 'Pack every item and piece of rubbish when you leave.'],
  };
  if (value.includes('caramelised apples')) return {
    details: 'Cook apple slices slowly until tender and glossy. Hot sugar can burn, so use a long-handled spoon and keep children away from the pan.',
    instructions: ['Core the apples and cut them into even slices.', 'Melt butter in a heavy pan over medium-low heat.', 'Add apples, sugar, and cinnamon, then stir carefully to coat.', 'Cook slowly until the apples soften and the juices turn glossy.', 'Remove from heat before the sugar becomes too dark.', 'Let the apples cool slightly and serve warm.'],
  };
  if (value.includes('pick apples')) return {
    details: 'Visit a permitted orchard, follow its picking rules, and take only ripe fruit from marked areas. Avoid climbing trees or eating unwashed fruit.',
    instructions: ['Check opening times, booking rules, weather, and what varieties are ready.', 'Wear sturdy shoes and bring a basket or bag that will not crush fruit.', 'Ask staff how to identify ripe apples and which rows are open.', 'Lift and twist each apple gently rather than pulling branches.', 'Keep feet on the ground and ask staff for help with higher fruit.', 'Pay as directed, wash apples before eating, and store bruised fruit separately.'],
  };
  if (value.includes('fall bucket list')) return {
    details: 'Keep the list small enough to enjoy. Mix free ideas, home activities, outdoor plans, and one cozy tradition rather than turning the season into a deadline.',
    instructions: ['Write down every fall idea that sounds genuinely enjoyable.', 'Circle a balanced mix of quick, free, indoor, and outdoor options.', 'Choose five to ten favorites and remove anything that feels like pressure.', 'Add likely dates for plans that need bookings or good weather.', 'Decorate the list and leave room for one spontaneous idea.', 'Review it gently at the end of the season without treating unfinished items as failures.'],
  };
  if (value.includes('pumpkin patch')) return {
    details: 'Choose a permitted farm or pumpkin patch, check accessibility and weather, and follow staff guidance around fields, animals, tools, and wagons.',
    instructions: ['Check opening hours, tickets, weather, footwear advice, and patch rules.', 'Bring water, layers, and a reusable bag or wagon if permitted.', 'Walk only in marked areas and supervise children near farm equipment.', 'Choose a pumpkin you can lift safely and check it for soft spots.', 'Use staff-provided cutters only as directed; do not pull or twist thick vines.', 'Pay for the pumpkin, brush off loose soil, and wash hands after the visit.'],
  };
  if (value.includes('local library')) return {
    details: 'Make the visit purposeful but relaxed: browse one new shelf, check current borrowing rules, and keep noise and phone use respectful.',
    instructions: ['Check opening hours, library-card requirements, and any events before leaving.', 'Bring returns and a reusable book bag.', 'Browse one favorite section and one unfamiliar shelf.', 'Choose only the books you can reasonably carry and read.', 'Check due dates and save reminders before leaving.', 'Return chairs or materials neatly and follow the library’s quiet-space rules.'],
  };
  if (value.includes('cinnamon pancakes')) return {
    details: 'Make fluffy cinnamon pancakes and top them with warm roasted apples. Use oven mitts and take care around the hot pan.',
    instructions: ['Heat the oven and roast sliced apples with a little butter, cinnamon, and sugar until tender.', 'Whisk flour, cinnamon, and a small pinch of salt in one bowl.', 'Whisk milk and egg separately, then combine with the dry ingredients without overmixing.', 'Heat a lightly greased pan over medium heat and spoon in small pancakes.', 'Flip when bubbles form and cook until both sides are golden.', 'Serve with the roasted apples and refrigerate leftovers promptly.'],
  };
  if (value.includes('rake leaves')) return {
    details: 'Rake only in a safe yard area and check local compost or collection rules. Wear gloves, lift small amounts, and leave some habitat where appropriate.',
    instructions: ['Check the yard for holes, wet patches, sharp objects, and wildlife before raking.', 'Wear gloves and closed-toe shoes, then work in a comfortable upright posture.', 'Rake leaves into several small piles instead of one heavy pile.', 'Move leaves into approved bags, a compost area, or a garden mulch pile.', 'Leave suitable leaf cover in wildlife-friendly areas if appropriate.', 'Put tools away, wash hands, and stop if your back or shoulders hurt.'],
  };
  if (value.includes('homemade ice cream')) return {
    details: 'Make a small batch with a freezer-safe container and keep the mixture cold. If using a machine, follow its fill line and never leave a churn running unattended.',
    instructions: ['Choose a simple base such as cream and milk, or a coconut-milk alternative, and check any allergies.', 'Whisk the base with sugar and vanilla until the sugar is mostly dissolved.', 'Chill the mixture well before churning, or pour it into a shallow freezer-safe container.', 'Add fruit, chocolate, or another mix-in in a small amount so the ice cream stays easy to scoop.', 'Churn according to the machine instructions, or freeze and stir every 30–45 minutes several times to break up ice crystals.', 'Freeze until firm, then let it stand for a few minutes before scooping.', 'Keep leftovers covered and return them to the freezer promptly; do not refreeze melted ice cream.'],
  };
  if (value.includes('beach sunset picnic')) return {
    details: 'Plan for the changing light and temperature: choose a permitted, accessible spot, pack cold food safely, and bring a torch or phone light for the trip home.',
    instructions: ['Check the weather, tide, beach rules, and sunset time before choosing the spot.', 'Pack water, a blanket, layers, hand sanitizer, and cold foods in an insulated bag with an ice pack.', 'Arrive with enough daylight to set up away from the waterline and any dunes or protected areas.', 'Keep food covered and chilled, and choose simple portions that are easy to pack out.', 'Watch the sunset together and keep a safe distance from waves, cliffs, and other hazards.', 'Collect every wrapper and container before it gets dark, including anything blown nearby.', 'Use a light to check the area and leave with leftovers packed safely within two hours, or one hour on a very hot day.'],
  };
  if (value.includes('snorkel in the ocean')) return {
    details: 'Snorkel only in a supervised area that matches your ability. Use well-fitting equipment, stay with a buddy, and follow local guidance about currents, boats, and wildlife.',
    instructions: ['Check conditions, tides, currents, local rules, and whether a lifeguard or guide is present.', 'Use a mask that seals comfortably, practise breathing through the snorkel in shallow water, and use fins only if you are confident.', 'Apply reef-safe sunscreen, wear a rash guard if useful, and tell your buddy where you will stay.', 'Enter through a safe access point and stay in water shallow enough for your ability.', 'Keep your body relaxed, look without touching coral or wildlife, and never chase animals.', 'Take regular breaks, stay visible to your buddy, and leave immediately if weather, current, or breathing changes.', 'Rinse and dry the equipment with fresh water and report any concerns to the lifeguard or guide.'],
  };
  if (value.includes('summer scrapbook')) return {
    details: 'Build one bright page around a specific summer memory. Let photos, tickets, shells, and handwritten details tell the story without needing a perfect layout.',
    instructions: ['Choose one day, trip, beach, meal, or small summer moment for the page theme.', 'Collect two to five photos or paper keepsakes and make sure anything collected is allowed to leave its place.', 'Arrange the largest photo or paper first, leaving a margin and some breathing room.', 'Add a title, date, location, and a few words about what you noticed or enjoyed.', 'Glue from the center outward and use only clean, dry pieces.', 'Add small details such as a color swatch, doodle, ticket, or caption without covering the main memory.', 'Let the page dry flat and store it in a dry album or sleeve.'],
  };
  if (value.includes('beach day') && value.includes('bring food')) return {
    details: 'A comfortable beach day needs shade, water, food-safe packing, and a plan for rubbish. Set up above the high-water line and check local safety flags.',
    instructions: ['Check the forecast, water conditions, beach rules, and any lifeguard flags before you go.', 'Pack water, shade or an umbrella, towels, sunscreen, hats, and food in sealed containers with an ice pack.', 'Choose a spot above the high-water line and keep valuables, food, and rubbish secure.', 'Reapply sunscreen as directed, take shade breaks, and drink water regularly.', 'Swim only in a permitted area and stay within your ability; keep children within arm’s reach.', 'Pack perishable leftovers back into the cooler within two hours, or one hour on a very hot day.', 'Check the sand and your containers before leaving, then take all rubbish home or to a bin.'],
  };
  if (value.includes('string anklets') && value.includes('bracelets')) return {
    details: 'Use a simple knotting pattern and leave enough room for comfort. Trimmed thread and beads are small, so keep them away from young children and pets.',
    instructions: ['Measure the wrist or ankle loosely and add extra cord for knots and a little movement.', 'Cut two or three strands of thread and tape one end to a table or clipboard.', 'Practise a simple forward knot with one strand crossing over the others.', 'Repeat the pattern slowly, alternating colors or adding beads only when the thread is secure.', 'Check the length around the wrist or ankle before tying the final knot.', 'Tie two firm knots, trim the ends, and add a small dab of suitable craft glue if needed.', 'Test the finished piece for scratchy ends and remove it before sleeping, swimming, or exercising.'],
  };
  if (value.includes('shell') && value.includes('jewellery organizer')) return {
    details: 'Make a small organizer from clean, dry shells and a stable backing. Shell edges can be sharp, so inspect every piece and use glue in a ventilated space.',
    instructions: ['Rinse shells with clean water if needed, let them dry fully, and check for sharp or cracked edges.', 'Choose a board, tray, or backing that can support the shells and the jewellery you plan to store.', 'Arrange shells by size before gluing so necklaces, rings, or earrings have their own spaces.', 'Mark the layout lightly, then attach each shell with a small amount of suitable craft glue.', 'Let the organizer dry flat for the full time on the glue label.', 'Add hooks or small dishes only after the shells are secure, and test each one with a light item.', 'Keep the finished organizer dry and check regularly for loose pieces or sharp edges.'],
  };
  if (value.includes('shell animals')) return {
    details: 'Turn clean shells into tiny animals with simple shapes and gentle details. Work over a tray, avoid taking live shells, and use only pieces that are safe to handle.',
    instructions: ['Use empty shells that are clean, dry, and legally collected or purchased; never remove a living animal.', 'Choose an animal shape and sketch how the shells, clay, or beads will fit together.', 'Build the body with a small amount of air-dry clay or a larger shell, then add legs, ears, or fins.', 'Attach pieces with craft glue and allow each connection to set before adding more weight.', 'Paint simple eyes, patterns, or faces after the glue and clay are fully dry.', 'Check that no sharp edges, loose beads, or wet paint remain.', 'Display the animals somewhere dry and away from young children or pets who may mouth small pieces.'],
  };
  if (value.includes('shell candles')) return {
    details: 'Shell candles use hot wax and a flame, so an adult should handle melting and pouring. Use heat-safe shells, keep the wick centered, and never leave a burning candle unattended.',
    instructions: ['Choose clean, stable, heat-safe shells and place each one in sand or a small holder so it cannot tip.', 'Cut wicks slightly longer than the shell and secure the tab in the center with a little melted wax or a wick sticker.', 'Melt candle wax in a heat-safe container over a double boiler, following the wax label and keeping water away from hot wax.', 'Pour slowly around the wick, leaving a small gap at the top and keeping the shell steady.', 'Hold the wick upright with a stick or clip while the wax cools and sets completely.', 'Trim the wick to the label’s recommended length before lighting.', 'Burn only on a heat-safe surface for a short supervised session, away from curtains, children, pets, and anything flammable.'],
  };
  if (value.includes('flower crown')) return {
    details: 'Use sturdy stems and work over a clear surface. Floral wire and scissors can be sharp, so take your time and ask for help if needed.',
    instructions: ['Choose flowers or greenery that are safe to handle and not protected or privately owned.', 'Measure a headband or make a loose wire circle that sits comfortably without pinching.', 'Trim stems to a few centimetres and group small flowers before attaching them.', 'Wrap each group to the base with floral tape, overlapping the next group to hide the stems.', 'Check the crown as you go so the weight stays balanced and nothing points toward the face.', 'Tuck away every sharp wire end and mist the flowers lightly if they need moisture.', 'Wear it for a short celebration and store it cool if you want to keep it fresh.'],
  };
  if (value.includes('felt crown')) return {
    details: 'A felt crown is easiest when the paper template fits before you cut fabric. Keep small pieces, glue, and needles away from young children and pets.',
    instructions: ['Measure around the head and sketch a simple crown template with a small overlap.', 'Trace the template onto felt and cut it with fabric scissors.', 'Arrange shapes or letters on the crown before attaching anything.', 'Glue decorations or stitch them with small supervised stitches.', 'Join the ends with glue, thread, ribbon, or elastic so the crown sits comfortably.', 'Let glue cure fully on a flat surface and trim any scratchy edges.', 'Try it on gently and adjust the fit rather than pulling the felt.'],
  };
  if (value.includes('flower pot')) return {
    details: 'Paint the outside of a clean pot and keep drainage holes clear. Use a suitable sealant only as directed and let every layer dry before adding a plant.',
    instructions: ['Cover the work area and wipe the pot clean and dry.', 'Sketch a simple pattern or choose two or three colors on scrap paper.', 'Paint a thin base coat around the outside, leaving the drainage hole open.', 'Let the first coat dry, then add flowers, dots, stripes, or another small pattern.', 'Clean the rim and base before the paint hardens.', 'Let the pot cure fully; add an outdoor sealant only if its label is suitable for the surface.', 'Add a plant after the finish is dry and keep water from pooling in the saucer.'],
  };
  if (value.includes('flower press')) return {
    details: 'Press flowers when they are dry, not wet from rain or dew. Handle fragile petals gently and never pick protected plants or flowers from someone else’s garden.',
    instructions: ['Choose fresh flowers you are allowed to collect and let surface moisture dry first.', 'Trim thick stems and place each flower face-down between two clean sheets of paper.', 'Put the paper inside a heavy book or flower press with even pressure.', 'Add more weight without crushing the book or making the petals shift.', 'Leave the flowers for one to three weeks, checking only when you need to.', 'Move fully dry flowers with tweezers or clean dry fingers.', 'Store them flat in a dry envelope or use them in a card or collage.'],
  };
  if (value.includes('easter egg')) return {
    details: 'Make the hunt welcoming and safe: use reusable eggs or clean containers, count everything before and after, and avoid hiding small items where young children or pets could reach them.',
    instructions: ['Choose a safe indoor or outdoor area and decide how many eggs each person can find.', 'Fill reusable eggs with treats, notes, or clues while checking allergies and dietary needs.', 'Hide eggs in visible, reachable places away from roads, water, heat, and fragile items.', 'Give a simple boundary and a start signal so the hunt feels fair.', 'Keep a written count of every hiding place before the hunt begins.', 'Collect all eggs and wrappers afterward, including any that were not found right away.', 'Share the treats mindfully and reuse or clean the eggs for another day.'],
  };
  if (value.includes('shell') && value.includes('cross')) return {
    details: 'Small shells can have sharp edges and flowers can be fragile. Work on a tray, use craft glue, and choose a backing that will not bend under the decorations.',
    instructions: ['Cover a clear surface and sort clean, dry shells or pressed flowers by size and color.', 'Choose a cardboard or wooden cross shape and sketch a simple layout first.', 'Place the largest pieces as anchors, leaving a little space between decorations.', 'Attach pieces with small dots of craft glue, using tweezers for tiny shells.', 'Let the cross dry flat and do not lift it by a loose decoration.', 'Check every edge for sharp points and add a small amount of glue only where needed.', 'Display it somewhere dry and out of reach of anyone who might put small pieces in their mouth.'],
  };
  if (value.includes('nature walk')) return {
    details: 'A spring nature walk can be as short as one block. Stay on permitted paths, leave plants and wildlife where they are, and check weather and daylight first.',
    instructions: ['Choose a safe route and tell someone where you are going if you will be alone.', 'Check the weather, wear comfortable shoes, and bring water and suitable protection.', 'Start slowly and notice three signs of spring, such as new leaves, birds, or changing light.', 'Pause in one place to listen and record one sound, color, or texture.', 'Keep a respectful distance from wildlife, nests, and private or protected plants.', 'Take only photographs or notes and carry out any rubbish you bring in.', 'Return before conditions or daylight change and write down your favorite discovery.'],
  };
  if (value.includes('pizza')) return {
    details: 'Makes one 10–12 inch pizza. For a crisp base, place a tray, pizza stone, or steel in the oven while it heats. Use oven mitts and keep an eye on the cheese near the end.',
    instructions: ['Place an oven rack in the upper-middle position and put your tray or stone inside.', 'Preheat to 475°F (245°C) for at least 30 minutes; a cold tray can make the base soft.', 'Stretch the dough on a lightly floured surface, leaving a slightly thicker rim.', 'Spread a thin layer of sauce, then add cheese and toppings without piling them too high.', 'Slide the pizza onto the hot tray or stone and bake for 10–15 minutes, until the crust is golden and the cheese is bubbling.', 'Rest for 3–5 minutes before slicing so the cheese sets and the steam can escape.', 'Let the oven and hot tray cool completely before cleaning.'],
  };
  if (value.includes('cookie')) return {
    details: 'Makes about 16 cookies. This complete batter uses one egg; never taste raw dough because uncooked egg and flour can carry harmful bacteria.',
    instructions: ['Heat the oven to 350°F (175°C) and line two baking trays.', 'Whisk 1¼ cups flour, ½ teaspoon baking soda, and ¼ teaspoon salt.', 'Beat ½ cup softened butter, ½ cup brown sugar, and ¼ cup white sugar until creamy.', 'Beat in 1 large egg and 1 teaspoon vanilla until smooth.', 'Stir in the dry ingredients just until combined, then fold in ¾ cup chocolate chips.', 'Scoop 1-tablespoon portions 5 cm apart and bake for 9–12 minutes until the edges are set.', 'Cool on the tray for 5 minutes, then move to a rack; store cooled cookies airtight for up to 4 days.'],
  };
  if (value.includes('cinnamon')) return {
    details: 'Soft cinnamon rolls need time for the dough to rise. The dough should feel soft and slightly tacky, not wet or stiff.',
    instructions: ['Warm the milk or water until lukewarm, not hot, and mix with yeast and a little sugar.', 'Add flour, butter, egg if using, and salt; knead for 6–8 minutes until smooth.', 'Cover and let the dough rise in a warm place for 60–90 minutes, until doubled.', 'Roll into a rectangle, spread with soft butter, and sprinkle evenly with cinnamon and sugar.', 'Roll from the long side, cut into equal pieces, and place in a greased pan with space between them.', 'Cover and rise again for 30–45 minutes while the oven heats to 350°F (175°C).', 'Bake for 22–28 minutes until lightly golden, cool briefly, then add icing if desired.'],
  };
  if (value.includes('painted picture frame') || value.includes('picture frame')) return {
    details: 'A simple way to paint a wooden frame without getting paint on the glass: remove the backing and glass first, then build color in thin coats.',
    instructions: ['Remove the glass, backing, and hardware, and wipe dust from the frame.', 'Lightly sand rough areas and wipe away the dust; use painter’s tape on anything that cannot be removed.', 'Plan two or three colors on scrap paper before painting the frame.', 'Brush on a thin base coat, following the grain, and let it dry according to the paint label.', 'Add the pattern with a small brush or tape, using light coats instead of one thick coat.', 'Let the frame cure fully, usually 24 hours for handling, before putting the glass and photo back.', 'Clean brushes with the paint’s recommended cleaner and keep the finished frame away from moisture.'],
  };
  if (value.includes('mini painting') || value.includes('paint colorful')) return {
    details: 'A low-pressure mini painting session: work from large shapes to small details and let each layer dry so colors stay clean.',
    instructions: ['Protect the table, fill a water cup, and tape paper or canvas flat.', 'Choose three colors plus white, and mix a small test swatch before starting.', 'Sketch only the biggest shapes with a very light pencil line.', 'Paint the background first, then the main shapes, using thin even layers.', 'Wait 5–10 minutes between layers or until the surface is touch-dry.', 'Add a few confident details and highlights; stop before the piece feels crowded.', 'Leave it flat to dry overnight, then write the date and title on the back.'],
  };
  if (value.includes('draw') || value.includes('face')) return {
    details: 'The goal is observation rather than a perfect portrait. Start with light construction lines and press harder only for the final marks.',
    instructions: ['Choose a simple reference with clear light and shadow.', 'Draw an oval or loose shape first, then mark the center line and eye line lightly.', 'Place the eyes, nose, and mouth as simple shapes before adding details.', 'Check the spacing by holding the page at arm’s length or turning it upside down.', 'Build hair, clothing, and shadows with repeated light strokes instead of one dark line.', 'Erase construction lines gently and add a few intentional colors or textures.', 'Sign and date the page, then photograph it if you want to track progress.'],
  };
  if (value.includes('garden') || value.includes('plant')) return {
    details: 'Choose a plant that fits the light you actually have. Good drainage and a simple care reminder are more useful than overwatering.',
    instructions: ['Check the plant’s light needs and choose a spot with enough room to grow.', 'Cover the work surface and loosen the plant from its pot without pulling the leaves.', 'Use fresh potting mix and a pot with a drainage hole; keep the stem at its original soil level.', 'Press soil gently around the roots without packing it hard.', 'Water slowly until a little drains from the bottom, then empty the saucer.', 'Label the plant and write down the date, light, and next check-in.', 'Check soil moisture with a finger before watering again instead of following a rigid schedule.'],
  };
  if (value.includes('puzzle')) return {
    details: 'Make puzzling easier by giving yourself a clear work zone. A tray lets you pause without losing the section you built.',
    instructions: ['Clear a flat, well-lit surface and keep the box image nearby.', 'Turn every piece face-up and separate edge pieces from the middle.', 'Build the outside border first, checking the shape rather than forcing pieces.', 'Sort the remaining pieces by color, texture, or distinctive marks.', 'Work on one small section at a time and keep completed sections together.', 'If a piece needs force, set it aside; correct pieces should fit without bending.', 'Take a photo of your progress before packing it away in a bag or tray.'],
  };
  if (value.includes('bedazzl')) return {
    details: 'Use a small washable or non-valuable item and craft glue made for the surface. Work over a tray so loose gems do not spread.',
    instructions: ['Choose one small item and wipe it clean and dry.', 'Arrange gems on the surface before adding glue so the pattern is balanced.', 'Work in sections, placing tiny dots of glue rather than flooding the item.', 'Pick up gems with tweezers or a wax pencil and press each one gently into place.', 'Leave the decorated item flat and untouched for the full glue drying time.', 'Add a second layer only after the first is secure and not tacky.', 'Keep loose gems and glue away from children, pets, food, and eyes.'],
  };
  if (value.includes('sing')) return {
    details: 'This is a gentle vocal session, not a test. Stop if your throat hurts, and keep water nearby rather than pushing for higher or louder notes.',
    instructions: ['Stand or sit tall with relaxed shoulders and sip water.', 'Breathe in quietly for four counts and exhale on a soft “sss” for six counts.', 'Hum gently in a comfortable middle range for 2–3 minutes.', 'Sing simple five-note patterns on “mm” or “oo” without reaching for strain.', 'Choose one familiar song and mark the easiest chorus or verse.', 'Sing at a conversational volume, taking a breath before each phrase.', 'Cool down with a quiet hum and note which part felt comfortable.'],
  };
  if (value.includes('guitar')) return {
    details: 'Short, consistent practice is kinder to your fingers than one long session. Use a tuner and slow the song down before adding speed.',
    instructions: ['Tune each string with a tuner or tuning app before playing.', 'Warm up with slow open-string picking and relaxed finger stretches.', 'Choose one chord and place each finger close behind its fret.', 'Pick each string one at a time and correct any muted or buzzing note.', 'Practice changing between two chords slowly for five clean changes.', 'Play a familiar song at half speed with a metronome or backing track.', 'Stop when your fingertips feel sore rather than painful, and wipe down the strings.'],
  };
  if (value.includes('songwriting') || value.includes('write a song')) return {
    details: 'A tiny song can start with one specific moment. Do not edit while generating; collect raw lines first, then choose the strongest ones.',
    instructions: ['Set a 10-minute timer and write one honest sentence about today.', 'Add three sensory details: something you saw, heard, and felt.', 'Circle the words that have the strongest rhythm or image.', 'Write four lines that keep one repeated phrase or idea.', 'Speak the lines aloud and adjust only words that feel awkward to say.', 'Give the section a simple melody by humming three nearby notes.', 'Record a voice memo and save the date, even if it is only a first draft.'],
  };
  if (value.includes('bird')) return {
    details: 'Bird watching works best when you stay still and listen. Never approach a nest or feed wildlife unless local guidance says it is safe.',
    instructions: ['Choose a quiet, safe place and check the weather before leaving.', 'Bring a bird guide or identification app, a notebook, and binoculars if you have them.', 'Stand still for five minutes and listen before trying to identify anything.', 'Notice size, shape, color patches, movement, and the kind of call you hear.', 'Write the time, place, and one detail instead of guessing every species.', 'Take a photo only from a respectful distance and never disturb nests.', 'Look up your notes afterward and circle one bird to learn more about.'],
  };
  if (value.includes('soap')) return {
    details: 'This beginner tutorial uses melt-and-pour soap, not lye. Follow the product label, use heat-safe tools, and keep fragrance away from eyes and irritated skin.',
    instructions: ['Cover the surface and prepare a heat-safe jug, mold, base, and skin-safe fragrance.', 'Cut the soap base into small cubes so it melts evenly.', 'Microwave in 15–20 second bursts, stirring between bursts, until just melted; do not boil it.', 'Stir in fragrance or color at the label’s recommended amount and avoid splashing.', 'Pour slowly into the mold and pop surface bubbles with a light mist of rubbing alcohol only if the product instructions allow it.', 'Let the soap set undisturbed for 2–4 hours, or overnight for a firmer bar.', 'Unmold, wrap, label the ingredients, and wash tools before using the soap.'],
  };
  if (value.includes('picnic')) return {
    details: 'Keep a picnic simple and food-safe: pack cold foods with an ice pack, wash produce, and do not leave perishable food in the heat.',
    instructions: ['Check the weather and choose a shaded, clean, accessible spot.', 'Pack water, a blanket, hand sanitizer, napkins, and a small rubbish bag.', 'Prepare food in clean containers and keep dairy, meat, and cut fruit chilled.', 'Add one easy activity such as cards, conversation prompts, or a short walk.', 'Set the food out only when everyone is ready to eat.', 'Pack leftovers back into the cooler within two hours, or within one hour on a very hot day.', 'Leave the space cleaner than you found it and wash reusable items at home.'],
  };
  if (value.includes('hike')) return {
    details: 'Choose a route that matches your experience and daylight. Tell someone where you are going, and turn back before you feel depleted.',
    instructions: ['Check trail conditions, weather, daylight, and whether the route is open.', 'Tell someone your route and expected return time.', 'Wear shoes with grip and pack water, a snack, sun protection, and a charged phone.', 'Start slowly for the first 10 minutes and notice how your body feels.', 'Stay on the marked route, follow signs, and keep distance from wildlife.', 'Take breaks in shade and turn back if weather, pain, or fatigue changes.', 'Do a quick check for ticks, water, and safe arrival when you return.'],
  };
  if (value.includes('paddle')) return {
    details: 'Keep beach paddle playful and low-pressure. Use an open area away from swimmers, roads, glass, and anything that could be hit.',
    instructions: ['Choose a clear, level area and check local beach rules.', 'Warm up your shoulders and wrists with gentle circles.', 'Stand a comfortable distance apart and begin with underhand taps.', 'Aim for the partner’s center rather than hitting hard.', 'Take turns moving one small step at a time to keep the rally going.', 'Pause for water and sunscreen, especially in direct sun.', 'Pack the paddles and ball away from walkways when you finish.'],
  };
  if (value.includes('market')) return {
    details: 'A farmers market visit can be about noticing, not buying everything. Set a budget and bring a reusable bag so the outing stays easy.',
    instructions: ['Check opening hours and bring a reusable tote, water, and a small budget.', 'Walk one full lap before buying so you can compare produce and prices.', 'Ask vendors how to store or prepare anything unfamiliar.', 'Choose one seasonal item to take home and one thing you already know you enjoy.', 'Keep chilled or delicate foods shaded and take them home promptly.', 'Wash produce before eating and follow any vendor storage guidance.', 'Write down one ingredient you would like to use this week.'],
  };
  if (value.includes('thrift')) return {
    details: 'A short wish list and a firm budget make thrifting feel creative rather than overwhelming. Inspect items before paying.',
    instructions: ['Choose one category and set a maximum spend before entering.', 'Scan the rails or shelves once without grabbing everything.', 'Check seams, zippers, stains, odour, missing pieces, and care labels.', 'Ask yourself whether you would use the item this week, not only whether it is cheap.', 'Try on clothing safely or measure the item if a fitting room is unavailable.', 'Compare the total with your budget and leave it behind if it is not a clear yes.', 'Wash or clean the item appropriately before using it at home.'],
  };
  if (value.includes('room') || value.includes('corner')) return {
    details: 'Style one small zone instead of reorganizing the whole room. Use what you already own and leave enough clear space for daily life.',
    instructions: ['Choose one surface or corner and take a quick before photo.', 'Remove rubbish and items that clearly belong somewhere else.', 'Group what remains into keep here, move, donate, and decide later.', 'Choose one visual anchor, such as a lamp, print, plant, or favorite object.', 'Place the largest item first, then add only two or three supporting pieces.', 'Leave a useful amount of empty space so the corner stays easy to maintain.', 'Take an after photo and return the moved items to their homes.'],
  };
  if (value.includes('makeup')) return {
    details: 'Use products you already tolerate and avoid sharing eye or lip products. Patch-test unfamiliar products and stop if your skin or eyes sting.',
    instructions: ['Wash your hands, cleanse gently, and work in good light with a clean mirror.', 'Choose one feature to focus on instead of layering a full new routine.', 'Apply a small amount of base or moisturizer first if you use it.', 'Add one color gradually, checking the result in natural light if possible.', 'Use clean brushes or fingertips and avoid applying product to broken or irritated skin.', 'Take a photo if you want to remember the look, then remove makeup gently before bed.', 'Wash reusable tools and check product expiry dates before storing them.'],
  };
  if (value.includes('nail')) return {
    details: 'A tidy manicure does not need complicated nail art. Keep polish off the surrounding skin and give each coat time to dry.',
    instructions: ['Wash and dry your hands, then remove old polish without scraping.', 'File in one direction and keep the shape comfortable rather than cutting deeply.', 'Gently push back only loose cuticle skin; never cut live skin.', 'Apply a thin base coat and let it dry for a minute or two.', 'Add one or two thin color coats, waiting between coats to reduce smudges.', 'Seal the tip with a top coat and clean stray polish with a small brush.', 'Apply hand cream after everything is fully dry and stop if skin becomes irritated.'],
  };
  if (value.includes('slime')) return {
    details: 'Use a labelled, kid-safe recipe or kit and keep slime away from mouths, eyes, fabrics, and pets. Wash hands before and after playing.',
    instructions: ['Cover the table and gather the exact ingredients in the recipe or kit.', 'Measure carefully; adding extra activator too quickly can make slime hard and rubbery.', 'Mix the base ingredients slowly until the texture begins to pull away from the bowl.', 'Knead with clean hands for several minutes, adding tiny amounts of activator only if needed.', 'Stop when it stretches without tearing immediately and is not leaving wet residue.', 'Play on a clean surface and keep it away from carpets, hair, and clothing.', 'Store in a labelled airtight container and discard it if it smells unusual or grows mould.'],
  };
  if (value.includes('scrapbook')) return {
    details: 'Build one page around one memory rather than trying to use every decoration. Test the layout before gluing so the page can still breathe.',
    instructions: ['Choose one event, month, person, or feeling for the page theme.', 'Collect two to five photos, paper scraps, a title, and a few words.', 'Arrange everything without glue, leaving a margin and a little empty space.', 'Layer the largest paper and photos first, then add smaller pieces for texture.', 'Glue from the center outward and smooth each piece to avoid bubbles.', 'Write the date and a specific memory in your own handwriting.', 'Let the page dry flat, then store it in a sleeve or dry album.'],
  };
  if (value.includes('altoid') || /(^|\s)tin(s)?(\s|$)/.test(value)) return {
    details: 'A clean empty tin can become a tiny sewing kit, first-aid reminder box, travel kit, or keepsake. Do not store food in a tin that held non-food craft materials.',
    instructions: ['Wash the empty tin, remove sharp edges or labels, and let it dry completely.', 'Measure the lid and base, then make paper or fabric templates before cutting the final pieces.', 'Plan where the design, label, and any small compartments will go.', 'Apply a thin layer of suitable glue and smooth the covering from one edge to the other.', 'Let the outside dry fully before adding a second layer or trim.', 'Fill it with a small useful kit and keep tiny parts away from children or pets.', 'Label the contents and check the edges once more before carrying it around.'],
  };
  if (value.includes('sticker')) return {
    details: 'Sticker paper works best with bold shapes and a small outline. Clear tape can protect designs, but test it on a scrap first.',
    instructions: ['Choose sticker paper or paper plus a safe adhesive sheet and protect the table.', 'Sketch simple designs with a dark outline so they stay readable when small.', 'Color with markers or pencils and let wet ink dry completely.', 'Add a clear tape or laminate layer if the material allows it.', 'Cut around each design, leaving a narrow border and rounding sharp corners.', 'Test one sticker on a scrap surface before decorating anything important.', 'Store finished stickers flat with the backing protected from dust.'],
  };
  if (value.includes('tan') || value.includes('sunny')) return {
    details: 'For outdoor sun time, protection comes first: broad-spectrum SPF 30+ is not optional, and tanning oil is not sunscreen. Shade, clothing, water, and shorter sessions reduce exposure; never tan through a sunburn.',
    instructions: ['Check the UV index and choose a time with shade available; postpone if the heat or UV is high.', 'Apply broad-spectrum SPF 30+ to exposed skin before going out, following the product label.', 'Wear sunglasses, a hat, and protective clothing, and keep water and shade nearby.', 'Set a short timer and take regular shade breaks instead of staying out until skin changes color.', 'Reapply sunscreen as directed, especially after swimming, sweating, or towel drying.', 'Leave immediately if skin feels hot, painful, itchy, or red; do not try to “push through.”', 'Cool down, moisturize, and seek medical advice for blistering or a severe reaction.'],
  };
  if (value.includes('scrub')) return {
    details: 'Simple body scrub recipe: mix 2 tablespoons of sugar with 1 tablespoon of a plain oil. This is for gentle body use only, not broken skin, the face, or freshly shaved areas.',
    instructions: ['Wash a small bowl and jar, then dry them completely so water does not contaminate the mixture.', 'Mix 2 tablespoons of fine sugar with 1 tablespoon of coconut, olive, or another tolerated oil.', 'Add one drop of optional skin-safe fragrance only if the product is intended for skin.', 'Patch-test a small area and wait to check for irritation before wider use.', 'In the shower, apply a teaspoon to damp body skin and massage lightly for 10–15 seconds.', 'Rinse thoroughly, avoid slippery floors, and apply a plain moisturizer afterward.', 'Keep the jar sealed, use clean dry hands, and discard it if water, odour, or mould appears.'],
  };
  if (value.includes('self-care') || value.includes('self care') || value.includes('pause')) return {
    details: 'Self-care is a small supportive action, not a productivity task. Choose one or two things that help you feel safer, calmer, cleaner, rested, or fed.',
    instructions: ['Put your phone on a gentle focus mode and choose a comfortable place.', 'Drink water and check whether you need food, rest, warmth, or fresh air first.', 'Choose one care action, such as washing your face, moisturizing, stretching, or changing clothes.', 'Add one calming input: quiet music, a book, a warm drink, or a few slow breaths.', 'Set a realistic stopping point so the ritual does not become another obligation.', 'Notice one change in your body or mood without judging it.', 'Put supplies away and choose the next kind thing you need, even if it is sleep.'],
  };
  if (value.includes('read')) return {
    details: 'A reading session can be one chapter, ten pages, or five minutes. Pick a book that suits your energy rather than forcing yourself through the “right” book.',
    instructions: ['Choose a comfortable, well-lit spot and silence notifications if you can.', 'Set a small goal: five pages, one chapter, or 20 minutes.', 'Keep a bookmark and water nearby so you do not need to keep getting up.', 'If your attention wanders, reread the last paragraph and continue without self-criticism.', 'Mark one line, image, or question that stays with you.', 'Pause at a natural break and write one sentence about what you read.', 'Return the book to a dry, safe place and decide whether you want to continue tomorrow.'],
  };
  if (value.includes('gym') || value.includes('workout')) return {
    details: 'Keep this session familiar and adjustable. Warm up, use a weight you can control, rest between sets, and stop for sharp pain, dizziness, or unusual shortness of breath.',
    instructions: ['Bring water, a towel, comfortable shoes, and any required gym access details.', 'Warm up for 5–10 minutes with easy walking, cycling, or mobility movements.', 'Choose two or three familiar exercises, such as a push, pull, squat, hinge, or easy cardio.', 'Start with a light set to check your range of motion and technique.', 'Complete 2–3 comfortable sets with 60–120 seconds of rest, keeping one or two repetitions in reserve.', 'Cool down with easy movement and gentle breathing rather than forcing stretches.', 'Drink water, note what you completed, and give sore muscles recovery time.'],
  };
  if (value.includes('yoga')) return {
    details: 'Use a stable, comfortable surface and choose a beginner-friendly flow. Move within a pain-free range; yoga should not require forcing a joint or holding your breath.',
    instructions: ['Clear the floor, place the mat away from sharp edges, and keep water nearby.', 'Begin seated or standing with five slow breaths and relaxed shoulders.', 'Warm up with gentle neck, shoulder, wrist, and ankle movements.', 'Move through familiar poses slowly, using a wall, cushion, or block for support.', 'Hold each pose for 3–5 comfortable breaths and keep the breath steady.', 'Rest in child’s pose, seated, or lying down whenever you need to pause.', 'Finish with one minute of stillness and notice how your body feels before standing.'],
  };
  if (value.includes('journal')) return {
    details: 'Journaling does not need polished writing. Use a timer and write honestly; you can keep the page private, tear it up, or return to it later.',
    instructions: ['Choose a quiet spot, open to a fresh page, and write the date.', 'Start with one prompt: “Right now I notice…”, “I need…”, or “Today I want…”.', 'Write continuously for five to ten minutes without fixing grammar or making it sound impressive.', 'Name one fact, one feeling, and one small need separately.', 'Underline one sentence that feels useful or true, without trying to solve everything.', 'Close with one doable next step or one thing you can release for tonight.', 'Store the journal somewhere private and stop when the timer ends.'],
  };
  if (value.includes('pillow') || value.includes('sew a')) return {
    details: 'A beginner envelope pillow cover avoids a zipper and can be sewn by hand or machine. If using a needle, work slowly and keep pins contained.',
    instructions: ['Choose washable medium-weight fabric and measure the cushion insert.', 'Cut one front piece the same size as the insert and two back pieces with overlapping flaps.', 'Finish the raw edges of the back pieces by folding and pressing a small hem.', 'Place the front and back pieces right-side together, with the finished hems overlapping.', 'Pin or clip the edges, sew around all four sides, and backstitch at the beginning and end.', 'Trim bulky corners, turn the cover right-side out, and push corners gently with a blunt tool.', 'Insert the cushion, close the flaps, and keep pins, needles, and loose thread off the floor.'],
  };
  if (value.includes('name flag') || value.includes('felt flag')) return {
    details: 'Felt name flags are easiest when the letters are planned on paper first. Fabric glue is beginner-friendly; stitching can make the finished flag more durable.',
    instructions: ['Write the name on paper and cut paper letter templates that fit the flag.', 'Cut the flag shape from felt, leaving extra room for trim and a hanging loop.', 'Arrange the letters and take a photo before gluing.', 'Trace or cut the letters from contrasting felt, keeping the shapes simple.', 'Attach letters and trim with fabric glue or small supervised stitches.', 'Let glue cure fully on a flat surface according to its label.', 'Add ribbon or a dowel sleeve, then check that every edge is secure before hanging.'],
  };
  if (value.includes('bookmark')) return {
    details: 'A sturdy bookmark is a small rectangle of cardstock with a reinforced top. Let ink dry before adding tape so it does not smear.',
    instructions: ['Cut cardstock to about 2 by 6 inches, or choose a size that fits your book.', 'Round the corners with scissors so they do not catch on pages.', 'Plan a title, quote, pattern, or color palette before decorating.', 'Add the design in layers, allowing markers or paint to dry between layers.', 'Cover both sides with clear tape or laminate if you want extra durability.', 'Punch a hole near the top and tie ribbon or yarn without making a bulky knot.', 'Test it in a book and trim any edge that catches on the pages.'],
  };
  if (value.includes('squish')) return {
    details: 'Paper squishies are a sealed paper craft, not a food item. Use soft clean stuffing, make rounded edges, and keep tape and small pieces away from young children and pets.',
    instructions: ['Choose a simple shape and draw two matching outlines with a clear dark border.', 'Color both sides before cutting so the paper stays flat and clean.', 'Cut around the shapes, leaving a small margin outside the outline.', 'Tape the edges together in short overlapping strips, leaving one small opening.', 'Add soft stuffing or clean scrap paper until the shape is gently full, not stretched.', 'Seal the opening with several overlapping tape strips and press down the edges.', 'Check for sharp corners or loose tape before squeezing, and discard it if it tears.'],
  };
  if (value.includes('bulletin board')) return {
    details: 'A bulletin board works best when it mixes useful reminders with a few joyful things. Leave open space so it can keep changing.',
    instructions: ['Choose a board location away from heat, moisture, and a busy walkway.', 'Gather photos, notes, calendar pieces, clips, pins, and an optional border.', 'Lay everything on the floor first and group items by purpose or color.', 'Place the largest memory or heading first, then balance smaller pieces around it.', 'Secure paper with push pins or clips; avoid overloading one area.', 'Add a small “next” space for current reminders and a “memory” space for keepsakes.', 'Check the board monthly, remove outdated notes, and recycle anything no longer useful.'],
  };
  if (value.includes('first aid') || value.includes('first-aid')) return {
    details: 'A first-aid kit is most useful when it is easy to find and checked regularly. Learn hands-on skills from a qualified local course, and call emergency services for serious or uncertain injuries.',
    instructions: ['Take a recognized first-aid course or use guidance from a trusted health service; do not rely on this activity alone for emergencies.', 'Sort the kit into simple groups such as wound care, gloves, cold packs, and personal medicines.', 'Check expiry dates, packaging, allergies, and household needs before adding anything.', 'Add emergency contacts, local emergency numbers, and a small instruction card.', 'Practice calling for help, putting on gloves, and finding the supplies without opening sterile packaging unnecessarily.', 'Store the kit somewhere dry, visible, and reachable, while keeping medicines and sharp items safely away from young children.', 'Review the kit after every use and on a regular schedule, replacing expired or missing supplies.'],
  };
  if (value.includes('rock climb') || value.includes('climbing')) return {
    details: 'Indoor climbing should happen at a supervised facility with properly fitted equipment. A qualified instructor or trained belayer must handle safety systems; never climb or belay alone.',
    instructions: ['Book an induction or beginner lesson and tell the instructor that you are new.', 'Check the harness fit, climbing shoes, and facility rules with staff before climbing.', 'Warm up your hands, shoulders, and legs with gentle movement.', 'Start on an easy route and use your legs more than pulling hard with your arms.', 'Climb only while the safety system is actively managed by trained staff or a qualified belayer.', 'Come down when you feel tired, shaky, or uncomfortable, and rest between attempts.', 'Return equipment as instructed and report any damaged gear or unsafe condition immediately.'],
  };
  if (value.includes('rock paint') || value.includes('paint a rock')) return {
    details: 'Rock painting is a simple way to make a tiny piece of art. Use clean, dry stones, work in a ventilated space, and seal them only with a product suitable for the surface.',
    instructions: ['Choose smooth, clean, dry rocks and cover the work surface.', 'Sketch a simple pattern, character, landscape, or kind message in pencil.', 'Paint the base color first and let it dry before adding smaller details.', 'Use a fine brush for outlines and keep a cup of water nearby for rinsing.', 'Let the paint dry fully, then add a suitable outdoor sealant only if you need one.', 'Do not leave painted rocks where they could block paths, harm wildlife, or be mistaken for official signs.', 'Wash brushes and hands, and store leftover paint safely.'],
  };
  if (value.includes('time capsule')) return {
    details: 'A time capsule is a small snapshot of now. Choose items that are safe to store, avoid private information you would not want found later, and write a clear opening date.',
    instructions: ['Choose a future opening date and write it clearly on the container.', 'Gather a few small, meaningful items such as a note, drawing, photo copy, or current favorite list.', 'Add a letter describing an ordinary day, what you are learning, and what you hope to remember.', 'Leave out food, liquids, batteries, confidential information, and anything that could spoil or damage other items.', 'Pack everything in a dry, sealed container and add your name or a safe contact only if appropriate.', 'Store it somewhere protected from heat, moisture, pests, and accidental disposal.', 'Put the opening date in your calendar, then leave the capsule alone until that day.'],
  };
  if (value.includes('tie dye') || value.includes('tie-dye')) return {
    details: 'Tie-dye works best on clean, damp natural-fiber fabric. Protect the surface, wear gloves, and follow the dye label for mixing, rinsing, and disposal.',
    instructions: ['Wash the cotton item without fabric softener and dampen it before folding.', 'Cover the work area, put on gloves, and gather dye, bands, and a separate rinse space.', 'Fold, twist, or scrunch the fabric, then secure the shape with rubber bands.', 'Apply dye in sections without flooding the fabric; keep colors from spreading more than you want.', 'Seal the item in a bag or container for the label’s recommended setting time.', 'Rinse in cool water until it runs mostly clear, then remove the bands and wash separately.', 'Clean the area according to the dye instructions and wash hands after removing gloves.'],
  };
  return {
    details: 'Keep this activity simple, safe, and sized to the time you have. Gather what you need first, then take a short break before deciding whether to continue.',
    instructions: ['Choose a clear surface and gather the listed materials.', 'Set a short timer and begin with the smallest visible step.', 'Work slowly enough to notice mistakes before they become difficult to fix.', 'Pause halfway to tidy the space and check how the activity feels.', 'Finish one small section rather than starting several unfinished sections.', 'Clean tools and return unused materials to storage.', 'Write down what you would change or repeat next time.'],
  };
};
const makeHobby = (item: Omit<Hobby, 'image'>): Hobby => {
  const tutorial = tutorialFor(item.name);
  return { ...item, image: catalogImageFor(item.name, item.category), materials: materialsFor(item.name), details: item.details ?? tutorial.details, instructions: tutorial.instructions };
};
const makeActivity = (item: Omit<Activity, 'image'>): Activity => {
  const tutorial = tutorialFor(item.name);
  return { ...item, image: catalogImageFor(item.name, item.category), materials: materialsFor(item.name), details: item.details ?? tutorial.details, instructions: tutorial.instructions };
};

// Only show ideas with a matching user-provided image. New catalog content stays
// intentionally small until the user supplies the next set of references.
const curatedHobbies: Hobby[] = [
  makeHobby({ id: 'pizza-making', name: 'Pizza making', reason: 'Make a warm, hands-on meal from dough, sauce, cheese, and your favorite toppings.', difficulty: 'Medium', time: '90 min', cost: '$5–15', icon: 'restaurant-outline', tags: ['creative', 'indoor', 'making', 'practical'], indoor: true, group: true, materials: ['Pizza dough or flour and yeast', 'Tomato sauce', 'Cheese', 'Toppings'], instructions: ['Prepare the dough and toppings.', 'Stretch the dough and add sauce, cheese, and toppings.', 'Bake until golden and bubbling.'] }),
  makeHobby({ id: 'chocolate-chip-cookies', name: 'Chocolate chip cookies', reason: 'Bake a familiar favorite and make the kitchen smell wonderful.', difficulty: 'Easy', time: '45–60 min', cost: 'Under $10', icon: 'restaurant-outline', tags: ['creative', 'indoor', 'baking'], indoor: true, group: true, materials: ['Flour', 'Butter', 'Sugar', 'Chocolate chips'], instructions: ['Mix the dough.', 'Scoop onto a baking tray.', 'Bake until the edges are golden.'] }),
  makeHobby({ id: 'mini-painting', name: 'Mini painting', reason: 'Fill a small page with a simple striped or colorful painting.', difficulty: 'Easy', time: '20–45 min', cost: 'Under $10', icon: 'color-palette-outline', tags: ['creative', 'indoor', 'alone'], indoor: true, group: false, instructions: ['Choose three colors.', 'Paint simple stripes or shapes.', 'Let it dry and name your piece.'] }),
  makeHobby({ id: 'drawing', name: 'Drawing', reason: 'Practice expressive faces, flowers, or whatever catches your eye.', difficulty: 'Easy', time: '20–45 min', cost: 'Free', icon: 'brush-outline', tags: ['creative', 'indoor', 'alone'], indoor: true, group: false, instructions: ['Choose one reference.', 'Sketch lightly.', 'Add a few confident lines and colors.'] }),
  makeHobby({ id: 'gardening', name: 'Gardening', reason: 'Care for a plant and make a little growing space feel like yours.', difficulty: 'Easy', time: '30–90 min', cost: '$5–20', icon: 'leaf-outline', tags: ['practical', 'outdoor', 'long-term'], indoor: false, group: false, instructions: ['Choose a sunny spot.', 'Plant or repot one thing.', 'Water it and make a care note.'] }),
  makeHobby({ id: 'jigsaw-puzzles', name: 'Jigsaw puzzles', reason: 'Set up a colorful puzzle and enjoy one calm piece at a time.', difficulty: 'Easy', time: '30–120 min', cost: 'Under $20', icon: 'grid-outline', tags: ['calm', 'indoor', 'alone'], indoor: true, group: false, instructions: ['Separate edge pieces.', 'Build a small section by color.', 'Pause whenever you want.'] }),
  makeHobby({ id: 'bedazzling', name: 'Bedazzling', reason: 'Add gems and sparkle to one small item you already own.', difficulty: 'Easy', time: '30–60 min', cost: 'Under $10', icon: 'sparkles-outline', tags: ['creative', 'indoor', 'making'], indoor: true, group: false, instructions: ['Choose one small item.', 'Plan a simple pattern.', 'Attach gems carefully and let the glue set.'] }),
  makeHobby({ id: 'singing', name: 'Singing', reason: 'Warm up gently and sing a favorite song just for the joy of it.', difficulty: 'Easy', time: '15–30 min', cost: 'Free', icon: 'mic-outline', tags: ['music', 'indoor', 'alone'], indoor: true, group: false, instructions: ['Take a few easy breaths.', 'Hum through the melody.', 'Sing the chorus at a comfortable volume.'] }),
  makeHobby({ id: 'guitar', name: 'Guitar', reason: 'Practice a chord or a familiar song in a relaxed, no-pressure session.', difficulty: 'Easy', time: '15–30 min', cost: 'Free', icon: 'musical-notes-outline', tags: ['music', 'indoor', 'making'], indoor: true, group: false, instructions: ['Tune if needed.', 'Practice one comfortable chord.', 'Play along with a song you enjoy.'] }),
  makeHobby({ id: 'songwriting', name: 'Songwriting', reason: 'Turn a feeling, phrase, or tiny story into a chorus idea.', difficulty: 'Easy', time: '20–45 min', cost: 'Free', icon: 'create-outline', tags: ['music', 'creative', 'indoor'], indoor: true, group: false, instructions: ['Write one honest line.', 'Add a few sensory details.', 'Shape the strongest words into a chorus.'] }),
  makeHobby({ id: 'bird-reading', name: 'Bird watching', reason: 'Slow down with a bird guide and notice the birds around you.', difficulty: 'Easy', time: '20–60 min', cost: 'Free', icon: 'eye-outline', tags: ['nature', 'calm', 'outdoor'], indoor: false, group: false, instructions: ['Choose a quiet spot.', 'Look and listen for a few minutes.', 'Write down one bird or sound you noticed.'] }),
  makeHobby({ id: 'soap-making', name: 'Soap making', reason: 'Explore beautiful scents and shapes by making a small batch of soap.', difficulty: 'Medium', time: '60–90 min', cost: 'Under $20', icon: 'water-outline', tags: ['making', 'indoor', 'creative'], indoor: true, group: false, instructions: ['Choose a beginner melt-and-pour base.', 'Add a gentle scent or color.', 'Pour into a mold and let it set.'] }),
  makeHobby({ id: 'picnics', name: 'Picnics', reason: 'Pack a few favorite snacks and make an ordinary meal feel special outside.', difficulty: 'Easy', time: '60–90 min', cost: 'Under $10', icon: 'basket-outline', tags: ['outdoor', 'social', 'food'], indoor: false, group: true, instructions: ['Pack simple food and water.', 'Choose a comfortable spot.', 'Put your phone away for the first ten minutes.'] }),
  makeHobby({ id: 'hiking', name: 'Hiking', reason: 'Take a scenic walk at your own pace and enjoy a change of view.', difficulty: 'Easy', time: '60–120 min', cost: 'Free', icon: 'walk-outline', tags: ['outdoor', 'movement', 'nature'], indoor: false, group: true, instructions: ['Choose a safe, familiar route.', 'Bring water and check the weather.', 'Walk at a pace that feels comfortable.'] }),
  makeHobby({ id: 'beach-paddle', name: 'Beach paddle', reason: 'Play a lighthearted paddle game outside with a friend.', difficulty: 'Easy', time: '30–60 min', cost: 'Under $20', icon: 'football-outline', tags: ['outdoor', 'movement', 'social'], indoor: false, group: true, instructions: ['Choose an open safe space.', 'Start with gentle taps.', 'Keep the game easy and playful.'] }),
  makeHobby({ id: 'farmers-market', name: 'Farmers markets', reason: 'Browse fresh produce, flowers, and small local finds at a relaxed pace.', difficulty: 'Easy', time: '30–60 min', cost: 'Under $20', icon: 'cart-outline', tags: ['outdoor', 'food', 'social'], indoor: false, group: true, instructions: ['Bring a reusable bag.', 'Choose one new thing to try.', 'Enjoy a slow lap before buying anything.'] }),
  makeHobby({ id: 'thrifting', name: 'Thrifting', reason: 'Look for one useful or joyful secondhand find without rushing.', difficulty: 'Easy', time: '60–90 min', cost: 'Under $20', icon: 'shirt-outline', tags: ['outdoor', 'social', 'creative'], indoor: false, group: true, instructions: ['Set a small budget.', 'Look for one specific item.', 'Leave it behind if it is not a clear yes.'] }),
  makeHobby({ id: 'cinnamon-rolls', name: 'Cinnamon rolls', reason: 'Bake a soft, cozy treat and enjoy the little ritual of making it.', difficulty: 'Medium', time: '90 min', cost: 'Under $10', icon: 'restaurant-outline', tags: ['baking', 'indoor', 'food'], indoor: true, group: true, instructions: ['Prepare the dough.', 'Roll with cinnamon and sugar.', 'Bake until golden and share while warm.'] }),
  makeHobby({ id: 'room-styling', name: 'Room styling', reason: 'Make one corner of your space feel calmer, warmer, or more like you.', difficulty: 'Easy', time: '30–60 min', cost: 'Free', icon: 'home-outline', tags: ['home', 'creative', 'indoor'], indoor: true, group: false, instructions: ['Choose one small corner.', 'Move only what you need to.', 'Add one cozy detail and stop there.'] }),
  makeHobby({ id: 'makeup-play', name: 'Makeup play', reason: 'Try a soft new makeup look with no pressure to make it perfect.', difficulty: 'Easy', time: '20–45 min', cost: 'Free', icon: 'color-palette-outline', tags: ['self-care', 'creative', 'indoor'], indoor: true, group: false, instructions: ['Choose one feature to focus on.', 'Try a color or technique gently.', 'Remove everything comfortably afterward.'] }),
  makeHobby({ id: 'nail-care', name: 'Nail care', reason: 'Give yourself a calm manicure moment with colors you already enjoy.', difficulty: 'Easy', time: '30–45 min', cost: 'Under $10', icon: 'hand-left-outline', tags: ['self-care', 'indoor'], indoor: true, group: false, instructions: ['Shape and clean your nails.', 'Apply a base and one color.', 'Let them dry fully before moving on.'] }),
  makeHobby({ id: 'slime', name: 'Slime', reason: 'Make a glossy, stretchy sensory project and enjoy the texture.', difficulty: 'Easy', time: '20–45 min', cost: 'Under $10', icon: 'beaker-outline', tags: ['sensory', 'indoor', 'making'], indoor: true, group: false, instructions: ['Use a kid-safe recipe or kit.', 'Mix slowly until it comes together.', 'Store it in a sealed container.'] }),
  makeHobby({ id: 'scrapbooking', name: 'Scrapbooking', reason: 'Turn photos, paper scraps, and little memories into a page you can keep.', difficulty: 'Easy', time: '30–90 min', cost: 'Under $10', icon: 'albums-outline', tags: ['creative', 'indoor', 'memories'], indoor: true, group: false, instructions: ['Choose one memory or tiny theme.', 'Arrange photos and paper before gluing.', 'Add a date and a few honest words.'] }),
  makeHobby({ id: 'altoid-tins', name: 'DIY Altoid tins', reason: 'Turn a small empty tin into a useful little kit or keepsake box.', difficulty: 'Easy', time: '30–60 min', cost: 'Under $10', icon: 'cube-outline', tags: ['creative', 'indoor', 'making'], indoor: true, group: false, instructions: ['Clean and dry the tin completely.', 'Measure and cut paper or fabric for the lid and base.', 'Glue the pieces down and fill the tin with tiny useful things.'] }),
  makeHobby({ id: 'diy-stickers', name: 'DIY stickers', reason: 'Draw a small collection of stickers with your own colors and tiny ideas.', difficulty: 'Easy', time: '30–60 min', cost: 'Under $10', icon: 'pricetag-outline', tags: ['creative', 'indoor', 'making'], indoor: true, group: false, instructions: ['Draw simple designs on sticker paper.', 'Cut around each design with a small border.', 'Add clear tape or laminate, then peel and stick.'] }),
  makeHobby({ id: 'tanning', name: 'Tanning safely', reason: 'Enjoy a sunny outdoor reset while protecting your skin and staying hydrated.', difficulty: 'Easy', time: '20–45 min', cost: 'Free', icon: 'sunny-outline', tags: ['outdoor', 'self-care', 'wellness'], indoor: false, group: false, instructions: ['Apply broad-spectrum SPF 30+ before going outside.', 'Use shade, a hat, water, and short timed breaks.', 'Reapply sunscreen as directed and stop if your skin feels hot or irritated.'] }),
  makeHobby({ id: 'diy-body-scrub', name: 'DIY body scrub', reason: 'Mix a simple scrub from gentle ingredients for a small self-care ritual.', difficulty: 'Easy', time: '15–30 min', cost: 'Under $10', icon: 'flask-outline', tags: ['self-care', 'indoor', 'making'], indoor: true, group: false, instructions: ['Mix two parts sugar with one part oil in a clean bowl.', 'Add a tiny amount of optional gentle scent.', 'Patch-test first, massage lightly on damp skin, rinse, and store sealed.'] }),
  makeHobby({ id: 'self-care-reset', name: 'Self-care reset', reason: 'Create a gentle pause with hydration, skincare, and one thing that helps you feel cared for.', difficulty: 'Easy', time: '20–45 min', cost: 'Free', icon: 'heart-outline', tags: ['self-care', 'indoor', 'wellness'], indoor: true, group: false, instructions: ['Put on comfortable clothes and drink some water.', 'Choose one simple care step, such as moisturizer or a face mask.', 'Finish with a calming activity and no pressure to be productive.'] }),
  makeHobby({ id: 'reading', name: 'Reading', reason: 'Settle into a good book and let a few quiet pages change the pace of your day.', difficulty: 'Easy', time: '20–60 min', cost: 'Free', icon: 'book-outline', tags: ['indoor', 'calm', 'learning'], indoor: true, group: false, instructions: ['Choose a book that fits your mood.', 'Read for ten pages or a short timer.', 'Mark one line or idea you want to remember.'] }),
  makeHobby({ id: 'gym-workout', name: 'Gym workout', reason: 'Move through a simple strength or cardio session at a pace that feels sustainable.', difficulty: 'Medium', time: '30–60 min', cost: 'Varies', icon: 'barbell-outline', tags: ['movement', 'wellness', 'indoor'], indoor: true, group: false, instructions: ['Warm up gently for five minutes.', 'Choose two or three familiar exercises and rest between sets.', 'Cool down, drink water, and stop if something hurts.'] }),
  makeHobby({ id: 'yoga', name: 'Yoga', reason: 'Use steady movement and breathing to make a little more space in your body and mind.', difficulty: 'Easy', time: '20–45 min', cost: 'Free', icon: 'body-outline', tags: ['movement', 'calm', 'wellness'], indoor: true, group: false, instructions: ['Set up a safe, comfortable surface.', 'Move slowly through familiar poses and easy breaths.', 'Rest in a comfortable position before finishing.'] }),
  makeHobby({ id: 'journaling', name: 'Journaling', reason: 'Put a few honest thoughts on paper and make room for what is on your mind.', difficulty: 'Easy', time: '10–30 min', cost: 'Free', icon: 'journal-outline', tags: ['indoor', 'calm', 'reflection'], indoor: true, group: false, instructions: ['Write the date and one sentence about how you feel.', 'Keep writing without editing for five minutes.', 'Underline one thought you want to carry forward.'] }),
  makeHobby({ id: 'diy-pillows', name: 'DIY pillows', reason: 'Sew or decorate a soft pillow that makes your space feel more like you.', difficulty: 'Medium', time: '60–120 min', cost: 'Under $20', icon: 'bed-outline', tags: ['creative', 'indoor', 'making'], indoor: true, group: false, instructions: ['Choose fabric and cut two matching pieces.', 'Sew three sides, leaving an opening for stuffing.', 'Turn it right-side out, fill it, and close the opening.'] }),
  makeHobby({ id: 'felt-name-flags', name: 'Felt name flags', reason: 'Make a sweet personalized flag with felt letters, trim, and a little color.', difficulty: 'Easy', time: '45–90 min', cost: 'Under $10', icon: 'flag-outline', tags: ['creative', 'indoor', 'making'], indoor: true, group: false, instructions: ['Cut a felt flag shape and plan the letters.', 'Cut or trace the name onto felt.', 'Glue the letters and trim in place, then add ribbon to hang it.'] }),
  makeHobby({ id: 'painted-picture-frames', name: 'Painted picture frames', reason: 'Give an ordinary frame a cheerful painted pattern for a favorite memory.', difficulty: 'Easy', time: '30–60 min', cost: 'Under $10', icon: 'images-outline', tags: ['creative', 'indoor', 'painting'], indoor: true, group: false, instructions: ['Clean and lightly prep the frame.', 'Paint a simple pattern in thin layers.', 'Let it dry fully before adding a photo or optional sealant.'] }),
  makeHobby({ id: 'diy-bookmarks', name: 'DIY bookmarks', reason: 'Create a tiny paper keepsake to make your next reading session feel special.', difficulty: 'Easy', time: '20–45 min', cost: 'Under $10', icon: 'bookmark-outline', tags: ['creative', 'indoor', 'reading'], indoor: true, group: false, instructions: ['Cut thick paper into a bookmark shape.', 'Add colors, words, or a simple border.', 'Punch a hole and tie on ribbon or yarn.'] }),
  makeHobby({ id: 'paper-squishies', name: 'Paper squishies', reason: 'Make a soft-looking paper character or treat with your own colors and details.', difficulty: 'Easy', time: '30–60 min', cost: 'Under $10', icon: 'happy-outline', tags: ['creative', 'indoor', 'making'], indoor: true, group: false, instructions: ['Draw two matching sides of a simple shape.', 'Color them, cut them out, and tape around the edge.', 'Leave a small opening, add soft stuffing, then seal it.'] }),
  makeHobby({ id: 'decorative-bulletin-boards', name: 'Decorative bulletin boards', reason: 'Turn a board into a visual wall of memories, notes, and little reminders.', difficulty: 'Easy', time: '30–60 min', cost: 'Under $20', icon: 'grid-outline', tags: ['creative', 'indoor', 'home'], indoor: true, group: false, instructions: ['Choose a small theme or color palette.', 'Arrange photos, notes, and trim before pinning.', 'Secure everything and leave a little empty space for new memories.'] }),
   makeHobby({ id: 'piano', name: 'Piano', reason: 'Learn a small melody or practice a familiar song at an easy, comfortable pace.', difficulty: 'Easy', time: '20–45 min', cost: 'Free', icon: 'musical-notes-outline', tags: ['music', 'indoor', 'learning'], indoor: true, group: false }),
   makeHobby({ id: 'chess', name: 'Chess', reason: 'Play a thoughtful game or practice one opening without needing to rush.', difficulty: 'Medium', time: '30–60 min', cost: 'Free', icon: 'grid-outline', tags: ['learning', 'indoor', 'curious'], indoor: true, group: false }),
   makeHobby({ id: 'mini-vlogging', name: 'Mini vlogging', reason: 'Capture a tiny day-in-the-life story with a few clips and no pressure to post it.', difficulty: 'Easy', time: '20–45 min', cost: 'Free', icon: 'videocam-outline', tags: ['creative', 'indoor', 'outdoor'], indoor: true, group: false }),
   makeHobby({ id: 'write-a-story', name: 'Write a story', reason: 'Turn one character, place, or “what if?” into a short scene you can keep.', difficulty: 'Easy', time: '30–60 min', cost: 'Free', icon: 'book-outline', tags: ['creative', 'indoor', 'writing'], indoor: true, group: false }),
   makeHobby({ id: 'donate-items', name: 'Donate a few things', reason: 'Clear a little space by passing on clean, useful things someone else can enjoy.', difficulty: 'Easy', time: '30–60 min', cost: 'Free', icon: 'heart-outline', tags: ['practical', 'indoor', 'community'], indoor: true, group: false }),
   makeHobby({ id: 'organize-drawers', name: 'Organize a drawer', reason: 'Make one drawer easier to use by keeping what helps and letting go of the rest.', difficulty: 'Easy', time: '20–45 min', cost: 'Free', icon: 'file-tray-stacked-outline', tags: ['practical', 'indoor', 'home'], indoor: true, group: false }),
   makeHobby({ id: 'overnight-oats', name: 'Try overnight oats recipes', reason: 'Prepare a make-ahead breakfast with oats, yogurt, fruit, and your favorite toppings.', difficulty: 'Easy', time: '15–30 min', cost: 'Under $10', icon: 'restaurant-outline', tags: ['cooking', 'indoor', 'practical'], indoor: true, group: false }),
   makeHobby({ id: 'room-posters', name: 'Make posters for your room', reason: 'Create bright wall art with words, shapes, and colors that make your space feel like you.', difficulty: 'Easy', time: '30–60 min', cost: 'Under $10', icon: 'images-outline', tags: ['creative', 'indoor', 'home'], indoor: true, group: false }),
   makeHobby({ id: 'fan-painting', name: 'Paint a paper fan', reason: 'Turn a simple paper fan into a colorful hand-painted piece with playful patterns.', difficulty: 'Easy', time: '30–60 min', cost: 'Under $10', icon: 'color-palette-outline', tags: ['creative', 'indoor', 'making'], indoor: true, group: false }),
   makeHobby({ id: 'colouring', name: 'Colouring', reason: 'Slow down with a page of colors and let the small details hold your attention.', difficulty: 'Easy', time: '20–60 min', cost: 'Under $10', icon: 'color-palette-outline', tags: ['creative', 'indoor', 'calm'], indoor: true, group: false }),
   makeHobby({ id: 'calendar-making', name: 'Calendar making', reason: 'Design a useful, cheerful calendar that helps your next month feel more visible.', difficulty: 'Easy', time: '30–60 min', cost: 'Under $10', icon: 'calendar-outline', tags: ['creative', 'indoor', 'practical'], indoor: true, group: false }),
   makeHobby({ id: 'knitting', name: 'Knitting', reason: 'Practice a few calm rows and let the rhythm of the stitches do the work.', difficulty: 'Medium', time: '30–90 min', cost: 'Under $20', icon: 'hand-left-outline', tags: ['creative', 'indoor', 'calm'], indoor: true, group: false }),
   makeHobby({ id: 'sewing', name: 'Sewing', reason: 'Make or mend one small thing with fabric, thread, and a steady pace.', difficulty: 'Medium', time: '45–90 min', cost: 'Under $20', icon: 'cut-outline', tags: ['creative', 'indoor', 'making'], indoor: true, group: false }),
   makeHobby({ id: 'calligraphy', name: 'Calligraphy', reason: 'Practice beautiful letters slowly, focusing on pressure, spacing, and consistency.', difficulty: 'Easy', time: '20–45 min', cost: 'Under $10', icon: 'create-outline', tags: ['creative', 'indoor', 'calm'], indoor: true, group: false }),
   makeHobby({ id: 'berry-picking', name: 'Berry picking', reason: 'Spend a sunny hour gathering ripe berries from a safe, known farm or picking spot.', difficulty: 'Easy', time: '60–120 min', cost: 'Under $20', icon: 'nutrition-outline', tags: ['outdoor', 'nature', 'food', 'social'], indoor: false, group: true }),
   makeHobby({ id: 'rock-climbing', name: 'Rock climbing', reason: 'Try a beginner route at a supervised climbing gym and build confidence one hold at a time.', difficulty: 'Medium', time: '60–120 min', cost: 'Under $40', icon: 'trending-up-outline', tags: ['movement', 'indoor', 'social', 'learning'], indoor: true, group: true }),
   makeHobby({ id: 'design-clothing', name: 'Design clothing', reason: 'Sketch outfits, experiment with shapes, and turn a clothing idea into a small collection.', difficulty: 'Easy', time: '30–90 min', cost: 'Free', icon: 'shirt-outline', tags: ['creative', 'indoor', 'fashion'], indoor: true, group: false }),
   makeHobby({ id: 'first-aid-kit', name: 'Learn first aid and make a kit', reason: 'Build practical confidence with a recognized lesson and an organized household first-aid kit.', difficulty: 'Medium', time: '45–90 min', cost: 'Under $20', icon: 'medkit-outline', tags: ['learning', 'practical', 'indoor'], indoor: true, group: false }),
   makeHobby({ id: 'colour-by-number', name: 'Colour by number', reason: 'Follow a numbered palette through a detailed page and enjoy a calm, guided finish.', difficulty: 'Easy', time: '30–90 min', cost: 'Under $20', icon: 'color-palette-outline', tags: ['creative', 'indoor', 'calm'], indoor: true, group: false }),
   makeHobby({ id: 'time-capsule', name: 'Make a time capsule', reason: 'Collect a few safe, meaningful pieces of today and choose a future date to open them.', difficulty: 'Easy', time: '30–60 min', cost: 'Under $10', icon: 'archive-outline', tags: ['creative', 'indoor', 'memories'], indoor: true, group: false }),
   makeHobby({ id: 'crosswords', name: 'Crosswords', reason: 'Settle into a word puzzle and let one clue at a time become a satisfying little challenge.', difficulty: 'Medium', time: '20–60 min', cost: 'Under $10', icon: 'newspaper-outline', tags: ['learning', 'indoor', 'calm'], indoor: true, group: false }),
   makeHobby({ id: 'rock-painting', name: 'Rock painting', reason: 'Turn a smooth stone into a tiny painted character, pattern, or kind message.', difficulty: 'Easy', time: '30–60 min', cost: 'Under $10', icon: 'color-palette-outline', tags: ['creative', 'indoor', 'making'], indoor: true, group: false }),
   makeHobby({ id: 'tie-dye', name: 'Tie-dye', reason: 'Give a cotton item a bright, one-of-a-kind pattern with folds, bands, and color.', difficulty: 'Medium', time: '60–90 min', cost: 'Under $20', icon: 'shirt-outline', tags: ['creative', 'indoor', 'making'], indoor: true, group: false }),
   makeHobby({ id: 'spring-flower-crowns', name: 'Flower crowns', reason: 'Make a soft spring crown from flowers or greenery and wear it for a little celebration.', difficulty: 'Medium', time: '45–90 min', cost: 'Under $20', icon: 'flower-outline', tags: ['creative', 'outdoor', 'making', 'spring'], indoor: false, group: true, seasons: ['spring'], availability: springAvailability }),
   makeHobby({ id: 'spring-felt-crowns', name: 'Felt crowns', reason: 'Cut and decorate a colorful felt crown that feels playful and completely yours.', difficulty: 'Easy', time: '30–60 min', cost: 'Under $10', icon: 'ribbon-outline', tags: ['creative', 'indoor', 'making', 'spring'], indoor: true, group: false, seasons: ['spring'], availability: springAvailability }),
   makeHobby({ id: 'spring-paint-flower-pots', name: 'Painting flower pots', reason: 'Give a simple pot a cheerful pattern before filling it with something that can grow.', difficulty: 'Easy', time: '30–60 min', cost: 'Under $10', icon: 'color-palette-outline', tags: ['creative', 'outdoor', 'making', 'spring'], indoor: false, group: false, seasons: ['spring'], availability: springAvailability }),
   makeHobby({ id: 'spring-flower-pressing', name: 'Flower pressing', reason: 'Save the shape and color of spring flowers for a card, page, or tiny keepsake.', difficulty: 'Easy', time: '30–45 min', cost: 'Free', icon: 'leaf-outline', tags: ['creative', 'calm', 'nature', 'spring'], indoor: true, group: false, seasons: ['spring'], availability: springAvailability }),
   makeHobby({ id: 'spring-picnic', name: 'Spring picnic', reason: 'Pack a few favorite foods and enjoy a fresh-air meal while the days feel new again.', difficulty: 'Easy', time: '60–90 min', cost: 'Under $20', icon: 'basket-outline', tags: ['outdoor', 'social', 'food', 'spring'], indoor: false, group: true, seasons: ['spring'], availability: springAvailability }),
   makeHobby({ id: 'easter-egg-hunt', name: 'Easter egg hunt', reason: 'Hide a few treats or notes and make a cheerful hunt for friends or family.', difficulty: 'Easy', time: '30–60 min', cost: 'Under $20', icon: 'egg-outline', tags: ['outdoor', 'social', 'spring'], indoor: false, group: true, seasons: ['spring'], availability: easterAvailability }),
   makeHobby({ id: 'shell-flower-cross', name: 'Shell or flower cross', reason: 'Arrange shells or pressed flowers into a small cross-shaped keepsake.', difficulty: 'Medium', time: '45–90 min', cost: 'Under $20', icon: 'add-outline', tags: ['creative', 'calm', 'making', 'spring'], indoor: true, group: false, seasons: ['spring'], availability: springAvailability }),
   makeHobby({ id: 'spring-nature-walk', name: 'Spring nature walk', reason: 'Take a gentle walk and notice the small signs that the season is changing.', difficulty: 'Easy', time: '30–60 min', cost: 'Free', icon: 'walk-outline', tags: ['nature', 'outdoor', 'calm', 'spring'], indoor: false, group: false, seasons: ['spring'], availability: springAvailability }),
   makeHobby({ id: 'summer-homemade-ice-cream', name: 'Make homemade ice cream', reason: 'Make a cool, creamy treat with a favorite flavor and a handful of fun mix-ins.', difficulty: 'Easy', time: '60–90 min', cost: 'Under $15', icon: 'restaurant-outline', tags: ['creative', 'food', 'indoor', 'making', 'social', 'summer'], indoor: true, group: true, seasons: ['summer'], availability: summerAvailability }),
   makeHobby({ id: 'summer-beach-sunset-picnic', name: 'Have a beach sunset picnic', reason: 'Pack a simple meal and watch the sky change color from a safe spot by the water.', difficulty: 'Easy', time: '90 min', cost: 'Under $20', icon: 'basket-outline', tags: ['outdoor', 'social', 'food', 'summer'], indoor: false, group: true, seasons: ['summer'], availability: summerAvailability }),
   makeHobby({ id: 'summer-snorkel-in-the-ocean', name: 'Snorkel in the ocean', reason: 'Explore the shallows with a buddy, well-fitting gear, and plenty of time to notice what is around you.', difficulty: 'Medium', time: '60–90 min', cost: 'Varies', icon: 'water-outline', tags: ['outdoor', 'nature', 'movement', 'summer'], indoor: false, group: true, seasons: ['summer'], availability: summerAvailability }),
   makeHobby({ id: 'summer-scrapbook', name: 'Summer scrapbook', reason: 'Turn photos, paper scraps, and tiny memories from the season into one colorful page.', difficulty: 'Easy', time: '45–90 min', cost: 'Under $15', icon: 'albums-outline', tags: ['creative', 'indoor', 'making', 'memories', 'summer'], indoor: true, group: false, seasons: ['summer'], availability: summerAvailability }),
   makeHobby({ id: 'summer-beach-day-bring-food', name: 'Have a beach day and bring food', reason: 'Plan an easy beach day with shade, water, food, and plenty of time to relax.', difficulty: 'Easy', time: '2+ hours', cost: 'Under $20', icon: 'sunny-outline', tags: ['outdoor', 'social', 'food', 'summer'], indoor: false, group: true, seasons: ['summer'], availability: summerAvailability }),
   makeHobby({ id: 'summer-string-anklets-bracelets', name: 'Make string anklets and bracelets', reason: 'Knot colorful thread into small wearable reminders of sunny days.', difficulty: 'Easy', time: '30–60 min', cost: 'Under $10', icon: 'color-palette-outline', tags: ['creative', 'indoor', 'making', 'summer'], indoor: true, group: false, seasons: ['summer'], availability: summerAvailability }),
   makeHobby({ id: 'summer-shell-jewellery-organizer', name: 'Make shell jewellery organizer', reason: 'Arrange clean shells into a pretty little place for rings, earrings, or favorite pieces.', difficulty: 'Medium', time: '60–90 min', cost: 'Under $20', icon: 'sparkles-outline', tags: ['creative', 'indoor', 'making', 'summer'], indoor: true, group: false, seasons: ['summer'], availability: summerAvailability }),
   makeHobby({ id: 'summer-shell-animals', name: 'Make shell animals', reason: 'Build tiny shell creatures with simple shapes, painted details, and a little imagination.', difficulty: 'Easy', time: '45–60 min', cost: 'Under $15', icon: 'paw-outline', tags: ['creative', 'indoor', 'making', 'summer'], indoor: true, group: false, seasons: ['summer'], availability: summerAvailability }),
   makeHobby({ id: 'summer-shell-candles', name: 'Make shell candles', reason: 'Pour soft candle wax into shells for a small glowing summer decoration.', difficulty: 'Medium', time: '60–90 min', cost: 'Under $20', icon: 'flame-outline', tags: ['creative', 'indoor', 'making', 'summer'], indoor: true, group: false, seasons: ['summer'], availability: summerAvailability }),
    makeHobby({ id: 'autumn-carve-pumpkins', name: 'Carve pumpkins', reason: 'Turn a sturdy pumpkin into a glowing fall decoration with a simple, cheerful design.', difficulty: 'Medium', time: '45–90 min', cost: 'Under $20', icon: 'happy-outline', tags: ['creative', 'making', 'social', 'fall'], indoor: true, group: true, seasons: ['fall'], availability: autumnAvailability }),
    makeHobby({ id: 'autumn-fall-baking', name: 'Fall baking', reason: 'Choose a warm, spiced recipe and fill the kitchen with a comforting fall scent.', difficulty: 'Easy', time: '60–90 min', cost: 'Under $15', icon: 'restaurant-outline', tags: ['food', 'baking', 'indoor', 'social', 'fall'], indoor: true, group: true, seasons: ['fall'], availability: autumnAvailability }),
    makeHobby({ id: 'autumn-cozy-movie-night', name: 'Cozy movie night', reason: 'Settle in with a favorite film, soft blankets, and an easy snack for a restful evening.', difficulty: 'Easy', time: '2+ hours', cost: 'Free–$15', icon: 'film-outline', tags: ['relaxation', 'indoor', 'social', 'fall'], indoor: true, group: true, seasons: ['fall'], availability: autumnAvailability }),
    makeHobby({ id: 'autumn-fall-scented-candle', name: 'Make a fall scented candle', reason: 'Pour a small candle with a candle-safe scent that makes your space feel warm and seasonal.', difficulty: 'Medium', time: '60–90 min', cost: 'Under $20', icon: 'flame-outline', tags: ['creative', 'indoor', 'making', 'fall'], indoor: true, group: false, seasons: ['fall'], availability: autumnAvailability }),
    makeHobby({ id: 'autumn-spratt-clay-charms', name: 'Make DIY Spratt clay fall charms', reason: 'Shape tiny pumpkins, leaves, and acorns into fall charms you can hang or keep.', difficulty: 'Easy', time: '45–90 min', cost: 'Under $15', icon: 'sparkles-outline', tags: ['creative', 'indoor', 'making', 'fall'], indoor: true, group: false, seasons: ['fall'], availability: autumnAvailability }),
    makeHobby({ id: 'autumn-knit-crochet-pumpkin', name: 'Knit or crochet a pumpkin', reason: 'Stitch a soft little pumpkin for a handmade fall decoration or gift.', difficulty: 'Medium', time: '2+ hours', cost: 'Under $15', icon: 'hand-left-outline', tags: ['creative', 'indoor', 'calm', 'making', 'fall'], indoor: true, group: false, seasons: ['fall'], availability: autumnAvailability }),
    makeHobby({ id: 'autumn-knit-socks', name: 'Knit a pair of socks', reason: 'Work through a cozy pair of socks one careful section at a time.', difficulty: 'Advanced', time: 'Multiple sessions', cost: 'Under $20', icon: 'footsteps-outline', tags: ['creative', 'indoor', 'calm', 'making', 'fall'], indoor: true, group: false, seasons: ['fall'], availability: autumnAvailability }),
    makeHobby({ id: 'autumn-bike-park', name: 'Ride your bike in the park', reason: 'Take an easy ride through the park and enjoy the cooler air and changing leaves.', difficulty: 'Easy', time: '30–60 min', cost: 'Free', icon: 'bicycle-outline', tags: ['movement', 'outdoor', 'nature', 'fall'], indoor: false, group: false, seasons: ['fall'], availability: autumnAvailability }),
    makeHobby({ id: 'autumn-read-under-tree', name: 'Read under a tree', reason: 'Bring a book outside and enjoy a quiet chapter beneath the fall leaves.', difficulty: 'Easy', time: '30–60 min', cost: 'Free', icon: 'book-outline', tags: ['relaxation', 'outdoor', 'calm', 'fall'], indoor: false, group: false, seasons: ['fall'], availability: autumnAvailability }),
    makeHobby({ id: 'autumn-caramelised-apples', name: 'Make caramelised apples', reason: 'Cook tender apple slices with butter, sugar, and cinnamon for a warm fall treat.', difficulty: 'Easy', time: '30–45 min', cost: 'Under $10', icon: 'nutrition-outline', tags: ['food', 'cooking', 'indoor', 'fall'], indoor: true, group: true, seasons: ['fall'], availability: autumnAvailability }),
    makeHobby({ id: 'autumn-pick-apples', name: 'Pick apples', reason: 'Visit a local orchard and gather ripe apples carefully from the open rows.', difficulty: 'Easy', time: '60–120 min', cost: 'Under $20', icon: 'basket-outline', tags: ['nature', 'outdoor', 'food', 'social', 'fall'], indoor: false, group: true, seasons: ['fall'], availability: autumnAvailability }),
    makeHobby({ id: 'autumn-bucket-list', name: 'Make a fall bucket list', reason: 'Choose a small collection of cozy, creative, and outdoor moments to enjoy this season.', difficulty: 'Easy', time: '20–45 min', cost: 'Free', icon: 'checkbox-outline', tags: ['creative', 'planning', 'indoor', 'fall'], indoor: true, group: false, seasons: ['fall'], availability: autumnAvailability }),
    makeHobby({ id: 'autumn-pumpkin-patch', name: 'Go to a pumpkin patch', reason: 'Spend a relaxed hour choosing a pumpkin and enjoying a local fall outing.', difficulty: 'Easy', time: '60–120 min', cost: 'Under $25', icon: 'leaf-outline', tags: ['nature', 'outdoor', 'social', 'fall'], indoor: false, group: true, seasons: ['fall'], availability: autumnAvailability }),
    makeHobby({ id: 'autumn-local-library', name: 'Visit your local library', reason: 'Browse a new shelf, choose a cozy read, and make a calm little library visit.', difficulty: 'Easy', time: '30–60 min', cost: 'Free', icon: 'library-outline', tags: ['learning', 'indoor', 'calm', 'fall'], indoor: true, group: false, seasons: ['fall'], availability: autumnAvailability }),
    makeHobby({ id: 'autumn-cinnamon-pancakes', name: 'Make cinnamon pancakes with roasted apples', reason: 'Make fluffy cinnamon pancakes and spoon warm roasted apples over the top.', difficulty: 'Easy', time: '45–60 min', cost: 'Under $15', icon: 'restaurant-outline', tags: ['food', 'cooking', 'indoor', 'social', 'fall'], indoor: true, group: true, seasons: ['fall'], availability: autumnAvailability }),
    makeHobby({ id: 'autumn-rake-leaves', name: 'Rake leaves in your back yard', reason: 'Tidy the yard in small, satisfying piles and compost or collect the leaves responsibly.', difficulty: 'Easy', time: '30–60 min', cost: 'Free', icon: 'leaf-outline', tags: ['movement', 'outdoor', 'productive', 'fall'], indoor: false, group: false, seasons: ['fall'], availability: autumnAvailability }),
    makeHobby({ id: 'winter-christmas-cookies', name: 'Bake Christmas cookies', reason: 'Bake a tray of buttery Christmas cookies and add a few cheerful decorations.', difficulty: 'Easy', time: '45–60 min', cost: 'Under $15', icon: 'restaurant-outline', tags: ['food', 'baking', 'indoor', 'social', 'christmas'], indoor: true, group: true, seasons: ['christmas'], availability: winterAvailability }),
    makeHobby({ id: 'winter-gingerbread-houses', name: 'Make gingerbread houses', reason: 'Build and decorate a little gingerbread house with sturdy icing and colorful details.', difficulty: 'Medium', time: '2+ hours', cost: 'Under $25', icon: 'home-outline', tags: ['food', 'creative', 'indoor', 'social', 'christmas'], indoor: true, group: true, seasons: ['christmas'], availability: winterAvailability }),
    makeHobby({ id: 'winter-xmas-tree', name: 'Decorate your Xmas tree', reason: 'Add lights and favorite ornaments to make the tree feel warm and personal.', difficulty: 'Easy', time: '60–90 min', cost: 'Free–$30', icon: 'star-outline', tags: ['creative', 'indoor', 'social', 'christmas'], indoor: true, group: true, seasons: ['christmas'], availability: winterAvailability }),
    makeHobby({ id: 'winter-felt-ornaments', name: 'Make DIY felt ornaments', reason: 'Cut and stitch soft little ornaments to hang on the tree or give as gifts.', difficulty: 'Easy', time: '45–90 min', cost: 'Under $15', icon: 'cut-outline', tags: ['creative', 'indoor', 'making', 'christmas'], indoor: true, group: false, seasons: ['christmas'], availability: winterAvailability }),
    makeHobby({ id: 'winter-scented-candle', name: 'Make a winter smelling candle', reason: 'Pour a candle with a candle-safe pine, orange, or spice fragrance.', difficulty: 'Medium', time: '60–90 min', cost: 'Under $20', icon: 'flame-outline', tags: ['creative', 'indoor', 'making', 'christmas'], indoor: true, group: false, seasons: ['christmas'], availability: winterAvailability }),
    makeHobby({ id: 'winter-knit-sweater-scarf', name: 'Knit a sweater or scarf', reason: 'Choose a cozy pattern and build it one calm row at a time.', difficulty: 'Medium', time: 'Multiple sessions', cost: 'Under $30', icon: 'shirt-outline', tags: ['creative', 'indoor', 'calm', 'making', 'christmas'], indoor: true, group: false, seasons: ['christmas'], availability: winterAvailability }),
    makeHobby({ id: 'winter-hot-chocolate', name: 'Drink hot chocolate', reason: 'Whisk real cocoa and chocolate into two warm, creamy mugs.', difficulty: 'Easy', time: '15–20 min', cost: 'Under $10', icon: 'cafe-outline', tags: ['food', 'indoor', 'calm', 'christmas'], indoor: true, group: true, seasons: ['christmas'], availability: winterAvailability }),
    makeHobby({ id: 'winter-christmas-movies', name: 'Watch Christmas movies', reason: 'Plan a comfortable Christmas film night with blankets and an easy snack.', difficulty: 'Easy', time: '2+ hours', cost: 'Free–$15', icon: 'film-outline', tags: ['relaxation', 'indoor', 'social', 'christmas'], indoor: true, group: true, seasons: ['christmas'], availability: winterAvailability }),
    makeHobby({ id: 'winter-play-list', name: 'Make a winter play list', reason: 'Gather cozy, snowy, and bright songs into one focused winter soundtrack.', difficulty: 'Easy', time: '30–60 min', cost: 'Free', icon: 'musical-notes-outline', tags: ['music', 'indoor', 'creative', 'christmas'], indoor: true, group: false, seasons: ['christmas'], availability: winterAvailability }),
    makeHobby({ id: 'winter-starbux-menu', name: 'Try the whole Xmas Starbux menu', reason: 'Share a careful tasting of small seasonal drinks while watching caffeine, allergies, and budget.', difficulty: 'Easy', time: '60–90 min', cost: 'Varies', icon: 'cafe-outline', tags: ['food', 'social', 'indoor', 'christmas'], indoor: true, group: true, seasons: ['christmas'], availability: winterAvailability }),
    makeHobby({ id: 'winter-advent-calander', name: 'Make an advent calander', reason: 'Create 24 small pockets filled with kind notes, tiny activities, or treats.', difficulty: 'Easy', time: '60–120 min', cost: 'Under $20', icon: 'calendar-outline', tags: ['creative', 'indoor', 'making', 'christmas'], indoor: true, group: false, seasons: ['christmas'], availability: winterAvailability }),
    makeHobby({ id: 'winter-secret-santa', name: 'Play Secret Santa', reason: 'Plan a private, budget-friendly gift exchange that feels welcoming to everyone.', difficulty: 'Easy', time: '30–60 min', cost: 'Varies', icon: 'gift-outline', tags: ['social', 'indoor', 'christmas'], indoor: true, group: true, seasons: ['christmas'], availability: winterAvailability }),
    makeHobby({ id: 'winter-snowman', name: 'Make a snowman', reason: 'Build a cheerful snowman in a safe open space with warm waterproof layers.', difficulty: 'Easy', time: '45–90 min', cost: 'Free', icon: 'snow-outline', tags: ['outdoor', 'movement', 'social', 'christmas'], indoor: false, group: true, seasons: ['christmas'], availability: winterAvailability }),
    makeHobby({ id: 'winter-sledding', name: 'Go sledding', reason: 'Ride a purpose-made sled on a clear designated hill with a safe run-out.', difficulty: 'Medium', time: '60–90 min', cost: 'Free–$20', icon: 'trail-sign-outline', tags: ['outdoor', 'movement', 'social', 'christmas'], indoor: false, group: true, seasons: ['christmas'], availability: winterAvailability }),
    makeHobby({ id: 'winter-xmas-market', name: 'Go to a Xmas market', reason: 'Browse lights, warm food, and local stalls at an easy winter pace.', difficulty: 'Easy', time: '60–120 min', cost: 'Varies', icon: 'storefront-outline', tags: ['outdoor', 'social', 'food', 'christmas'], indoor: false, group: true, seasons: ['christmas'], availability: winterAvailability }),
    makeHobby({ id: 'winter-walk', name: 'Go on a winter walk', reason: 'Take a careful walk through the crisp air and notice the quiet winter landscape.', difficulty: 'Easy', time: '30–60 min', cost: 'Free', icon: 'walk-outline', tags: ['outdoor', 'nature', 'calm', 'christmas'], indoor: false, group: false, seasons: ['christmas'], availability: winterAvailability }),
    makeHobby({ id: 'winter-ice-skating', name: 'Go ice skating', reason: 'Practise gentle glides and stops at a staffed rink with proper safety gear.', difficulty: 'Medium', time: '60–90 min', cost: 'Varies', icon: 'snow-outline', tags: ['movement', 'social', 'christmas'], indoor: true, group: true, seasons: ['christmas'], availability: winterAvailability }),
    makeHobby({ id: 'winter-snow-angels', name: 'Make snow angels', reason: 'Sweep your arms and legs through clean soft snow to leave a playful winter shape.', difficulty: 'Easy', time: '15–30 min', cost: 'Free', icon: 'body-outline', tags: ['outdoor', 'movement', 'playful', 'christmas'], indoor: false, group: true, seasons: ['christmas'], availability: winterAvailability }),
];

const curatedActivities: Activity[] = [
  makeActivity({ id: 'make-pizza', name: 'Make pizza from scratch', description: 'Prepare dough, add your favorite toppings, and share a warm meal.', category: 'Cooking', time: '90 min', cost: '$5–15', indoor: true, group: true, icon: 'restaurant-outline', materials: ['Dough', 'Sauce', 'Cheese', 'Toppings'], instructions: ['Prepare the dough and toppings.', 'Build a simple pizza.', 'Bake until golden and bubbling.'] }),
  makeActivity({ id: 'bake-cookies', name: 'Bake chocolate chip cookies', description: 'Make a tray of soft, chocolatey cookies with a little sprinkle of salt.', category: 'Cooking', time: '45–60 min', cost: 'Under $10', indoor: true, group: true, icon: 'restaurant-outline', materials: ['Flour', 'Butter', 'Sugar', 'Chocolate chips'], instructions: ['Mix the dough.', 'Scoop onto a tray.', 'Bake until golden at the edges.'] }),
  makeActivity({ id: 'paint-stripes', name: 'Paint colorful stripes', description: 'Make a bright striped painting with a few colors and no perfect plan.', category: 'Creative', time: '20–45 min', cost: 'Under $10', indoor: true, group: false, icon: 'color-palette-outline', instructions: ['Choose three colors.', 'Paint stripes or simple shapes.', 'Let it dry and give it a name.'] }),
  makeActivity({ id: 'draw-a-face', name: 'Draw an expressive face', description: 'Try a loose portrait with bold hair, features, and a few favorite colors.', category: 'Creative', time: '20–45 min', cost: 'Free', indoor: true, group: false, icon: 'brush-outline', instructions: ['Sketch the face lightly.', 'Add expressive hair and features.', 'Finish with a few confident colors.'] }),
  makeActivity({ id: 'plant-a-garden', name: 'Plant something', description: 'Put one plant into fresh soil and make a tiny garden care plan.', category: 'Outdoors', time: '30–60 min', cost: '$5–20', indoor: false, group: false, icon: 'leaf-outline', instructions: ['Choose a plant and sunny spot.', 'Set it into fresh soil.', 'Water it and note its next care day.'] }),
  makeActivity({ id: 'puzzle-time', name: 'Start a jigsaw puzzle', description: 'Set out a colorful puzzle and build one satisfying section.', category: 'Relax', time: '30–90 min', cost: 'Under $20', indoor: true, group: false, icon: 'grid-outline', instructions: ['Separate edge pieces.', 'Choose one color area.', 'Build a small section before taking a break.'] }),
  makeActivity({ id: 'bedazzle-an-item', name: 'Bedazzle one small item', description: 'Use gems and sparkle to decorate one small item you already own.', category: 'Creative', time: '30–60 min', cost: 'Under $10', indoor: true, group: false, icon: 'sparkles-outline', instructions: ['Choose one small item.', 'Plan a simple gem pattern.', 'Attach the gems carefully.'] }),
  makeActivity({ id: 'sing-a-favorite', name: 'Sing a favorite song', description: 'Warm up gently, then sing a favorite chorus at a comfortable volume.', category: 'Music', time: '15–30 min', cost: 'Free', indoor: true, group: false, icon: 'mic-outline', instructions: ['Take a few easy breaths.', 'Hum through the melody.', 'Sing the chorus for fun.'] }),
  makeActivity({ id: 'guitar-practice', name: 'Practice guitar', description: 'Practice one chord or familiar song in a relaxed session.', category: 'Music', time: '15–30 min', cost: 'Free', indoor: true, group: false, icon: 'musical-notes-outline', instructions: ['Tune if needed.', 'Practice one chord.', 'Play along with a song you enjoy.'] }),
  makeActivity({ id: 'write-a-song', name: 'Write a song', description: 'Turn one honest line into a tiny chorus or verse.', category: 'Music', time: '20–45 min', cost: 'Free', indoor: true, group: false, icon: 'create-outline', instructions: ['Write one honest line.', 'Add a few sensory details.', 'Shape the strongest words into a chorus.'] }),
  makeActivity({ id: 'read-about-birds', name: 'Read about local birds', description: 'Take a guide outside and identify one bird or bird call.', category: 'Nature', time: '20–45 min', cost: 'Free', indoor: false, group: false, icon: 'eye-outline', instructions: ['Choose a quiet spot.', 'Look and listen carefully.', 'Note one bird you recognized.'] }),
  makeActivity({ id: 'make-soap', name: 'Make a small soap', description: 'Pour a beginner-friendly soap mold with a scent you love.', category: 'Making', time: '60–90 min', cost: 'Under $20', indoor: true, group: false, icon: 'water-outline', instructions: ['Choose a melt-and-pour base.', 'Add scent or color.', 'Pour and let it set fully.'] }),
  makeActivity({ id: 'pack-a-picnic', name: 'Pack a picnic', description: 'Turn a simple snack into a slow meal outside.', category: 'Outdoors', time: '60–90 min', cost: 'Under $10', indoor: false, group: true, icon: 'basket-outline', instructions: ['Pack simple food and water.', 'Choose a comfortable spot.', 'Enjoy the first ten minutes without your phone.'] }),
  makeActivity({ id: 'take-a-hike', name: 'Take a scenic hike', description: 'Walk a safe route and enjoy a change of view at your own pace.', category: 'Outdoors', time: '60–120 min', cost: 'Free', indoor: false, group: true, icon: 'walk-outline', instructions: ['Choose a safe route.', 'Bring water and check the weather.', 'Turn back whenever you need to.'] }),
  makeActivity({ id: 'play-paddle', name: 'Play beach paddle', description: 'Start a gentle paddle game with a friend in an open space.', category: 'Movement', time: '30–60 min', cost: 'Under $20', indoor: false, group: true, icon: 'football-outline', instructions: ['Choose an open safe space.', 'Start with gentle taps.', 'Keep it playful.'] }),
  makeActivity({ id: 'visit-market', name: 'Visit a farmers market', description: 'Browse local produce, flowers, and small finds at a relaxed pace.', category: 'Outdoors', time: '30–60 min', cost: 'Under $20', indoor: false, group: true, icon: 'cart-outline', instructions: ['Bring a reusable bag.', 'Choose one new thing to try.', 'Take a slow lap before buying.'] }),
  makeActivity({ id: 'thrift-one-thing', name: 'Thrift one thing', description: 'Look for one useful secondhand find with a small budget.', category: 'Social', time: '60–90 min', cost: 'Under $20', indoor: false, group: true, icon: 'shirt-outline', instructions: ['Set a budget.', 'Choose one item to look for.', 'Leave it behind if it is not a clear yes.'] }),
  makeActivity({ id: 'bake-cinnamon-rolls', name: 'Bake cinnamon rolls', description: 'Make soft cinnamon rolls and enjoy them warm from the oven.', category: 'Cooking', time: '90 min', cost: 'Under $10', indoor: true, group: true, icon: 'restaurant-outline', instructions: ['Prepare the dough.', 'Roll with cinnamon and sugar.', 'Bake until golden.'] }),
  makeActivity({ id: 'style-a-corner', name: 'Style one room corner', description: 'Make one little corner of your space feel warm and personal.', category: 'Home', time: '30–60 min', cost: 'Free', indoor: true, group: false, icon: 'home-outline', instructions: ['Choose one corner.', 'Move only what helps.', 'Add one cozy detail and stop.'] }),
  makeActivity({ id: 'try-a-makeup-look', name: 'Try a makeup look', description: 'Experiment with one soft color or technique just for yourself.', category: 'Self-care', time: '20–45 min', cost: 'Free', indoor: true, group: false, icon: 'color-palette-outline', instructions: ['Choose one feature.', 'Try one gentle change.', 'Remove everything comfortably afterward.'] }),
  makeActivity({ id: 'slow-nail-care', name: 'Do slow nail care', description: 'Give yourself a calm manicure with a color you already enjoy.', category: 'Self-care', time: '30–45 min', cost: 'Under $10', indoor: true, group: false, icon: 'hand-left-outline', instructions: ['Shape and clean your nails.', 'Apply a base and one color.', 'Let them dry fully.'] }),
  makeActivity({ id: 'make-slime', name: 'Make slime', description: 'Mix a glossy, stretchy sensory project with a kid-safe recipe or kit.', category: 'Making', time: '20–45 min', cost: 'Under $10', indoor: true, group: false, icon: 'beaker-outline', instructions: ['Use a kid-safe recipe or kit.', 'Mix slowly until it comes together.', 'Store it sealed.'] }),
  makeActivity({ id: 'make-a-scrapbook-page', name: 'Make a scrapbook page', description: 'Build one memory page from photos, paper scraps, and a few words.', category: 'Creative', time: '30–90 min', cost: 'Under $10', indoor: true, group: false, icon: 'albums-outline', instructions: ['Choose one memory or theme.', 'Arrange photos and paper first.', 'Glue everything down and add the date.'] }),
  makeActivity({ id: 'decorate-an-altoid-tin', name: 'Decorate an Altoid tin', description: 'Make a tiny keepsake or emergency kit from a clean empty tin.', category: 'Making', time: '30–60 min', cost: 'Under $10', indoor: true, group: false, icon: 'cube-outline', instructions: ['Clean and dry the tin.', 'Measure, cut, and glue paper or fabric.', 'Fill it with a few tiny useful things.'] }),
  makeActivity({ id: 'make-diy-stickers', name: 'Make DIY stickers', description: 'Draw a mini sticker sheet, cut it out, and add your own little details.', category: 'Creative', time: '30–60 min', cost: 'Under $10', indoor: true, group: false, icon: 'pricetag-outline', instructions: ['Draw designs on sticker paper.', 'Cut around each design.', 'Cover with clear tape or laminate, then peel and stick.'] }),
  makeActivity({ id: 'sunny-self-care', name: 'Have a safe sunny reset', description: 'Spend a short time outside with sunscreen, shade, water, and a hat nearby.', category: 'Wellness', time: '20–45 min', cost: 'Free', indoor: false, group: false, icon: 'sunny-outline', instructions: ['Apply broad-spectrum SPF 30+.', 'Set a short timer and stay near shade.', 'Drink water, reapply as directed, and stop if your skin feels irritated.'] }),
  makeActivity({ id: 'mix-body-scrub', name: 'Mix a body scrub', description: 'Make a simple sugar-and-oil scrub for a gentle at-home ritual.', category: 'Self-care', time: '15–30 min', cost: 'Under $10', indoor: true, group: false, icon: 'flask-outline', instructions: ['Mix two parts sugar with one part oil.', 'Patch-test before use and massage lightly on damp skin.', 'Rinse, moisturize, and store the rest in a clean sealed jar.'] }),
  makeActivity({ id: 'self-care-pause', name: 'Take a self-care pause', description: 'Slow down with water, skincare, comfortable clothes, and one calming choice.', category: 'Self-care', time: '20–45 min', cost: 'Free', indoor: true, group: false, icon: 'heart-outline', instructions: ['Drink water and get comfortable.', 'Choose one simple care step.', 'Finish with something calming and unhurried.'] }),
  makeActivity({ id: 'read-a-chapter', name: 'Read a chapter', description: 'Make a cozy reading space and spend a few quiet pages with a book.', category: 'Relax', time: '20–60 min', cost: 'Free', indoor: true, group: false, icon: 'book-outline', instructions: ['Choose a book that fits your mood.', 'Read ten pages or set a short timer.', 'Mark one line or idea to remember.'] }),
  makeActivity({ id: 'gym-session', name: 'Do a gym session', description: 'Warm up, complete a few familiar exercises, and leave time to cool down.', category: 'Movement', time: '30–60 min', cost: 'Varies', indoor: true, group: false, icon: 'barbell-outline', instructions: ['Warm up gently for five minutes.', 'Choose two or three familiar exercises with rests.', 'Cool down, drink water, and stop if something hurts.'] }),
  makeActivity({ id: 'yoga-flow', name: 'Try a yoga flow', description: 'Move slowly through comfortable poses and steady breathing.', category: 'Movement', time: '20–45 min', cost: 'Free', indoor: true, group: false, icon: 'body-outline', instructions: ['Use a safe, comfortable surface.', 'Move slowly through familiar poses.', 'Rest comfortably before finishing.'] }),
  makeActivity({ id: 'journal-a-page', name: 'Journal a page', description: 'Write a few honest lines about what is on your mind today.', category: 'Reflection', time: '10–30 min', cost: 'Free', indoor: true, group: false, icon: 'journal-outline', instructions: ['Write the date and one feeling.', 'Keep writing without editing for five minutes.', 'Underline one thought to carry forward.'] }),
  makeActivity({ id: 'sew-a-pillow', name: 'Sew a DIY pillow', description: 'Make a soft pillow from fabric, stuffing, and a simple three-sided seam.', category: 'Making', time: '60–120 min', cost: 'Under $20', indoor: true, group: false, icon: 'bed-outline', instructions: ['Cut two matching fabric pieces.', 'Sew three sides and leave an opening.', 'Turn, stuff, and close the opening.'] }),
  makeActivity({ id: 'make-a-name-flag', name: 'Make a felt name flag', description: 'Create a personalized felt flag with letters, trim, and ribbon.', category: 'Making', time: '45–90 min', cost: 'Under $10', indoor: true, group: false, icon: 'flag-outline', instructions: ['Cut a flag shape and plan the letters.', 'Cut or trace the name onto felt.', 'Glue the letters and trim, then add ribbon.'] }),
  makeActivity({ id: 'paint-a-picture-frame', name: 'Paint a picture frame', description: 'Give a plain frame a cheerful pattern for a favorite photo.', category: 'Creative', time: '30–60 min', cost: 'Under $10', indoor: true, group: false, icon: 'images-outline', instructions: ['Clean and prep the frame.', 'Paint a simple pattern in thin layers.', 'Let it dry before adding a photo.'] }),
  makeActivity({ id: 'make-a-bookmark', name: 'Make a DIY bookmark', description: 'Decorate a sturdy paper bookmark and finish it with ribbon or yarn.', category: 'Creative', time: '20–45 min', cost: 'Under $10', indoor: true, group: false, icon: 'bookmark-outline', instructions: ['Cut thick paper into a bookmark.', 'Add colors, words, or a border.', 'Punch a hole and tie on ribbon or yarn.'] }),
  makeActivity({ id: 'make-paper-squishies', name: 'Make paper squishies', description: 'Create a colorful paper character or treat, then fill and seal it.', category: 'Making', time: '30–60 min', cost: 'Under $10', indoor: true, group: false, icon: 'happy-outline', instructions: ['Draw two matching sides.', 'Color, cut, and tape around the edge.', 'Add soft stuffing, then seal the opening.'] }),
  makeActivity({ id: 'decorate-a-bulletin-board', name: 'Decorate a bulletin board', description: 'Arrange photos, notes, and trim into a wall display that feels like you.', category: 'Home', time: '30–60 min', cost: 'Under $20', indoor: true, group: false, icon: 'grid-outline', instructions: ['Choose a small theme or color palette.', 'Arrange everything before pinning.', 'Secure it and leave room for new notes.'] }),
   makeActivity({ id: 'play-piano', name: 'Play piano', description: 'Practice a small melody or familiar song on piano or keyboard.', category: 'Music', time: '20–45 min', cost: 'Free', indoor: true, group: false, icon: 'musical-notes-outline' }),
   makeActivity({ id: 'play-chess', name: 'Play chess', description: 'Set up a thoughtful game or practice one chess opening at an easy pace.', category: 'Learning', time: '30–60 min', cost: 'Free', indoor: true, group: false, icon: 'grid-outline' }),
   makeActivity({ id: 'make-a-mini-vlog', name: 'Make a mini vlog', description: 'Capture a few clips that tell a tiny story about your day, just for yourself if you like.', category: 'Creative', time: '20–45 min', cost: 'Free', indoor: true, group: false, icon: 'videocam-outline' }),
   makeActivity({ id: 'write-a-short-story', name: 'Write a short story', description: 'Build a small scene from one character, place, or “what if?” question.', category: 'Creative', time: '30–60 min', cost: 'Free', indoor: true, group: false, icon: 'book-outline' }),
   makeActivity({ id: 'donate-a-few-things', name: 'Donate a few things', description: 'Gather clean, useful items and pass them on to a local charity or community shop.', category: 'Community', time: '30–60 min', cost: 'Free', indoor: true, group: false, icon: 'heart-outline' }),
   makeActivity({ id: 'organize-one-drawer', name: 'Organize one drawer', description: 'Reset one drawer so the things you use are easy to find and reach.', category: 'Home', time: '20–45 min', cost: 'Free', indoor: true, group: false, icon: 'file-tray-stacked-outline' }),
   makeActivity({ id: 'try-overnight-oats', name: 'Try overnight oats recipes', description: 'Prepare a make-ahead breakfast with oats, yogurt, fruit, and your favorite toppings.', category: 'Cooking', time: '15–30 min', cost: 'Under $10', indoor: true, group: false, icon: 'restaurant-outline' }),
   makeActivity({ id: 'make-room-posters', name: 'Make posters for your room', description: 'Create colorful wall art with words, shapes, and colors that feel like you.', category: 'Home', time: '30–60 min', cost: 'Under $10', indoor: true, group: false, icon: 'images-outline' }),
   makeActivity({ id: 'paint-a-paper-fan', name: 'Paint a paper fan', description: 'Turn a simple paper fan into a colorful hand-painted piece with playful patterns.', category: 'Creative', time: '30–60 min', cost: 'Under $10', indoor: true, group: false, icon: 'color-palette-outline' }),
   makeActivity({ id: 'colour-a-page', name: 'Colour a page', description: 'Slow down with a page of colors and let the small details hold your attention.', category: 'Creative', time: '20–60 min', cost: 'Under $10', indoor: true, group: false, icon: 'color-palette-outline' }),
   makeActivity({ id: 'make-a-calendar', name: 'Make a calendar', description: 'Design a useful, cheerful calendar that helps your next month feel more visible.', category: 'Creative', time: '30–60 min', cost: 'Under $10', indoor: true, group: false, icon: 'calendar-outline' }),
   makeActivity({ id: 'knit-a-few-rows', name: 'Knit a few rows', description: 'Practice a calm knitting rhythm and make a few rows of a simple project.', category: 'Making', time: '30–90 min', cost: 'Under $20', indoor: true, group: false, icon: 'hand-left-outline' }),
   makeActivity({ id: 'sew-something-small', name: 'Sew something small', description: 'Make or mend one small thing with fabric, thread, and a steady pace.', category: 'Making', time: '45–90 min', cost: 'Under $20', indoor: true, group: false, icon: 'cut-outline' }),
   makeActivity({ id: 'practice-calligraphy', name: 'Practice calligraphy', description: 'Practice beautiful letters slowly, focusing on pressure, spacing, and consistency.', category: 'Creative', time: '20–45 min', cost: 'Under $10', indoor: true, group: false, icon: 'create-outline' }),
   makeActivity({ id: 'go-berry-picking', name: 'Go berry picking', description: 'Spend a sunny hour gathering ripe berries from a safe, known farm or picking spot.', category: 'Outdoors', time: '60–120 min', cost: 'Under $20', indoor: false, group: true, icon: 'nutrition-outline' }),
   makeActivity({ id: 'try-rock-climbing', name: 'Try rock climbing', description: 'Try a beginner route at a supervised climbing gym and build confidence one hold at a time.', category: 'Movement', time: '60–120 min', cost: 'Under $40', indoor: true, group: true, icon: 'trending-up-outline' }),
   makeActivity({ id: 'design-an-outfit', name: 'Design clothing', description: 'Sketch outfits, experiment with shapes, and turn a clothing idea into a small collection.', category: 'Creative', time: '30–90 min', cost: 'Free', indoor: true, group: false, icon: 'shirt-outline' }),
   makeActivity({ id: 'learn-first-aid-and-make-a-kit', name: 'Learn first aid and make a kit', description: 'Build practical confidence with a recognized lesson and an organized household first-aid kit.', category: 'Learning', time: '45–90 min', cost: 'Under $20', indoor: true, group: false, icon: 'medkit-outline' }),
   makeActivity({ id: 'colour-by-number-page', name: 'Colour by number', description: 'Follow a numbered palette through a detailed page and enjoy a calm, guided finish.', category: 'Creative', time: '30–90 min', cost: 'Under $20', indoor: true, group: false, icon: 'color-palette-outline' }),
   makeActivity({ id: 'make-a-time-capsule', name: 'Make a time capsule', description: 'Collect a few safe, meaningful pieces of today and choose a future date to open them.', category: 'Creative', time: '30–60 min', cost: 'Under $10', indoor: true, group: false, icon: 'archive-outline' }),
   makeActivity({ id: 'do-a-crossword', name: 'Do a crossword', description: 'Settle into a word puzzle and let one clue at a time become a satisfying little challenge.', category: 'Learning', time: '20–60 min', cost: 'Under $10', indoor: true, group: false, icon: 'newspaper-outline' }),
   makeActivity({ id: 'paint-a-rock', name: 'Paint a rock', description: 'Turn a smooth stone into a tiny painted character, pattern, or kind message.', category: 'Creative', time: '30–60 min', cost: 'Under $10', indoor: true, group: false, icon: 'color-palette-outline' }),
   makeActivity({ id: 'tie-dye-an-item', name: 'Tie-dye an item', description: 'Give a cotton item a bright, one-of-a-kind pattern with folds, bands, and color.', category: 'Creative', time: '60–90 min', cost: 'Under $20', indoor: true, group: false, icon: 'shirt-outline' }),
   makeActivity({ id: 'make-flower-crowns', name: 'Flower crowns', description: 'Build a wearable spring crown from flowers or greenery.', category: 'Creative', time: '45–90 min', cost: 'Under $20', indoor: false, group: true, icon: 'flower-outline', seasons: ['spring'], availability: springAvailability }),
   makeActivity({ id: 'make-felt-crowns', name: 'Felt crowns', description: 'Cut, decorate, and join a colorful felt crown.', category: 'Creative', time: '30–60 min', cost: 'Under $10', indoor: true, group: false, icon: 'ribbon-outline', seasons: ['spring'], availability: springAvailability }),
   makeActivity({ id: 'paint-flower-pots', name: 'Painting flower pots', description: 'Paint a cheerful pattern on a pot and leave the drainage hole clear.', category: 'Creative', time: '30–60 min', cost: 'Under $10', indoor: false, group: false, icon: 'color-palette-outline', seasons: ['spring'], availability: springAvailability }),
   makeActivity({ id: 'press-flowers', name: 'Flower pressing', description: 'Press fresh flowers flat so you can keep their colors and shapes.', category: 'Nature', time: '30–45 min', cost: 'Free', indoor: true, group: false, icon: 'leaf-outline', seasons: ['spring'], availability: springAvailability }),
   makeActivity({ id: 'have-a-spring-picnic', name: 'Spring picnic', description: 'Pack a few favorite foods and enjoy an easy meal outside.', category: 'Outdoors', time: '60–90 min', cost: 'Under $20', indoor: false, group: true, icon: 'basket-outline', seasons: ['spring'], availability: springAvailability }),
   makeActivity({ id: 'plan-an-easter-egg-hunt', name: 'Easter egg hunt', description: 'Hide treats, notes, or clues for a cheerful spring hunt.', category: 'Social', time: '30–60 min', cost: 'Under $20', indoor: false, group: true, icon: 'egg-outline', seasons: ['spring'], availability: easterAvailability }),
   makeActivity({ id: 'make-a-shell-flower-cross', name: 'Shell or flower cross', description: 'Arrange shells or pressed flowers into a small cross-shaped keepsake.', category: 'Creative', time: '45–90 min', cost: 'Under $20', indoor: true, group: false, icon: 'add-outline', seasons: ['spring'], availability: springAvailability }),
   makeActivity({ id: 'take-a-spring-nature-walk', name: 'Spring nature walk', description: 'Walk gently and notice the small signs that spring is arriving.', category: 'Outdoors', time: '30–60 min', cost: 'Free', indoor: false, group: false, icon: 'walk-outline', seasons: ['spring'], availability: springAvailability }),
   makeActivity({ id: 'summer-make-homemade-ice-cream', name: 'Make homemade ice cream', description: 'Mix a cool homemade treat with a favorite flavor and a few playful toppings.', category: 'Cooking', time: '60–90 min', cost: 'Under $15', indoor: true, group: true, icon: 'restaurant-outline', seasons: ['summer'], availability: summerAvailability }),
   makeActivity({ id: 'summer-have-a-beach-sunset-picnic', name: 'Have a beach sunset picnic', description: 'Pack simple food and watch the sunset from a safe, comfortable beach spot.', category: 'Outdoors', time: '90 min', cost: 'Under $20', indoor: false, group: true, icon: 'basket-outline', seasons: ['summer'], availability: summerAvailability }),
   makeActivity({ id: 'summer-snorkel-in-the-ocean', name: 'Snorkel in the ocean', description: 'Explore the shallows with a buddy, safe conditions, and well-fitting snorkel gear.', category: 'Nature', time: '60–90 min', cost: 'Varies', indoor: false, group: true, icon: 'water-outline', seasons: ['summer'], availability: summerAvailability }),
   makeActivity({ id: 'summer-scrapbook', name: 'Summer scrapbook', description: 'Make one bright memory page from summer photos, paper scraps, and a few words.', category: 'Creative', time: '45–90 min', cost: 'Under $15', indoor: true, group: false, icon: 'albums-outline', seasons: ['summer'], availability: summerAvailability }),
   makeActivity({ id: 'summer-have-a-beach-day-and-bring-food', name: 'Have a beach day and bring food', description: 'Plan a relaxed beach day with shade, water, food, and a simple pack-out plan.', category: 'Outdoors', time: '2+ hours', cost: 'Under $20', indoor: false, group: true, icon: 'sunny-outline', seasons: ['summer'], availability: summerAvailability }),
   makeActivity({ id: 'summer-make-string-anklets-and-bracelets', name: 'Make string anklets and bracelets', description: 'Knot colorful thread into small wearable keepsakes for sunny days.', category: 'Making', time: '30–60 min', cost: 'Under $10', indoor: true, group: false, icon: 'color-palette-outline', seasons: ['summer'], availability: summerAvailability }),
   makeActivity({ id: 'summer-make-shell-jewellery-organizer', name: 'Make shell jewellery organizer', description: 'Arrange clean shells into a pretty organizer for rings, earrings, or favorite pieces.', category: 'Making', time: '60–90 min', cost: 'Under $20', indoor: true, group: false, icon: 'sparkles-outline', seasons: ['summer'], availability: summerAvailability }),
   makeActivity({ id: 'summer-make-shell-animals', name: 'Make shell animals', description: 'Build tiny shell creatures with simple shapes and painted details.', category: 'Creative', time: '45–60 min', cost: 'Under $15', indoor: true, group: false, icon: 'paw-outline', seasons: ['summer'], availability: summerAvailability }),
   makeActivity({ id: 'summer-make-shell-candles', name: 'Make shell candles', description: 'Pour wax into heat-safe shells for a small, glowing summer decoration.', category: 'Making', time: '60–90 min', cost: 'Under $20', indoor: true, group: false, icon: 'flame-outline', seasons: ['summer'], availability: summerAvailability }),
   makeActivity({ id: 'autumn-carve-pumpkins', name: 'Carve pumpkins', description: 'Make a simple pumpkin design with safe carving tools and a battery light.', category: 'Creative', time: '45–90 min', cost: 'Under $20', indoor: true, group: true, icon: 'happy-outline', seasons: ['fall'], availability: autumnAvailability }),
   makeActivity({ id: 'autumn-fall-baking', name: 'Fall baking', description: 'Choose a warm, spiced recipe and bake one comforting fall treat.', category: 'Cooking', time: '60–90 min', cost: 'Under $15', indoor: true, group: true, icon: 'restaurant-outline', seasons: ['fall'], availability: autumnAvailability }),
   makeActivity({ id: 'autumn-cozy-movie-night', name: 'Cozy movie night', description: 'Set up blankets, an easy snack, and a favorite film for a restful evening.', category: 'Relax', time: '2+ hours', cost: 'Free–$15', indoor: true, group: true, icon: 'film-outline', seasons: ['fall'], availability: autumnAvailability }),
   makeActivity({ id: 'autumn-fall-scented-candle', name: 'Make a fall scented candle', description: 'Pour a small candle using heat-safe supplies and candle-safe fragrance.', category: 'Making', time: '60–90 min', cost: 'Under $20', indoor: true, group: false, icon: 'flame-outline', seasons: ['fall'], availability: autumnAvailability }),
   makeActivity({ id: 'autumn-spratt-clay-charms', name: 'Make DIY Spratt clay fall charms', description: 'Shape little pumpkins, leaves, and acorns into fall charms.', category: 'Creative', time: '45–90 min', cost: 'Under $15', indoor: true, group: false, icon: 'sparkles-outline', seasons: ['fall'], availability: autumnAvailability }),
   makeActivity({ id: 'autumn-knit-crochet-pumpkin', name: 'Knit or crochet a pumpkin', description: 'Stitch and stuff a soft little pumpkin for a handmade decoration.', category: 'Making', time: '2+ hours', cost: 'Under $15', indoor: true, group: false, icon: 'hand-left-outline', seasons: ['fall'], availability: autumnAvailability }),
   makeActivity({ id: 'autumn-knit-socks', name: 'Knit a pair of socks', description: 'Follow a beginner-friendly pattern through a cozy pair of socks.', category: 'Making', time: 'Multiple sessions', cost: 'Under $20', indoor: true, group: false, icon: 'footsteps-outline', seasons: ['fall'], availability: autumnAvailability }),
   makeActivity({ id: 'autumn-bike-park', name: 'Ride your bike in the park', description: 'Take a helmeted ride on permitted park paths and enjoy the changing leaves.', category: 'Movement', time: '30–60 min', cost: 'Free', indoor: false, group: false, icon: 'bicycle-outline', seasons: ['fall'], availability: autumnAvailability }),
   makeActivity({ id: 'autumn-read-under-tree', name: 'Read under a tree', description: 'Bring a book and blanket outside for a quiet fall reading break.', category: 'Relax', time: '30–60 min', cost: 'Free', indoor: false, group: false, icon: 'book-outline', seasons: ['fall'], availability: autumnAvailability }),
   makeActivity({ id: 'autumn-caramelised-apples', name: 'Make caramelised apples', description: 'Cook apple slices slowly with butter, sugar, and cinnamon.', category: 'Cooking', time: '30–45 min', cost: 'Under $10', indoor: true, group: true, icon: 'nutrition-outline', seasons: ['fall'], availability: autumnAvailability }),
   makeActivity({ id: 'autumn-pick-apples', name: 'Pick apples', description: 'Visit an orchard and gather ripe apples from the permitted rows.', category: 'Outdoors', time: '60–120 min', cost: 'Under $20', indoor: false, group: true, icon: 'basket-outline', seasons: ['fall'], availability: autumnAvailability }),
   makeActivity({ id: 'autumn-bucket-list', name: 'Make a fall bucket list', description: 'Choose a short, enjoyable mix of cozy, creative, and outdoor plans.', category: 'Productive', time: '20–45 min', cost: 'Free', indoor: true, group: false, icon: 'checkbox-outline', seasons: ['fall'], availability: autumnAvailability }),
   makeActivity({ id: 'autumn-pumpkin-patch', name: 'Go to a pumpkin patch', description: 'Enjoy a local fall outing and choose a pumpkin you can carry safely.', category: 'Outdoors', time: '60–120 min', cost: 'Under $25', indoor: false, group: true, icon: 'leaf-outline', seasons: ['fall'], availability: autumnAvailability }),
   makeActivity({ id: 'autumn-local-library', name: 'Visit your local library', description: 'Browse a new shelf and choose a cozy read to bring home.', category: 'Learning', time: '30–60 min', cost: 'Free', indoor: true, group: false, icon: 'library-outline', seasons: ['fall'], availability: autumnAvailability }),
   makeActivity({ id: 'autumn-cinnamon-pancakes', name: 'Make cinnamon pancakes with roasted apples', description: 'Cook fluffy cinnamon pancakes and top them with warm roasted apples.', category: 'Cooking', time: '45–60 min', cost: 'Under $15', indoor: true, group: true, icon: 'restaurant-outline', seasons: ['fall'], availability: autumnAvailability }),
   makeActivity({ id: 'autumn-rake-leaves', name: 'Rake leaves in your back yard', description: 'Gather leaves in manageable piles and compost or collect them responsibly.', category: 'Productive', time: '30–60 min', cost: 'Free', indoor: false, group: false, icon: 'leaf-outline', seasons: ['fall'], availability: autumnAvailability }),
   makeActivity({ id: 'winter-christmas-cookies', name: 'Bake Christmas cookies', description: 'Bake a measured butter-cookie recipe with egg and festive decorations.', category: 'Cooking', time: '45–60 min', cost: 'Under $15', indoor: true, group: true, icon: 'restaurant-outline', seasons: ['christmas'], availability: winterAvailability }),
   makeActivity({ id: 'winter-gingerbread-houses', name: 'Make gingerbread houses', description: 'Build a small gingerbread house with thick icing and colorful details.', category: 'Cooking', time: '2+ hours', cost: 'Under $25', indoor: true, group: true, icon: 'home-outline', seasons: ['christmas'], availability: winterAvailability }),
   makeActivity({ id: 'winter-xmas-tree', name: 'Decorate your Xmas tree', description: 'Add tested lights and favorite ornaments to a stable tree.', category: 'Creative', time: '60–90 min', cost: 'Free–$30', indoor: true, group: true, icon: 'star-outline', seasons: ['christmas'], availability: winterAvailability }),
   makeActivity({ id: 'winter-felt-ornaments', name: 'Make DIY felt ornaments', description: 'Cut and stitch soft felt shapes for the tree or gifts.', category: 'Making', time: '45–90 min', cost: 'Under $15', indoor: true, group: false, icon: 'cut-outline', seasons: ['christmas'], availability: winterAvailability }),
   makeActivity({ id: 'winter-scented-candle', name: 'Make a winter smelling candle', description: 'Pour a carefully measured candle-safe winter fragrance.', category: 'Making', time: '60–90 min', cost: 'Under $20', indoor: true, group: false, icon: 'flame-outline', seasons: ['christmas'], availability: winterAvailability }),
   makeActivity({ id: 'winter-knit-sweater-scarf', name: 'Knit a sweater or scarf', description: 'Follow a measured pattern through a cozy winter knit.', category: 'Making', time: 'Multiple sessions', cost: 'Under $30', indoor: true, group: false, icon: 'shirt-outline', seasons: ['christmas'], availability: winterAvailability }),
   makeActivity({ id: 'winter-hot-chocolate', name: 'Drink hot chocolate', description: 'Whisk cocoa and real chocolate into two warm mugs.', category: 'Cooking', time: '15–20 min', cost: 'Under $10', indoor: true, group: true, icon: 'cafe-outline', seasons: ['christmas'], availability: winterAvailability }),
   makeActivity({ id: 'winter-christmas-movies', name: 'Watch Christmas movies', description: 'Set up a comfortable Christmas film night with simple snacks.', category: 'Relax', time: '2+ hours', cost: 'Free–$15', indoor: true, group: true, icon: 'film-outline', seasons: ['christmas'], availability: winterAvailability }),
   makeActivity({ id: 'winter-play-list', name: 'Make a winter play list', description: 'Build a focused soundtrack of cozy and bright winter songs.', category: 'Music', time: '30–60 min', cost: 'Free', indoor: true, group: false, icon: 'musical-notes-outline', seasons: ['christmas'], availability: winterAvailability }),
   makeActivity({ id: 'winter-starbux-menu', name: 'Try the whole Xmas Starbux menu', description: 'Share small seasonal drink tastings while watching caffeine, allergens, and cost.', category: 'Social', time: '60–90 min', cost: 'Varies', indoor: true, group: true, icon: 'cafe-outline', seasons: ['christmas'], availability: winterAvailability }),
   makeActivity({ id: 'winter-advent-calander', name: 'Make an advent calander', description: 'Fill 24 numbered pockets with notes, activities, or small treats.', category: 'Making', time: '60–120 min', cost: 'Under $20', indoor: true, group: false, icon: 'calendar-outline', seasons: ['christmas'], availability: winterAvailability }),
   makeActivity({ id: 'winter-secret-santa', name: 'Play Secret Santa', description: 'Organize an optional private gift exchange with a clear budget.', category: 'Social', time: '30–60 min', cost: 'Varies', indoor: true, group: true, icon: 'gift-outline', seasons: ['christmas'], availability: winterAvailability }),
   makeActivity({ id: 'winter-snowman', name: 'Make a snowman', description: 'Build a snowman in a safe open area while dressed warmly.', category: 'Outdoors', time: '45–90 min', cost: 'Free', indoor: false, group: true, icon: 'snow-outline', seasons: ['christmas'], availability: winterAvailability }),
   makeActivity({ id: 'winter-sledding', name: 'Go sledding', description: 'Use a purpose-made sled on a designated hill with a clear run-out.', category: 'Movement', time: '60–90 min', cost: 'Free–$20', indoor: false, group: true, icon: 'trail-sign-outline', seasons: ['christmas'], availability: winterAvailability }),
   makeActivity({ id: 'winter-xmas-market', name: 'Go to a Xmas market', description: 'Browse a local Christmas market in warm layers and at an easy pace.', category: 'Outdoors', time: '60–120 min', cost: 'Varies', indoor: false, group: true, icon: 'storefront-outline', seasons: ['christmas'], availability: winterAvailability }),
   makeActivity({ id: 'winter-walk', name: 'Go on a winter walk', description: 'Walk a maintained route carefully and enjoy the quiet winter landscape.', category: 'Outdoors', time: '30–60 min', cost: 'Free', indoor: false, group: false, icon: 'walk-outline', seasons: ['christmas'], availability: winterAvailability }),
   makeActivity({ id: 'winter-ice-skating', name: 'Go ice skating', description: 'Practise gentle glides and stops at a staffed rink.', category: 'Movement', time: '60–90 min', cost: 'Varies', indoor: true, group: true, icon: 'snow-outline', seasons: ['christmas'], availability: winterAvailability }),
   makeActivity({ id: 'winter-snow-angels', name: 'Make snow angels', description: 'Make playful angel shapes in clean soft snow with waterproof layers.', category: 'Outdoors', time: '15–30 min', cost: 'Free', indoor: false, group: true, icon: 'body-outline', seasons: ['christmas'], availability: winterAvailability }),
];

type ContextValue = State & {
  loading: boolean; today: string; hobbies: Hobby[]; activities: Activity[]; notificationSupported: boolean;
  addTask: (task: Omit<Task, 'id'>) => string; updateTask: (id: string, task: Partial<Omit<Task, 'id'>>) => void; toggleTask: (id: string) => void; deleteTask: (id: string) => void; duplicateTask: (id: string) => void;
  addProject: (title: string, description: string, subtasks?: string[], icon?: string, details?: Partial<Omit<Project, 'id' | 'title' | 'description' | 'subtasks'>>) => void; updateProject: (id: string, project: Partial<Omit<Project, 'id'>>) => void; deleteProject: (id: string) => void; addSubtask: (projectId: string, title: string) => void; toggleSubtask: (projectId: string, subtaskId: string) => void; deleteSubtask: (projectId: string, subtaskId: string) => void; moveSubtask: (projectId: string, subtaskId: string, direction: 'up' | 'down') => void; linkProjectStepTask: (projectId: string, subtaskId: string, taskId: string) => void;
  addImportantProject: (project: Omit<ImportantProject, 'id' | 'order' | 'createdAt'>) => string; updateImportantProject: (id: string, project: Partial<Omit<ImportantProject, 'id'>>) => void; toggleImportantProject: (id: string) => void; deleteImportantProject: (id: string) => void; moveImportantProject: (id: string, direction: 'up' | 'down') => void;
  addLongTermProject: (project: Pick<LongTermProject, 'title' | 'description' | 'targetDate'>, milestones?: string[]) => string;
  updateLongTermProject: (id: string, project: Partial<Pick<LongTermProject, 'title' | 'description' | 'targetDate' | 'archived' | 'scrapbookEntryId' | 'scrapbookSavedForUserId'>>) => void;
  deleteLongTermProject: (id: string) => void;
  addLongTermEntry: (projectId: string, note: string, date?: string) => void;
  addLongTermMilestone: (projectId: string, title: string) => void;
  toggleLongTermMilestone: (projectId: string, milestoneId: string) => void;
  addJournal: (entry: Omit<JournalEntry, 'id'>) => void; deleteJournal: (id: string) => void; toggleBucket: (id: string) => void; addBucket: (title: string) => void; deleteBucket: (id: string) => void; saveHobby: (id: string) => void; setDisplayName: (name: string) => void; setTheme: (theme: string) => void; setCustomPalette: (palette: CustomPalette) => void;
  addRoutine: (name: string, wakeTime: string) => string; updateRoutine: (id: string, routine: Partial<Omit<Routine, 'id'>>) => void; deleteRoutine: (id: string) => void; addRoutineStep: (routineId: string, title: string, minutes: number, time?: string) => void; toggleRoutineStep: (routineId: string, stepId: string) => void; setFocusSettings: (settings: Partial<FocusSettings>) => void;
  requestNotificationPermission: () => Promise<boolean>; scheduleTaskReminder: (task: Task) => Promise<boolean>; cancelTaskReminder: (task: Task) => Promise<void>; scheduleRoutineReminder: (routine: Routine) => Promise<boolean>; cancelRoutineReminder: (routine: Routine) => Promise<void>;
  completeOnboarding: (ids: string[]) => void; updateActivityChoices: (ids: string[]) => void; updateRecommendationAnswers: (answers: RecommendationAnswers) => void; addGeneratedIdeas: (hobbies: Hobby[], activities: Activity[]) => void;
  generateCrazyDay: (date: string, answers?: CrazyDayAnswers) => Activity[];
};
const Ctx = createContext<ContextValue | null>(null);
const id = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const setProjectStepCompletion = (projects: Project[], taskId: string, completed: boolean): Project[] => projects.map((project): Project => {
  const matched = project.subtasks.some(step => step.taskId === taskId);
  if (!matched) return project;
  const subtasks = project.subtasks.map(step => step.taskId === taskId ? { ...step, completed } : step);
  const allDone = subtasks.length > 0 && subtasks.every(step => step.completed);
  const status: ProjectStatus = project.status === 'archived' ? 'archived' : (allDone ? 'completed' : project.status === 'completed' && !completed ? 'active' : project.status ?? 'active');
  return { ...project, subtasks, status };
});

function notificationTrigger(date: string, time: string | undefined, repeat: Task['repeat']): Notifications.NotificationTriggerInput | null {
  if (!time || time === 'Anytime' || !/^\d{1,2}:\d{2}$/.test(time)) return null;
  const [hours, minutes] = time.split(':').map(Number);
  if (repeat === 'daily') return { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: hours, minute: minutes };
  if (repeat === 'weekly') {
    const weekday = new Date(`${date}T12:00:00`).getDay() + 1;
    return { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday, hour: hours, minute: minutes };
  }
  if (repeat === 'monthly') {
    const day = new Date(`${date}T12:00:00`).getDate();
    return { type: Notifications.SchedulableTriggerInputTypes.MONTHLY, day, hour: hours, minute: minutes };
  }
  const target = new Date(`${date}T${time}:00`);
  return target.getTime() > Date.now() ? { type: Notifications.SchedulableTriggerInputTypes.DATE, date: target } : null;
}

export function DillyDoProvider({ children }: { children: ReactNode }) {
  const currentLocalDate = useCurrentLocalDate();
  const today = localDateKey(currentLocalDate);
  const [state, setState] = useState<State>(starter);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const restore = async () => {
      try {
        const [current, legacy] = await Promise.all([AsyncStorage.getItem(key), AsyncStorage.getItem(legacyKey)]);
        const raw = current ?? legacy;
        if (raw) {
          const saved = JSON.parse(raw) as Partial<State>;
          const { proUnlocked: _retiredLocalProFlag, ...safeSaved } = saved as Partial<State> & { proUnlocked?: boolean };
          const restoredTasks = (Array.isArray(saved.tasks) ? saved.tasks : []).map(task => {
            const restoredCatalogImage = task.sourceType === 'catalog' || task.title.startsWith('Try ')
              ? catalogImageFor(task.title.replace(/^Try /, ''), task.category)
              : undefined;
            const isCustomCleaning = task.sourceType !== 'catalog' && /(clean|tidy|wash|vacuum|laundry|dishes|room reset)/i.test(task.title);
            const image = isCustomCleaning ? undefined : task.image ?? restoredCatalogImage;
            return { ...task, image, icon: isCustomCleaning ? 'checkmark-circle-outline' : task.icon, doodle: image || task.icon ? undefined : task.doodle };
          });
          const restoredLongTermProjects = (Array.isArray(saved.longTermProjects) ? saved.longTermProjects : []).map(project => ({
            ...project,
             progress: Array.isArray(project.milestones) && project.milestones.length
               ? checklistProgress(project.milestones) : Math.max(0, Math.min(100, Number(project.progress) || 0)),
             completed: Array.isArray(project.milestones) && project.milestones.length
               ? project.milestones.every((item: LongTermProjectMilestone) => item.completed) : Boolean(project.completed),
            archived: Boolean(project.archived),
            milestones: Array.isArray(project.milestones) ? project.milestones : [],
            entries: Array.isArray(project.entries) ? project.entries : [],
            createdAt: project.createdAt ?? new Date().toISOString(),
            updatedAt: project.updatedAt ?? project.createdAt ?? new Date().toISOString(),
          }));
          const restoredProjects: Project[] = (Array.isArray(saved.projects) ? saved.projects : []).map(project => ({
            ...project,
            subtasks: Array.isArray(project.subtasks) ? project.subtasks.map(step => ({ ...step, completed: Boolean(step.completed) })) : [],
            category: project.category ?? 'Personal',
            status: project.status ?? 'active',
            tags: Array.isArray(project.tags) ? project.tags : [],
            relatedHobbyIds: Array.isArray(project.relatedHobbyIds) ? project.relatedHobbyIds : [],
            relatedActivityIds: Array.isArray(project.relatedActivityIds) ? project.relatedActivityIds : [],
          }));
          setState({ ...starter, ...safeSaved, tasks: restoredTasks, projects: restoredProjects, importantProjects: (Array.isArray(saved.importantProjects) ? saved.importantProjects : []).map((project, index) => ({ ...project, order: project.order ?? index })), longTermProjects: restoredLongTermProjects, journal: Array.isArray(saved.journal) ? saved.journal : [], bucket: Array.isArray(saved.bucket) ? saved.bucket : [], savedHobbies: Array.isArray(saved.savedHobbies) ? saved.savedHobbies : [], routines: Array.isArray(saved.routines) ? saved.routines : [], focusSettings: saved.focusSettings ?? starter.focusSettings, onboardingComplete: saved.onboardingComplete ?? false, chosenActivityIds: Array.isArray(saved.chosenActivityIds) ? saved.chosenActivityIds : [], recommendationAnswers: saved.recommendationAnswers ?? {}, generatedHobbies: Array.isArray(saved.generatedHobbies) ? saved.generatedHobbies : [], generatedActivities: Array.isArray(saved.generatedActivities) ? saved.generatedActivities : [] });
        }
      } catch (error) {
        console.warn('Dilly Do could not restore saved data and started safely.', error);
        setState(starter);
      } finally {
        setLoading(false);
      }
    };
    restore();
  }, []);
  useEffect(() => {
    if (!loading) AsyncStorage.setItem(key, JSON.stringify(state)).catch(error => console.warn('Dilly Do could not save the latest change.', error));
  }, [state, loading]);
  const update = (fn: (s: State) => State) => setState(s => fn(s));

  const requestNotificationPermission = async () => {
    if (Platform.OS === 'web') return false;
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('reminders', { name: 'Dilly Do reminders', importance: Notifications.AndroidImportance.DEFAULT });
    const permission = await Notifications.getPermissionsAsync();
    if (permission.granted) return true;
    return (await Notifications.requestPermissionsAsync()).granted;
  };
  const cancelTaskReminder = async (task: Task) => {
    if (Platform.OS !== 'web' && task.notificationId) await Notifications.cancelScheduledNotificationAsync(task.notificationId);
    if (task.notificationId) update(s => ({ ...s, tasks: s.tasks.map(item => item.id === task.id ? { ...item, notificationId: undefined } : item) }));
  };
  const scheduleTaskReminder = async (task: Task) => {
    if (!(await requestNotificationPermission())) return false;
    const trigger = notificationTrigger(task.date, task.time, task.repeat);
    if (!trigger) return false;
    if (task.notificationId) await Notifications.cancelScheduledNotificationAsync(task.notificationId);
    const notificationId = await Notifications.scheduleNotificationAsync({ content: { title: `Time for ${task.title}`, body: 'Your next planned task is ready. Wrap up what you are doing and move on when you are ready.', data: { taskId: task.id }, sound: 'default' }, trigger });
    update(s => ({ ...s, tasks: s.tasks.map(item => item.id === task.id ? { ...item, notificationId } : item) }));
    return true;
  };
  const cancelRoutineReminder = async (routine: Routine) => {
    if (Platform.OS !== 'web' && routine.notificationId) await Notifications.cancelScheduledNotificationAsync(routine.notificationId);
    if (Platform.OS !== 'web') await Promise.all((routine.stepNotificationIds ?? []).map(notificationId => Notifications.cancelScheduledNotificationAsync(notificationId)));
    if (routine.notificationId || routine.stepNotificationIds?.length) update(s => ({ ...s, routines: s.routines.map(item => item.id === routine.id ? { ...item, notificationId: undefined, stepNotificationIds: [] } : item) }));
  };
  const scheduleRoutineReminder = async (routine: Routine) => {
    if (!(await requestNotificationPermission()) || !/^\d{1,2}:\d{2}$/.test(routine.wakeTime)) return false;
    const [hour, minute] = routine.wakeTime.split(':').map(Number);
    const priorIds = [routine.notificationId, ...(routine.stepNotificationIds ?? [])].filter((notificationId): notificationId is string => Boolean(notificationId));
    await Promise.all(priorIds.map(notificationId => Notifications.cancelScheduledNotificationAsync(notificationId)));
    const notificationId = await Notifications.scheduleNotificationAsync({ content: { title: routine.name, body: routine.steps[0] ? `Begin with ${routine.steps[0].title}. We will remind you when it is time for each next step.` : 'Your gentle morning routine is ready.', data: { routineId: routine.id }, sound: 'default' }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute } });
    const stepNotificationIds: string[] = [];
    for (const step of routine.steps.slice(1)) {
      if (!step.time || !/^\d{1,2}:\d{2}$/.test(step.time)) continue;
      const [stepHour, stepMinute] = step.time.split(':').map(Number);
      stepNotificationIds.push(await Notifications.scheduleNotificationAsync({ content: { title: `Next: ${step.title}`, body: `It is time to move on to the next step in ${routine.name}.`, data: { routineId: routine.id, stepId: step.id }, sound: 'default' }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: stepHour, minute: stepMinute } }));
    }
    update(s => ({ ...s, routines: s.routines.map(item => item.id === routine.id ? { ...item, notificationId, stepNotificationIds } : item) }));
    return true;
  };

  const value = useMemo<ContextValue>(() => ({
    ...state, loading, today, hobbies: curatedHobbies, activities: curatedActivities, notificationSupported: Platform.OS !== 'web',
    addTask: task => {
      const taskId = id();
      const sourceType = task.sourceType ?? 'custom';
      const image = task.image;
      update(s => ({ ...s, tasks: [...s.tasks, { ...task, sourceType, image, doodle: image ? undefined : task.doodle, icon: task.icon ?? customItemIcon(task.title, task.category), id: taskId, createdAt: task.createdAt ?? new Date().toISOString() }] }));
      return taskId;
    },
    updateTask: (taskId, task) => update(s => {
      const current = s.tasks.find(item => item.id === taskId);
      const nextCompleted = task.completed ?? current?.completed;
      return {
        ...s,
        tasks: s.tasks.map(item => item.id === taskId ? { ...item, ...task } : item),
        projects: current && nextCompleted !== undefined && nextCompleted !== current.completed ? setProjectStepCompletion(s.projects, taskId, nextCompleted) : s.projects,
      };
    }),
    toggleTask: taskId => update(s => {
      const task = s.tasks.find(item => item.id === taskId);
      if (!task) return s;
      const completed = !task.completed;
      return { ...s, tasks: s.tasks.map(item => item.id === taskId ? { ...item, completed } : item), projects: setProjectStepCompletion(s.projects, taskId, completed) };
    }),
    deleteTask: taskId => update(s => ({ ...s, tasks: s.tasks.filter(item => item.id !== taskId) })),
    duplicateTask: taskId => update(s => { const original = s.tasks.find(task => task.id === taskId); return original ? { ...s, tasks: [...s.tasks, { ...original, id: id(), title: `${original.title} (copy)`, completed: false, notificationId: undefined, createdAt: new Date().toISOString() }] } : s; }),
    addProject: (title, description, subtasks = [], icon = customItemIcon(title, 'Project'), details = {}) => update(s => ({ ...s, projects: [...s.projects, { id: id(), title, description, icon, subtasks: subtasks.map(step => ({ id: id(), title: step, completed: false })), category: 'Personal', status: 'active', tags: [], relatedHobbyIds: [], relatedActivityIds: [], ...details, createdAt: new Date().toISOString() }] })),
    updateProject: (projectId, project) => update(s => ({ ...s, projects: s.projects.map(item => item.id === projectId ? { ...item, ...project } : item) })),
    deleteProject: projectId => update(s => ({ ...s, projects: s.projects.filter(item => item.id !== projectId) })),
    addSubtask: (projectId, title) => update(s => ({ ...s, projects: s.projects.map(project => project.id === projectId ? { ...project, subtasks: [...project.subtasks, { id: id(), title, completed: false }], status: project.status === 'completed' ? 'active' : project.status ?? 'active' } : project) })),
    toggleSubtask: (projectId, subtaskId) => update(s => {
      const project = s.projects.find(item => item.id === projectId);
      const step = project?.subtasks.find(item => item.id === subtaskId);
      if (!project || !step) return s;
      const completed = !step.completed;
      const subtasks = project.subtasks.map(item => item.id === subtaskId ? { ...item, completed } : item);
      const status = project.status === 'archived' ? 'archived' : (subtasks.length > 0 && subtasks.every(item => item.completed) ? 'completed' : project.status === 'completed' ? 'active' : project.status ?? 'active');
      return {
        ...s,
        projects: s.projects.map(item => item.id === projectId ? { ...item, subtasks, status } : item),
        tasks: step.taskId ? s.tasks.map(task => task.id === step.taskId ? { ...task, completed } : task) : s.tasks,
      };
    }),
    deleteSubtask: (projectId, subtaskId) => update(s => ({ ...s, projects: s.projects.map(project => project.id === projectId ? { ...project, subtasks: project.subtasks.filter(step => step.id !== subtaskId) } : project) })),
    moveSubtask: (projectId, subtaskId, direction) => update(s => ({ ...s, projects: s.projects.map(project => {
      if (project.id !== projectId) return project;
      const currentIndex = project.subtasks.findIndex(step => step.id === subtaskId);
      const targetIndex = currentIndex + (direction === 'up' ? -1 : 1);
      if (currentIndex < 0 || targetIndex < 0 || targetIndex >= project.subtasks.length) return project;
      const subtasks = [...project.subtasks];
      [subtasks[currentIndex], subtasks[targetIndex]] = [subtasks[targetIndex], subtasks[currentIndex]];
      return { ...project, subtasks };
    }) })),
    linkProjectStepTask: (projectId, subtaskId, taskId) => update(s => ({ ...s, projects: s.projects.map(project => project.id === projectId ? { ...project, subtasks: project.subtasks.map(step => step.id === subtaskId ? { ...step, taskId } : step) } : project) })),
    addLongTermProject: (project, milestones = []) => {
      const projectId = id();
      const now = new Date().toISOString();
      update(s => ({
        ...s,
        longTermProjects: [...s.longTermProjects, {
          ...project,
          id: projectId,
          progress: 0,
          completed: false,
          archived: false,
          milestones: milestones.filter(Boolean).map(title => ({ id: id(), title, completed: false })),
          entries: [],
          createdAt: now,
          updatedAt: now,
        }],
      }));
      return projectId;
    },
    updateLongTermProject: (projectId, project) => update(s => ({
      ...s,
      longTermProjects: s.longTermProjects.map(item => item.id === projectId ? {
        ...item,
        ...project,
        updatedAt: new Date().toISOString(),
      } : item),
    })),
    deleteLongTermProject: projectId => update(s => ({ ...s, longTermProjects: s.longTermProjects.filter(item => item.id !== projectId) })),
    addLongTermEntry: (projectId, note, date = today) => update(s => ({
      ...s,
      longTermProjects: s.longTermProjects.map(item => item.id === projectId && note.trim() ? {
        ...item,
        entries: [{ id: id(), note: note.trim(), date }, ...item.entries],
        updatedAt: new Date().toISOString(),
      } : item),
    })),
    addLongTermMilestone: (projectId, title) => update(s => ({
      ...s,
      longTermProjects: s.longTermProjects.map(item => {
        if (item.id !== projectId || !title.trim()) return item;
        const milestones = [...item.milestones, { id: id(), title: title.trim(), completed: false }];
        return {
          ...item, milestones,
          progress: checklistProgress(milestones),
          completed: false,
          updatedAt: new Date().toISOString(),
        };
      }),
    })),
    toggleLongTermMilestone: (projectId, milestoneId) => update(s => ({
      ...s,
      longTermProjects: s.longTermProjects.map(item => {
        if (item.id !== projectId || !item.milestones.some(milestone => milestone.id === milestoneId)) return item;
        const milestones = item.milestones.map(milestone => milestone.id === milestoneId ? { ...milestone, completed: !milestone.completed } : milestone);
        return {
          ...item, milestones,
          progress: checklistProgress(milestones),
          completed: milestones.length > 0 && milestones.every(milestone => milestone.completed),
          updatedAt: new Date().toISOString(),
        };
      }),
    })),
    addImportantProject: project => {
      const projectId = id();
      update(s => ({ ...s, importantProjects: [...s.importantProjects, { ...project, id: projectId, order: s.importantProjects.length, createdAt: new Date().toISOString() }] }));
      return projectId;
    },
    updateImportantProject: (projectId, project) => update(s => ({ ...s, importantProjects: s.importantProjects.map(item => item.id === projectId ? { ...item, ...project } : item) })),
    toggleImportantProject: projectId => update(s => ({ ...s, importantProjects: s.importantProjects.map(item => item.id === projectId ? { ...item, completed: !item.completed } : item) })),
    deleteImportantProject: projectId => update(s => ({ ...s, importantProjects: s.importantProjects.filter(item => item.id !== projectId).map((item, order) => ({ ...item, order })) })),
    moveImportantProject: (projectId, direction) => update(s => {
      const ordered = [...s.importantProjects].sort((a, b) => a.order - b.order);
      const current = ordered.findIndex(item => item.id === projectId);
      const next = direction === 'up' ? current - 1 : current + 1;
      if (current < 0 || next < 0 || next >= ordered.length) return s;
      [ordered[current], ordered[next]] = [ordered[next], ordered[current]];
      return { ...s, importantProjects: ordered.map((item, order) => ({ ...item, order })) };
    }),
    addJournal: entry => update(s => ({ ...s, journal: [{ ...entry, id: id() }, ...s.journal] })),
    deleteJournal: entryId => update(s => ({ ...s, journal: s.journal.filter(entry => entry.id !== entryId) })),
    toggleBucket: bucketId => update(s => ({ ...s, bucket: s.bucket.map(item => item.id === bucketId ? { ...item, completed: !item.completed } : item) })),
    addBucket: title => update(s => ({ ...s, bucket: [...s.bucket, { id: id(), title, category: 'Experiences', completed: false }] })),
    deleteBucket: bucketId => update(s => ({ ...s, bucket: s.bucket.filter(item => item.id !== bucketId) })),
    saveHobby: hobbyId => update(s => ({ ...s, savedHobbies: s.savedHobbies.includes(hobbyId) ? s.savedHobbies.filter(item => item !== hobbyId) : [...s.savedHobbies, hobbyId] })),
    setDisplayName: displayName => update(s => ({ ...s, displayName })),
    setTheme: theme => update(s => ({ ...s, theme })),
    setCustomPalette: customPalette => update(s => ({ ...s, customPalette, theme: 'custom' })),
    completeOnboarding: chosenActivityIds => update(s => ({
      ...s,
      onboardingComplete: true,
      chosenActivityIds,
      savedHobbies: Array.from(new Set([...s.savedHobbies, ...chosenActivityIds.filter(item => item.startsWith('hobby:')).map(item => item.slice(6))])),
    })),
     updateActivityChoices: chosenActivityIds => update(s => ({ ...s, chosenActivityIds })),
     updateRecommendationAnswers: recommendationAnswers => update(s => ({ ...s, recommendationAnswers })),
     addGeneratedIdeas: (newHobbies, newActivities) => update(s => ({
       ...s,
       generatedHobbies: [...newHobbies.filter(item => ![...s.generatedHobbies, ...curatedHobbies].some(existing => existing.name.toLowerCase() === item.name.toLowerCase())), ...s.generatedHobbies],
       generatedActivities: [...newActivities.filter(item => ![...s.generatedActivities, ...curatedActivities].some(existing => existing.name.toLowerCase() === item.name.toLowerCase())), ...s.generatedActivities],
     })),
    addRoutine: (name, wakeTime) => {
      const routineId = id();
      update(s => ({ ...s, routines: [...s.routines, { id: routineId, name, wakeTime, reminder: false, steps: [] }] }));
      return routineId;
    },
    updateRoutine: (routineId, routine) => update(s => ({ ...s, routines: s.routines.map(item => item.id === routineId ? { ...item, ...routine } : item) })),
    deleteRoutine: routineId => update(s => ({ ...s, routines: s.routines.filter(item => item.id !== routineId) })),
    addRoutineStep: (routineId, title, minutes, time) => update(s => ({ ...s, routines: s.routines.map(routine => routine.id === routineId ? { ...routine, steps: [...routine.steps, { id: id(), title, minutes, time, completed: false }] } : routine) })),
    toggleRoutineStep: (routineId, stepId) => update(s => ({ ...s, routines: s.routines.map(routine => routine.id === routineId ? { ...routine, steps: routine.steps.map(step => step.id === stepId ? { ...step, completed: !step.completed } : step) } : routine) })),
    setFocusSettings: settings => update(s => ({ ...s, focusSettings: { ...s.focusSettings, ...settings } })),
    requestNotificationPermission, scheduleTaskReminder, cancelTaskReminder, scheduleRoutineReminder, cancelRoutineReminder,
     generateCrazyDay: (date, answers) => {
       const availabilityDate = new Date(`${date}T12:00:00`);
      const chosen = state.chosenActivityIds.flatMap(reference => {
        if (reference.startsWith('activity:')) {
          const activity = [...state.generatedActivities, ...curatedActivities].find(item => item.id === reference.slice(9));
           return activity && isIdeaAvailable(activity, availabilityDate) ? [activity] : [];
        }
        if (reference.startsWith('hobby:')) {
          const hobby = [...state.generatedHobbies, ...curatedHobbies].find(item => item.id === reference.slice(6));
           return hobby && isIdeaAvailable(hobby, availabilityDate) ? [{
            id: reference,
            name: `Try ${hobby.name}`,
            description: hobby.reason,
            category: hobby.category ?? 'Hobby',
            time: hobby.time,
            cost: hobby.cost,
            indoor: hobby.indoor,
            group: hobby.group,
            icon: hobby.icon,
             image: hobby.image,
            doodle: hobby.doodle,
             materials: hobby.materials,
             instructions: hobby.instructions,
             details: hobby.details,
            difficulty: hobby.difficulty,
            tags: hobby.tags,
             availability: hobby.availability,
          } satisfies Activity] : [];
        }
        return [];
      });
       const allIdeas = [...state.generatedActivities, ...curatedActivities].filter(item => isIdeaAvailable(item, availabilityDate));
       const preferredIds = new Set(chosen.map(item => item.id));
       const candidates = [...chosen, ...allIdeas.filter(item => !preferredIds.has(item.id))];
       const score = (item: Activity) => {
         const input = `${date}:${item.id}`;
         let hash = 2166136261;
         for (let index = 0; index < input.length; index += 1) hash = Math.imul(hash ^ input.charCodeAt(index), 16777619);
         return hash >>> 0;
       };
       const selected = new Set<string>();
       const pick = (section: DaySection, count: number) => candidates
         .filter(item => daySectionFor(item) === section && !selected.has(item.id))
         .sort((a, b) => (answers ? crazyDayMatchScore(b, answers) - crazyDayMatchScore(a, answers) : 0) || Number(!preferredIds.has(a.id)) - Number(!preferredIds.has(b.id)) || score(a) - score(b))
         .slice(0, count)
         .map(item => {
           selected.add(item.id);
           return item;
         });
       const scheduled = [...pick('morning', 2), ...pick('extra', 2), ...pick('evening', 2)];
       if (scheduled.length < 6) {
         candidates
           .filter(item => !selected.has(item.id))
           .sort((a, b) => (answers ? crazyDayMatchScore(b, answers) - crazyDayMatchScore(a, answers) : 0) || score(a) - score(b))
           .slice(0, 6 - scheduled.length)
           .forEach(item => scheduled.push(item));
       }
       return personalizeCrazyDay(scheduled, answers);
    },
  }), [state, loading, today]);
  return <ThemeContext.Provider value={{ theme: state.theme, customPalette: state.customPalette }}><Ctx.Provider value={value}>{children}</Ctx.Provider></ThemeContext.Provider>;
}
export const useDillyDo = () => { const value = useContext(Ctx); if (!value) throw new Error('useDillyDo must be used inside DillyDoProvider'); return value; };
export const useDillyDoTheme = () => useContext(ThemeContext);