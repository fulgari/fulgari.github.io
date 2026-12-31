import * as THREE from 'three';

// A single polished glass section, repeated along the spine of the sculpture.
function section() {
  const g = new THREE.BufferGeometry();
  const vertices = [],
    normals = [],
    indices = [],
    uv = [];
  const count = 160,
    bevel = 4;
  const radiusY = 2.86,
    radiusZ = 1.46;
  for (let i = 0; i <= count; i++) {
    const a = (i / count) * Math.PI * 2;
    const c = Math.cos(a),
      s = Math.sin(a);
    let j = 0;
    function ring(r, x, nr, nx) {
      const n = vertices.length / 3;
      vertices.push(x, radiusY * r * c, radiusZ * r * s);
      normals.push(nx, (nr * c) / radiusY, (nr * s) / radiusZ);
      uv.push(r, i / count);
      if (i < count && j > 0) {
        const step = 2 * bevel + 4;
        indices.push(n - 1, n + step - 1, n, n, n + step - 1, n + step);
      }
      j++;
    }
    ring(0, -0.032, 0, -1);
    for (const side of [-1, 1]) {
      for (let k = 0; k <= bevel; k++) {
        const t = ((side === 1 ? bevel - k : k) / bevel) * Math.PI * 0.5;
        ring(
          0.977 + 0.023 * Math.sin(t),
          side * (0.009 + 0.023 * Math.cos(t)),
          Math.sin(t),
          side * Math.cos(t),
        );
      }
    }
    ring(0, 0.032, 0, 1);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  return g;
}

const vertexShader = `
varying vec3 vN,vP;
varying vec2 vUv;
void main(){
 mat4 mv=modelViewMatrix*instanceMatrix;
 vec4 p=mv*vec4(position,1.);
 vN=mat3(mv)*normal;
 vP=p.xyz;
 vUv=uv;
 gl_Position=projectionMatrix*p;
}`;

// Studio strip lights reflected in the face, with narrow secondary highlights
// on the inside and outside of each bevel. No environment map or postprocessing.
const fragmentShader = `
varying vec3 vN,vP;
varying vec2 vUv;
uniform float lightAngle;

float strip(float v,float width){
 float a=v/width;
 return 1./(1.+a*a);
}
void main(){
 vec3 V=normalize(-vP);
 vec3 N=normalize(vN);
 vec3 R=reflect(-V,N);
 float f=pow(1.-min(abs(dot(V,N)),1.),4.);
 float pos=vUv.x;
 float bevel=smoothstep(.976,.989,pos);
 float k=R.y+.38*R.x-.28*R.z-lightAngle;
 float l=R.x+.44*R.z;
 float studio=.64*strip(k-.39,.13)+.36*strip(k-.36,.065)
             +.26*strip(k+.42,.21)+.74*strip(l+.3,.085);
 float z=vP.x*.34 + vP.y*.51 + vP.z*.08;
 float arc=strip(z+.055-lightAngle*2.,.39);
 float slot=strip(z-.1-lightAngle*2.,.10);
 float rim=strip(pos-.976,.006);
 float wall=strip(pos-.994,.005);
 float inner=strip(pos-.917,.004);
 float edge=smoothstep(.68,1.03,pos);
 float bounce=strip(pos-.864,.061);
 float glow=(.052+.28*f)*studio*(1.-bevel);
 glow+=.02*edge+.067*bounce+.10*inner+.17*rim+.39*wall;
 glow+=(.24*edge+.54*rim+.24*inner+.42*wall)*arc;
 glow+=.12*slot*edge;
 glow*=.18+.82*smoothstep(-1.8,.56,vP.y);
 vec3 silver=vec3(.83,.90,1.);
 vec3 color=vec3(.015,.018,.023)+silver*glow +vec3(.05,.033,.012)*edge*strip(vP.x-.8,.72);
 gl_FragColor=vec4(color,.62+.27*bevel);
}`;

/** @param {HTMLCanvasElement} canvas */
export function createGlass(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: true,
    powerPreference: 'low-power',
  });
  renderer.setClearColor(0x07090b);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(22, 1, 0.1, 50);
  const geometry = section();
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { lightAngle: { value: 0 } },
    transparent: true,
    side: THREE.FrontSide,
  });
  // Order the instances from back to front. Tilting the group around its own
  // axis preserves their depth order and leaves the instance buffer static.
  const count = 25;
  const glass = new THREE.InstancedMesh(geometry, material, count);
  const plate = new THREE.Object3D();
  scene.add(glass);

  for (let i = 0; i < count; i++) {
    const t = i / (count - 1) - 0.5;
    plate.position.set(t * 8.5, 0, 0);
    plate.rotation.x = 3.72 * t;
    plate.updateMatrix();
    glass.setMatrixAt(i, plate.matrix);
  }
  /** @param {number} time @param {number} x @param {number} y */
  function draw(time, x, y) {
    const angle = time * 0.215;
    const width = camera.aspect;
    camera.position.set(0.54 * x, 0.32 * y, 8);
    camera.lookAt(0, 0, 0);

    const compact = 1 - THREE.MathUtils.smoothstep(width, 1.5, 3.6);
    material.uniforms.lightAngle.value =
      0.16 * Math.sin(angle * 1.5) + 0.34 * x - 0.17 * y - 0.13 * compact;
    glass.position.set(0.175 * width, -1.27 - 0.41 * compact, -1.85 * compact);
    glass.rotation.set(
      0.39 + 0.14 * Math.cos(angle) + 0.29 * Math.sin(angle),
      -0.89 + 0.095 * Math.sin(angle),
      -0.025 + 0.052 * y,
      'ZYX',
    );

    renderer.render(scene, camera);
  }

  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(window.devicePixelRatio, 2, 2200 / w);
    renderer.setSize(Math.round(w * scale), Math.round(h * scale), false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  return {
    draw,
    resize,
    dispose() {
      geometry.dispose();
      material.dispose();
      glass.dispose();
      renderer.dispose();
    },
  };
}
