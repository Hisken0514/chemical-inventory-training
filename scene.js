"use strict";
// 原專案 factory-storage-room 的場景與著色器；鏡頭固定、正對牆面，看起來像 2D 平面。
const STRIDE = 20, SHADOW = 1024;
const COMMON = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
`;
const VS = COMMON + `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNrm; layout(location=2) in vec2 aUv;
uniform mat4 uVP, uModel; uniform vec2 uScale;
out vec3 vPos, vNrm; out vec2 vUv;
void main(){
  vec4 w = uModel * vec4(aPos, 1.0);
  vPos = w.xyz; vNrm = mat3(uModel) * aNrm; vUv = aUv * uScale;
  gl_Position = uVP * w;
}`;
const FS = COMMON + `
in vec3 vPos, vNrm; in vec2 vUv;
uniform vec3 uColor, uEmis, uEye, uHlColor; uniform float uMetal, uSmooth, uHl, uHasTex;
uniform sampler2D uTex;
uniform sampler2DShadow uSh0, uSh1, uSh2, uSh3;
uniform mat4 uShM[4]; uniform vec3 uLight[4];
out vec4 o;
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
float shadow(sampler2DShadow s, int i, vec3 p){
  vec4 q = uShM[i] * vec4(p, 1.0);
  if (q.w <= 0.0) return 1.0;
  vec3 c = q.xyz / q.w * 0.5 + 0.5;
  if (c.x <= 0.0 || c.x >= 1.0 || c.y <= 0.0 || c.y >= 1.0) return 1.0;
  float t = 1.6 / ${SHADOW}.0, z = c.z - 0.0006, r = 0.0;
  r += texture(s, vec3(c.xy + vec2(-t,-t*0.4), z));
  r += texture(s, vec3(c.xy + vec2( t*0.4,-t), z));
  r += texture(s, vec3(c.xy + vec2( t, t*0.4), z));
  r += texture(s, vec3(c.xy + vec2(-t*0.4, t), z));
  r += texture(s, vec3(c.xy, z));
  return mix(0.15, 1.0, r / 5.0);
}
void main(){
  vec3 N = normalize(vNrm), V = normalize(uEye - vPos);
  vec3 tex = uHasTex > 0.5 ? texture(uTex, vUv).rgb : vec3(1.0);
  vec3 base = lin(uColor) * lin(tex);
  vec3 diff = base * (1.0 - uMetal);
  vec3 f0 = mix(vec3(0.04), base, uMetal);
  float rough = max(1.0 - uSmooth, 0.08), a2 = pow(rough, 4.0);
  float sh[4];
  vec3 sp = vPos + N * 0.02;
  sh[0] = shadow(uSh0, 0, sp); sh[1] = shadow(uSh1, 1, sp); sh[2] = shadow(uSh2, 2, sp); sh[3] = shadow(uSh3, 3, sp);
  // 三色環境光 + 概略的間接反射
  vec3 sky = vec3(0.40,0.41,0.42), eq = vec3(0.33,0.34,0.33), gnd = vec3(0.22,0.25,0.23);
  vec3 amb = N.y > 0.0 ? mix(eq, sky, N.y) : mix(eq, gnd, -N.y);
  float corner = mix(0.72, 1.0, smoothstep(0.0, 0.45, vPos.y) + max(N.y, 0.0));
  vec3 col = diff * lin(amb) * 2.2 * clamp(corner, 0.0, 1.0);
  vec3 R = reflect(-V, N);
  vec3 env = mix(vec3(0.10,0.12,0.11), vec3(0.42,0.43,0.43), smoothstep(-0.4, 0.5, R.y));
  env += vec3(0.55) * smoothstep(0.82, 0.98, R.y) * uSmooth;
  float fres = pow(1.0 - max(dot(N, V), 0.0), 5.0);
  col += env * (f0 + (max(vec3(uSmooth), f0) - f0) * fres) * mix(0.25, 1.0, uSmooth);
  for (int i = 0; i < 4; i++) {
    vec3 L = uLight[i] - vPos; float d2 = dot(L, L); L *= inversesqrt(d2);
    float nl = max(dot(N, L), 0.0);
    if (nl <= 0.0) continue;
    float win = clamp(1.0 - pow(d2 / 81.0, 2.0), 0.0, 1.0);
    vec3 E = lin(vec3(1.0,0.965,0.92)) * 2.5 / max(d2, 0.35) * win * win * nl * sh[i];
    vec3 H = normalize(L + V);
    float nh = max(dot(N, H), 0.0), lh = max(dot(L, H), 0.1);
    float d = nh * nh * (a2 - 1.0) + 1.0;
    float spec = a2 / (d * d * lh * lh * (rough * 4.0 + 2.0));
    col += (diff + f0 * min(spec, 12.0)) * E;
  }
  col += lin(min(uEmis, vec3(1.0))) * lin(tex) * max(max(uEmis.r, uEmis.g), 0.0);
  col = mix(col, col / (1.0 + max(col - 0.8, 0.0)), 0.9);
  vec3 outc = pow(col, vec3(1.0/2.2));
  if (uHl > 0.5) outc = mix(outc, uHlColor, 0.18 + 0.55 * pow(1.0 - abs(dot(N, V)), 2.0));
  o = vec4(outc, 1.0);
}`;
const SVS = COMMON + `
layout(location=0) in vec3 aPos; uniform mat4 uVP, uModel;
void main(){ gl_Position = uVP * uModel * vec4(aPos, 1.0); }`;
const SFS = COMMON + `void main(){}`;

// 兩個固定畫面：置物架那面牆，和對面的鐵桶區。eye 是鏡頭位置（公尺），dir 是面向 +z 或 -z，plane 是取景平面
const VIEWS = {
  rack: { eye: [1.0, 1.45, -2.2], dir: 1, plane: 2.1 },
  drums: { eye: [0, 1.45, 2.2], dir: -1, plane: -1.8 },
};
// 會擋住鏡頭或 SDS 架的物件不畫；瓶子、鐵桶和棧板每一局另外擺
const HIDDEN = /^(IBC_|Pallet_Jack|Spill_Pallet_|Drum_|Wood_Pallet_|Office_Chair|Bottle_)/;

// labels 是會用到的標籤貼圖檔名，onProgress 回報載入進度（0 到 1）
async function loadScene(canvas, labels, onProgress) {
  const gl = canvas.getContext("webgl2", { antialias: true, powerPreference: "high-performance" });
  if (!gl) throw new Error("這個瀏覽器不支援 WebGL2");
  let loaded = 0;
  const get = async (name, type) => {
    const r = await fetch("scene/" + name);
    if (!r.ok) throw new Error(name + " 讀取失敗（" + r.status + "）");
    const data = await r[type]();
    onProgress(++loaded * 0.1);
    return data;
  };
  const [code, meta, scene] = await Promise.all([get("room.wasm", "arrayBuffer"), get("meta.json", "json"), get("scene.bin", "arrayBuffer")]);
  const { instance } = await WebAssembly.instantiate(code, {});
  const w = instance.exports;
  const ptr = w.alloc(scene.byteLength);
  new Uint8Array(w.memory.buffer, ptr, scene.byteLength).set(new Uint8Array(scene));
  if (!w.load(ptr, scene.byteLength)) throw new Error("scene.bin 格式不符");
  w.frame(0, 1, 0, 0, 0);
  const f32 = (p, n) => new Float32Array(w.memory.buffer, p, n).slice();
  const verts = f32(w.verts_ptr(), w.verts_len());
  const inds = new Uint32Array(w.memory.buffer, w.inds_ptr(), w.inds_len()).slice();
  const draw = f32(w.draw_ptr(), w.draw_count() * STRIDE);
  const mats = f32(w.mats_ptr(), 11 * 256);

  // 繪製項目 → 物件名稱（順序同 scene.bin 的 part）
  const v = new DataView(scene), u32 = o => v.getUint32(o, true);
  const base = 28 + u32(4) * 44 + u32(8) * 32 + u32(12) * 16;
  const all = Array.from({ length: u32(16) }, (_, i) => ({
    o: i * STRIDE, name: meta.groups[v.getInt32(base + i * 28, true)]?.name ?? "",
  }));
  for (const p of all) Object.assign(p, { start: draw[p.o], count: draw[p.o + 1], mat: draw[p.o + 2], m: draw.slice(p.o + 4, p.o + 20) });
  const texOf = p => meta.textures[mats[p.mat * 11 + 8]];
  const fixed = all.filter(p => !HIDDEN.test(p.name));

  // SDS 架原本在左側牆，改掛到置物架旁邊並放大，兩站才能在同一個畫面
  const k = 1.6;
  for (const p of fixed) if (p.name === "SDS_Holder") p.m.set([-k, 0, 0, 0, 0, k, 0, 0, 0, 0, -k, 0, 2.2, 1.25, 2.5, 1]);

  // 鐵桶區的東西只在鐵桶區的畫面畫，不然會擋在置物架的鏡頭前面
  const pallet = all.filter(p => p.name === "Spill_Pallet_SteelDrums"), barrel = all.filter(p => p.name === "Drum_Steel_02");
  const place = (p, x, y, z, depth = 1) => ({ ...p, only: "drums", m: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, depth, 0, x, y, z, 1]) });

  // 換上這一瓶（桶）的標籤和顏色。瓶身、桶身沿用原本的材質只換顏色，存在材質表後面的空位；黑色瓶蓋和鐵圈不變
  let spare;
  function dress(p, { label, color }) {
    const tex = texOf(p);
    if (tex?.startsWith("label_")) return { ...p, mat: all.find(q => texOf(q) === label).mat };
    if (tex || mats.subarray(p.mat * 11, p.mat * 11 + 3).every(c => c < 0.1)) return p;
    const mat = spare++;
    mats.copyWithin(mat * 11, p.mat * 11, p.mat * 11 + 11);
    mats.set(color, mat * 11);
    return { ...p, mat };
  }

  // 擺上這一局的容器：[{ name, label, color }]。Bottle_ 放在場景裡同名瓶子的位置；
  // Drum_ 每兩桶放一個防溢棧板，沿著對面的牆排成一列
  let parts, boxes;
  function setItems(list) {
    const bottles = list.filter(x => x.name.startsWith("Bottle_")), drums = list.filter(x => x.name.startsWith("Drum_"));
    const pallets = Math.ceil(drums.length / 2), DRUM_Z = -2.05, palletX = i => (i - (pallets - 1) / 2) * -1.4;
    spare = 200;
    parts = [...fixed];
    for (const x of bottles) for (const p of all) if (p.name === x.name) parts.push(dress(p, x));
    for (let i = 0; i < pallets; i++) for (const p of pallet) parts.push(place(p, palletX(i), 0, DRUM_Z, 0.52));
    drums.forEach((x, i) => {
      for (const p of barrel) parts.push({ ...dress(place(p, palletX(i >> 1) + (i % 2 ? -0.31 : 0.31), 0.3, DRUM_Z), x), name: x.name });
    });
    // 物件外框（世界座標），給點選區用：[x0, y0, x1, y1, z0, z1]
    boxes = {};
    for (const { start, count, name, m } of parts) {
      if (!/^(SDS_Holder|Bottle_|Drum_)/.test(name)) continue;
      const b = boxes[name] ??= [Infinity, Infinity, -Infinity, -Infinity, Infinity, -Infinity];
      for (let i = start; i < start + count; i++) {
        const a = inds[i] * 8, [x, y, z] = [0, 1, 2].map(r => m[r] * verts[a] + m[4 + r] * verts[a + 1] + m[8 + r] * verts[a + 2] + m[12 + r]);
        b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); b[4] = Math.min(b[4], z); b[5] = Math.max(b[5], z);
      }
    }
    drawShadows();
  }

  const compile = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    return { p, u: n => (n in u ? u[n] : (u[n] = gl.getUniformLocation(p, n))) };
  };
  const main = compile(VS, FS), depth = compile(SVS, SFS);

  gl.bindVertexArray(gl.createVertexArray());
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
  [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([loc, n, off]) => {
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 32, off);
  });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, inds, gl.STATIC_DRAW);

  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  // 只下載畫得到的貼圖
  const need = new Set([...labels, ...[...fixed, ...pallet, ...barrel.filter(p => !texOf(p)?.startsWith("label_"))].map(texOf).filter(Boolean)]);
  let ready = 0;
  const textures = await Promise.all(meta.textures.map(async name => {
    if (!need.has(name)) return null;
    const img = new Image();
    img.src = "scene/textures/" + name;
    await img.decode();
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    onProgress(0.3 + 0.7 * ++ready / need.size);
    return t;
  }));

  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);

  const shadows = meta.lights.map(pos => {
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW, SHADOW);
    for (const [key, val] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]]) gl.texParameteri(gl.TEXTURE_2D, key, val);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);
    return { tex, fbo, matrix: f32(w.shadow_matrix(...pos), 16), pos };
  });

  // 一局裡物件不會移動，陰影擺好時畫一次就夠
  function drawShadows() {
    gl.useProgram(depth.p);
    gl.viewport(0, 0, SHADOW, SHADOW);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(2, 4);
    shadows.forEach((s, i) => { gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, null); });
    for (const s of shadows) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, s.fbo);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(depth.u("uVP"), false, s.matrix);
      for (const p of parts) {
        if (mats[p.mat * 11 + 5] > 2) continue; // LED 燈罩不投影
        gl.uniformMatrix4fv(depth.u("uModel"), false, p.m);
        gl.drawElements(gl.TRIANGLES, p.count, gl.UNSIGNED_INT, p.start * 4);
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    shadows.forEach((s, i) => { gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, s.tex); });
    gl.activeTexture(gl.TEXTURE0);
    gl.useProgram(main.p);
  }

  gl.useProgram(main.p);
  gl.uniform1i(main.u("uTex"), 0);
  shadows.forEach((s, i) => {
    gl.uniform1i(main.u("uSh" + i), 1 + i);
    gl.uniformMatrix4fv(main.u(`uShM[${i}]`), false, s.matrix);
    gl.uniform3fv(main.u(`uLight[${i}]`), s.pos);
  });
  gl.clearColor(0.08, 0.09, 0.1, 1);

  // shot = [左, 下, 右, 上]：一定要拍到的範圍（畫面上的左右，公尺），依畫面比例向外補滿
  let where, view, D, eX, cx, cy, W, H;
  // zoom = 放大倍率與偏移（s 倍，x、y 是佔原畫面的比例，y 向上）
  function aim(name, shot, zoom) {
    where = name; view = VIEWS[name]; D = (view.plane - view.eye[2]) * view.dir; eX = view.eye[0] * view.dir;
    const aspect = canvas.clientWidth / Math.max(canvas.clientHeight, 1);
    cx = (shot[0] + shot[2]) / 2; cy = (shot[1] + shot[3]) / 2;
    H = Math.max(shot[3] - shot[1], (shot[2] - shot[0]) / aspect); W = H * aspect;
    // 最多放大到畫面短邊只剩 15 公分，標籤剛好佔滿
    zoom.max = Math.min(W, H) / 0.15;
    cx += zoom.x * W; cy += zoom.y * H; W /= zoom.s; H /= zoom.s;
  }
  // 世界座標 → 畫面百分比
  const project = (x, y, z) => {
    const s = D / ((z - view.eye[2]) * view.dir);
    return [50 + ((x * view.dir - eX) * s + eX - cx) / W * 100, 50 - ((y - view.eye[1]) * s + view.eye[1] - cy) / H * 100];
  };
  const rect = name => {
    const [x0, y0, x1, y1, z0, z1] = boxes[name], z = view.dir > 0 ? z0 : z1;
    const [a, b] = project(x0, y0, z), [c, t] = project(x1, y1, z), l = Math.min(a, c);
    return { left: l, top: t, width: Math.abs(c - a), height: b - t };
  };

  // tint(name) 回傳要疊在物件上的顏色 [r, g, b]，沒有就畫原色
  function render(tint) {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const pw = Math.round(canvas.clientWidth * dpr), ph = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    const [ex, ey, ez] = view.eye, s = view.dir, n = 0.1, f = 12, A = (f + n) / (f - n);
    const m0 = 2 * D / W * s, m5 = 2 * D / H, m8 = 2 * (eX - cx) / W * s, m9 = 2 * (ey - cy) / H * s;
    gl.uniform3fv(main.u("uEye"), view.eye);
    gl.viewport(0, 0, pw, ph);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(main.u("uVP"), false, [m0, 0, 0, 0, 0, m5, 0, 0, m8, m9, A * s, s,
      -ex * m0 - ez * m8, -ey * m5 - ez * m9, -A * s * ez - 2 * f * n / (f - n), -s * ez]);
    let last = -1;
    for (const { start, count, mat: id, name, m: model, only } of parts) {
      if (only && only !== where) continue;
      if (id !== last) {
        last = id;
        const m = mats.subarray(id * 11, id * 11 + 11);
        gl.uniform3fv(main.u("uColor"), m.subarray(0, 3));
        gl.uniform1f(main.u("uMetal"), m[3]);
        gl.uniform1f(main.u("uSmooth"), m[4]);
        gl.uniform3fv(main.u("uEmis"), m.subarray(5, 8));
        gl.uniform1f(main.u("uHasTex"), m[8] >= 0 ? 1 : 0);
        gl.uniform2fv(main.u("uScale"), m.subarray(9, 11));
        gl.bindTexture(gl.TEXTURE_2D, m[8] >= 0 ? textures[m[8]] : null);
      }
      const color = tint(name);
      gl.uniform1f(main.u("uHl"), color ? 1 : 0);
      if (color) gl.uniform3fv(main.u("uHlColor"), color);
      gl.uniformMatrix4fv(main.u("uModel"), false, model);
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, start * 4);
    }
  }
  canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); location.reload(); });
  return { aim, rect, render, setItems };
}
