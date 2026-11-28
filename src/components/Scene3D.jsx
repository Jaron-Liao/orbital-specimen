import {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  Environment,
  Html,
  Lightformer,
  OrbitControls,
  useGLTF,
  useProgress,
} from '@react-three/drei';
import { EffectComposer, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { HOTSPOTS } from '../data/probe';
import {
  applyKeyboardOrbit,
  getViewerQuality,
  orbitFromPosition,
  positionFromOrbit,
} from '../utils/viewer';
import StaticProbe from './StaticProbe';

const MODEL_URL = `${import.meta.env.BASE_URL}models/orbital-probe.glb`;
const INITIAL_CAMERA = [6.4, 4.1, 7.8];
const COMPACT_CAMERA = [7.8, 5, 9.5];
const CAMERA_TARGET = [0, -0.05, 0];
const MODEL_SCALE = 0.92;
const EXPLODE_OFFSETS = {
  'structure-body': [0, 0, 0],
  'solar-left': [-0.95, 0.15, 0],
  'solar-right': [0.95, 0.15, 0],
  antenna: [0, 0.9, 0],
  thrusters: [0, -0.72, 0.12],
};

useGLTF.preload(MODEL_URL);

function supportsWebGL2() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2'));
  } catch {
    return false;
  }
}

function LoadingOverlay({ progress }) {
  const roundedProgress = Math.round(progress);

  return (
    <div className="scene-loading" role="status" aria-live="polite">
      <div className="loading-orbit" aria-hidden="true">
        <span />
      </div>
      <p>正在装载标本</p>
      <progress max="100" value={progress} aria-label={`模型加载进度 ${roundedProgress}%`} />
      <span className="loading-value">{roundedProgress.toString().padStart(2, '0')}%</span>
    </div>
  );
}

function ViewerMessage({ mode = 'unavailable' }) {
  const isError = mode === 'error';

  return (
    <div className="viewer-message" role="status">
      <StaticProbe compact />
      <h3>{isError ? '3D 标本暂时无法显示' : '当前为静态结构模式'}</h3>
      <p>
        {isError
          ? '模型加载遇到问题。请刷新页面重试，下方结构热点与概念规格仍可正常阅读。'
          : '浏览器未能启动 WebGL 2。请启用硬件加速或使用现代浏览器；你仍可查看结构热点与概念规格。'}
      </p>
    </div>
  );
}

class SceneErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.hasError ? null : this.props.children;
  }
}

function StageDiagram() {
  return (
    <svg className="stage-diagram" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="46" />
      <circle cx="50" cy="50" r="38" className="stage-diagram__dashed" />
      <path d="M7 50a43 43 0 0 1 43-43" className="stage-diagram__accent" />
      <path d="M93 50a43 43 0 0 1-43 43" className="stage-diagram__teal" />
      <path d="M50 2v7M50 91v7M2 50h7M91 50h7" />
      <path d="M25 25l3 3m44 44 3 3M25 75l3-3m44-44 3-3" />
    </svg>
  );
}

function ProbeModel({ activeHotspot, exploded, onHotspotSelect, onReady, reducedMotion }) {
  const { scene } = useGLTF(MODEL_URL);
  const invalidate = useThree((state) => state.invalidate);
  const model = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((object) => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    return clone;
  }, [scene]);

  const parts = useMemo(
    () =>
      Object.entries(EXPLODE_OFFSETS).flatMap(([name, offset]) => {
        const object = model.getObjectByName(name);
        return object ? [{ object, offset, base: object.position.clone() }] : [];
      }),
    [model],
  );

  useEffect(() => {
    onReady();
  }, [model, onReady]);

  useFrame((state, delta) => {
    let isMoving = false;
    const blend = reducedMotion ? 1 : 1 - Math.exp(-5.5 * delta);

    parts.forEach(({ object, offset, base }) => {
      ['x', 'y', 'z'].forEach((axis, index) => {
        const target = base[axis] + (exploded ? offset[index] : 0);
        const current = object.position[axis];
        const next = THREE.MathUtils.lerp(current, target, blend);
        object.position[axis] = Math.abs(next - target) < 0.001 ? target : next;
        if (object.position[axis] !== target) isMoving = true;
      });
    });

    if (isMoving) state.invalidate();
  });

  return (
    <group scale={MODEL_SCALE}>
      <primitive object={model} />
      {HOTSPOTS.map((hotspot) => (
        <HotspotAnchor
          key={hotspot.id}
          model={model}
          hotspot={hotspot}
          activeId={activeHotspot}
          onSelect={onHotspotSelect}
        />
      ))}
    </group>
  );
}

function HotspotAnchor({ model, hotspot, activeId, onSelect }) {
  const anchor = useRef();
  const invalidate = useThree((state) => state.invalidate);
  const bounds = useMemo(() => new THREE.Box3(), []);
  const center = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    const part = model.getObjectByName(hotspot.part);
    if (anchor.current && part) {
      part.updateWorldMatrix(true, false);
      bounds.setFromObject(part).getCenter(center);
      model.worldToLocal(center);
      if (anchor.current.position.distanceToSquared(center) > 0.000001) {
        anchor.current.position.copy(center);
        invalidate();
      }
    }
  });

  return (
    <group ref={anchor}>
      <Html zIndexRange={[30, 0]} style={{ pointerEvents: 'auto' }}>
        <div className="hotspot-anchor">
          <button
            type="button"
            className="hotspot-pin"
            aria-label={`查看${hotspot.label}热点`}
            aria-pressed={hotspot.id === activeId}
            onClick={() => onSelect(hotspot.id)}
          >
            <span className="hotspot-pin__dot">{hotspot.number}</span>
            <span className="hotspot-pin__label">{hotspot.label}</span>
          </button>
        </div>
      </Html>
    </group>
  );
}

function CameraRig({ controlsRef, resetKey, isCompact }) {
  const { camera, invalidate } = useThree();
  const previousReset = useRef(resetKey);

  useEffect(() => {
    camera.position.set(...(isCompact ? COMPACT_CAMERA : INITIAL_CAMERA));
    camera.fov = isCompact ? 38 : 34;
    camera.updateProjectionMatrix();
    if (controlsRef.current) {
      controlsRef.current.target.set(...CAMERA_TARGET);
      controlsRef.current.update();
      controlsRef.current.saveState();
    }
    invalidate();
  }, [camera, controlsRef, invalidate, isCompact]);

  useEffect(() => {
    if (previousReset.current === resetKey) return;
    controlsRef.current?.reset();
    invalidate();
    previousReset.current = resetKey;
  }, [controlsRef, invalidate, resetKey]);

  return null;
}

function Pedestal({ shadows }) {
  return (
    <group>
      <mesh position={[0, -1.7, 0]} receiveShadow={shadows}>
        <cylinderGeometry args={[2.58, 2.72, 0.12, 80]} />
        <meshStandardMaterial color="#17243a" roughness={0.72} metalness={0.24} />
      </mesh>
      <mesh position={[0, -1.625, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.59, 0.012, 6, 96]} />
        <meshBasicMaterial color="#F06432" />
      </mesh>
      <mesh position={[0, -1.622, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.25, 2.26, 96]} />
        <meshBasicMaterial color="#2E6F7E" transparent opacity={0.8} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function SceneContent({
  activeHotspot,
  autoRotate,
  controlsRef,
  exploded,
  isCompact,
  onHotspotSelect,
  onReady,
  reducedMotion,
  resetKey,
}) {
  const quality = getViewerQuality({ isCompact, reducedMotion });

  return (
    <>
      <hemisphereLight
        args={[isCompact ? '#ffffff' : '#fff4df', '#10182B', isCompact ? 1.9 : 1.65]}
      />
      <directionalLight
        position={[4, 6, 5]}
        intensity={isCompact ? 2.25 : 3.1}
        color={isCompact ? '#ffffff' : '#fff2dc'}
        castShadow={quality.shadows}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-4, 2, -3]} intensity={1.45} color="#8bc4cf" />

      {!isCompact && (
        <Environment resolution={64} frames={1}>
          <Lightformer form="rect" intensity={2.4} color="#fff4df" position={[0, 5, 2]} scale={[8, 4, 1]} />
          <Lightformer form="rect" intensity={1.6} color="#79b6c4" position={[-4, 1, 1]} scale={[3, 6, 1]} />
          <Lightformer form="rect" intensity={1.2} color="#f06432" position={[4, 0, -2]} scale={[2, 4, 1]} />
        </Environment>
      )}

      <Pedestal shadows={quality.shadows} />
      <Suspense fallback={null}>
        <ProbeModel
          exploded={exploded}
          reducedMotion={reducedMotion}
          onReady={onReady}
          activeHotspot={activeHotspot}
          onHotspotSelect={onHotspotSelect}
        />
      </Suspense>

      <OrbitControls
        ref={controlsRef}
        makeDefault
        target={CAMERA_TARGET}
        enablePan={false}
        enableDamping={!reducedMotion}
        dampingFactor={0.065}
        minDistance={6.4}
        maxDistance={15.5}
        minPolarAngle={0.22}
        maxPolarAngle={Math.PI * 0.78}
        autoRotate={autoRotate && !reducedMotion}
        autoRotateSpeed={0.55}
      />
      <CameraRig controlsRef={controlsRef} resetKey={resetKey} isCompact={isCompact} />

      {quality.postprocessing && (
        <EffectComposer multisampling={4} disableNormalPass>
          <Vignette eskil={false} offset={0.2} darkness={0.52} />
        </EffectComposer>
      )}
    </>
  );
}

export default function Scene3D({
  activeHotspot,
  autoRotate,
  exploded,
  isCompact,
  onHotspotSelect,
  onReady,
  onStatusChange,
  reducedMotion,
  resetKey,
  status,
}) {
  const [webglAvailable] = useState(supportsWebGL2);
  const controlsRef = useRef();
  const { progress } = useProgress();
  const quality = getViewerQuality({ isCompact, reducedMotion });
  const handleError = useCallback(() => onStatusChange('error'), [onStatusChange]);

  useEffect(() => {
    if (!webglAvailable) onStatusChange('unavailable');
  }, [onStatusChange, webglAvailable]);

  const handleKeyDown = useCallback(
    (event) => {
      if (event.target !== event.currentTarget) return;
      const controls = controlsRef.current;
      if (!controls) return;

      if (event.key === 'Home') {
        event.preventDefault();
        controls.reset();
        return;
      }

      const orbit = orbitFromPosition(
        controls.object.position.toArray(),
        controls.target.toArray(),
      );
      const nextOrbit = applyKeyboardOrbit(orbit, event.key);
      if (nextOrbit === orbit) return;

      event.preventDefault();
      controls.object.position.set(
        ...positionFromOrbit(nextOrbit, controls.target.toArray()),
      );
      controls.update();
    },
    [],
  );

  const handlePointerDown = useCallback((event) => {
    if (event.target.tagName === 'CANVAS') {
      event.currentTarget.focus({ preventScroll: true });
    }
  }, []);

  return (
    <div
      className="scene-stage"
      data-status={status}
      tabIndex={webglAvailable ? 0 : -1}
      role="group"
      aria-label="三维轨道探测器。拖动旋转，滚轮缩放；方向键旋转，加减键缩放，Home 重置。"
      aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Home"
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
    >
      <StageDiagram />
      <div className="stage-index" aria-hidden="true">
        OP–01 <span>/</span> ORBITAL PROBE
      </div>
      <p className="stage-side-label" aria-hidden="true">
        CONCEPT OBJECT · 2026
      </p>

      <div className="scene-canvas">
        {webglAvailable && (
          <SceneErrorBoundary onError={handleError}>
            <Canvas
              shadows={quality.shadows}
              dpr={quality.dpr}
              frameloop={autoRotate && !reducedMotion ? 'always' : 'demand'}
              camera={{
                position: isCompact ? COMPACT_CAMERA : INITIAL_CAMERA,
                fov: isCompact ? 38 : 34,
                near: 0.1,
                far: 100,
              }}
              gl={{ antialias: quality.antialias, alpha: true, powerPreference: 'high-performance' }}
              onCreated={({ gl }) => {
                gl.toneMapping = THREE.ACESFilmicToneMapping;
                gl.toneMappingExposure = 1.08;
                gl.domElement.addEventListener(
                  'webglcontextlost',
                  (event) => {
                    event.preventDefault();
                    onStatusChange('error');
                  },
                  { once: true },
                );
              }}
            >
              <SceneContent
                activeHotspot={activeHotspot}
                autoRotate={autoRotate}
                controlsRef={controlsRef}
                exploded={exploded}
                isCompact={isCompact}
                onHotspotSelect={onHotspotSelect}
                onReady={onReady}
                reducedMotion={reducedMotion}
                resetKey={resetKey}
              />
            </Canvas>
          </SceneErrorBoundary>
        )}
      </div>

      {!webglAvailable && <ViewerMessage />}
      {webglAvailable && status === 'error' && <ViewerMessage mode="error" />}
      {webglAvailable && status === 'loading' && <LoadingOverlay progress={progress} />}

      <div className="stage-caption" aria-hidden="true">
        <span>拖动旋转 · 滚轮缩放</span>
        <span>DISPLAY SCALE 1:1</span>
      </div>
      <span className="stage-registration" aria-hidden="true">
        RC–01
      </span>
    </div>
  );
}
