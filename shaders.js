const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uScene;
uniform vec2 uResolution;
uniform float uTime;
uniform float uAberration;
uniform float uFlash;
uniform float uRage;
uniform float uGrain;
uniform float uVignette;
uniform vec2 uShockCenter;
uniform float uShockRadius;
uniform float uShockAmp;

float hash(vec2 p){ return fract(10000.0 * sin((p.x + p.y * uTime) * 0.0174532925)); }

void main(){
  float aspect = uResolution.x / max(1.0, uResolution.y);
  vec2 uv = vUv;
  if (uShockAmp > 0.001) {
    vec2 d = uv - uShockCenter;
    d.x *= aspect;
    float dist = length(d);
    float band = exp(-pow((dist - uShockRadius) * 16.0, 2.0));
    uv += normalize(d + vec2(0.00001)) * band * uShockAmp * vec2(1.0 / aspect, 1.0);
    uv = clamp(uv, 0.0, 1.0);
  }
  vec2 dir = uv - vec2(0.5);
  float ab = uAberration * (0.35 + 0.65 * length(dir));
  vec3 col;
  col.r = texture2D(uScene, clamp(uv + dir * ab * 0.014, 0.0, 1.0)).r;
  col.g = texture2D(uScene, uv).g;
  col.b = texture2D(uScene, clamp(uv - dir * ab * 0.014, 0.0, 1.0)).b;

  vec3 glow = vec3(0.0);
  vec2 px = 2.4 / uResolution;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec3 s = texture2D(uScene, clamp(uv + vec2(float(x), float(y)) * px, 0.0, 1.0)).rgb;
      float m = max(max(s.r, s.g), s.b);
      glow += s * max(0.0, (m - 0.58) / 0.42);
    }
  }
  col += glow / 9.0 * 0.38;

  col = (col - 0.5) * 1.07 + 0.5;
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(lum), col, 1.09);
  col = mix(col, col * vec3(1.28, 0.7, 0.76) + vec3(0.09, 0.0, 0.02), uRage * 0.5);
  col += vec3(uFlash * 0.6);

  col *= 0.965 + 0.035 * sin(gl_FragCoord.y * 3.14159265);
  col += uGrain * (hash(gl_FragCoord.xy) - 0.5) * 0.55;

  float vig = 1.0 - smoothstep(0.42, 0.96, length((vUv - 0.5) * vec2(aspect * 0.74, 1.0)));
  col *= mix(1.0, vig, uVignette);
  gl_FragColor = vec4(max(col, 0.0), 1.0);
}
`;

export function creerPostFX(src, dst) {
  let gl = null;
  try { gl = dst.getContext('webgl', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: false }); } catch (e) {}
  if (!gl) return { actif: false, rendre: () => false };

  const compile = (type, code) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, code); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { gl.deleteShader(s); return null; }
    return s;
  };
  const vs = compile(gl.VERTEX_SHADER, VERT), fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return { actif: false, rendre: () => false };
  const prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return { actif: false, rendre: () => false };
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

  const u = {};
  for (const k of ['uScene', 'uResolution', 'uTime', 'uAberration', 'uFlash', 'uRage', 'uGrain', 'uVignette', 'uShockCenter', 'uShockRadius', 'uShockAmp']) {
    u[k] = gl.getUniformLocation(prog, k);
  }
  gl.uniform1i(u.uScene, 0);

  const resize = () => {
    if (dst.width !== src.width || dst.height !== src.height) { dst.width = src.width; dst.height = src.height; }
    gl.viewport(0, 0, dst.width, dst.height);
    gl.uniform2f(u.uResolution, dst.width, dst.height);
  };

  return {
    actif: true,
    rendre(p = {}) {
      try {
        resize();
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
        gl.uniform1f(u.uTime, p.temps || 0);
        gl.uniform1f(u.uAberration, p.aberration || 0);
        gl.uniform1f(u.uFlash, p.flash || 0);
        gl.uniform1f(u.uRage, p.rage || 0);
        gl.uniform1f(u.uGrain, p.grain !== undefined ? p.grain : 0.012);
        gl.uniform1f(u.uVignette, p.vignette !== undefined ? p.vignette : 0.72);
        const sh = p.shock;
        gl.uniform2f(u.uShockCenter, sh ? sh.x : 0.5, sh ? sh.y : 0.5);
        gl.uniform1f(u.uShockRadius, sh ? sh.r : 0);
        gl.uniform1f(u.uShockAmp, sh ? sh.amp : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        return true;
      } catch (e) { return false; }
    }
  };
}
