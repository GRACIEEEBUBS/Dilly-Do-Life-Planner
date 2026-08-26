import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { Circle, Ellipse, G, Path, Rect, Svg } from 'react-native-svg';

export type DoodleScene =
  | 'painting' | 'pottery' | 'paper' | 'textile' | 'jewelry' | 'instrument' | 'music-studio'
  | 'birdwatching' | 'garden' | 'outdoors' | 'water' | 'baking' | 'cooking'
  | 'drink' | 'astronomy' | 'learning' | 'yoga' | 'sport' | 'reading' | 'relaxing' | 'social';

const ink = '#3d5ca5';
const paper = '#fbf3e7';
const soft = '#f0d9c5';
const sage = '#dce7d5';
const line = { stroke: ink, strokeWidth: 3.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
const has = (label: string, values: string[]) => values.some(value => label.includes(value));

export function getDoodleScene(name = '', category = ''): DoodleScene {
  const label = `${name} ${category}`.toLowerCase();
  if (has(label, ['pizza', 'bread', 'bake', 'cookie', 'cake', 'sourdough', 'dough', 'pastry', 'granola'])) return 'baking';
  if (has(label, ['tea', 'smoothie', 'drink', 'iced'])) return 'drink';
  if (has(label, ['pasta', 'cook', 'recipe', 'pickle', 'ferment', 'spice', 'salad', 'snack', 'food'])) return 'cooking';
  if (has(label, ['clay', 'pottery', 'ceramic'])) return 'pottery';
  if (has(label, ['jewelry', 'bead', 'bracelet', 'wire wrapping'])) return 'jewelry';
  if (has(label, ['embroidery', 'mending', 'sewing', 'crochet', 'knitting', 'macramé', 'textile'])) return 'textile';
  if (has(label, ['origami', 'paper', 'zine', 'bookbinding', 'card', 'collage', 'stamp', 'calligraphy', 'lettering', 'marbling', 'cyanotype'])) return 'paper';
  if (has(label, ['painting', 'drawing', 'sketch', 'illustration', 'watercolor', 'gouache', 'printmaking', 'color palette'])) return 'painting';
  if (has(label, ['guitar', 'piano', 'ukulele', 'violin', 'singing', 'drumming', 'harmonica', 'melody', 'chord'])) return 'instrument';
  if (has(label, ['music', 'song', 'dj', 'beat', 'playlist', 'production', 'mix'])) return 'music-studio';
  if (has(label, ['bird', 'binocular'])) return 'birdwatching';
  if (has(label, ['garden', 'herb', 'succulent', 'plant', 'grow', 'mushroom'])) return 'garden';
  if (has(label, ['kayak', 'paddle', 'water'])) return 'water';
  if (has(label, ['hike', 'walk', 'cycle', 'beach', 'cloud', 'rock', 'leaf', 'geocach', 'nature', 'outdoor', 'photo'])) return 'outdoors';
  if (has(label, ['astronomy', 'stargaz', 'constellation'])) return 'astronomy';
  if (has(label, ['learn', 'coding', 'history', 'archaeology', 'language', 'writing', 'chess', 'geography', 'psychology', 'science', 'architecture', 'philosophy', 'finance', 'museum', 'map'])) return 'learning';
  if (has(label, ['yoga', 'pilates', 'dance', 'stretch', 'meditation', 'breathwork'])) return 'yoga';
  if (has(label, ['badminton', 'tennis', 'swimming', 'skate', 'roller', 'climb', 'martial', 'running', 'table tennis', 'volleyball', 'active', 'movement'])) return 'sport';
  if (has(label, ['read', 'album', 'book'])) return 'reading';
  if (has(label, ['relax', 'puzzle', 'coloring', 'pressing flower', 'reset'])) return 'relaxing';
  if (has(label, ['social', 'friend', 'board game', 'club', 'volunteer', 'debate', 'theater', 'improv', 'craft night'])) return 'social';
  if (category.toLowerCase().includes('music')) return 'instrument';
  if (category.toLowerCase().includes('food')) return 'cooking';
  if (category.toLowerCase().includes('active')) return 'sport';
  if (category.toLowerCase().includes('relax')) return 'relaxing';
  if (category.toLowerCase().includes('social')) return 'social';
  if (category.toLowerCase().includes('nature')) return 'outdoors';
  if (category.toLowerCase().includes('learning')) return 'learning';
  return 'painting';
}

function Dog() {
  return <G>
    <Path d="M55 87 C37 84 23 72 19 56 C31 67 43 71 58 72" {...line} fill="#b97b56" />
    <Path d="M53 78 C84 68 143 68 183 76 C198 79 207 92 202 108 C196 122 178 127 154 127 H72 C54 127 43 116 44 99 C44 89 47 83 53 78 Z" {...line} fill="#b97b56" />
    <Path d="M177 78 C184 68 198 62 212 64 C225 66 233 74 236 84 L251 90 C259 93 261 98 255 102 L237 105 C233 113 225 117 215 116 C199 114 186 106 181 97 C177 91 175 84 177 78 Z" {...line} fill="#b97b56" />
    <Path d="M194 68 C184 62 177 69 178 82 C179 94 186 101 193 98 C200 94 201 77 194 68 Z" {...line} fill="#8f5c43" />
    <Circle cx="218" cy="81" r="3.2" fill={ink} />
    <Path d="M253 94 C261 94 263 98 256 102" {...line} fill={ink} />
    <Path d="M229 101 C234 104 239 104 243 101" {...line} />
    <Path d="M73 123 V139 C73 144 79 146 88 143 L94 140 H82 V124 M112 125 V140 C112 145 119 146 128 143 L134 140 H123 V126 M163 124 V139 C163 144 170 145 179 142 L184 139 H174 V123 M192 115 V134 C192 139 199 140 207 136 L211 133 H202 V119" {...line} fill="#b97b56" />
  </G>;
}

function Action({ scene }: { scene: DoodleScene }) {
  if (scene === 'painting') return <G transform="rotate(-18 282 128)"><Rect x="251" y="123" width="39" height="7" rx="3.5" fill="#d29a61" stroke={ink} strokeWidth="3" /><Rect x="289" y="121" width="10" height="11" rx="2" fill="#dce2e8" stroke={ink} strokeWidth="3" /><Path d="M299 120 L313 126 L299 133 Z" fill={soft} stroke={ink} strokeWidth="3" /></G>;
  if (scene === 'pottery') return <G><Path d="M111 80 H137 L133 61 H115 Z" {...line} fill={soft} /><Path d="M113 61 C118 55 131 55 135 61" {...line} /><Path d="M151 81 H177 L174 57 H154 Z" {...line} fill={sage} /><Path d="M153 57 C159 50 170 50 176 57" {...line} /><Path d="M188 83 H210 L207 66 H191 Z" {...line} fill="#fffaf2" /><Path d="M190 66 C195 61 204 61 209 66" {...line} /></G>;
  if (scene === 'paper' || scene === 'textile') return <G><Path d="M211 119 C228 108 270 108 291 119 L284 157 H218 Z" {...line} fill="#fffaf2" /><Path d="M219 128 H284 M225 140 H280" {...line} /><Rect x="229" y="119" width="13" height="12" rx="2" fill={soft} stroke={ink} strokeWidth="3" /><Rect x="251" y="118" width="13" height="13" rx="2" fill={sage} stroke={ink} strokeWidth="3" /><Path d="M273 125 C277 118 285 118 287 125 C287 132 280 135 273 141 C266 135 260 132 260 125 C262 118 270 118 273 125 Z" fill={soft} stroke={ink} strokeWidth="3" /></G>;
  if (scene === 'jewelry') return <G><Circle cx="260" cy="123" r="8" fill="#e5b95d" stroke={ink} strokeWidth="3" /><Circle cx="280" cy="116" r="6" fill="#d88c99" stroke={ink} strokeWidth="3" /><Circle cx="299" cy="126" r="9" fill="#9ba8d4" stroke={ink} strokeWidth="3" /><Circle cx="250" cy="142" r="5" fill="#d88c99" stroke={ink} strokeWidth="3" /><Circle cx="270" cy="146" r="7" fill={sage} stroke={ink} strokeWidth="3" /><Circle cx="292" cy="145" r="5" fill="#e5b95d" stroke={ink} strokeWidth="3" /><Circle cx="310" cy="143" r="6" fill="#d88c99" stroke={ink} strokeWidth="3" /><Circle cx="241" cy="130" r="4" fill={sage} stroke={ink} strokeWidth="3" /></G>;
  if (scene === 'instrument') return <G><Path d="M89 44 V27 C89 22 99 22 99 27 V39 C99 47 88 51 83 45 C80 40 85 36 89 37 M143 52 V32 C143 27 153 27 153 32 V45 C153 53 142 57 137 51 C134 46 139 42 143 44 M274 119 C285 108 300 115 298 128 C296 140 280 142 273 132 C267 125 268 121 274 119 Z" {...line} fill={soft} /><Path d="M289 116 L306 101 M297 109 L307 117" {...line} /></G>;
  if (scene === 'music-studio') return <G><Path d="M215 50 C224 42 235 47 235 57 V65 C235 73 224 78 215 70 Z M271 50 C280 42 291 47 291 57 V65 C291 73 280 78 271 70 Z" {...line} fill={soft} /><Path d="M235 56 C243 47 263 47 271 56" {...line} /><Path d="M219 102 H288 M224 91 H283 M229 113 H278" {...line} /><Circle cx="239" cy="102" r="4" fill={sage} stroke={ink} strokeWidth="3" /><Circle cx="267" cy="102" r="4" fill={soft} stroke={ink} strokeWidth="3" /><Path d="M239 39 V30 M235 34 L239 30 L243 34 M267 39 V30 M263 34 L267 30 L271 34" {...line} /></G>;
  if (scene === 'baking') return <G><Path d="M270 119 H307 L302 151 H275 Z" {...line} fill={soft} /><Path d="M271 119 C277 108 299 108 306 119" {...line} /><Path d="M276 106 C279 96 290 95 294 104 C299 95 309 100 307 109 C305 116 278 116 276 106 Z" {...line} fill="#fffaf2" /><Circle cx="291" cy="104" r="3" fill={soft} stroke={ink} strokeWidth="2" /></G>;
  if (scene === 'birdwatching') return <G><Path d="M217 71 H257 L269 84 H217 Z" {...line} fill="#fffaf2" /><Circle cx="229" cy="77" r="8" {...line} /><Circle cx="251" cy="77" r="8" {...line} /><Path d="M240 77 H243 M220 84 L214 102" {...line} /><Path d="M281 47 C291 39 301 49 294 57 C288 63 279 58 281 47 Z" {...line} fill={sage} /><Path d="M287 59 V70 M283 70 H291" {...line} /></G>;
  if (scene === 'garden') return <G><Path d="M230 102 H281 L274 131 H237 Z" {...line} fill={soft} /><Path d="M255 102 C247 79 252 61 264 49" {...line} /><Path d="M256 79 C238 77 232 67 234 57 C247 57 257 63 258 73" {...line} fill={sage} /><Path d="M259 70 C270 51 284 52 291 59 C282 73 270 77 259 75" {...line} fill={sage} /></G>;
  if (scene === 'water') return <G><Path d="M216 101 C234 82 273 82 290 101 C273 118 234 118 216 101 Z" {...line} fill={soft} /><Path d="M254 82 L284 52 M260 77 L284 84" {...line} /><Path d="M214 126 C233 119 251 133 269 126 C280 122 288 127 297 130" {...line} stroke={sage} /></G>;
  if (scene === 'outdoors') return <G><Path d="M216 126 C230 101 246 104 257 126 C269 95 282 96 296 126" {...line} stroke={sage} /><Circle cx="275" cy="48" r="16" {...line} fill="#fff8ec" /><Path d="M275 40 V56 M267 48 H283" {...line} /></G>;
  if (scene === 'drink') return <G><Path d="M232 72 H278 L272 124 H239 Z" {...line} fill="#fffaf2" /><Path d="M237 84 H274 M255 72 V52 C255 44 267 43 267 35" {...line} /><Path d="M221 103 C208 94 199 101 203 111 C208 120 220 115 225 106" {...line} fill={sage} /></G>;
  if (scene === 'astronomy') return <G><Path d="M226 66 L284 48 L290 67 L233 86 Z" {...line} fill="#fffaf2" /><Path d="M240 82 L228 129 M276 72 L288 129 M227 129 H294" {...line} /><Circle cx="266" cy="37" r="3" fill={ink} /><Circle cx="286" cy="27" r="3" fill={ink} /><Path d="M250 28 L254 38 M249 33 H259" {...line} /></G>;
  if (scene === 'learning' || scene === 'reading') return <G><Path d="M220 68 C234 60 248 63 256 72 V120 C246 112 233 112 220 120 Z" {...line} fill="#fffaf2" /><Path d="M256 72 C268 62 280 62 290 68 V120 C279 112 267 112 256 120" {...line} fill="#fffaf2" /><Path d="M231 84 H249 M231 96 H249 M266 84 H281 M266 96 H281" {...line} /><Path d="M244 52 C250 44 257 48 260 55" {...line} /></G>;
  if (scene === 'yoga') return <G><Path d="M215 128 H293" {...line} stroke={soft} strokeWidth="12" /><Circle cx="255" cy="53" r="8" {...line} fill={soft} /><Path d="M255 62 C244 77 244 90 255 103 C266 91 266 77 255 62 Z" {...line} fill="#fffaf2" /><Path d="M248 74 L224 63 M262 74 L286 62 M255 102 L233 121 M255 102 L278 121" {...line} /></G>;
  if (scene === 'sport') return <G><Path d="M226 58 C241 68 260 69 277 58 M252 66 L236 124 M252 66 L276 124" {...line} /><Ellipse cx="287" cy="111" rx="10" ry="7" {...line} fill={soft} /><Path d="M281 107 L292 115" {...line} /></G>;
  if (scene === 'relaxing') return <G><Path d="M222 111 C230 87 278 86 287 111 V127 H222 Z" {...line} fill={soft} /><Path d="M232 102 C241 94 252 94 260 102 M274 66 C280 54 290 58 289 69 C287 79 274 78 274 66 Z" {...line} fill={sage} /></G>;
  return <G><Rect x="222" y="84" width="70" height="43" rx="6" {...line} fill="#fffaf2" /><Circle cx="239" cy="99" r="6" fill={soft} stroke={ink} strokeWidth="3" /><Circle cx="263" cy="111" r="6" fill={sage} stroke={ink} strokeWidth="3" /><Circle cx="279" cy="96" r="6" fill={soft} stroke={ink} strokeWidth="3" /></G>;
}

export function DoodleIllustration({ scene, style }: { scene: DoodleScene | string; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: paper }, style]}>
    <Svg width="100%" height="100%" viewBox="0 0 320 170" preserveAspectRatio="xMidYMid meet">
      <Rect width="320" height="170" fill={paper} />
      <Action scene={(scene as DoodleScene) || 'painting'} />
      <Dog />
    </Svg>
  </View>;
}