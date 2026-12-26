import Svg, { Path } from 'react-native-svg';

const paths = {
  camera: 'M4 7h3l2-3h6l2 3h3q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 2-2 M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  gallery: 'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2 M3 17l5-5 4 4 4-6 5 6 M10 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  sheet: 'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2 M3 9h18 M3 15h18 M10 9v12',
  pdf: 'M5 3h9l5 5v13H5z M14 3v6h5M9 13h6m-6 4h4',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M2 12h20 M12 2c-6 6-6 14 0 20 6-6 6-14 0-20',
  user: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21v-2c0-7 16-7 16 0v2',
  lock: 'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2 M8 10V7a4 4 0 1 1 8 0v3 M12 14v3',
  eye: 'M2 12Q12-3 22 12 12 27 2 12 M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  hide: 'M3 3l18 18 M3 9l-1 3q5 8 13 6 M9 6q8-2 13 6l-2 3',
  forward: 'M4 12h16m-7-7 7 7-7 7',
  down: 'M6 9l6 6 6-6',
  next: 'M9 5l7 7-7 7',
  exit: 'M11 4H4v16h7 M9 12h12m-5-5 5 5-5 5',
  close: 'M5 5l14 14M5 19 19 5',
  check: 'M4 12l5 5L20 6',
  pencil: 'M4 16 16 4l4 4-12 12H4z M13 7l4 4',
  scan: 'M3 8V4h5m8 0h5v4m0 8v4h-5m-8 0H3v-4 M2 12h20',
};
export type Glyph = keyof typeof paths;
export function Icon({ name, tint, size=21, flip=false }: {name:Glyph; tint:string; size?:number; flip?:boolean}) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" style={flip ? {transform:[{scaleX:-1}]} : undefined}>
    <Path d={paths[name]} fill="none" stroke={tint} strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round"/>
  </Svg>;
}
