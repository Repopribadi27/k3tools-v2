'use client';

import React, { useEffect, useRef } from 'react';
import { useSmoothScroll } from '@/components/providers/smooth-scroll-provider';
import { WA_ACCESS_URL } from '@/lib/access';

/**
 * Landing page publik K3Tools (desain Carbon Graphite terang, disetujui Rizki
 * 15 Des 2026). Markup + CSS ter-scope di bawah `.k3l` agar tidak mengganggu
 * dashboard/palet aplikasi; interaktivitas (tab command center, penjelajah
 * modul, matriks IBPR, reveal, count-up) diikat di useEffect dengan cleanup.
 * Semua CTA "Masuk" memanggil onLogin (routing view di page.tsx), tautan
 * seksi memakai smooth-scroll aplikasi.
 */

const LANDING_CSS = `/* ============ TOKENS ============ */
.k3l{
  --canvas-a:#f2f6f4; --canvas-b:#fbfcfb;
  --ink:#10181f; --ink-2:#2c3a42; --muted:#46584e; --faint:#57695e;
  --card:#ffffff; --card-grey:#edf2ef; --hairline:#dfe8e2; --hairline-2:#cdd9d1;
  --black:#0c1117; --graphite:#0e141a; --graphite-2:#16202a;
  --green:#2FBF71; --green-deep:#0d6e3e;
  --red:#f43f5e; --red-deep:#b80f36; --red-bg:#ffe3e9;
  --orange:#fb923c; --orange-deep:#9a4a08; --orange-bg:#ffead6;
  --amber:#f59e0b; --amber-deep:#8a5205; --amber-bg:#fdf0d3;
  --sky:#38bdf8; --sky-deep:#03608f; --sky-bg:#e0f2fe;
  --green-bg:#ddf3e7;
  --r-card:28px; --r-inner:20px;
  --shadow:0 22px 44px -26px rgba(13,22,18,.20);
  --shadow-soft:0 14px 34px -22px rgba(13,22,18,.16);
  --ease:cubic-bezier(.23,1,.32,1);
  --font-display:var(--font-bricolage),'Bricolage Grotesque','Manrope',-apple-system,'Segoe UI',Roboto,sans-serif;
  --font-body:var(--font-manrope),'Manrope',-apple-system,'Segoe UI',Roboto,'Helvetica Neue',sans-serif;
  --font-mono:var(--font-jetbrains),'JetBrains Mono',ui-monospace,'SF Mono',Menlo,Consolas,monospace;
}.k3l,.k3l *{margin:0;padding:0;box-sizing:border-box}.k3l{
  font-family:var(--font-body); color:var(--ink); font-size:16px; line-height:1.55;
  background:linear-gradient(180deg,var(--canvas-a) 0%,var(--canvas-b) 46%,var(--canvas-a) 100%);
  -webkit-font-smoothing:antialiased; overflow-x:hidden;
}.k3l ::selection{background:#0c1117;color:#fff}.k3l a{color:inherit;text-decoration:none}.k3l button{font-family:inherit;cursor:pointer;border:none;background:none;color:inherit}.k3l img,.k3l svg{display:block}.k3l :focus-visible{outline:2.5px solid var(--green-deep);outline-offset:3px;border-radius:8px}.k3l h1,.k3l h2,.k3l h3,.k3l .display{font-family:var(--font-display);letter-spacing:-.02em;line-height:1.08;font-weight:700}.k3l .mono{font-family:var(--font-mono);font-variant-numeric:tabular-nums}.k3l .num{font-family:var(--font-display);font-weight:700;letter-spacing:-.02em;font-variant-numeric:tabular-nums}/* ============ LAYOUT SHELL ============ */
.k3l .shell{padding:118px 40px 0;max-width:1560px;margin:0 auto}.k3l .section{padding:96px 0 6px;scroll-margin-top:104px}.k3l .section-head{display:flex;justify-content:space-between;align-items:flex-end;gap:36px;margin-bottom:40px;flex-wrap:wrap}.k3l .section-head h2{font-size:clamp(30px,3.4vw,44px);max-width:640px}.k3l .section-head .intro{color:var(--muted);font-size:16.5px;max-width:600px;margin-top:14px}.k3l .section-head .side-note{color:var(--muted);font-size:14.5px;max-width:300px;padding-bottom:6px}.k3l .data-note{font-family:var(--font-mono);font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--faint)}/* ============ FLOATING HEADER PILLS ============ */
.k3l .pill-brand,.k3l .pill-util{
  position:fixed;top:18px;z-index:70;background:var(--black);color:#fff;border-radius:999px;
  box-shadow:0 20px 40px -18px rgba(9,14,18,.5);
  transition:transform .4s var(--ease),box-shadow .4s var(--ease);
}.k3l .pill-brand{left:40px;padding:8px 22px 8px 10px;display:flex;align-items:center;gap:12px}.k3l .pill-brand .pb-lambang{width:44px;height:44px;border-radius:50%;background:#fff;display:grid;place-items:center;flex:none}.k3l .pill-brand .pb-lambang svg{width:36px;height:36px}.k3l .pill-brand .pb-name{font-family:var(--font-display);font-size:20px;font-weight:700;letter-spacing:-.01em}.k3l .pill-util{right:40px;padding:10px;display:flex;align-items:center;gap:4px;transform-origin:top right}.k3l .pill-util .u-link{padding:0 16px;height:44px;display:inline-flex;align-items:center;font-weight:600;font-size:14.5px;color:#c4d2ca;border-radius:999px;transition:color .2s,background .2s}.k3l .pill-util .u-link:hover{color:#fff;background:#1c262f}.k3l .btn-masuk{
  display:inline-flex;align-items:center;gap:10px;height:44px;padding:0 8px 0 20px;
  background:#fff;color:var(--black);border-radius:999px;font-weight:800;font-size:14.5px;
  transition:transform .15s var(--ease),background .2s;
}.k3l .btn-masuk .arr{width:30px;height:30px;border-radius:50%;background:var(--black);color:#fff;display:grid;place-items:center}.k3l .btn-masuk .arr svg{width:14px;height:14px}.k3l .btn-masuk:hover{background:#e9f4ee}.k3l .btn-masuk:active{transform:scale(.97)}.k3l.scrolled .pill-brand,.k3l.scrolled .pill-util{transform:scale(.93);box-shadow:0 26px 48px -18px rgba(9,14,18,.55)}/* ============ BUTTONS / BADGES / SEGMENTED ============ */
.k3l .btn{
  display:inline-flex;align-items:center;gap:12px;height:52px;padding:0 8px 0 24px;border-radius:999px;
  font-weight:800;font-size:15px;transition:transform .15s var(--ease),background .25s,border-color .25s,color .25s;
  white-space:nowrap;
}.k3l .btn .arr{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;flex:none}.k3l .btn .arr svg{width:16px;height:16px}.k3l .btn:active{transform:scale(.97)}.k3l .btn-white{background:#fff;color:var(--black)}.k3l .btn-white .arr{background:var(--black);color:#fff}.k3l .btn-white:hover{background:#e9f4ee}.k3l .btn-black{background:var(--black);color:#fff}.k3l .btn-black .arr{background:#fff;color:var(--black)}.k3l .btn-black:hover{background:#1a242e}.k3l .btn-outline{border:1px solid rgba(255,255,255,.32);color:#fff;padding:0 24px}.k3l .btn-outline:hover{border-color:rgba(255,255,255,.65);background:rgba(255,255,255,.06)}.k3l .btn-outline-dark{border:1px solid var(--hairline-2);color:var(--ink);padding:0 24px;background:transparent}.k3l .btn-outline-dark:hover{border-color:var(--ink)}.k3l .badge{
  display:inline-flex;align-items:center;gap:6px;font-family:var(--font-mono);font-size:11px;font-weight:600;
  letter-spacing:.04em;padding:5px 11px;border-radius:999px;white-space:nowrap;
}.k3l .badge.red{background:var(--red-bg);color:var(--red-deep)}.k3l .badge.orange{background:var(--orange-bg);color:var(--orange-deep)}.k3l .badge.amber{background:var(--amber-bg);color:var(--amber-deep)}.k3l .badge.green{background:var(--green-bg);color:var(--green-deep)}.k3l .badge.sky{background:var(--sky-bg);color:var(--sky-deep)}.k3l .badge.neutral{background:var(--card-grey);color:var(--muted)}.k3l .badge .dot{width:7px;height:7px;border-radius:50%;background:currentColor}.k3l .seg{display:inline-block;max-width:100%;overflow-x:auto;scrollbar-width:none;background:#e7eee9;border-radius:999px;padding:4px}.k3l .seg::-webkit-scrollbar{display:none}.k3l .seg-inner{position:relative;display:inline-flex}.k3l .seg .thumb{position:absolute;top:0;bottom:0;left:0;background:var(--black);border-radius:999px;transition:transform .38s var(--ease),width .38s var(--ease)}.k3l .seg button{
  position:relative;z-index:1;height:44px;padding:0 20px;border-radius:999px;flex:none;
  font-weight:700;font-size:14px;color:#3d4f46;transition:color .25s;white-space:nowrap;
}.k3l .seg button[aria-selected="true"],.k3l .seg button.active{color:#fff}.k3l .seg button:active{transform:scale(.97)}/* ============ CARDS ============ */
.k3l .card{
  background:var(--card);border:1px solid var(--hairline);border-radius:var(--r-card);
  padding:30px;box-shadow:var(--shadow-soft);
  transition:transform .35s var(--ease),border-color .35s,box-shadow .35s;
}.k3l .card:hover{transform:translateY(-3px);border-color:var(--hairline-2);box-shadow:var(--shadow)}.k3l .card-black{background:var(--black);color:#eef3f0;border:1px solid #1d2831;border-radius:var(--r-card);padding:30px;box-shadow:var(--shadow);position:relative;overflow:hidden}.k3l .card-black .muted-d{color:#9db3a8}.k3l .inner-row{
  display:flex;align-items:center;justify-content:space-between;gap:16px;
  background:#f3f7f4;border:1px solid #e6eee8;border-radius:18px;padding:14px 18px;min-height:56px;
}/* ============ HERO ============ */
.k3l .hero{
  position:relative;border-radius:34px;overflow:hidden;color:#fff;
  background:
    radial-gradient(900px 480px at -10% -20%,rgba(10,54,41,.85) 0%,rgba(10,54,41,0) 55%),
    linear-gradient(135deg,#0d151d 0%,var(--graphite) 46%,var(--graphite-2) 100%);
  padding:46px 46px 40px;box-shadow:0 34px 64px -34px rgba(9,16,13,.55);
}.k3l .hero-meta{
  display:inline-flex;align-items:center;gap:10px;min-height:37px;padding:8px 16px;border-radius:999px;white-space:nowrap;
  border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.05);
  font-family:var(--font-mono);font-size:11px;font-weight:600;letter-spacing:.13em;text-transform:uppercase;color:#c9d8d0;
}.k3l .live-dot{width:8px;height:8px;border-radius:50%;background:var(--green);flex:none;box-shadow:0 0 0 0 rgba(47,191,113,.55);animation:k3l-pulse 2.4s infinite}
@keyframes k3l-pulse{0%{box-shadow:0 0 0 0 rgba(47,191,113,.5)}70%{box-shadow:0 0 0 8px rgba(47,191,113,0)}100%{box-shadow:0 0 0 0 rgba(47,191,113,0)}}.k3l .hero-top{display:flex;justify-content:space-between;align-items:flex-end;gap:44px;margin-top:30px;flex-wrap:wrap}.k3l .hero h1{font-size:clamp(36px,4.4vw,58px);max-width:680px}.k3l .hero h1 .line{display:block}.k3l .hero .sub{color:#b7c7be;font-size:16.5px;max-width:560px;margin-top:20px}.k3l .hero-cta{display:flex;flex-direction:column;align-items:flex-end;gap:14px;padding-bottom:4px}.k3l .hero-cta .cta-note{font-size:13px;color:#8fa39a}.k3l .kpi-mosaic{display:grid;grid-template-columns:1.25fr 1fr 1fr 1fr;gap:16px;margin-top:44px}.k3l .kpi{
  background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.09);border-radius:24px;
  padding:22px 24px;min-width:0;
}.k3l .kpi .k-label{font-size:13px;font-weight:600;color:#9db3a8}.k3l .kpi .k-num{font-size:42px;line-height:1.05;margin-top:8px;color:#fff}.k3l .kpi .k-num small{font-size:20px;color:#9db3a8;font-weight:600}.k3l .kpi .k-sub{font-size:13px;color:#8fa39a;margin-top:6px}.k3l .kpi-gauge{display:flex;align-items:center;gap:20px}.k3l .gauge-wrap{position:relative;width:118px;height:118px;flex:none}.k3l .gauge-wrap svg{width:118px;height:118px;transform:rotate(-90deg)}.k3l .gauge-track{fill:none;stroke:rgba(255,255,255,.12);stroke-width:10}.k3l .gauge-val{fill:none;stroke:var(--green);stroke-width:10;stroke-linecap:round;stroke-dasharray:314.16;stroke-dashoffset:314.16;transition:stroke-dashoffset 1.4s var(--ease) .3s}.k3l .gauge-center{position:absolute;inset:0;display:grid;place-items:center;text-align:center}.k3l .gauge-center .g-num{font-family:var(--font-display);font-size:30px;font-weight:700;line-height:1}.k3l .gauge-center .g-lab{font-size:10.5px;color:#9db3a8;font-weight:600;letter-spacing:.06em;text-transform:uppercase;margin-top:3px}.k3l .kpi-black{grid-column:span 4;background:#04070a;border:1px solid rgba(255,255,255,.12);border-radius:24px;padding:22px 24px;position:relative;overflow:hidden}.k3l .kpi-black::after{content:"";position:absolute;inset:0;background:radial-gradient(420px 200px at var(--mx,80%) var(--my,0%),rgba(255,255,255,.07),transparent 60%);opacity:0;transition:opacity .4s;pointer-events:none}.k3l .kpi-black:hover::after{opacity:1}.k3l .siaga-head{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}.k3l .siaga-head .s-title{font-family:var(--font-display);font-size:20px;font-weight:700}.k3l .siaga-list{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:16px}.k3l .siaga-item{display:flex;flex-direction:column;align-items:flex-start;gap:9px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:14px 16px;font-size:13.5px}.k3l .siaga-item .si-name{font-weight:600;color:#e6efe9}.k3l .hero-foot{display:flex;justify-content:space-between;align-items:center;gap:16px;margin-top:20px;flex-wrap:wrap}.k3l .hero-foot .data-note{color:#72857a}

/* entrance */
@keyframes k3l-riseIn{from{opacity:0;transform:translateY(22px);filter:blur(6px)}to{opacity:1;transform:none;filter:none}}.k3l.js .enter{animation:k3l-riseIn .8s var(--ease) both;animation-delay:var(--d,0s)}/* scroll reveal */
.k3l.js .reveal{opacity:0;transform:translateY(20px);transition:opacity .65s var(--ease),transform .65s var(--ease);transition-delay:var(--d,0s)}.k3l.js .reveal.in{opacity:1;transform:none}/* ============ PROBLEM STRIP ============ */
.k3l .problem-grid{display:grid;grid-template-columns:1.15fr 1fr 1fr;gap:22px}.k3l .problem-card{display:flex;flex-direction:column;gap:0}.k3l .problem-card .p-num{font-family:var(--font-mono);font-size:12px;font-weight:700;color:var(--faint);letter-spacing:.1em}.k3l .problem-card h3{font-size:23px;margin-top:16px;max-width:340px}.k3l .problem-card p{color:var(--muted);font-size:15px;margin-top:12px}.k3l .problem-card .p-foot{margin-top:auto;padding-top:22px;font-size:13.5px;font-weight:700;color:var(--ink-2);display:flex;align-items:center;gap:8px}.k3l .problem-card .p-foot .tick{width:20px;height:20px;border-radius:50%;background:var(--green-bg);color:var(--green-deep);display:grid;place-items:center;flex:none}.k3l .problem-card .p-foot .tick svg{width:11px;height:11px}/* ============ COMMAND CENTER ============ */
.k3l .cc-card{padding:34px}.k3l .cc-head{display:flex;justify-content:space-between;align-items:center;gap:24px;flex-wrap:wrap;margin-bottom:28px}.k3l .cc-head .cc-title{font-family:var(--font-display);font-size:22px;font-weight:700}.k3l .cc-head .cc-sub{color:var(--muted);font-size:14px;margin-top:4px}.k3l .cc-panel{display:none}.k3l .cc-panel.active{display:block;animation:k3l-panelIn .45s var(--ease)}
@keyframes k3l-panelIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}.k3l .cc-grid{display:grid;grid-template-columns:1.7fr 1fr;gap:22px;align-items:stretch}.k3l .cc-visual{background:#f6f9f7;border:1px solid #e6eee8;border-radius:22px;padding:26px;min-width:0}.k3l .cc-visual h4{font-size:14px;font-weight:800;color:var(--ink-2)}.k3l .cc-visual .v-sub{font-size:13px;color:var(--muted);margin-top:3px}.k3l .cc-side{display:flex;flex-direction:column;gap:14px}.k3l .cc-stat{background:#f6f9f7;border:1px solid #e6eee8;border-radius:22px;padding:20px 22px;flex:1}.k3l .cc-stat .cs-num{font-size:34px;line-height:1.05}.k3l .cc-stat .cs-lab{font-size:13px;font-weight:600;color:var(--muted);margin-top:5px}.k3l .cc-stat.dark{background:var(--black);color:#fff;border-color:#1d2831}.k3l .cc-stat.dark .cs-lab{color:#9db3a8}.k3l .bars{display:flex;align-items:flex-end;gap:14px;height:190px;margin-top:26px;padding:0 4px}.k3l .bar-col{flex:1;display:flex;flex-direction:column;align-items:center;gap:10px;height:100%;justify-content:flex-end;min-width:0}.k3l .bar{width:100%;max-width:52px;border-radius:12px 12px 6px 6px;background:#cfe0d5;transform-origin:bottom;transition:transform .9s var(--ease)}.k3l .bar.hot{background:var(--black)}.k3l .bar.mid{background:#7fae93}.k3l.js .bars:not(.grown) .bar{transform:scaleY(0)}.k3l .bar-lab{font-family:var(--font-mono);font-size:10.5px;color:var(--faint);font-weight:600}.k3l .bar-val{font-family:var(--font-mono);font-size:12px;font-weight:700;color:var(--ink-2)}.k3l .pyramid{display:flex;flex-direction:column;align-items:center;gap:8px;margin-top:22px}.k3l .pyr-row{display:flex;align-items:center;gap:16px;width:100%}.k3l .pyr-bar{height:44px;border-radius:14px;display:flex;align-items:center;padding:0 18px;font-weight:800;font-size:15px;color:#fff;min-width:0;transition:width 1s var(--ease)}.k3l .pyr-lab{font-size:13.5px;color:var(--muted);font-weight:600;white-space:nowrap}.k3l .mini-heat{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-top:22px}.k3l .mini-heat .mh{aspect-ratio:1.35;border-radius:12px;display:grid;place-items:center;font-family:var(--font-display);font-weight:700;font-size:17px}.k3l .incident-tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:22px}.k3l .tile{background:#fff;border:1px solid var(--hairline);border-radius:18px;padding:16px;min-width:0}.k3l .tile .t-lab{font-size:11px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:var(--faint)}.k3l .tile .t-num{font-size:30px;margin-top:8px;line-height:1}.k3l .tile .t-sub{font-size:12px;color:var(--muted);margin-top:6px}/* ============ MODULE EXPLORER ============ */
.k3l .mod-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin-top:34px}.k3l .mod-card{
  background:var(--card);border:1px solid var(--hairline);border-radius:24px;padding:24px;text-align:left;width:100%;
  box-shadow:var(--shadow-soft);transition:transform .35s var(--ease),border-color .35s,opacity .3s;
  display:flex;flex-direction:column;min-height:196px;
}.k3l .mod-card:hover{transform:translateY(-3px);border-color:var(--hairline-2)}.k3l .mod-card .m-top{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}.k3l .mod-card .m-idx{font-family:var(--font-mono);font-size:11.5px;font-weight:700;color:var(--faint)}.k3l .mod-card .m-plus{width:30px;height:30px;border-radius:50%;border:1px solid var(--hairline-2);display:grid;place-items:center;color:var(--muted);transition:transform .35s var(--ease),background .3s,color .3s;flex:none}.k3l .mod-card .m-plus svg{width:13px;height:13px}.k3l .mod-card.open .m-plus{transform:rotate(45deg);background:var(--black);color:#fff;border-color:var(--black)}.k3l .mod-card h3{font-size:19.5px;margin-top:14px}.k3l .mod-card .m-fn{color:var(--muted);font-size:14px;margin-top:8px}.k3l .mod-card .m-reg{margin-top:auto;padding-top:16px}.k3l .mod-detail{display:grid;grid-template-rows:0fr;transition:grid-template-rows .45s var(--ease)}.k3l .mod-card.open .mod-detail{grid-template-rows:1fr}.k3l .mod-detail>div{overflow:hidden}.k3l .mod-detail ul{list-style:none;padding-top:16px;display:flex;flex-direction:column;gap:8px}.k3l .mod-detail li{font-size:13.5px;color:var(--ink-2);padding-left:18px;position:relative}.k3l .mod-detail li::before{content:"";position:absolute;left:0;top:8px;width:7px;height:7px;border-radius:2px;background:var(--green)}.k3l .mod-hidden{display:none}.k3l .mod-card{position:relative}.k3l .mod-hit{position:absolute;inset:0;border-radius:24px;z-index:2}.k3l .mod-hit:focus-visible{outline:2.5px solid var(--green-deep);outline-offset:3px}.k3l .mod-body{position:relative;z-index:1;pointer-events:none;display:flex;flex-direction:column;flex:1}/* ============ IBPR MATRIX ============ */
.k3l .matrix-layout{display:grid;grid-template-columns:1.35fr 1fr;gap:26px;align-items:stretch}.k3l .matrix-card{padding:32px}.k3l .matrix-wrap{display:grid;grid-template-columns:26px 1fr;gap:12px;margin-top:8px}.k3l .axis-y{writing-mode:vertical-rl;transform:rotate(180deg);text-align:center;font-family:var(--font-mono);font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:var(--faint)}.k3l .matrix-rows{display:flex;flex-direction:column;gap:8px}.k3l .mrow{display:grid;grid-template-columns:86px repeat(5,1fr);gap:8px;align-items:stretch}.k3l .mrow-lab{display:flex;flex-direction:column;justify-content:center;font-size:12px;font-weight:700;color:var(--ink-2);line-height:1.25;padding-right:4px}.k3l .mrow-lab small{font-family:var(--font-mono);font-size:10.5px;color:var(--faint);font-weight:600}.k3l .mcell{
  border-radius:16px;padding:12px 12px 10px;text-align:left;min-height:76px;position:relative;
  display:flex;flex-direction:column;justify-content:space-between;gap:4px;
  transition:transform .25s var(--ease),box-shadow .25s,opacity .5s var(--ease);
}.k3l .mcell:hover{transform:translateY(-2px)}.k3l .mcell .mc-score{font-family:var(--font-display);font-size:23px;font-weight:700;line-height:1}.k3l .mcell .mc-level{font-size:10px;font-weight:800;letter-spacing:.08em;text-transform:uppercase}.k3l .mcell.lv-rendah{background:#cdeed9;color:#0b4d2a}.k3l .mcell.lv-sedang{background:#fbe3a1;color:#6e4303}.k3l .mcell.lv-tinggi{background:#fdc493;color:#6e2f08}.k3l .mcell.lv-ekstrim{background:#e11d48;color:#fff}.k3l .mcell.selected{box-shadow:0 0 0 2.5px var(--black) inset,0 14px 26px -16px rgba(9,14,18,.4)}.k3l.js .matrix-rows:not(.lit) .mcell{opacity:.25}.k3l .axis-x{display:grid;grid-template-columns:86px repeat(5,1fr);gap:8px;margin-top:10px}.k3l .axis-x span{font-size:11.5px;font-weight:700;color:var(--ink-2);text-align:center;line-height:1.3}.k3l .axis-x span small{display:block;font-family:var(--font-mono);font-size:10px;color:var(--faint);font-weight:600}.k3l .axis-x-title{text-align:center;font-family:var(--font-mono);font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:var(--faint);margin-top:14px}.k3l .matrix-legend{display:flex;gap:10px;flex-wrap:wrap;margin-top:24px}.k3l .matrix-detail{display:flex;flex-direction:column}.k3l .matrix-detail .md-score{font-size:64px;line-height:1}.k3l .matrix-detail h3{font-size:23px;margin-top:18px}.k3l .matrix-detail p{color:var(--muted-d);font-size:15px;margin-top:10px}.k3l .md-controls{margin-top:auto;padding-top:24px}.k3l .md-controls .mdc-title{font-family:var(--font-mono);font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#7e9488;margin-bottom:12px}.k3l .hierarchy{display:flex;flex-direction:column;gap:8px}.k3l .hierarchy li{list-style:none;display:flex;gap:12px;align-items:center;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09);border-radius:14px;padding:11px 15px;font-size:13.5px;color:#dbe7df}.k3l .hierarchy li b{font-family:var(--font-mono);font-size:11px;color:#8fa39a;width:16px;flex:none}/* ============ WORKFLOW ============ */
.k3l .flow-row{display:grid;grid-template-columns:repeat(5,1fr);gap:18px;position:relative}.k3l .flow-row::before{content:"";position:absolute;left:6%;right:6%;top:37px;height:1px;background:var(--hairline-2);z-index:0}.k3l .flow-step{background:var(--card);border:1px solid var(--hairline);border-radius:24px;padding:24px;position:relative;z-index:1;box-shadow:var(--shadow-soft);transition:transform .35s var(--ease),border-color .35s}.k3l .flow-step:hover{transform:translateY(-3px);border-color:var(--hairline-2)}.k3l .flow-step .f-num{width:27px;height:27px;border-radius:50%;background:var(--black);color:#fff;font-family:var(--font-mono);font-size:11.5px;font-weight:700;display:grid;place-items:center}.k3l .flow-step h3{font-size:18.5px;margin-top:16px}.k3l .flow-step p{color:var(--muted);font-size:13.5px;margin-top:8px}.k3l .ba-card{margin-top:22px;display:grid;grid-template-columns:1fr auto 1fr;gap:26px;align-items:center}.k3l .ba-panel{background:#f6f9f7;border:1px solid #e6eee8;border-radius:22px;padding:22px}.k3l .ba-panel .ba-tag{display:flex;justify-content:space-between;align-items:center;gap:12px}.k3l .ba-tag .data-note{white-space:nowrap;flex:none}.k3l .ba-photo{
  margin-top:16px;height:150px;border-radius:16px;position:relative;overflow:hidden;
  background:
    linear-gradient(rgba(16,24,31,.05) 1px,transparent 1px),
    linear-gradient(90deg,rgba(16,24,31,.05) 1px,transparent 1px),
    linear-gradient(140deg,#e8efeb,#d9e4dd);
  background-size:26px 26px,26px 26px,100% 100%;
  display:flex;align-items:flex-end;padding:14px;
}.k3l .ba-photo .bp-cap{font-family:var(--font-mono);font-size:11px;font-weight:600;color:#43534c;background:rgba(255,255,255,.85);padding:5px 10px;border-radius:999px}.k3l .ba-panel h4{font-size:16px;font-weight:800;margin-top:16px}.k3l .ba-panel p{color:var(--muted);font-size:13.5px;margin-top:6px}.k3l .ba-arrow{width:52px;height:52px;border-radius:50%;background:var(--black);color:#fff;display:grid;place-items:center;flex:none}.k3l .ba-arrow svg{width:20px;height:20px}/* ============ RADAR TENGGAT ============ */
.k3l .radar-layout{display:grid;grid-template-columns:1.6fr 1fr;gap:22px;align-items:stretch}.k3l .radar-list{display:flex;flex-direction:column;gap:12px}.k3l .radar-row{display:flex;align-items:center;gap:18px;background:var(--card);border:1px solid var(--hairline);border-radius:20px;padding:18px 22px;box-shadow:var(--shadow-soft);transition:transform .3s var(--ease),border-color .3s}.k3l .radar-row:hover{transform:translateY(-2px);border-color:var(--hairline-2)}.k3l .radar-row .r-date{font-family:var(--font-mono);text-align:center;flex:none;width:52px}.k3l .radar-row .r-date .rd-day{font-family:var(--font-display);font-size:24px;font-weight:700;line-height:1}.k3l .radar-row .r-date .rd-mon{font-size:10.5px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--faint);margin-top:3px}.k3l .radar-row .r-main{flex:1;min-width:0}.k3l .radar-row .r-main h4{font-size:15.5px;font-weight:800}.k3l .radar-row .r-main p{font-size:13px;color:var(--muted);margin-top:2px}.k3l .radar-focus{display:flex;flex-direction:column}.k3l .radar-focus .rf-num{font-size:76px;line-height:1;margin-top:14px}.k3l .radar-focus .rf-num small{font-size:22px;color:#9db3a8}.k3l .radar-focus p{color:var(--muted-d);font-size:14.5px;margin-top:12px}.k3l .radar-focus .btn{margin-top:auto;align-self:flex-start}/* ============ STATISTIK ============ */
.k3l .stat-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:20px}.k3l .stat-card .s-abbr{font-family:var(--font-mono);font-size:12px;font-weight:700;letter-spacing:.12em;color:var(--faint)}.k3l .stat-card .s-num{font-family:var(--font-mono);font-size:44px;font-weight:700;letter-spacing:-.03em;margin-top:12px;line-height:1}.k3l .stat-card h3{font-size:16.5px;margin-top:14px}.k3l .stat-card p{color:var(--muted);font-size:13.5px;margin-top:7px}.k3l .trend-card{margin-top:22px;display:grid;grid-template-columns:1fr 2.2fr;gap:34px;align-items:center}.k3l .trend-card h3{font-size:21px}.k3l .trend-card p{color:var(--muted);font-size:14.5px;margin-top:10px}.k3l .trend-svg{width:100%;height:auto}.k3l .trend-line{fill:none;stroke:var(--black);stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}.k3l .trend-area{fill:rgba(47,191,113,.13)}.k3l .trend-dot{fill:#fff;stroke:var(--black);stroke-width:2.5}/* ============ REGULASI ============ */
.k3l .reg-layout{display:grid;grid-template-columns:1.5fr 1fr;gap:26px;align-items:start}.k3l .reg-list{border-top:1px solid var(--hairline-2)}.k3l .reg-row{display:flex;justify-content:space-between;align-items:baseline;gap:24px;padding:19px 6px;border-bottom:1px solid var(--hairline);transition:background .25s,padding-left .25s var(--ease)}.k3l .reg-row:hover{background:rgba(255,255,255,.65);padding-left:14px}.k3l .reg-row .rg-name{font-family:var(--font-display);font-size:18.5px;font-weight:600;letter-spacing:-.01em}.k3l .reg-row .rg-desc{color:var(--muted);font-size:13.5px;margin-top:3px;max-width:520px}.k3l .reg-row .rg-tag{flex:none}.k3l .report-card{display:flex;flex-direction:column;gap:0}.k3l .report-card h3{font-size:22px}.k3l .report-card>p{color:var(--muted);font-size:14.5px;margin-top:10px}.k3l .report-rows{display:flex;flex-direction:column;gap:10px;margin-top:22px}/* ============ LAPANGAN / PHONE ============ */
.k3l .field-layout{display:grid;grid-template-columns:1fr 1fr;gap:44px;align-items:center}.k3l .field-points{display:flex;flex-direction:column}.k3l .field-point{display:flex;gap:20px;padding:24px 0;border-bottom:1px solid var(--hairline)}.k3l .field-point:first-child{padding-top:4px}.k3l .field-point:last-child{border-bottom:none}.k3l .field-point .fp-num{font-family:var(--font-mono);font-size:12px;font-weight:700;color:var(--faint);padding-top:5px;flex:none;width:30px}.k3l .field-point h3{font-size:19px}.k3l .field-point p{color:var(--muted);font-size:14.5px;margin-top:7px;max-width:460px}.k3l .phone-stage{position:relative;display:flex;justify-content:center;padding:10px 0}.k3l .phone{
  width:302px;max-width:86vw;border-radius:46px;background:var(--black);padding:11px;
  box-shadow:0 44px 80px -36px rgba(9,16,13,.55);position:relative;z-index:1;
}.k3l .phone-screen{border-radius:37px;overflow:hidden;background:linear-gradient(180deg,#f2f6f4,#fbfcfb);padding:18px 16px 14px;min-height:560px;display:flex;flex-direction:column}.k3l .ph-pill{background:var(--black);color:#fff;border-radius:999px;padding:9px 16px;display:flex;justify-content:space-between;align-items:center}.k3l .ph-pill .ph-t{font-size:10px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#8fa39a}.k3l .ph-pill .ph-n{font-family:var(--font-display);font-size:15px;font-weight:700;line-height:1.1}.k3l .ph-hero{background:linear-gradient(135deg,#0d151d,#16202a);border-radius:24px;color:#fff;padding:18px;margin-top:14px}.k3l .ph-hero .ph-lab{font-size:11.5px;color:#9db3a8;font-weight:600}.k3l .ph-hero .ph-big{font-family:var(--font-display);font-size:30px;font-weight:700;margin-top:5px;line-height:1.1}.k3l .ph-tiles{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}.k3l .ph-tile{background:#fff;border:1px solid var(--hairline);border-radius:18px;padding:14px}.k3l .ph-tile .pt-lab{font-size:10.5px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--faint)}.k3l .ph-tile .pt-num{font-family:var(--font-display);font-size:24px;font-weight:700;margin-top:5px;line-height:1}.k3l .ph-checks{margin-top:14px;display:flex;flex-direction:column;gap:8px}.k3l .ph-check{display:flex;align-items:center;gap:11px;background:#fff;border:1px solid var(--hairline);border-radius:15px;padding:11px 13px;font-size:12.5px;font-weight:600;color:var(--ink-2)}.k3l .ph-check .ck{width:21px;height:21px;border-radius:7px;display:grid;place-items:center;flex:none;background:var(--green-bg);color:var(--green-deep)}.k3l .ph-check .ck svg{width:11px;height:11px}.k3l .ph-check.pending .ck{background:var(--amber-bg);color:var(--amber-deep)}.k3l .ph-check .ph-badge{margin-left:auto}.k3l .ph-nav{margin-top:auto;background:var(--black);border-radius:999px;padding:8px;display:flex;justify-content:space-around}.k3l .ph-nav span{width:42px;height:42px;border-radius:14px;display:grid;place-items:center;color:#8fa39a}.k3l .ph-nav span svg{width:19px;height:19px}.k3l .ph-nav span.on{background:#1f2a33;color:#fff}.k3l .sync-card{
  position:absolute;right:2%;bottom:44px;z-index:2;background:#fff;border:1px solid var(--hairline);
  border-radius:20px;padding:16px 18px;box-shadow:var(--shadow);max-width:230px;
}.k3l .sync-card .sc-top{display:flex;align-items:center;gap:9px;font-weight:800;font-size:13.5px}.k3l .sync-card p{color:var(--muted);font-size:12.5px;margin-top:6px}/* ============ ASISTEN K3 ============ */
.k3l .chat-layout{display:grid;grid-template-columns:1fr 1.25fr;gap:44px;align-items:center}.k3l .chat-card{padding:0;overflow:hidden}.k3l .chat-head{display:flex;align-items:center;gap:14px;padding:20px 26px;border-bottom:1px solid var(--hairline)}.k3l .chat-head .ch-lambang{width:42px;height:42px;border-radius:50%;background:var(--card-grey);display:grid;place-items:center;flex:none}.k3l .chat-head .ch-lambang svg{width:32px;height:32px}.k3l .chat-head h3{font-size:17.5px}.k3l .chat-head .ch-sub{font-size:12.5px;color:var(--muted)}.k3l .chat-head .badge{margin-left:auto}.k3l .chat-body{padding:26px;display:flex;flex-direction:column;gap:16px;background:#f8faf8}.k3l .bubble{max-width:86%;padding:15px 18px;border-radius:20px;font-size:14.5px;line-height:1.6}.k3l .bubble.user{align-self:flex-end;background:var(--black);color:#fff;border-bottom-right-radius:6px}.k3l .bubble.bot{align-self:flex-start;background:#fff;border:1px solid var(--hairline);border-bottom-left-radius:6px;color:var(--ink-2)}.k3l .bubble.bot b{color:var(--ink)}.k3l .bubble .b-ref{display:block;margin-top:10px;font-family:var(--font-mono);font-size:11px;color:var(--faint);letter-spacing:.03em}.k3l .chat-input{display:flex;align-items:center;gap:12px;padding:16px 20px;border-top:1px solid var(--hairline);background:#fff}.k3l .chat-input .ci-field{flex:1;height:48px;border:1px solid var(--hairline-2);border-radius:999px;display:flex;align-items:center;padding:0 20px;color:var(--faint);font-size:14px;min-width:0;white-space:nowrap;overflow:hidden}.k3l .chat-input .ci-send{width:48px;height:48px;border-radius:50%;background:var(--black);color:#fff;display:grid;place-items:center;flex:none}.k3l .chat-input .ci-send svg{width:18px;height:18px}.k3l .chat-note{font-size:13px;color:var(--muted);margin-top:16px}/* ============ KEAMANAN ============ */
.k3l .secure-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:22px}.k3l .secure-card .sc-ic{width:48px;height:48px;border-radius:15px;background:var(--card-grey);display:grid;place-items:center;color:var(--ink)}.k3l .secure-card .sc-ic svg{width:22px;height:22px}.k3l .secure-card h3{font-size:19.5px;margin-top:18px}.k3l .secure-card p{color:var(--muted);font-size:14.5px;margin-top:9px}/* ============ CLOSING CTA + FOOTER ============ */
.k3l .closing{
  margin-top:110px;border-radius:34px;color:#fff;overflow:hidden;position:relative;
  background:
    radial-gradient(820px 420px at 108% -10%,rgba(10,54,41,.85) 0%,rgba(10,54,41,0) 55%),
    linear-gradient(135deg,#0d151d 0%,var(--graphite) 48%,var(--graphite-2) 100%);
  padding:56px 52px;box-shadow:0 34px 64px -34px rgba(9,16,13,.55);
}.k3l .closing-row{display:flex;justify-content:space-between;align-items:flex-end;gap:44px;flex-wrap:wrap}.k3l .closing h2{font-size:clamp(32px,4vw,50px);max-width:620px}.k3l .closing .c-sub{color:#b7c7be;font-size:16px;max-width:540px;margin-top:18px}.k3l .closing-cta{display:flex;flex-direction:column;align-items:flex-end;gap:14px}.k3l .closing-cta .cta-note{font-size:13px;color:#8fa39a}.k3l footer{margin-top:64px;border-top:1px solid var(--hairline-2);padding:38px 4px 112px}.k3l .cc-grid>*,.k3l .matrix-layout>*,.k3l .radar-layout>*,.k3l .reg-layout>*,.k3l .field-layout>*,.k3l .chat-layout>*,.k3l .trend-card>*{min-width:0}.k3l .foot-row{display:flex;justify-content:space-between;align-items:center;gap:28px;flex-wrap:wrap}.k3l .foot-brand{display:flex;align-items:center;gap:14px}.k3l .foot-brand .fb-lambang{width:44px;height:44px;border-radius:50%;background:#fff;border:1px solid var(--hairline);display:grid;place-items:center}.k3l .foot-brand .fb-lambang svg{width:34px;height:34px}.k3l .foot-brand .fb-name{font-family:var(--font-display);font-size:19px;font-weight:700;line-height:1.1}.k3l .foot-brand .fb-tag{font-size:12.5px;color:var(--muted)}.k3l .foot-links{display:flex;gap:6px;flex-wrap:wrap}.k3l .foot-links a{padding:10px 14px;border-radius:999px;font-weight:600;font-size:14px;color:var(--muted);transition:color .2s,background .2s}.k3l .foot-links a:hover{color:var(--ink);background:#e9f0eb}.k3l .foot-base{display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap;margin-top:30px;padding-top:22px;border-top:1px solid var(--hairline);font-size:13px;color:var(--faint)}/* ============ FAB + BOTTOM NAV ============ */
.k3l .fab-wa{
  position:fixed;right:26px;bottom:26px;z-index:65;display:inline-flex;align-items:center;gap:11px;
  height:54px;padding:0 22px 0 10px;background:#fff;color:var(--ink);border:1px solid var(--hairline);
  border-radius:999px;font-weight:800;font-size:14.5px;box-shadow:0 22px 42px -16px rgba(9,16,13,.4);
  transition:transform .2s var(--ease),box-shadow .2s;
}.k3l .fab-wa:hover{transform:translateY(-3px);box-shadow:0 28px 48px -16px rgba(9,16,13,.45)}.k3l .fab-wa:active{transform:scale(.97)}.k3l .fab-wa .fw-ic{width:38px;height:38px;border-radius:50%;background:var(--green);color:#fff;display:grid;place-items:center;flex:none}.k3l .fab-wa .fw-ic svg{width:19px;height:19px}.k3l .bottom-nav{
  position:fixed;left:50%;transform:translateX(-50%);bottom:16px;z-index:66;display:none;
  background:var(--black);border-radius:999px;padding:8px;gap:2px;box-shadow:0 24px 44px -16px rgba(9,14,18,.55);
}.k3l .bottom-nav a{width:52px;height:52px;border-radius:17px;display:grid;place-items:center;color:#8fa39a}.k3l .bottom-nav a svg{width:22px;height:22px}.k3l .bottom-nav a.active{background:#1f2a33;color:#fff}

/* ============ RESPONSIVE ============ */
@media (max-width:1240px){.k3l .kpi-mosaic{grid-template-columns:1.3fr 1fr 1fr}.k3l .kpi-black{grid-column:span 3}.k3l .kpi-gauge{flex-direction:column;align-items:flex-start;gap:14px}.k3l .siaga-list{grid-template-columns:1fr 1fr}.k3l .mod-grid{grid-template-columns:repeat(2,1fr)}.k3l .flow-row{grid-template-columns:repeat(3,1fr)}.k3l .flow-row::before{display:none}
}
@media (max-width:720px){.k3l .hero{padding:32px 24px 28px;border-radius:28px}.k3l .hero-top{flex-direction:column;align-items:flex-start;gap:28px}.k3l .hero-cta{align-items:flex-start;width:100%}.k3l .hero-cta .btn{width:100%;justify-content:space-between}.k3l .hero-cta .btn-outline{justify-content:center}.k3l .kpi-mosaic{grid-template-columns:1fr 1fr;gap:12px;margin-top:34px}.k3l .kpi-gauge{grid-column:span 2;flex-direction:row;align-items:center}.k3l .kpi-mosaic .kpi:nth-child(4){grid-column:span 2}.k3l .kpi-black{grid-column:span 2}.k3l .siaga-list{grid-template-columns:1fr}.k3l .kpi .k-num{font-size:34px}.k3l .cc-card,.k3l .matrix-card{padding:24px 20px}.k3l .incident-tiles{grid-template-columns:repeat(2,1fr)}.k3l .mod-grid{grid-template-columns:1fr}.k3l .flow-row{grid-template-columns:1fr}.k3l .ba-card{grid-template-columns:1fr;gap:18px}.k3l .ba-arrow{transform:rotate(90deg);justify-self:center}.k3l .mrow{grid-template-columns:52px repeat(5,1fr);gap:6px}.k3l .axis-x{grid-template-columns:52px repeat(5,1fr);gap:6px}.k3l .mcell{min-height:56px;padding:9px;border-radius:13px;justify-content:center;min-width:0}.k3l .mcell .mc-score{font-size:18px}.k3l .mcell .mc-level{display:none}.k3l .mrow-lab{font-size:10.5px}.k3l .axis-x span{font-size:10px}.k3l .closing{padding:40px 26px;margin-top:80px}.k3l .closing-row{flex-direction:column;align-items:flex-start;gap:30px}.k3l .closing-cta{align-items:flex-start;width:100%}.k3l .closing-cta .btn{width:100%;justify-content:space-between}.k3l .closing-cta .btn-outline{justify-content:center}.k3l .pill-brand{padding:6px 16px 6px 8px}.k3l .pill-brand .pb-lambang{width:36px;height:36px}.k3l .pill-brand .pb-lambang svg{width:29px;height:29px}.k3l .pill-brand .pb-name{font-size:17px}.k3l .bubble{max-width:94%}.k3l .stat-card .s-num{font-size:36px}.k3l .radar-row{padding:16px}.k3l .sync-card{position:static;margin:18px auto 0;max-width:300px}.k3l .phone-stage{flex-direction:column;align-items:center}
}
@media (max-width:480px){.k3l .ba-card{padding:20px}.k3l .ba-panel{padding:16px}.k3l .ba-tag{flex-wrap:wrap;row-gap:8px}.k3l .chat-head{padding:16px 18px;flex-wrap:wrap;row-gap:10px}.k3l .chat-head .badge{margin-left:0}.k3l .matrix-card{padding:22px 16px}.k3l .matrix-wrap{grid-template-columns:18px 1fr;gap:8px}.k3l .mrow{grid-template-columns:44px repeat(5,1fr);gap:5px}.k3l .axis-x{grid-template-columns:44px repeat(5,1fr);gap:5px}.k3l .mcell .mc-score{font-size:17px}
}
/* ============ IMPROVE 17 DES: HERO HIDUP, GALERI, STRIP, KALKULATOR ============ */
.k3l{color-scheme:light}
.k3l .hero-stage{position:relative;margin-top:52px;perspective:1500px}
.k3l .hero-stage::before{content:"";position:absolute;inset:8% 12% -6%;background:radial-gradient(closest-side,rgba(47,191,113,.30),transparent);filter:blur(38px);pointer-events:none}
.k3l .hero-float{position:relative;animation:k3l-floaty 7s ease-in-out infinite alternate}
@keyframes k3l-floaty{from{transform:translateY(0)}to{transform:translateY(-9px)}}
.k3l .browser-frame{position:relative;max-width:1070px;margin:0 auto;background:#0a0f14;border:1px solid rgba(255,255,255,.16);border-radius:22px;padding-bottom:10px;box-shadow:0 54px 90px -38px rgba(0,0,0,.75);transform:rotateX(3.5deg) rotateY(-1.6deg);transition:transform .7s var(--ease)}
.k3l .browser-frame:hover{transform:rotateX(0deg) rotateY(0deg)}
.k3l .browser-bar{display:flex;align-items:center;gap:14px;padding:12px 16px}
.k3l .browser-bar .bdots{display:flex;gap:7px;flex:none}
.k3l .browser-bar .bdots i{width:11px;height:11px;border-radius:50%}
.k3l .browser-bar .url-pill{flex:0 1 360px;margin:0 auto;display:flex;align-items:center;justify-content:center;gap:8px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.08);border-radius:999px;padding:6px 16px;font-family:var(--font-mono);font-size:12px;color:#b7c7be;white-space:nowrap;overflow:hidden}
.k3l .browser-bar .url-pill svg{width:12px;height:12px;flex:none;color:var(--green)}
.k3l .browser-bar .btag{flex:none;font-family:var(--font-mono);font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;color:#72857a}
.k3l .browser-frame>img{width:calc(100% - 20px);height:auto;margin:0 10px;border-radius:13px}
.k3l .float-card{position:absolute;z-index:3;display:flex;align-items:center;gap:13px;background:#fff;color:var(--ink);border-radius:18px;padding:14px 17px;box-shadow:0 30px 54px -22px rgba(0,0,0,.55);max-width:282px}
.k3l .float-card .fc-ic{width:42px;height:42px;border-radius:13px;display:grid;place-items:center;flex:none}
.k3l .float-card .fc-ic svg{width:21px;height:21px}
.k3l .float-card .fc-ic.green{background:var(--green-bg);color:var(--green-deep)}
.k3l .float-card .fc-ic.red{background:var(--red-bg);color:var(--red-deep)}
.k3l .float-card b{display:block;font-size:13.5px;line-height:1.3}
.k3l .float-card span{display:block;font-size:12px;color:var(--muted);margin-top:2px;line-height:1.4}
.k3l .fc-qr{left:-6px;top:74px;animation:k3l-floaty 6s ease-in-out infinite alternate}
.k3l .fc-apar{right:-6px;bottom:64px;animation:k3l-floaty 6.8s ease-in-out .8s infinite alternate}
.k3l .ticker{margin-top:40px;border-top:1px solid rgba(255,255,255,.1);padding-top:20px;overflow:hidden;-webkit-mask-image:linear-gradient(90deg,transparent,#000 7%,#000 93%,transparent);mask-image:linear-gradient(90deg,transparent,#000 7%,#000 93%,transparent)}
.k3l .ticker-track{display:flex;width:max-content;animation:k3l-ticker 38s linear infinite}
.k3l .ticker:hover .ticker-track{animation-play-state:paused}
@keyframes k3l-ticker{to{transform:translateX(-50%)}}
.k3l .ticker-set{display:flex;align-items:center;gap:32px;padding-right:32px;white-space:nowrap;font-family:var(--font-mono);font-size:11.5px;font-weight:600;letter-spacing:.13em;text-transform:uppercase;color:#8fa39a}
.k3l .ticker-set i{width:6px;height:6px;border-radius:2px;background:var(--green);flex:none}
.k3l .adv-strip{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-top:26px}
.k3l .adv-item{position:relative;display:flex;align-items:center;gap:16px;background:#fff;border:1px solid var(--hairline);border-radius:22px;padding:20px 22px;box-shadow:var(--shadow-soft);transition:transform .35s var(--ease),border-color .35s,box-shadow .35s;overflow:hidden}
.k3l .adv-item:hover{transform:translateY(-3px);border-color:var(--hairline-2);box-shadow:var(--shadow)}
.k3l .adv-ic{width:48px;height:48px;border-radius:15px;background:var(--black);color:#fff;display:grid;place-items:center;flex:none}
.k3l .adv-ic svg{width:22px;height:22px}
.k3l .adv-num{font-family:var(--font-display);font-size:26px;font-weight:700;letter-spacing:-.02em;line-height:1.1}
.k3l .adv-lab{font-size:13px;color:var(--muted);margin-top:2px;line-height:1.4}
/* garis aksen menyapu saat hover kartu */
.k3l .problem-card,.k3l .stat-card,.k3l .secure-card,.k3l .mod-card,.k3l .flow-step{position:relative;overflow:hidden}
.k3l .problem-card::before,.k3l .stat-card::before,.k3l .secure-card::before,.k3l .mod-card::before,.k3l .flow-step::before,.k3l .adv-item::before{content:"";position:absolute;top:0;left:24px;right:24px;height:3px;border-radius:0 0 5px 5px;background:linear-gradient(90deg,var(--green),rgba(47,191,113,0));transform:scaleX(0);transform-origin:left;transition:transform .5s var(--ease);z-index:3}
.k3l .problem-card:hover::before,.k3l .stat-card:hover::before,.k3l .secure-card:hover::before,.k3l .mod-card:hover::before,.k3l .flow-step:hover::before,.k3l .adv-item:hover::before{transform:scaleX(1)}
/* ikon kartu */
.k3l .p-head,.k3l .f-top{display:flex;justify-content:space-between;align-items:center;gap:14px}
.k3l .p-ic,.k3l .s-ic{width:46px;height:46px;border-radius:14px;background:var(--card-grey);display:grid;place-items:center;color:var(--ink);flex:none}
.k3l .p-ic svg,.k3l .s-ic svg{width:22px;height:22px}
.k3l .f-ic{width:40px;height:40px;border-radius:12px;background:var(--card-grey);display:grid;place-items:center;color:var(--ink);flex:none}
.k3l .f-ic svg{width:20px;height:20px}
.k3l .s-head{display:flex;justify-content:space-between;align-items:flex-start;gap:14px}
.k3l .mod-card .m-left{display:flex;align-items:center;gap:13px;min-width:0}
.k3l .mod-card .m-ic{width:42px;height:42px;border-radius:13px;background:var(--card-grey);display:grid;place-items:center;color:var(--ink);flex:none;transition:background .3s,color .3s}
.k3l .mod-card .m-ic svg{width:21px;height:21px}
.k3l .mod-card:hover .m-ic,.k3l .mod-card.open .m-ic{background:var(--black);color:#fff}
/* galeri layar asli */
.k3l .gal-card{padding:28px}
.k3l .gal-head{display:flex;justify-content:space-between;align-items:center;gap:20px;flex-wrap:wrap;margin-bottom:22px}
.k3l .gal-head .gh-title{font-family:var(--font-display);font-size:22px;font-weight:700}
.k3l .gal-head .gh-sub{color:var(--muted);font-size:14px;margin-top:4px}
.k3l .gal-theme{display:inline-flex;background:#e7eee9;border-radius:999px;padding:4px;flex:none}
.k3l .gal-theme button{height:44px;padding:0 20px;border-radius:999px;font-weight:700;font-size:14px;color:#3d4f46;transition:background .25s,color .25s}
.k3l .gal-theme button.on{background:var(--black);color:#fff}
.k3l .gal-theme button:active{transform:scale(.97)}
.k3l .gal-stage{position:relative;border-radius:20px;overflow:hidden;border:1px solid var(--hairline);background:#0a0f14}
.k3l .gal-stage img{width:100%;height:auto;transition:opacity .35s var(--ease),transform .6s var(--ease)}
.k3l .gal-stage img.swap{opacity:0;transform:scale(1.012)}
.k3l .gal-progress{position:absolute;left:0;bottom:0;height:4px;width:0;background:var(--green);z-index:4}
.k3l .gal-progress.running{width:100%;transition:width 4.5s linear}
.k3l .gal-nav{position:absolute;top:50%;transform:translateY(-50%);z-index:5;width:48px;height:48px;border-radius:50%;background:rgba(255,255,255,.94);color:var(--black);display:grid;place-items:center;box-shadow:0 16px 32px -14px rgba(9,16,13,.5);transition:transform .2s var(--ease),background .2s}
.k3l .gal-nav svg{width:19px;height:19px}
.k3l .gal-nav:hover{background:#fff;transform:translateY(-50%) scale(1.06)}
.k3l .gal-nav:active{transform:translateY(-50%) scale(.95)}
.k3l .gal-prev{left:16px}.k3l .gal-next{right:16px}
.k3l .gal-count{position:absolute;right:16px;top:16px;z-index:5;background:rgba(5,10,8,.72);color:#fff;font-family:var(--font-mono);font-size:12px;font-weight:700;padding:7px 13px;border-radius:999px}
.k3l .gal-caption{display:flex;justify-content:space-between;gap:30px;flex-wrap:wrap;margin-top:24px}
.k3l .gal-caption h3{font-size:23px}
.k3l .gal-caption .gc-desc{color:var(--muted);font-size:15px;margin-top:9px;max-width:620px}
.k3l .gal-points{list-style:none;display:flex;flex-direction:column;gap:9px;min-width:250px}
.k3l .gal-points li{font-size:13.5px;color:var(--ink-2);padding-left:19px;position:relative;font-weight:600}
.k3l .gal-points li::before{content:"";position:absolute;left:0;top:7px;width:8px;height:8px;border-radius:2.5px;background:var(--green)}
.k3l .gal-thumbs{display:grid;grid-template-columns:repeat(8,1fr);gap:10px;margin-top:24px}
.k3l .gal-thumb{position:relative;border-radius:14px;overflow:hidden;border:2px solid transparent;padding:0;min-height:44px;background:#0a0f14;text-align:left;transition:transform .3s var(--ease),border-color .3s}
.k3l .gal-thumb img{width:100%;height:66px;object-fit:cover;object-position:top center;opacity:.72;transition:opacity .3s}
.k3l .gal-thumb span{position:absolute;left:0;right:0;bottom:0;font-size:10.5px;font-weight:700;color:#fff;background:linear-gradient(transparent,rgba(5,10,8,.88));padding:16px 7px 5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.k3l .gal-thumb:hover{transform:translateY(-3px)}
.k3l .gal-thumb:hover img{opacity:1}
.k3l .gal-thumb[aria-selected="true"]{border-color:var(--green-deep)}
.k3l .gal-thumb[aria-selected="true"] img{opacity:1}
/* blok mobile dua HP asli */
.k3l .mobile-duo{position:relative;margin-top:26px;display:grid;grid-template-columns:1fr 1.15fr;gap:36px;align-items:center;background:linear-gradient(135deg,#0d151d,#16202a);color:#fff;border-radius:28px;padding:44px;overflow:hidden;box-shadow:var(--shadow)}
.k3l .mobile-duo::before{content:"";position:absolute;inset:auto -10% -55% 40%;height:340px;background:radial-gradient(closest-side,rgba(47,191,113,.32),transparent);filter:blur(30px);pointer-events:none}
.k3l .mobile-duo h3{font-size:clamp(24px,2.6vw,32px);max-width:420px;position:relative}
.k3l .mobile-duo .md-sub{color:#b7c7be;font-size:15px;margin-top:14px;max-width:440px;position:relative}
.k3l .duo-points{list-style:none;margin-top:22px;display:flex;flex-direction:column;gap:11px;position:relative}
.k3l .duo-points li{display:flex;gap:11px;align-items:center;font-size:14px;font-weight:600;color:#dbe7df}
.k3l .duo-points .tick{width:22px;height:22px;border-radius:50%;background:rgba(47,191,113,.18);color:var(--green);display:grid;place-items:center;flex:none}
.k3l .duo-points .tick svg{width:11px;height:11px}
.k3l .duo-phones{position:relative;display:flex;justify-content:center;align-items:flex-start}
.k3l .duo-phone{width:216px;max-width:46%;border-radius:37px;background:#05080b;padding:8px;border:1px solid rgba(255,255,255,.18);box-shadow:0 44px 76px -32px rgba(0,0,0,.8);transition:transform .6s var(--ease)}
.k3l .duo-phone img{width:100%;height:auto;border-radius:30px}
.k3l .duo-phone.a{transform:rotate(-4deg) translateY(16px)}
.k3l .duo-phone.b{transform:rotate(3deg);margin-left:-24px;z-index:1}
.k3l .duo-phones:hover .duo-phone.a{transform:rotate(-1.5deg) translateY(8px)}
.k3l .duo-phones:hover .duo-phone.b{transform:rotate(1deg)}
.k3l .duo-cap{position:relative;text-align:center;font-family:var(--font-mono);font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#72857a;margin-top:18px}
/* kalkulator skor risiko mini */
.k3l .calc-card{margin-top:22px;display:grid;grid-template-columns:1.15fr 1fr;gap:38px;align-items:center}
.k3l .calc-card h3{font-size:22px}
.k3l .calc-card .calc-sub{color:var(--muted);font-size:14.5px;margin-top:9px;max-width:540px}
.k3l .calc-row{margin-top:16px}
.k3l .calc-row label{display:flex;justify-content:space-between;align-items:center;gap:16px;font-weight:700;font-size:14px;color:var(--ink-2)}
.k3l .calc-row label output{font-family:var(--font-mono);font-size:12px;font-weight:700;background:var(--card-grey);border-radius:999px;padding:5px 12px;white-space:nowrap}
.k3l .calc-row input[type="range"]{width:100%;height:44px;accent-color:var(--green-deep);cursor:pointer;margin:0}
.k3l .calc-out{background:var(--black);color:#fff;border-radius:22px;padding:28px}
.k3l .calc-scores{display:flex;align-items:center;gap:24px;flex-wrap:wrap}
.k3l .cs-box .cs-lab{font-family:var(--font-mono);font-size:10.5px;font-weight:700;letter-spacing:.13em;text-transform:uppercase;color:#8fa39a}
.k3l .cs-box .cs-val{font-family:var(--font-display);font-size:52px;font-weight:700;line-height:1.05;margin-top:6px}
.k3l .cs-arrow{width:46px;height:46px;border-radius:50%;background:#1c262f;color:#fff;display:grid;place-items:center;flex:none}
.k3l .cs-arrow svg{width:19px;height:19px}
.k3l .calc-out p{color:#9db3a8;font-size:13.5px;margin-top:16px;line-height:1.6}
/* closing hidup */
.k3l .closing .lambang-water{position:absolute;right:-76px;top:-76px;width:350px;height:350px;opacity:.13;animation:k3l-spin 90s linear infinite;pointer-events:none}
@keyframes k3l-spin{to{transform:rotate(360deg)}}
.k3l .closing-row{position:relative;z-index:1}
.k3l .closing-stats{position:relative;z-index:1;display:flex;gap:38px;flex-wrap:wrap;margin-top:38px;padding-top:28px;border-top:1px solid rgba(255,255,255,.12)}
.k3l .closing-stats .cst b{font-family:var(--font-display);font-size:27px;font-weight:700;display:block;line-height:1.1}
.k3l .closing-stats .cst>span{font-size:12.5px;color:#8fa39a;display:block;margin-top:3px}
/* breakpoint menengah yang hilang */
@media (max-width:1100px){
.k3l .shell{padding:112px 26px 0}.k3l .pill-brand{left:26px}.k3l .pill-util{right:26px}
.k3l .matrix-layout{grid-template-columns:1fr}.k3l .adv-strip{grid-template-columns:repeat(2,1fr)}
.k3l .gal-thumbs{grid-template-columns:repeat(4,1fr)}
}
@media (max-width:960px){
.k3l .pill-util .u-link{display:none}
.k3l .cc-grid,.k3l .radar-layout,.k3l .reg-layout,.k3l .field-layout,.k3l .chat-layout,.k3l .trend-card,.k3l .calc-card,.k3l .mobile-duo{grid-template-columns:1fr}
.k3l .problem-grid{grid-template-columns:1fr}.k3l .stat-grid{grid-template-columns:repeat(2,1fr)}
.k3l .secure-grid{grid-template-columns:1fr}.k3l .flow-row{grid-template-columns:repeat(2,1fr)}
.k3l .kpi-mosaic{grid-template-columns:1fr 1fr}.k3l .kpi-gauge{grid-column:span 2;flex-direction:row;align-items:center}
.k3l .kpi-black{grid-column:span 2}.k3l .float-card{max-width:252px}.k3l .fc-qr{left:0}.k3l .fc-apar{right:0}
.k3l .mobile-duo{padding:36px 30px}
}
@media (max-width:720px){
.k3l .shell{padding:104px 16px 0}.k3l .pill-brand{left:16px}.k3l .pill-util{right:16px}
.k3l .section{padding:72px 0 6px}.k3l .bottom-nav{display:flex}.k3l .fab-wa{display:none}
.k3l .hero-stage{margin-top:38px}.k3l .browser-frame{transform:none;border-radius:18px}
.k3l .browser-bar .btag{display:none}.k3l .browser-bar .url-pill{font-size:11px}
.k3l .hero-float{display:flex;flex-direction:column;gap:12px}
.k3l .float-card{position:static;max-width:none;animation:none}
.k3l .gal-card{padding:20px 16px}.k3l .gal-nav{width:44px;height:44px}.k3l .gal-prev{left:10px}.k3l .gal-next{right:10px}
.k3l .gal-thumb img{height:52px}.k3l .duo-phone{width:176px}.k3l .mobile-duo{padding:30px 22px}
.k3l .closing-stats{gap:22px}.k3l .closing .lambang-water{width:240px;height:240px;right:-60px;top:-60px}
.k3l .stat-grid{grid-template-columns:1fr 1fr;gap:14px}.k3l .card{padding:24px 20px}
}
@media (max-width:480px){
.k3l .adv-strip{gap:12px}.k3l .adv-item{padding:16px;gap:12px}.k3l .adv-ic{width:42px;height:42px;border-radius:13px}
.k3l .adv-num{font-size:21px}.k3l .flow-row{grid-template-columns:1fr}.k3l .gal-thumbs{gap:8px}
.k3l .gal-thumb span{font-size:9.5px}.k3l .duo-phone{width:158px}.k3l .cs-box .cs-val{font-size:42px}
.k3l .bottom-nav a{width:48px;height:48px}
.k3l .kpi-gauge{flex-direction:column;align-items:flex-start;gap:16px}
.k3l .gauge-wrap,.k3l .gauge-wrap svg{width:104px;height:104px}
}
@media (prefers-reduced-motion:reduce){
.k3l .ticker-track,.k3l .hero-float,.k3l .float-card,.k3l .closing .lambang-water{animation:none!important}
.k3l .browser-frame,.k3l .duo-phone.a,.k3l .duo-phone.b{transform:none}
.k3l .gal-progress{display:none}
}

/* ============ REDUCED MOTION ============ */
@media (prefers-reduced-motion:reduce){.k3l,.k3l *,.k3l *::before,.k3l *::after{animation-duration:.001s!important;animation-iteration-count:1!important;transition-duration:.001s!important}.k3l.js .reveal{opacity:1;transform:none}.k3l.js .enter{animation:none}.k3l .live-dot{animation:none}
}`;

const LANDING_HTML = `
<!-- Lambang K3 paten: roda gigi 11 gerigi hijau #2FBF71 + cakram putih + palang hijau -->
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <symbol id="lambang-k3" viewBox="0 0 100 100">
    <path fill="#2FBF71" d="M38.59 11.14 L45.38 9.76 L47.76 1.05 L55.03 1.26 L56.91 10.09 L61.41 11.14 L67.87 13.66 L74.58 7.61 L80.58 11.72 L77.39 20.16 L80.61 23.48 L84.68 29.09 L93.60 27.63 L96.43 34.33 L89.17 39.70 L90.09 44.24 L90.48 51.16 L98.77 54.75 L97.53 61.91 L88.52 62.52 L86.84 66.82 L83.43 72.86 L88.46 80.36 L83.54 85.72 L75.64 81.35 L71.90 84.07 L65.77 87.31 L65.94 96.34 L58.91 98.18 L54.62 90.24 L50.00 90.50 L43.09 89.91 L38.36 97.60 L31.44 95.35 L32.13 86.34 L28.10 84.07 L22.61 79.84 L14.47 83.75 L9.87 78.12 L15.32 70.91 L13.16 66.82 L10.83 60.30 L1.87 59.18 L1.04 51.96 L9.52 48.84 L9.91 44.24 L11.48 37.48 L4.54 31.70 L7.75 25.18 L16.57 27.14 L19.39 23.48 L24.36 18.65 L21.65 10.03 L27.88 6.28 L34.23 12.69 Z"/>
    <circle cx="50" cy="50" r="29" fill="#ffffff"/>
    <path fill="#2FBF71" d="M43 32h14v11h11v14H57v11H43V57H32V43h11z"/>
  </symbol>
</svg>


<!-- Header publik: brand kiri, utilitas kanan -->
<a class="pill-brand" href="#beranda" aria-label="K3Tools — ke atas">
  <span class="pb-lambang"><svg aria-hidden="true"><use href="#lambang-k3"/></svg></span>
  <span class="pb-name">K3Tools</span>
</a>
<div class="pill-util">
  <a class="u-link" href="#galeri">Galeri</a>
  <a class="u-link" href="#modul">Modul</a>
  <a class="u-link" href="#matriks">Matriks IBPR</a>
  <a class="u-link" href="#alur">Alur</a>
  <a class="btn-masuk" href="#" data-k3l-login="1">Masuk
    <span class="arr"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>
  </a>
</div>

<main class="shell">

  <!-- ============ HERO ============ -->
  <section class="hero" id="beranda" data-name="Beranda">
    <div class="hero-meta enter" style="--d:.05s"><span class="live-dot"></span>Live · 18 Modul HSE · Indonesia</div>
    <div class="hero-top">
      <div>
        <h1>
          <span class="line enter" style="--d:.14s">Keselamatan kerja,</span>
          <span class="line enter" style="--d:.24s">terkelola dengan</span>
          <span class="line enter" style="--d:.34s">presisi operasional.</span>
        </h1>
        <p class="sub enter" style="--d:.46s">K3Tools menyatukan inspeksi, temuan dan tindak lanjut CAPA, register risiko IBPR/HIRADC, izin kerja, APAR, tenggat kepatuhan, sampai statistik kecelakaan dalam satu dasbor — dibangun untuk praktik HSE di Indonesia, mengikuti regulasi Kemnaker.</p>
      </div>
      <div class="hero-cta enter" style="--d:.56s">
        <a class="btn btn-white" href="#" data-k3l-login="1">Masuk ke K3Tools
          <span class="arr"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>
        </a>
        <a class="btn btn-outline" href="#modul">Lihat 18 Modul</a>
        <a class="btn btn-outline" href="__WA_ACCESS_URL__" target="_blank" rel="noopener noreferrer">Minta Akses via WhatsApp</a>
        <span class="cta-note">Akses privat per akun · aktivasi lewat pemilik</span>
      </div>
    </div>


    <div class="hero-stage enter" style="--d:.62s">
      <div class="hero-float">
        <figure class="browser-frame">
          <div class="browser-bar" aria-hidden="true">
            <span class="bdots"><i style="background:#f43f5e"></i><i style="background:#f59e0b"></i><i style="background:#2FBF71"></i></span>
            <span class="url-pill"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>k3tools.my.id</span>
            <span class="btag">Layar asli aplikasi</span>
          </div>
          <img src="/images/landing/01-dashboard-light-1600.webp" srcset="/images/landing/01-dashboard-light-480.webp 480w, /images/landing/01-dashboard-light-1600.webp 1600w" sizes="(max-width:720px) 92vw, 1040px" width="1600" height="1000" fetchpriority="high" alt="Screenshot asli dasbor K3Tools: skor kesiapan K3, kartu siaga kritis, dan ringkasan modul">
        </figure>
        <div class="float-card fc-qr">
          <span class="fc-ic green"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.8"/><path d="M13.5 13.5h3v3h-3zM20.5 13.5v.5M13.5 20.5h.5M17.5 17.5h3v3h-3z"/></svg></span>
          <div><b>Patroli QR — checkpoint selesai</b><span>Gudang B terverifikasi shift pagi · data contoh</span></div>
        </div>
        <div class="float-card fc-apar">
          <span class="fc-ic red"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg></span>
          <div><b>Tenggat APAR — 6 unit isi ulang</b><span>Radar mengingatkan sebelum lewat · data contoh</span></div>
        </div>
      </div>
    </div>

    <div class="kpi-mosaic">
      <div class="kpi kpi-gauge enter" style="--d:.66s">
        <div class="gauge-wrap" role="img" aria-label="Gauge kesiapan K3 87 persen, data contoh">
          <svg viewBox="0 0 118 118">
            <circle class="gauge-track" cx="59" cy="59" r="50"/>
            <circle class="gauge-val" id="gaugeVal" cx="59" cy="59" r="50"/>
          </svg>
          <div class="gauge-center"><div><div class="g-num"><span data-count="87">0</span>%</div><div class="g-lab">Kesiapan</div></div></div>
        </div>
        <div>
          <div class="k-label">Skor Kesiapan K3</div>
          <div class="k-sub">Gabungan inspeksi, CAPA, sarana, dan kepatuhan bulan berjalan.</div>
          <div style="margin-top:12px"><span class="badge green"><span class="dot"></span>Naik 4 poin</span></div>
        </div>
      </div>
      <div class="kpi enter" style="--d:.74s">
        <div class="k-label">Temuan Terbuka</div>
        <div class="k-num"><span data-count="23">0</span></div>
        <div class="k-sub">5 di antaranya melewati tenggat CAPA</div>
      </div>
      <div class="kpi enter" style="--d:.82s">
        <div class="k-label">Hari Tanpa LTI</div>
        <div class="k-num"><span data-count="214">0</span> <small>hari</small></div>
        <div class="k-sub">Sejak insiden hilang waktu kerja terakhir</div>
      </div>
      <div class="kpi enter" style="--d:.9s">
        <div class="k-label">APAR Siap Pakai</div>
        <div class="k-num"><span data-count="96">0</span><small>%</small></div>
        <div class="k-sub">128 dari 133 unit terverifikasi bulan ini</div>
      </div>
      <div class="kpi-black enter" style="--d:.98s" id="siagaCard">
        <div class="siaga-head">
          <div class="s-title">Siaga Kritis &amp; Sarana</div>
          <span class="badge red"><span class="dot"></span>2 perlu tindakan</span>
        </div>
        <div class="siaga-list">
          <div class="siaga-item"><span class="si-name">APAR Gudang B — isi ulang</span><span class="badge red">Lewat 3 hari</span></div>
          <div class="siaga-item"><span class="si-name">Temuan kritis panel MDP-2</span><span class="badge orange">CAPA 2 hari lagi</span></div>
          <div class="siaga-item"><span class="si-name">Riksa uji forklift FL-04</span><span class="badge amber">5 hari lagi</span></div>
          <div class="siaga-item"><span class="si-name">Izin kerja panas aktif</span><span class="badge sky">3 izin berjalan</span></div>
        </div>
      </div>
    </div>

    <div class="ticker" role="img" aria-label="Modul dan regulasi K3Tools: inspeksi, CAPA, IBPR, izin kerja, APAR, statistik, patroli QR, radar tenggat, audit SMK3, dan regulasi Kemnaker">
      <div class="ticker-track"><div class="ticker-set" aria-hidden="true"><span>Inspeksi K3</span><i></i><span>Temuan &amp; CAPA</span><i></i><span>Register IBPR/HIRADC</span><i></i><span>Izin Kerja PTW</span><i></i><span>Register APAR</span><i></i><span>Statistik PER.03</span><i></i><span>Patroli QR</span><i></i><span>Radar Tenggat</span><i></i><span>Audit SMK3</span><i></i><span>UU 1/1970</span><i></i><span>PP 50/2012</span><i></i><span>PER.04/MEN/1980</span><i></i><span>Permenaker 9/2016</span><i></i><span>JDIH Kemnaker</span><i></i></div><div class="ticker-set" aria-hidden="true"><span>Inspeksi K3</span><i></i><span>Temuan &amp; CAPA</span><i></i><span>Register IBPR/HIRADC</span><i></i><span>Izin Kerja PTW</span><i></i><span>Register APAR</span><i></i><span>Statistik PER.03</span><i></i><span>Patroli QR</span><i></i><span>Radar Tenggat</span><i></i><span>Audit SMK3</span><i></i><span>UU 1/1970</span><i></i><span>PP 50/2012</span><i></i><span>PER.04/MEN/1980</span><i></i><span>Permenaker 9/2016</span><i></i><span>JDIH Kemnaker</span><i></i></div></div>
    </div>
    <div class="hero-foot enter" style="--d:1.06s">
      <span class="data-note">Angka di atas adalah data contoh</span>
      <span class="data-note">UU 1/1970 · PP 50/2012 · PER.04/MEN/1980</span>
    </div>
  </section>


  <div class="adv-strip" aria-label="Keunggulan ringkas K3Tools">
    <div class="adv-item reveal" style="--d:0s">
      <span class="adv-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/></svg></span>
      <div><div class="adv-num"><span data-count="18">0</span> modul</div><div class="adv-lab">Satu alur data, dari inspeksi sampai laporan</div></div>
    </div>
    <div class="adv-item reveal" style="--d:.07s">
      <span class="adv-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4a2 2 0 0 1 2-2h13v18H7a2 2 0 0 0-2 2z"/><path d="M5 18a2 2 0 0 1 2-2h13"/></svg></span>
      <div><div class="adv-num"><span data-count="27">0</span> regulasi</div><div class="adv-lab">Regulasi inti K3 terindeks, terhubung JDIH</div></div>
    </div>
    <div class="adv-item reveal" style="--d:.14s">
      <span class="adv-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 3.5V8h-4.5"/></svg></span>
      <div><div class="adv-num">Offline + cloud</div><div class="adv-lab">Cache di perangkat, sinkron saat ada sinyal</div></div>
    </div>
    <div class="adv-item reveal" style="--d:.21s">
      <span class="adv-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 11l5 5 5-5"/><path d="M4 19.5h16"/></svg></span>
      <div><div class="adv-num">Excel &amp; PDF</div><div class="adv-lab">Ekspor dan backup data kapan saja</div></div>
    </div>
  </div>

  <!-- ============ MASALAH ============ -->
  <section class="section" id="masalah" data-name="Masalah Lapangan">
    <div class="section-head reveal">
      <div>
        <h2>Dokumentasi K3 tercecer, risikonya yang menumpuk.</h2>
        <p class="intro">Tiga pola yang paling sering membuat program K3 terlihat jalan di atas kertas, tapi rapuh saat diaudit — dan berbahaya saat insiden benar-benar terjadi.</p>
      </div>
    </div>
    <div class="problem-grid">
      <article class="card problem-card reveal" style="--d:0s">
        <div class="p-head"><div class="p-num">01</div><span class="p-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 21l2-5.6A8.5 8.5 0 1 1 21 11.5z"/><path d="M8.5 10.5h7M8.5 14h4"/></svg></span></div>
        <h3>Temuan berhenti di grup pesan</h3>
        <p>Foto kabel terkelupas terkirim ke grup, lalu tenggelam di antara ratusan chat. Tidak ada penanggung jawab, tidak ada tenggat, tidak ada bukti perbaikan. Temuan yang sama muncul lagi bulan berikutnya.</p>
        <div class="p-foot"><span class="tick"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5 9.5 18 20 6.5"/></svg></span>Di K3Tools: temuan jadi CAPA bertenggat</div>
      </article>
      <article class="card problem-card reveal" style="--d:.08s">
        <div class="p-head"><div class="p-num">02</div><span class="p-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="16" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><circle cx="15.5" cy="15.5" r="3.4"/><path d="M15.5 13.8v1.7l1.2 1"/></svg></span></div>
        <h3>Tenggat sarana terlewat diam-diam</h3>
        <p>Isi ulang APAR, riksa uji pesawat angkat, MCU berkala, masa berlaku SKP — semuanya punya tanggal. Tanpa radar tenggat, yang pertama menyadari keterlambatan biasanya auditor, bukan tim HSE.</p>
        <div class="p-foot"><span class="tick"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5 9.5 18 20 6.5"/></svg></span>Di K3Tools: radar tenggat + pengingat</div>
      </article>
      <article class="card problem-card reveal" style="--d:.16s">
        <div class="p-head"><div class="p-num">03</div><span class="p-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/></svg></span></div>
        <h3>Laporan disusun ulang setiap audit</h3>
        <p>Data tersebar di spreadsheet, kertas checklist, dan ingatan petugas. Menjelang audit SMK3 atau rapat P2K3, tim menyalin ulang semuanya dari nol — dan angka antar-laporan sering tidak sama.</p>
        <div class="p-foot"><span class="tick"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5 9.5 18 20 6.5"/></svg></span>Di K3Tools: laporan PDF sekali klik</div>
      </article>
    </div>
  </section>

  <!-- ============ COMMAND CENTER ============ -->
  <section class="section" id="dasbor" data-name="Command Center">
    <div class="section-head reveal">
      <div>
        <h2>Satu dasbor untuk melihat kondisi K3 hari ini.</h2>
        <p class="intro">Command center merangkum telemetri inspeksi, insiden, piramida Frank Bird, dan peta risiko IBPR — supaya keputusan pagi ini berdasarkan data, bukan perasaan.</p>
      </div>
      <p class="side-note">Coba tab-nya — visual di bawah ini hidup, bukan gambar tempelan. <span class="data-note">Data contoh</span></p>
    </div>

    <div class="card cc-card reveal">
      <div class="cc-head">
        <div>
          <div class="cc-title">Ikhtisar Keselamatan K3</div>
          <div class="cc-sub">Ringkasan operasional · Desember 2026</div>
        </div>
        <div class="seg" role="tablist" aria-label="Tampilan command center" data-seg="cc">
          <div class="seg-inner">
            <span class="thumb"></span>
            <button role="tab" aria-selected="true" data-panel="cc-inspeksi">Inspeksi &amp; Temuan</button>
            <button role="tab" aria-selected="false" data-panel="cc-insiden">Insiden</button>
            <button role="tab" aria-selected="false" data-panel="cc-bird">Frank Bird</button>
            <button role="tab" aria-selected="false" data-panel="cc-heat">Heatmap IBPR</button>
          </div>
        </div>
      </div>

      <!-- Panel: Inspeksi & Temuan -->
      <div class="cc-panel active" id="cc-inspeksi" role="tabpanel">
        <div class="cc-grid">
          <div class="cc-visual">
            <h4>Inspeksi selesai per minggu</h4>
            <p class="v-sub">Checklist umum, APAR, APD, mesin, dan ketinggian — 8 minggu terakhir</p>
            <div class="bars" id="ccBars" role="img" aria-label="Grafik batang inspeksi per minggu: 18, 22, 19, 26, 24, 29, 27, 32">
              <div class="bar-col"><span class="bar-val">18</span><div class="bar" style="height:46%"></div><span class="bar-lab">M1</span></div>
              <div class="bar-col"><span class="bar-val">22</span><div class="bar" style="height:56%"></div><span class="bar-lab">M2</span></div>
              <div class="bar-col"><span class="bar-val">19</span><div class="bar" style="height:48%"></div><span class="bar-lab">M3</span></div>
              <div class="bar-col"><span class="bar-val">26</span><div class="bar mid" style="height:66%"></div><span class="bar-lab">M4</span></div>
              <div class="bar-col"><span class="bar-val">24</span><div class="bar mid" style="height:61%"></div><span class="bar-lab">M5</span></div>
              <div class="bar-col"><span class="bar-val">29</span><div class="bar mid" style="height:74%"></div><span class="bar-lab">M6</span></div>
              <div class="bar-col"><span class="bar-val">27</span><div class="bar" style="height:69%"></div><span class="bar-lab">M7</span></div>
              <div class="bar-col"><span class="bar-val">32</span><div class="bar hot" style="height:82%"></div><span class="bar-lab">M8</span></div>
            </div>
          </div>
          <div class="cc-side">
            <div class="cc-stat"><div class="cs-num num"><span data-count="197">0</span></div><div class="cs-lab">Inspeksi selesai dalam 8 minggu</div></div>
            <div class="cc-stat"><div class="cs-num num"><span data-count="23">0</span></div><div class="cs-lab">Temuan terbuka · 5 melewati tenggat</div></div>
            <div class="cc-stat dark"><div class="cs-num num"><span data-count="6.4" data-dec="1">0,0</span> hari</div><div class="cs-lab">Rata-rata penutupan CAPA bulan ini</div></div>
          </div>
        </div>
      </div>

      <!-- Panel: Insiden -->
      <div class="cc-panel" id="cc-insiden" role="tabpanel">
        <div class="cc-grid">
          <div class="cc-visual">
            <h4>Insiden tercatat tahun berjalan</h4>
            <p class="v-sub">Setiap kejadian masuk register yang sama, dari near miss sampai LTI</p>
            <div class="incident-tiles">
              <div class="tile"><div class="t-lab">Near Miss</div><div class="t-num num"><span data-count="148">0</span></div><div class="t-sub">Dilaporkan pekerja &amp; patroli</div></div>
              <div class="tile"><div class="t-lab">First Aid</div><div class="t-num num"><span data-count="21">0</span></div><div class="t-sub">Perawatan P3K di tempat</div></div>
              <div class="tile"><div class="t-lab">Medical Treatment</div><div class="t-num num"><span data-count="6">0</span></div><div class="t-sub">Dirujuk ke fasilitas kesehatan</div></div>
              <div class="tile"><div class="t-lab">LTI</div><div class="t-num num"><span data-count="1">0</span></div><div class="t-sub">Hilang waktu kerja, 214 hari lalu</div></div>
            </div>
          </div>
          <div class="cc-side">
            <div class="cc-stat dark"><div class="cs-num num"><span data-count="214">0</span> hari</div><div class="cs-lab">Tanpa lost time injury</div></div>
            <div class="cc-stat"><div class="cs-num num"><span data-count="84">0</span>%</div><div class="cs-lab">Near miss ditindaklanjuti &lt; 7 hari</div></div>
          </div>
        </div>
      </div>

      <!-- Panel: Frank Bird -->
      <div class="cc-panel" id="cc-bird" role="tabpanel">
        <div class="cc-grid">
          <div class="cc-visual">
            <h4>Piramida Frank Bird</h4>
            <p class="v-sub">Rasio klasik 1 : 10 : 30 : 600 — kendalikan dasar piramida, puncaknya ikut turun</p>
            <div class="pyramid" role="img" aria-label="Piramida Frank Bird: 1 cedera serius, 10 cedera ringan, 30 kerusakan properti, 600 near miss">
              <div class="pyr-row"><div class="pyr-bar" style="width:16%;background:#e11d48">1</div><span class="pyr-lab">Cedera serius / fatal</span></div>
              <div class="pyr-row"><div class="pyr-bar" style="width:34%;background:#fb923c;color:#431407">10</div><span class="pyr-lab">Cedera ringan</span></div>
              <div class="pyr-row"><div class="pyr-bar" style="width:58%;background:#f5c04e;color:#4a3205">30</div><span class="pyr-lab">Kerusakan properti</span></div>
              <div class="pyr-row"><div class="pyr-bar" style="width:100%;background:#0c1117">600</div><span class="pyr-lab">Near miss / perilaku tidak aman</span></div>
            </div>
          </div>
          <div class="cc-side">
            <div class="cc-stat"><div class="cs-num num"><span data-count="148">0</span></div><div class="cs-lab">Near miss tercatat — dasar piramida Anda</div></div>
            <div class="cc-stat dark"><div class="cs-num num">1 : 148</div><div class="cs-lab">Rasio LTI terhadap near miss saat ini</div></div>
          </div>
        </div>
      </div>

      <!-- Panel: Heatmap IBPR -->
      <div class="cc-panel" id="cc-heat" role="tabpanel">
        <div class="cc-grid">
          <div class="cc-visual">
            <h4>Sebaran register risiko IBPR</h4>
            <p class="v-sub">Jumlah bahaya terdaftar per sel Frekuensi × Keparahan</p>
            <div class="mini-heat" id="miniHeat" role="img" aria-label="Heatmap IBPR 5 kali 5 berisi jumlah bahaya per sel risiko"></div>
          </div>
          <div class="cc-side">
            <div class="cc-stat"><div class="cs-num num"><span data-count="312">0</span></div><div class="cs-lab">Bahaya terdaftar di register IBPR</div></div>
            <div class="cc-stat dark"><div class="cs-num num"><span data-count="9">0</span></div><div class="cs-lab">Risiko ekstrim — pengendalian diprioritaskan</div></div>
          </div>
        </div>
      </div>
    </div>
  </section>


  <!-- ============ GALERI LAYAR ASLI ============ -->
  <section class="section" id="galeri" data-name="Galeri Aplikasi">
    <div class="section-head reveal">
      <div>
        <h2>Lihat layarnya, bukan janji-janjinya.</h2>
        <p class="intro">Delapan layar asli K3Tools — dasbor, register IBPR, statistik, temuan, patroli shift, APAR, regulasi, dan analitik. Ketuk thumbnail untuk berpindah, atau biarkan berjalan sendiri.</p>
      </div>
      <p class="side-note">Screenshot aplikasi asli, tema terang dan gelap. Angka di dalam layar adalah data contoh.</p>
    </div>

    <div class="card gal-card reveal" id="galCard">
      <div class="gal-head">
        <div>
          <div class="gh-title">Galeri Aplikasi</div>
          <div class="gh-sub">Berhenti saat disentuh atau diarahkan kursor · tombol panah keyboard juga bisa</div>
        </div>
        <div class="gal-theme" role="group" aria-label="Tema layar galeri">
          <button type="button" data-gal-theme="light" class="on" aria-pressed="true">Terang</button>
          <button type="button" data-gal-theme="dark" aria-pressed="false">Gelap</button>
        </div>
      </div>
      <div class="gal-stage" id="galStage">
        <img id="galImg" src="/images/landing/01-dashboard-light-1600.webp" srcset="/images/landing/01-dashboard-light-480.webp 480w, /images/landing/01-dashboard-light-1600.webp 1600w" sizes="(max-width:720px) 92vw, 1400px" width="1600" height="1000" loading="lazy" alt="Layar dasbor K3Tools">
        <span class="gal-count" id="galCount">01 / 08</span>
        <button type="button" class="gal-nav gal-prev" id="galPrev" aria-label="Layar sebelumnya"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>
        <button type="button" class="gal-nav gal-next" id="galNext" aria-label="Layar berikutnya"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></button>
        <span class="gal-progress" id="galProgress"></span>
      </div>
      <div class="gal-caption" aria-live="polite">
        <div>
          <h3 id="galTitle">Dashboard Command Center</h3>
          <p class="gc-desc" id="galDesc">Skor kesiapan K3, siaga kritis, dan telemetri inspeksi–insiden terbaca dalam satu layar pembuka.</p>
        </div>
        <ul class="gal-points" id="galPoints"></ul>
      </div>
      <div class="gal-thumbs" id="galThumbs" role="tablist" aria-label="Pilih layar aplikasi"></div>
    </div>

    <div class="mobile-duo reveal">
      <div>
        <h3>Di saku petugas, bukan hanya di meja kantor.</h3>
        <p class="md-sub">Tampilan ponsel yang sama datanya dengan dasbor desktop — dirancang untuk satu tangan, target sentuh besar, dan tetap jalan tanpa sinyal.</p>
        <ul class="duo-points">
          <li><span class="tick"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5 9.5 18 20 6.5"/></svg></span>Bottom nav dalam jangkauan ibu jari</li>
          <li><span class="tick"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5 9.5 18 20 6.5"/></svg></span>Matriks IBPR tetap terbaca di layar kecil</li>
          <li><span class="tick"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5 9.5 18 20 6.5"/></svg></span>Tema terang dan gelap mengikuti perangkat</li>
        </ul>
      </div>
      <div>
        <div class="duo-phones">
          <figure class="duo-phone a"><img src="/images/landing/mobile-01-dashboard-light-hd.webp" width="720" height="1560" loading="lazy" alt="Screenshot ponsel asli dasbor K3Tools tema terang"></figure>
          <figure class="duo-phone b"><img src="/images/landing/mobile-02-ibpr-dark-hd.webp" width="720" height="1560" loading="lazy" alt="Screenshot ponsel asli register IBPR K3Tools tema gelap"></figure>
        </div>
        <p class="duo-cap">Layar ponsel asli · dasbor terang &amp; IBPR gelap</p>
      </div>
    </div>
  </section>

  <!-- ============ 18 MODUL ============ -->
  <section class="section" id="modul" data-name="18 Modul">
    <div class="section-head reveal">
      <div>
        <h2>Delapan belas modul, satu alur data.</h2>
        <p class="intro">Dari checklist shift pagi sampai laporan P2K3 triwulan — setiap modul membaca dan menulis data yang sama, jadi tidak ada lagi salin-tempel antar-spreadsheet.</p>
      </div>
      <div class="seg" role="tablist" aria-label="Filter kelompok modul" data-seg="mod">
        <div class="seg-inner">
          <span class="thumb"></span>
          <button role="tab" aria-selected="true" data-filter="operasional">Operasional</button>
          <button role="tab" aria-selected="false" data-filter="sarana">Sarana &amp; Kepatuhan</button>
          <button role="tab" aria-selected="false" data-filter="sistem">Laporan &amp; Sistem</button>
        </div>
      </div>
    </div>
    <div class="mod-grid" id="modGrid"></div>
    <p class="chat-note reveal">Ketuk kartu modul untuk melihat rincian fungsinya. Kelompok lain bisa dibuka lewat filter di atas.</p>
  </section>

  <!-- ============ MATRIKS IBPR ============ -->
  <section class="section" id="matriks" data-name="Matriks IBPR">
    <div class="section-head reveal">
      <div>
        <h2>Matriks risiko yang bisa disentuh, bukan sekadar ditempel.</h2>
        <p class="intro">Register IBPR/HIRADC memakai matriks 5×5 Frekuensi × Keparahan sesuai kerangka SMK3. Ketuk sel mana pun untuk melihat contoh bahaya dan arah pengendaliannya.</p>
      </div>
      <p class="side-note">Skor = Frekuensi × Keparahan. Level risiko selalu ditulis sebagai teks, tidak hanya warna.</p>
    </div>

    <div class="matrix-layout">
      <div class="card matrix-card reveal">
        <div class="matrix-wrap">
          <div class="axis-y">Frekuensi →</div>
          <div>
            <div class="matrix-rows" id="matrixRows"></div>
            <div class="axis-x" id="axisX"></div>
            <div class="axis-x-title">Keparahan →</div>
          </div>
        </div>
        <div class="matrix-legend" aria-label="Legenda level risiko">
          <span class="badge green">Rendah · skor 1–4</span>
          <span class="badge amber">Sedang · skor 5–9</span>
          <span class="badge orange">Tinggi · skor 10–16</span>
          <span class="badge red">Ekstrim · skor 17–25</span>
        </div>
      </div>

      <div class="card-black matrix-detail reveal" style="--d:.08s" aria-live="polite">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px">
          <div>
            <div class="data-note" style="color:#7e9488" id="mdCell">Frekuensi 4 × Keparahan 3</div>
            <div class="md-score num" id="mdScore">12</div>
          </div>
          <span class="badge orange" id="mdBadge">Risiko Tinggi</span>
        </div>
        <h3 id="mdTitle">Bekerja di ketinggian tanpa anchor point terverifikasi</h3>
        <p id="mdDesc">Pekerjaan di atas 1,8 meter dilakukan rutin, dan titik tambat full body harness belum pernah diuji beban. Satu kegagalan tambat berakibat jatuh dengan cedera berat.</p>
        <div class="md-controls">
          <div class="mdc-title">Arah pengendalian · hierarki PP 50/2012</div>
          <ul class="hierarchy" id="mdControls"></ul>
        </div>
      </div>
    </div>

    <div class="card calc-card reveal">
      <div>
        <h3>Kalkulator skor risiko mini</h3>
        <p class="calc-sub">Geser Frekuensi dan Keparahan — matriks di atas ikut berpindah. Lalu uji seberapa jauh pengendalian yang efektif menurunkan skor sisanya.</p>
        <div class="calc-row">
          <label for="calcF">Frekuensi <output id="calcFVal">4 · Sering</output></label>
          <input type="range" id="calcF" min="1" max="5" step="1" value="4" aria-label="Frekuensi kejadian, 1 sampai 5">
        </div>
        <div class="calc-row">
          <label for="calcK">Keparahan <output id="calcKVal">3 · Berat</output></label>
          <input type="range" id="calcK" min="1" max="5" step="1" value="3" aria-label="Keparahan dampak, 1 sampai 5">
        </div>
        <div class="calc-row">
          <label for="calcE">Efektivitas pengendalian <output id="calcEVal">60%</output></label>
          <input type="range" id="calcE" min="0" max="90" step="10" value="60" aria-label="Efektivitas pengendalian, 0 sampai 90 persen">
        </div>
      </div>
      <div class="calc-out" aria-live="polite">
        <div class="calc-scores">
          <div class="cs-box"><div class="cs-lab">Skor awal</div><div class="cs-val" id="calcScore">12</div><span class="badge orange" id="calcLevel">Risiko Tinggi</span></div>
          <span class="cs-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>
          <div class="cs-box"><div class="cs-lab">Skor sisa</div><div class="cs-val" id="calcResidual">5</div><span class="badge amber" id="calcResLevel">Risiko Sedang</span></div>
        </div>
        <p id="calcNote">Ilustrasi sederhana: skor sisa = skor awal setelah pengendalian. Di register IBPR K3Tools, penilaian akhirnya tetap diverifikasi petugas HSE di lapangan.</p>
      </div>
    </div>
  </section>

  <!-- ============ ALUR KERJA ============ -->
  <section class="section" id="alur" data-name="Alur Kerja">
    <div class="section-head reveal">
      <div>
        <h2>Dari temuan lapangan sampai laporan, tanpa putus di tengah.</h2>
        <p class="intro">Setiap temuan punya pemilik, tenggat, dan bukti perbaikan. Alur yang sama dipakai untuk inspeksi rutin, patroli, maupun audit.</p>
      </div>
    </div>

    <div class="flow-row">
      <article class="flow-step reveal" style="--d:0s">
        <div class="f-top"><div class="f-num">1</div><span class="f-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4.5h6M9 13l2 2 4-4"/></svg></span></div>
        <h3>Inspeksi</h3>
        <p>Checklist terstruktur per area dan sarana, dilengkapi foto bukti langsung dari lapangan.</p>
      </article>
      <article class="flow-step reveal" style="--d:.07s">
        <div class="f-top"><div class="f-num">2</div><span class="f-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4 2.5 20h19z"/><path d="M12 10v4M12 17.5v.5"/></svg></span></div>
        <h3>Temuan</h3>
        <p>Kondisi tidak aman tercatat dengan lokasi, tingkat risiko, dan foto kondisi awal.</p>
      </article>
      <article class="flow-step reveal" style="--d:.14s">
        <div class="f-top"><div class="f-num">3</div><span class="f-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a4.5 4.5 0 0 0-6 6L3 18l3 3 5.7-5.7a4.5 4.5 0 0 0 6-6L14 13l-3-3z"/></svg></span></div>
        <h3>CAPA</h3>
        <p>Tindakan perbaikan dan pencegahan ditetapkan: penanggung jawab, tenggat, dan prioritas.</p>
      </article>
      <article class="flow-step reveal" style="--d:.21s">
        <div class="f-top"><div class="f-num">4</div><span class="f-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/></svg></span></div>
        <h3>Verifikasi</h3>
        <p>Foto sesudah perbaikan dibandingkan dengan kondisi awal sebelum temuan ditutup.</p>
      </article>
      <article class="flow-step reveal" style="--d:.28s">
        <div class="f-top"><div class="f-num">5</div><span class="f-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 13h5M10 17h5"/></svg></span></div>
        <h3>Laporan</h3>
        <p>Rekap temuan, statistik, dan laporan P2K3 terbit dari data yang sama — siap cetak PDF.</p>
      </article>
    </div>

    <div class="card ba-card reveal">
      <div class="ba-panel">
        <div class="ba-tag"><span class="badge red"><span class="dot"></span>Sebelum · Temuan #T-241</span><span class="data-note">12 Des</span></div>
        <div class="ba-photo"><span class="bp-cap">Foto temuan · Panel MDP-2, area utilitas</span></div>
        <h4>Kabel feeder terkelupas di panel MDP-2</h4>
        <p>Isolasi rusak terlihat dari luar panel. Risiko sengatan listrik dan korsleting — CAPA ditetapkan 3 hari, penanggung jawab tim elektrikal.</p>
      </div>
      <div class="ba-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></div>
      <div class="ba-panel">
        <div class="ba-tag"><span class="badge green"><span class="dot"></span>Sesudah · Terverifikasi</span><span class="data-note">14 Des</span></div>
        <div class="ba-photo"><span class="bp-cap">Foto verifikasi · Panel MDP-2, area utilitas</span></div>
        <h4>Kabel diganti, sleeve pelindung terpasang</h4>
        <p>Penggantian selesai dua hari sebelum tenggat. Verifikasi foto dan pengukuran tahanan isolasi tercatat sebelum temuan ditutup.</p>
      </div>
    </div>
  </section>

  <!-- ============ RADAR TENGGAT ============ -->
  <section class="section" id="tenggat" data-name="Radar Tenggat">
    <div class="section-head reveal">
      <div>
        <h2>Tenggat yang mengingatkan sebelum terlambat.</h2>
        <p class="intro">APAR, riksa uji, MCU, rapat P2K3, sampai masa berlaku sertifikat — semuanya dipantau dalam satu radar, diurutkan dari yang paling mendesak.</p>
      </div>
      <p class="side-note"><span class="data-note">Data contoh</span></p>
    </div>

    <div class="radar-layout">
      <div class="radar-list">
        <div class="radar-row reveal" style="--d:0s">
          <div class="r-date"><div class="rd-day">12</div><div class="rd-mon">Des</div></div>
          <div class="r-main"><h4>Isi ulang APAR — Gudang B</h4><p>6 unit powder 6 kg · PER.04/MEN/1980</p></div>
          <span class="badge red">Lewat 3 hari</span>
        </div>
        <div class="radar-row reveal" style="--d:.06s">
          <div class="r-date"><div class="rd-day">20</div><div class="rd-mon">Des</div></div>
          <div class="r-main"><h4>Riksa uji forklift FL-04</h4><p>Pesawat angkat &amp; angkut · surat keterangan layak</p></div>
          <span class="badge orange">5 hari lagi</span>
        </div>
        <div class="radar-row reveal" style="--d:.12s">
          <div class="r-date"><div class="rd-day">27</div><div class="rd-mon">Des</div></div>
          <div class="r-main"><h4>MCU berkala — tim maintenance</h4><p>18 pekerja · pemeriksaan kesehatan berkala</p></div>
          <span class="badge amber">12 hari lagi</span>
        </div>
        <div class="radar-row reveal" style="--d:.18s">
          <div class="r-date"><div class="rd-day">02</div><div class="rd-mon">Jan</div></div>
          <div class="r-main"><h4>Rapat P2K3 triwulan IV</h4><p>Agenda: evaluasi temuan &amp; program kerja 2027</p></div>
          <span class="badge sky">18 hari lagi</span>
        </div>
        <div class="radar-row reveal" style="--d:.24s">
          <div class="r-date"><div class="rd-day">29</div><div class="rd-mon">Jan</div></div>
          <div class="r-main"><h4>Perpanjangan SKP Ahli K3 Umum</h4><p>Lisensi personel K3 · pengajuan 30 hari sebelum habis</p></div>
          <span class="badge neutral">45 hari lagi</span>
        </div>
      </div>

      <div class="card-black radar-focus reveal" style="--d:.1s">
        <span class="badge red"><span class="dot"></span>Paling kritis</span>
        <div class="rf-num num"><span data-count="3">0</span> <small>hari lewat</small></div>
        <h3 style="font-size:21px;margin-top:10px">APAR Gudang B belum diisi ulang</h3>
        <p>Enam unit APAR powder melewati jadwal isi ulang. Selama belum tertangani, area gudang bahan mudah terbakar ini tercatat sebagai risiko terbuka di command center.</p>
        <a class="btn btn-white" href="#" data-k3l-login="1" style="margin-top:26px">Buka Register APAR
          <span class="arr"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>
        </a>
      </div>
    </div>
  </section>

  <!-- ============ STATISTIK PER.03 ============ -->
  <section class="section" id="statistik" data-name="Statistik K3">
    <div class="section-head reveal">
      <div>
        <h2>Statistik kecelakaan sesuai PER.03/MEN/1998.</h2>
        <p class="intro">Indikator frekuensi dan keparahan dihitung otomatis dari register insiden dan jam kerja — format yang sama dengan yang diminta dalam pelaporan resmi.</p>
      </div>
      <p class="side-note"><span class="data-note">Data contoh</span></p>
    </div>

    <div class="stat-grid">
      <article class="card stat-card reveal" style="--d:0s">
        <div class="s-head"><div class="s-abbr">FR · FREQUENCY RATE</div><span class="s-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l3 8 4-16 3 8h4"/></svg></span></div>
        <div class="s-num"><span data-count="1.24" data-dec="2">0,00</span></div>
        <h3>Tingkat kekerapan</h3>
        <p>Jumlah kecelakaan hilang waktu kerja per sejuta jam kerja orang.</p>
      </article>
      <article class="card stat-card reveal" style="--d:.07s">
        <div class="s-head"><div class="s-abbr">SR · SEVERITY RATE</div><span class="s-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7l6 6 4-4 8 8"/><path d="M21 11v6h-6"/></svg></span></div>
        <div class="s-num"><span data-count="8.40" data-dec="2">0,00</span></div>
        <h3>Tingkat keparahan</h3>
        <p>Hari kerja hilang per sejuta jam kerja orang, termasuk beban hari menurut tabel PER.03.</p>
      </article>
      <article class="card stat-card reveal" style="--d:.14s">
        <div class="s-head"><div class="s-abbr">ALTR</div><span class="s-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg></span></div>
        <div class="s-num"><span data-count="0.62" data-dec="2">0,00</span></div>
        <h3>Rata-rata hari hilang</h3>
        <p>Rata-rata hari kerja yang hilang untuk setiap kecelakaan yang terjadi.</p>
      </article>
      <article class="card stat-card reveal" style="--d:.21s">
        <div class="s-head"><div class="s-abbr">SAFE-T SCORE</div><span class="s-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14a8 8 0 1 1 16 0"/><path d="M12 14l4-4"/><circle cx="12" cy="14" r="1.6" fill="currentColor" stroke="none"/></svg></span></div>
        <div class="s-num">−<span data-count="0.84" data-dec="2">0,00</span></div>
        <h3>Perubahan kinerja</h3>
        <p>Perbandingan FR periode ini terhadap periode sebelumnya; negatif berarti membaik.</p>
      </article>
    </div>

    <div class="card trend-card reveal">
      <div>
        <h3>Tren FR 12 bulan terakhir</h3>
        <p>Kurva menurun yang konsisten lebih berarti daripada satu bulan tanpa insiden. K3Tools menampilkan tren ini berdampingan dengan jumlah near miss, supaya penurunan angka tidak dibaca sebagai keberuntungan.</p>
        <div style="margin-top:18px"><span class="badge green"><span class="dot"></span>FR turun 38% dalam setahun</span></div>
      </div>
      <svg class="trend-svg" viewBox="0 0 640 220" role="img" aria-label="Grafik tren Frequency Rate menurun dari 2,0 ke 1,24 selama 12 bulan">
        <g stroke="#e2eae5" stroke-width="1">
          <line x1="40" y1="30" x2="620" y2="30"/><line x1="40" y1="85" x2="620" y2="85"/>
          <line x1="40" y1="140" x2="620" y2="140"/><line x1="40" y1="195" x2="620" y2="195"/>
        </g>
        <path class="trend-area" d="M40 58 L92 66 L145 52 L198 78 L250 88 L303 82 L356 104 L408 112 L461 106 L514 128 L566 138 L620 148 L620 195 L40 195 Z"/>
        <path class="trend-line" id="trendLine" d="M40 58 L92 66 L145 52 L198 78 L250 88 L303 82 L356 104 L408 112 L461 106 L514 128 L566 138 L620 148"/>
        <circle class="trend-dot" cx="40" cy="58" r="5"/>
        <circle class="trend-dot" cx="620" cy="148" r="5"/>
        <g font-family="JetBrains Mono,monospace" font-size="11" fill="#68796f" font-weight="600">
          <text x="40" y="215">Jan</text><text x="303" y="215">Jul</text><text x="596" y="215">Des</text>
          <text x="40" y="44">2,00</text><text x="572" y="134">1,24</text>
        </g>
      </svg>
    </div>
  </section>

  <!-- ============ REGULASI & LAPORAN ============ -->
  <section class="section" id="regulasi" data-name="Regulasi & Laporan">
    <div class="section-head reveal">
      <div>
        <h2>Berpijak pada regulasi, siap untuk audit.</h2>
        <p class="intro">Setiap modul K3Tools dirancang mengikuti peraturan Kemnaker yang berlaku, dan perpustakaan regulasinya terhubung ke JDIH untuk teks resmi terbaru.</p>
      </div>
    </div>

    <div class="reg-layout">
      <div class="reg-list reveal">
        <div class="reg-row">
          <div><div class="rg-name">UU No. 1 Tahun 1970</div><div class="rg-desc">Keselamatan kerja — payung hukum utama seluruh program K3.</div></div>
          <span class="badge neutral rg-tag">Dasar hukum</span>
        </div>
        <div class="reg-row">
          <div><div class="rg-name">PP No. 50 Tahun 2012</div><div class="rg-desc">Penerapan SMK3 — kerangka audit, IBPR, dan hierarki pengendalian.</div></div>
          <span class="badge neutral rg-tag">SMK3</span>
        </div>
        <div class="reg-row">
          <div><div class="rg-name">PER.04/MEN/1980</div><div class="rg-desc">Syarat pemasangan dan pemeliharaan APAR — dasar register dan hitung mundur isi ulang.</div></div>
          <span class="badge neutral rg-tag">APAR</span>
        </div>
        <div class="reg-row">
          <div><div class="rg-name">PER.03/MEN/1998</div><div class="rg-desc">Tata cara pelaporan dan pemeriksaan kecelakaan kerja — dasar statistik FR, SR, dan Safe-T Score.</div></div>
          <span class="badge neutral rg-tag">Statistik</span>
        </div>
        <div class="reg-row">
          <div><div class="rg-name">Permenaker No. 12 Tahun 2015</div><div class="rg-desc">K3 listrik di tempat kerja — acuan inspeksi panel dan izin kerja listrik.</div></div>
          <span class="badge neutral rg-tag">Listrik</span>
        </div>
        <div class="reg-row">
          <div><div class="rg-name">Permenaker No. 9 Tahun 2016</div><div class="rg-desc">K3 pada pekerjaan ketinggian — acuan izin kerja dan pengendalian jatuh.</div></div>
          <span class="badge neutral rg-tag">Ketinggian</span>
        </div>
        <div class="reg-row">
          <div><div class="rg-name">KEP.186/MEN/1999</div><div class="rg-desc">Unit penanggulangan kebakaran di tempat kerja — peran dan kesiapan sarana pemadam.</div></div>
          <span class="badge neutral rg-tag">Kebakaran</span>
        </div>
      </div>

      <div class="card report-card reveal" style="--d:.08s">
        <span class="badge green" style="align-self:flex-start"><span class="dot"></span>27 regulasi inti</span>
        <h3 style="margin-top:18px">Perpustakaan regulasi &amp; laporan siap cetak</h3>
        <p>27 regulasi inti K3 terindeks di dalam aplikasi dengan tautan ke JDIH Kemnaker. Laporan yang biasanya disusun manual kini terbit langsung dari data operasional.</p>
        <div class="report-rows">
          <div class="inner-row"><span style="font-weight:700;font-size:14.5px">Laporan P2K3 triwulan</span><span class="badge neutral">PDF</span></div>
          <div class="inner-row"><span style="font-weight:700;font-size:14.5px">Statistik kecelakaan PER.03</span><span class="badge neutral">PDF</span></div>
          <div class="inner-row"><span style="font-weight:700;font-size:14.5px">Register temuan &amp; CAPA</span><span class="badge neutral">Excel</span></div>
          <div class="inner-row"><span style="font-weight:700;font-size:14.5px">Slip izin kerja (PTW)</span><span class="badge neutral">Cetak</span></div>
          <div class="inner-row"><span style="font-weight:700;font-size:14.5px">Backup seluruh data</span><span class="badge neutral">JSON</span></div>
        </div>
      </div>
    </div>
  </section>

  <!-- ============ LAPANGAN / MOBILE ============ -->
  <section class="section" id="lapangan" data-name="Di Lapangan">
    <div class="section-head reveal">
      <div>
        <h2>Dirancang untuk dipakai sambil berjalan di area kerja.</h2>
        <p class="intro">Inspeksi tidak terjadi di belakang meja. K3Tools tetap cepat di ponsel, tetap bekerja tanpa sinyal, dan foto bukti menempel langsung pada temuannya.</p>
      </div>
    </div>

    <div class="field-layout">
      <div class="field-points reveal">
        <div class="field-point">
          <div class="fp-num">01</div>
          <div>
            <h3>Inspeksi harian 17 titik periksa</h3>
            <p>Shift check terstruktur dalam 5 kelompok — dari APAR dan jalur evakuasi sampai housekeeping — selesai dalam hitungan menit per shift.</p>
          </div>
        </div>
        <div class="field-point">
          <div class="fp-num">02</div>
          <div>
            <h3>Foto bukti langsung dari kamera</h3>
            <p>Foto kondisi awal dan sesudah perbaikan tersimpan pada catatan temuan yang sama, lengkap dengan waktu pengambilan.</p>
          </div>
        </div>
        <div class="field-point">
          <div class="fp-num">03</div>
          <div>
            <h3>Cache offline, sinkron saat ada sinyal</h3>
            <p>Area basement, tangki, atau lapangan jauh dari pemancar bukan alasan data hilang. Catatan tersimpan di perangkat lalu tersinkron otomatis.</p>
          </div>
        </div>
        <div class="field-point">
          <div class="fp-num">04</div>
          <div>
            <h3>Bottom nav satu tangan</h3>
            <p>Navigasi utama berada di jangkauan ibu jari, target sentuh besar untuk tangan bersarung, dan kontras terbaca di bawah matahari.</p>
          </div>
        </div>
      </div>

      <div class="phone-stage reveal" style="--d:.08s">
        <div class="phone" role="img" aria-label="Mockup ponsel menampilkan inspeksi harian K3Tools dengan checklist dan navigasi bawah">
          <div class="phone-screen">
            <div class="ph-pill">
              <div><div class="ph-t">K3Tools</div><div class="ph-n">Inspeksi Harian</div></div>
              <span class="badge green"><span class="dot"></span>Shift pagi</span>
            </div>
            <div class="ph-hero">
              <div class="ph-lab">Titik periksa selesai</div>
              <div class="ph-big">14 <span style="font-size:16px;color:#9db3a8">dari 17 titik</span></div>
            </div>
            <div class="ph-tiles">
              <div class="ph-tile"><div class="pt-lab">Temuan baru</div><div class="pt-num">2</div></div>
              <div class="ph-tile"><div class="pt-lab">Foto bukti</div><div class="pt-num">11</div></div>
            </div>
            <div class="ph-checks">
              <div class="ph-check"><span class="ck"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5 9.5 18 20 6.5"/></svg></span>APAR area produksi<span class="badge green ph-badge">Baik</span></div>
              <div class="ph-check"><span class="ck"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5 9.5 18 20 6.5"/></svg></span>Jalur evakuasi &amp; titik kumpul<span class="badge green ph-badge">Baik</span></div>
              <div class="ph-check pending"><span class="ck"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M12 5v9M12 18.5v.5"/></svg></span>Panel listrik MDP-2<span class="badge amber ph-badge">Temuan</span></div>
              <div class="ph-check"><span class="ck"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5 9.5 18 20 6.5"/></svg></span>Housekeeping gudang<span class="badge green ph-badge">Baik</span></div>
            </div>
            <div class="ph-nav" aria-hidden="true">
              <span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/></svg></span>
              <span class="on"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6h11M9 12h11M9 18h11"/><path d="m3.5 6 1.4 1.4L7.5 4.8M3.5 12l1.4 1.4 2.6-2.6M3.5 18l1.4 1.4 2.6-2.6"/></svg></span>
              <span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/></svg></span>
              <span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/></svg></span>
            </div>
          </div>
        </div>
        <div class="sync-card">
          <div class="sc-top"><span class="live-dot"></span>Tersinkron otomatis</div>
          <p>14 titik periksa dan 11 foto bukti terunggah begitu ponsel kembali mendapat sinyal.</p>
        </div>
      </div>
    </div>
  </section>

  <!-- ============ ASISTEN K3 ============ -->
  <section class="section" id="asisten" data-name="Asisten K3">
    <div class="chat-layout">
      <div class="reveal">
        <h2 style="font-size:clamp(30px,3.4vw,44px)">Tanya regulasi tanpa membuka 27 dokumen.</h2>
        <p style="color:var(--muted);font-size:16.5px;margin-top:16px;max-width:520px">Asisten K3 membantu menjawab pertanyaan regulasi dan menyusun draf HIRADC/JSA dari konteks data Anda — temuan, APAR, izin, dan insiden yang sedang terbuka ikut terbaca.</p>
        <p style="color:var(--muted);font-size:15px;margin-top:14px;max-width:520px">Jawabannya alat bantu kerja, bukan pengganti penilaian Ahli K3 di lapangan. Keputusan akhir tetap pada petugas yang kompeten dan berwenang.</p>
        <a class="btn btn-black" href="#" data-k3l-login="1" style="margin-top:28px">Coba di K3Tools
          <span class="arr"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>
        </a>
      </div>

      <div class="card chat-card reveal" style="--d:.08s">
        <div class="chat-head">
          <span class="ch-lambang"><svg aria-hidden="true"><use href="#lambang-k3"/></svg></span>
          <div>
            <h3>Asisten K3</h3>
            <div class="ch-sub">Tanya jawab regulasi &amp; bantuan HIRADC/JSA</div>
          </div>
          <span class="badge neutral">Contoh percakapan</span>
        </div>
        <div class="chat-body">
          <div class="bubble user">APAR di area pengelasan sebaiknya jenis apa, dan penempatannya bagaimana?</div>
          <div class="bubble bot">
            Untuk area pengelasan dengan risiko kebakaran kelas A dan B, <b>APAR powder (dry chemical)</b> umumnya jadi pilihan utama karena serbaguna dan tidak menghantarkan listrik. Penempatannya: mudah terlihat dan dijangkau, tidak terhalang material, tanda segitiga merah di atasnya, dan jarak tempuh ke APAR terdekat dijaga sesuai kelas risikonya. Jangan lupa pemeriksaan berkala dan pencatatan tagging-nya — di register APAR Anda ada 6 unit Gudang B yang melewati jadwal isi ulang.
            <span class="b-ref">Acuan: PER.04/MEN/1980 · periksa kembali kondisi aktual di lapangan</span>
          </div>
          <div class="bubble user">Sekalian buatkan draf baris HIRADC untuk pekerjaan pengelasan di ketinggian.</div>
          <div class="bubble bot">
            Siap. Drafnya saya susun dengan bahaya percikan api ke area bawah, jatuh dari ketinggian, dan paparan asap las — lengkap dengan penilaian Frekuensi × Keparahan dan pengendalian berjenjang. Anda tinggal meninjau dan menyesuaikan dengan kondisi area sebelum disimpan ke register IBPR.
            <span class="b-ref">Draf masuk register IBPR · perlu peninjauan petugas HSE</span>
          </div>
        </div>
        <div class="chat-input" aria-hidden="true">
          <div class="ci-field">Tulis pertanyaan regulasi atau minta draf JSA…</div>
          <span class="ci-send"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg></span>
        </div>
      </div>
    </div>
    <p class="chat-note reveal">Contoh percakapan di atas bersifat ilustrasi. Asisten K3 tidak memberikan kepastian hukum; untuk keputusan kepatuhan, rujuk teks resmi regulasi di JDIH Kemnaker.</p>
  </section>

  <!-- ============ KEAMANAN ============ -->
  <section class="section" id="keamanan" data-name="Keamanan Data">
    <div class="section-head reveal">
      <div>
        <h2>Data K3 perusahaan Anda, tetap milik Anda.</h2>
        <p class="intro">K3Tools dipakai untuk praktik HSE sehari-hari — bukan etalase. Aksesnya privat, datanya bisa dibawa pergi kapan saja.</p>
      </div>
    </div>
    <div class="secure-grid">
      <article class="card secure-card reveal" style="--d:0s">
        <div class="sc-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="3"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.6" fill="currentColor" stroke="none"/></svg></div>
        <h3>Akses privat per akun</h3>
        <p>Dasbor dan seluruh register hanya bisa dibuka oleh akun yang berwenang. Tidak ada data operasional yang tampil ke publik.</p>
      </article>
      <article class="card secure-card reveal" style="--d:.08s">
        <div class="sc-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 11l5 5 5-5"/><path d="M4 19.5h16"/></svg></div>
        <h3>Ekspor &amp; backup kapan saja</h3>
        <p>Seluruh data bisa diunduh sebagai Excel atau backup JSON. Jika suatu hari berpindah sistem, riwayat K3 Anda ikut serta — tidak terkunci di dalam aplikasi.</p>
      </article>
      <article class="card secure-card reveal" style="--d:.16s">
        <div class="sc-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 3.5V8h-4.5"/></svg></div>
        <h3>Sinkronisasi cloud + cache offline</h3>
        <p>Catatan lapangan tersimpan di perangkat saat tanpa sinyal, lalu tersinkron ke cloud begitu terhubung — satu sumber data untuk seluruh tim.</p>
      </article>
    </div>
  </section>

  <!-- ============ CLOSING CTA ============ -->
  <section class="closing reveal" id="mulai" data-name="Mulai">
    <svg class="lambang-water" aria-hidden="true"><use href="#lambang-k3"/></svg>
    <div class="closing-row">
      <div>
        <h2>Satu dasbor untuk seluruh siklus K3 Anda.</h2>
        <p class="c-sub">Inspeksi pagi, CAPA yang tertutup tepat waktu, tenggat yang tidak lagi terlewat, dan laporan yang terbit dari data yang sama. K3Tools dibangun dan dipakai untuk praktik HSE sehari-hari di Indonesia.</p>
        <div class="closing-stats">
          <div class="cst"><b><span data-count="18">0</span> modul</b><span>operasional sampai laporan</span></div>
          <div class="cst"><b><span data-count="27">0</span> regulasi</b><span>inti K3 terindeks di aplikasi</span></div>
          <div class="cst"><b>Offline + cloud</b><span>tetap jalan tanpa sinyal</span></div>
        </div>
      </div>
      <div class="closing-cta">
        <a class="btn btn-white" href="#" data-k3l-login="1">Masuk ke K3Tools
          <span class="arr"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>
        </a>
        <a class="btn btn-outline" href="#modul">Lihat 18 Modul</a>
        <a class="btn btn-outline" href="__WA_ACCESS_URL__" target="_blank" rel="noopener noreferrer">Minta Akses via WhatsApp</a>
        <span class="cta-note">k3tools.my.id · aktivasi lewat pemilik</span>
      </div>
    </div>
  </section>

  <footer>
    <div class="foot-row">
      <div class="foot-brand">
        <span class="fb-lambang"><svg aria-hidden="true"><use href="#lambang-k3"/></svg></span>
        <div>
          <div class="fb-name">K3Tools</div>
          <div class="fb-tag">Sistem manajemen K3 Indonesia</div>
        </div>
      </div>
      <nav class="foot-links" aria-label="Tautan seksi">
        <a href="#galeri">Galeri</a>
        <a href="#dasbor">Command Center</a>
        <a href="#modul">18 Modul</a>
        <a href="#matriks">Matriks IBPR</a>
        <a href="#alur">Alur Kerja</a>
        <a href="#regulasi">Regulasi</a>
        <a href="#" data-k3l-login="1">Masuk</a>
      </nav>
    </div>
    <div class="foot-base">
      <span>© 2026 K3Tools · k3tools.my.id</span>
      <span>Dibuat untuk praktik K3 di Indonesia.</span>
    </div>
  </footer>
</main>


<a class="fab-wa" href="__WA_ACCESS_URL__" target="_blank" rel="noopener noreferrer" aria-label="Minta akses K3Tools via WhatsApp">
  <span class="fw-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 21l2-5.6A8.5 8.5 0 1 1 21 11.5z"/></svg></span>
  Minta Akses
</a>

<nav class="bottom-nav" aria-label="Navigasi seksi">
  <a href="#beranda" data-spy="beranda" class="active" aria-label="Beranda"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/></svg></a>
  <a href="#dasbor" data-spy="dasbor" aria-label="Command Center"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 14a8 8 0 1 1 16 0"/><path d="M12 14l4-4"/><circle cx="12" cy="14" r="1.6" fill="currentColor" stroke="none"/></svg></a>
  <a href="#modul" data-spy="modul" aria-label="18 Modul"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/></svg></a>
  <a href="#matriks" data-spy="matriks" aria-label="Matriks IBPR"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M3.5 9.2h17M3.5 14.8h17M9.2 3.5v17M14.8 3.5v17"/></svg></a>
  <a href="#tenggat" data-spy="tenggat" aria-label="Radar tenggat"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="16" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg></a>
</nav>
`;

function initLanding(root: HTMLElement): () => void {
  const cleanups: Array<() => void> = [];
  // Elemen landing statis di LANDING_HTML — selalu ada saat init.
  const $ = <T extends HTMLElement = HTMLElement>(s: string): T =>
    root.querySelector<T>(s) as T;
  const $$ = <T extends HTMLElement = HTMLElement>(s: string): T[] =>
    Array.from(root.querySelectorAll<T>(s));

const RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let calcReady = false;

/* ================= DATA MODUL ================= */
const MODULES = [
 {g:"operasional",n:"Dashboard Command Center",f:"Skor kesiapan K3, telemetri inspeksi dan insiden, piramida Frank Bird, heatmap IBPR, dan radar tenggat dalam satu layar.",r:"PP 50/2012",d:["Gauge kesiapan K3 dari gabungan modul","Kartu siaga kritis & sarana yang perlu tindakan","Ringkasan per area dan shift"]},
 {g:"operasional",n:"Inspeksi K3",f:"Checklist terstruktur untuk inspeksi umum, APAR, APD, mesin & peralatan, dan pekerjaan ketinggian.",r:"UU 1/1970",d:["Template checklist per jenis inspeksi","Foto bukti pada setiap poin temuan","Temuan otomatis masuk register CAPA"]},
 {g:"operasional",n:"Inspeksi Harian (Shift Check)",f:"17 titik periksa dalam 5 kelompok untuk patroli awal shift, lengkap dengan foto bukti.",r:"Shift check",d:["Status baik / temuan per titik periksa","Rekap penyelesaian per shift","Temuan langsung tercatat sebagai CAPA"]},
 {g:"operasional",n:"Temuan & Tindak Lanjut (CAPA)",f:"Register temuan dengan tampilan tabel dan kanban, foto before/after, serta deteksi keterlambatan otomatis.",r:"PP 50/2012",d:["Penanggung jawab dan tenggat per temuan","Verifikasi foto sebelum temuan ditutup","Ekspor Excel/CSV untuk tindak lanjut"]},
 {g:"operasional",n:"Kecelakaan & Statistik",f:"Register insiden dari near miss sampai LTI dengan perhitungan FR, SR, ALTR, IR%, dan Safe-T Score otomatis.",r:"PER.03/MEN/1998",d:["Berbasis jam kerja orang yang tercatat","Tren indikator 12 bulan","Format siap untuk pelaporan resmi"]},
 {g:"operasional",n:"Register IBPR / HIRADC",f:"Matriks risiko 5×5 interaktif dengan hierarki pengendalian untuk setiap bahaya yang terdaftar.",r:"PP 50/2012",d:["Skor Frekuensi × Keparahan per bahaya","Risiko sisa setelah pengendalian","Jadwal tinjauan ulang register"]},
 {g:"operasional",n:"Toolbox Meeting & Safety Talk",f:"Jadwal, materi, dan daftar hadir toolbox meeting sebelum pekerjaan dimulai.",r:"TBM harian",d:["Topik disesuaikan area dan pekerjaan","Kehadiran peserta tercatat","Arsip materi untuk audit"]},
 {g:"operasional",n:"Izin Kerja (Permit to Work)",f:"Izin kerja panas, ketinggian, ruang terbatas, listrik, dan penggalian dengan slip siap cetak.",r:"PTW",d:["Persetujuan berjenjang sebelum mulai","Masa berlaku dan penutupan izin terpantau","Lampiran JSA pada setiap izin"]},
 {g:"operasional",n:"Man Power",f:"Kehadiran harian pekerja per area dan shift sebagai dasar perhitungan jam kerja orang.",r:"Jam kerja orang",d:["Rekap per area, shift, dan kontraktor","Dasar perhitungan statistik kecelakaan","Ekspor rekap kehadiran"]},
 {g:"sarana",n:"APD",f:"Stok dan distribusi alat pelindung diri per pekerja, area, dan masa pakainya.",r:"Permenaker 8/2010",d:["Kartu distribusi per pekerja","Pengingat penggantian APD aus","Peringatan stok minimum"]},
 {g:"sarana",n:"Register APAR",f:"Inventaris APAR per lokasi dengan hitung mundur isi ulang dan riwayat pemeriksaan berkala.",r:"PER.04/MEN/1980",d:["Tagging dan tanggal pemeriksaan tercatat","Jenis, kapasitas, dan lokasi per unit","Peringatan sebelum jadwal isi ulang lewat"]},
 {g:"sarana",n:"Kepatuhan Regulasi",f:"Pemantauan riksa uji, MCU, pengukuran lingkungan, SKP/SIO, dan rapat P2K3 dalam satu radar tenggat.",r:"Radar tenggat",d:["Tanggal jatuh tempo semua kewajiban","Dokumen pendukung terlampir","Pengingat sebelum tenggat terlewat"]},
 {g:"sarana",n:"Audit SMK3",f:"Audit internal dan eksternal SMK3 dengan temuan audit yang terhubung langsung ke CAPA.",r:"PP 50/2012",d:["Kriteria penilaian per elemen SMK3","Skor tingkat pemenuhan","Tindak lanjut temuan terpantau"]},
 {g:"sarana",n:"Program Kerja K3",f:"Rencana kerja K3 tahunan dengan target, penanggung jawab, dan pemantauan realisasinya.",r:"PP 50/2012",d:["Target per triwulan","Realisasi dibandingkan rencana","Bahan evaluasi rapat P2K3"]},
 {g:"sistem",n:"Perpustakaan Regulasi",f:"27 regulasi inti K3 terindeks di dalam aplikasi, terhubung ke teks resmi di JDIH Kemnaker.",r:"JDIH Kemnaker",d:["Pencarian regulasi per topik","Tautan ke teks resmi terbaru","Acuan regulasi pada setiap modul"]},
 {g:"sistem",n:"Laporan K3",f:"Laporan siap cetak PDF dan ekspor Excel yang terbit dari data operasional yang sama.",r:"PER.03/MEN/1998",d:["Laporan P2K3 triwulan","Statistik kecelakaan dan register temuan","Slip izin kerja siap cetak"]},
 {g:"sistem",n:"Pengaturan & Sinkronisasi",f:"Sinkronisasi cloud, cache offline untuk area tanpa sinyal, serta backup JSON/Excel milik pengguna.",r:"Data milik Anda",d:["Tetap bekerja tanpa koneksi","Backup dan pemulihan data","Ekspor kapan saja tanpa terkunci"]},
 {g:"sistem",n:"Asisten K3",f:"Panel tanya jawab regulasi dan bantuan menyusun draf HIRADC/JSA dari konteks data Anda.",r:"Panel AI",d:["Membaca ringkasan temuan dan tenggat terbuka","Draf HIRADC/JSA masuk register","Alat bantu — bukan pengganti Ahli K3"]}
];


const MODULE_ICONS = [
 '<path d="M4 14a8 8 0 1 1 16 0"/><path d="M12 14l4-4"/><circle cx="12" cy="14" r="1.6" fill="currentColor" stroke="none"/>',
 '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4.5h6M9 13l2 2 4-4"/>',
 '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19"/>',
 '<path d="M12 4 2.5 20h19z"/><path d="M12 10v4M12 17.5v.5"/>',
 '<path d="M3 12h4l3 8 4-16 3 8h4"/>',
 '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M3.5 9.2h17M3.5 14.8h17M9.2 3.5v17M14.8 3.5v17"/>',
 '<circle cx="9" cy="8" r="3.5"/><path d="M3 20a6 6 0 0 1 12 0M16 5a3.5 3.5 0 0 1 0 7M21 20a6 6 0 0 0-4-5.6"/>',
 '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 14l2 2 4-4"/>',
 '<path d="M5 17a7 7 0 0 1 5-6.7V7h4v3.3A7 7 0 0 1 19 17"/><path d="M3 20.5h18"/>',
 '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="m9 12 2 2 4-4"/>',
 '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
 '<rect x="3.5" y="5" width="17" height="16" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M9 16l2 2 4-4"/>',
 '<circle cx="12" cy="9" r="6"/><path d="m9.5 9 2 2 3.5-4M8.5 14 7 21l5-2.5L17 21l-1.5-7"/>',
 '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none"/>',
 '<path d="M5 4a2 2 0 0 1 2-2h13v18H7a2 2 0 0 0-2 2z"/><path d="M5 18a2 2 0 0 1 2-2h13"/>',
 '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 13h5M10 17h5"/>',
 '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 3.5V8h-4.5"/>',
 '<path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 21l2-5.6A8.5 8.5 0 1 1 21 11.5z"/><path d="M8.5 10.5h7M8.5 14h4"/>'
];

const modGrid = $("#modGrid");
MODULES.forEach(function(m, i){
  const card = document.createElement("article");
  card.className = "mod-card reveal";
  card.dataset.group = m.g;
  card.style.setProperty("--d", ((i % 3) * 0.07) + "s");
  const detail = m.d.map(function(x){ return "<li>" + x + "</li>"; }).join("");
  card.innerHTML =
    '<button class="mod-hit" aria-expanded="false" aria-label="Rincian modul ' + m.n + '"></button>' +
    '<div class="mod-body">' +
      '<div class="m-top"><span class="m-left"><span class="m-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + MODULE_ICONS[i] + '</svg></span><span class="m-idx">' + String(i + 1).padStart(2, "0") + ' / 18</span></span>' +
      '<span class="m-plus"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></span></div>' +
      "<h3>" + m.n + "</h3>" +
      '<p class="m-fn">' + m.f + "</p>" +
      '<div class="mod-detail"><div><ul>' + detail + "</ul></div></div>" +
      '<div class="m-reg"><span class="badge neutral">' + m.r + "</span></div>" +
    "</div>";
  const hit = card.querySelector(".mod-hit") as HTMLElement;
  hit.addEventListener("click", function(){
    const open = card.classList.toggle("open");
    hit.setAttribute("aria-expanded", open ? "true" : "false");
  });
  modGrid.appendChild(card);
});

function filterModules(group: string){
  modGrid.querySelectorAll<HTMLElement>(".mod-card").forEach(function(card){
    const show = card.dataset.group === group;
    card.classList.toggle("mod-hidden", !show);
    if (show && !RM) {
      card.style.animation = "none";
      void card.offsetWidth;
      card.style.animation = "k3l-panelIn .45s var(--ease)";
    }
  });
}
filterModules("operasional");

/* ================= MATRIKS IBPR ================= */
const FREQ = ["", "Sangat jarang", "Jarang", "Kadang", "Sering", "Hampir pasti"];
const SEV  = ["", "Ringan", "Sedang", "Berat", "Sangat berat", "Fatal"];
const EXAMPLES: Record<string, string[]> = {
 "5-1":["Lantai licin di jalur pejalan kaki gudang","Tumpahan cairan rutin membuat jalur utama licin hampir setiap hari. Cedera umumnya terkilir atau memar, tetapi frekuensinya membuat temuan ini tidak boleh dibiarkan."],
 "5-2":["Forklift dan pejalan kaki berbagi jalur yang sama","Unit forklift melintas di jalur yang juga dipakai pekerja berjalan tanpa pemisah fisik. Tabrakan berpotensi patah tulang."],
 "5-3":["Bekerja di ketinggian 3 meter tanpa harness","Perawatan rutin di atas platform dilakukan tanpa pengaman jatuh. Satu terpeleset berakibat cedera berat."],
 "5-4":["Pengelasan di dekat tangki bahan mudah terbakar","Pekerjaan panas harian berada dalam radius percikan tangki BBM. Kebakaran besar tinggal menunggu satu percikan yang salah arah."],
 "5-5":["Masuk ruang terbatas tanpa uji gas dan izin","Pekerja rutin masuk tangki tanpa pengukuran oksigen dan gas beracun, tanpa attendant, dan tanpa rencana penyelamatan."],
 "4-1":["Kabel ekstensi melintang di lantai kantor","Kabel melintang di jalur lalu lalang menyebabkan tersandung ringan yang berulang."],
 "4-2":["Mengangkat beban manual berulang di atas 20 kg","Pekerja gudang mengangkat karung berat berkali-kali per shift tanpa alat bantu, memicu cedera punggung kumulatif."],
 "4-3":["Bekerja di ketinggian tanpa anchor point terverifikasi","Pekerjaan di atas 1,8 meter dilakukan rutin, dan titik tambat full body harness belum pernah diuji beban. Satu kegagalan tambat berakibat jatuh dengan cedera berat."],
 "4-4":["Panel listrik dibuka tanpa LOTO saat maintenance","Teknisi membuka panel bertegangan tanpa penguncian sumber energi. Panel bisa teraliri kembali oleh pihak lain di tengah pekerjaan."],
 "4-5":["Crane mengangkat beban di atas area kerja aktif","Lintasan angkat crane melewati area yang masih ditempati pekerja. Beban jatuh berakibat fatal bagi siapa pun di bawahnya."],
 "3-1":["Pencahayaan koridor di bawah standar","Koridor antar-gudang remang sehingga rambu dan rintangan sulit terlihat, terutama pada shift malam."],
 "3-2":["Debu pengamplasan tanpa masker yang sesuai","Pekerja pengamplasan terpapar debu kayu dan cat dengan masker kain biasa, berisiko gangguan pernapasan jangka panjang."],
 "3-3":["Tangga portabel dipakai tanpa pengaman kaki","Tangga aluminium dipakai di lantai licin tanpa anti-slip dan tanpa pendamping yang memegangi."],
 "3-4":["Bahan kimia korosif disimpan tanpa secondary containment","Drum asam dan basa disimpan langsung di lantai tanpa bak penampung. Kebocoran menyebar ke saluran dan mengenai pekerja."],
 "3-5":["Pekerjaan panas di area penyimpanan gas bertekanan","Penggerindaan sesekali dilakukan dekat rak tabung gas. Percikan yang mengenai tabung bocor dapat memicu ledakan."],
 "2-1":["Rambu keselamatan pudar di area parkir","Rambu jalur evakuasi di parkir mulai tidak terbaca, terutama saat hujan dan malam hari."],
 "2-2":["Suara bising sesaat di dekat kompresor","Pekerja yang melintas dekat kompresor terpapar bising di atas ambang tanpa pelindung telinga."],
 "2-3":["Scaffolding dipasang tanpa inspeksi awal","Perancah sesekali didirikan oleh tim proyek tanpa pemeriksaan kelayakan dan tagging sebelum dipakai."],
 "2-4":["Tangki timbun tanpa grounding yang terverifikasi","Sistem pentanahan tangki bahan bakar belum pernah diukur. Muatan statis dapat menjadi sumber penyalaan."],
 "2-5":["Ledakan debu di silo bahan kering","Akumulasi debu halus di silo jarang dibersihkan. Konsentrasi debu yang tepat ditambah sumber api dapat meledak."],
 "1-1":["Kursi kerja tidak ergonomis di ruang kontrol","Operator duduk berjam-jam di kursi tanpa penyesuaian, menimbulkan keluhan leher dan punggung ringan."],
 "1-2":["Paparan getaran alat tangan sesekali","Penggunaan gerinda tangan sesekali tanpa sarung tangan anti-getaran memicu kesemutan pada tangan."],
 "1-3":["Penggalian dangkal tanpa penahan dinding","Galian utilitas sedalam pinggang sesekali dibiarkan tanpa penahan; dinding tanah yang runtuh dapat menimbun kaki pekerja."],
 "1-4":["Kebocoran kecil gas refrigeran di ruang mesin","Kebocoran refrigeran yang jarang terdeteksi dapat menurunkan kadar oksigen di ruang mesin yang tertutup."],
 "1-5":["Kegagalan struktur rak penyimpanan tinggi","Rak pallet tinggi yang jarang diperiksa berpotensi roboh menimpa pekerja di lorong gudang."]
};
const CONTROLS: Record<string, string[]> = {
 "Rendah":["Pantau dalam inspeksi rutin","Rambu dan pengingat visual","APD standar area kerja"],
 "Sedang":["Prosedur kerja tertulis (SOP / JSA)","Pelatihan dan pengawasan berkala","APD sesuai jenis paparan"],
 "Tinggi":["Rekayasa teknik untuk menurunkan risiko","Izin kerja dan pengawasan melekat","APD khusus, diverifikasi sebelum mulai"],
 "Ekstrim":["Hentikan pekerjaan sampai risiko turun","Eliminasi atau substitusi sumber bahaya","Rekayasa teknik + izin kerja khusus","Persetujuan manajemen sebelum lanjut"]
};
function levelOf(score: number){
  if (score >= 17) return ["Ekstrim", "lv-ekstrim", "red"];
  if (score >= 10) return ["Tinggi", "lv-tinggi", "orange"];
  if (score >= 5)  return ["Sedang", "lv-sedang", "amber"];
  return ["Rendah", "lv-rendah", "green"];
}
const matrixRows = $("#matrixRows");
const axisX = $("#axisX");
const mdCell = $("#mdCell"), mdScore = $("#mdScore"),
    mdBadge = $("#mdBadge"), mdTitle = $("#mdTitle"),
    mdDesc = $("#mdDesc"), mdControls = $("#mdControls");

function selectCell(f: number, k: number, btn: HTMLElement){
  const score = f * k, lv = levelOf(score), ex = EXAMPLES[f + "-" + k];
  matrixRows.querySelectorAll<HTMLElement>(".mcell").forEach(function(c){ c.classList.remove("selected"); });
  if (btn) btn.classList.add("selected");
  mdCell.textContent = "Frekuensi " + f + " (" + FREQ[f] + ") × Keparahan " + k + " (" + SEV[k] + ")";
  mdScore.textContent = String(score);
  mdBadge.className = "badge " + lv[2];
  mdBadge.textContent = "Risiko " + lv[0];
  mdTitle.textContent = ex[0] || "";
  mdDesc.textContent = ex[1] || "";
  mdControls.innerHTML = CONTROLS[lv[0]].map(function(c, i){
    return "<li><b>" + (i + 1) + "</b>" + c + "</li>";
  }).join("");
  if (calcReady) syncCalcFromMatrix(f, k);
}
for (let f = 5; f >= 1; f--) {
  (function(f: number){
    const row = document.createElement("div");
    row.className = "mrow";
    row.innerHTML = '<div class="mrow-lab">' + FREQ[f] + "<small>F" + f + "</small></div>";
    for (let k = 1; k <= 5; k++) {
      (function(k: number){
        const score = f * k, lv = levelOf(score);
        const cell = document.createElement("button");
        cell.className = "mcell " + lv[1];
        cell.style.transitionDelay = ((5 - f) + (k - 1)) * 0.045 + "s";
        cell.setAttribute("aria-label", "Frekuensi " + f + " " + FREQ[f] + ", keparahan " + k + " " + SEV[k] + ", skor " + score + ", risiko " + lv[0]);
        cell.innerHTML = '<span class="mc-score">' + score + '</span><span class="mc-level">' + lv[0] + "</span>";
        cell.addEventListener("click", function(){ selectCell(f, k, cell); });
        cell.addEventListener("mouseenter", function(){ if (window.matchMedia("(hover:hover)").matches) selectCell(f, k, cell); });
        if (f === 4 && k === 3) cell.classList.add("selected");
        row.appendChild(cell);
      })(k);
    }
    matrixRows.appendChild(row);
  })(f);
}
axisX.innerHTML = "<span></span>" + [1,2,3,4,5].map(function(k: number){
  return "<span>" + SEV[k] + "<small>K" + k + "</small></span>";
}).join("");
selectCell(4, 3, matrixRows.querySelector<HTMLElement>(".mcell.selected") as HTMLElement);

/* ================= MINI HEATMAP (command center) ================= */
const HEAT = [
 [1,2,3,4,2],[4,7,8,5,3],[12,19,15,5,2],[26,32,20,8,3],[48,41,24,12,6]
];
const miniHeat = $("#miniHeat");
HEAT.forEach(function(rowArr, ri){
  rowArr.forEach(function(count, ci){
    const f = 5 - ri, k = ci + 1, lv = levelOf(f * k);
    const d = document.createElement("div");
    d.className = "mh";
    const bgMap: Record<string, string> = {"lv-rendah":"#cdeed9","lv-sedang":"#fbe3a1","lv-tinggi":"#fdc493","lv-ekstrim":"#e11d48"}; const bg = bgMap[lv[1]];
    const fgMap: Record<string, string> = {"lv-rendah":"#0b4d2a","lv-sedang":"#6e4303","lv-tinggi":"#6e2f08","lv-ekstrim":"#ffffff"}; const fg = fgMap[lv[1]];
    d.style.background = bg; d.style.color = fg;
    d.textContent = String(count);
    miniHeat.appendChild(d);
  });
});

/* ================= SEGMENTED CONTROLS ================= */
function initSeg(seg: HTMLElement, onPick: (btn: HTMLElement) => void){
  const thumb = seg.querySelector<HTMLElement>(".thumb") as HTMLElement;
  const buttons = Array.prototype.slice.call(seg.querySelectorAll("button"));
  function move(btn: HTMLElement){
    thumb.style.width = btn.offsetWidth + "px";
    thumb.style.transform = "translateX(" + btn.offsetLeft + "px)";
  }
  buttons.forEach(function(btn: HTMLElement){
    btn.addEventListener("click", function(){
      buttons.forEach(function(b: HTMLElement){ b.setAttribute("aria-selected", "false"); });
      btn.setAttribute("aria-selected", "true");
      move(btn);
      onPick(btn);
    });
  });
  const active = seg.querySelector('button[aria-selected="true"]') || buttons[0];
  requestAnimationFrame(function(){ move(active); });
  const onResize = function(){
    move(seg.querySelector('button[aria-selected="true"]') || buttons[0]);
  };
  window.addEventListener("resize", onResize);
  cleanups.push(function(){ window.removeEventListener("resize", onResize); });
}
initSeg($('[data-seg="cc"]'), function(btn: HTMLElement){
  $$(".cc-panel").forEach(function(p: HTMLElement){ p.classList.remove("active"); });
  const panel = $("#" + btn.dataset.panel);
  panel.classList.add("active");
  if (btn.dataset.panel === "cc-inspeksi") growBars();
});
initSeg($('[data-seg="mod"]'), function(btn: HTMLElement){
  filterModules(btn.dataset.filter ?? "semua");
});

/* ================= REVEAL + ANIMASI DATA ================= */
function growBars(){
  const bars = $("#ccBars");
  if (bars) requestAnimationFrame(function(){ bars.classList.add("grown"); });
}
function countUp(el: HTMLElement){
  if (el.dataset.counted) return;
  el.dataset.counted = "1";
  const target = parseFloat(el.dataset.count ?? "0");
  const dec = parseInt(el.dataset.dec ?? "0", 10);
  const fmt = function(v: number){ return v.toFixed(dec).replace(".", ","); };
  if (RM) { el.textContent = fmt(target); return; }
  let start: number | null = null;
  const dur = 1300;
  function step(ts: number){
    if (!start) start = ts;
    const p = Math.min((ts - start) / dur, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = fmt(target * eased);
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}
let gaugeDone = false;
function fireGauge(){
  if (gaugeDone) return; gaugeDone = true;
  const g = $("#gaugeVal");
  if (g) g.style.strokeDashoffset = (314.16 * (1 - 0.87)).toFixed(2);
  $$("#beranda [data-count]").forEach(countUp);
}
const trend = $<SVGPathElement & HTMLElement>("#trendLine");
if (trend && !RM) {
  const len = trend.getTotalLength();
  trend.style.strokeDasharray = String(len);
  trend.style.strokeDashoffset = String(len);
}
const io = new IntersectionObserver(function(entries){
  entries.forEach(function(en){
    if (!en.isIntersecting) return;
    en.target.classList.add("in");
    if (en.target.hasAttribute("data-count")) countUp(en.target as HTMLElement);
    if (en.target.id === "beranda") { fireGauge(); }
    if (en.target.id === "dasbor") { growBars(); }
    if (en.target.id === "matriks") { matrixRows.classList.add("lit"); }
    if (en.target.classList.contains("trend-card") && trend && !RM) {
      trend.style.transition = "stroke-dashoffset 1.7s var(--ease)";
      trend.style.strokeDashoffset = "0";
    }
    io.unobserve(en.target);
  });
}, { threshold: 0.1 });
$$(".reveal").forEach(function(el){ io.observe(el); });
$$("[data-count]").forEach(function(el){ io.observe(el); });
["beranda", "dasbor", "matriks"].forEach(function(id){
  const el = $("#" + id);
  if (el) io.observe(el);
});
/* hero terlihat sejak awal: jalankan gauge + count-up */
const gaugeTimer = setTimeout(fireGauge, RM ? 0 : 650);
cleanups.push(function(){ clearTimeout(gaugeTimer); });

/* ================= SECTION SPY ================= */
const SPY_MAP: Record<string, string> = { beranda:"beranda", masalah:"beranda", dasbor:"dasbor", galeri:"dasbor", modul:"modul",
  matriks:"matriks", alur:"alur", tenggat:"tenggat", statistik:"tenggat",
  regulasi:"regulasi", lapangan:"modul", asisten:"modul", keamanan:"regulasi", mulai:"beranda" };
const spy = new IntersectionObserver(function(entries){
  entries.forEach(function(en){
    if (!en.isIntersecting) return;
    const target = SPY_MAP[en.target.id];
    $$("[data-spy]").forEach(function(a: HTMLElement){
      a.classList.toggle("active", a.dataset.spy === target);
    });
  });
}, { rootMargin: "-32% 0px -58% 0px" });
$$("[data-name]").forEach(function(s: HTMLElement){ spy.observe(s); });

/* ================= HEADER SHRINK + SHEEN ================= */
let ticking = false;
const onScroll = function(){
  if (ticking) return; ticking = true;
  requestAnimationFrame(function(){
    root.classList.toggle("scrolled", window.scrollY > 48);
    ticking = false;
  });
};
window.addEventListener("scroll", onScroll, { passive: true });
cleanups.push(function(){ window.removeEventListener("scroll", onScroll); });

const siaga = $("#siagaCard");
if (siaga && window.matchMedia("(hover:hover)").matches && !RM) {
  const onSheen = function(e: MouseEvent){
    const r = siaga.getBoundingClientRect();
    siaga.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100) + "%");
    siaga.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100) + "%");
  };
  siaga.addEventListener("mousemove", onSheen);
  cleanups.push(function(){ siaga.removeEventListener("mousemove", onSheen); });
}


/* ================= GALERI LAYAR ASLI ================= */
const GALERY = [
 {slug:"01-dashboard",label:"Dasbor",title:"Dashboard Command Center",desc:"Skor kesiapan K3, siaga kritis, dan telemetri inspeksi–insiden terbaca dalam satu layar pembuka.",points:["Gauge kesiapan K3 gabungan modul","Kartu siaga kritis & sarana","Ringkasan per area dan shift"]},
 {slug:"02-ibpr",label:"IBPR",title:"Register IBPR / HIRADC",desc:"Matriks risiko 5×5 interaktif dengan hierarki pengendalian untuk setiap bahaya yang terdaftar.",points:["Skor Frekuensi × Keparahan per bahaya","Risiko sisa setelah pengendalian","Jadwal tinjauan ulang register"]},
 {slug:"03-statistik",label:"Statistik",title:"Kecelakaan & Statistik",desc:"Register insiden dari near miss sampai LTI dengan FR, SR, ALTR, dan Safe-T Score yang terhitung otomatis.",points:["Berbasis jam kerja orang tercatat","Tren indikator 12 bulan","Format siap pelaporan PER.03"]},
 {slug:"04-temuan",label:"Temuan",title:"Temuan & Tindak Lanjut (CAPA)",desc:"Register temuan tabel dan kanban dengan foto before/after serta deteksi keterlambatan otomatis.",points:["Penanggung jawab & tenggat per temuan","Verifikasi foto sebelum ditutup","Ekspor Excel/CSV tindak lanjut"]},
 {slug:"05-patroli-shift",label:"Patroli",title:"Patroli & Inspeksi Shift",desc:"17 titik periksa dalam 5 kelompok untuk patroli awal shift, lengkap dengan checkpoint QR dan foto bukti.",points:["Status baik / temuan per titik","Rekap penyelesaian per shift","Temuan langsung jadi CAPA"]},
 {slug:"06-apar",label:"APAR",title:"Register APAR",desc:"Inventaris APAR per lokasi dengan hitung mundur isi ulang dan riwayat pemeriksaan berkala.",points:["Tagging & tanggal pemeriksaan","Jenis, kapasitas, lokasi per unit","Peringatan sebelum jadwal lewat"]},
 {slug:"07-regulasi",label:"Regulasi",title:"Perpustakaan Regulasi",desc:"27 regulasi inti K3 terindeks di dalam aplikasi, terhubung ke teks resmi di JDIH Kemnaker.",points:["Pencarian regulasi per topik","Tautan teks resmi terbaru","Acuan pada setiap modul"]},
 {slug:"08-analitik",label:"Analitik",title:"Analitik Keselamatan",desc:"Tren dan sebaran data K3 untuk membaca pola — bukan sekadar angka bulan ini.",points:["Piramida Frank Bird dari data nyata","Heatmap sebaran risiko IBPR","Perbandingan antar-periode"]}
];
const galImg = $<HTMLImageElement>("#galImg"), galTitle = $("#galTitle"), galDesc = $("#galDesc"),
      galPoints = $("#galPoints"), galCount = $("#galCount"), galThumbs = $("#galThumbs"),
      galStage = $("#galStage"), galCard = $("#galCard"), galProgress = $("#galProgress");
let galIdx = 0, galTheme = "light", galTimer: ReturnType<typeof setInterval> | null = null, galPaused = false;
function galSrc(slug: string, theme: string, size: string){ return "/images/landing/" + slug + "-" + theme + "-" + size + ".webp"; }
GALERY.forEach(function(g, i){
  const b = document.createElement("button");
  b.type = "button"; b.className = "gal-thumb"; b.setAttribute("role", "tab");
  b.setAttribute("aria-selected", i === 0 ? "true" : "false");
  b.setAttribute("aria-label", "Tampilkan layar " + g.title);
  b.innerHTML = '<img src="' + galSrc(g.slug, galTheme, "480") + '" alt="" loading="lazy" width="480" height="300"><span>' + g.label + "</span>";
  b.addEventListener("click", function(){ showGal(i); restartGalTimer(); });
  galThumbs.appendChild(b);
});
function showGal(i: number){
  galIdx = (i + GALERY.length) % GALERY.length;
  const g = GALERY[galIdx];
  galImg.classList.add("swap");
  const apply = function(){
    galImg.src = galSrc(g.slug, galTheme, "1600");
    galImg.srcset = galSrc(g.slug, galTheme, "480") + " 480w, " + galSrc(g.slug, galTheme, "1600") + " 1600w";
    galImg.alt = "Layar " + g.title + " K3Tools, tema " + (galTheme === "dark" ? "gelap" : "terang");
    galImg.onload = function(){ galImg.classList.remove("swap"); };
    if (galImg.complete) galImg.classList.remove("swap");
  };
  if (RM) apply(); else setTimeout(apply, 160);
  galTitle.textContent = g.title;
  galDesc.textContent = g.desc;
  galPoints.innerHTML = g.points.map(function(p){ return "<li>" + p + "</li>"; }).join("");
  galCount.textContent = String(galIdx + 1).padStart(2, "0") + " / 08";
  galThumbs.querySelectorAll<HTMLElement>(".gal-thumb").forEach(function(t, ti){
    t.setAttribute("aria-selected", ti === galIdx ? "true" : "false");
  });
  const next = new Image();
  next.src = galSrc(GALERY[(galIdx + 1) % GALERY.length].slug, galTheme, "1600");
}
function startGalTimer(){
  if (RM || galPaused || galTimer) return;
  galProgress.classList.remove("running");
  void galProgress.offsetWidth;
  galProgress.classList.add("running");
  galTimer = setInterval(function(){
    showGal(galIdx + 1);
    galProgress.classList.remove("running");
    void galProgress.offsetWidth;
    galProgress.classList.add("running");
  }, 4500);
}
function stopGalTimer(){
  if (galTimer) { clearInterval(galTimer); galTimer = null; }
  galProgress.classList.remove("running");
}
function restartGalTimer(){ stopGalTimer(); startGalTimer(); }
$("#galPrev").addEventListener("click", function(){ showGal(galIdx - 1); restartGalTimer(); });
$("#galNext").addEventListener("click", function(){ showGal(galIdx + 1); restartGalTimer(); });
$$("[data-gal-theme]").forEach(function(btn){
  btn.addEventListener("click", function(){
    galTheme = btn.dataset.galTheme ?? "light";
    $$("[data-gal-theme]").forEach(function(b){
      const on = b === btn;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    galThumbs.querySelectorAll<HTMLImageElement>(".gal-thumb img").forEach(function(img, ti){
      img.src = galSrc(GALERY[ti].slug, galTheme, "480");
    });
    showGal(galIdx);
    restartGalTimer();
  });
});
const galPause = function(){ galPaused = true; stopGalTimer(); };
const galResume = function(){ galPaused = false; startGalTimer(); };
galCard.addEventListener("mouseenter", galPause);
galCard.addEventListener("mouseleave", galResume);
galCard.addEventListener("focusin", galPause);
galCard.addEventListener("focusout", galResume);
galCard.addEventListener("keydown", function(e: KeyboardEvent){
  if (e.key === "ArrowLeft") { showGal(galIdx - 1); restartGalTimer(); }
  if (e.key === "ArrowRight") { showGal(galIdx + 1); restartGalTimer(); }
});
const onVis = function(){ if (document.hidden) stopGalTimer(); else if (!galPaused) startGalTimer(); };
document.addEventListener("visibilitychange", onVis);
const galIo = new IntersectionObserver(function(entries){
  entries.forEach(function(en){
    if (en.isIntersecting) startGalTimer(); else stopGalTimer();
  });
}, { threshold: 0.25 });
galIo.observe(galStage);
showGal(0);
cleanups.push(function(){
  stopGalTimer();
  galIo.disconnect();
  document.removeEventListener("visibilitychange", onVis);
  galThumbs.innerHTML = "";
});

/* ================= KALKULATOR SKOR RISIKO MINI ================= */
const calcF = $<HTMLInputElement>("#calcF"), calcK = $<HTMLInputElement>("#calcK"), calcE = $<HTMLInputElement>("#calcE");
function updateCalc(){
  const f = parseInt(calcF.value, 10), k = parseInt(calcK.value, 10), e = parseInt(calcE.value, 10);
  const score = f * k, lv = levelOf(score);
  const residual = Math.max(1, Math.round(score * (1 - e / 100))), rlv = levelOf(residual);
  $("#calcFVal").textContent = f + " · " + FREQ[f];
  $("#calcKVal").textContent = k + " · " + SEV[k];
  $("#calcEVal").textContent = e + "%";
  $("#calcScore").textContent = String(score);
  const cl = $("#calcLevel"); cl.className = "badge " + lv[2]; cl.textContent = "Risiko " + lv[0];
  $("#calcResidual").textContent = String(residual);
  const cr = $("#calcResLevel"); cr.className = "badge " + rlv[2]; cr.textContent = "Risiko " + rlv[0];
}
function syncCalcFromMatrix(f: number, k: number){
  calcF.value = String(f); calcK.value = String(k);
  updateCalc();
}
function calcToMatrix(){
  const f = parseInt(calcF.value, 10), k = parseInt(calcK.value, 10);
  const row = matrixRows.children[5 - f] as HTMLElement;
  const cell = row ? (row.children[k] as HTMLElement) : null;
  if (cell) selectCell(f, k, cell); else updateCalc();
}
calcF.addEventListener("input", calcToMatrix);
calcK.addEventListener("input", calcToMatrix);
calcE.addEventListener("input", updateCalc);
calcReady = true;
updateCalc();

cleanups.push(function(){
  io.disconnect();
  spy.disconnect();
  modGrid.innerHTML = "";
  matrixRows.innerHTML = "";
  miniHeat.innerHTML = "";
  axisX.innerHTML = "";
});

  return () => {
    cleanups.forEach((fn) => fn());
  };
}

export function LandingPage({
  onLogin,
  onSignup,
}: {
  onLogin: () => void;
  onSignup: () => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const { scrollToTarget } = useSmoothScroll();
  const loginRef = useRef(onLogin);
  const signupRef = useRef(onSignup);
  const scrollRef = useRef(scrollToTarget);
  useEffect(() => {
    loginRef.current = onLogin;
    signupRef.current = onSignup;
    scrollRef.current = scrollToTarget;
  }, [onLogin, onSignup, scrollToTarget]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const cleanupInit = initLanding(root);
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('[data-k3l-login]')) {
        e.preventDefault();
        loginRef.current();
        return;
      }
      if (target.closest('[data-k3l-signup]')) {
        e.preventDefault();
        signupRef.current();
        return;
      }
      const anchor = target.closest(
        'a[href^="#"]'
      ) as HTMLAnchorElement | null;
      if (!anchor) return;
      const id = (anchor.getAttribute('href') || '').slice(1);
      if (!id) return;
      const el = root.querySelector('#' + CSS.escape(id));
      if (!el) return;
      e.preventDefault();
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        el.scrollIntoView();
      } else {
        scrollRef.current(el as HTMLElement, -104);
      }
      window.history.replaceState(null, '', '#' + id);
    };
    root.addEventListener('click', onClick);
    return () => {
      root.removeEventListener('click', onClick);
      cleanupInit();
    };
  }, []);

  return (
    <div ref={rootRef} className="k3l js">
      <style dangerouslySetInnerHTML={{ __html: LANDING_CSS }} />
      <div
        dangerouslySetInnerHTML={{
          __html: LANDING_HTML.replaceAll('__WA_ACCESS_URL__', WA_ACCESS_URL),
        }}
      />
    </div>
  );
}
