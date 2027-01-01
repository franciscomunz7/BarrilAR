import { useEffect, useRef, useState } from 'react';

const VERT_SHADER = `
  attribute vec2 a_pos;
  void main() {
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

const FRAG_SHADER = `
  precision mediump float;
  uniform vec2 u_res;
  uniform float u_time;
  uniform vec2 u_mouse;
  uniform float u_mouseActive;
  uniform float u_dark;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.02;
      a *= 0.5;
    }
    return v;
  }

  float oilField(vec2 p, float t) {
    vec2 q = vec2(
      fbm(p + vec2(0.0, 0.0) + t * vec2(0.09, 0.06)),
      fbm(p + vec2(5.2, 1.3) + t * vec2(-0.07, 0.08))
    );
    vec2 r = vec2(
      fbm(p + 3.2 * q + vec2(1.7, 9.2) + t * 0.06),
      fbm(p + 3.2 * q + vec2(8.3, 2.8) - t * 0.05)
    );
    return fbm(p + 2.8 * r);
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / u_res.xy;
    float aspect = u_res.x / max(u_res.y, 1.0);
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0) * 2.1;

    if (u_mouseActive > 0.5) {
      vec2 m = (u_mouse - 0.5) * vec2(aspect, 1.0) * 2.1;
      vec2 d = p - m;
      float dist = length(d);
      float push = exp(-dist * 2.4) * 0.28;
      p += normalize(d + vec2(0.0001)) * push;
    }

    float t = u_time * 0.32;
    float f = oilField(p, t);

    // Approximate normal via finite differences for metallic specular sheen
    float eps = 0.018;
    float fx = oilField(p + vec2(eps, 0.0), t);
    float fy = oilField(p + vec2(0.0, eps), t);
    vec3 n = normalize(vec3((f - fx) * 14.0, (f - fy) * 14.0, 1.0));
    vec3 lightDir = normalize(vec3(0.45, 0.65, 0.75));
    vec3 viewDir = vec3(0.0, 0.0, 1.0);
    vec3 halfVec = normalize(lightDir + viewDir);

    float spec = pow(max(dot(n, halfVec), 0.0), 18.0);
    float rim = smoothstep(0.46, 0.78, f);

    vec3 col;
    if (u_dark > 0.5) {
      vec3 baseCrude = vec3(0.020, 0.024, 0.031);   // #050608
      vec3 deepAmber = vec3(0.085, 0.062, 0.028);   // bronze / dark amber
      vec3 liquidGold = vec3(0.85, 0.62, 0.24);     // specular gold
      col = mix(baseCrude, deepAmber, rim * 0.85);
      col += liquidGold * spec * 0.48;
    } else {
      vec3 baseLight = vec3(0.968, 0.973, 0.980);   // #F7F8FA
      vec3 softAmber = vec3(0.92, 0.85, 0.73);
      vec3 goldSheen = vec3(0.83, 0.63, 0.30);
      col = mix(baseLight, softAmber, rim * 0.35);
      col += goldSheen * spec * 0.22;
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

export default function LiquidGoldCanvas({ isDark = true }) {
  const canvasRef = useRef(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const gl = canvas.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'low-power' });
    if (!gl) {
      setWebglFailed(true);
      return undefined;
    }

    const compile = (type, src) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT_SHADER);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SHADER);
    if (!vs || !fs) {
      setWebglFailed(true);
      return undefined;
    }

    const prog = gl.createProgram();
    if (!prog) {
      setWebglFailed(true);
      return undefined;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setWebglFailed(true);
      return undefined;
    }
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const aPos = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, 'u_res');
    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uMouse = gl.getUniformLocation(prog, 'u_mouse');
    const uMouseActive = gl.getUniformLocation(prog, 'u_mouseActive');
    const uDark = gl.getUniformLocation(prog, 'u_dark');

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, active: 0 };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const scale = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(rect.width * scale * 0.65));
      canvas.height = Math.max(1, Math.round(rect.height * scale * 0.65));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const onPointerMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      mouse.tx = (e.clientX - rect.left) / rect.width;
      mouse.ty = 1.0 - (e.clientY - rect.top) / rect.height;
      mouse.active = 1;
    };
    const onPointerLeave = () => {
      mouse.active = 0;
    };

    const parent = canvas.parentElement;
    if (parent && window.matchMedia('(pointer: fine)').matches) {
      parent.addEventListener('pointermove', onPointerMove, { passive: true });
      parent.addEventListener('pointerleave', onPointerLeave, { passive: true });
    }

    let rafId = 0;
    const render = (ms) => {
      mouse.x += (mouse.tx - mouse.x) * 0.06;
      mouse.y += (mouse.ty - mouse.y) * 0.06;

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, prefersReduced ? 1.5 : ms * 0.001);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.uniform1f(uMouseActive, mouse.active);
      gl.uniform1f(uDark, isDark ? 1.0 : 0.0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      if (parent) {
        parent.removeEventListener('pointermove', onPointerMove);
        parent.removeEventListener('pointerleave', onPointerLeave);
      }
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [isDark]);

  if (webglFailed) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_top,rgba(212,161,78,0.16),transparent_65%)]"
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full z-0"
    />
  );
}
