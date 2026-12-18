"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragment = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform vec2 uRes;
  uniform float uScroll;
  uniform float uBoost;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
    return v;
  }

  void main() {
    vec2 aspect = vec2(uRes.x / uRes.y, 1.0);
    vec2 p = vUv * aspect;
    vec2 m = uMouse * aspect;

    // Glow anchor drifts with the page: hero centre-bottom, then wanders.
    float s = uScroll;
    vec2 base = vec2(0.5 + 0.32 * sin(s * 6.2831 * 1.5), 0.1 + 0.22 * (1.0 - cos(s * 6.2831)));
    vec2 anchor = mix(base * aspect, m, 0.28);

    float n = fbm(p * 1.8 + vec2(uTime * 0.035, -uTime * 0.025));
    float d = length(p - anchor) + (n - 0.5) * 0.42;
    float glow = smoothstep(0.9, 0.0, d);
    glow = pow(glow, 2.2);

    vec3 bg = vec3(0.043, 0.043, 0.059);
    vec3 blue = vec3(0.145, 0.19, 1.0);
    vec3 col = bg + blue * glow * (0.2 + 0.2 * uBoost);

    // Dot-matrix grid (14px) revealed around the cursor and inside the glow.
    vec2 g = vUv * uRes / 14.0;
    float dotd = length(fract(g) - 0.5);
    float cell = smoothstep(0.2, 0.08, dotd);
    float md = length(p - m);
    float reveal = smoothstep(0.32, 0.0, md) * 0.85 + glow * 0.22;
    vec3 dotCol = mix(vec3(0.55, 0.58, 1.0), vec3(0.886, 1.0, 0.231), smoothstep(0.18, 0.0, md));
    col += dotCol * cell * reveal * (0.16 + 0.2 * uBoost);

    // Film grain.
    col += (hash(vUv * uRes + fract(uTime) * 100.0) - 0.5) * 0.04;
    gl_FragColor = vec4(col, 1.0);
  }
`;

function Field({ still }: { still: boolean }) {
  const { size, invalidate } = useThree();
  const mouse = useRef(new THREE.Vector2(0.5, 0.35));
  const target = useRef(new THREE.Vector2(0.5, 0.35));
  const lastY = useRef(0);
  const boost = useRef(0);
  const mat = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0.5, 0.35) },
      uRes: { value: new THREE.Vector2(1, 1) },
      uScroll: { value: 0 },
      uBoost: { value: 0 },
    }),
    [],
  );

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      target.current.set(e.clientX / window.innerWidth, 1 - e.clientY / window.innerHeight);
      if (still) invalidate();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [still, invalidate]);

  useFrame((state, delta) => {
    if (!mat.current) return;
    const u = mat.current.uniforms;
    u.uRes.value.set(size.width, size.height);
    u.uTime.value += still ? 0 : delta;
    mouse.current.lerp(target.current, 1 - Math.pow(0.001, delta));
    u.uMouse.value.copy(mouse.current);
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const y = window.scrollY;
    u.uScroll.value = y / max;
    const v = Math.min(1, Math.abs(y - lastY.current) / 60);
    lastY.current = y;
    boost.current += (v - boost.current) * 0.08;
    u.uBoost.value = boost.current;
    state.gl.setClearColor("#0b0b0f");
  });

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial ref={mat} vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} depthWrite={false} depthTest={false} />
    </mesh>
  );
}

/** Full-viewport animated night field: blue nebula glow + dot matrix + grain. */
export default function NightField() {
  const still = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return (
    <Canvas
      className="!fixed inset-0 -z-10"
      style={{ position: "fixed", inset: 0, zIndex: -10, pointerEvents: "none" }}
      dpr={[1, 1.5]}
      frameloop={still ? "demand" : "always"}
      gl={{ antialias: false, alpha: false, powerPreference: "high-performance" }}
      aria-hidden
    >
      <Field still={still} />
    </Canvas>
  );
}
