import type { GraphicsMode } from '@/core/store/uiStore';

interface SceneLightsProps {
  graphics: GraphicsMode;
}

export function SceneLights({ graphics }: SceneLightsProps) {
  const sunIntensity = graphics === 'Low' ? 1.1 : graphics === 'Medium' ? 1.6 : 1.9;
  return (
    <>
      <hemisphereLight args={['#ffffff', '#6b7a60', graphics === 'Low' ? 0.9 : 1.4]} />
      <directionalLight position={[-400, 900, 600]} intensity={sunIntensity} />
      {graphics !== 'Low' ? (
        <directionalLight position={[600, 400, -300]} intensity={0.35} />
      ) : null}
    </>
  );
}
