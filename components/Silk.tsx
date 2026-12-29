import { useEffect, useRef, useState } from 'react';

// Project a set of twisting strips. Each strip has its own centre line,
// cross-section and phase. The still cover is only a fallback.
const vertex = `
precision highp float;
attribute vec2 uv;
uniform float time,layer,aspect;
uniform vec2 pointer;
varying vec2 st;
varying float light;
vec3 ribbon(float t,float u){
  float a=time*.43;
  float b=time*.33+layer*1.83;
  float h=sin(4.7*t-a);
  float w=sin(b+3.9*t);
  vec2 p;
  float twist;
  float width;
  if(layer<.5){
    p=vec2(.18+.98*t,.55-.45*sin(4.5*t-2.55)+.11*h);
    twist=4.8*t-2.2+.57*w;
    width=.31;
  }else if(layer<1.5){
    p=vec2(.46+.67*t,.47-.39*cos(4.0*t+.6)+.11*w);
    twist=5.6*t+.85+.65*h;
    width=.29;
  }else if(layer<2.5){
    p=vec2(.64+.18*sin(4.3*t-2.65)+.085*h,1.28-1.56*t);
    twist=4.9*t+.1+.48*w;
    width=.19;
  }else{
    p=vec2(.23+.89*t,.63-.4*sin(4.95*t-3.)+.13*w);
    twist=5.8*t-3.35+.56*h;
    width=.22;
  }
  float d=width*u;
  float y=sin(twist)*d+.20*d*u*cos(twist);
  p+=layer==2.?vec2(y*.55,-.08*d):vec2(.09*d,y);
  float z=cos(twist)*d+.13*w;
  p+=pointer*vec2(.075,.13)*(z+.45);
  return vec3(p,z);
}
void main(){
  st=uv;
  float t=uv.x,u=uv.y;
  vec3 p=ribbon(t,u);
  vec3 du=ribbon(t,u+.003)-p, dt=ribbon(t+.002,u)-p;
  vec3 n=normalize(cross(du,dt));
  vec3 key=normalize(vec3(.32+.38*sin(.35*time),-.68,.6));
  float shine=pow(abs(dot(n,key)),10.);
  float edge=pow(1.-abs(n.z),2.);
  light=.105+.55*shine+.30*edge;
  if(layer==0.)light+=.52*exp(-36.*pow(abs(t-.57-.14*cos(time*.47)),2.));
  light*=layer==0.?1.:(layer==1.?.38:(layer==2.?.35:.47));
  float crop=clamp((1.95-aspect)*.33,0.,.39);
  p.x=(p.x-.72*crop)/(1.-crop);
  gl_Position=vec4(2.*p.x-1.,1.-p.y*2.,0.,1.);
}`;
const fragment = `
#extension GL_OES_standard_derivatives : enable
precision highp float;
varying vec2 st;
varying float light;
uniform float layer;
float hash(float x){
  vec3 p=fract(vec3(x)*vec3(.1031,.1030,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float thread(float v){
  float i=floor(v);
  float f=fract(v);
  return mix(hash(i),hash(i+1.),smoothstep(0.,1.,f));
}
void main(){
  float u=st.y,v=st.x;
  float s=u*204.+layer*551.+sin(4.*v+u*28.);
  float fine=mix(thread(s),.5,smoothstep(.45,2.5,fwidth(s)));
  float fibres=.31+.9*fine*fine+.37*thread(s*.21);
  float rim=exp(-abs(u+.94)*30.)+.62*exp(-abs(u-.96)*63.);
  float density=.4+.14*cos(8.*u+v*6.)+.56*rim;
  float ends=layer==2.?1.:smoothstep(.02,.4,v);
  float value=light*density*fibres*ends*(1.-smoothstep(.96,1.,abs(u)));
  gl_FragColor=vec4(value*vec3(.93,.96,1.),1.);
}`;

function renderer(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('webgl', {
    alpha: false,
    antialias: true,
    depth: false,
    powerPreference: 'low-power',
  });
  if (!ctx || !ctx.getExtension('OES_standard_derivatives')) return;
  const gl = ctx;
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const points = [];
  const steps = 156,
    rows = 22;
  for (let j = 0; j < rows; j++) {
    const y = (2 * j) / rows - 1;
    if (j) points.push(0, y);
    for (let i = 0; i <= steps; i++) points.push(i / steps, y, i / steps, y + 2 / rows);
    if (j < rows - 1) points.push(1, y + 2 / rows);
  }
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
  const coord = gl.getAttribLocation(program, 'uv');
  gl.enableVertexAttribArray(coord);
  gl.vertexAttribPointer(coord, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  gl.clearColor(0.022, 0.024, 0.028, 1);
  const clock = gl.getUniformLocation(program, 'time');
  const layer = gl.getUniformLocation(program, 'layer');
  const aspect = gl.getUniformLocation(program, 'aspect');
  const pointer = gl.getUniformLocation(program, 'pointer');
  return {
    draw(seconds: number, x: number, y: number) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(clock, seconds);
      gl.uniform2f(pointer, x, y);
      for (let i = 0; i < 4; i++) {
        gl.uniform1f(layer, i);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, points.length / 2);
      }
    },
    resize() {
      const width = canvas.clientWidth,
        height = canvas.clientHeight;
      const scale = Math.min(2, devicePixelRatio, 2048 / Math.max(1, width));
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(aspect, width / Math.max(height, 1));
    },
    dispose() {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}

export default function Silk() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<'still' | 'gl' | 'glow'>('still');
  const [paused, setPaused] = useState(false);
  const pause = useRef(false);
  const resume = useRef<() => void>();
  useEffect(() => {
    const canvas = ref.current!;
    const front = canvas.parentElement!;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let scene: ReturnType<typeof renderer>,
      frame = 0,
      visible = false,
      last = 0,
      elapsed = 0;
    let x = 0,
      y = 0,
      targetX = 0,
      targetY = 0;
    function tick(now: number) {
      frame = 0;
      if (!visible || document.hidden || motion.matches || pause.current || !scene) return;
      if (!last || now - last >= 32) {
        elapsed += last ? Math.min(now - last, 90) / 1000 : 0;
        last = now;
        x += (targetX - x) * 0.065;
        y += (targetY - y) * 0.065;
        scene.draw(elapsed, x, y);
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      last = 0;
      if (motion.matches || !visible || document.hidden) return;
      if (!scene) {
        scene = renderer(canvas);
        if (!scene) {
          setMode('glow');
          return;
        }
        scene.resize();
        scene.draw(elapsed, x, y);
        setMode('gl');
      }
      if (!pause.current) frame = requestAnimationFrame(tick);
    }
    resume.current = sync;
    function point(e: PointerEvent) {
      if (e.pointerType !== 'mouse' || pause.current || motion.matches) return;
      const r = front.getBoundingClientRect();
      targetX = (2 * (e.clientX - r.left)) / r.width - 1;
      targetY = (2 * (e.clientY - r.top)) / r.height - 1;
    }
    function leave() {
      targetX = targetY = 0;
    }
    function lost(e: Event) {
      e.preventDefault();
      cancelAnimationFrame(frame);
      scene = undefined;
      setMode('glow');
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    const size = new ResizeObserver(() => {
      scene?.resize();
      scene?.draw(elapsed, x, y);
    });
    observer.observe(front);
    size.observe(canvas);
    front.addEventListener('pointermove', point);
    front.addEventListener('pointerleave', leave);
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', sync);
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', sync);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      size.disconnect();
      front.removeEventListener('pointermove', point);
      front.removeEventListener('pointerleave', leave);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', sync);
      document.removeEventListener('visibilitychange', sync);
      motion.removeEventListener('change', sync);
      scene?.dispose();
    };
  }, []);
  const label = paused ? '播放背景动效' : '暂停背景动效';
  return (
    <>
      <div className="fold" data-glow={mode === 'glow'} data-paused={paused} aria-hidden="true" />
      <canvas ref={ref} className={'silk' + (mode === 'gl' ? ' ready' : '')} aria-hidden="true" />
      {mode !== 'still' && (
        <button
          className="motion"
          aria-label={label}
          title={label}
          onClick={() => {
            pause.current = !paused;
            setPaused(!paused);
            resume.current?.();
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
