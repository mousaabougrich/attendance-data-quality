import { useColorScheme } from 'react-native';

const day = {
  dark: false, white: '#FFFFFF', paper: '#F6F5F4', surface: '#FFFFFF', ink: '#222124',
  muted: '#686568', line: '#E6E3E2', orange: '#B13909', deep: '#692206',
  peach: '#FFF1E8', hero: '#FFE6D8', button: '#C1430B', onButton: '#FFFFFF',
  shade: '#68270620', mint: '#D6F4E8', green: '#11644F', danger: '#B72924',
};
const night: typeof day = {
  dark: true, white: '#101012', paper: '#1A191B', surface: '#242326', ink: '#FAFAFB',
  muted: '#C8C4C5', line: '#403E40', orange: '#FFAD75', deep: '#FFE3D0',
  peach: '#372D2A', hero: '#251F1E', button: '#FF9255', onButton: '#231509',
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
