import { useEffect, useRef } from 'react';

const vertex = `
precision highp float;
attribute vec2 param;
uniform vec2 tilt;
uniform float zoom;
varying vec3 normal;
varying vec3 tangent;
varying float occlusion;
varying float phase;
const float tau = 6.283185307;
vec3 curve(float t){
  return vec3(sin(t) + 2.*sin(2.*t),cos(t) - 2.*cos(2.*t),-1.18*sin(3.*t));
}
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
vec3 turn(vec3 p){
  p.xy=rot(-.40)*p.xy;
  p.yz=rot(tilt.y)*p.yz;
  p.xz=rot(tilt.x)*p.xz;
  return p;
}
void main(){
  float t=param.x;
  vec3 center=curve(t);
  vec3 T=normalize(curve(t+.001)-curve(t-.001));
  vec3 A=normalize(cross(T,vec3(0,0,1)));
  vec3 B=cross(T,A);
  vec3 N=cos(param.y)*A + sin(param.y)*B;
  vec3 P=center+.88*N;
  normal=turn(N);
  tangent=turn(T);
  phase=param.x*320./tau;
  float ao=0.;
  for(int j=0;j<44;j++){
    vec3 delta=curve(t+float(j)*tau/44.) - P;
    float d=length(delta);
    ao+=max(0.,dot(N,delta/d)+.14)*max(0.,1.-d/4.)/(d*d+.12);
  }
  occlusion=min(.94,ao*.42);
  vec3 pos=turn(P);
  pos.y-=.14;
  gl_Position=vec4(pos.xy*zoom/4.12,-pos.z*.12,1.);
}`;
const fragment = `
precision highp float;
varying vec3 normal;
varying vec3 tangent;
varying float occlusion;
varying float phase;
void main(){
  vec3 N=normalize(normal);
  vec3 T=normalize(tangent);
  float waves=phase*6.2831853;
  float fade=1.-smoothstep(.27,.87,fwidth(phase));
  float ridge=sin(waves)*fade;
  vec3 n=normalize(N+T*.38*ridge);
  vec3 key=normalize(vec3(-.55,.87,.56));
  float l=clamp(.44+.54*dot(n,key)-occlusion*.78,0.,1.);
  vec3 red=vec3(.49,.036,.006);
  vec3 ink=mix(red,vec3(1.,.239,.018),smoothstep(-.12,.58,l));
  ink=mix(ink,vec3(1.03,.57,.22),smoothstep(.48,1.01,l));
  float shine=pow(max(0.,dot(n,normalize(vec3(-.52,.78,1.)))),17.);
  float rim=pow(1.-abs(N.z),3.);
  ink+=vec3(.24,.31,.31)*(shine+rim*.8)*(1.-occlusion);
  ink+=vec3(.13,.08,.035)*pow(max(dot(n,normalize(vec3(.65,-.45,.6))),0.),9.);
  ink*=1.-.30*pow(.5+.5*cos(waves),4.)*fade;
  ink+=.012*(fract(sin(dot(gl_FragCoord.xy,vec2(13.1,78.2)))*43758.5)-.5);
  gl_FragColor=vec4(ink,1.);
}`;

// Regular rows follow the tangent of the knot. One draw call, no textures or third-party runtime.
export function Knot() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const gl = c.getContext('webgl', { alpha: true, antialias: true });
    if (!gl || !gl.getExtension('OES_standard_derivatives')) return;
    const p = gl.createProgram()!;
    function shader(type: number, source: string) {
      const sh = gl!.createShader(type)!;
      gl!.shaderSource(sh, source);
      gl!.compileShader(sh);
      gl!.attachShader(p, sh);
      gl!.deleteShader(sh);
    }
    shader(gl.VERTEX_SHADER, vertex);
    shader(gl.FRAGMENT_SHADER, '#extension GL_OES_standard_derivatives : enable\n' + fragment);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return;
    gl.useProgram(p);
    const steps = 420,
      sides = 64,
      data = [],
      indices = [];
    for (let i = 0; i <= steps; i++)
      for (let j = 0; j <= sides; j++) {
        data.push((i * Math.PI * 2) / steps, (j * Math.PI * 2) / sides);
        if (i < steps && j < sides) {
          const a = i * (sides + 1) + j,
            b = a + sides + 1;
          indices.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
    const points = gl.createBuffer(),
      tri = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, points);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, tri);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
    const attr = gl.getAttribLocation(p, 'param');
    gl.enableVertexAttribArray(attr);
    gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.DEPTH_TEST);
    const tilt = gl.getUniformLocation(p, 'tilt'),
      zoom = gl.getUniformLocation(p, 'zoom');
    let tx = 0,
      ty = 0.09,
      x = tx,
      y = ty,
      lastX = 0,
      lastY = 0,
      drag = false,
      frame = 0,
      inView = false,
      last = 0,
      spin = 0;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    function draw(time: number) {
      frame = 0;
      if (!inView || document.hidden) return;
      const active = !motion.matches && !drag;
      if (active && time - last < 32) {
        wake();
        return;
      }
      last = time;
      if (active) spin += 0.012;
      x += (tx - x) * (motion.matches ? 1 : 0.16);
      y += (ty - y) * (motion.matches ? 1 : 0.16);
      const scale = Math.min(1500, Math.round(c.clientWidth * Math.min(2, devicePixelRatio)));
      if (c.width !== scale) {
        c.width = c.height = scale;
        gl!.viewport(0, 0, scale, scale);
      }
      gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
      gl!.uniform2f(tilt, x + 0.24 * Math.sin(spin), y + 0.13 * Math.sin(spin * 0.76));
      gl!.uniform1f(zoom, 1);
      gl!.drawElements(gl!.TRIANGLES, indices.length, gl!.UNSIGNED_SHORT, 0);
      c.classList.add('drawn');
      if (active || Math.abs(tx - x) + Math.abs(ty - y) > 0.001) wake();
    }
    function wake() {
      if (!frame) frame = requestAnimationFrame(draw);
    }
    function start(e: PointerEvent) {
      if (!e.isPrimary) return;
      drag = true;
      lastX = e.clientX;
      lastY = e.clientY;
      c.setPointerCapture(e.pointerId);
    }
    function move(e: PointerEvent) {
      if (!drag || !e.isPrimary) return;
      tx += (e.clientX - lastX) * 0.011;
      ty -= (e.clientY - lastY) * 0.009;
      lastX = e.clientX;
      lastY = e.clientY;
      wake();
    }
    function stop() {
      drag = false;
      wake();
    }
    function keys(e: KeyboardEvent) {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home'].includes(e.key)) return;
      e.preventDefault();
      if (e.key === 'Home') {
        tx = 0;
        ty = 0.09;
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
        tx += e.key === 'ArrowLeft' ? -0.25 : 0.25;
      else ty += e.key === 'ArrowUp' ? 0.25 : -0.25;
      wake();
    }
    const observer = new IntersectionObserver(([v]) => {
      inView = v.isIntersecting;
      wake();
    });
    observer.observe(c);
    c.addEventListener('pointerdown', start);
    c.addEventListener('pointermove', move);
    c.addEventListener('lostpointercapture', stop);
    c.addEventListener('keydown', keys);
    window.addEventListener('resize', wake);
    document.addEventListener('visibilitychange', wake);
    motion.addEventListener('change', wake);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      c.removeEventListener('pointerdown', start);
      c.removeEventListener('pointermove', move);
      c.removeEventListener('lostpointercapture', stop);
      c.removeEventListener('keydown', keys);
      window.removeEventListener('resize', wake);
      document.removeEventListener('visibilitychange', wake);
      motion.removeEventListener('change', wake);
      gl.deleteBuffer(points);
      gl.deleteBuffer(tri);
      gl.deleteProgram(p);
    };
  }, []);
  return (
    <div className="art">
      <canvas
        ref={ref}
        width="960"
        height="960"
        tabIndex={0}
        aria-label="橙色立体纽结，拖动或按方向键旋转，Home 键复位"
      />
      <span className="hint">
        <svg
          width="23"
          height="16"
          viewBox="0 0 24 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
        >
          <path d="M8 11C-3 9 1 3 12 3s15 6 3 8M16 8l-3 3 3 3" />
        </svg>
        拖动旋转
      </span>
    </div>
  );
}
