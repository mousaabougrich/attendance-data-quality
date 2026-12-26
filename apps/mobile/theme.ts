import { useColorScheme } from 'react-native';

const day = {
  dark: false, white: '#FFFDF9', paper: '#F5F2ED', surface: '#FFFFFF', ink: '#1C2133',
  muted: '#606476', line: '#E3DFDA', orange: '#B13909', deep: '#692206',
  peach: '#FFE6D3', hero: '#FFD0A3', button: '#C1430B', onButton: '#FFFFFF',
  shade: '#68270620', mint: '#D6F4E8', green: '#11644F', danger: '#B72924',
};
const night: typeof day = {
  dark: true, white: '#11131C', paper: '#1E2230', surface: '#202432', ink: '#FCF8F4',
  muted: '#BEC3D2', line: '#383E4D', orange: '#FFAD75', deep: '#FFE3D0',
  peach: '#3C291F', hero: '#743B24', button: '#FF9255', onButton: '#231509',
  shade: '#00000066', mint: '#173831', green: '#89E6C6', danger: '#FFABA7',
};
export type Palette = typeof day;
export function usePalette() {
  return useColorScheme() === 'dark' ? night : day;
}
export const layout = {
  inset: 20, gap: 12,
  title: {fontSize: 27, fontWeight: '800', letterSpacing: -0.7},
} as const;

export function themed<T>(create: (palette: Palette) => T) {
  const styles = {day: create(day), night: create(night)};
  return function useStyles() { return usePalette().dark ? styles.night : styles.day; };
}
