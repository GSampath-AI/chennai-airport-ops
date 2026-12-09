import type { SimLayout, Vec3 } from './types';

function v(x: number, y: number, z: number): Vec3 {
  return [x, y, z];
}

/** Approximate MAA airside anchors (metres, Y-up) for pathing until GLB centroids are extracted. */
export function buildDefaultLayout(
  standIds: string[],
): SimLayout {
  const stands: Record<string, Vec3> = {
    Stand_T1_Bay_19: v(120, 0, -210),
    Stand_T1_Bay_20: v(145, 0, -205),
    Stand_T1_Bay_21: v(170, 0, -200),
    Stand_T1_Bay_22: v(195, 0, -195),
    Stand_T1_Bay_23: v(220, 0, -190),
    Stand_T1_Bay_24: v(245, 0, -185),
    Stand_T1_Bay_25: v(270, 0, -180),
    Stand_T2_Bay_26: v(320, 0, -230),
    Stand_T2_Bay_27: v(350, 0, -240),
    Stand_T2_Bay_UNNUMBERED_FLB: v(300, 0, -220),
    Stand_T2_Unnumbered: v(300, 0, -220),
    Stand_T4_Bay_34: v(420, 0, -170),
    Stand_T4_Bay_35: v(450, 0, -165),
    Stand_T4_Bay_36: v(480, 0, -160),
  };

  // Fill remaining / estimated stands along northern apron
  let i = 0;
  for (const id of standIds) {
    if (stands[id]) continue;
    const col = i % 8;
    const row = Math.floor(i / 8);
    stands[id] = v(-80 + col * 55, 0, -420 - row * 45);
    i += 1;
  }

  return {
    stands,
    runways: {
      RWY_07_25: {
        id: 'RWY_07_25',
        thresholdA: v(-1600, 0, 40),
        thresholdB: v(1600, 0, 40),
        holdA: v(-1400, 0, 90),
        holdB: v(1400, 0, 90),
      },
      RWY_12_30: {
        id: 'RWY_12_30',
        thresholdA: v(-200, 0, -1100),
        thresholdB: v(900, 0, 200),
        holdA: v(-120, 0, -950),
        holdB: v(780, 0, 120),
      },
    },
    approach: {
      RWY_07_25: v(-2200, 180, 40),
      RWY_12_30: v(-500, 180, -1400),
    },
    departureClimb: {
      RWY_07_25: v(2200, 220, 40),
      RWY_12_30: v(1100, 220, 350),
    },
  };
}

export function headingBetween(a: Vec3, b: Vec3): number {
  const dx = b[0] - a[0];
  const dz = b[2] - a[2];
  return (Math.atan2(dx, -dz) * 180) / Math.PI;
}

export function lerpVec(a: Vec3, b: Vec3, t: number): Vec3 {
  const k = Math.min(1, Math.max(0, t));
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

function horiz(a: Vec3, b: Vec3): number {
  return Math.hypot(b[0] - a[0], b[2] - a[2]);
}

/** Arc-length sample so short taxiway segments are not given the same time as a runway. */
export function samplePath(points: Vec3[], t: number): { position: Vec3; heading: number } {
  if (points.length === 0) return { position: v(0, 0, 0), heading: 0 };
  if (points.length === 1) return { position: points[0]!, heading: 0 };
  const clamped = Math.min(1, Math.max(0, t));
  const lengths: number[] = [0];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += horiz(points[i - 1]!, points[i]!);
    lengths.push(total);
  }
  if (total < 1e-3) return { position: points[0]!, heading: 0 };
  const target = clamped * total;
  let i = 1;
  while (i < lengths.length - 1 && lengths[i]! < target) i += 1;
  const seg = lengths[i]! - lengths[i - 1]!;
  const local = seg > 1e-6 ? (target - lengths[i - 1]!) / seg : 0;
  const a = points[i - 1]!;
  const b = points[i]!;
  return { position: lerpVec(a, b, local), heading: headingBetween(a, b) };
}
