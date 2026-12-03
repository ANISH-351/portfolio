import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Matrix4, NormalBlending, PlaneGeometry, ShaderMaterial, Vector3 } from 'three'
import { blackHoleFrame } from './blackHoleFrame'
import Station from './Station'
import { isNear } from './stations'
import useWide from './useWide'

/* Geometry, in units of the Schwarzschild radius (rs = 1). */
const R_IN = 3.0 // innermost stable circular orbit
const R_OUT = 7.5 // outer edge of the accretion disk
const R_BOUND = 10.5 // rays are traced inside this sphere; outside, space is flat enough
const QUAD_HALF = 12.5 // billboard half-size: covers the bounding sphere's silhouette

const vertexShader = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const fragmentShader = (steps) => /* glsl */ `
  #define STEPS ${steps}
  uniform mat4 uWorldToLocal;
  uniform vec3 uCamLocal;
  uniform float uTime;
  uniform float uIntensity;
  varying vec3 vWorld;

  const float R_IN = ${R_IN.toFixed(2)};
  const float R_OUT = ${R_OUT.toFixed(2)};
  const float R_BOUND = ${R_BOUND.toFixed(2)};

  // ---- noise ---------------------------------------------------------------
  vec3 hash33(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return -1.0 + 2.0 * fract((p.xxy + p.yxx) * p.zyx);
  }
  float hash13(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
  }
  float gnoise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(
      mix(mix(dot(hash33(i), f), dot(hash33(i + vec3(1, 0, 0)), f - vec3(1, 0, 0)), u.x),
          mix(dot(hash33(i + vec3(0, 1, 0)), f - vec3(0, 1, 0)), dot(hash33(i + vec3(1, 1, 0)), f - vec3(1, 1, 0)), u.x), u.y),
      mix(mix(dot(hash33(i + vec3(0, 0, 1)), f - vec3(0, 0, 1)), dot(hash33(i + vec3(1, 0, 1)), f - vec3(1, 0, 1)), u.x),
          mix(dot(hash33(i + vec3(0, 1, 1)), f - vec3(0, 1, 1)), dot(hash33(i + vec3(1, 1, 1)), f - vec3(1, 1, 1)), u.x), u.y),
      u.z);
  }
  float fbm(vec3 p) {
    float s = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      s += a * gnoise(p);
      p = p * 2.07 + vec3(1.7, 9.2, 3.1);
      a *= 0.5;
    }
    return 0.5 + s * 0.9;
  }

  // ---- black-body colour (Kelvin → linear RGB) -----------------------------
  vec3 blackbody(float kelvin) {
    float t = clamp(kelvin, 1000.0, 40000.0) / 100.0;
    float r = t <= 66.0 ? 1.0 : clamp(1.29293618606 * pow(t - 60.0, -0.1332047592), 0.0, 1.0);
    float g = t <= 66.0
      ? clamp(0.39008157876 * log(t) - 0.63184144378, 0.0, 1.0)
      : clamp(1.12989086089 * pow(t - 60.0, -0.0755148492), 0.0, 1.0);
    float b = t >= 66.0 ? 1.0 : (t <= 19.0 ? 0.0 : clamp(0.54320678911 * log(t - 10.0) - 1.19625408914, 0.0, 1.0));
    return pow(vec3(r, g, b), vec3(2.2));
  }

  // ---- background stars, seen through the lens ------------------------------
  float starLayer(vec3 d, float scale, float keep) {
    vec3 p = d * scale;
    vec3 i = floor(p);
    float h = hash13(i);
    if (h < keep) return 0.0;
    vec3 c = vec3(hash13(i + 1.37), hash13(i + 2.71), hash13(i + 4.13));
    return smoothstep(0.2, 0.0, length(fract(p) - c)) * (h - keep) / (1.0 - keep);
  }
  vec3 sky(vec3 d) {
    float s = starLayer(d, 110.0, 0.975) * 1.6 + starLayer(d, 260.0, 0.985);
    return vec3(0.0025, 0.003, 0.0055) + s * vec3(0.92, 0.95, 1.0);
  }

  // ---- accretion disk --------------------------------------------------------
  // hit: point on the disk plane (local, y = 0). toObserver: photon direction.
  vec4 disk(vec3 hit, vec3 toObserver) {
    float r = length(hit.xz);

    // Keplerian flow: inner gas orbits faster, so turbulence shears into streaks.
    float ang = uTime * 1.15 * pow(r, -1.5);
    float cs = cos(ang);
    float sn = sin(ang);
    vec2 q = vec2(cs * hit.x - sn * hit.z, sn * hit.x + cs * hit.z);
    float n = fbm(vec3(q * 0.55, r * 2.3));
    float streaks = fbm(vec3(q * 1.7, r * 7.5 + 3.1));
    float density = smoothstep(0.22, 0.88, n * 0.72 + streaks * 0.48);

    float inner = smoothstep(R_IN * 0.92, R_IN * 1.3, r);
    float outer = 1.0 - smoothstep(R_OUT * 0.5, R_OUT, r);

    // Temperature falls outward: golden-white inside, deep orange at the rim.
    float x = R_IN / r;
    float temp = mix(1900.0, 7000.0, pow(x, 1.3));

    // Relativistic Doppler beaming + gravitational redshift.
    vec3 vdir = normalize(vec3(hit.z, 0.0, -hit.x));
    float beta = clamp(sqrt(0.5 / max(r - 1.0, 0.2)), 0.0, 0.75);
    float gamma = inversesqrt(1.0 - beta * beta);
    float D = 1.0 / (gamma * (1.0 - beta * dot(vdir, toObserver)));
    float g = D * sqrt(max(1.0 - 1.0 / r, 0.0));

    vec3 col = blackbody(temp * g);
    float lum = pow(g, 3.5) * (0.3 + 1.35 * density) * pow(x, 1.6) * 1.9;
    float a = clamp((0.22 + 0.78 * density) * inner * outer, 0.0, 0.93);
    return vec4(col * lum * uIntensity, a);
  }

  void main() {
    vec3 ro = uCamLocal;
    vec3 fragLocal = (uWorldToLocal * vec4(vWorld, 1.0)).xyz;
    vec3 rd = normalize(fragLocal - ro);

    // Enter the bounding sphere (rays that miss it see flat, unlensed space).
    float bq = dot(ro, rd);
    float cq = dot(ro, ro) - R_BOUND * R_BOUND;
    float disc = bq * bq - cq;
    if (disc <= 0.0) discard;
    vec3 pos = ro + rd * max(-bq - sqrt(disc), 0.0);
    vec3 vel = rd;
    vec3 L = cross(pos, vel);
    float h2 = dot(L, L);

    vec3 col = vec3(0.0); // premultiplied
    float alpha = 0.0;
    bool escaped = false;

    // Null geodesic in Schwarzschild space: x'' = -1.5 h² x / r^5 (rs = 1),
    // integrated backwards from the eye (velocity Verlet, adaptive step).
    for (int i = 0; i < STEPS; i++) {
      float r = length(pos);
      if (r < 1.0) break; // fell through the event horizon
      float dt = clamp(0.07 * r, 0.035, 0.9);
      vec3 prev = pos;
      vel += (-1.5 * h2 * pos / pow(r, 5.0)) * (dt * 0.5);
      pos += vel * dt;
      float r2 = length(pos);
      vel += (-1.5 * h2 * pos / pow(r2, 5.0)) * (dt * 0.5);

      if (prev.y * pos.y < 0.0) {
        vec3 hit = mix(prev, pos, prev.y / (prev.y - pos.y));
        float rh = length(hit.xz);
        if (rh > R_IN * 0.92 && rh < R_OUT) {
          vec4 d = disk(hit, -normalize(vel));
          col += (1.0 - alpha) * d.rgb * d.a;
          alpha += (1.0 - alpha) * d.a;
          if (alpha > 0.985) break;
        }
      }
      if (r2 > R_BOUND && dot(pos, vel) > 0.0) {
        escaped = true;
        break;
      }
    }

    if (escaped) {
      // Escaped light: show the lensed sky where bending is strong; fade to
      // transparent where it's negligible so the real scene shows through.
      vec3 dOut = normalize(vel);
      float bend = acos(clamp(dot(dOut, rd), -1.0, 1.0));
      float bgA = smoothstep(0.03, 0.32, bend);
      col += (1.0 - alpha) * sky(dOut) * bgA;
      alpha += (1.0 - alpha) * bgA;
    } else {
      alpha = 1.0; // the shadow: no light comes back
    }

    if (alpha < 0.002) discard;
    gl_FragColor = vec4(col / alpha, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb *= gl_FragColor.a;
  }
`

/**
 * Skills — a black hole with a glowing accretion disk, ray-traced per pixel on
 * a camera-facing quad. The disk keeps a fixed orientation in space (seen
 * ~13° above its plane from the Skills stop), so small camera drift changes
 * the view naturally.
 */
export default function BlackHole({ steps = 100, reduced = false }) {
  const wide = useWide()
  const quad = useRef(null)
  const time = useRef(0)

  const frame = useMemo(() => {
    const f = blackHoleFrame(wide)
    return { center: f.center, size: QUAD_HALF * 2 * f.scale, worldToLocal: f.worldToLocal }
  }, [wide])

  const geometry = useMemo(() => new PlaneGeometry(1, 1), [])
  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          uWorldToLocal: { value: new Matrix4() },
          uCamLocal: { value: new Vector3() },
          uTime: { value: 0 },
          uIntensity: { value: 1 },
        },
        vertexShader,
        fragmentShader: fragmentShader(steps),
        transparent: true,
        premultipliedAlpha: true,
        blending: NormalBlending,
        depthWrite: false,
      }),
    [steps],
  )

  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])

  useFrame(({ camera }, delta) => {
    const mesh = quad.current
    if (!mesh || !isNear(2, 1.8)) return
    if (!reduced) time.current += Math.min(delta, 0.05)
    mesh.quaternion.copy(camera.quaternion) // billboard
    const u = mesh.material.uniforms
    u.uWorldToLocal.value.copy(frame.worldToLocal)
    u.uCamLocal.value.copy(camera.position).applyMatrix4(frame.worldToLocal)
    u.uTime.value = time.current
  })

  return (
    // Appears only once the camera sets off toward Skills, so it never sits
    // behind the About text.
    <Station index={2} ahead={0.6} behind={1.8}>
      <mesh
        ref={quad}
        geometry={geometry}
        material={material}
        position={frame.center}
        scale={frame.size}
        frustumCulled={false}
      />
    </Station>
  )
}
