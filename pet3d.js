// ตัวสัตว์เลี้ยง 3D วาดด้วย WebGL ในตัวเบราว์เซอร์ (ไม่ใช้ไลบรารีและไม่ใช่ AI)
const Pet3D = (() => {
  const canvas = document.createElement('canvas');
  canvas.className = 'pet3d';
  canvas.setAttribute('aria-label', 'ตัวสัตว์เลี้ยง 3D');
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false });
  if (!gl) return { ok: false };

  const VS = `attribute vec3 p, n; uniform mat4 M, VP; varying vec3 vN, vL;
    void main() {
      vec3 s = vec3(dot(M[0].xyz, M[0].xyz), dot(M[1].xyz, M[1].xyz), dot(M[2].xyz, M[2].xyz));
      vN = mat3(M[0].xyz, M[1].xyz, M[2].xyz) * (n / s);
      vL = p;
      gl_Position = VP * M * vec4(p, 1.0);
    }`;
  const FS = `precision mediump float; varying vec3 vN, vL;
    uniform vec3 col, col2; uniform float alpha, gloss; uniform int pat;
    void main() {
      vec3 c = col;
      if (pat == 1 && vL.z > -0.25 && length(vec2(abs(vL.x) - 0.46, vL.y - 0.1) / vec2(0.43, 0.55)) < 1.0) c = col2;
      if (pat == 2 && vL.x > 0.02) c = col2;
      if (pat == 3 && (distance(vL, vec3(-0.6, 0.55, 0.55)) < 0.36 || distance(vL, vec3(0.75, -0.1, 0.55)) < 0.3 || distance(vL, vec3(0.5, 0.8, -0.3)) < 0.35 || distance(vL, vec3(-0.9, 0.0, -0.3)) < 0.4)) c = col2;
      if (pat == 4 && ((vL.y > 0.5 && sin(vL.x * 17.0) > 0.35) || (abs(vL.x) > 0.65 && sin(vL.z * 13.0) > 0.45))) c = col2;
      if (pat == 5 && sin(vL.y * 15.0) > 0.55) c = col2;
      vec3 N = normalize(vN), L = normalize(vec3(-0.45, 0.75, 0.6)), V = vec3(0.0, 0.12, 0.99);
      float d = dot(N, L) * 0.5 + 0.5;
      vec3 o = c * (0.5 + 0.62 * d);
      o += pow(1.0 - max(dot(N, V), 0.0), 3.0) * 0.22;
      o += pow(max(dot(reflect(-L, N), V), 0.0), 28.0) * gloss;
      if (alpha < 1.0) o = col;
      gl_FragColor = vec4(o, alpha);
    }`;

  function shader(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    return s;
  }
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return { ok: false };
  gl.useProgram(prog);
  const U = {};
  ['M', 'VP', 'col', 'col2', 'alpha', 'gloss', 'pat'].forEach(k => U[k] = gl.getUniformLocation(prog, k));
  const aP = gl.getAttribLocation(prog, 'p');
  const aN = gl.getAttribLocation(prog, 'n');
  gl.enableVertexAttribArray(aP);
  gl.enableVertexAttribArray(aN);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  // ---------- รูปทรงพื้นฐาน ----------
  function mesh(rows, cols, fn) {
    const data = [];
    const index = [];
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j <= cols; j++) data.push(...fn(i / rows, j / cols * Math.PI * 2));
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++) {
        const a = i * (cols + 1) + j;
        const b = a + cols + 1;
        index.push(a, b, a + 1, b, b + 1, a + 1);
      }
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);
    return { vbo, ibo, count: index.length };
  }
  const ball = mesh(20, 28, (v, u) => {
    const a = v * Math.PI;
    const p = [Math.sin(a) * Math.cos(u), Math.cos(a), Math.sin(a) * Math.sin(u)];
    return [...p, ...p];
  });
  const cone = mesh(8, 20, (v, u) => {
    const r = v;
    return [r * Math.cos(u), 1 - 2 * v, r * Math.sin(u), Math.cos(u) * 0.9, 0.45, Math.sin(u) * 0.9];
  });
  const tube = mesh(1, 16, (v, u) => [Math.cos(u), -v, Math.sin(u), Math.cos(u), 0, Math.sin(u)]);
  const ring = mesh(10, 28, (v, u) => {
    const a = v * Math.PI * 2;
    const r = 1 + 0.13 * Math.cos(a);
    return [r * Math.cos(u), r * Math.sin(u), 0.13 * Math.sin(a), Math.cos(a) * Math.cos(u), Math.cos(a) * Math.sin(u), Math.sin(a)];
  });

  // ---------- เมทริกซ์ ----------
  const mul = (a, b) => {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++)
      for (let r = 0; r < 4; r++)
        o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  };
  const T = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
  const S = (x, y = x, z = x) => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]);
  const RX = a => new Float32Array([1, 0, 0, 0, 0, Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1]);
  const RY = a => new Float32Array([Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1]);
  const RZ = a => new Float32Array([Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const chain = (...m) => m.reduce(mul);
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const mix = (a, b, k) => a.map((v, i) => v * (1 - k) + b[i] * k);

  function draw(shape, M, color, o = {}) {
    gl.bindBuffer(gl.ARRAY_BUFFER, shape.vbo);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, shape.ibo);
    gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 24, 12);
    gl.uniformMatrix4fv(U.M, false, M);
    gl.uniform3fv(U.col, color);
    gl.uniform3fv(U.col2, o.col2 || color);
    gl.uniform1i(U.pat, o.pat || 0);
    gl.uniform1f(U.alpha, o.alpha === undefined ? 1 : o.alpha);
    gl.uniform1f(U.gloss, o.gloss === undefined ? 0.08 : o.gloss);
    gl.drawElements(gl.TRIANGLES, shape.count, gl.UNSIGNED_SHORT, 0);
  }

  // ---------- ตัวสัตว์ ----------
  const STAGE = {
    baby: { k: 0.8, hr: 0.8, leg: 0.24, bl: 0.55, bh: 0.52, bw: 0.56, neck: 0, snout: 0.75 },
    child: { k: 0.9, hr: 0.72, leg: 0.46, bl: 0.76, bh: 0.55, bw: 0.57, neck: 0.1, snout: 0.95 },
    adult: { k: 1, hr: 0.62, leg: 0.8, bl: 1.05, bh: 0.6, bw: 0.6, neck: 0.3, snout: 1.25 }
  };
  const black = [0.07, 0.05, 0.05];
  const white = [1, 1, 1];
  const gold = [1, 0.79, 0.2];
  const red = [0.9, 0.27, 0.27];
  const blue = [0.27, 0.53, 0.9];
  const pink = [0.96, 0.45, 0.55];

  let state = null;
  let yawUser = 0;

  function scene(t) {
    const { look: L, stage, anim, mood, wear = {}, walk } = state;
    const P = STAGE[stage];
    const main = rgb(L.main);
    const patch = rgb(L.patch);
    const flat = L.muzzle === 'flat';
    const sleeping = mood === 'sleep';
    const pat = { mask: 1, half: 2, spots: 3, stripes: 4 }[L.pattern] || 0;
    const bodyPat = pat === 1 ? 0 : pat;

    let x = 0, y = 0, z = 0, yaw = 0.35, roll = 0, swing = 0, rate = 8, pitch = 0, wag = Math.sin(t * 9) * 0.45;
    if (anim === 'idle' && walk && mood !== 'sad' && mood !== 'sick') {
      // เดินเล่นซ้ายขวาเป็นรอบ รอบละ 12 วินาที
      const c = (t % 12) / 12;
      const path = [[0, 0], [0.45, 0], [0.55, -1.2], [0.67, -1.2], [0.8, 1.2], [0.88, 1.2], [0.96, 0], [1, 0]];
      for (let i = 1; i < path.length; i++) {
        const [c0, x0] = path[i - 1];
        const [c1, x1] = path[i];
        if (c >= c0 && c <= c1) {
          x = x0 + (x1 - x0) * (c - c0) / (c1 - c0);
          if (x1 !== x0) { yaw = x1 > x0 ? 1.35 : -1.35; swing = 0.5; y = Math.abs(Math.sin(t * rate)) * 0.05; }
        }
      }
    }
    if (anim === 'play') { x = Math.sin(t * 3) * 1.1; z = Math.cos(t * 3) * 0.5 - 0.4; yaw = Math.atan2(Math.cos(t * 3) * 1.1, -Math.sin(t * 3) * 0.5); swing = 0.8; rate = 16; y = Math.abs(Math.sin(t * 8)) * 0.2; }
    if (anim === 'food' || anim === 'water') pitch = 0.45 + Math.sin(t * 11) * 0.15;
    if (anim === 'bath') yaw += Math.sin(t * 28) * 0.18;
    if (anim === 'jump') { y = Math.abs(Math.sin(t * 6)) * 0.5; wag *= 1.5; }
    if (anim === 'spin') yaw = t * 6;
    if (anim === 'dance') { roll = Math.sin(t * 7) * 0.18; y = Math.abs(Math.sin(t * 7)) * 0.25; yaw = Math.sin(t * 3.5) * 0.7; }
    if (mood === 'sick') pitch = 0.22;
    if (sleeping) { pitch = 0.3; wag = 0; }

    const leg = sleeping ? P.leg * 0.18 : P.leg;
    const by = leg + P.bh * 0.78;
    const breathe = Math.sin(t * (sleeping ? 2 : 3.2)) * 0.018;
    const root = chain(T(x, y, z), RY(yaw + yawUser), RZ(roll), S(P.k));

    draw(ball, chain(T(x, 0.01, z), RY(yaw + yawUser), S(P.bw * 1.25 * P.k, 0.01, (P.bl + 0.25) * P.k)), black, { alpha: 0.17 });

    const part = (m, color, o, shape = ball) => draw(shape, mul(root, m), color, o);
    // ลำตัว อก คอ
    const torso = (grow, color, o) => {
      part(chain(T(0, by, -0.1), S(P.bw * grow, (P.bh + breathe) * grow, P.bl * grow)), color, o);
      part(chain(T(0, by + 0.06, P.bl * 0.42 - 0.1), S(P.bw * 0.93 * grow, (P.bh * 1.02 + breathe) * grow, P.bw * 0.85 * grow)), color, o);
    };
    torso(1, main, { pat: bodyPat, col2: patch });
    if (wear.body) torso(1.07, wear.body === 'sweater-blue' ? blue : red, { pat: 5, col2: white, gloss: 0 });

    // ขา
    const pivot = leg + 0.22;
    [[-1, 1, 0], [1, 1, Math.PI], [-1, -1, Math.PI], [1, -1, 0]].forEach(([sx, sz, phase]) => {
      let a = Math.sin(t * rate + phase) * swing;
      if (sleeping) a = sz > 0 ? -1.45 : 1.45;
      if (anim === 'dance' && sz > 0) a = -0.7 - Math.sin(t * 7 + phase) * 0.6;
      const base = chain(T(sx * P.bw * 0.62, pivot, sz > 0 ? P.bl * 0.48 : -P.bl * 0.68), RX(a));
      part(mul(base, S(0.16, pivot - 0.11, 0.17)), main, {}, tube);
      part(chain(base, T(0, -pivot + 0.13, 0.06), S(0.2, 0.13, 0.25)), mix(main, white, 0.35));
      if (sz < 0) part(chain(T(sx * P.bw * 0.66, by - P.bh * 0.25, -P.bl * 0.62), S(0.22, 0.34, 0.34)), main);
    });

    // หาง
    const tail = chain(T(0, by + P.bh * 0.45, -P.bl * 0.98), RY(wag));
    if (L.tail === 'curl') {
      for (let i = 0; i < 16; i++) {
        const a = -1.2 + i * 0.36;
        const r = 0.3 - i * 0.008;
        part(chain(tail, T(i * 0.009, 0.22 + Math.sin(a) * r, -Math.cos(a) * r), S(0.13 - i * 0.004)), i > 11 ? patch : main);
      }
    } else if (L.tail === 'long') {
      for (let i = 0; i < 12; i++) part(chain(tail, T(0, i * 0.07 + i * i * 0.002, -i * 0.065), S(0.15 - i * 0.007)), i > 8 ? mix(patch, white, 0.3) : patch);
    } else {
      part(chain(tail, T(0, 0.06, -0.12), S(0.17, 0.17, 0.24)), patch);
    }

    // หัว
    const hr = P.hr;
    const hy = by + P.bh * 0.5 + hr * 0.55 + P.neck - (sleeping ? 0.3 : 0) - pitch * 0.4;
    const hz = P.bl * 0.68 + 0.12 + pitch * 0.25;
    if (P.neck > 0.05) part(chain(T(0, (hy + by) / 2, (hz + P.bl * 0.45) / 2), RX(0.45), S(0.32, (hy - by) * 0.62, 0.34)), main);
    const tilt = anim === 'idle' && t % 5 > 3.6 ? 0.16 : 0;
    const head = chain(root, T(0, hy, hz), RY(-0.12), RZ(tilt), RX(pitch), S(hr));
    const h = (m, color, o, shape = ball) => draw(shape, mul(head, m), color, o);

    h(S(1.02, 0.95, 0.93), main, { pat, col2: patch });

    if (L.ears === 'pointed') {
      [-1, 1].forEach(s => {
        h(chain(T(s * 0.56, 0.9, -0.05), RZ(-s * 0.4), S(0.34, 0.48, 0.2)), patch, {}, cone);
        h(chain(T(s * 0.54, 0.84, 0.07), RZ(-s * 0.4), S(0.2, 0.32, 0.1)), pink, {}, cone);
      });
    } else if (L.ears === 'floppy') {
      [-1, 1].forEach(s => h(chain(T(s * 0.98, 0.02, -0.05), RZ(s * (0.28 + Math.abs(wag) * swing * 0.3)), S(0.22, 0.62, 0.34)), patch));
    } else {
      [-1, 1].forEach(s => {
        h(chain(T(s * 0.74, 0.66, -0.02), RZ(s * -0.45), S(0.4, 0.2, 0.3)), patch);
        h(chain(T(s * 1.0, 0.44, 0.12), RZ(s * 0.38), S(0.2, 0.36, 0.22)), patch);
      });
    }

    const sn = P.snout;
    let noseZ, mouthZ;
    if (flat) {
      const d = stage === 'adult' ? 0.1 : 0;
      h(chain(T(0, -0.34, 0.74 + d), S(0.52, 0.38, 0.34 + d)), [0.33, 0.26, 0.24]);
      h(chain(T(0, -0.05, 0.93 + d), S(0.34, 0.06, 0.12)), [0.22, 0.17, 0.16]);
      noseZ = 1.05 + d * 2;
      mouthZ = 1.04 + d * 2;
      h(chain(T(0, -0.19, noseZ), S(0.19, 0.12, 0.09)), black, { gloss: 0.4 });
    } else {
      h(chain(T(0, -0.3, 0.64 + sn * 0.14), S(0.43, 0.33, 0.2 + sn * 0.28)), mix(main, white, 0.5));
      noseZ = 0.84 + sn * 0.42;
      mouthZ = noseZ - 0.1;
      h(chain(T(0, -0.17, noseZ - 0.02), S(0.15, 0.11, 0.1)), black, { gloss: 0.4 });
    }
    h(chain(T(0, -0.47, mouthZ - 0.03), S(0.17, 0.03, 0.06)), black);
    if (mood === 'happy') h(chain(T(0, -0.6, mouthZ - 0.1), S(0.12, 0.15 + Math.sin(t * 9) * 0.02, 0.07)), pink);

    const er = flat ? 0.21 : 0.165;
    const ex = flat ? 0.43 : 0.37;
    const ez = 0.83;
    const open = sleeping ? 0.1 : mood === 'sick' ? 0.45 : t % 4 > 3.85 ? 0.12 : 1;
    [-1, 1].forEach(s => {
      h(chain(T(s * ex, 0.1, ez), S(er * 1.12, er * 1.12 * open, er * 0.5)), sleeping ? black : white);
      h(chain(T(s * ex, 0.1, ez + 0.05), S(er, er * open, er * 0.65)), black, { gloss: 0.5 });
      if (open > 0.3) {
        h(chain(T(s * ex + er * 0.3, 0.1 + er * 0.35 * open, ez + 0.05 + er * 0.62), S(er * 0.26)), white);
        h(chain(T(s * ex - er * 0.25, 0.1 - er * 0.3 * open, ez + 0.05 + er * 0.62), S(er * 0.11)), white);
      }
      if (mood === 'sad' || mood === 'sick') h(chain(T(s * ex, 0.4, 0.9), RZ(-s * 0.45), S(0.2, 0.045, 0.06)), black);
    });
    if (mood === 'sick') h(chain(T(0.2, -0.5, mouthZ + 0.05), RZ(0.9), S(0.05, 0.36, 0.05)), [0.95, 0.95, 1], { gloss: 0.5 });

    // เครื่องแต่งตัว
    const gold1 = { gloss: 0.6 };
    if (wear.hat === 'cap') {
      h(chain(T(0, 0.74, -0.02), S(0.72, 0.42, 0.72)), blue);
      h(chain(T(0, 0.74, 0.66), RX(0.12), S(0.46, 0.06, 0.42)), blue);
      h(chain(T(0, 1.17, -0.02), S(0.1)), white);
    } else if (wear.hat === 'party') {
      h(chain(T(0, 1.34, 0), S(0.38, 0.52, 0.38)), pink, {}, cone);
      h(chain(T(0, 1.88, 0), S(0.13)), gold);
    } else if (wear.hat === 'crown') {
      h(chain(T(0, 0.98, 0), RX(Math.PI / 2), S(0.42, 0.42, 1)), gold, gold1, ring);
      h(chain(T(0, 1.0, 0), S(0.42, 0.16, 0.42)), gold, gold1, tube);
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2;
        h(chain(T(Math.sin(a) * 0.39, 1.14, Math.cos(a) * 0.39), S(0.1, 0.2, 0.1)), gold, gold1, cone);
      }
    }
    if (wear.face === 'glasses') {
      const gz = flat && stage === 'adult' ? 1.07 : 1.05;
      [-1, 1].forEach(s => h(chain(T(s * ex, 0.1, gz), S(er * 1.45, er * 1.45, 0.3)), [0.85, 0.25, 0.2], { gloss: 0.5 }, ring));
      h(chain(T(0, 0.14, gz), S(ex - er * 1.3, 0.03, 0.03)), [0.85, 0.25, 0.2]);
    }

    const ny = hy - hr * 0.82;
    const nz = hz - hr * 0.05;
    if (wear.neck === 'bow') {
      [-1, 1].forEach(s => part(chain(T(s * 0.17, ny - 0.02, nz + hr * 0.82), RZ(s * Math.PI / 2), S(0.13, 0.17, 0.08)), red, {}, cone));
      part(chain(T(0, ny - 0.02, nz + hr * 0.84), S(0.08)), gold);
    } else if (stage !== 'baby') {
      const color = stage === 'adult' ? red : blue;
      part(chain(T(0, ny, nz), RX(Math.PI / 2 - 0.3), S(hr * 0.64, hr * 0.72, 0.55)), color, {}, ring);
      part(chain(T(0, ny - 0.17, nz + hr * 0.74), S(0.1)), gold, gold1);
    }
  }

  function frame(ms) {
    requestAnimationFrame(frame);
    if (!state || !canvas.offsetParent) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(canvas.clientWidth * ratio);
    const h = Math.round(canvas.clientHeight * ratio);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const f = 1 / Math.tan(0.265);
    const proj = new Float32Array([f * h / w, 0, 0, 0, 0, f, 0, 0, 0, 0, -1.02, -1, 0, 0, -0.4, 0]);
    gl.uniformMatrix4fv(U.VP, false, chain(proj, T(0, 0, -8.6), RX(0.13), T(0, -1.65, 0)));
    scene(ms / 1000);
  }
  requestAnimationFrame(frame);

  // ลากนิ้วเพื่อหมุนดูรอบตัว
  let lastX = null, moved = 0;
  canvas.addEventListener('pointerdown', e => { lastX = e.clientX; moved = 0; });
  window.addEventListener('pointerup', () => lastX = null);
  window.addEventListener('pointercancel', () => lastX = null);
  canvas.addEventListener('pointermove', e => {
    if (lastX === null || (state && !state.walk)) return;
    yawUser += (e.clientX - lastX) * 0.015;
    moved += Math.abs(e.clientX - lastX);
    lastX = e.clientX;
  });
  canvas.addEventListener('click', e => { if (moved > 8) e.stopPropagation(); });

  return {
    ok: true,
    show(el, next) {
      state = next;
      if (canvas.parentNode !== el || el.childNodes.length !== 1) el.replaceChildren(canvas);
    }
  };
})();
