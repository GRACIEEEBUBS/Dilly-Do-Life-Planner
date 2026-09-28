import React, { useId } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Pattern, Rect } from 'react-native-svg';

export type PatternKind = 'solid' | 'stripes' | 'dots';

export function PatternFill({ kind, base, colour, style }: { kind: PatternKind; base: string; colour: string; style?: StyleProp<ViewStyle> }) {
  const id = useId().replace(/:/g, '');
  return <Svg pointerEvents="none" width="100%" height="100%" style={style}>
    {kind === 'solid' ? <Rect width="100%" height="100%" fill={colour} /> : <>
      <Defs>
        <Pattern id={id} width={kind === 'stripes' ? 16 : 20} height={kind === 'stripes' ? 16 : 20} patternUnits="userSpaceOnUse">
          <Rect width="100%" height="100%" fill={base} />
          {kind === 'stripes' ? <Rect width="8" height="16" fill={colour} /> : <Circle cx="10" cy="10" r="3" fill={colour} />}
        </Pattern>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </>}
  </Svg>;
}