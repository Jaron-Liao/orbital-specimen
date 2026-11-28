import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import ControlButton from './components/ControlButton';
import HotspotDetail from './components/HotspotDetail';
import Icon from './components/Icon';
import SpecSheet from './components/SpecSheet';
import StaticProbe from './components/StaticProbe';
import { useMediaQuery } from './hooks/useMediaQuery';

const Scene3D = lazy(() => import('./components/Scene3D'));

const STATUS_LABELS = {
  loading: '装载中',
  ready: '实时 3D',
  unavailable: '静态模式',
  error: '加载失败',
};

const STATUS_HELP = {
  loading: '正在装载本地模型，无需外部图片或模型资源。',
  unavailable: '当前浏览器无法启动 WebGL 2。模型控制已停用，结构热点与概念规格仍可查看。',
  error: '模型未能完成加载。请刷新页面重试，或直接查看下方概念规格。',
};

export default function App() {
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const isCompact = useMediaQuery('(max-width: 760px), (pointer: coarse)');
  const [activeHotspot, setActiveHotspot] = useState('body');
  const [exploded, setExploded] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [viewerStatus, setViewerStatus] = useState('loading');
  const [autoRotate, setAutoRotate] = useState(false);

  useEffect(() => {
    if (reducedMotion || isCompact) setAutoRotate(false);
  }, [reducedMotion, isCompact]);

  const handleStatusChange = useCallback((status) => setViewerStatus(status), []);
  const handleReady = useCallback(() => setViewerStatus('ready'), []);
  const handleReset = useCallback(() => setResetKey((value) => value + 1), []);
  const controlsDisabled = viewerStatus !== 'ready';

  return (
    <>
      <header className="site-header">
        <a className="brand" href="#specimen" aria-label="轨道标本室，返回标本">
          <span className="brand-mark">
            <Icon name="orbit" size={25} />
          </span>
          <span className="brand-name">
            轨道标本室
            <small>ORBITAL CABINET</small>
          </span>
        </a>
        <nav className="main-nav" aria-label="主导航">
          <a href="#specimen">标本</a>
          <a href="#specifications">概念规格</a>
        </nav>
        <p className="edition">
          <span aria-hidden="true" />
          概念档案 OP–01
        </p>
      </header>

      <main>
        <section className="exhibit" id="specimen" aria-labelledby="page-title">
          <div className="exhibit-copy">
            <p className="eyebrow">
              <span aria-hidden="true" />
              微型轨道探测器 · 概念标本
            </p>
            <h1 id="page-title">
              一枚可探索的
              <span>轨道标本。</span>
            </h1>
            <p className="intro">
              这不是一次任务复刻，而是一件关于微型轨道探索的概念标本。旋转它、拆开它，查看每个结构如何彼此连接。
            </p>
            <div className="interaction-note">
              <span>探索方式</span>
              <p>拖动旋转，滚轮或双指缩放；点击标记阅读结构热点。</p>
            </div>
          </div>

          <div className="exhibit-viewer">
            <div className="viewer-heading">
              <div>
                <p className="micro-label">SPECIMEN OP–01</p>
                <h2>微型轨道探测器</h2>
              </div>
              <p className="viewer-state" data-status={viewerStatus}>
                <span aria-hidden="true" />
                {STATUS_LABELS[viewerStatus]}
              </p>
            </div>

            <Suspense
              fallback={
                <div className="scene-stage scene-stage--loading" role="status">
                  <StaticProbe compact />
                  <p>正在准备 3D 标本…</p>
                </div>
              }
            >
              <Scene3D
                activeHotspot={activeHotspot}
                autoRotate={autoRotate}
                exploded={exploded}
                isCompact={isCompact}
                reducedMotion={reducedMotion}
                resetKey={resetKey}
                status={viewerStatus}
                onHotspotSelect={setActiveHotspot}
                onReady={handleReady}
                onStatusChange={handleStatusChange}
              />
            </Suspense>

            <div className="control-bar" role="group" aria-label="模型控制">
              <ControlButton
                icon="rotate"
                active={autoRotate}
                disabled={controlsDisabled || reducedMotion}
                onClick={() => setAutoRotate((value) => !value)}
                title={reducedMotion ? '系统已开启减少动态效果' : '切换自动旋转'}
              >
                自动旋转
                {reducedMotion && <span className="sr-only">，已遵循减少动态效果设置</span>}
              </ControlButton>
              <ControlButton
                icon="explode"
                active={exploded}
                disabled={controlsDisabled}
                onClick={() => setExploded((value) => !value)}
              >
                爆炸视图
              </ControlButton>
              <ControlButton icon="reset" disabled={controlsDisabled} onClick={handleReset}>
                重置视角
              </ControlButton>
            </div>
            {viewerStatus !== 'ready' && (
              <p className="viewer-help" role="status">
                {STATUS_HELP[viewerStatus]}
              </p>
            )}
            <p className="scale-note">
              <span aria-hidden="true">＋</span> 键盘方向键旋转 · ＋ / － 缩放 · Home 重置
            </p>
          </div>

          <HotspotDetail activeId={activeHotspot} onSelect={setActiveHotspot} />
        </section>

        <SpecSheet />
      </main>

      <footer className="site-footer">
        <p>轨道标本室 · 以结构理解想象</p>
        <p>原创程序化模型 / 概念设计 / 非任务档案</p>
      </footer>
    </>
  );
}
