/**
 * Generates synthetic MAA ops seed data. Does not modify model/ files.
 * Writes to data/seed and mirrors to public/data/seed for Vite.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSeededRandom, pick, randInt } from '../src/core/utils/seededRandom';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const outDir = path.join(root, 'data', 'seed');
const publicDir = path.join(root, 'public', 'data', 'seed');

const RANDOM_SEED = 20261209;
const SIM_DAY = '2026-12-09';
const FLIGHT_COUNT = 420;

const AIRLINES = [
  { code: '6E', name: 'IndiGo' },
  { code: 'AI', name: 'Air India' },
  { code: 'UK', name: 'Vistara' },
  { code: 'SG', name: 'SpiceJet' },
  { code: 'IX', name: 'Air India Express' },
  { code: 'QP', name: 'Akasa Air' },
  { code: 'SQ', name: 'Singapore Airlines' },
  { code: 'EK', name: 'Emirates' },
  { code: 'QR', name: 'Qatar Airways' },
  { code: 'MH', name: 'Malaysia Airlines' },
] as const;

const DOMESTIC = ['DEL', 'BOM', 'BLR', 'HYD', 'CCU', 'COK', 'TRV', 'GOI', 'PNQ', 'AMD', 'GAU'];
const INTL = ['SIN', 'DXB', 'DOH', 'KUL', 'CMB', 'BKK', 'LHR', 'FRA'];

const AC_TYPES = [
  { type: 'A320', seats: 180 },
  { type: 'A321', seats: 220 },
  { type: 'B738', seats: 189 },
  { type: 'AT72', seats: 70 },
  { type: 'B788', seats: 242 },
  { type: 'A359', seats: 298 },
] as const;

const CONTACT_STANDS = [
  { id: 'Stand_T1_Bay_19', terminal: 'T1' as const, bay: '19', aerobridge: 'Aerobridge_T1_Bay_19' },
  { id: 'Stand_T1_Bay_20', terminal: 'T1' as const, bay: '20', aerobridge: 'Aerobridge_T1_Bay_20' },
  { id: 'Stand_T1_Bay_21', terminal: 'T1' as const, bay: '21', aerobridge: 'Aerobridge_T1_Bay_21' },
  { id: 'Stand_T1_Bay_22', terminal: 'T1' as const, bay: '22', aerobridge: 'Aerobridge_T1_Bay_22' },
  { id: 'Stand_T1_Bay_23', terminal: 'T1' as const, bay: '23', aerobridge: 'Aerobridge_T1_Bay_23' },
  { id: 'Stand_T1_Bay_24', terminal: 'T1' as const, bay: '24', aerobridge: 'Aerobridge_T1_Bay_24' },
  { id: 'Stand_T1_Bay_25', terminal: 'T1' as const, bay: '25', aerobridge: 'Aerobridge_T1_Bay_25' },
  { id: 'Stand_T2_Bay_26', terminal: 'T2' as const, bay: '26', aerobridge: 'Aerobridge_T2_Bay_26' },
  { id: 'Stand_T4_Bay_35', terminal: 'T4' as const, bay: '35', aerobridge: 'Aerobridge_T4_Bay_35' },
  { id: 'Stand_T4_Bay_36', terminal: 'T4' as const, bay: '36', aerobridge: 'Aerobridge_T4_Bay_36' },
  { id: 'Stand_T2_Unnumbered', terminal: 'T2' as const, bay: null, aerobridge: 'Aerobridge_T2_Unnumbered' },
];

const UNVERIFIED = [
  { id: 'Stand_T4_Bay_34', terminal: 'T4' as const, bay: '34' },
  { id: 'Stand_T2_Bay_27', terminal: 'T2' as const, bay: '27' },
];

function istIso(day: string, hour: number, minute: number): string {
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  return `${day}T${hh}:${mm}:00+05:30`;
}

function writeJson(dir: string, name: string, data: unknown): void {
  fs.writeFileSync(path.join(dir, name), JSON.stringify(data, null, 2) + '\n', 'utf8');
}

function mirror(name: string): void {
  fs.copyFileSync(path.join(outDir, name), path.join(publicDir, name));
}

function main(): void {
  const rand = createSeededRandom(RANDOM_SEED);
  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(publicDir, { recursive: true });

  const meta = {
    airportIata: 'MAA' as const,
    airportName: 'Chennai International Airport',
    timezone: 'Asia/Kolkata' as const,
    simDay: SIM_DAY,
    randomSeed: RANDOM_SEED,
    generatedAt: new Date().toISOString(),
    notes: 'Synthetic seed for ops digital twin. No real passenger data.',
  };

  const runways = [
    {
      id: 'RWY_07_25',
      modelName: 'Runway_07_25',
      designator: '07/25',
      lengthM: 3661,
      widthM: 45,
      headingTrue: 72.5,
    },
    {
      id: 'RWY_12_30',
      modelName: 'Runway_12_30',
      designator: '12/30',
      lengthM: 2890,
      widthM: 45,
      headingTrue: 122.5,
    },
  ];

  const stands = [
    ...CONTACT_STANDS.map((s) => ({
      id: s.id,
      modelName: s.id,
      terminal: s.terminal,
      bay: s.bay,
      contact: true,
      verified: true,
      estimated: false,
      aerobridge: s.aerobridge,
      apron: 'Apron_Terminals',
      centroid: null,
    })),
    ...UNVERIFIED.map((s) => ({
      id: s.id,
      modelName: s.id,
      terminal: s.terminal,
      bay: s.bay,
      contact: false,
      verified: false,
      estimated: false,
      aerobridge: null,
      apron: 'Apron_Terminals',
      centroid: null,
    })),
    ...Array.from({ length: 24 }, (_, i) => ({
      id: `Stand_Est_${String(i + 1).padStart(2, '0')}`,
      modelName: `Stand_Est_${String(i + 1).padStart(2, '0')}`,
      terminal: null as 'T1' | 'T2' | 'T4' | null,
      bay: null as string | null,
      contact: false,
      verified: false,
      estimated: true,
      aerobridge: null as string | null,
      apron: pick(rand, ['Apron_Terminals', 'Apron_North_01', 'Apron_Cargo_East']),
      centroid: null,
    })),
  ];

  const terminals = [
    {
      id: 'T1' as const,
      modelName: 'Terminal_1',
      name: 'Terminal 1',
      floors: ['T1_L0_Arrival', 'T1_L1_Mezzanine', 'T1_L2_Departure', 'T1_L3_VIP'],
    },
    {
      id: 'T2' as const,
      modelName: 'Terminal_2',
      name: 'Terminal 2',
      floors: [
        'T2_B2_Basement',
        'T2_B1_Basement_Loft',
        'T2_L0_Arrival',
        'T2_L1_Mezzanine',
        'T2_L2_Departure',
        'T2_L3_CIP',
      ],
    },
    {
      id: 'T4' as const,
      modelName: 'Terminal_4',
      name: 'Terminal 4',
      floors: ['T4_L0_Arrival', 'T4_L1_Mezzanine', 'T4_L2_Departure', 'T4_L3_CIP'],
    },
  ];

  const gates = CONTACT_STANDS.filter((s) => s.bay).map((s) => ({
    id: `GATE_${s.terminal}_${s.bay}`,
    label: `${s.terminal} Gate ${s.bay}`,
    terminal: s.terminal,
    standId: s.id,
    poiRef: null,
    kind: 'boarding' as const,
  }));

  const zoneDefs: Array<{
    terminal: 'T1' | 'T2' | 'T4';
    level: string;
    floor: string;
    fn: string;
    capacity: number;
  }> = [
    { terminal: 'T1', level: 'L0', floor: 'T1_L0_Arrival', fn: 'Arrivals_Hall', capacity: 800 },
    { terminal: 'T1', level: 'L2', floor: 'T1_L2_Departure', fn: 'Check_In', capacity: 600 },
    { terminal: 'T1', level: 'L2', floor: 'T1_L2_Departure', fn: 'Security', capacity: 400 },
    { terminal: 'T2', level: 'L0', floor: 'T2_L0_Arrival', fn: 'Arrivals_Hall', capacity: 1200 },
    { terminal: 'T2', level: 'L0', floor: 'T2_L0_Arrival', fn: 'Immigration', capacity: 500 },
    { terminal: 'T2', level: 'L2', floor: 'T2_L2_Departure', fn: 'Check_In', capacity: 900 },
    { terminal: 'T2', level: 'L2', floor: 'T2_L2_Departure', fn: 'Security', capacity: 700 },
    { terminal: 'T2', level: 'L2', floor: 'T2_L2_Departure', fn: 'Food_Court', capacity: 450 },
    { terminal: 'T2', level: 'L1', floor: 'T2_L1_Mezzanine', fn: 'Immigration', capacity: 400 },
    { terminal: 'T4', level: 'L0', floor: 'T4_L0_Arrival', fn: 'Arrivals_Hall', capacity: 700 },
    { terminal: 'T4', level: 'L2', floor: 'T4_L2_Departure', fn: 'Check_In', capacity: 500 },
    { terminal: 'T4', level: 'L2', floor: 'T4_L2_Departure', fn: 'Security', capacity: 350 },
  ];

  const zones = zoneDefs.map((z, i) => {
    const id = `${z.floor}_Z${String(i + 1).padStart(3, '0')}`;
    return {
      id,
      modelName: id,
      terminal: z.terminal,
      level: z.level,
      floor: z.floor,
      label: `${z.terminal} ${z.fn.replace('_', ' ')}`,
      areaM2: Math.round(z.capacity * 1.2),
      function: z.fn,
      capacity: z.capacity,
      centroid: null,
    };
  });

  const queuePoints = [
    {
      id: 'CI_T2_01',
      kind: 'check_in' as const,
      label: 'T2 Check-in Island A',
      terminal: 'T2' as const,
      locationRef: 'T2_L2_Departure_POI_Check_In_01',
      openLanes: 8,
      serviceRatePerMin: 1.2,
      targetWaitMin: 15,
      centroid: null,
    },
    {
      id: 'CI_T1_01',
      kind: 'check_in' as const,
      label: 'T1 Check-in',
      terminal: 'T1' as const,
      locationRef: 'T1_L2_Departure_POI_Check_In_01',
      openLanes: 6,
      serviceRatePerMin: 1.1,
      targetWaitMin: 15,
      centroid: null,
    },
    {
      id: 'CHK_T2_01',
      kind: 'security' as const,
      label: 'T2 Security North',
      terminal: 'T2' as const,
      locationRef: 'T2_L2_Departure_POI_Security_01',
      openLanes: 10,
      serviceRatePerMin: 2.5,
      targetWaitMin: 15,
      centroid: null,
    },
    {
      id: 'CHK_T1_01',
      kind: 'security' as const,
      label: 'T1 Security',
      terminal: 'T1' as const,
      locationRef: 'T1_L2_Departure_POI_Security_01',
      openLanes: 6,
      serviceRatePerMin: 2.2,
      targetWaitMin: 15,
      centroid: null,
    },
    {
      id: 'IMM_T2_01',
      kind: 'immigration' as const,
      label: 'T2 Immigration Arrivals',
      terminal: 'T2' as const,
      locationRef: 'T2_L0_Arrival_POI_Immigration_01',
      openLanes: 12,
      serviceRatePerMin: 1.8,
      targetWaitMin: 20,
      centroid: null,
    },
    {
      id: 'EMI_T2_01',
      kind: 'emigration' as const,
      label: 'T2 Emigration',
      terminal: 'T2' as const,
      locationRef: 'T2_L2_Departure_POI_Immigration_01',
      openLanes: 8,
      serviceRatePerMin: 1.6,
      targetWaitMin: 15,
      centroid: null,
    },
    {
      id: 'BD_T2_01',
      kind: 'bag_drop' as const,
      label: 'T2 Bag Drop',
      terminal: 'T2' as const,
      locationRef: 'T2_L2_Departure_POI_Check_In_02',
      openLanes: 4,
      serviceRatePerMin: 2.0,
      targetWaitMin: 10,
      centroid: null,
    },
    {
      id: 'TAXI_01',
      kind: 'taxi_stand' as const,
      label: 'Cityside Taxi Stand',
      terminal: null,
      locationRef: 'Site_Landside_Taxi',
      openLanes: 5,
      serviceRatePerMin: 3.0,
      targetWaitMin: 10,
      centroid: null,
    },
  ];

  const belts = [
    { id: 'BELT_T1_01', label: 'T1 Belt 1', terminal: 'T1' as const, poiRef: 'T1_L0_Arrival_POI_Baggage_01', currentFlightId: null },
    { id: 'BELT_T1_02', label: 'T1 Belt 2', terminal: 'T1' as const, poiRef: 'T1_L0_Arrival_POI_Baggage_02', currentFlightId: null },
    { id: 'BELT_T2_01', label: 'T2 Belt 1', terminal: 'T2' as const, poiRef: 'T2_L0_Arrival_POI_Baggage_01', currentFlightId: null },
    { id: 'BELT_T2_02', label: 'T2 Belt 2', terminal: 'T2' as const, poiRef: 'T2_L0_Arrival_POI_Baggage_02', currentFlightId: null },
    { id: 'BELT_T2_03', label: 'T2 Belt 3', terminal: 'T2' as const, poiRef: 'T2_L0_Arrival_POI_Baggage_03', currentFlightId: null },
    { id: 'BELT_T4_01', label: 'T4 Belt 1', terminal: 'T4' as const, poiRef: 'T4_L0_Arrival_POI_Baggage_01', currentFlightId: null },
  ];

  const aircraft = Array.from({ length: Math.ceil(FLIGHT_COUNT * 0.55) }, (_, i) => {
    const ac = pick(rand, AC_TYPES);
    const airline = pick(rand, AIRLINES);
    const reg = `VT-${String.fromCharCode(65 + (i % 26))}${String.fromCharCode(65 + ((i * 3) % 26))}${String.fromCharCode(65 + ((i * 7) % 26))}`;
    return {
      id: `AC_${String(i + 1).padStart(4, '0')}`,
      type: ac.type,
      registration: reg,
      airline: airline.code,
      seats: ac.seats,
      initialStandId: pick(rand, stands).id,
      initialPosition: null,
    };
  });

  const flights = [];
  for (let i = 0; i < FLIGHT_COUNT; i++) {
    const airline = pick(rand, AIRLINES);
    const isArrival = rand() < 0.5;
    const intl = rand() < 0.28;
    const remote = intl ? pick(rand, INTL) : pick(rand, DOMESTIC);
    const terminal = intl ? (rand() < 0.7 ? 'T2' : 'T4') : pick(rand, ['T1', 'T2', 'T4'] as const);
    const hour = randInt(rand, 5, 23);
    const minute = randInt(rand, 0, 11) * 5;
    const delay = rand() < 0.22 ? randInt(rand, 5, 75) : 0;
    const ac = aircraft[i % aircraft.length]!;
    const standPool = stands.filter((s) => s.terminal === terminal || s.estimated);
    const stand = pick(rand, standPool.length ? standPool : stands);
    const gate = gates.find((g) => g.standId === stand.id) ?? null;
    const pax = randInt(rand, Math.floor(ac.seats * 0.55), ac.seats);
    const bags = Math.floor(pax * (0.7 + rand() * 0.5));
    const sched = istIso(SIM_DAY, hour, minute);
    const flightNo = `${airline.code}${randInt(rand, 100, 999)}`;
    const status =
      delay > 45
        ? 'Delayed'
        : hour < 7
          ? 'Scheduled'
          : isArrival
            ? pick(rand, ['Inbound', 'Landed', 'TaxiIn', 'AtGate'] as const)
            : pick(rand, ['Scheduled', 'Boarding', 'Pushback', 'TaxiOut', 'Departed'] as const);

    flights.push({
      id: `FL_${String(i + 1).padStart(4, '0')}`,
      flightNo,
      airline: airline.code,
      airlineName: airline.name,
      direction: isArrival ? ('arrival' as const) : ('departure' as const),
      origin: isArrival ? remote : 'MAA',
      destination: isArrival ? 'MAA' : remote,
      sta: isArrival ? sched : undefined,
      std: !isArrival ? sched : undefined,
      eta: isArrival
        ? istIso(SIM_DAY, hour, Math.min(55, minute + delay))
        : undefined,
      etd: !isArrival
        ? istIso(SIM_DAY, hour, Math.min(55, minute + delay))
        : undefined,
      gateId: gate?.id ?? null,
      standId: stand.id,
      terminal,
      status,
      aircraftId: ac.id,
      passengerCount: pax,
      bagCount: bags,
      delayMinutes: delay,
      delayCause: delay > 0 ? pick(rand, ['ATC', 'Weather', 'Late inbound', 'Technical', 'Connection']) : null,
    });
  }

  const bags = [];
  let bagSeq = 1;
  for (const fl of flights.slice(0, 80)) {
    const n = Math.min(12, Math.max(3, Math.floor(fl.bagCount / 40)));
    for (let b = 0; b < n; b++) {
      const tag = `MAA${String(bagSeq).padStart(8, '0')}`;
      const status = pick(rand, [
        'CheckedIn',
        'Screening',
        'Sorting',
        'Loaded',
        'OnBelt',
        'Collected',
        'Mishandled',
      ] as const);
      const belt =
        fl.direction === 'arrival'
          ? belts.find((x) => x.terminal === fl.terminal)?.id ?? null
          : null;
      bags.push({
        id: `BAG_${String(bagSeq).padStart(5, '0')}`,
        tag,
        flightId: fl.id,
        status,
        beltId: status === 'OnBelt' ? belt : null,
        history: [
          {
            status: 'CheckedIn' as const,
            at: istIso(SIM_DAY, 5, 0),
            note: 'Synthetic check-in',
          },
          {
            status,
            at: istIso(SIM_DAY, randInt(rand, 6, 20), randInt(rand, 0, 59)),
          },
        ],
      });
      bagSeq += 1;
    }
  }

  const staff = [];
  const roles = ['Security', 'Check-in', 'Ramp', 'Baggage', 'Supervisor', 'Immigration'];
  const areas = ['T1', 'T2', 'T4', 'Apron', 'Cargo'];
  let staffId = 1;
  for (const area of areas) {
    for (const role of roles) {
      const n = randInt(rand, 4, 18);
      for (let i = 0; i < n; i++) {
        staff.push({
          id: `STF_${String(staffId++).padStart(4, '0')}`,
          role,
          area,
          terminal: area.startsWith('T') ? (area as 'T1' | 'T2' | 'T4') : null,
          onDuty: rand() > 0.15,
        });
      }
    }
  }

  const vehicles = Array.from({ length: 40 }, (_, i) => {
    const kind = pick(rand, ['tug', 'bus', 'fuel_truck', 'belt_loader', 'pushback'] as const);
    return {
      id: `VEH_${String(i + 1).padStart(3, '0')}`,
      kind,
      label: `${kind.replace('_', ' ')} ${i + 1}`,
      status: pick(rand, ['Idle', 'EnRoute', 'Busy', 'Maintenance'] as const),
      position: [rand() * 800 - 200, 0, rand() * 600 - 400] as [number, number, number],
    };
  });

  const equipment = [
    ...CONTACT_STANDS.filter((s) => s.aerobridge).map((s) => ({
      id: s.aerobridge!,
      modelName: s.aerobridge,
      kind: 'jet_bridge' as const,
      label: `Jet bridge ${s.terminal} Bay ${s.bay ?? '?'}`,
      terminal: s.terminal,
      status: rand() < 0.05 ? ('Maintenance' as const) : ('Up' as const),
    })),
    {
      id: 'ESC_T2_01',
      modelName: 'T2-ESC-ESC24',
      kind: 'escalator' as const,
      label: 'T2 Escalator ESC24',
      terminal: 'T2' as const,
      status: 'Up' as const,
    },
    {
      id: 'LFT_T2_01',
      modelName: 'T2-LFT-L13',
      kind: 'lift' as const,
      label: 'T2 Lift L13',
      terminal: 'T2' as const,
      status: 'Up' as const,
    },
    {
      id: 'XRAY_T2_01',
      modelName: null,
      kind: 'xray' as const,
      label: 'T2 Security X-ray 1',
      terminal: 'T2' as const,
      status: 'Up' as const,
    },
    {
      id: 'XRAY_T2_02',
      modelName: null,
      kind: 'xray' as const,
      label: 'T2 Security X-ray 2',
      terminal: 'T2' as const,
      status: 'Down' as const,
    },
    ...belts.map((b) => ({
      id: `EQ_${b.id}`,
      modelName: null,
      kind: 'belt' as const,
      label: b.label,
      terminal: b.terminal,
      status: 'Up' as const,
    })),
  ];

  const weather = Array.from({ length: 24 }, (_, h) => {
    const windDir = randInt(rand, 40, 100);
    const active =
      windDir >= 45 && windDir < 135 ? (rand() < 0.5 ? '07' : '12') : windDir < 225 ? '25' : '30';
    const rain = h >= 15 && h <= 18 ? rand() * 4 : rand() * 0.3;
    return {
      time: istIso(SIM_DAY, h, 0),
      windDirDeg: windDir,
      windKt: randInt(rand, 4, 18),
      visibilityM: rain > 2 ? randInt(rand, 2000, 5000) : randInt(rand, 6000, 10000),
      tempC: randInt(rand, 26, 34),
      precipMm: Math.round(rain * 10) / 10,
      conditions:
        rain > 2
          ? ('Rain' as const)
          : rain > 0.8
            ? ('Clouds' as const)
            : ('Clear' as const),
      activeRunwayHint: active as '07' | '25' | '12' | '30',
    };
  });

  const alerts = [
    {
      id: 'ALT_SEED_001',
      severity: 'Warning' as const,
      area: 'T2 Security',
      type: 'equipment_down' as const,
      message: 'X-ray lane 2 down — longer security wait possible',
      locationRef: 'XRAY_T2_02',
      createdAt: istIso(SIM_DAY, 8, 15),
      acknowledged: false,
      resolved: false,
      note: null,
    },
    {
      id: 'ALT_SEED_002',
      severity: 'Info' as const,
      area: 'Airside',
      type: 'weather' as const,
      message: 'Afternoon rain expected; visibility may drop after 15:00 IST',
      locationRef: 'Runway_07_25',
      createdAt: istIso(SIM_DAY, 7, 0),
      acknowledged: false,
      resolved: false,
      note: null,
    },
  ];

  const files: Record<string, unknown> = {
    'meta.json': meta,
    'runways.json': runways,
    'stands.json': stands,
    'gates.json': gates,
    'terminals.json': terminals,
    'zones.json': zones,
    'queue_points.json': queuePoints,
    'flights.json': flights,
    'aircraft.json': aircraft,
    'bags.json': bags,
    'belts.json': belts,
    'staff.json': staff,
    'vehicles.json': vehicles,
    'equipment.json': equipment,
    'weather.json': weather,
    'alerts.seed.json': alerts,
  };

  for (const [name, data] of Object.entries(files)) {
    writeJson(outDir, name, data);
    mirror(name);
  }

  console.log(`Generated ${Object.keys(files).length} seed files → ${outDir}`);
  console.log(`Mirrored to ${publicDir}`);
  console.log(`Flights: ${flights.length}, Aircraft: ${aircraft.length}, Bags: ${bags.length}`);
}

main();
