import { useEffect, useRef, useState } from 'react';

export default function GlassCover() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const pause = useRef(false);
  const refresh = useRef<() => void>();

  useEffect(() => {
    const canvas = ref.current!;
    const front = canvas.parentElement!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let scene: ReturnType<typeof import('./glass').createGlass> | undefined;
    let visible = false,
      disposed = false,
      loading = false,
      lost = false;
    let frame = 0,
      last = 0,
      time = 0;
    let x = 0,
      y = 0,
      targetX = 0,
      targetY = 0;

    const active = () => !disposed && visible && !document.hidden && !reduced.matches && !lost;
    function leave() {
      targetX = targetY = 0;
    }
    function point(e: PointerEvent) {
      if (!active() || !e.isPrimary || pause.current) return;
      if (e.target instanceof Element && e.target.closest('button, a')) return leave();
      const r = front.getBoundingClientRect();
      const gain = e.pointerType === 'touch' ? 0.5 : 1;
      targetX = gain * ((2 * (e.clientX - r.left)) / r.width - 1);
      targetY = gain * (1 - (2 * (e.clientY - r.top)) / r.height);
    }
    function render() {
      scene?.draw(time, x, y);
    }
    function tick(now: number) {
      if (!active() || pause.current) return;
      const moving = Math.abs(targetX - x) + Math.abs(targetY - y) > 0.005;
      if (!last || now - last >= (moving ? 15 : 32)) {
        const dt = last ? Math.min(0.09, (now - last) / 1000) : 0;
        last = now;
        time += dt;
        const ease = 1 - Math.exp(-5 * dt);
        x += (targetX - x) * ease;
        y += (targetY - y) * ease;
        render();
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      last = 0;
      if (!active()) {
        leave();
        return;
      }
      if (!scene) {
        if (loading || !window.WebGL2RenderingContext) return;
        loading = true;
        import('./glass')
          .then(({ createGlass }) => {
            loading = false;
            if (!active()) return;
            scene = createGlass(canvas);
            scene.resize();
            render();
            setReady(true);
            sync();
          })
          .catch(() => {
            // Keep the prerendered view if the chunk or GPU is unavailable.
            if (disposed) return;
            loading = false;
            scene?.dispose();
            scene = undefined;
            setReady(false);
          });
        return;
      }
      if (!pause.current) frame = requestAnimationFrame(tick);
    }
    function contextLost(event: Event) {
      event.preventDefault();
      lost = true;
      setReady(false);
      sync();
    }
    function restored() {
      // Three.js rebuilds the renderer in its own context restoration listener.
      frame = requestAnimationFrame(() => {
        if (disposed) return;
        lost = false;
        scene?.resize();
        render();
        setReady(!!scene);
        sync();
      });
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    const size = new ResizeObserver(() => {
      if (!scene || lost || reduced.matches) return;
      scene.resize();
      render();
    });
    observer.observe(front);
    size.observe(canvas);
    front.addEventListener('pointerdown', point);
    front.addEventListener('pointermove', point);
    front.addEventListener('pointerleave', leave);
    front.addEventListener('pointercancel', leave);
    window.addEventListener('blur', leave);
    canvas.addEventListener('webglcontextlost', contextLost);
    canvas.addEventListener('webglcontextrestored', restored);
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', sync);
    refresh.current = sync;
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      size.disconnect();
      refresh.current = undefined;
      front.removeEventListener('pointerdown', point);
      front.removeEventListener('pointermove', point);
      front.removeEventListener('pointerleave', leave);
      front.removeEventListener('pointercancel', leave);
      window.removeEventListener('blur', leave);
      canvas.removeEventListener('webglcontextlost', contextLost);
      canvas.removeEventListener('webglcontextrestored', restored);
      document.removeEventListener('visibilitychange', sync);
      reduced.removeEventListener('change', sync);
      scene?.dispose();
    };
  }, []);
  const label = paused ? '播放背景动效' : '暂停背景动效';
  return (
    <>
      <canvas className={'glass' + (ready ? ' ready' : '')} ref={ref} aria-hidden="true" />
      {ready && (
        <button
          type="button"
          aria-label={label}
          title={label}
          className="motion"
          onClick={() => {
            pause.current = !paused;
            setPaused(!paused);
            refresh.current?.();
          }}
        >
          <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d={paused ? 'M4 2L14 8 4 14Z' : 'M4 2h2v12H4zM10 2h2v12h-2z'} />
          </svg>
        </button>
      )}
    </>
  );
}
