export interface PlateCount {
  weight: number;
  count: number;
}

export interface PlateCalculationResult {
  targetWeight: number;
  barWeight: number;
  achievableWeight: number;
  perSide: PlateCount[];
  remainderPerSide: number;
  unit: 'kg' | 'lb';
}

export const KG_PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
export const LB_PLATES = [45, 35, 25, 10, 5, 2.5];

export function calculatePlatesPerSide(
  targetWeight: number,
  barWeight: number,
  unit: 'kg' | 'lb',
  availablePlates: number[] = unit === 'kg' ? KG_PLATES : LB_PLATES
): PlateCalculationResult {
  const sortedPlates = [...availablePlates].sort((a, b) => b - a);
  if (targetWeight <= barWeight) {
    return {
      targetWeight,
      barWeight,
      achievableWeight: barWeight,
      perSide: [],
      remainderPerSide: 0,
      unit,
    };
  }

  let remainingPerSide = (targetWeight - barWeight) / 2;
  const perSide: PlateCount[] = [];

  for (const plate of sortedPlates) {
    if (plate <= 0) continue;
    const count = Math.floor((remainingPerSide + 1e-6) / plate);
    if (count > 0) {
      perSide.push({ weight: plate, count });
      remainingPerSide -= count * plate;
    }
  }

  const loadedPerSide = perSide.reduce((sum, p) => sum + p.weight * p.count, 0);
  const achievableWeight = Math.round((barWeight + loadedPerSide * 2) * 100) / 100;

  return {
    targetWeight,
    barWeight,
    achievableWeight,
    perSide,
    remainderPerSide: Math.round(Math.max(0, remainingPerSide) * 100) / 100,
    unit,
  };
}
