/* =========================================================
   water.js — sóng nước WebGL
   WebGL cho phép card đồ họa tính màu của TỪNG điểm ảnh cùng lúc
   (chương trình nhỏ chạy trên GPU gọi là "shader").
   Ở đây shader mô phỏng mặt nước:
     - độ cao mặt nước h = sin(k·x − ω·t) · e^(−|x|/150)  (x = khoảng cách tới mép sóng)
     - từ độ dốc của h tính ra "pháp tuyến" (hướng mặt nước) → tính ánh sáng phản chiếu
     - thêm vân sáng lăn tăn (caustics) bằng hàm nhiễu (noise)
   Máy không hỗ trợ WebGL thì hàm trả về false để theme.js dùng bản canvas 2D.
   ========================================================= */

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `
precision mediump float;
uniform vec2  uRes;      // kích thước canvas (điểm ảnh thật)
uniform float uDpr;      // tỉ lệ điểm ảnh thật / điểm ảnh CSS
uniform vec2  uO;        // tâm sóng (px CSS)
uniform float uR;        // bán kính hiện tại (px CSS)
uniform float uT;        // thời gian (giây)
uniform float uP;        // tiến độ 0..1
uniform vec3  uC1, uC2, uC3;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;   // toạ độ px CSS, gốc trên-trái
  vec2 v = p - uO;
  float d = length(v);
  vec2 dir = v / (d + 0.0001);
  float a = atan(v.y, v.x);

  // Mép sóng gợn theo góc và thời gian
  float amp = min(1.0, uR / 160.0);
  float wob = amp * uR * (0.022 * sin(6.0 * a + uT * 7.0)
                        + 0.014 * sin(11.0 * a - uT * 5.0)
                        + 0.012 * (noise(vec2(a * 3.0, uT * 1.5)) - 0.5));
  float x = (uR + wob) - d;                       // > 0: bên trong khối nước

  // Mặt nước: sóng tắt dần quanh mép
  float k = 0.07;
  float env = exp(-abs(x) / 150.0);
  float slope = cos(x * k - uT * 9.0) * k * env * 26.0;
  vec3 n = normalize(vec3(-dir * slope, 1.0));
  vec3 L = normalize(vec3(-0.4, -0.6, 0.7));
  float diff = clamp(dot(n, L), 0.0, 1.0);
  float spec = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 60.0);

  // Màu: giữa là nền nhạt c3, gần mép chuyển sang c2 rồi c1
  float band = smoothstep(170.0, 0.0, x);
  vec3 col = mix(uC3, uC2, band * 0.85);
  col = mix(col, uC1, smoothstep(34.0, 0.0, x) * 0.55);

  // Caustics: vân sáng lăn tăn dưới đáy nước
  vec2 q = p * 0.012 + vec2(uT * 0.3, -uT * 0.2);
  float c = noise(q * 2.0 + noise(q * 3.0 + uT * 0.5) * 2.0);
  col += pow(c, 6.0) * 0.4 * (1.0 - band * 0.5);
  col = col * (0.86 + 0.14 * diff) + spec * 0.85;

  float inside = smoothstep(-1.5, 1.5, x);
  // Các gợn sóng chạy phía trước mép
  float ahead = x < 0.0 ? pow(0.5 + 0.5 * sin(-x * 0.11 - uT * 6.0), 10.0) * exp(x / 70.0) * 0.5 * (1.0 - uP * 0.6) : 0.0;
  float alpha = max(inside * 0.96, ahead);
  vec3 outc = mix(mix(uC2, vec3(1.0), 0.3), col, inside);
  outc += exp(-abs(x - 9.0) / 3.0) * 0.7;          // viền sáng như mặt nước bắt đèn
  gl_FragColor = vec4(min(outc, 1.0) * alpha, alpha);  // màu "nhân sẵn alpha" (premultiplied)
}`;

let gl = null, canvas = null, prog = null, U = {}, failed = false;

function hexToVec(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
}

function init() {
  if (gl || failed) return !!gl;
  try {
    canvas = document.createElement("canvas");
    canvas.className = "fx-canvas";
    canvas.setAttribute("aria-hidden", "true");
    gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: false, alpha: true });
    if (!gl) throw new Error("no webgl");

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);

    // 1 hình chữ nhật phủ kín màn hình (2 tam giác)
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    ["uRes", "uDpr", "uO", "uR", "uT", "uP", "uC1", "uC2", "uC3"].forEach(k => U[k] = gl.getUniformLocation(prog, k));
    canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); failed = true; gl = null; });
    document.body.appendChild(canvas);
    return true;
  } catch (err) {
    console.warn("WebGL không dùng được, chuyển sang canvas 2D:", err.message);
    failed = true; gl = null;
    return false;
  }
}

/* Chạy 1 làn sóng. onCover() được gọi khi nước đã phủ kín màn hình (lúc đổi theme).
   Trả về Promise<true> khi xong, hoặc Promise<false> nếu máy không có WebGL. */
export function waterRipple(note, ox, oy, onCover) {
  if (!init()) return Promise.resolve(false);
  return new Promise(resolve => {
    const dpr = Math.min(devicePixelRatio || 1, 1.25);   // giới hạn độ phân giải cho mượt trên điện thoại
    const W = innerWidth, H = innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform1f(U.uDpr, dpr);
    gl.uniform2f(U.uO, ox, oy);
    gl.uniform3fv(U.uC1, hexToVec(note.c1));
    gl.uniform3fv(U.uC2, hexToVec(note.c2));
    gl.uniform3fv(U.uC3, hexToVec(note.c3));

    const R = Math.hypot(Math.max(ox, W - ox), Math.max(oy, H - oy)) + 80;
    const DUR = 1300, t0 = performance.now();
    canvas.classList.add("on");

    function frame(now) {
      if (!gl) { canvas.classList.remove("on"); onCover(); resolve(true); return; }  // mất WebGL giữa chừng
      const t = now - t0, p = Math.min(1, t / DUR), e = 1 - Math.pow(1 - p, 3);
      gl.uniform1f(U.uR, Math.max(1, e * R));
      gl.uniform1f(U.uT, t / 1000);
      gl.uniform1f(U.uP, p);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      if (p < 1) { requestAnimationFrame(frame); return; }
      onCover();
      requestAnimationFrame(() => {
        canvas.classList.remove("on");                      // lớp nước mờ dần (CSS .fx-canvas)
        setTimeout(() => { if (gl) { gl.clear(gl.COLOR_BUFFER_BIT); } resolve(true); }, 520);
      });
    }
    requestAnimationFrame(frame);
  });
}
