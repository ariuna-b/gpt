import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

const paths = {
  home: 'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
  time: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM12 6.5V12l3.8 2.5',
  team: 'M11.8 7.6a3.9 3.9 0 1 1-7.8 0 3.9 3.9 0 1 1 7.8 0ZM1.5 20v-1.5a4.4 4.4 0 0 1 4.4-4.4H10a4.4 4.4 0 0 1 4.4 4.4V20M16 4a3.9 3.9 0 0 1 0 7.3M18 14.4a4.4 4.4 0 0 1 4.1 4.4V20',
  calendar: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7.5 3v4m9-4v4M3 10h18m-13 5 2.6 2.5 5-5',
  play: 'M6 4Q6 2 8 3L21 11Q22.5 12 21 13L8 21Q6 22 6 20Z',
  stop: 'M6 4h12q2 0 2 2v12q0 2-2 2H6q-2 0-2-2V6q0-2 2-2Z',
  plus: 'M5 12h14M12 5v14',
  trash: 'M3 6h18M9 6V3h6v3m-9 0 1 15h10l1-15m-8 4v7m4-7v7',
};

export function Icon({ name, color, size = 21 }) {
  const solid = name === 'play' || name === 'stop';
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={paths[name]} fill={solid ? color : 'none'} stroke={color}
        strokeWidth={solid ? 0 : 1.85} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

// A sun over the steppe, drawn with strands of yarn.
export function Threads() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 168 122" preserveAspectRatio="xMaxYMid meet">
      <Circle cx="119" cy="39" r="17" fill="#F4BE82" />
      <Path d="M23 71Q63 25 99 54T176 21V120H23Z" fill="#173D32" />
      {Array.from({ length: 14 }, (_, i) => (
        <Path key={i} d={`M0 ${72 + 2.6*i} C70 ${-23 + 4.4*i} 86 ${120 + 2.2*i} 176 ${7 + 3.7*i}`}
          fill="none" stroke="#A1C5AC" strokeWidth="0.8" opacity={0.65 - 0.032*i}/>
      ))}
      {Array.from({ length: 11 }, (_, i) => (
        <Path key={i} d={`M4 ${60 + 4.6*i} C85 ${139 - 1.6*i} 133 ${-2 + 2.3*i} 188 ${58 + 4.5*i}`}
          fill="none" stroke="#EBBF87" strokeWidth="0.9" opacity={0.8 - 0.052*i}/>
      ))}
    </Svg>
  );
}
