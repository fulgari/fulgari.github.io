import { useEffect, useRef } from 'react';

export default function Cover() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const front = canvas.parentElement!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let scene: ReturnType<typeof import('./architecture').createStudy> | undefined;
    let visible = false,
      loading = false,
      disposed = false,
      lost = false;
    let frame = 0,
      last = 0,
      x = 0,
      y = 0,
      targetX = 0,
      targetY = 0;
    const active = () => visible && !disposed && !lost && !document.hidden && !reduced.matches;

    // Only interpolate while a change in viewpoint is still visible.
    function step(now: number) {
      frame = 0;
      if (!active() || !scene) return;
      if (last && now - last < 15) {
        frame = requestAnimationFrame(step);
        return;
      }
      const dt = last ? Math.min(0.08, (now - last) / 1000) : 1 / 60;
      last = now;
      const follow = 1 - Math.exp(-8 * dt);
      x += (targetX - x) * follow;
      y += (targetY - y) * follow;
      if (Math.abs(x - targetX) + Math.abs(y - targetY) < 0.001) {
        x = targetX;
        y = targetY;
        last = 0;
      } else {
        frame = requestAnimationFrame(step);
      }
      scene.draw(x, y);
    }
    function aim(a: number, b: number) {
      targetX = a;
      targetY = b;
      if (scene && active() && !frame && (a !== x || b !== y)) frame = requestAnimationFrame(step);
    }
    function leave() {
      aim(0, 0);
    }
    function point(event: PointerEvent) {
      if (!active() || !event.isPrimary) return;
      if (event.target instanceof Element && event.target.closest('a')) return leave();
      const r = front.getBoundingClientRect();
      const gain = event.pointerType === 'touch' ? 0.5 : 1;
      aim(
        gain * ((2 * (event.clientX - r.left)) / r.width - 1),
        gain * (1 - (2 * (event.clientY - r.top)) / r.height),
      );
    }
    function resize() {
      if (!active() || !scene) return;
      scene.resize();
      scene.draw(x, y);
      canvas.classList.add('ready');
    }
    async function sync() {
      if (!active()) {
        cancelAnimationFrame(frame);
        frame = last = x = y = targetX = targetY = 0;
        canvas.classList.remove('ready');
        return;
      }
      if (!scene) {
        if (loading || !window.WebGL2RenderingContext) return;
        loading = true;
        try {
          const { createStudy } = await import('./architecture');
          if (!active()) return;
          scene = createStudy(canvas);
        } catch {
          // The same camera view is available as a static background.
          return;
        } finally {
          loading = false;
        }
      }
      resize();
      aim(targetX, targetY);
    }
    function contextLost(e: Event) {
      e.preventDefault();
      lost = true;
      sync();
    }
    function restored() {
      lost = false;
      // Let Three.js restore its state before drawing.
      requestAnimationFrame(() => {
        if (!disposed) sync();
      });
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    const size = new ResizeObserver(resize);
    observer.observe(front);
    size.observe(front);
    front.addEventListener('pointermove', point);
    front.addEventListener('pointerdown', point);
    front.addEventListener('pointerleave', leave);
    front.addEventListener('pointercancel', leave);
    window.addEventListener('blur', leave);
    canvas.addEventListener('webglcontextlost', contextLost);
    canvas.addEventListener('webglcontextrestored', restored);
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', sync);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      size.disconnect();
      front.removeEventListener('pointermove', point);
      front.removeEventListener('pointerdown', point);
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
  return <canvas className="architecture" ref={ref} aria-hidden="true" />;
}
