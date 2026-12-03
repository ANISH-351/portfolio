import { AdditiveBlending, BackSide, Color, DoubleSide, ShaderMaterial, Vector3 } from 'three'

/* ==========================================================================
   Glow points — stars, galaxy dust, sparkles, skill moons.
   One draw call per Points object; size attenuates with depth, sub-pixel
   points fade instead of flickering, and points right in front of the camera
   fade out instead of becoming giant blobs.
   ========================================================================== */
const glowPointsVertex = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uScale;
  uniform float uWarp;
  uniform float uTwinkle;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float depth = max(-mv.z, 0.001);
    float size = aSize * uScale * uPixelRatio / depth * (1.0 + uWarp);
    gl_PointSize = clamp(size, 1.0, 48.0 * uPixelRatio);
    float twinkle = 1.0 - uTwinkle + uTwinkle * (0.5 + 0.5 * sin(uTime * (0.6 + aPhase * 1.6) + aPhase * 40.0));
    vAlpha = twinkle * clamp(size, 0.0, 1.0) * smoothstep(0.4, 3.0, depth);
    vColor = aColor * (1.0 + uWarp * 0.5);
  }
`

const glowPointsFragment = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float core = 1.0 - smoothstep(0.0, 0.5, d);
    float glow = core * core;
    gl_FragColor = vec4(vColor, vAlpha * glow);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function createGlowPointsMaterial({ scale = 80, twinkle = 0.35 } = {}) {
  return new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uScale: { value: scale },
      uWarp: { value: 0 },
      uTwinkle: { value: twinkle },
    },
    vertexShader: glowPointsVertex,
    fragmentShader: glowPointsFragment,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  })
}

/* ==========================================================================
   Planet surface — baked texture + differential band flow, soft terminator,
   fresnel rim in the atmosphere colour.
   ========================================================================== */
const planetVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vViewW;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewW = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`

const planetFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uLightDir;
  uniform vec3 uRim;
  uniform float uRimStrength;
  uniform float uTime;
  uniform float uFlow;
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vViewW;

  void main() {
    vec2 uv = vUv;
    float lat = abs(uv.y - 0.5) * 2.0;
    uv.x += uTime * uFlow * (1.0 - 0.6 * lat);
    vec3 albedo = texture2D(uMap, uv).rgb;

    vec3 n = normalize(vNormalW);
    float ndl = dot(n, normalize(uLightDir));
    float day = smoothstep(-0.18, 0.6, ndl);
    vec3 col = albedo * (0.05 + day * 1.15);

    float fres = pow(1.0 - clamp(dot(n, normalize(vViewW)), 0.0, 1.0), 2.6);
    col += uRim * fres * (0.12 + 0.88 * smoothstep(-0.35, 0.5, ndl)) * uRimStrength;

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function createPlanetMaterial({ map, lightDir, rim, rimStrength = 1, flow = 0.004 }) {
  return new ShaderMaterial({
    uniforms: {
      uMap: { value: map },
      uLightDir: { value: new Vector3(...lightDir).normalize() },
      uRim: { value: new Color(rim) },
      uRimStrength: { value: rimStrength },
      uTime: { value: 0 },
      uFlow: { value: flow },
    },
    vertexShader: planetVertex,
    fragmentShader: planetFragment,
  })
}

/* ==========================================================================
   Atmosphere — back faces of a slightly larger sphere, additive. Brightest at
   the planet's limb, fading to the atmosphere silhouette; brighter sunward.
   ========================================================================== */
const atmosphereVertex = /* glsl */ `
  varying vec3 vNormalV;
  varying vec3 vNormalW;
  varying vec3 vPosV;

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormalV = normalize(normalMatrix * normal);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vPosV = mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`

const atmosphereFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  uniform float uLimb;
  uniform vec3 uLightDir;
  varying vec3 vNormalV;
  varying vec3 vNormalW;
  varying vec3 vPosV;

  void main() {
    vec3 viewDir = normalize(-vPosV);
    float f = -dot(normalize(vNormalV), viewDir);
    float glow = pow(clamp(f / uLimb, 0.0, 1.0), 2.2);
    float lit = 0.3 + 0.7 * smoothstep(-0.45, 0.55, dot(normalize(vNormalW), normalize(uLightDir)));
    gl_FragColor = vec4(uColor * glow * lit * uIntensity, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function createAtmosphereMaterial({ color, intensity = 1.2, scale = 1.15, lightDir }) {
  return new ShaderMaterial({
    uniforms: {
      uColor: { value: new Color(color) },
      uIntensity: { value: intensity },
      uLimb: { value: Math.sqrt(1 - 1 / (scale * scale)) },
      uLightDir: { value: new Vector3(...lightDir).normalize() },
    },
    vertexShader: atmosphereVertex,
    fragmentShader: atmosphereFragment,
    side: BackSide,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  })
}

/* ==========================================================================
   Planetary ring — banded, with a Cassini-style gap.
   ========================================================================== */
const ringVertex = /* glsl */ `
  varying vec2 vPos;
  void main() {
    vPos = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const ringFragment = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uInner;
  uniform float uOuter;
  uniform float uOpacity;
  varying vec2 vPos;

  void main() {
    float t = (length(vPos) - uInner) / (uOuter - uInner);
    float bands = 0.55 + 0.45 * sin(t * 71.0) * sin(t * 19.0 + 1.3);
    float gap = smoothstep(0.58, 0.6, t) * (1.0 - smoothstep(0.63, 0.65, t));
    float edge = smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.9, 1.0, t));
    float a = edge * bands * (1.0 - gap * 0.92) * uOpacity;
    gl_FragColor = vec4(mix(uColorA, uColorB, t), a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function createRingMaterial({ inner, outer, colorA, colorB, opacity = 0.5 }) {
  return new ShaderMaterial({
    uniforms: {
      uColorA: { value: new Color(colorA) },
      uColorB: { value: new Color(colorB) },
      uInner: { value: inner },
      uOuter: { value: outer },
      uOpacity: { value: opacity },
    },
    vertexShader: ringVertex,
    fragmentShader: ringFragment,
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
  })
}

/* ==========================================================================
   Star core (skills) — hot centre fading to a violet edge.
   ========================================================================== */
const coreVertex = /* glsl */ `
  varying vec3 vNormalV;
  varying vec3 vPosV;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormalV = normalize(normalMatrix * normal);
    vPosV = mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`

const coreFragment = /* glsl */ `
  uniform vec3 uCenter;
  uniform vec3 uEdge;
  varying vec3 vNormalV;
  varying vec3 vPosV;
  void main() {
    float ndv = clamp(dot(normalize(vNormalV), normalize(-vPosV)), 0.0, 1.0);
    vec3 col = mix(uEdge, uCenter, pow(ndv, 1.4)) * 1.15;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function createCoreMaterial({ center = '#ecfeff', edge = '#7c3aed' } = {}) {
  return new ShaderMaterial({
    uniforms: { uCenter: { value: new Color(center) }, uEdge: { value: new Color(edge) } },
    vertexShader: coreVertex,
    fragmentShader: coreFragment,
  })
}
