import { create } from 'zustand';
import type { TerminalCode } from '@/core/data/modelIds';

export type ModuleId =
  | 'overview'
  | 'flights'
  | 'terminal'
  | 'queues'
  | 'baggage'
  | 'resources'
  | 'alerts'
  | 'weather'
  | 'settings'
  | 'scene3d';

export type GraphicsMode = 'Low' | 'Medium' | 'High';
export type ThemeMode = 'dark' | 'light';
export type LocaleId = 'en' | 'ta';

function defaultGraphics(): GraphicsMode {
  if (typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches) {
    return 'Low';
  }
  return 'Medium';
}

export type CameraPresetId =
  | 'tower'
  | 'rwy_07_25'
  | 'rwy_12_30'
  | 'terminals'
  | 'apron'
  | 'cargo';

export interface CameraFocus {
  seq: number;
  presetId: CameraPresetId | null;
  objectName: string | null;
  position: [number, number, number] | null;
}

export interface SelectedObjectMeta {
  name: string;
  type: string | null;
  userData: Record<string, unknown>;
}

interface UiState {
  activeModule: ModuleId;
  rightPanelOpen: boolean;
  bottomDrawerOpen: boolean;
  selectedObjectName: string | null;
  selectedObjectMeta: SelectedObjectMeta | null;
  focusedTerminal: TerminalCode | null;
  focusedZoneId: string | null;
  theme: ThemeMode;
  locale: LocaleId;
  graphics: GraphicsMode;
  seedError: string | null;
  seedLoading: boolean;
  cameraFocus: CameraFocus | null;
  setActiveModule: (id: ModuleId) => void;
  setRightPanelOpen: (open: boolean) => void;
  setBottomDrawerOpen: (open: boolean) => void;
  setSelectedObjectName: (name: string | null) => void;
  setSelectedObjectMeta: (meta: SelectedObjectMeta | null) => void;
  setFocusedTerminal: (terminal: TerminalCode | null) => void;
  setFocusedZoneId: (zoneId: string | null) => void;
  setTheme: (theme: ThemeMode) => void;
  setLocale: (locale: LocaleId) => void;
  setGraphics: (graphics: GraphicsMode) => void;
  setSeedError: (msg: string | null) => void;
  setSeedLoading: (loading: boolean) => void;
  requestCameraFocus: (focus: Omit<CameraFocus, 'seq'>) => void;
}

export const useUiStore = create<UiState>((set) => ({
  activeModule: 'overview',
  rightPanelOpen: true,
  bottomDrawerOpen: true,
  selectedObjectName: null,
  selectedObjectMeta: null,
  focusedTerminal: null,
  focusedZoneId: null,
  theme: 'dark',
  locale: 'en',
  graphics: defaultGraphics(),
  seedError: null,
  seedLoading: true,
  cameraFocus: null,
  setActiveModule: (id) => set({ activeModule: id }),
  setRightPanelOpen: (open) => set({ rightPanelOpen: open }),
  setBottomDrawerOpen: (open) => set({ bottomDrawerOpen: open }),
  setSelectedObjectName: (name) => set({ selectedObjectName: name }),
  setSelectedObjectMeta: (meta) => set({ selectedObjectMeta: meta }),
  setFocusedTerminal: (focusedTerminal) => set({ focusedTerminal, focusedZoneId: null }),
  setFocusedZoneId: (focusedZoneId) => set({ focusedZoneId }),
  setTheme: (theme) => set({ theme }),
  setLocale: (locale) => set({ locale }),
  setGraphics: (graphics) => set({ graphics }),
  setSeedError: (msg) => set({ seedError: msg }),
  setSeedLoading: (loading) => set({ seedLoading: loading }),
  requestCameraFocus: (focus) =>
    set((state) => ({
      cameraFocus: {
        seq: (state.cameraFocus?.seq ?? 0) + 1,
        presetId: focus.presetId,
        objectName: focus.objectName,
        position: focus.position ?? null,
      },
    })),
}));
