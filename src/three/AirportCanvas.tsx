import { Canvas } from '@react-three/fiber';
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Vector3 } from 'three';
import { flightForStand } from '@/core/flights/selection';
import {
  useAircraftMotionStore,
  useFlightsStore,
  useUiStore,
} from '@/core/store';
import { AirportModel } from './AirportModel';
import { AdaptiveQuality } from './AdaptiveQuality';
import { CameraRig } from './CameraRig';
import { CAMERA_PRESET_LIST, DEFAULT_CAMERA } from './cameraPresets';
import { LoadingProgressOverlay } from './LoadingProgress';
import { SceneLights } from './SceneLights';
import { FpsHud } from './FpsHud';
import { FpsSampler } from './FpsSampler';
import { AircraftLayer } from './AircraftLayer';
import { VehicleLayer } from './VehicleLayer';
import { WeatherEffects } from './WeatherEffects';
import { useFpsStore } from './fpsStore';
import type { CameraPresetId, PickedObjectInfo } from './types';

export function AirportCanvas() {
  const graphics = useUiStore((s) => s.graphics);
  const selectedName = useUiStore((s) => s.selectedObjectName);
  const setSelectedObjectName = useUiStore((s) => s.setSelectedObjectName);
  const setSelectedObjectMeta = useUiStore((s) => s.setSelectedObjectMeta);
  const setFocusedTerminal = useUiStore((s) => s.setFocusedTerminal);
  const setRightPanelOpen = useUiStore((s) => s.setRightPanelOpen);
  const flights = useFlightsStore((s) => s.flights);
  const selectedFlightId = useFlightsStore((s) => s.selectedFlightId);
  const setSelectedFlightId = useFlightsStore((s) => s.setSelectedFlightId);
  const motions = useAircraftMotionStore((s) => s.motions);
  const cameraFocus = useUiStore((s) => s.cameraFocus);
  const effectiveGraphics = useFpsStore((s) => s.effectiveGraphics);

  const [presetId, setPresetId] = useState<CameraPresetId | null>(null);
  const [flyTo, setFlyTo] = useState<Vector3 | null>(null);

  const drawGraphics =
    graphics === 'Low' || effectiveGraphics === 'Low'
      ? 'Low'
      : graphics === 'Medium' || effectiveGraphics === 'Medium'
        ? 'Medium'
        : 'High';

  const dpr = useMemo<[number, number]>(() => {
    if (drawGraphics === 'Low') return [0.5, 0.85];
    if (drawGraphics === 'Medium') return [0.75, 1.15];
    return [1, 1.5];
  }, [drawGraphics]);

  // When a flight is selected from boards/strips, fly camera to its 3D position
  useEffect(() => {
    if (!selectedFlightId) return;
    const m = motions.find((x) => x.flightId === selectedFlightId && x.visible);
    if (!m) return;
    setFlyTo(new Vector3(m.position[0], m.position[1], m.position[2]));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only refocus when selection changes
  }, [selectedFlightId]);

  useEffect(() => {
    if (selectedFlightId) setFocusedTerminal(null);
  }, [selectedFlightId, setFocusedTerminal]);

  useEffect(() => {
    if (!cameraFocus) return;
    if (cameraFocus.position) {
      const [x, y, z] = cameraFocus.position;
      setFlyTo(new Vector3(x, y, z));
    } else if (cameraFocus.presetId) {
      setPresetId(cameraFocus.presetId);
    }
    if (cameraFocus.objectName) setSelectedObjectName(cameraFocus.objectName);
  }, [cameraFocus, setSelectedObjectName]);

  const onPick = useCallback(
    (info: PickedObjectInfo | null) => {
      if (!info) {
        setSelectedObjectName(null);
        setSelectedObjectMeta(null);
        setFocusedTerminal(null);
        return;
      }
      const terminal = info.userData.terminal;
      if (
        info.type === 'terminal' &&
        (terminal === 'T1' || terminal === 'T2' || terminal === 'T4')
      ) {
        setFocusedTerminal(terminal);
        setSelectedFlightId(null);
        setSelectedObjectName(null);
        setSelectedObjectMeta({
          name: info.name,
          type: 'terminal',
          userData: { terminal },
        });
        setRightPanelOpen(true);
        return;
      }
      setFocusedTerminal(null);
      setSelectedObjectName(info.name);
      setSelectedObjectMeta({
        name: info.name,
        type: info.type,
        userData: info.userData,
      });
      setRightPanelOpen(true);

      // Stand / aerobridge → linked flight (bidirectional highlight)
      if (
        info.name.startsWith('Stand_') ||
        info.type === 'stand' ||
        info.type === 'aerobridge'
      ) {
        const standName =
          info.type === 'aerobridge' && typeof info.userData.stand === 'string'
            ? String(info.userData.stand)
            : info.name;
        const linked = flightForStand(flights, motions, standName);
        if (linked) {
          setSelectedFlightId(linked.id);
          setSelectedObjectMeta(null);
          setSelectedObjectName(linked.standId ?? standName);
        }
      }
    },
    [
      flights,
      motions,
      setRightPanelOpen,
      setSelectedFlightId,
      setSelectedObjectMeta,
      setFocusedTerminal,
      setSelectedObjectName,
    ],
  );

  const onReady = useCallback(() => {
    // reserved for taxi-graph extraction
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0a0e17]">
      <div className="absolute left-3 top-3 z-10 flex max-w-[calc(100%-1.5rem)] flex-wrap gap-1">
        {CAMERA_PRESET_LIST.map((p) => (
          <button
            key={p.id}
            type="button"
            className="min-h-tap rounded border border-border bg-panel/90 px-2 text-xs text-ink hover:border-accent hover:bg-panel-2"
            onClick={() => setPresetId(p.id)}
          >
            {p.label}
          </button>
        ))}
      </div>

      <LoadingProgressOverlay />
      <FpsHud />
      <div className="pointer-events-none absolute bottom-3 right-3 z-10 rounded border border-border bg-panel/80 px-2 py-1 text-[10px] text-muted">
        Click a terminal · green &lt;60% · amber 60–85% · red &gt;85%
      </div>

      <Canvas
        className="h-full w-full"
        dpr={dpr}
        frameloop="always"
        performance={{ min: 0.4, max: 1, debounce: 200 }}
        gl={{
          antialias: drawGraphics === 'High',
          powerPreference: 'high-performance',
          // log-depth is expensive; site scale fits a normal depth buffer
          logarithmicDepthBuffer: false,
          stencil: false,
          depth: true,
          alpha: false,
        }}
        camera={{
          position: DEFAULT_CAMERA.position,
          fov: DEFAULT_CAMERA.fov,
          near: DEFAULT_CAMERA.near,
          far: DEFAULT_CAMERA.far,
        }}
        onPointerMissed={() => onPick(null)}
      >
        <color attach="background" args={['#0a0e17']} />
        <fog attach="fog" args={['#0a0e17', 4000, 18000]} />
        <SceneLights graphics={drawGraphics} />
        <WeatherEffects />
        <FpsSampler />
        <AdaptiveQuality />
        <CameraRig
          presetId={presetId}
          onPresetApplied={() => setPresetId(null)}
          flyToTarget={flyTo}
          onFlyToDone={() => setFlyTo(null)}
        />
        <Suspense fallback={null}>
          <AirportModel
            graphics={drawGraphics}
            selectedName={selectedName}
            onPick={onPick}
            onReady={onReady}
          />
          <AircraftLayer />
          <VehicleLayer />
        </Suspense>
      </Canvas>
    </div>
  );
}
