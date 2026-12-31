import * as THREE from 'three';

// The ledges and fins share one unit box. Only the camera moves.
const vertexShader = `
varying vec3 p, n, local;
void main(){
  local=position;
  p=(modelMatrix*vec4(position,1.)).xyz;
  n=normalize(mat3(modelMatrix)*normal);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;

const fragmentShader = `
varying vec3 p, n, local;
uniform sampler2D grain;
uniform float tone;
uniform bool fin;
uniform vec2 size;

float surfaceNoise(vec2 uv){
 return texture2D(grain,uv/256.).x-.5;
}
float seam(float x) {
 float d=abs(fract(x+.5)-.5);
 return 1.-smoothstep(0.,max(.003,fwidth(x)),d);
}
void main(){
 vec2 screen=gl_FragCoord.xy/size;
 vec3 ink=vec3(.026,.032,.039);
 vec3 light=vec3(.885,.912,.94);
 float dust=surfaceNoise(gl_FragCoord.xy);
 float v;
 if(tone<0.){
   vec2 q=(screen-.5)*vec2(size.x/size.y,1.);
   float haze=.018*surfaceNoise(p.xy*.24)+.035*surfaceNoise(p.xy*.55)+.015*surfaceNoise(p.xy*2.);
   v=.09+1.02*exp(-length(q+vec2(.18,.26))*1.35)+haze;
 }else{
   vec2 uv=vec2(p.x+p.z,p.y);
   float side=max(0.,-n.x)+.54*max(0.,n.x);
   float form=.32*surfaceNoise(uv*146.)+.19*surfaceNoise(uv*51.)
             +.16*surfaceNoise(uv*25.)+.13*surfaceNoise(uv*8.)
             +.08*surfaceNoise(uv*2.)+.15*surfaceNoise(uv*vec2(83.,1.6));
   // Formwork joints and the regularly spaced tie holes.
   vec2 panel=uv/vec2(1.2,2.4);
   float lines=seam(panel.x)+seam(panel.y);
   float pores=length(fract(panel*vec2(2.,4.))-.5);
   float hole=1.-smoothstep(.012,.02+fwidth(pores)*.5,pores);
   float mat=.89+.54*form+.08*surfaceNoise(floor(panel))-.16*lines-.41*hole;
   float falloff=smoothstep(0.,7.8,p.y);
   v=tone*mat*(.14+.86*side)*(.29+.71*falloff);
   if(fin){
      float d=.5-local.z;
      // Side faces receive less skylight deeper inside each reveal.
      float sunlight=exp(-d*7.);
      float sunlit=1.-smoothstep(.19,.196,d+.06*(7.2-p.y));
      v*=.05+.61*sunlight+.36*sunlit;
   }
   if(!fin && n.x>.5){
       v*=.16+.84*smoothstep(.04,.62,local.z+.5);
       v+=.25*smoothstep(.46,.50,local.y);
   }
   v+=.19*smoothstep(5.,20.,-p.z);
 }
 gl_FragColor=vec4(ink+v*light+.022*dust,1.);
}`;

/** @param {HTMLCanvasElement} canvas */
export function createStudy(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: true,
    powerPreference: 'low-power',
  });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(29, 1, 0.1, 100);
  const size = new THREE.Vector2();
  // One seeded texture gives the cast surfaces a consistent aggregate and grain.
  const data = new Uint8Array(256 * 256);
  let seed = 21;
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    data[i] = seed >>> 24;
  }
  const grain = new THREE.DataTexture(data, 256, 256, THREE.RedFormat);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.magFilter = grain.minFilter = THREE.LinearFilter;
  grain.needsUpdate = true;
  const box = new THREE.BoxGeometry();
  const materials = new Map();
  function slab(x, y, z, width, height, depth, tone, fin = false) {
    const key = fin ? 'fin' : tone;
    if (!materials.has(key))
      materials.set(
        key,
        new THREE.ShaderMaterial({
          vertexShader,
          fragmentShader,
          uniforms: {
            fin: { value: fin },
            tone: { value: tone },
            grain: { value: grain },
            size: { value: size },
          },
        }),
      );
    const mesh = new THREE.Mesh(box, materials.get(key));
    mesh.position.set(x, y, z);
    mesh.scale.set(width, height, depth);
    scene.add(mesh);
  }
  // Sky, cantilevers, end wall, and the colonnade receding on the right.
  slab(0, 20, -35, 180, 120, 1, -1);
  slab(-8, 1, -5, 13, 4.05, 4, 0.32);
  slab(-8, 2.7, -6, 13.86, 0.24, 5.4, 0.61);
  slab(-5.6, 4.86, -7, 7.85, 0.35, 5.6, 0.5);
  slab(-5, 1.5, -7, 5.2, 10.5, 6, 0.8);
  slab(-9, 1, -6, 12, 15, 7, 0.54);
  slab(-7, 2, -5, 6.9, 11, 6.7, 0.33);
  slab(-6, 0, -19, 20, 11.7, 2, 0.18);
  for (let i = 0; i < 16; i++) {
    const x = -2.85 + i * 0.55,
      z = -17.77 + i * 0.86;
    slab(x, 1, z, 0.2, 12.8, 3.5, 1.1, true);
  }
  slab(9, 2, -5.7, 10.9, 19, 4.9, 0.2);
  /** @param {number} x @param {number} y */
  function draw(x, y) {
    camera.position.set(0.27 * x, 0.14 * y, 0);
    camera.lookAt(-0.67, 6.35, -10);
    renderer.render(scene, camera);
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(devicePixelRatio, 2, 3200 / w);
    size.set(Math.round(w * scale), Math.round(h * scale));
    renderer.setSize(size.x, size.y, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  return {
    draw,
    resize,
    dispose() {
      box.dispose();
      materials.forEach((m) => m.dispose());
      grain.dispose();
      renderer.dispose();
    },
  };
}
