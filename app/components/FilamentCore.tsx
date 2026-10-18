"use client";
import { useEffect, useRef } from "react";

/**
 * Núcleo de filamentos de Umbral — controlado por el usuario.
 * En reposo está quieto; al mover el cursor fluye, se energiza y rota hacia donde
 * va; al hacer clic la energía se abre en una onda de estallidos. Estela de luz
 * tipo Tron siguiendo el cursor. Canvas 2D puro, con limpieza de listeners/RAF.
 * Rellena a su contenedor (que debe ser position:relative).
 */
export default function FilamentCore({ className, coreGlow = 1 }: { className?: string; coreGlow?: number }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const DPR = Math.min(window.devicePixelRatio || 1, 2);
    let W = 0, H = 0, cenX = 0, cenY = 0, R = 260;

    const sprite = (inner: string, mid: string, outer: string) => {
      const s = document.createElement("canvas");
      s.width = s.height = 48;
      const c = s.getContext("2d")!;
      const g = c.createRadialGradient(24, 24, 0, 24, 24, 24);
      g.addColorStop(0, inner);
      g.addColorStop(0.3, mid);
      g.addColorStop(1, outer);
      c.fillStyle = g;
      c.fillRect(0, 0, 48, 48);
      return s;
    };
    const tips = [
      sprite("rgba(255,248,230,1)", "rgba(255,168,66,.95)", "rgba(255,110,40,0)"),
      sprite("rgba(255,255,255,1)", "rgba(171,123,255,.95)", "rgba(140,80,255,0)"),
      sprite("rgba(238,255,246,1)", "rgba(79,227,161,.95)", "rgba(40,200,140,0)"),
      sprite("rgba(255,255,255,1)", "rgba(220,225,255,.85)", "rgba(180,200,255,0)"),
    ];
    const tailRGB = ["255,150,60", "171,123,255", "79,227,161", "210,220,255"];

    type Vec = { x: number; y: number; z: number };
    const basis = (d: Vec) => {
      const up = Math.abs(d.y) > 0.92 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
      let ax = up.y * d.z - up.z * d.y, ay = up.z * d.x - up.x * d.z, az = up.x * d.y - up.y * d.x;
      const la = Math.hypot(ax, ay, az) || 1; ax /= la; ay /= la; az /= la;
      const bx = d.y * az - d.z * ay, by = d.z * ax - d.x * az, bz = d.x * ay - d.y * ax;
      return { ax, ay, az, bx, by, bz };
    };

    const N = window.innerWidth < 720 ? 120 : 185;
    const K = 20;
    type Strand = { d: Vec; b: ReturnType<typeof basis>; phase: number; waves: number; amp: number; len: number; tip: number; lw: number; fl: number };
    const strands: Strand[] = [];
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2, rad = Math.sqrt(Math.max(0, 1 - y * y)), th = i * 2.3999632;
      const d = { x: Math.cos(th) * rad, y, z: Math.sin(th) * rad };
      const rt = Math.random();
      const tip = rt < 0.5 ? 0 : rt < 0.72 ? 1 : rt < 0.88 ? 2 : 3;
      strands.push({ d, b: basis(d), phase: Math.random() * 6.283, waves: 1.3 + Math.random() * 2.3, amp: 0.1 + Math.random() * 0.17, len: 0.6 + Math.random() * 0.45, tip, lw: 0.55 + Math.random() * 0.7, fl: Math.random() * 6.283 });
    }
    const XS = new Float32Array(K), YS = new Float32Array(K);
    const tipX = new Float32Array(N), tipY = new Float32Array(N), tipC = new Int8Array(N);

    type Spark = { a: number; sp: number };
    type Flare = { x: number; y: number; age: number; life: number; cr: string; sp: Spark[] };
    let flares: Flare[] = [];
    const MAXF = 90;
    let waves: { x: number; y: number; age: number; prevR: number }[] = [];
    let trail: { x: number; y: number; age: number }[] = [];
    let clickPulse = 0;
    const makeSparks = (): Spark[] => {
      const n = 4 + ((Math.random() * 4) | 0), a: Spark[] = [];
      for (let i = 0; i < n; i++) a.push({ a: Math.random() * 6.283, sp: 0.6 + Math.random() * 0.9 });
      return a;
    };

    const size = () => {
      const r = cv.getBoundingClientRect();
      W = r.width; H = r.height;
      cv.width = W * DPR; cv.height = H * DPR;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      cenX = W * 0.5; cenY = H * 0.47; R = Math.min(W, H) * 0.35;
    };
    size();

    let tmx = 0, tmy = 0, yaw = 0, pitch = 0, t = 0, vis = true, speed = 0;
    let lastX: number | null = null, lastY: number | null = null, raf = 0;

    const onMove = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      const px = e.clientX - r.left, py = e.clientY - r.top;
      if (lastX !== null) { speed += Math.hypot(px - lastX, py - (lastY as number)); if (speed > 70) speed = 70; }
      lastX = px; lastY = py;
      tmx = (px / Math.max(1, W) - 0.5) * 2;
      tmy = (py / Math.max(1, H) - 0.5) * 2;
      trail.push({ x: px, y: py, age: 0 });
      if (trail.length > 64) trail.shift();
    };
    const onDown = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      if (waves.length < 6) waves.push({ x, y, age: 0, prevR: 0 });
      clickPulse = 1;
      for (let i = 0; i < 7; i++) flares.push({ x, y, age: 0, life: 28 + Math.random() * 22, cr: tailRGB[i % 3], sp: makeSparks() });
    };
    const onResize = () => size();
    const onVis = () => { vis = !document.hidden; if (vis && !reduce) loop(); };

    const frame = () => {
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round"; ctx.lineJoin = "round";

      speed *= 0.9; clickPulse *= 0.9;
      const tYaw = tmx * 1.4, tPitch = -0.1 + tmy * 0.75;
      yaw += (tYaw - yaw) * 0.07; pitch += (tPitch - pitch) * 0.07;
      t += 0.0009 + Math.min(speed * 0.02, 2.2) * 0.004;
      const gLen = 0.8 + Math.min(0.5, speed * 0.006) + clickPulse * 0.34;
      const gAmp = 0.8 + Math.min(0.85, speed * 0.006);
      const cyaw = Math.cos(yaw), syaw = Math.sin(yaw), cpit = Math.cos(pitch), spit = Math.sin(pitch);
      const fov = R * 1.9;

      const pulse = 0.48 + Math.min(0.3, speed * 0.004) + clickPulse * 0.4;
      const core = ctx.createRadialGradient(cenX, cenY, 0, cenX, cenY, R * 0.55);
      core.addColorStop(0, `rgba(255,240,210,${Math.min(1, pulse) * coreGlow})`);
      core.addColorStop(0.28, `rgba(255,150,70,${0.34 * coreGlow})`);
      core.addColorStop(0.6, `rgba(171,123,255,${0.15 * coreGlow})`);
      core.addColorStop(1, "rgba(171,123,255,0)");
      ctx.fillStyle = core; ctx.fillRect(cenX - R * 0.55, cenY - R * 0.55, R * 1.1, R * 1.1);

      for (let i = 0; i < N; i++) {
        const s = strands[i], d = s.d, b = s.b;
        let tipDepth = 0, tipSc = 1;
        for (let k = 0; k < K; k++) {
          const tt = k / (K - 1);
          const rr = tt * R * s.len * gLen;
          const w = tt * 6.283 * s.waves + t + s.phase;
          const wm = s.amp * R * tt * gAmp;
          const cw = Math.cos(w) * wm, sw = Math.sin(w) * wm;
          const MX = d.x * rr + b.ax * cw + b.bx * sw;
          const MY = d.y * rr + b.ay * cw + b.by * sw;
          const MZ = d.z * rr + b.az * cw + b.bz * sw;
          const x1 = MX * cyaw - MZ * syaw, z1 = MX * syaw + MZ * cyaw;
          const y1 = MY * cpit - z1 * spit, z2 = MY * spit + z1 * cpit;
          const sc = fov / (fov + z2);
          XS[k] = cenX + x1 * sc; YS[k] = cenY + y1 * sc;
          if (k === K - 1) { tipDepth = (z2 + R) / (2 * R); tipSc = sc; }
        }
        ctx.beginPath(); ctx.moveTo(XS[0], YS[0]);
        for (let k2 = 1; k2 < K; k2++) ctx.lineTo(XS[k2], YS[k2]);
        ctx.strokeStyle = `rgba(216,214,255,${0.045 + tipDepth * 0.2})`;
        ctx.lineWidth = s.lw * tipSc; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(XS[K - 6], YS[K - 6]);
        for (let k3 = K - 5; k3 < K; k3++) ctx.lineTo(XS[k3], YS[k3]);
        ctx.strokeStyle = `rgba(${tailRGB[s.tip]},${0.14 + tipDepth * 0.5})`;
        ctx.lineWidth = s.lw * tipSc * 1.7; ctx.stroke();
        const flick = 0.78 + 0.22 * Math.sin(t * 5 + s.fl);
        const sz = (4 + tipDepth * 8) * tipSc * flick;
        ctx.globalAlpha = (0.32 + tipDepth * 0.68) * flick;
        ctx.drawImage(tips[s.tip], XS[K - 1] - sz, YS[K - 1] - sz, sz * 2, sz * 2);
        ctx.globalAlpha = 1;
        tipX[i] = XS[K - 1]; tipY[i] = YS[K - 1]; tipC[i] = s.tip;
      }

      const waveMaxR = Math.max(W, H) * 0.95, waveSpeed = waveMaxR / 56;
      for (let wi = waves.length - 1; wi >= 0; wi--) {
        const wv = waves[wi]; wv.age++;
        const Rnow = wv.age * waveSpeed, wp = Rnow / waveMaxR;
        if (wp >= 1) { waves.splice(wi, 1); continue; }
        const wa = 1 - wp;
        ctx.globalAlpha = wa * 0.5; ctx.strokeStyle = `rgba(214,214,255,${wa * 0.5})`;
        ctx.lineWidth = 2.2 * (1 - wp) + 0.4; ctx.beginPath(); ctx.arc(wv.x, wv.y, Rnow, 0, 6.283); ctx.stroke();
        ctx.globalAlpha = 1;
        for (let ti = 0; ti < N; ti++) {
          const dx = tipX[ti] - wv.x, dy = tipY[ti] - wv.y, dd = Math.sqrt(dx * dx + dy * dy);
          if (dd > wv.prevR && dd <= Rnow && flares.length < MAXF) {
            flares.push({ x: tipX[ti], y: tipY[ti], age: 0, life: 30 + Math.random() * 30, cr: tailRGB[tipC[ti]], sp: makeSparks() });
          }
        }
        wv.prevR = Rnow;
      }

      for (let fi = flares.length - 1; fi >= 0; fi--) {
        const f = flares[fi]; f.age++;
        const p = f.age / f.life; if (p >= 1) { flares.splice(fi, 1); continue; }
        const ease = 1 - Math.pow(1 - p, 2.2), a = 1 - p, radF = 3 + ease * 34;
        const gg = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, radF * 1.6);
        gg.addColorStop(0, `rgba(${f.cr},${a * 0.7})`); gg.addColorStop(1, `rgba(${f.cr},0)`);
        ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(f.x, f.y, radF * 1.6, 0, 6.283); ctx.fill();
        ctx.globalAlpha = a * 0.8; ctx.strokeStyle = `rgba(${f.cr},1)`; ctx.lineWidth = 1.3 * (1 - p) + 0.3;
        ctx.beginPath(); ctx.arc(f.x, f.y, radF, 0, 6.283); ctx.stroke();
        for (let si = 0; si < f.sp.length; si++) {
          const spk = f.sp[si];
          const dist = ease * radF * 1.9 * spk.sp, sx = f.x + Math.cos(spk.a) * dist, sy = f.y + Math.sin(spk.a) * dist;
          ctx.globalAlpha = a; ctx.fillStyle = `rgba(${f.cr},1)`; ctx.beginPath(); ctx.arc(sx, sy, 1.5 * (1 - p) + 0.4, 0, 6.283); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      for (let pz2 = 0; pz2 < trail.length; pz2++) trail[pz2].age++;
      while (trail.length && trail[0].age > 46) trail.shift();
      if (trail.length > 1) {
        const passes: [number, string, number][] = [[11, "171,123,255", 0.09], [5, "130,200,255", 0.3], [2, "235,246,255", 0.95]];
        for (let pz = 0; pz < 3; pz++) {
          ctx.lineWidth = passes[pz][0];
          for (let ti2 = 1; ti2 < trail.length; ti2++) {
            const a2 = 1 - trail[ti2].age / 46; if (a2 <= 0) continue;
            ctx.strokeStyle = `rgba(${passes[pz][1]},${a2 * passes[pz][2]})`;
            ctx.beginPath(); ctx.moveTo(trail[ti2 - 1].x, trail[ti2 - 1].y); ctx.lineTo(trail[ti2].x, trail[ti2].y); ctx.stroke();
          }
        }
        const hd = trail[trail.length - 1];
        const hg = ctx.createRadialGradient(hd.x, hd.y, 0, hd.x, hd.y, 15);
        hg.addColorStop(0, "rgba(240,250,255,0.95)"); hg.addColorStop(0.4, "rgba(130,200,255,0.5)"); hg.addColorStop(1, "rgba(130,200,255,0)");
        ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(hd.x, hd.y, 15, 0, 6.283); ctx.fill();
      }

      ctx.globalCompositeOperation = "source-over";
    };
    const loop = () => { if (!vis || reduce) return; frame(); raf = requestAnimationFrame(loop); };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVis);
    frame();
    if (!reduce) loop();

    return () => {
      vis = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <canvas ref={ref} className={className} aria-hidden="true" style={{ display: "block", width: "100%", height: "100%" }} />
  );
}
