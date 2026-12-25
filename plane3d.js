// 3D airliner and airport scene, built in code with three.js (no downloaded model).
// Dimensions follow the real aircraft: lengths, spans, fuselage widths, engine sizes.
(function () {
  const T = THREE, D = Math.PI / 180, HP = Math.PI / 2;
  const TYPES = {
    A333: { name: 'Airbus A330-300', L: 63.7, R: 2.82, semi: 30.2, rc: 10.6, tc: 2.4, lex: 6.5, sweep: 32, dih: 5, ez: 9.4, ed: 3.1, el: 5.6, efwd: .55, edrop: .5, finH: 8.6, finRc: 8.2, finTc: 3.1, hs: 9.7, hrc: 5.6, htc: 2, gz: 5.35, gx: -2.6, nx: -7, bogie: 2, rw: .68, cy: 4.6, wl: 'canted', wh: 2.7, doors: [.085, .3, .66, .895] },
    B38M: { name: 'Boeing 737 MAX 8', L: 39.5, R: 1.88, semi: 17.2, rc: 6.4, tc: 1.3, lex: 3.2, sweep: 27, dih: 6, ez: 4.85, ed: 2.1, el: 3.6, efwd: .78, edrop: .42, finH: 6.3, finRc: 5.6, finTc: 1.9, hs: 7.1, hrc: 3.9, htc: 1.3, gz: 2.86, gx: -1.6, nx: -4.4, bogie: 1, rw: .56, cy: 3.05, wl: 'split', wh: 2.6, doors: [.1, .885] },
    A21N: { name: 'Airbus A321neo', L: 44.5, R: 1.98, semi: 17.2, rc: 6.1, tc: 1.6, lex: 4, sweep: 27, dih: 5, ez: 5.75, ed: 2.3, el: 3.8, efwd: .6, edrop: .5, finH: 6, finRc: 5.6, finTc: 2, hs: 6.2, hrc: 3.8, htc: 1.5, gz: 3.8, gx: -1.6, nx: -5.2, bogie: 1, rw: .58, cy: 3.4, wl: 'shark', wh: 2.4, doors: [.09, .3, .62, .89] }
  };
  const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  const tex = (c, o) => { const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; Object.assign(t, o || {}); return t; };
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(4711);
  // speckled surface, written as pixels (hundreds of thousands of small rectangles were slow on phones); same settings are reused
  const NZ = {}, noise = (base, amp, size) => NZ[base + amp + size] = NZ[base + amp + size] || cv(size, size, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); const im = g.getImageData(0, 0, w, h), q = im.data; let a = 0; for (let i = 0; i < q.length; i += 4) { a = (a * .35) + (rnd() - .5) * 300 * amp; q[i] += a; q[i + 1] += a; q[i + 2] += a; } g.putImageData(im, 0, 0); });
  const glowTex = tex(cv(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }));
  const glow = (color, size) => { const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color, blending: T.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.set(size, size, 1); return s; };

  // ---------- fuselage ----------
  function fuselage(p) {
    const { L, R } = p, fn = 3.3 * R / L, ft = 6.8 * R / L;
    const rad = s => s < fn ? R * Math.pow(Math.max(0, 1 - Math.pow(1 - s / fn, 2)), .55) : s > 1 - ft ? R * Math.max(0, 1 - .93 * Math.pow((s - (1 - ft)) / ft, 1.45)) * (s > .997 ? 0 : 1) : R;
    const pts = [], N = 72; for (let i = 0; i <= N; i++) { const s = (1 - Math.cos(Math.PI * i / N)) / 2; pts.push(new T.Vector2(Math.max(rad(s), .002), L / 2 - s * L)); }
    pts.reverse(); const geo = new T.LatheGeometry(pts, 56); geo.rotateZ(-HP);
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), s = Math.min(1, Math.max(0, (L / 2 - x) / L)), r = rad(s); let y = pos.getY(i); if (s < fn) y -= (R - r) * .3; else if (s > 1 - ft) y += (R - r) * .8; pos.setY(i, y); uv.setXY(i, s, uv.getX(i)); }
    geo.computeVertexNormals();
    const W = 4096, H = 1024, mx = W / L, my = H / (2 * Math.PI * R);
    const windows = (g, w, h, col) => { const ax = w / L, ay = h / (2 * Math.PI * R); g.fillStyle = col; for (const uc of [.985, .515]) for (let m = .105 * L; m < .84 * L; m += .56) { if (p.doors.some(f => Math.abs(f * L - m) < .9)) continue; g.fillRect(m * ax - .16 * ax, uc * h - .2 * ay, .32 * ax, .4 * ay); } };
    const cockpit = (g, w, h, col) => { g.fillStyle = col; const x0 = .021 * w * (63.7 / L) ** .5, x1 = .047 * w * (63.7 / L) ** .5; for (const [a, b] of [[.59, .635], [.645, .695], [.705, .745], [.755, .795], [.805, .855], [.865, .91]]) { g.beginPath(); g.moveTo(x0 + (x1 - x0) * .25, a * h); g.lineTo(x1, a * h); g.lineTo(x1, b * h); g.lineTo(x0 + (x1 - x0) * .25, b * h); g.closePath(); g.fill(); } };
    const map = tex(cv(W, H, g => {
      g.fillStyle = '#f7f8fa'; g.fillRect(0, 0, W, H);
      const gr = g.createLinearGradient(0, .1 * H, 0, .4 * H); gr.addColorStop(0, 'rgba(176,183,193,0)'); gr.addColorStop(.5, 'rgba(176,183,193,.95)'); gr.addColorStop(1, 'rgba(176,183,193,0)'); g.fillStyle = gr; g.fillRect(0, .1 * H, W, .3 * H);
      g.strokeStyle = 'rgba(20,30,45,.07)'; g.lineWidth = 1.5; for (let x = 2 * mx; x < W; x += 2.6 * mx) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
      windows(g, W, H, '#18212d'); cockpit(g, W, H, '#10161f');
      g.strokeStyle = 'rgba(70,80,96,.85)'; g.lineWidth = 2.5; const dw = (R > 2.5 ? 1.07 : .86) * mx, dh = 1.9 * my;
      for (const f of p.doors) { const x = f * W - dw / 2; for (const y of [-1.5 * my, H - 1.5 * my, .5 * H - .4 * my]) { g.strokeRect(x, y, dw, dh); g.fillStyle = '#18212d'; g.fillRect(x + dw * .35, y + (y > H * .25 && y < H * .75 ? dh * .22 : dh * .62), dw * .3, dh * .16); } }
      const fs = 1.18 * my; g.font = `700 ${fs}px "Helvetica Neue",Arial,sans-serif`; g.fillStyle = '#222b40'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.save(); g.translate(.275 * W, .985 * H - 1.55 * my); g.scale(-1, 1); g.fillText('TURKISH AIRLINES', 0, 0); g.restore();
      g.save(); g.translate(.275 * W, .515 * H + 1.55 * my); g.scale(1, -1); g.fillText('TURKISH AIRLINES', 0, 0); g.restore();
    }), { flipY: false });
    const emap = tex(cv(2048, 512, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); windows(g, w, h, '#ffd98a'); cockpit(g, w, h, '#3a4a40'); }), { flipY: false });
    const mat = new T.MeshPhysicalMaterial({ map, emissiveMap: emap, emissive: 0xffffff, emissiveIntensity: 0, roughness: .3, metalness: .05, clearcoat: .8, clearcoatRoughness: .12 });
    const m = new T.Mesh(geo, mat); m.castShadow = true; return m;
  }

  // ---------- lofted aerofoil surfaces (wings, tail, winglets) ----------
  const FOIL = [[0, 0], [.012, .13], [.05, .29], [.15, .45], [.3, .5], [.5, .44], [.7, .3], [.9, .1], [1, 0], [.9, -.04], [.7, -.14], [.5, -.24], [.3, -.3], [.15, -.28], [.05, -.2], [.012, -.1]];
  function loft(secs, mat) {
    const n = FOIL.length, v = [], idx = [];
    for (const s of secs) for (const [a, b] of FOIL) v.push(s.p[0] - a * s.c + s.tv[0] * b * s.c * s.th * 2, s.p[1] + s.tv[1] * b * s.c * s.th * 2, s.p[2] + s.tv[2] * b * s.c * s.th * 2);
    for (let k = 0; k < secs.length - 1; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n, c = a + n, d = b + n; idx.push(a, c, b, b, c, d); }
    const last = (secs.length - 1) * n; for (let i = 1; i < n - 1; i++) { idx.push(last, last + i, last + i + 1); idx.push(0, i + 1, i); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new T.Mesh(g, mat); m.castShadow = true; return m;
  }

  function engine(p, mats) {
    const g = new T.Group(), rd = p.ed / 2, el = p.el, prof = [[.14, .02], [.14, .8], [.02, .83], [0, .9], [.03, .97], [.16, 1], [.5, 1], [.74, .9], [.9, .7], [.9, .52]];
    const nac = new T.Mesh(new T.LatheGeometry(prof.map(([a, r]) => new T.Vector2(r * rd, -a * el)), 40).rotateZ(-HP), mats.nacelle); nac.castShadow = true; g.add(nac);
    const fan = new T.Mesh(new T.CircleGeometry(.8 * rd, 40), mats.fan); fan.rotation.y = HP; fan.position.x = -.13 * el; g.add(fan);
    const spin = new T.Mesh(new T.ConeGeometry(.24 * rd, .12 * el, 24).rotateZ(-HP), mats.metal); spin.position.x = -.08 * el; g.add(spin);
    g.add(new T.Mesh(new T.LatheGeometry([[.84, .5], [1, .4], [1.18, .1]].map(([a, r]) => new T.Vector2(r * rd, -a * el)), 28).rotateZ(-HP), mats.metal));
    const lip = new T.Mesh(new T.TorusGeometry(.865 * rd, .05 * rd, 10, 40), mats.chrome); lip.rotation.y = HP; lip.position.x = -.015 * el; g.add(lip);
    const py = new T.Mesh(new T.BoxGeometry(el * .78, rd * .9, .28), mats.nacelle); py.position.set(-el * .52, rd * 1.1, 0); py.castShadow = true; g.add(py);
    const dark = new T.MeshStandardMaterial({ color: 0x0b0d10, roughness: .9, side: T.DoubleSide }); const back = new T.Mesh(new T.RingGeometry(.2 * rd, .53 * rd, 32), dark); back.rotation.y = HP; back.position.x = -.9 * el; g.add(back); const noz = new T.Mesh(new T.CircleGeometry(.4 * rd, 28), dark); noz.rotation.y = HP; noz.position.x = -1.0 * el; g.add(noz); const plug = new T.Mesh(new T.ConeGeometry(.22 * rd, .34 * el, 24).rotateZ(HP), mats.metal); plug.position.x = -1.1 * el; g.add(plug); const inlet = new T.Mesh(new T.CylinderGeometry(.82 * rd, .82 * rd, .16 * el, 32, 1, true).rotateZ(HP), dark); inlet.position.x = -.07 * el; g.add(inlet); g.userData.fan = fan; return g;
  }

  function gearLeg(x, z, yTop, yAxle, rw, pairs, spread, mats, wheels) {
    const g = new T.Group();
    const strut = new T.Mesh(new T.CylinderGeometry(rw * .17, rw * .2, yTop - yAxle, 12), mats.chrome); strut.position.set(x, (yTop + yAxle) / 2, z); g.add(strut);
    for (let a = 0; a < pairs; a++) { const ax = x + (pairs > 1 ? (a - .5) * rw * 2.5 : 0);
      const axle = new T.Mesh(new T.CylinderGeometry(rw * .1, rw * .1, spread * 2, 8).rotateX(HP), mats.metal); axle.position.set(ax, yAxle, z); g.add(axle);
      for (const s of [1, -1]) { const w = new T.Mesh(new T.CylinderGeometry(rw, rw, rw * .62, 24).rotateX(HP), mats.tyre); w.position.set(ax, yAxle, z + s * spread); w.castShadow = true; g.add(w); wheels.push(w);
        const hub = new T.Mesh(new T.CylinderGeometry(rw * .5, rw * .5, rw * .64, 16).rotateX(HP), mats.hub); hub.position.copy(w.position); g.add(hub); } }
    if (pairs > 1) { const beam = new T.Mesh(new T.BoxGeometry(rw * 2.6, rw * .2, rw * .2), mats.metal); beam.position.set(x, yAxle, z); g.add(beam); }
    return g;
  }

  function buildPlane(code) {
    const p = TYPES[code] || TYPES.A333, { L, R } = p, P = new T.Group(), wheels = [], fans = [], lights = {};
    const std = (c, r, m, o) => new T.MeshPhysicalMaterial(Object.assign({ color: c, roughness: r, metalness: m, side: T.DoubleSide, clearcoat: m < .5 && c > 0x300000 ? .5 : 0, clearcoatRoughness: .2, envMapIntensity: .7 }, o || {}));
    const fanTex = tex(cv(256, 256, g => { g.fillStyle = '#0c0f14'; g.fillRect(0, 0, 256, 256); g.translate(128, 128); for (let i = 0; i < 22; i++) { g.rotate(Math.PI * 2 / 22); g.fillStyle = '#59616d'; g.beginPath(); g.moveTo(8, -3); g.quadraticCurveTo(70, -26, 124, -10); g.lineTo(124, 8); g.quadraticCurveTo(70, -6, 8, 4); g.fill(); } }));
    const mats = { wing: std(0xc5cad2, .4, .25), white: std(0xf4f5f7, .35, .08), red: std(0x7a0012, .65, 0, { envMapIntensity: .04, clearcoat: 0 }), nacelle: std(0xf1f2f4, .35, .1), metal: std(0x555b64, .45, .7), chrome: std(0xbfc5cc, .25, .85), tyre: std(0x16181c, .9, 0), hub: std(0x9aa0a8, .4, .6), fan: new T.MeshStandardMaterial({ map: fanTex, roughness: .6, metalness: .4 }) };
    const fus = fuselage(p); P.add(fus); const flaps = [];
    const bird = g => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(52, 150); g.quadraticCurveTo(110, 138, 150, 96); g.quadraticCurveTo(170, 74, 200, 72); g.quadraticCurveTo(176, 92, 168, 118); g.quadraticCurveTo(150, 168, 96, 176); g.quadraticCurveTo(70, 176, 52, 150); g.fill(); };
    const roundel = tex(cv(256, 256, g => { g.fillStyle = '#c70f2c'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); bird(g); }));
    const tanS = Math.tan(p.sweep * D), tanD = Math.tan(p.dih * D), z0 = R * .4, y0 = -R * .5, zk = z0 + (p.semi - z0) * .32;
    const wle = z => p.lex - (z - z0) * tanS, wy = z => y0 + (z - z0) * tanD;
    for (const s of [1, -1]) {
      const sec = (z, c, th) => ({ p: [wle(z), wy(z), s * z], c, th, tv: [0, 1, 0] }), tip = sec(p.semi, p.tc, .1);
      P.add(loft([sec(z0, p.rc, .14), sec(zk, p.rc * .58, .12), tip], mats.wing));
      const h = p.wh, out = p.wl === 'canted' ? .5 : .18;
      P.add(loft([{ ...tip, th: .09 }, { p: [tip.p[0] - p.tc * .12, tip.p[1] + h * .16, s * (p.semi + h * .16)], c: p.tc * .82, th: .08, tv: [0, .7, -.7 * s] }, { p: [tip.p[0] - p.tc * .55 - h * .32, tip.p[1] + h, s * (p.semi + h * out + h * .12)], c: p.tc * .36, th: .08, tv: [0, .25, -s] }], mats.red));
      if (p.wl === 'split') P.add(loft([{ ...tip, c: p.tc * .7, p: [tip.p[0] - p.tc * .2, tip.p[1], tip.p[2]], th: .08 }, { p: [tip.p[0] - p.tc * .75, tip.p[1] - h * .45, s * (p.semi + h * .16)], c: p.tc * .28, th: .08, tv: [0, .3, s] }], mats.red));
      const hx = -L / 2 + p.hrc * 1.3, hsec = (z, c) => ({ p: [hx - (z - R * .3) * Math.tan(32 * D), R * .32 + (z - R * .3) * Math.tan(6 * D), s * z], c, th: .1, tv: [0, 1, 0] });
      P.add(loft([hsec(R * .3, p.hrc), hsec(p.hs, p.htc)], mats.white));
      const e = engine(p, mats); e.position.set(wle(p.ez) + p.el * p.efwd, wy(p.ez) - p.ed * p.edrop - .28, s * p.ez); P.add(e); fans.push(e.userData.fan);
      const fl = new T.Mesh(new T.BoxGeometry(p.rc * .22, .12, (p.semi - z0) * .5), mats.wing); fl.position.set(wle(zk) - p.rc * .62, wy(zk) - .12, s * (z0 + (p.semi - z0) * .3)); fl.rotation.order = 'YZX'; fl.rotation.y = -s * Math.atan(tanS * .35); P.add(fl); flaps.push(fl);
      const chord = z => z < zk ? p.rc + (p.rc * .58 - p.rc) * (z - z0) / (zk - z0) : p.rc * .58 + (p.tc - p.rc * .58) * (z - zk) / (p.semi - zk);
      for (const f of [.24, .46, .68]) { const z = z0 + (p.semi - z0) * f, c = chord(z), ff = new T.Mesh(new T.SphereGeometry(1, 16, 10), mats.white); ff.scale.set(c * .42, c * .055 + .12, .26); ff.position.set(wle(z) - c * .78, wy(z) - c * .05 - .12, s * z); ff.castShadow = true; P.add(ff); }
      const rd2 = p.ed / 2, dec = new T.Mesh(new T.CircleGeometry(rd2 * .36, 32), new T.MeshBasicMaterial({ map: roundel, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); dec.position.set(e.position.x - p.el * .42, e.position.y, e.position.z + s * (rd2 * .985)); if (s < 0) dec.rotation.y = Math.PI; P.add(dec);
      const nav = glow(s > 0 ? 0x38ff7a : 0xff3030, 1.6); nav.position.set(tip.p[0] - p.tc * .2, tip.p[1] + .1, s * (p.semi + .15)); P.add(nav);
      const st = glow(0xffffff, 3.2); st.position.copy(nav.position); P.add(st); (lights.strobe = lights.strobe || []).push(st);
      const ll = glow(0xfff6dc, 4.5); ll.position.set(wle(z0 + 1.2) + .3, wy(z0 + 1.2) - .1, s * (z0 + 1.2)); P.add(ll); (lights.land = lights.land || []).push(ll);
    }
    const belly = new T.Mesh(new T.SphereGeometry(1, 32, 20), mats.white); belly.scale.set(p.rc * .78, R * .55, R * 1.12); belly.position.set(p.lex - p.rc * .5, -R * .62, 0); P.add(belly);
    const fx = -L / 2 + p.finRc * 1.18, fy = R * .78;
    P.add(loft([{ p: [fx, fy, 0], c: p.finRc, th: .09, tv: [0, 0, 1] }, { p: [fx - p.finH * Math.tan(40 * D), fy + p.finH, 0], c: p.finTc, th: .08, tv: [0, 0, 1] }], mats.red));
    const logo = tex(cv(256, 256, g => { g.strokeStyle = '#fff'; g.lineWidth = 12; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(52, 150); g.quadraticCurveTo(110, 138, 150, 96); g.quadraticCurveTo(170, 74, 200, 72); g.quadraticCurveTo(176, 92, 168, 118); g.quadraticCurveTo(150, 168, 96, 176); g.quadraticCurveTo(70, 176, 52, 150); g.fill(); }));
    for (const s of [1, -1]) { const d = new T.Mesh(new T.CircleGeometry(p.finTc * .62, 40), new T.MeshBasicMaterial({ map: logo, transparent: true, depthWrite: false })); d.position.set(fx - p.finH * .58 * Math.tan(40 * D) - (p.finRc + p.finTc) * .25, fy + p.finH * .58, s * (p.finRc * .05 + .06)); if (s < 0) { d.rotation.y = Math.PI; } P.add(d); }
    const gy = -p.cy, gear = new T.Group();
    gear.add(gearLeg(L / 2 + p.nx, 0, -R * .8, gy + p.rw * .72, p.rw * .72, 1, p.rw * .42, mats, wheels));
    for (const s of [1, -1]) gear.add(gearLeg(p.gx, s * p.gz, wy(p.gz) - .1, gy + p.rw, p.rw, p.bogie, p.rw * .78, mats, wheels));
    P.add(gear);
    const nl = glow(0xfff6dc, 4); nl.position.set(L / 2 + p.nx + .3, -R * 1.25, 0); P.add(nl); lights.land.push(nl);
    const bt = glow(0xff2020, 5), bb = glow(0xff2020, 5); bt.position.set(L * .05, R + .2, 0); bb.position.set(0, -R - .5, 0); P.add(bt, bb); lights.beacon = [bt, bb];
    const tl = glow(0xffffff, 1.6); tl.position.set(-L / 2 - .2, R * .7, 0); P.add(tl);
    const spot = new T.SpotLight(0xfff2d0, 0, 260, .5, .6, 1.2); spot.position.set(L / 2 - 4, -R, 0); spot.target.position.set(L / 2 + 90, gy, 0); P.add(spot, spot.target); lights.spot = spot;
    return { P, p, fus, wheels, fans, gear, lights, flaps };
  }

  // ---------- ground vehicles, jet bridge, trees: one merged mesh per material ----------
  const GM = {}; const gm = (k, c, r, m, o) => GM[k] = GM[k] || new T.MeshPhysicalMaterial(Object.assign({ color: c, roughness: r, metalness: m, envMapIntensity: .6 }, o || {}));
  function gmats() {
    const cc = { clearcoat: .6, clearcoatRoughness: .25 };
    gm('white', 0xe4e6e7, .42, 0, cc); gm('yellow', 0xe0a400, .45, 0, cc); gm('red', 0x9d1020, .42, 0, cc); gm('blue', 0x1c4478, .42, 0, cc); gm('grey', 0x7b8187, .6, .2); gm('dark', 0x1b1d20, .75, 0); gm('steel', 0xa9aeb3, .35, .8); gm('tyre', 0x131415, .95, 0); gm('glass', 0x10181f, .07, .2, { envMapIntensity: 1.2, clearcoat: 1 }); gm('rubber', 0x232528, .95, 0); gm('canvas', 0x4d5963, .95, 0); gm('orange', 0xe04a0c, .7, 0);
    gm('lampW', 0xf4f4ee, .15, .1, { emissive: 0xfff2cc, emissiveIntensity: .5 }); gm('lampR', 0x8a0c0c, .3, 0, { emissive: 0xff1a10, emissiveIntensity: .35 }); gm('lampA', 0xff8a00, .3, 0, { emissive: 0xff7a00, emissiveIntensity: .9 }); gm('bridge', 0xc9cdd0, .5, .25); gm('conc', 0x8f9294, .9, 0);
    [0x2a2f38, 0x5b2230, 0x27405f, 0x6b6f74, 0x3f5a45, 0x8a6a3e, 0x111317, 0xa33a2a].forEach((c, i) => gm('bag' + i, c, .6, .05)); return GM;
  }
  function Builder() {
    const mats = gmats(), parts = {}, M = new T.Matrix4(), base = new T.Matrix4(), O = new T.Object3D();
    const B = {
      at(x, y, z, ry) { O.position.set(x, y, z); O.rotation.set(0, ry || 0, 0); O.updateMatrix(); base.copy(O.matrix); return B; },
      add(k, g, x, y, z, rx, ry, rz) { O.position.set(x || 0, y || 0, z || 0); O.rotation.set(rx || 0, ry || 0, rz || 0); O.updateMatrix(); M.multiplyMatrices(base, O.matrix); const n = g.index ? g.toNonIndexed() : g.clone(); n.applyMatrix4(M); (parts[k] = parts[k] || []).push(n); return B; },
      // side view outline (x,y), pulled out to width w with rounded edges
      prof(k, pts, w, x, y, z, b, ry, rx, rz) { b = b == null ? .05 : b; const s = new T.Shape(); pts.forEach(([px, py], i) => i ? s.lineTo(px, py) : s.moveTo(px, py)); s.closePath(); const g = new T.ExtrudeGeometry(s, b ? { depth: w - 2 * b, bevelEnabled: true, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 2, curveSegments: 1 } : { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2 + b); return B.add(k, g, x, y, z, rx, ry, rz); },
      box(k, w, h, d, x, y, z, b, rx, ry, rz) { return B.prof(k, [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], d, x, y, z, b == null ? Math.min(.04, w / 4, h / 4, d / 4) : b, ry, rx, rz); },
      cyl(k, r, l, x, y, z, ax, r2, n) { return B.add(k, new T.CylinderGeometry(r2 == null ? r : r2, r, l, n || 14), x, y, z, ax === 'z' ? HP : 0, 0, ax === 'x' ? HP : 0); },
      wheel(r, x, z, w) { w = w || .28; const y = r, s = z > 0 ? 1 : -1, t = r * .9; B.add('tyre', new T.LatheGeometry([[r * .55, -w / 2], [t, -w / 2], [r, -w * .32], [r, w * .32], [t, w / 2], [r * .55, w / 2]].map(p => new T.Vector2(p[0], p[1])), 22), x, y, z, HP); B.cyl('steel', r * .56, w * .8, x, y, z, 'z', null, 18); B.cyl('dark', r * .2, w * .98, x, y, z, 'z', null, 10); return B; },
      // truck cab, front towards +x, origin at the back of the cab on the ground
      cab(k, w, h) { h = h || 2.6;
        B.prof(k, [[0, .55], [1.95, .55], [2.05, .75], [2.02, 1.35], [1.72, h - .1], [1.55, h], [0, h]], w, 0, 0, 0, .07);
        B.prof('glass', [[2.055, 1.42], [1.99, 1.42], [1.70, h - .2], [1.765, h - .2]], w - .3, 0, 0, 0, .01);
        B.prof('glass', [[.55, 1.45], [1.82, 1.45], [1.58, h - .25], [.55, h - .25]], w + .02, 0, 0, 0, .008);
        B.box('dark', .12, .26, w + .02, 2.02, .62, 0); B.box('dark', .03, .22, w * .5, 2.055, 1.05, 0, 0); for (const s of [1, -1]) { B.box('lampW', .05, .16, .34, 2.05, .86, s * (w / 2 - .28), .015); B.box('dark', .1, .42, .2, 1.95, 1.75, s * (w / 2 + .2)); B.box('steel', .04, .04, .2, 1.9, 1.95, s * (w / 2 + .08), 0); B.box('steel', .14, .03, .02, .75, 1.32, s * (w / 2 + .012), 0); B.box('dark', .9, .1, .06, 1, .5, s * (w / 2 - .02)); }
        B.cyl('lampA', .09, .16, .7, h + .1, 0); B.cyl('dark', .11, .05, .7, h + .02, 0); return B; },
      chassis(l, x, w) { for (const s of [1, -1]) B.box('dark', l, .2, .12, x, .72, s * w * .3, .02); return B; },
      rails(x0, x1, y0, y1, z) { const n = Math.max(2, Math.round(Math.abs(x1 - x0) / 1.1)); for (let i = 0; i <= n; i++) { const t = i / n; B.cyl('steel', .022, .9, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + .45, z, 0, null, 6); } const L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0); for (const h of [.5, .92]) B.add('steel', new T.CylinderGeometry(.024, .024, L, 6).rotateZ(HP), (x0 + x1) / 2, (y0 + y1) / 2 + h, z, 0, 0, a); return B; },
      done() { const g = new T.Group(); for (const k in parts) { let n = 0; parts[k].forEach(a => n += a.attributes.position.count); const p = new Float32Array(n * 3), q = new Float32Array(n * 3); let o = 0; parts[k].forEach(a => { p.set(a.attributes.position.array, o); q.set(a.attributes.normal.array, o); o += a.attributes.position.count * 3; a.dispose(); }); const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(p, 3)); bg.setAttribute('normal', new T.BufferAttribute(q, 3)); const m = new T.Mesh(bg, mats[k]); m.castShadow = m.receiveShadow = true; g.add(m); } return g; }
    };
    return B;
  }
  function vehicles(p) {
    const B = Builder(), nx = p.L / 2 + p.nx;
    // pushback tractor with tow bar
    B.at(nx + 4.1, 0, 0); B.prof('white', [[0, .38], [5.6, .38], [5.75, .6], [5.7, 1.02], [5.3, 1.12], [2.3, 1.16], [2.1, 1.3], [.1, 1.3], [0, 1.15]], 2.5, 0, 0, 0, .08); B.box('dark', 5.3, .2, 2.3, 2.85, .36, 0); B.box('yellow', 5.5, .1, 2.52, 2.8, .72, 0, .01);
    B.prof('white', [[3.55, 1.05], [5.25, 1.05], [5.05, 1.95], [4.9, 2.05], [3.7, 2.05], [3.55, 1.95]], 1.9, 0, 0, 0, .06); B.prof('glass', [[3.75, 1.25], [5.02, 1.25], [4.9, 1.86], [3.75, 1.86]], 1.93, 0, 0, 0, .008); B.prof('glass', [[5.235, 1.2], [5.17, 1.2], [5.04, 1.88], [5.1, 1.88]], 1.65, 0, 0, 0, .008); B.box('glass', .03, .6, 1.6, 3.545, 1.55, 0, 0); B.cyl('lampA', .09, .18, 4.3, 2.16, 0); for (const s of [1, -1]) { B.box('lampW', .05, .14, .3, 5.72, .82, s * .95, .01); B.box('lampR', .05, .14, .26, 0, .95, s * 1, .01); B.wheel(.52, 1.1, s * 1.12, .4); B.wheel(.52, 4.6, s * 1.12, .4); B.box('dark', 1.2, .16, .06, 1.3, 1.24, s * 1.0, .01); }
    for (let i = 0; i < 6; i++) B.box('dark', .06, .02, 1.5, .6 + i * .22, 1.305, 0, 0); B.cyl('red', .07, 4.2, -2, .55, 0, 'x'); B.box('steel', .3, .24, .7, -4, .5, 0); B.wheel(.2, -1.5, .3, .1); B.wheel(.2, -1.5, -.3, .1);
    // baggage tractor and carts with suitcases
    const bz = p.R + 9, bx = p.L * .16 + 9; B.at(bx - 1.5, 0, bz); B.prof('white', [[0, .35], [3, .35], [3.05, .95], [2.9, 1.06], [1.75, 1.1], [1.65, .8], [.9, .8], [.8, 1.05], [0, 1.05]], 1.5, 0, 0, 0, .06); B.box('dark', .5, .14, 1.1, 1.05, .9, 0); B.box('dark', .12, .6, 1.1, .78, 1.25, 0); B.box('dark', .05, .22, 1.2, 3.06, .66, 0, 0); for (const s of [1, -1]) { B.cyl('dark', .03, 1.05, .72, 1.55, s * .66, 0, null, 6); B.cyl('dark', .03, 1.05, 1.95, 1.55, s * .66, 0, null, 6); B.wheel(.36, .55, s * .7, .22); B.wheel(.34, 2.45, s * .7, .2); B.box('lampW', .04, .13, .2, 3.06, .82, s * .5, .01); } B.box('white', 1.6, .07, 1.5, 1.35, 2.1, 0); B.add('dark', new T.TorusGeometry(.17, .02, 6, 16), 1.6, 1.25, 0, 0, HP, .5); B.cyl('lampA', .07, .13, 1.35, 2.2, 0); B.prof('glass', [[1.98, 1.1], [1.95, 1.1], [1.9, 2.05], [1.93, 2.05]], 1.25, 0, 0, 0, .005);
    let sd = 7; const rr = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    for (let c = 0; c < 4; c++) { B.at(bx - 5.2 - c * 3.9, 0, bz); B.box('grey', 3, .12, 1.6, 0, .62, 0); B.box('dark', 2.8, .12, .9, 0, .5, 0); B.cyl('dark', .035, 1.1, 1.95, .5, 0, 'x', null, 6); for (const s of [1, -1]) { B.wheel(.24, 1.05, s * .66, .16); B.wheel(.24, -1.05, s * .66, .16); for (const e of [1.44, 0, -1.44]) B.cyl('steel', .03, 1.4, e, 1.38, s * .74, 0, null, 6); } B.box('canvas', 3.08, .08, 1.66, 0, 2.1, 0); B.box('steel', .05, 1.35, 1.5, -1.46, 1.36, 0, .01);
      let x = -1.32; while (x < 1.25) { const w = .3 + rr() * .3; for (const s of [1, -1]) { let y = .69; while (y < 1.65) { const h = .24 + rr() * .3; if (rr() > .1) B.box('bag' + Math.floor(rr() * 8), w - .03, h - .02, .66 - rr() * .1, x + w / 2, y + h / 2, s * .37, .05); y += h; } } x += w; } }
    // belt loader up to the hold
    const lx = p.L * .2, top = p.cy - p.R * .55; B.at(lx, 0, p.R + .7, -HP); { const l = 7.6, a = Math.atan2(top - .95, l), len = Math.hypot(l, top - .95); B.box('yellow', 5.4, .5, 1.9, 4.4, .72, 0, .06); B.box('dark', 5.2, .16, 1.7, 4.4, .42, 0); for (const s of [1, -1]) { B.wheel(.4, 2.6, s * .9, .26); B.wheel(.4, 6.2, s * .9, .26); B.box('steel', len, .22, .07, l / 2, (top + .95) / 2 + .05, s * .52, .01, 0, 0, -a); B.box('lampR', .05, .12, .22, 7.1, .75, s * .75, .01); } B.box('rubber', len, .1, .96, l / 2, (top + .95) / 2 + .08, 0, .02, 0, 0, -a); for (let i = 1; i < 14; i++) { const t = i / 14; B.box('dark', .05, .04, .94, l * t, top + (.95 - top) * t + .15, 0, 0, 0, 0, -a); } B.rails(.3, l - .6, top + .05, 1.1, -.62); B.box('dark', .6, .1, .6, 5.6, 1.1, .72); B.box('dark', .1, .6, .6, 5.95, 1.4, .72); B.box('steel', .5, 1, .12, 3, 1.4, 0); for (const t of [.25, .5]) B.box('bag' + (t > .3 ? 2 : 1), .62, .3, .42, l * t, top + (.95 - top) * t + .34, 0, .05, 0, 0, -a); }
    // catering truck, box lifted to the door
    const cx = p.L / 2 - p.doors[p.doors.length - 1] * p.L; B.at(cx, 0, p.R + 9, -HP); { const lift = p.cy - .55; B.at(cx, 0, p.R + 7.2, -HP); B.chassis(7.2, -1.1, 2.4); B.at(cx, 0, p.R + 9.1, -HP); }
    { const lift = p.cy - .6, z0 = p.R + 1.2; B.at(cx, 0, z0 + 6, -HP); B.cab('white', 2.4, 2.5); B.at(cx, 0, z0, -HP); B.chassis(6.2, 3, 2.4); B.box('white', 5.4, 2.3, 2.45, 3.1, lift + 1.3, 0, .05); B.box('grey', 5.5, .14, 2.5, 3.1, lift + .1, 0); B.box('steel', 1.1, .08, 2.2, .1, lift + .12, 0); B.box('red', 5.42, .34, 2.47, 3.1, lift + 1.9, 0, .01); for (let i = 0; i < 9; i++) for (const s of [1, -1]) B.box('grey', .03, 2, .02, .8 + i * .58, lift + 1.25, s * 1.235, 0); for (const s of [1, -1]) { const h = lift - .85, a = Math.atan2(h, 4.2), len = Math.hypot(h, 4.2); for (const d of [1, -1]) B.box('steel', len, .16, .09, 3.1, .85 + h / 2, s * .85 + d * .06, .01, 0, 0, d * a); B.wheel(.48, 1.5, s * 1.02, .32); B.wheel(.48, 7.2, s * 1.02, .3); B.box('lampR', .05, .14, .3, -.12, .75, s * .9, .01); B.box('steel', .1, .7, .1, 2.6, .38, s * 1.25); } B.rails(-.4, .55, lift + .14, lift + .14, 1.08); B.rails(-.4, .55, lift + .14, lift + .14, -1.08); }
    // refuelling truck by the wing
    const fz = p.ez + 9.5, fx = p.lex - p.rc * .2; B.at(fx + 3.4, 0, fz); B.cab('white', 2.5, 2.7); B.at(fx, 0, fz); B.chassis(8.6, -.9, 2.5); B.add('white', new T.CylinderGeometry(1, 1, 7, 32).rotateZ(HP).scale(1, 1.05, 1.22), -.8, 1.98, 0); for (const e of [2.72, -4.32]) B.add('steel', new T.SphereGeometry(1, 28, 14).scale(.28, 1.05, 1.22), e, 1.98, 0); for (const e of [-3.6, -1.7, .2, 2.1]) B.add('steel', new T.CylinderGeometry(1.015, 1.015, .08, 32).rotateZ(HP).scale(1, 1.05, 1.22), e, 1.98, 0); B.box('red', 6.9, .26, 2.46, -.8, 1.98, 0, .02); B.box('grey', 6.4, .06, .7, -.8, 3.06, 0, .01); B.rails(-3.9, 2.3, 3.05, 3.05, .36); B.rails(-3.9, 2.3, 3.05, 3.05, -.36); for (const s of [1, -1]) { B.wheel(.5, 4.6, s * 1.05, .32); B.wheel(.5, -2.2, s * 1.05, .5); B.wheel(.5, -3.4, s * 1.05, .5); B.box('grey', 1.6, .7, .5, .8, .75, s * .98, .04); B.box('dark', 1.5, .1, .5, -2.8, 1.1, s * 1.05); B.box('lampR', .05, .14, .3, -4.95, .75, s * .9, .01); } B.cyl('dark', .34, .3, .8, .8, 1.26, 'z', null, 20); B.box('dark', .14, .3, 2.4, -4.9, .6, 0); for (let i = 0; i < 6; i++) B.box('steel', .04, .03, .4, -4.62, .9 + i * .36, .6, 0);
    // cones with white band and rubber foot
    for (const [x, z] of [[p.L / 2 + 2, 3], [p.L / 2 + 2, -3], [p.lex - p.semi * .55, p.semi + 2], [p.lex - p.semi * .55, -p.semi - 2], [-p.L / 2 - 2, 3], [-p.L / 2 - 2, -3]]) { B.at(x, 0, z); B.box('rubber', .42, .05, .42, 0, .025, 0, .01); B.cyl('orange', .15, .7, 0, .4, 0, 0, .03, 16); B.cyl('white', .108, .16, 0, .45, 0, 0, .078, 16); }
    return B.done();
  }
  function jetBridge(p, dx, len) {
    const B = Builder(), y = p.cy + .45, l2 = len * .55, tun = (z0, l, w, h) => { B.box('bridge', w, .28, l, dx, y - h / 2, z0 + l / 2, .03); B.box('bridge', w, .3, l, dx, y + h / 2, z0 + l / 2, .05); for (const s of [1, -1]) { B.box('bridge', .1, .85, l, dx + s * (w / 2 - .05), y - h / 2 + .5, z0 + l / 2, .01); B.box('glass', .05, h - 1.2, l - .1, dx + s * (w / 2 - .07), y + .35, z0 + l / 2, 0); const n = Math.round(l / 1.9); for (let i = 0; i <= n; i++) B.box('bridge', .12, h, .13, dx + s * (w / 2 - .03), y, z0 + .07 + (l - .14) * i / n, .01); } B.box('dark', w - .3, h - .3, .05, dx, y, z0 + .1, 0); };
    tun(20, len - l2 + 1.5, 3.5, 3.1); tun(20 + len - l2, l2, 3, 2.7);
    B.cyl('bridge', 2.25, 3.1, dx, y, 20 + len, 0, null, 28); B.cyl('grey', 2.35, .22, dx, y + 1.6, 20 + len, 0, null, 28); B.cyl('grey', 2.35, .22, dx, y - 1.6, 20 + len, 0, null, 28); B.cyl('glass', 2.27, .9, dx, y + .5, 20 + len, 0, null, 28);
    for (let i = 0; i < 6; i++) B.box(i % 2 ? 'dark' : 'rubber', 3.1 - (i % 2) * .16, 2.9 - (i % 2) * .16, .2, dx, y, 20 + len + 1.75 + i * .2, .02);
    const lz = 20 + len * .72, hh = y - 1.5; for (const s of [1, -1]) { B.box('grey', .34, hh, .34, dx + s * 1.9, hh / 2 + .3, lz); B.wheel(.55, dx + s * 1.2, lz + .001, .4); } B.box('grey', 4.4, .4, .5, dx, hh - .1, lz); B.box('grey', 3.8, .4, .6, dx, .95, lz); B.cyl('lampA', .1, .2, dx + 1.9, hh + .5, lz); B.cyl('conc', .7, y - 1.4, dx, (y - 1.4) / 2, 23, 0, null, 20);
    for (let i = 0; i < 12; i++) B.box('steel', .9, .04, .3, dx - 2.8, .3 + i * (y - 1.6) / 12, 20 + len - .2 - i * .3 + 0, .005); return B.done();
  }
  const firTex = (snow) => tex(cv(256, 512, (g, w, h) => { g.fillStyle = '#3a2c20'; g.fillRect(w / 2 - 5, h * .82, 10, h * .18); for (let i = 0; i < 1500; i++) { const t = Math.pow(rnd(), .7), y = h * (.03 + .87 * t), mx = w * .46 * t * (.72 + .28 * Math.sin(t * 58)), s = rnd() > .5 ? 1 : -1, x = rnd() * mx, l = 8 + 20 * t, k = 26 + rnd() * 46 - (x < mx * .4 ? 14 : 0); g.strokeStyle = snow && rnd() > .62 ? `rgb(${205 + rnd() * 40},${214 + rnd() * 36},${224 + rnd() * 30})` : `rgb(${k * .62},${k * 1.12},${k * .66})`; g.lineWidth = 1.6 + rnd() * 2.2; g.beginPath(); g.moveTo(w / 2 + s * x, y); g.lineTo(w / 2 + s * Math.min(w * .49, x + l), y + l * (.35 + rnd() * .4)); g.stroke(); } }));
  const leafTex = () => tex(cv(256, 320, (g, w, h) => { g.strokeStyle = '#4a3a2a'; g.lineWidth = 12; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, h * .5); g.stroke(); g.lineWidth = 5; for (const [x, y] of [[.25, .4], [.75, .38], [.4, .22], [.62, .2]]) { g.beginPath(); g.moveTo(w / 2, h * .68); g.lineTo(w * x, h * y); g.stroke(); } const c = [[.5, .3, .27], [.27, .42, .2], [.73, .42, .2], [.38, .2, .17], [.63, .19, .17]]; for (let i = 0; i < 3800; i++) { const [cx, cy, r] = c[Math.floor(rnd() * 5)], a = rnd() * 6.283, d = Math.sqrt(rnd()) * r, dy = Math.sin(a) * d, k = 62 - dy / r * 34 + rnd() * 26; g.fillStyle = `rgb(${k * .78},${k * 1.15},${k * .42})`; g.beginPath(); g.ellipse((cx + Math.cos(a) * d) * w, cy * h + dy * w, 2 + rnd() * 3, 1.5 + rnd() * 2, a, 0, 7); g.fill(); } }));

  // ---------- airport, runway, sky ----------
  function buildWorld(scene) {
    const W = {}, rep = (t, x, y) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(x, y); return t; };
    W.grassTex = rep(tex(noise('#8a8f86', .16, 256)), 500, 500);
    W.grass = new T.Mesh(new T.PlaneGeometry(12000, 12000).rotateX(-HP), new T.MeshStandardMaterial({ map: W.grassTex, color: 0x5f8a45, roughness: 1, envMapIntensity: .2 })); W.grass.receiveShadow = true;
    W.rwTex = rep(tex(cv(512, 512, (g, w, h) => { g.drawImage(noise('#3c4047', .12, 512), 0, 0); g.fillStyle = 'rgba(15,15,18,.35)'; for (const y of [.42, .58]) g.fillRect(0, y * h - 14, w, 28); g.fillStyle = '#e9e9e4'; g.fillRect(0, h / 2 - 4, w / 2, 8); g.fillRect(0, h * .05, w, 7); g.fillRect(0, h * .95 - 7, w, 7); })), 100, 1);
    W.rw = new T.Mesh(new T.PlaneGeometry(6000, 60).rotateX(-HP), new T.MeshStandardMaterial({ map: W.rwTex, roughness: 1, envMapIntensity: .25 })); W.rw.position.y = .03; W.rw.receiveShadow = true;
    W.apron = new T.Mesh(new T.PlaneGeometry(700, 420).rotateX(-HP), new T.MeshStandardMaterial({ map: rep(tex(cv(1024, 1024, (g, w, h) => { g.drawImage(noise('#85868a', .09, 512), 0, 0, w, h); const q = w / 8; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const v = rnd(); g.fillStyle = v > .5 ? `rgba(255,255,255,${(v - .5) * .12})` : `rgba(0,0,0,${(.5 - v) * .16})`; g.fillRect(i * q, j * q, q, q); } for (let i = 0; i < 46; i++) { const x = rnd() * w, y = rnd() * h, r = 5 + rnd() * rnd() * 60, s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, `rgba(20,20,22,${.12 + rnd() * .22})`); s.addColorStop(1, 'rgba(20,20,22,0)'); g.fillStyle = s; g.fillRect(x - r, y - r, 2 * r, 2 * r); } for (let i = 0; i < 16; i++) { g.strokeStyle = `rgba(18,18,20,${.06 + rnd() * .1})`; g.lineWidth = 3 + rnd() * 4; const y = rnd() * h; g.beginPath(); g.moveTo(rnd() * w * .5, y); g.quadraticCurveTo(w * .6, y + rnd() * 60 - 30, w * (.7 + rnd() * .3), y + rnd() * 160 - 80); g.stroke(); } g.strokeStyle = 'rgba(28,28,30,.7)'; g.lineWidth = 2.5; for (let i = 0; i < 8; i++) { g.strokeRect(i * q, -5, q, h + 10); g.strokeRect(-5, i * q, w + 10, q); } })), 14, 8.4), envMapIntensity: .3, roughness: .95 })); W.apron.position.y = .02; W.apron.receiveShadow = true;
    W.lead = new T.Mesh(new T.PlaneGeometry(400, .35).rotateX(-HP), new T.MeshBasicMaterial({ color: 0xe8c21a })); W.lead.position.set(60, .05, 0);
    const lights = new T.Group(), lm = new T.MeshBasicMaterial({ color: 0xfff3c4 }), lg = new T.SphereGeometry(.3, 8, 6);
    W.edge = new T.InstancedMesh(lg, lm, 80); const mtx = new T.Matrix4(); for (let i = 0; i < 40; i++) for (const s of [0, 1]) { mtx.setPosition(i * 60 - 1200, .4, s ? 30.5 : -30.5); W.edge.setMatrixAt(i * 2 + s, mtx); } lights.add(W.edge);
    W.edgeGlow = []; for (let i = 0; i < 24; i++) for (const s of [1, -1]) { const gl = glow(0xfff0c0, 5); gl.position.set(i * 60 - 720, .5, s * 30.5); lights.add(gl); W.edgeGlow.push(gl); }
    W.lights = lights;
    // fields, woods and roads seen from the air: give the ground something to move past
    W.fieldTex = rep(tex(cv(1024, 1024, (g, w, h) => { g.fillStyle = '#8d9484'; g.fillRect(0, 0, w, h); const n = 9, q = w / n, C = ['#a8a680', '#7d9468', '#96a274', '#b5a57e', '#6f8a5c', '#a0a890', '#8a8f66']; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = C[Math.floor(rnd() * C.length)]; g.fillRect(i * q + 2, j * q + 2, q - 4, q - 4); if (rnd() > .5) { g.fillStyle = C[Math.floor(rnd() * C.length)]; g.fillRect(i * q + 2, j * q + 2, q * .5, q - 4); } if (rnd() > .62) { for (let k = 0; k < 70; k++) { g.fillStyle = `rgba(${36 + rnd() * 20},${58 + rnd() * 26},${38 + rnd() * 16},.9)`; g.beginPath(); g.arc(i * q + 10 + rnd() * (q - 20), j * q + 10 + rnd() * (q - 20), 4 + rnd() * 7, 0, 7); g.fill(); } } else if (rnd() > .7) for (let k = 0; k < 9; k++) { g.fillStyle = rnd() > .5 ? '#d8d4cc' : '#a86a54'; g.fillRect(i * q + 12 + rnd() * (q - 30), j * q + 12 + rnd() * (q - 30), 5, 4); } } g.fillStyle = '#5c5f60'; g.fillRect(0, q * 3 - 3, w, 6); g.fillRect(q * 6 - 3, 0, 6, h); })), 10, 10);
    W.fields = new T.Mesh(new T.PlaneGeometry(24000, 24000).rotateX(-HP), new T.MeshStandardMaterial({ map: W.fieldTex, roughness: 1, envMapIntensity: .2, transparent: true, opacity: 0, depthWrite: false })); W.fields.position.y = .02; W.fields.renderOrder = -1;
    // buildings
    const winTex = (lit) => tex(cv(256, 64, (g, w, h) => { g.fillStyle = lit ? '#000' : '#b9c0c9'; g.fillRect(0, 0, w, h); for (let y = 8; y < h; y += 18) for (let x = 4; x < w; x += 10) { g.fillStyle = lit ? (rnd() > .35 ? '#ffe2a0' : '#221c10') : '#4a6a86'; g.fillRect(x, y, 7, 10); } }));
    const bmat = () => new T.MeshStandardMaterial({ map: rep(winTex(false), 6, 1), emissiveMap: rep(winTex(true), 6, 1), emissive: 0xffffff, emissiveIntensity: 0, roughness: .7 });
    const box = (w, h, d, x, y, z, m, par) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; par.add(o); return o; };
    W.bmats = []; const mk = () => { const m = bmat(); W.bmats.push(m); return m; }, conc = new T.MeshStandardMaterial({ color: 0xaeb4bb, roughness: .8 }), glass = new T.MeshStandardMaterial({ color: 0x335a78, roughness: .2, metalness: .5 });
    W.gate = new T.Group(); box(360, 16, 40, 0, 8, 0, mk(), W.gate); box(380, 1.2, 46, 0, 16.6, 0, conc, W.gate);
    W.bridge = new T.Group(); W.gate.add(W.bridge);
    W.osl = new T.Group(); const roof = new T.Mesh(new T.CylinderGeometry(1, 1, 372, 28, 1, false, -HP, Math.PI).rotateZ(HP), new T.MeshStandardMaterial({ color: 0xd9dde2, roughness: .45, metalness: .5, side: T.DoubleSide })); roof.scale.set(1, 9, 25); roof.position.y = 16.4; roof.castShadow = true; W.osl.add(roof);
    const front = new T.Mesh(new T.PlaneGeometry(360, 15), new T.MeshStandardMaterial({ color: 0x2c4a63, roughness: .12, metalness: .7, emissive: 0xffd9a0, emissiveIntensity: 0 })); front.position.set(0, 8.5, 20.2); W.osl.add(front); W.oslGlass = front.material;
    for (let x = -176; x <= 176; x += 8) { const mull = new T.Mesh(new T.BoxGeometry(.5, 15, .5), new T.MeshStandardMaterial({ color: 0xb98a58, roughness: .7 })); mull.position.set(x, 8.5, 20.5); W.osl.add(mull); }
    W.gate.add(W.osl);
    W.far = new T.Group(); box(420, 18, 50, -200, 9, -420, mk(), W.far); box(160, 26, 60, 420, 13, -460, mk(), W.far); box(90, 20, 90, -700, 10, -380, conc, W.far); box(90, 20, 90, 820, 10, 360, conc, W.far);
    const tw = new T.Mesh(new T.CylinderGeometry(4, 5.5, 52, 16), conc); tw.position.set(120, 26, -400); W.far.add(tw); const cab = new T.Mesh(new T.CylinderGeometry(8, 6, 7, 16), glass); cab.position.set(120, 55, -400); W.far.add(cab); W.tower = tw; W.cab = cab;
    W.trees = new T.Group(); const tm = new T.MeshStandardMaterial({ color: 0x2f5d34, roughness: 1, flatShading: true, envMapIntensity: .15 }), tm2 = new T.MeshStandardMaterial({ color: 0x3f7a3a, roughness: 1, flatShading: true, envMapIntensity: .15 }), trk = new T.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 1 });
    const inst = (geo, mat, arr, par) => { const im = new T.InstancedMesh(geo, mat, arr.length), q = new T.Quaternion(), e = new T.Euler(), m4 = new T.Matrix4(); arr.forEach((a, i) => { e.set(0, a[6] || 0, 0); q.setFromEuler(e); m4.compose(new T.Vector3(a[0], a[1], a[2]), q, new T.Vector3(a[3], a[4], a[5])); im.setMatrixAt(i, m4); }); im.castShadow = true; par.add(im); return im; };
    const spots = []; for (let i = 0; i < 150; i++) spots.push([rnd() * 2400 - 1200, (rnd() > .5 ? 1 : -1) * (120 + rnd() * rnd() * 520), .6 + rnd() * .9, rnd() * 6]);
    W.treesC = new T.Group(); W.treesB = new T.Group(); W.trees.add(W.treesC, W.treesB);
    const cross = (w, h) => { const g1 = new T.PlaneGeometry(w, h).toNonIndexed(), g2 = new T.PlaneGeometry(w, h).rotateY(HP).toNonIndexed(), o = new T.BufferGeometry(); for (const [n, s] of [['position', 3], ['uv', 2]]) { const x = new Float32Array(24 * s); x.set(g1.attributes[n].array, 0); x.set(g2.attributes[n].array, 6 * s); for (let i = 0; i < 12; i++) for (let j = 0; j < s; j++) x[(12 + i) * s + j] = x[(i - i % 3 + 2 - i % 3) * s + j]; o.setAttribute(n, new T.BufferAttribute(x, s)); } const nn = new Float32Array(72); for (let i = 0; i < 24; i++) nn[i * 3 + 1] = 1; o.setAttribute('normal', new T.BufferAttribute(nn, 3)); o.translate(0, h / 2, 0); return o; };
    const cut = m => new T.MeshStandardMaterial({ map: m, alphaTest: .45, roughness: 1, envMapIntensity: .3 });
    const tmS = cut(firTex(true)), tmG = cut(firTex(false)), tmL = cut(leafTex()), row = spots.map(([x, z, k, a]) => [x, 0, z, k, k, k, a]);
    W.fir = inst(cross(9, 19), tmS, row, W.treesC); W.firS = tmS; W.firG = tmG; inst(cross(13, 15), tmL, row, W.treesB);
    W.treeMat = tm; W.treeMat2 = tm2;
    W.masts = []; for (const x of [-120, -40, 40, 120]) { const pole = new T.Mesh(new T.CylinderGeometry(.35, .5, 30, 8), conc); pole.position.set(x, 15, 30); W.gate.add(pole); const head = new T.Mesh(new T.BoxGeometry(5, .8, 1.4), conc); head.position.set(x, 30, 31); W.gate.add(head); const gl = glow(0xffe2b0, 16); gl.position.set(x, 29.4, 32); W.gate.add(gl); W.masts.push(gl); }
    W.gse = new T.Group();
    W.ring = new T.Mesh(new T.CylinderGeometry(6400, 6400, 420, 96, 1, true), new T.MeshBasicMaterial({ map: rep(tex(cv(1024, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, h); let y = h * .55; for (let x = 0; x <= w; x += 8) { const t = x / w * Math.PI * 2; y = h * (.52 - .2 * Math.sin(t * 3 + 1) * Math.sin(t * 7) - .12 * Math.sin(t * 13 + 2) - .05 * Math.sin(t * 41)); g.lineTo(x, y); } g.lineTo(w, h); g.fill(); })), 4, 1), transparent: true, side: T.BackSide, fog: false, depthWrite: false })); W.ring.position.y = 150;
    W.blob = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-HP), new T.MeshBasicMaterial({ map: tex(cv(128, 128, g => { const rg = g.createRadialGradient(64, 64, 4, 64, 64, 64); rg.addColorStop(0, 'rgba(0,0,0,.75)'); rg.addColorStop(.5, 'rgba(0,0,0,.35)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, 128, 128); })), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); W.blob.position.y = .09;
    W.ground = new T.Group(); W.ground.add(W.grass, W.fields, W.rw, W.apron, W.lead, W.lights, W.gate, W.far, W.trees, W.gse, W.ring, W.blob); scene.add(W.ground);
    const puff = tex(cv(256, 128, (g, w, h) => { for (let i = 0; i < 26; i++) { const x = 40 + rnd() * (w - 80), y = h * .62 - rnd() * rnd() * h * .4, rr = 16 + rnd() * 30; const rg = g.createRadialGradient(x, y, 0, x, y, rr); rg.addColorStop(0, 'rgba(255,255,255,.9)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(x - rr, y - rr, 2 * rr, 2 * rr); } g.globalCompositeOperation = 'destination-out'; const lg = g.createLinearGradient(0, h * .6, 0, h * .8); lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = lg; g.fillRect(0, h * .6, w, h * .4); }));
    W.puffs = new T.Group(); W.puffMat = new T.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, fog: false }); for (let i = 0; i < 22; i++) { const sp = new T.Sprite(W.puffMat), a = rnd() * Math.PI * 2, dd = 2600 + rnd() * 3200, k = 900 + rnd() * 1300; sp.position.set(Math.cos(a) * dd, 520 + rnd() * 1500, Math.sin(a) * dd); sp.scale.set(k, k * .42, 1); W.puffs.add(sp); } scene.add(W.puffs);
    W.sun = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xfff1cf, transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending })); W.sun.scale.set(1500, 1500, 1); scene.add(W.sun);
    W.dome = new T.Mesh(new T.SphereGeometry(9000, 32, 20), new T.MeshBasicMaterial({ side: T.BackSide, fog: false, depthWrite: false })); W.dome.renderOrder = -2; scene.add(W.dome);
    // clouds for the view from the air
    W.cloudTex = rep(tex(cv(512, 512, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const x = rnd() * w, y = rnd() * h, r = 20 + rnd() * 60; for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { const rg = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); rg.addColorStop(0, 'rgba(255,255,255,.75)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(x + ox - r, y + oy - r, 2 * r, 2 * r); } } })), 10, 10);
    W.clouds = new T.Mesh(new T.PlaneGeometry(40000, 40000).rotateX(-HP), new T.MeshBasicMaterial({ map: W.cloudTex, transparent: true, depthWrite: false, fog: true, side: T.DoubleSide }));
    W.below = new T.Mesh(new T.PlaneGeometry(40000, 40000).rotateX(-HP), new T.MeshBasicMaterial({ color: 0x53708a, fog: true }));
    W.below.position.y = -500; W.wispMat = new T.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, fog: false, opacity: 0 }); W.wisps = new T.Group(); for (let i = 0; i < 34; i++) { const sp = new T.Sprite(W.wispMat), k = 50 + rnd() * 120, s = rnd() > .5 ? 1 : -1; sp.position.set(rnd() * 1800 - 900, -30 - rnd() * 170, s * (70 + rnd() * 420)); sp.scale.set(k * 2.6, k * .7, 1); sp.userData.y = sp.position.y; W.wisps.add(sp); } scene.add(W.wisps);
    W.mist = new T.Sprite(new T.SpriteMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false })); W.mist.renderOrder = 20; W.mist.scale.set(60, 60, 1); scene.add(W.mist);
    W.air = new T.Group(); W.air.add(W.below, W.clouds); scene.add(W.air);
    const sv = []; for (let i = 0; i < 700; i++) { const a = rnd() * Math.PI * 2, e = rnd() * HP * .95 + .05; sv.push(Math.cos(a) * Math.cos(e) * 5000, Math.sin(e) * 5000, Math.sin(a) * Math.cos(e) * 5000); }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(sv, 3)); W.stars = new T.Points(sg, new T.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false })); scene.add(W.stars);
    return W;
  }

  // ---------- ready-made models (GPL-2.0, see models-license.txt); the code-built plane above stays as fallback ----------
  const FILES = { A21N: 'a321.glb', A333: 'a333.glb' }, RED = '#c8102e', cache = {};
  const emblem = (g, x, y, r, flip) => { g.save(); g.translate(x, y); g.scale((flip ? -1 : 1) * r / 118, r / 118); g.translate(-128, -128); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 12; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke(); g.beginPath(); g.moveTo(52, 150); g.quadraticCurveTo(110, 138, 150, 96); g.quadraticCurveTo(170, 74, 200, 72); g.quadraticCurveTo(176, 92, 168, 118); g.quadraticCurveTo(150, 168, 96, 176); g.quadraticCurveTo(70, 176, 52, 150); g.fill(); g.restore(); };
  const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
  const title = (g, x, y, size, w) => { g.fillStyle = '#1d3a7a'; g.font = '700 ' + size + 'px "Helvetica Neue", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TURKISH AIRLINES', x, y, w); };
  const repaint = (t, w, h, unit, f) => { const n = tex(cv(w, h, g => { g.drawImage(t.image, 0, 0, w, h); g.scale(w / unit, w / unit); f(g); })); n.flipY = false; n.wrapS = t.wrapS; n.wrapT = t.wrapT; return n; };
  // coordinates below are on a sheet 700 (A321) or 1400 (A330) units wide
  const paint321 = t => repaint(t, 2048, 2048, 700, g => {
    const door = [205, 40, 28, 48]; g.fillStyle = '#f5f5f5'; g.fillRect(90, 60, 72, 26); g.fillRect(512, 196, 74, 26); g.fillRect(505, 38, 142, 76); g.fillRect(50, 174, 142, 76);
    const k = t.image.width / 700; for (const [x, y] of [[560, 40], [111, 176]]) g.drawImage(t.image, door[0] * k, door[1] * k, door[2] * k, door[3] * k, x, y, door[2], door[3]);
    g.fillStyle = '#e4e6e9'; g.fillRect(172, 272, 82, 78); g.fillRect(446, 272, 82, 78); g.fillStyle = RED;
    for (const m of [x => x, x => 700 - x]) poly(g, [[62, 533], [110, 533], [118, 526], [205, 526], [205, 600], [290, 698], [60, 698]].map(([x, y]) => [m(x), y]));
    emblem(g, 148, 606, 30); emblem(g, 552, 606, 30, true); title(g, 146, 49, 13, 118); title(g, 554, 185, 13, 118); });
  const paint333 = t => repaint(t, 4096, 2048, 1400, g => {
    g.globalCompositeOperation = 'multiply'; g.fillStyle = RED; const tail = [[0, 30], [72, 30], [98, 50], [222, 200], [292, 226], [68, 226], [0, 45]];
    poly(g, tail); poly(g, tail.map(([x, y]) => [1400 - x, y + 333])); for (const [x, y] of [[240, 45], [455, 45], [766, 396], [982, 396]]) g.fillRect(x, y, 182, 112);
    g.globalCompositeOperation = 'source-over'; emblem(g, 103, 130, 38); emblem(g, 1297, 463, 38, true); title(g, 1130, 246, 25, 236); title(g, 270, 579, 25, 236); });
  const lit333 = t => { const c = cv(2048, 1024, (g, w, h) => { g.drawImage(t.image, 0, 0, w, h); const k = w / 1400, d = g.getImageData(0, 0, w, h), a = d.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, yy = y / k, on = ((yy > 261 && yy < 279) || (yy > 593 && yy < 611)) && a[i] + a[i + 1] + a[i + 2] < 330 && a[i + 3] > 200; a[i] = on ? 255 : 0; a[i + 1] = on ? 214 : 0; a[i + 2] = on ? 150 : 0; a[i + 3] = 255; } g.putImageData(d, 0, 0); }), n = tex(c); n.flipY = false; return n; };
  function dress(c, root) {
    const seen = new Map(), lit = [];
    root.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; const one = m => { if (seen.has(m)) return seen.get(m); const n = m.clone(); seen.set(m, n); n.side = T.DoubleSide; n.roughness = .38; n.metalness = .05; n.envMapIntensity = .7;
      const im = m.map && m.map.name || '';
      if (c === 'A21N') { if (m.map) n.map = cache.t321 = cache.t321 || paint321(m.map); if (/^Glass/.test(m.name)) { n.transparent = false; n.opacity = 1; n.depthWrite = true; n.color.set(0x141b25); n.roughness = .12; n.metalness = .3; n.emissive.set(0xffd696); n.emissiveIntensity = 0; lit.push(n); } if (m.name === 'DefaultWhite.009') n.color.set(RED); if (/^DefaultWhite/.test(m.name) && m.name !== 'DefaultWhite.009') n.color.set(0xffffff); if (m.name === 'aluminum' || m.name === 'Nozzle') { n.metalness = .7; n.roughness = .4; } }
      else { n.color.setRGB(1, 1, 1); if (m.name === 'ac3dmat3') n.color.copy(m.color); if (m.name === 'ac3dmat0') n.color.copy(m.color); if (/^323_blank/.test(im)) { n.map = cache.t333 = cache.t333 || paint333(m.map); n.emissiveMap = cache.l333 = cache.l333 || lit333(m.map); n.emissive.set(0xffffff); n.emissiveIntensity = 0; lit.push(n); } }
      return n; }; o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material); });
    return lit;
  }
  function useModel(c, A, done) {
    if (!FILES[c] || !T.GLTFLoader) return;
    (cache[c] = cache[c] || new Promise((ok, no) => new T.GLTFLoader().load(FILES[c], g => ok(g.scene), undefined, no))).then(src => {
      if (!A.P.parent) return; const p = A.p, body = src.clone(true), lit = dress(c, body), hold = new T.Group(); hold.add(body); body.rotation.y = HP; hold.updateMatrixWorld(true);
      const bb = new T.Box3().setFromObject(hold), k = p.L / (bb.max.x - bb.min.x), fb = new T.Box3(); body.traverse(o => { if (o.isMesh && /^(Fuselage003|fuselage003)$/.test(o.name)) fb.expandByObject(o); });
      if (fb.isEmpty()) throw new Error('model body not found');
      const mid = c === 'A333' ? fb.min.y + p.R : (fb.min.y + fb.max.y) / 2; hold.scale.setScalar(k); hold.position.set(p.L / 2 - bb.max.x * k, -mid * k, -(bb.min.z + bb.max.z) / 2 * k); hold.updateMatrixWorld(true);
      const tip = { 1: new T.Vector3(), '-1': new T.Vector3() }, v = new T.Vector3(), fans = {}; body.traverse(o => { if (!o.isMesh) return; const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i += 3) { v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); const s = v.z > 0 ? 1 : -1; if (Math.abs(v.z) > Math.abs(tip[s].z)) tip[s].copy(v); } if (/^(fanWheel|blades|fan0|fan1)/.test(o.name)) (fans[o.getWorldPosition(new T.Vector3()) && new T.Box3().setFromObject(o).getCenter(new T.Vector3()).z > 0 ? 1 : -1] ||= []).push(o); });
      A.P.children.slice().forEach(o => { if (o !== A.gear && !o.isSprite && !o.isLight && o !== A.lights.spot.target) A.P.remove(o); });
      A.lights.strobe.forEach(st => { const s = st.position.z > 0 ? 1 : -1, old = st.position.clone(); A.P.children.forEach(o => { if (o.isSprite && o.position.distanceTo(old) < .01) o.position.copy(tip[s]); }); });
      const hub = new T.Group(); hub.add(hold); hub.updateMatrixWorld(true); A.fans.length = 0;
      for (const s in fans) { const piv = new T.Group(); new T.Box3().setFromObject(fans[s][0]).getCenter(piv.position); hub.add(piv); hub.updateMatrixWorld(true); fans[s].forEach(o => piv.attach(o)); A.fans.push(piv); }
      A.P.add(hub); A.flaps.length = 0; A.model = true; A.fus = { material: { set emissiveIntensity(x) { lit.forEach(m => { m.emissiveIntensity = x; }); } } }; done();
    }).catch(e => { console.warn('model not used', e && e.message); });
  }

  function create(canvas) {
    let rn; try { rn = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
    const phone = Math.min(screen.width, screen.height) < 700; rn.setPixelRatio(Math.min(window.devicePixelRatio || 1, phone ? 1.6 : 2)); rn.outputEncoding = T.sRGBEncoding; rn.shadowMap.enabled = true; rn.shadowMap.type = T.PCFSoftShadowMap; rn.toneMapping = T.ACESFilmicToneMapping; rn.toneMappingExposure = .92;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(40, 1, 1, 12000), hemi = new T.HemisphereLight(0xdfeeff, 0x6b6f66, .9), sun = new T.DirectionalLight(0xffffff, 1.1);
    sun.castShadow = true; sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048); sun.shadow.bias = -.0006; scene.add(hemi, sun, sun.target); scene.fog = new T.Fog(0xcfe6fb, 400, 5200);
    const skyC = cv(4, 256, () => { }), skyT = tex(skyC), flood = new T.SpotLight(0xfff0dd, 0, 400, 1.0, .7, 1); flood.position.set(-30, 60, 110); scene.add(flood, flood.target);
    const pm = new T.PMREMGenerator(rn), envs = {}; let W;
    const envFor = (top, hor, day) => { const k = top.getHexString() + hor.getHexString(); if (!envs[k]) { const s = new T.Scene(), gnd = new T.Color(0x3a3f3a).multiplyScalar(.15 + .85 * day), c = cv(8, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#' + top.getHexString()); gr.addColorStop(.48, '#' + hor.getHexString()); gr.addColorStop(.52, '#' + gnd.getHexString()); gr.addColorStop(1, '#' + gnd.getHexString()); g.fillStyle = gr; g.fillRect(0, 0, w, h); }); s.add(new T.Mesh(new T.SphereGeometry(50, 24, 16), new T.MeshBasicMaterial({ map: tex(c), side: T.BackSide }))); envs[k] = pm.fromScene(s, .03).texture; } return envs[k]; };
    W = buildWorld(scene); W.dome.material.map = skyT;
    let fc = 0, shC = '', toD = 0, lagY = 0, wx = 0, lastM = '', A = null, code = null, st = { mode: 'gate', u: 0, v: 0, airport: 'OSL', sunAlt: 30 }, d = 0, last = performance.now(), az = .9, el = .2, zoom = 1, drag = null, pinch = null, skyKey = '', gearK = 1, reduce = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
    const pts = new Map();
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); drag = [e.clientX, e.clientY]; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: zoom }; } });
    canvas.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2 && pinch) { const [a, b] = [...pts.values()]; zoom = Math.min(2.6, Math.max(.45, pinch.z * pinch.d / Math.hypot(a[0] - b[0], a[1] - b[1]))); return; }
      if (drag) { az += (e.clientX - drag[0]) * .008; el = Math.min(1.3, Math.max(-.25, el + (e.clientY - drag[1]) * .006)); drag = [e.clientX, e.clientY]; } });
    const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) drag = null; };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.min(2.6, Math.max(.45, zoom * (e.deltaY > 0 ? 1.1 : .91))); }, { passive: false });

    function setType(c) { if (c === code || !TYPES[c]) return; code = c; if (A) scene.remove(A.P); A = buildPlane(c); scene.add(A.P); useModel(c, A, () => { skyKey = ''; });
      const p = A.p, s = sun.shadow.camera; s.left = -p.L * .8; s.right = p.L * .8; s.top = p.L * .8; s.bottom = -p.L * .8; s.near = 1; s.far = 600; s.updateProjectionMatrix();
      // terminal and jet bridge sized for this aircraft (door 1 is on the left side)
      const tz = -(p.semi + 46); W.tz = tz; W.gate.position.set(10, 0, tz); while (W.bridge.children.length) W.bridge.remove(W.bridge.children[0]);
      const dx = p.L / 2 - p.doors[0] * p.L - 10, len = -tz - 20 - p.R - 2.6; W.bridge.add(jetBridge(p, dx, len));
      while (W.gse.children.length) W.gse.remove(W.gse.children[0]); W.gse.add(vehicles(p));
      W.blob.scale.set(p.L * 1.15, 1, p.semi * 1.5); }
    function resize(w, h) { if (!w || !h) return; rn.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h * 1.15 ? 50 : 38; if (w < 760 && h > 300) cam.setViewOffset(w, h, w * .07, -h * .15, w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); }
    function set(s) { Object.assign(st, s); }
    const lerpC = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t), clamp = x => Math.min(1, Math.max(0, x));
    function sky(day, dusk) { const k = Math.round(day * 40) + '_' + Math.round(dusk * 20); if (k === skyKey) return; skyKey = k;
      const top = lerpC(lerpC(0x040816, 0x2f7ad6, day), 0x2b3566, dusk * .6), hor = lerpC(lerpC(0x101c3a, 0xcfe6fb, day), 0xf0a268, dusk);
      const g = skyC.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#' + top.getHexString()); gr.addColorStop(.3, '#' + top.clone().lerp(hor, .45).getHexString()); gr.addColorStop(.5, '#' + hor.getHexString()); gr.addColorStop(1, '#' + hor.getHexString()); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); skyT.needsUpdate = true; scene.background = hor.clone(); scene.environment = envFor(top, hor, day); W.ring.material.color.copy(hor.clone().lerp(new T.Color(0x24382c).multiplyScalar(.2 + .8 * day), .55)); W.puffMat.color.copy(lerpC(lerpC(0x3a4258, 0xffffff, day), 0xffc9a0, dusk * .7)); W.puffMat.opacity = .25 + .65 * day; W.sun.material.opacity = clamp(day * 1.5); W.sun.material.color.copy(lerpC(0xfff1cf, 0xff9a50, dusk)); flood.intensity = 1.3 * (1 - day); W.masts.forEach(m => m.material.opacity = clamp(1.2 - day * 2));
      scene.fog.color.copy(hor); hemi.intensity = .1 + .22 * day; hemi.color.copy(lerpC(0x8ea2c8, 0xdfeeff, day)); sun.intensity = .15 + 1.55 * day; sun.color.copy(lerpC(0x9db4ff, lerpC(0xffffff, 0xffc890, dusk), clamp(day * 3)));
      W.stars.material.opacity = clamp(1 - day * 2.2); const n = 1 - day; A && (A.fus.material.emissiveIntensity = n > .5 ? .95 : 0); W.bmats.forEach(m => m.emissiveIntensity = n > .5 ? .9 : 0); W.edgeGlow.forEach(g2 => g2.material.opacity = .25 + .75 * n); }
    function frame() { if (!A) return; const n = performance.now(), dt = Math.min(.1, (n - last) / 1e3); last = n; const p = A.p, m = st.mode, u = st.u, v = st.v / 3.6;
      let alt = 0, pitch = 0, air = false, gearDown = true;
      const CL = 1150; if (m === 'takeoff') { alt = st.alt || 0; pitch = (st.pit || 0) * D; gearDown = alt < 45; air = alt > CL + 60; }
      else if (m === 'landing') { alt = st.alt || 0; pitch = (3 + 3 * clamp((u - .9) / .1)) * D; }
      else if (m === 'climb') { air = true; pitch = 7 * D; gearDown = false; } else if (m === 'cruise' || m == null) { air = m === 'cruise'; pitch = air ? 2.5 * D : 0; gearDown = !air; } else if (m === 'descent') { air = true; pitch = -1.5 * D; gearDown = false; }
      gearK += ((gearDown ? 1 : 0) - gearK) * Math.min(1, dt * 1.2); A.gear.visible = gearK > .03; A.gear.scale.y = Math.max(.03, gearK); A.gear.position.y = (1 - gearK) * (-p.R * .5);
      const wp = st.warp || 1, step = v * dt * wp; d += step; toD = !air && m === 'takeoff' && alt > 0 ? toD + step : 0; if (m !== lastM) { if (m === 'takeoff' && lastM) { az = 2.55; el = .06; } lagY = alt; lastM = m; } lagY += (alt - lagY) * (1 - Math.exp(-dt * wp / 1.5)); const day = clamp((st.sunAlt + 6) / 14), dusk = clamp(1 - Math.abs(st.sunAlt - 1) / 9); sky(day, dusk);
      // ground
      W.ground.visible = !air; W.air.visible = air || alt > 150; const gy = -p.cy - alt; W.ground.position.y = gy;
      const gate = m === 'gate' || m == null, roll = st.roll || 0, svc = st.svc || 0; W.gate.position.x = 10 - roll; W.apron.position.x = -roll; W.lead.position.x = 60 - roll; W.bridge.position.z = -16 * svc; W.gse.position.set(-roll, 0, 130 * svc * svc); W.gate.visible = W.apron.visible = W.lead.visible = gate; W.gse.visible = gate && svc < 1; W.blob.visible = alt < 60; W.blob.material.opacity = .55 * (1 - alt / 60) * (.35 + .65 * day); W.rw.visible = W.lights.visible = !gate;
      const dg = d - toD; W.rw.position.x = -toD; W.rw.position.y = .03 + alt * .004; W.rwTex.offset.x = (dg / 60) % 1; W.fieldTex.offset.x = (d / 2400) % 1; W.fields.material.opacity = clamp((alt - 15) / 110); W.fields.visible = alt > 15; W.fields.position.y = .02 + alt * .002; W.grass.visible = alt < 135; W.fields.material.color.copy(W.grass.material.color).lerp(new T.Color(0xffffff), st.airport === 'OSL' ? .5 : .55); W.grassTex.offset.x = (d / 24) % 1; W.lights.position.x = -(dg % 60) - toD; const wrap = (x, r) => ((x % r) + r) % r; W.far.position.x = 1200 - wrap(dg + 1200, 2400) - toD; W.trees.position.x = 600 - wrap(d + 600, 1200);
      const snow = st.airport === 'OSL'; W.osl.visible = snow; W.oslGlass.emissiveIntensity = day < .5 ? .55 : 0; W.tower.scale.y = snow ? 1.65 : 1; W.tower.position.y = snow ? 43 : 26; W.cab.position.y = snow ? 89 : 55; W.grass.material.color.set(snow ? 0xe8edf2 : st.airport === 'IST' ? 0x6f8450 : 0x4f8a3c); if (snow) W.grass.material.color.multiplyScalar(1.9); W.treeMat.color.set(snow ? 0x9fb3a6 : 0x2f5a36); W.treeMat2.color.set(st.airport === 'ACC' ? 0x2f8a3a : 0x55783e); W.fir.material = snow ? W.firS : W.firG; W.treesC.visible = st.airport !== 'ACC'; W.treesB.visible = !snow;
      if (W.air.visible) { const h = m === 'cruise' ? 11000 : st.alt || 0; W.air.position.y = CL - Math.min(3750, Math.max(0, h)); W.cloudTex.offset.x = (d / 4000) % 1; W.below.visible = air; W.below.material.color.copy(lerpC(0x0c1626, st.below ? st.below[0] : 0x53708a, day)); W.clouds.material.opacity = (air ? (st.below ? st.below[1] : .9) : .75 * clamp((alt - 150) / 300)) * clamp(Math.abs(h - CL) / 120); W.clouds.material.color.copy(lerpC(0x55607a, 0xffffff, day)); }
      scene.fog.near = air ? 3000 : 400 + alt * 2; scene.fog.far = air ? 16000 : Math.min(11000, 5200 + alt * 8);
      // thin cloud rushing past, and white-out while passing through the cloud layer
      const inCl = m === 'takeoff' || m === 'climb' || m === 'descent' ? clamp(1 - Math.abs((st.alt || 0) - CL) / 130) : 0; wx += step; W.wisps.visible = air || alt > 500; if (W.wisps.visible) { W.wispMat.opacity = Math.max(.16 * (air ? 1 : clamp((alt - 500) / 400)), .5 * inCl) * (.35 + .65 * day); W.wispMat.color.copy(lerpC(0x5a6580, 0xffffff, day)); W.wisps.children.forEach((s2, i) => { s2.position.x = 900 - wrap(wx * (1 + (i % 5) * .04) + i * 137, 1800); }); }
      W.mist.material.opacity = .82 * inCl * inCl; W.mist.visible = inCl > .02; W.mist.material.color.copy(lerpC(0x2a3246, 0xf2f6fa, day));
      // aircraft
      A.P.rotation.z = pitch; A.P.position.y = 0; A.wheels.forEach(w => w.rotation.z -= (alt < 1 ? v : 0) / p.rw * dt); const moving = st.t ? 1 : 0; A.fans.forEach(f => f.rotation.x += ((m === 'gate' || m == null) && !st.roll && !st.svc ? .0 : 26) * dt);
      const tt = n / 1e3, blink = (per, on, off) => ((tt + off) % per) < on; A.lights.strobe.forEach((s2, i) => s2.visible = moving && m !== 'gate' && blink(1.2, .07, 0) || (moving && m !== 'gate' && blink(1.2, .07, .16)));
      A.lights.beacon.forEach(b => b.visible = !!moving && (m !== 'gate' || st.u > .5) && blink(1.1, .16, 0));
      const lon = ['taxi', 'takeoff', 'landing', 'rollout'].includes(m); A.lights.land.forEach(l => { l.visible = lon; l.material.opacity = 1 - .65 * day; }); A.lights.spot.intensity = lon ? 2.2 * (1.1 - day) : 0;
      // sun and camera
      const sa = Math.max(4, Math.min(62, st.sunAlt)) * D, sd = new T.Vector3(Math.cos(sa) * .6, Math.sin(sa), Math.cos(sa) * .8).normalize(); sun.position.copy(sd).multiplyScalar(220); sun.target.position.set(0, 0, 0); const dfl = m === 'takeoff' ? .22 : (m === 'landing' || m === 'rollout') ? .55 : 0; A.flaps.forEach(f => f.rotation.z += (dfl - f.rotation.z) * Math.min(1, dt * 1.5)); flood.target.position.set(0, gy, 0); flood.position.set(-30, gy + 60, 110);
      if (!drag && !reduce) az += dt * (m === 'takeoff' ? -.022 : .06); const shake = !reduce && alt < 1 && (m === 'takeoff' || m === 'rollout') ? Math.min(1, st.v / 250) * .09 : 0, lag = m === 'takeoff' ? Math.min(p.L * .42, Math.max(0, alt - lagY)) : 0;
      const tall = cam.aspect < 1.15, R = p.L * (tall ? 1.72 : 1.18) * zoom, minY = gy + 1.6; let cy = Math.sin(el) * R - lag + shake * Math.sin(tt * 41) * Math.sin(tt * 17), ch = Math.cos(el) * R; if (!air && cy < minY) cy = minY;
      cam.position.set(Math.cos(az) * ch, cy, Math.sin(az) * ch); if (gate && cam.position.z < W.tz + 30) cam.position.z = W.tz + 30; cam.lookAt(0, tall ? -p.R * .2 : 0, 0); W.mist.position.copy(cam.position).add(cam.getWorldDirection(new T.Vector3()).multiplyScalar(6)); W.dome.position.copy(cam.position); W.puffs.position.set(cam.position.x, gy, cam.position.z); W.puffs.visible = !air; W.sun.position.copy(cam.position).addScaledVector(sd, 8000); if (air) { if ((fc++ % 40) === 0 || code !== shC) { rn.shadowMap.needsUpdate = true; shC = code; } rn.shadowMap.autoUpdate = false; } else rn.shadowMap.autoUpdate = true; rn.render(scene, cam); }
    window.__cam = (a, e) => { az = a; el = e; };
    return { active: () => pts.size > 0, setType, set, resize, frame, model: () => !!(A && A.model), name: () => A ? A.p.name : '', types: TYPES };
  }
  window.Plane3D = { create, TYPES };
})();
