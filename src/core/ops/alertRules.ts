import type { Alert, AlertType, Equipment, Flight, Severity } from '@/core/schemas';
import type { BagLive, BeltLive } from '@/core/sim/baggageModel';
import type { ZoneOccupancy } from '@/core/sim/crowdModel';
import type { QueueLive } from '@/core/sim/queueModel';
import type { AircraftMotion } from '@/core/sim/types';
import type { WeatherNow } from './weather';

export const DELAY_ALERT_MINUTES = 30;

export interface AlertRuleInput {
  simTimeMs: number;
  flights: Flight[];
  aircraft: AircraftMotion[];
  equipment: Equipment[];
  zoneOccupancy: ZoneOccupancy[];
  queueLive: QueueLive[];
  belts: BeltLive[];
  bags: BagLive[];
  weather: WeatherNow | null;
  seedAlerts: Alert[];
}

const ACTIVE_GATE = new Set(['AtGate', 'Boarding', 'TaxiIn']);

function alert(
  id: string,
  severity: Severity,
  area: string,
  type: AlertType,
  message: string,
  locationRef: string | null,
  simTimeMs: number,
): Alert {
  return {
    id,
    severity,
    area,
    type,
    message,
    locationRef,
    createdAt: new Date(simTimeMs).toISOString(),
    acknowledged: false,
    resolved: false,
    note: null,
  };
}

/** Derive the live alert feed. Pure and deterministic. */
export function deriveAlerts(input: AlertRuleInput): Alert[] {
  const out: Alert[] = [];
  const seen = new Set<string>();
  const push = (a: Alert) => {
    if (seen.has(a.id)) return;
    seen.add(a.id);
    out.push(a);
  };

  for (const seed of input.seedAlerts) {
    const at = Date.parse(seed.createdAt);
    if (Number.isFinite(at) && at > input.simTimeMs) continue;
    push({ ...seed, note: seed.note ?? null });
  }

  for (const eq of input.equipment) {
    if (eq.status === 'Up') continue;
    const down = eq.status === 'Down';
    push(
      alert(
        `eq:${eq.id}`,
        down ? 'Critical' : 'Warning',
        eq.terminal ? `${eq.terminal} ${eq.kind}` : eq.kind,
        'equipment_down',
        `${eq.label} is ${eq.status}`,
        eq.modelName ?? eq.id,
        input.simTimeMs,
      ),
    );
  }

  const reds = input.zoneOccupancy.filter((z) => z.level === 'red').slice(0, 6);
  for (const z of reds) {
    push(
      alert(
        `crowd:${z.zoneId}`,
        'Critical',
        z.terminal,
        'overcrowding',
        `${z.label} at ${Math.round(z.occupancyPct)}% (${z.headcount}/${z.capacity})`,
        z.modelName,
        input.simTimeMs,
      ),
    );
  }

  for (const q of input.queueLive.filter((q) => q.waitMin > q.targetWaitMin).slice(0, 6)) {
    push(
      alert(
        `queue:${q.id}`,
        'Warning',
        q.terminal ?? q.label,
        'long_queue',
        `${q.label} wait ${q.waitMin} min (target ${q.targetWaitMin})`,
        q.id,
        input.simTimeMs,
      ),
    );
  }

  for (const belt of input.belts) {
    if (!belt.currentFlightId || belt.bagsOnBelt < 6) continue;
    push(
      alert(
        `belt:${belt.id}`,
        'Warning',
        belt.terminal,
        'baggage_jam',
        `${belt.label}: ${belt.bagsOnBelt} bags on belt (${belt.currentFlightNo ?? 'flight'})`,
        belt.poiRef ?? belt.id,
        input.simTimeMs,
      ),
    );
  }

  const mishandled = input.bags.filter((b) => b.status === 'Mishandled').length;
  if (mishandled >= 4) {
    push(
      alert(
        'bags:mishandled',
        'Warning',
        'BHS',
        'baggage_jam',
        `${mishandled} mishandled bags in the system`,
        null,
        input.simTimeMs,
      ),
    );
  }

  const delayed = input.flights
    .filter(
      (f) =>
        f.delayMinutes >= DELAY_ALERT_MINUTES &&
        f.status !== 'Departed' &&
        f.status !== 'Cancelled' &&
        f.status !== 'Diverted' &&
        f.status !== 'TakeOff',
    )
    .sort((a, b) => b.delayMinutes - a.delayMinutes)
    .slice(0, 5);
  for (const f of delayed) {
    push(
      alert(
        `delay:${f.id}`,
        f.delayMinutes >= 60 ? 'Critical' : 'Warning',
        f.terminal,
        'flight_delay',
        `${f.flightNo} delayed ${f.delayMinutes} min${f.delayCause ? ` (${f.delayCause})` : ''}`,
        f.id,
        input.simTimeMs,
      ),
    );
  }

  const atStand = new Map<string, Flight[]>();
  for (const f of input.flights) {
    if (!f.standId || !ACTIVE_GATE.has(f.status)) continue;
    const list = atStand.get(f.standId) ?? [];
    list.push(f);
    atStand.set(f.standId, list);
  }
  for (const [standId, list] of atStand) {
    if (list.length < 2) continue;
    push(
      alert(
        `gate:${standId}`,
        'Critical',
        list[0]!.terminal,
        'gate_conflict',
        `${list.map((f) => f.flightNo).join(' & ')} both at ${standId}`,
        list[0]!.id,
        input.simTimeMs,
      ),
    );
  }

  const onRunway = new Map<string, AircraftMotion[]>();
  for (const ac of input.aircraft) {
    if (!ac.runwayId) continue;
    if (ac.phase !== 'Landing' && ac.phase !== 'TakeOff') continue;
    const list = onRunway.get(ac.runwayId) ?? [];
    list.push(ac);
    onRunway.set(ac.runwayId, list);
  }
  for (const [runwayId, list] of onRunway) {
    if (list.length < 2) continue;
    push(
      alert(
        `rwy:${runwayId}`,
        'Critical',
        'Airside',
        'runway_incursion_risk',
        `${list.map((a) => a.flightNo).join(' & ')} on ${runwayId}`,
        runwayId.includes('12') ? 'Runway_12_30' : 'Runway_07_25',
        input.simTimeMs,
      ),
    );
  }

  const wx = input.weather;
  if (wx?.obs && (wx.rain || wx.fog || wx.obs.conditions === 'Thunderstorm')) {
    const severe = wx.fog || wx.obs.conditions === 'Thunderstorm' || wx.obs.visibilityM < 2000;
    push(
      alert(
        `wx:${wx.obs.conditions}`,
        severe ? 'Warning' : 'Info',
        'Airside',
        'weather',
        `${wx.obs.conditions}, wind ${wx.obs.windDirDeg}°/${wx.obs.windKt} kt, vis ${wx.obs.visibilityM} m — active RWY ${wx.activeRunway}`,
        wx.activeRunway === '12' || wx.activeRunway === '30' ? 'Runway_12_30' : 'Runway_07_25',
        input.simTimeMs,
      ),
    );
  }

  const rank: Record<Severity, number> = { Critical: 0, Warning: 1, Info: 2 };
  return out.sort((a, b) => rank[a.severity] - rank[b.severity] || a.id.localeCompare(b.id));
}
