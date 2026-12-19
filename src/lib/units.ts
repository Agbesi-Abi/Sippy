export type Unit = 'ml' | 'oz';

const ML_PER_OZ = 29.5735;

/** All amounts are stored in ml; these helpers only change what is displayed. */
export function toDisplay(ml: number, unit: Unit): number {
  return unit === 'ml' ? Math.round(ml) : Math.round((ml / ML_PER_OZ) * 10) / 10;
}

export function fromDisplay(value: number, unit: Unit): number {
  return unit === 'ml' ? Math.round(value) : Math.round(value * ML_PER_OZ);
}

export function formatAmount(ml: number, unit: Unit): string {
  const v = toDisplay(ml, unit);
  const text = unit === 'ml' ? v.toLocaleString() : (Math.round(v)).toLocaleString();
  return `${text} ${unit}`;
}

/** Quick-add presets per unit, stored as ml. */
export function presets(unit: Unit): { ml: number; label: string }[] {
  if (unit === 'oz') {
    return [8, 12, 16].map((oz) => ({ ml: fromDisplay(oz, 'oz'), label: `${oz} oz` }));
  }
  return [150, 250, 500].map((ml) => ({ ml, label: `${ml} ml` }));
}
