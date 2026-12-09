/** Maps master-prompt aliases to actual Blender/GLB object names. */
export const MODEL_IDS = {
  runways: {
    RWY_07_25: 'Runway_07_25',
    RWY_12_30: 'Runway_12_30',
  },
  terminals: {
    TERM_T1: 'Terminal_1',
    TERM_T2: 'Terminal_2',
    TERM_T4: 'Terminal_4',
  },
  aprons: {
    terminals: 'Apron_Terminals',
    cargoEast: 'Apron_Cargo_East',
  },
} as const;

export type TerminalCode = 'T1' | 'T2' | 'T4';

export function terminalTitle(code: TerminalCode): string {
  if (code === 'T1') return 'Terminal 1';
  if (code === 'T2') return 'Terminal 2';
  return 'Terminal 4';
}

export function terminalCodeFromModelName(name: string): TerminalCode | null {
  if (name.includes('Terminal_1') || name.startsWith('T1_')) return 'T1';
  if (name.includes('Terminal_2') || name.startsWith('T2_')) return 'T2';
  if (name.includes('Terminal_4') || name.startsWith('T4_')) return 'T4';
  return null;
}

export function promptAliasForModelName(modelName: string): string | null {
  for (const [alias, name] of Object.entries(MODEL_IDS.runways)) {
    if (name === modelName) return alias;
  }
  for (const [alias, name] of Object.entries(MODEL_IDS.terminals)) {
    if (name === modelName) return alias;
  }
  return null;
}
