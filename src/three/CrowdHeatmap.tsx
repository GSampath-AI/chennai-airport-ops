import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import type { Mesh, Object3D } from 'three';
import { MeshStandardMaterial as StandardMaterial } from 'three';
import { useTerminalStore, useUiStore } from '@/core/store';
import type { TerminalCode } from '@/core/data/modelIds';
import type { GraphicsMode } from '@/core/store/uiStore';
import { ZoneCrowdList } from '@/modules/terminal/ZoneCrowdList';
import { ensureUniqueMaterials } from './prepareScene';
import { levelColor } from './zoneHeatmapAnchors';
import {
  TERMINAL_CENTROIDS,
  buildZoneBands,
  terminalTitle,
  type ZoneBand,
} from './terminalFocus';

interface CrowdHeatmapProps {
  root: Object3D | null;
  graphics?: GraphicsMode;
}

const CODES: TerminalCode[] = ['T1', 'T2', 'T4'];

/**
 * Terminal markers sit on the real buildings. Click one to open its crowd card
 * and pulse occupancy colour on that terminal's floor zones.
 */
export function CrowdHeatmap({ root, graphics = 'Medium' }: CrowdHeatmapProps) {
  const zones = useTerminalStore((s) => s.zones);
  const occupancy = useTerminalStore((s) => s.occupancy);
  const focused = useUiStore((s) => s.focusedTerminal);
  const focusedZoneId = useUiStore((s) => s.focusedZoneId);
  const setFocusedZoneId = useUiStore((s) => s.setFocusedZoneId);
  const setFocusedTerminal = useUiStore((s) => s.setFocusedTerminal);
  const animate = graphics !== 'Low';

  const bands = useMemo(() => {
    if (!root || zones.length === 0) return [];
    return buildZoneBands(
      root,
      zones.map((z) => ({ zoneId: z.id, floor: z.floor, terminal: z.terminal })),
    );
  }, [root, zones]);

  const colorByZone = useMemo(() => {
    const map = new Map<string, string>();
    for (const z of occupancy) map.set(z.zoneId, levelColor(z.level));
    return map;
  }, [occupancy]);

  const visible = focused ? bands.filter((b) => b.terminal === focused) : [];

  return (
    <group>
      {CODES.map((code) => (
        <TerminalBeacon key={code} code={code} active={focused === code} animate={animate} />
      ))}
      {visible.map((band) => {
        const color = colorByZone.get(band.zoneId) ?? '#3ecf8e';
        const emphasized = focusedZoneId == null || focusedZoneId === band.zoneId;
        return (
          <group key={band.zoneId}>
            {graphics === 'High' ? (
              <ZoneTint objects={band.objects} color={color} emphasized={emphasized} animate={animate} />
            ) : null}
            <CrowdSlab band={band} color={color} emphasized={emphasized} animate={animate} />
          </group>
        );
      })}
      {focused ? (
        <Html
          position={[
            TERMINAL_CENTROIDS[focused][0],
            TERMINAL_CENTROIDS[focused][1] + 62,
            TERMINAL_CENTROIDS[focused][2],
          ]}
          center
          distanceFactor={420}
          zIndexRange={[30, 0]}
          style={{ pointerEvents: 'auto' }}
        >
          <div className="w-64 rounded-md border border-accent/50 bg-[#121826]/95 p-2.5 text-ink shadow-xl">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <p className="text-sm font-medium">{terminalTitle(focused)}</p>
              <button
                type="button"
                className="min-h-tap min-w-tap rounded px-2 text-xs text-muted hover:bg-white/10 hover:text-ink"
                onClick={() => setFocusedTerminal(null)}
                aria-label="Close terminal crowd"
              >
                Close
              </button>
            </div>
            <ZoneCrowdList
              terminal={focused}
              activeZoneId={focusedZoneId}
              onSelect={(id) => setFocusedZoneId(focusedZoneId === id ? null : id)}
            />
          </div>
        </Html>
      ) : null}
    </group>
  );
}

function TerminalBeacon({
  code,
  active,
  animate,
}: {
  code: TerminalCode;
  active: boolean;
  animate: boolean;
}) {
  const ring = useRef<Mesh>(null);
  const beam = useRef<Mesh>(null);
  const [x, y, z] = TERMINAL_CENTROIDS[code];

  useFrame(({ clock }) => {
    if (!animate) return;
    const t = clock.elapsedTime;
    if (ring.current) {
      const s = (active ? 1.12 : 1) + Math.sin(t * (active ? 2.4 : 1.4)) * 0.06;
      ring.current.scale.set(s, s, s);
      ring.current.rotation.z = t * (active ? 0.55 : 0.25);
    }
    const beamMat = beam.current?.material;
    if (beamMat && !Array.isArray(beamMat) && 'opacity' in beamMat) {
      beamMat.opacity = 0.18 + Math.sin(t * 2.2) * 0.1;
    }
  });

  return (
    <group position={[x, y, z]} userData={{ terminalBeacon: code }}>
      <mesh ref={ring} position={[0, 1.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[16, 19.5, animate ? 48 : 24]} />
        <meshBasicMaterial
          color={active ? '#3d8bfd' : '#9eb0c8'}
          transparent
          opacity={0.9}
          depthWrite={false}
        />
      </mesh>
      {active ? (
        <mesh ref={beam} position={[0, 32, 0]}>
          <cylinderGeometry args={[0.45, 0.45, 62, 8]} />
          <meshBasicMaterial color="#3d8bfd" transparent opacity={0.25} depthWrite={false} />
        </mesh>
      ) : animate ? (
        <Html center position={[0, 8, 0]} distanceFactor={520} style={{ pointerEvents: 'none' }}>
          <div className="rounded border border-[#9eb0c8]/50 bg-[#121826]/90 px-1.5 py-0.5 font-mono text-[10px] text-[#e8eef8]">
            {code}
          </div>
        </Html>
      ) : null}
    </group>
  );
}

function ZoneTint({
  objects,
  color,
  emphasized,
  animate,
}: {
  objects: Object3D[];
  color: string;
  emphasized: boolean;
  animate: boolean;
}) {
  const mats = useRef<StandardMaterial[]>([]);

  useEffect(() => {
    const touched: StandardMaterial[] = [];
    for (const obj of objects) {
      obj.traverse((child) => {
        const mesh = child as Mesh;
        if (!mesh.isMesh) return;
        ensureUniqueMaterials(mesh);
        const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const mat of list) {
          if (!(mat instanceof StandardMaterial)) continue;
          if (mat.userData._zoneBase == null) {
            mat.userData._zoneBase = mat.emissive.getHex();
            mat.userData._zoneBaseI = mat.emissiveIntensity ?? 0;
          }
          touched.push(mat);
        }
      });
    }
    mats.current = touched;
    for (const mat of touched) {
      mat.emissive.set(color);
      mat.emissiveIntensity = emphasized ? 0.7 : 0.15;
    }
    return () => {
      for (const mat of touched) {
        if (mat.userData._zoneBase == null) continue;
        mat.emissive.setHex(mat.userData._zoneBase as number);
        mat.emissiveIntensity = mat.userData._zoneBaseI as number;
      }
    };
  }, [objects, color, emphasized]);

  useFrame(({ clock }) => {
    if (!animate) return;
    const pulse = 0.75 + Math.sin(clock.elapsedTime * 2.2) * 0.25;
    for (const mat of mats.current) {
      mat.emissive.set(color);
      mat.emissiveIntensity = (emphasized ? 0.7 : 0.15) * pulse;
    }
  });

  return null;
}

function CrowdSlab({
  band,
  color,
  emphasized,
  animate,
}: {
  band: ZoneBand;
  color: string;
  emphasized: boolean;
  animate: boolean;
}) {
  const mesh = useRef<Mesh>(null);
  const mat = useRef<StandardMaterial>(null);
  const born = useRef<number | null>(null);

  useFrame(({ clock }) => {
    if (born.current == null) born.current = clock.elapsedTime;
    const t = clock.elapsedTime;
    const grow = Math.min(1, (t - born.current) / 0.45);
    if (!animate) {
      if (mesh.current) mesh.current.scale.set(1, grow, 1);
      if (mat.current) {
        mat.current.opacity = emphasized ? 0.55 : 0.2;
        mat.current.emissiveIntensity = emphasized ? 0.85 : 0.25;
      }
      return;
    }
    const pulse = 0.32 + Math.sin(t * 2.2 + band.position[0] * 0.01) * 0.1;
    if (mesh.current) {
      const spread = 0.98 + grow * 0.02 + Math.sin(t * 1.6) * 0.012;
      mesh.current.scale.set(spread, grow, spread);
    }
    if (mat.current) {
      mat.current.opacity = (emphasized ? 0.5 + pulse * 0.35 : 0.16) * grow;
      mat.current.emissiveIntensity = emphasized ? 0.85 : 0.25;
    }
  });

  return (
    <mesh
      ref={mesh}
      position={band.position}
      userData={{ crowdOverlay: true }}
      scale={[1, 0.01, 1]}
    >
      <boxGeometry args={band.size} />
      <meshStandardMaterial
        ref={mat}
        color={color}
        emissive={color}
        transparent
        opacity={0.01}
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-2}
        toneMapped={false}
      />
    </mesh>
  );
}
