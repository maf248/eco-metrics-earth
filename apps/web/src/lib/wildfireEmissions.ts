import { formatTotal } from '@/lib/formatNumber';

const TONNES_PER_MILLION = 1_000_000;
/** Below this many million tonnes, three decimals would print zero for a real amount. */
const SMALLEST_SHOWN = 0.0005;

export const toMillionTonnes = (tonnes: number): number => tonnes / TONNES_PER_MILLION;

/** Tonnes as million tonnes: `4,620`, `29.9`, `0.004`, and `< 0.001` for less. */
export function formatMillionTonnes(tonnes: number): string {
  const millions = toMillionTonnes(tonnes);
  return millions > 0 && millions < SMALLEST_SHOWN ? '< 0.001' : formatTotal(millions);
}
