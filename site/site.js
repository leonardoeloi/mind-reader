/* One lamp lights the whole page. It is the text caret: it writes each heading, then goes to work as the
   slider handle, the end of a rewrite, the light on the metal, and at last opens into the daylight page.
   One loop drives everything; scenes off screen cost nothing; scrolling is never taken over. */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)], S = window.MRSample;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
  const io = x => (x = clamp(x), x < .5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2), sm = x => (x = clamp(x), x * x * (3 - 2 * x));
  const mouse = { x: innerWidth * .35, y: innerHeight * .5, seen: false };
  addEventListener("pointermove", e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.seen = e.pointerType !== "touch"; }, { passive: true });
  let vw = innerWidth, vh = innerHeight; const nav = $(".nav");

  /* ---------- Words as capsules ---------- */
  const words = (el, text, open) => {
    el.replaceChildren(...text.split(" ").flatMap(q => { const s = document.createElement("span"), b = document.createElement("b"); s.className = "pw" + (open ? "" : " pill"); b.textContent = q; s.append(b); return [s, " "]; }));
    return $$(".pw", el);
  };
  const ramp = ["--g0", "--g1", "--g2", "--g3"], shade = (w, k) => w.style.setProperty("--p", `var(${ramp[Math.floor(k / 2) + 1] || "--g4"})`);

  /* ---------- Headings the lamp writes ---------- */
  const heads = $$(".g").map(el => {
    [...el.childNodes].forEach(n => {
      if (n.nodeType !== 3) return;
      n.replaceWith(...n.textContent.trim().split(/\s+/).flatMap(q => { const b = document.createElement("b"); b.textContent = q; return [b, " "]; }));
    });
    return { el, ws: $$("b", el).map(b => ({ el: b })), lines: [], at: 0, done: still, day: !!el.closest(".day") };
  });
  const measure = h => {
    h.lines = []; h.fs = parseFloat(getComputedStyle(h.el).fontSize);
    h.ws.forEach(w => {
      w.x = w.el.offsetLeft; w.w = w.el.offsetWidth; w.y = w.el.offsetTop + w.el.offsetHeight / 2;
      w.el.style.setProperty("--ox", w.x); w.el.style.setProperty("--oy", w.y - w.el.offsetHeight / 2);
      const l = h.lines[h.lines.length - 1];
      if (l && Math.abs(l.y - w.y) < h.fs * .5) l.x1 = w.x + w.w; else h.lines.push({ y: w.y, x0: w.x, x1: w.x + w.w });
      w.line = h.lines.length - 1;
    });
    h.len = h.lines.reduce((a, l) => a + l.x1 - l.x0, 0) || 1;
  };
  const finish = h => { if (!h.done) { tip.classList.remove("up"); h.done = true; h.at = 1; h.ws.forEach(w => { w.el.classList.remove("part"); w.el.classList.add("on"); }); } };
  // Where the lamp is after writing the fraction h.at of the heading, in viewport coordinates.
  const pen = h => {
    let d = h.at * h.len, i = 0; while (i < h.lines.length - 1 && d > h.lines[i].x1 - h.lines[i].x0) { d -= h.lines[i].x1 - h.lines[i].x0; i++; }
    const l = h.lines[i], r = h.el.getBoundingClientRect(); return { line: i, lx: l.x0 + d, x: r.left + l.x0 + d + h.fs * .095, y: r.top + l.y + h.fs * .02, w: Math.max(4, h.fs * .062), h: h.fs * .9, halo: .8, ink: h.day };
  };
  const write = (h, dt, near) => {
    if (!h.done && near) {
      h.at = Math.min(1, h.at + dt * 1150 / h.len / clamp(1150 / h.len, .55, 1) * (h.fast || 1)); const p = pen(h);
      h.ws.forEach(w => { if (w.line < p.line || (w.line === p.line && w.x + w.w * .4 < p.lx)) w.el.classList.add("on"); });
      if (h.at === 1) finish(h);
    }
    return pen(h);
  };
  // The menu bar counts the words accepted on this page, as the app's own icon can.
  const tally = $("#tally"), mini = $(".mini"); let shown = 0;
  const count = n => {
    if (still) return tally.textContent = shown += n;
    for (let i = 1; i <= n; i++) setTimeout(() => { tally.textContent = ++shown; tally.animate([{ transform: "translateY(.7em)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 260, easing: "cubic-bezier(.16,1,.3,1)" }); }, (i - 1) * Math.min(90, 420 / n));
    mini.animate([{ filter: "brightness(1)" }, { filter: "brightness(1.5) drop-shadow(0 0 7px #fff)", offset: .25 }, { filter: "brightness(1)" }], { duration: 800, easing: "cubic-bezier(.16,1,.3,1)" });
  };
  // The first heading is written the way the app works: a few letters typed, the rest suggested, then Tab, Tab and all of it.
  const tip = $("#tip"), typed = { t: 0, i: 0, w: 0, n: 0, steps: null };
  const tap = k => [tip, $(`[data-key=${k}]`)].forEach(e => { e.classList.add("down"); setTimeout(() => e.classList.remove("down"), 150); });
  const intro = (h, dt, near) => {
    const y = typed, W = h.ws; if (!y.steps) { let t = .1; y.steps = []; [0, 1, 2].forEach(w => { const n = w < 2 ? W[w].el.textContent.length : 2; for (let k = 1; k <= n; k++) y.steps.push([t += .05 + (k * 7 + w * 3) % 5 * .009, w, k]); t += .05; }); y.steps.push([t += .16, "sug"], [t += .62, 2, 99, "Tab"], [t += .34, 3, 99, "Tab"], [t += .24, "key", "`"], [t += .42, "tap", "all"], [t += .16, W.length - 1, 99], [t + .34, "end"]); }
    if (near && !h.done) y.t += dt;
    while (!h.done && y.i < y.steps.length && y.t >= y.steps[y.i][0]) {
      const [, w, n, key] = y.steps[y.i++]; if (w === "end") { finish(h); break; } if (w === "key") { tip.textContent = n; continue; } if (w === "tap") { tap(n); continue; }
      if (w === "sug") { h.el.classList.add("sug"); if (vw > 700 && h.lines.length < 3) { tip.style.top = -h.fs * .45 - 46 + "px"; tip.classList.add("up"); } continue; }
      y.w = w; y.n = n; W.forEach((q, i) => { const all = i < w || (i === w && n >= q.el.textContent.length); q.el.classList.toggle("on", all); q.el.classList.toggle("part", i === w && !all); });
      if (key) { tap("tab"); count(1); } else if (w > 2) { tip.classList.remove("up"); count(W.length - 4); }
    }
    const q = W[y.w], r = h.el.getBoundingClientRect(), len = q.el.textContent.length; let dx = 0;
    if (y.n >= len) dx = q.w; else if (y.n) { const g = document.createRange(); g.setStart(q.el.firstChild, 0); g.setEnd(q.el.firstChild, y.n); dx = g.getBoundingClientRect().right - q.el.getBoundingClientRect().left; q.el.style.setProperty("--k", dx.toFixed(1) + "px"); }
    return { x: r.left + q.x + dx + h.fs * (y.n >= len ? .095 : .03), y: r.top + q.y + h.fs * .02, w: Math.max(4, h.fs * .062), h: h.fs * .9, halo: .8 };
  };
  const H = id => heads.find(h => h.el.closest(id));

  /* ---------- Shaders ---------- */
  const NOISE = "float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}\n";
  const scenes = [];
  function shader(cv, frag, each, budget) {
    const gl = !/[?&]nogl/.test(location.search) && cv.getContext("webgl2", { alpha: true, antialias: false, powerPreference: "high-performance" });
    if (!gl) return cv.classList.add("nogl");
    const pr = gl.createProgram(), par = gl.getExtension("KHR_parallel_shader_compile"), loc = {}, u = n => n in loc ? loc[n] : loc[n] = gl.getUniformLocation(pr, n);
    const sh = [[gl.VERTEX_SHADER, "#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0,1);}"], [gl.FRAGMENT_SHADER, "#version 300 es\nprecision highp float;out vec4 o;uniform vec2 R;uniform float T;\n" + NOISE + frag]].map(([t, c]) => { const s = gl.createShader(t); gl.shaderSource(s, c); gl.compileShader(s); gl.attachShader(pr, s); return s; });
    gl.linkProgram(pr);
    const s = { cv, seen: false, ready: false, q: 1, slow: 0, n: 0, live: false,
      draw(t, dt) {
        if (!s.ready) {
          if (par && !gl.getProgramParameter(pr, par.COMPLETION_STATUS_KHR)) return;   // compiled off the main thread
          if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.error(sh.map(x => gl.getShaderInfoLog(x)).join("")); s.dead = true; return cv.classList.add("nogl"); }
          gl.useProgram(pr); s.ready = true;
        }
        // slow frames lower the scene's own resolution, never the page's
        if (s.n++ > 30 && dt) { s.slow = mix(s.slow, dt, .05); if (s.slow > .021 && s.q > .5) { s.q *= .84; s.slow = 0; s.n = 0; } }
        const cw = cv.clientWidth, ch = cv.clientHeight, d = Math.min(Math.max(devicePixelRatio || 1, 1.5), 2, Math.sqrt(budget / (cw * ch || 1))) * s.q, w = Math.round(cw * d), h = Math.round(ch * d), sized = cv.width !== w || cv.height !== h;
        if (each(gl, u, t, dt) === false && !sized && s.live) return;                 // nothing moved
        if (sized) { cv.width = w; cv.height = h; }
        gl.viewport(0, 0, w, h); gl.uniform2f(u("R"), w, h); gl.uniform1f(u("T"), t); gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (!s.live) { s.live = true; cv.classList.add("live"); }
      } };
    cv.addEventListener("webglcontextlost", () => { s.dead = true; cv.classList.add("nogl"); });
    new IntersectionObserver(e => { s.seen = e[e.length - 1].isIntersecting; }, { rootMargin: "60px" }).observe(cv);
    scenes.push(s); return s;
  }

  /* The plain (M=0) and the mark (M=1). Capsules are ray-marched solids, so their shadows are real. */
  const LIGHT = `
uniform float X,W,C,P,M,I;uniform vec2 U,K;       // lamp x, written up to, current row, pulse radius, scene, lamp power, pointer, camera
const float S=.66,H=.115;float nr;                  // nr: distance to the nearest capsule, whatever the row's edge says
float h1(float n){return fract(sin(mod(n,911.)*91.17)*4373.13);}
float edge(float i,float r){return i*.92+(h1(i*3.1+r*17.)-.5)*.62;}
float cap(vec3 p,float a,float b,float r){p.x-=clamp(p.x,a,b);return length(p)-r;}
vec2 field(vec3 p){nr=9.;                             // distance, brightness of the material
 if(M>.5){float d=cap(p-vec3(0,.3,0),-.62,.42,.3),e=cap(p-vec3(0,.3,0),1.42,1.86,.3),f=cap(p-vec3(0,.3,0),2.86,2.92,.3);nr=min(d,min(e,f));
  return d<e&&d<f?vec2(d,1.):e<f?vec2(e,.6):vec2(f,.34);}
 float r=floor(p.z/S+C+.5),zz=p.z-(r-C)*S,gate=(.5*S-abs(zz))+.06,x=p.x+h1(r)*.8,i=floor(x/.92);vec2 o=vec2(gate,.5);
 if(r>ceil(C)+.1)return vec2(max(gate,.05),.5);
 for(float k=-1.;k<=1.;k++){float n=i+k,a=edge(n,r)+.17,b=edge(n+1.,r)-.17;b=max(b,a+.02);float m=(a+b)*.5-h1(r)*.8,
  up=r<ceil(C)-.5?1.:smoothstep(.12,-.32,m-W),q=length(vec2(m,(r-C)*S))-P,y=mix(-.13,H+.005,up)+.2*exp(-q*q*5.)*up*step(.01,P);
  float d=cap(vec3(x,p.y-y,zz),a,b,H);nr=min(nr,d);if(d<o.x)o=vec2(d,mix(.12,1.,up));}
 return o;}
float shadow(vec3 p,vec3 l){vec3 d=l-p;float m=length(d);d/=m;float t=.03,s=1.;for(int i=0;i<56;i++){float h=field(p+d*t).x;s=min(s,7.*nr/t+.02);t+=clamp(h*.6,.024,.09);if(t>m-.08||s<.01)break;}s=clamp(s,0.,1.);return s*s*(3.-2.*s);}
vec3 normal(vec3 p){vec2 e=vec2(M>.5?.13:.04,0);return normalize(vec3(field(p+e.xyy).x-field(p-e.xyy).x,field(p+e.yxy).x-field(p-e.yxy).x,field(p+e.yyx).x-field(p-e.yyx).x));}
float soft(vec2 p,vec2 c,vec2 h,float s){vec2 q=abs(p-c)-h;return smoothstep(s,-s,max(q.x,q.y));}
vec3 polish(vec3 p,vec3 n,vec3 rd,float g,vec3 L){  // the mark: porcelain under a strip light, lit from the lamp's side
 vec3 d=L-p,r=reflect(rd,n);float m=length(d);d/=m;float w=clamp(dot(n,d)*.62+.38,0.,1.),fall=1./(1.+m*m*.15),f=pow(1.-max(dot(n,-rd),0.),5.);
 vec3 c=vec3(g)*(w*w*fall*2.3+.035+.05*max(n.y,0.));vec2 e=r.xz/(abs(r.y)+.35);
 c+=(.10+.9*f)*(soft(e,vec2(-.4+p.x*.12,-.15),vec2(1.6,.16),.22)*step(0.,r.y)*(.35+1.1*g)*exp(-max(p.x-X,0.)*.22));   // the strip, reflected
 c+=f*.35*g*exp(-max(p.x-X,0.)*.5);c*=.55+.45*smoothstep(-.02,.34,p.y);return c*I;}
vec3 mark(vec2 fc){
 vec2 q=(fc*2.-R)/R.y,q0=q;vec3 ro=vec3(.78+K.x*.7,2.3+K.y*.3,5.4);float fit=max(.82,1.75*R.y/R.x);q.y-=.78/fit;vec3 rd=normalize(vec3(q*fit,-2.5)),L=vec3(X-.1,1.5,1.5),c=vec3(0);
 float t=3.5,hit=0.,tf=rd.y<-.001?-ro.y/rd.y:60.;vec2 g;for(int i=0;i<40;i++){g=field(ro+rd*t);if(g.x<.002){hit=1.;break;}t+=g.x;if(t>tf||t>14.)break;}
 if(hit>.5){vec3 p=ro+rd*t;c=polish(p,normal(p),rd,g.y,L);}
 else if(tf<16.){vec3 p=ro+rd*tf,r=vec3(rd.x,-rd.y,rd.z);vec2 z=p.xz-vec2(X,0.);float m=dot(z,z),oc=clamp(field(p+vec3(0,.05,0)).x*2.6,0.,1.);
  c=vec3(I*(.20/(1.+m*.9)+.045/(1.+m*.12))*mix(.25,1.,oc)*shadow(p+vec3(0,.02,0),vec3(X,.8,.12)));
  float u=.02;for(int i=0;i<26;i++){g=field(p+r*u);if(g.x<.004){vec3 h=p+r*u;c+=polish(h,normal(h),r,g.y,L)*.34*exp(-h.y*3.4)*(.35+.65*pow(1.+rd.y,2.));break;}u+=g.x;if(u>3.)break;}
  vec3 w=ro-vec3(X,0,0);float y=clamp((w.y-rd.y*dot(rd,w))/max(1.-rd.y*rd.y,.001),-1.,-.02),k=length(ro+rd*dot(vec3(X,y,0)-ro,rd)-vec3(X,y,0));c+=I*exp(y*2.6)*(.42*smoothstep(.085,.045,k)+.16*exp(-k*9.));   // the lamp, reflected
  c*=smoothstep(15.,8.,tf);}
 vec3 A=vec3(X,.03,0),w0=ro-A;float dv=rd.y,sc=clamp((w0.y-dv*dot(rd,w0))/max(1.-dv*dv,.001),.05,.98);vec3 cp=A+vec3(0,sc,0);float ds=length(ro+rd*dot(cp-ro,rd)-cp);
 c+=I*(.030/(ds*ds*5.+.10)*.16+.09*exp(-ds*1.9));return c*smoothstep(1.,.62,q0.y)*smoothstep(-1.,-.55,q0.y)*smoothstep(R.x/R.y,R.x/R.y*.6,abs(q0.x));}
void main(){
 if(M>.5){vec3 c=(mark(gl_FragCoord.xy+vec2(-.35,-.15))+mark(gl_FragCoord.xy+vec2(.15,-.35))+mark(gl_FragCoord.xy+vec2(-.15,.35))+mark(gl_FragCoord.xy+vec2(.35,.15)))*.25;
  c*=vec3(1.,.985,.955);c=1.-exp(-c*1.5);o=vec4(vec3(10.,10.,11.)/255.+max(c+(hash(gl_FragCoord.xy)-.5)/140.*step(.002,c.r),0.),1.);return;}
 vec2 q=(gl_FragCoord.xy*2.-R)/R.y;vec3 ro=vec3(K.x*.3,1.72+K.y*.12,3.9);float fit=max(1.,.8*R.y/R.x);q.y-=.13;
 vec3 rd=normalize(vec3(q*fit,-2.05)),L=vec3(X,.46,.27);float t,hit=0.,tf=rd.y<-.001?-ro.y/rd.y:60.;vec2 g=vec2(0);
 t=rd.y<-.001?max(0.,(.45-ro.y)/rd.y):60.;
 if(t<16.)for(int i=0;i<54;i++){g=field(ro+rd*t);if(g.x<.003){hit=1.;break;}t+=g.x*.92;if(t>tf||t>16.)break;}
 vec3 c=vec3(0),p,n=vec3(0,1,0);float al=.16;
 if(hit>.5){p=ro+rd*t;n=normal(p);al=.92*g.y;}else if(tf<16.){t=tf;p=ro+rd*tf;}
 if(t<16.){vec3 d=L-p;float m=length(d);d/=m;float at=I/(1.+m*m*.42),df=max(dot(n,d),0.),sh=df>0.&&at>.012?shadow(p+n*.012,L):0.;
  c+=al*df*sh*at*3.;
  if(hit>.5){float sp=pow(max(dot(n,normalize(d-rd)),0.),52.);c+=sp*sh*at*2.2*g.y;c+=pow(1.-max(dot(n,-rd),0.),3.)*(.03+.07*I)*g.y;c+=al*(.5+.5*n.y)*(.012+.023*I);}
  vec2 w=p.xz-U;c+=al*max(n.y,.25)*.30*exp(-dot(w,w)*.9);                     // the pointer carries a faint second light
  float z=length(p.xz-L.xz),ring=exp(-pow(z-P,2.)*9.)*step(.01,P);c+=al*ring*.6*I;
  c*=exp(-max(0.,-p.z)*.16)*smoothstep(16.,9.,t);}
 vec3 A=vec3(X,.03,L.z),w0=ro-A;float dv=rd.y,sc=clamp((w0.y-dv*dot(rd,w0))/max(1.-dv*dv,.001),.05,.78);vec3 cp=A+vec3(0,sc,0);float ds=length(ro+rd*dot(cp-ro,rd)-cp);
 c+=I*(1.+.7*exp(-P*1.2)*step(.01,P))*(.030/(ds*ds*5.+.10)*.16+.10*exp(-ds*2.2));      // bloom; the lamp itself is drawn by the page
 c=c*vec3(1.,.985,.955);c=1.-exp(-c*1.55);c+=(hash(gl_FragCoord.xy)-.5)/160.;
 o=vec4(vec3(10.,10.,11.)/255.+max(c,vec3(0)),1.);}`;
  // The same camera, so the page can place the real lamp inside the scene.
  const inScene = (cv, M, k, x) => {
    const b = cv.getBoundingClientRect(), fit = M ? Math.max(.82, 1.75 * b.height / b.width) : Math.max(1, .8 * b.height / b.width), ro = M ? [.78 + k[0] * .7, 2.3 + k[1] * .3, 5.4] : [k[0] * .3, 1.72 + k[1] * .12, 3.9];
    const s = (M ? 2.5 : 2.05) / fit / (ro[2] - (M ? 0 : .27)) * b.height / 2, y = v => b.top + b.height / 2 - (v - ro[1]) * s - (M ? .78 / fit : .13) * b.height / 2, top = y(M ? 1.03 : .81), bot = y(M ? .02 : .03);
    return { x: b.left + b.width / 2 + (x - ro[0]) * s, y: (top + bot) / 2, w: (M ? .15 : .068) * s, h: bot - top, halo: 0, rigid: true };
  };

  const plain = $("#plain"), hero = { row: 0, rowTo: 0, at: -1.5, to: -1.5, wr: -9, P: 0, I: still ? 1 : 0, cam: [0, 0], pt: [99, 0], on: false };
  if (still) hero.at = hero.to = hero.wr = .6;
  const mac = $("#mac"), lim = () => Math.min(2.9, mac.offsetWidth / plain.clientHeight * 1.12);
  const accept = n => { hero.to += .62 * Math.min(n, 4); hero.P = .05; if (hero.to > lim()) { hero.rowTo++; hero.to = -lim() + .5; hero.wr = -9; } };
  let sig = "";
  shader(plain, LIGHT, (gl, u, t, dt) => {
    const b = plain.getBoundingClientRect(), h = hero, mx = (mouse.x / vw - .5) * 2, my = (mouse.y - b.top) / b.height, live = mouse.seen && my > -.2 && my < 1.3;
    if (!still) { h.cam[0] += (mx - h.cam[0]) * .05; h.cam[1] += (clamp(.5 - my, -1, 1) - h.cam[1]) * .05; if (live) { if (h.pt[0] > 50) h.pt = [mx * 3, (my - .62) * 9]; h.pt[0] += (mx * 3 - h.pt[0]) * .09; h.pt[1] += ((my - .62) * 9 - h.pt[1]) * .09; } }
    const now = [h.at, h.wr, h.row, h.P, h.I, ...h.pt, ...h.cam].map(v => v.toFixed(3)).join(); if (now === sig) return false; sig = now;
    gl.uniform1f(u("X"), h.at); gl.uniform1f(u("W"), h.wr); gl.uniform1f(u("C"), h.row); gl.uniform1f(u("P"), h.P); gl.uniform1f(u("M"), 0); gl.uniform1f(u("I"), h.I); gl.uniform2f(u("U"), ...h.pt); gl.uniform2f(u("K"), ...h.cam);
  }, 1.5e6);
  const heroStep = dt => {
    const h = hero, k = 1 - Math.exp(-dt * 5.5); h.at += (h.to - h.at) * k; h.row += (h.rowTo - h.row) * (1 - Math.exp(-dt * 3.6)); if (Math.abs(h.rowTo - h.row) < .002) h.row = h.rowTo;
    if (h.rowTo === h.row || h.at < h.to + .1) h.wr = Math.max(h.wr, Math.min(h.at, h.to));
    if (h.P) { h.P += dt * 3.4; if (h.P > 9) h.P = 0; } h.I += ((h.on ? 1 : 0) - h.I) * (1 - Math.exp(-dt * (h.on ? 7 : 4.5))); if (h.I < .002) h.I = 0;
  };

  const moon = $("#moon"), end = { x: -1.62, I: still ? 1 : 0, cam: [0, 0], on: false }; let sig2 = "";
  shader(moon, LIGHT, (gl, u, t, dt) => {
    const now = [end.x, end.I, ...end.cam].map(v => v.toFixed(3)).join(); if (now === sig2) return false; sig2 = now;
    gl.uniform1f(u("X"), end.x); gl.uniform1f(u("W"), 9); gl.uniform1f(u("C"), 0); gl.uniform1f(u("P"), 0); gl.uniform1f(u("M"), 1); gl.uniform1f(u("I"), end.I); gl.uniform2f(u("U"), 99, 0); gl.uniform2f(u("K"), ...end.cam);
  }, 1.3e6);

  /* The air behind everything: warped haze and dust, bright only where the lamp is. Drawn every other frame. */
  const air = { I: still ? .5 : 0, n: 0 };
  shader($("#air"), `
uniform vec2 L,V;uniform float I,Y;
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return s;}
float dust(vec2 p,float z,float k){p/=z;vec2 i=floor(p),f=fract(p)-.5;float h=hash(i+k);vec2 c=.34*vec2(sin(T*(.10+.12*h)+h*40.),cos(T*(.08+.1*h)+h*70.));return step(.62,h)*smoothstep(.045,.0,length(f-c)*(.6+h))*(.55+.45*sin(T*(.5+h)+h*90.));}
void main(){vec2 p=gl_FragCoord.xy/R*V;p.y=V.y-p.y;vec2 d=p-L;float r=length(d*vec2(.8,1.))/(560.*clamp(V.x/1300.,.6,1.4));
 vec2 q=(p+vec2(0,Y*.35))/520.;vec2 w=vec2(fbm(q*1.4+T*.022),fbm(q*1.4+7.-T*.018));float n=smoothstep(.22,.78,fbm(q*1.2+w*1.3+vec2(T*.012,0)));
 float g=.115*exp(-r*r*1.9)+.075*exp(-r*1.2);vec3 c=mix(vec3(.55,.68,.96),vec3(1.,.975,.925),clamp(g*8.,0.,1.))*(g*(.06+1.1*n)*I+.022*n*(.35+.65*I));
 float s=dust(p+vec2(0,Y*.55)+w*60.,96.,1.)+.7*dust(p+vec2(0,Y*.8)-w*40.,61.,5.);c+=vec3(1.,.97,.9)*s*(.07+3.2*g)*I;
 o=vec4(vec3(10.,10.,11.)/255.+c+(hash(gl_FragCoord.xy+fract(T))-.5)/255.,1.);}`, (gl, u, t) => {
    if (air.I < .004 && air.day || ++air.n % 2 && !still) return false;
    gl.uniform2f(u("L"), still ? vw / 2 : lamp.vx0, still ? vh * .35 : lamp.vy0); gl.uniform2f(u("V"), vw, vh); gl.uniform1f(u("I"), air.I); gl.uniform1f(u("Y"), still ? 0 : scrollY);
  }, 5.2e5);

  /* ---------- Liquid metal inside a closing wall ---------- */
  const N = 11, METAL = `
uniform vec3 A[${N}];uniform float F;                                               // x, y, radius of each drop; how eagerly they join
float map(vec3 p){float s=0.,m=9.,k=15.64/F;                                         // k: size of the box, so small drops get small ripples
 for(int i=0;i<${N};i++){float l=length(p-vec3(A[i].xy,0))-A[i].z;m=min(m,l);s+=exp(-l*F);}
 if(m>.5)return m-.25;p/=k;return -log(max(s,1e-20))/F+k*(.0062*sin(p.x*4.+T*1.3+p.z*2.)*sin(p.y*4.7-T*1.1)+.003*sin(p.x*8.6-T*1.9));}
float box(vec2 p,vec2 c,vec2 h,float s){vec2 q=abs(p-c)-h;return smoothstep(s,-s,max(q.x,q.y));}
float env(vec3 d){vec2 p=vec2(d.x,d.y)/(abs(d.z)*.55+.62);float v=.012+.05*smoothstep(-.2,1.,d.y);
 v+=smoothstep(.03,.16,p.y)*(.20+.62*smoothstep(.1,1.05,p.y))+.42*smoothstep(-.30,-1.15,p.y);   // sky, dark horizon, floor
 v+=1.5*box(p,vec2(-.18+.1*sin(T*.21),.86),vec2(.95,.20),.10)+.6*box(p,vec2(1.22,.1),vec2(.08,.6),.05);
 v+=2.2*box(p,vec2(-1.12,.05),vec2(.055,.62),.045);                                              // the lamp, standing to the left
 return v+.42*exp(-pow((d.y+.16)*8.,2.))*smoothstep(-.9,.4,d.x)+.26*box(p,vec2(.2,-.95),vec2(.7,.10),.16);}
void main(){vec2 q=(gl_FragCoord.xy*2.-R)/R.y;float near=9.;for(int i=0;i<${N};i++)near=min(near,length(q-A[i].xy)-A[i].z);if(near>.13){o=vec4(0);return;}
 vec3 ro=vec3(q,1.2),rd=normalize(vec3(q*.03,-1.));float t=.7,d=1.,best=9.,px=2./R.y;
 for(int i=0;i<40;i++){d=map(ro+rd*t);best=min(best,d);if(d<.0014){best=0.;break;}if(t>1.7)break;t+=d*.86;}
 if(d<.01)for(int i=0;i<4;i++)t+=map(ro+rd*t)*.9;
 float a=smoothstep(px*1.4,0.,best);if(a<=0.){o=vec4(0);return;}
 vec3 p=ro+rd*t;vec2 e=vec2(.004,0);vec3 n=normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));
 if(best>.0014)n=normalize(vec3(n.xy,.03));vec3 r=reflect(rd,n);float f=pow(1.-max(dot(n,-rd),0.),4.);
 vec3 c=vec3(env(r+vec3(0,.012,0)),env(r),env(r-vec3(0,.014,0)))*mix(.86,1.25,f)+.03*(.5+.5*n.y);
 c*=.62+.38*smoothstep(-.15,.18,map(p+vec3(0,-.24,.06)*15.64/F)*F/15.64);c*=vec3(1.,.985,.955);c=c/(1.+c*.24)+(hash(gl_FragCoord.xy)-.5)/200.;
 a*=smoothstep(1.,.78,abs(q.y));o=vec4(max(c,0.)*a,a);}`;
  const metal = $("#metal"), wall = $("#wall"), edge = $("#edge"), ledger = $("#ledger"), box = { x: 0, y: 0, w: 0, h: 0, r: 0, p: 0, hs: .6 };
  const drops = Array.from({ length: N }, (_, i) => ({ x: Math.cos(i * 2.4) * .9 * Math.sqrt((i + .5) / N) * 1.4, y: Math.sin(i * 2.4) * .8 * Math.sqrt((i + .5) / N), vx: 0, vy: 0, f: .15 + .034 * (i * 7 % 5), r: .1 }));
  const wallStep = () => {
    const r = edge.getBoundingClientRect(), h = $(".stick", edge).offsetHeight, p = still ? 1 : clamp(-r.top / (r.height - h)), u = still ? 1 : io((p - .05) / .5), slim = vw <= 900, inner = ledger.clientWidth;
    const W = slim ? Math.min(vw - 52, (vw - 12) / 1.1) : Math.min(inner * .5, h * .98, 900), D = W * (slim ? .76 : .645), bx = slim ? (vw - W) / 2 : (vw + inner) / 2 - W * 1.03, by = slim ? h * .8 - D : (h - D) / 2, o = Math.max(vw, h) * .06, k = sm((u - .62) / .36);
    Object.assign(box, { p, x: mix(-o, bx, u), y: mix(-o, by, u), w: mix(vw + 2 * o, W, u), h: mix(h + 2 * o, D, u), r: mix(0, W * .036, sm(u * 1.6)), b: k * Math.max(6, W * .0145), hs: Math.sqrt(W * D) / h * 1.02, fx: bx + W / 2, H: h, top: r.top <= 0 ? Math.min(0, r.bottom - h) : r.top });
    wall.style.cssText = `transform:translate(${box.x}px,${box.y}px);width:${box.w}px;height:${box.h}px;border-radius:${box.r}px;opacity:${sm(p / .22)};--bz:${box.b.toFixed(1)}px;--k:${k.toFixed(3)};` + `--mx:${(lamp.vx0 - box.x).toFixed(0)}px;--my:${(lamp.vy0 - box.top - box.y).toFixed(0)}px`;
  };
  shader(metal, METAL, (gl, u, t, dt) => {
    const H2 = box.H / 2, cx = (box.x + box.w / 2 - vw / 2) / H2, cy = -(box.y + box.h / 2 - H2) / H2, hx = (box.w / 2 - box.b) / H2, hy = (box.h / 2 - box.b) / H2, co = Math.max(0, box.r - box.b) / H2, n = 2, my = mouse.y - box.top, near = mouse.seen && my > 0 && my < box.H, tight = sm((box.p - .1) / .4);
    const wide = vw > 900, cf = wide ? (box.fx - vw / 2) / H2 : 0, gx = near ? (wide ? clamp((mouse.x - vw / 2) / H2, cf - box.hs * .5, cf + box.hs * .5) : (mouse.x - vw / 2) / H2) : (wide ? cf : cx) + Math.sin(t * .6) * box.hs * .4, gy = near ? -(my - H2) / H2 : cy + Math.cos(t * .47) * hy * .5, h = Math.min(dt || .016, .033) / n;
    for (let k = 0; k < n; k++) drops.forEach((b, i) => {
      b.r = box.hs * b.f; const tx = mix(cf * .5 + Math.sin(i * 2.1 + t * .13) * hx * (wide ? .55 : .72), gx, near ? Math.max(tight, .55) : tight), ty = mix(Math.cos(i * 1.3 + t * .17) * hy * .66, gy, near ? Math.max(tight, .55) : tight);
      b.vx += (tx - b.x) * 3.1 * h; b.vy += (ty - b.y) * 3.1 * h;
      drops.forEach((c, j) => { if (i === j) return; const dx = b.x - c.x, dy = b.y - c.y, d = Math.hypot(dx, dy) || .01, o = (b.r + c.r) * 1.05 - d; if (o > 0) { b.vx += dx / d * o * 46 * h; b.vy += dy / d * o * 46 * h; } });
      const q = Math.exp(-h * 1.6); b.vx *= q; b.vy *= q; b.x += b.vx * h; b.y += b.vy * h;
      // the wall: a rounded rectangle nothing gets through
      const m = b.r * 1.13, lx = Math.max(.001, hx - m), ly = Math.max(.001, hy - m), rc = Math.max(0, co - m); let x = b.x - cx, y = b.y - cy;
      if (Math.abs(x) > lx) { x = Math.sign(x) * lx; b.vx *= -.4; } if (Math.abs(y) > ly) { y = Math.sign(y) * ly; b.vy *= -.4; }
      const ex = Math.abs(x) - (lx - rc), ey = Math.abs(y) - (ly - rc), l = Math.hypot(ex, ey); if (ex > 0 && ey > 0 && l > rc) { x = Math.sign(x) * (lx - rc + ex / l * rc); y = Math.sign(y) * (ly - rc + ey / l * rc); }
      b.x = cx + x; b.y = cy + y;
    });
    gl.uniform3fv(u("A"), drops.flatMap(b => [b.x, b.y, b.r])); gl.uniform1f(u("F"), 17 / box.hs * .92);
  }, 1.9e6);

  /* ---------- 2. The sentence the lamp writes as you scroll ---------- */
  const say = $("#say"), state = $("#state"), sw = words(state, state.textContent.trim(), still);
  let sayAt = 0;
  const sayStep = () => {
    const r = say.getBoundingClientRect(), k = clamp((-r.top / (r.height - vh) - .02) / .88) * sw.length; if (k === sayAt && sayAt) return; sayAt = k || 1e-6;
    sw.forEach((s, i) => { s.classList.toggle("pill", i > k - .45); shade(s, Math.max(0, i - k)); });
  };
  const sayPen = () => {
    const i = Math.min(sw.length - 1, Math.floor(sayAt)), w = sw[i], r = state.getBoundingClientRect(), fs = parseFloat(getComputedStyle(state).fontSize), b = say.getBoundingClientRect();
    return { x: r.left + w.offsetLeft + w.offsetWidth * Math.min(1, sayAt - i) + fs * .08, y: r.top + w.offsetTop + w.offsetHeight / 2 + fs * .02, w: Math.max(4, fs * .06), h: fs * .92, halo: 1, fixed: b.top <= 0 && b.bottom >= vh, quick: true };
  };

  /* ---------- 3. Context: what you switch on flies into the sentence ---------- */
  const src = $("#src"), out = $("#out"), desk = $("#desk"), parts = { words: "from Humberto Delgado", screen: "at 14:20 on Friday.", copied: "I’ll be at door 4, arrivals.", style: "Can’t wait!" };
  const compose = first => {
    const on = {}; $$("input", src).forEach(i => { on[i.name] = i.checked; $(`[data-for=${i.name}]`).classList.toggle("dim", !i.checked); });
    const old = new Map($$("span", out).map(s => [s.dataset.k, s.getBoundingClientRect()]));
    const list = "Perfect, I’ll pick you up".split(" ").map((w, i) => ["lead" + i, w, ""]);
    ["words", on.screen ? "screen" : "plain", "copied", "style"].forEach(k => { if (k === "plain" || on[k]) (parts[k] || "when you get in.").split(" ").forEach((w, i) => list.push([k + i, w, k])); });
    out.replaceChildren(...list.map(([k, w, from]) => { const s = document.createElement("span"); s.dataset.k = k; s.textContent = w; if (from) s.className = "new"; s.dataset.from = from; return s; }));
    if (still || first) return; const base = desk.getBoundingClientRect(), fresh = {};
    $$("span", out).forEach(s => {
      const r = s.getBoundingClientRect(), o = old.get(s.dataset.k);
      if (o) { if (Math.hypot(o.left - r.left, o.top - r.top) > 1) s.animate([{ transform: `translate(${o.left - r.left}px,${o.top - r.top}px)` }, { transform: "none" }], { duration: 620, easing: "cubic-bezier(.16,1,.3,1)" }); return; }
      const k = s.dataset.from, mark = $(`[data-for=${k}] mark`), n = fresh[k] = (fresh[k] || 0) + 1, wait = n * 58;
      if (!mark) return s.animate([{ opacity: 0, filter: "blur(8px)" }, { opacity: 1, filter: "none" }], { duration: 600, delay: wait, fill: "backwards", easing: "cubic-bezier(.16,1,.3,1)" });
      const m = mark.getBoundingClientRect(), total = parts[k].split(" ").length, x0 = m.left - base.left + m.width * (n - 1) / total, y0 = m.top - base.top + m.height / 2 - 6, x1 = r.left - base.left, y1 = r.top - base.top + r.height / 2 - 6, f = document.createElement("i"); f.className = "fly";
      f.style.cssText = `width:${r.width}px;height:13px`; desk.append(f); const w0 = m.width / total / r.width * .9;
      f.animate([{ transform: `translate(${x0}px,${y0}px) scaleX(${w0})`, opacity: 0 }, { opacity: 1, offset: .12 }, { transform: `translate(${mix(x0, x1, .4) + 26}px,${mix(y0, y1, .28) - 20}px) scale(1,1.25)`, offset: .45 }, { transform: `translate(${x1}px,${y1}px)`, opacity: 1, offset: .9 }, { transform: `translate(${x1}px,${y1}px) scale(1.02,2)`, opacity: 0 }], { duration: 880, delay: wait, fill: "both", easing: "cubic-bezier(.5,0,.2,1)" }).onfinish = () => f.remove();
      s.animate([{ opacity: 0, color: "#fff", filter: "blur(7px)" }, { opacity: 1, color: "#fff", filter: "none", offset: .5 }, {}], { duration: 900, delay: wait + 690, fill: "backwards", easing: "cubic-bezier(.16,1,.3,1)" });
    });
  };
  let touched = still;
  const showSources = () => { if (touched || showSources.ran) return; showSources.ran = true; [["words", 700], ["style", 2400]].forEach(([n, ms]) => setTimeout(() => { if (touched) return; const i = $(`[name=${n}]`, src); i.checked = true; i.dispatchEvent(new Event("change", { bubbles: true })); }, ms)); };
  // What can be played with plays itself once, until somebody does.
  const tour = (root, steps) => { let ran = false, used = still; const stop = () => { used = true; root.classList.add("used"); }; ["pointerdown", "keydown"].forEach(n => root.addEventListener(n, e => { if (e.key !== "Tab") stop(); })); return () => { if (ran) return; ran = true; steps.forEach(([ms, f]) => setTimeout(() => used || f(), ms)); }; };
  src.addEventListener("change", e => { if (e.isTrusted) { touched = true; out.setAttribute("aria-live", "polite"); } compose(); if (e.target.checked) { const d = $(`[data-for=${e.target.name}]`); d.classList.add("flash"); setTimeout(() => d.classList.remove("flash"), 700); } }); compose(true);
  const tail = (el, o) => { const r = el.getBoundingClientRect(), fs = parseFloat(getComputedStyle(el).fontSize); return Object.assign({ x: r.right + fs * .12, y: r.top + r.height / 2, w: Math.max(3, fs * .07), h: fs * 1.02, halo: .75 }, o); };

  /* ---------- 4. Length ---------- */
  const big = $("#big"), rng = $("#len"), slide = $(".slide"), rail = $(".rail"), lw = words(big, big.textContent.trim(), true); rail.innerHTML = "<i></i>".repeat(15); const dots = $$("i", rail); let was = 15;
  const setLen = () => {
    const l = S.lengths[rng.value - 1], n = l[1]; slide.style.setProperty("--at", n / 15 * 100 + "%"); $("#lname").textContent = l[0]; $("#lsize").textContent = l[2]; rng.setAttribute("aria-valuetext", l[0] + ", " + l[2]);
    lw.forEach((w, i) => { w.style.setProperty("--dl", (n > was ? Math.max(0, i - was) : Math.max(0, was - 1 - i)) * 34 + "ms"); w.classList.toggle("pill", i >= n); shade(w, Math.max(0, i - n)); });
    dots.forEach((d, i) => { d.classList.toggle("on", i < n); d.style.transitionDelay = Math.abs(i - was) * 18 + "ms"; }); was = n;
  };
  rng.oninput = setLen;
  const drag = e => { const r = slide.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 15; let b = 0; S.lengths.forEach((l, i) => { if (Math.abs(l[1] - x) < Math.abs(S.lengths[b][1] - x)) b = i; }); if (rng.value != b + 1) { rng.value = b + 1; setLen(); } };
  rng.addEventListener("pointerdown", e => { if (e.pointerType === "mouse") e.preventDefault(); rng.focus({ preventScroll: true }); rng.setPointerCapture(e.pointerId); drag(e); });
  rng.addEventListener("pointermove", e => { if (rng.hasPointerCapture(e.pointerId)) drag(e); });
  lw.forEach((w, i) => { w.onclick = () => { rng.value = S.lengths.findIndex(l => i < l[1]) + 1; setLen(); }; }); setLen();

  const showLen = tour($("#length .lens"), [[1000, 4], [2700, 1], [4300, 3]].map(([ms, v]) => [ms, () => { rng.value = v; setLen(); }]));

  /* ---------- 5. Rewrite ---------- */
  const seg = $("#seg"), rw = $("#rw"), typo = s => s.replace(/'/g, "’"); let turn = 0, opened = 0; $("#was").textContent = S.before;
  seg.innerHTML = '<span class="thumb"></span><span class="try" aria-hidden="true">Pick another</span>' + S.rewrites.map((r, i) => `<label><input class="vh" type="radio" name="rw" value="${i}"${i ? "" : " checked"}>${r[0]}</label>`).join("");
  const thumb = $(".thumb", seg), place = () => { const l = $("input:checked", seg).parentNode; thumb.style.cssText = `width:${l.offsetWidth}px;height:${l.offsetHeight}px;transform:translate(${l.offsetLeft}px,${l.offsetTop}px)`;
    const all = $$("label", seg), n = all[(all.indexOf(l) + 1) % all.length], to = n.offsetTop > all[0].offsetTop ? all[l === all[1] ? 0 : 1] : n; seg.style.setProperty("--tx", Math.max(56, to.offsetLeft + to.offsetWidth / 2) + "px"); };
  words(rw, typo(S.rewrites[0][1]), true);
  seg.onchange = e => {
    place(); if (e.isTrusted) rw.setAttribute("aria-live", "polite"); const id = ++turn, t = typo(S.rewrites[+e.target.value][1]); if (still) return words(rw, t, true);
    const ws = $$(".pw", rw); ws.forEach((w, i) => { w.style.setProperty("--dl", (ws.length - 1 - i) * 18 + "ms"); w.style.setProperty("--p", "var(--g2)"); w.classList.add("pill"); }); opened = -performance.now();
    setTimeout(() => { if (id !== turn) return; const n = words(rw, t, false); n.forEach((w, i) => { w.style.setProperty("--p", "var(--g1)"); w.style.setProperty("--dl", 60 + i * 46 + "ms"); }); opened = performance.now(); rw.offsetWidth; requestAnimationFrame(() => n.forEach(w => w.classList.remove("pill"))); }, 420 + ws.length * 14);
  };
  const showRw = tour(seg, [[1500, 1], [4200, 6], [7200, 3]].map(([ms, v]) => [ms, () => { const i = $$("input", seg)[v]; i.checked = true; i.dispatchEvent(new Event("change", { bubbles: true })); }]));
  const rwPen = () => { const ws = $$(".pw", rw), t = performance.now() - Math.abs(opened), i = !opened ? ws.length - 1 : opened < 0 ? Math.max(0, ws.length - 1 - Math.floor(t / 18)) : Math.min(ws.length - 1, Math.floor(t / 46)); return tail(ws[i], { quick: opened !== 0 && t < 1800 }); };

  /* ---------- 6. Tiles ---------- */
  const tiles = $$("#tiles>div"); let over = null, tile = null;
  tiles.forEach(d => { d.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") over = d; }); d.addEventListener("pointerleave", () => { over = null; }); });
  const tilePick = () => {
    let best = null, bd = 1e9; tiles.forEach((d, i) => { const r = d.getBoundingClientRect(), k = Math.abs(r.top + r.height / 2 - vh * .52) + (vw > 700 ? Math.abs(r.left + r.width / 2 - mouse.x) * .12 : 0); if (k < bd) { bd = k; best = d; } });
    const next = over || best; if (next !== tile) { tile && tile.classList.remove("on"); (tile = next).classList.add("on"); }
    const d = $("[data-dock]", tile), r = d.getBoundingClientRect(), bare = d.tagName === "U"; return { x: r.right + (bare ? 0 : 6), y: r.top + r.height / 2, w: 5, h: bare ? r.height : r.height * .86, halo: .8 };
  };

  /* ---------- 8. Dusk to day ---------- */
  const dusk = $("#dusk"), flood = $("#flood"), day = $("#day"), setup = $("#setup"), lastEl = $(".last"), theme = $("meta[name=theme-color]"); let dawn = 0;
  const duskStep = dt => {
    const r = dusk.getBoundingClientRect(), h = $(".stick", dusk).offsetHeight, p = clamp(-r.top / (r.height - h)), f = clamp((p - .30) / .52); dawn = f;
    end.on = active.kind === "dusk" && lamp.near; end.I += ((end.on ? 1 : 0) * (1 + f * 3) * (1 - sm((f - .12) / .3)) - end.I) * (1 - Math.exp(-dt * 5)); if (end.I < .002) end.I = 0; end.cam[0] += ((mouse.x / vw - .5) * 1.1 - end.cam[0]) * .05; end.cam[1] = -clamp(r.top / h, -1, 1) * .8;
    if (!f) flood.style.clipPath = "";
    lastEl.style.opacity = still ? 1 : 1 - sm(f / .2); lastEl.style.transform = f ? `translateY(${(sm(f / .3) * 40).toFixed(1)}px)` : ""; setup.style.opacity = sm((f - .34) / .16);
    if (f > 0) {
      const l = inScene(moon, 1, end.cam, end.x), a = io(f / .5), b = io((f - .52) / .48), W1 = Math.min(vw * .9, 1600), H1 = Math.min(W1 * .36, h * .5), oy = Math.max(r.top, r.bottom - h > 0 ? 0 : r.bottom - h);
      const w = mix(mix(l.w, W1, a), vw + h * 1.06, b), hh = mix(mix(l.h, H1, a), h * 1.06, b), cx = mix(l.x, vw / 2, a), cy = mix(l.y - oy, h / 2, a);
      flood.style.clipPath = b === 1 ? "none" : `inset(${(cy - hh / 2).toFixed(1)}px ${(vw - cx - w / 2).toFixed(1)}px ${(h - cy - hh / 2).toFixed(1)}px ${(cx - w / 2).toFixed(1)}px round ${(hh / 2).toFixed(1)}px)`;
    }
    const light = f > .9; if (light !== duskStep.light) { duskStep.light = light; theme.content = light ? "#f4f2ed" : "#0a0a0b"; nav.classList.toggle("noon", light); document.documentElement.style.background = light ? "#f4f2ed" : ""; }
  };

  /* ---------- The lamp ---------- */
  const lampEl = $("#lamp"), barEl = $(".bar-l", lampEl), halo = $(".halo", lampEl);
  const lamp = { x: vw / 2, y: vh / 2 + scrollY, sx: 0, sy: 0, w: 4, h: 60, halo: 0, a: 0, fixed: false, near: false, vx0: vw / 2, vy0: vh / 2 };
  const top = (el, k) => () => el.getBoundingClientRect().top < vh * k;
  const heading = id => { const h = H(id); return { kind: "head", h, on: top(h.el, .8), get: (dt, near) => write(h, dt, near) }; };
  const docks = [
    { kind: "hero", h: H("#top"), on: () => true, get: (dt, near) => { const h = H("#top"); return h.done ? inScene(plain, 0, hero.cam, hero.at) : intro(h, dt, near); } },
    { kind: "say", on: top(say, .7), get: sayPen },
    heading("#context"), { kind: "out", on: top(out, .72), get: () => tail(out.lastElementChild) },
    heading("#length"), { kind: "grip", on: top(slide, .86), get: () => { const r = slide.getBoundingClientRect(); return { x: r.left + r.width * S.lengths[rng.value - 1][1] / 15, y: r.top + 36, w: 10, h: 64, halo: 1, quick: true }; } },
    heading("#rewrite"), { kind: "rw", on: top(rw, .66), get: rwPen },
    heading("#quiet"), { kind: "tiles", on: top($("#tiles"), .56), get: tilePick },
    { kind: "edge", h: H("#edge"), on: top(edge, .55), get: (dt, near) => {
      const h = H("#edge"), b = edge.getBoundingClientRect(), fixed = b.top <= 0 && b.bottom >= box.H; if (box.p > .015 && !h.done) return Object.assign(write(h, dt, near), { fixed });
      const slim = vw <= 900, l = h.lines[1] || h.lines[0]; return { x: slim ? Math.max(12, box.x - 11) : Math.max(h.done ? h.el.getBoundingClientRect().left + l.x1 + 44 : vw * .05, box.x - 30), y: box.top + box.y + box.h / 2, w: slim ? 6 : 9, h: Math.min(box.h * .62, box.H * .5), halo: .9, fixed, quick: box.p > .02 };
    } },
    { kind: "ledger", on: top($("#ledger"), .5), get: () => { const e = $("#ledger h3"), r = document.createRange(); r.selectNodeContents(e); const q = r.getBoundingClientRect(); return { x: q.right + 7, y: q.top + q.height / 2, w: 4, h: 28, halo: .7 }; } },
    { kind: "dusk", h: H("#dusk"), on: top(dusk, .55), get: () => { const b = dusk.getBoundingClientRect(); if (lamp.near) finish(H("#dusk")); return Object.assign(inScene(moon, 1, end.cam, end.x), { fixed: b.top <= 0 && b.bottom >= vh, gone: dawn > .02 }); } },
    { kind: "setup", on: () => dawn > .52, get: () => { const r = document.createRange(); r.selectNodeContents(setup.lastChild); const q = r.getBoundingClientRect(), fs = parseFloat(getComputedStyle(setup).fontSize); return { x: q.right + fs * .095, y: q.top + q.height / 2, w: fs * .062, h: fs * .86, halo: 0, ink: true, fixed: dusk.getBoundingClientRect().bottom >= vh, rigid: true, snap: true }; } },
    heading("#need"), heading("#questions")
  ];
  let active = docks[0], lit = $$(".lit"), last = null;
  function lampStep(dt) {
    let i = 0; docks.forEach((d, k) => { if (d.on()) i = k; }); active = docks[i]; docks.forEach((d, k) => { if (d.h && k < i) finish(d.h); });
    const sy = scrollY, L = lamp; if (last !== active) { last = active; L.lock = false; L.since = 0; ({ out: showSources, grip: showLen, rw: showRw })[active.kind]?.(); } L.since += dt;
    let cy = L.fixed ? L.y : L.y - sy; const T = active.get(dt, L.near);
    if (!!T.fixed !== L.fixed) { L.y = T.fixed ? cy : cy + sy; L.fixed = !!T.fixed; lampEl.style.position = L.fixed ? "fixed" : "absolute"; }
    const ty = L.fixed ? T.y : T.y + sy;
    if (T.snap && !L.lock) { L.x = T.x; L.y = ty; L.w = T.w; L.h = 0; L.sx = L.sy = 0; }
    if (T.rigid && L.lock) { L.x = T.x; L.y = ty; L.sx = L.sy = 0; }
    else { const w = active.h && !active.h.done && L.near, k = w ? 1400 : T.quick && L.lock ? 420 : 150, c = 2 * Math.sqrt(k) * (w ? 1 : .86), n = 4, h = dt / n; for (let j = 0; j < n; j++) { L.sx += ((T.x - L.x) * k - L.sx * c) * h; L.sy += ((ty - L.y) * k - L.sy * c) * h; L.x += L.sx * h; L.y += L.sy * h; } }
    const far = Math.hypot(T.x - L.x, ty - L.y); L.near = far < 46 || (L.near && far < 160) || L.since > 1.1; if (far < 3) L.lock = true;
    const e = 1 - Math.exp(-dt * 9); L.w += (T.w - L.w) * e; L.h += (T.h - L.h) * e; L.halo += (T.halo - L.halo) * e * .7; cy = L.fixed ? L.y : L.y - sy; L.vx0 = L.x; L.vy0 = cy;
    L.a += ((T.gone ? 0 : 1) - L.a) * (T.gone ? 1 : e);
    const lean = clamp(L.sx * .006, -16, 16), stretch = 1 + Math.min(.35, Math.abs(L.sy) * .00012);
    const css = `translate3d(${L.x.toFixed(2)}px,${L.y.toFixed(2)}px,0)|${L.w.toFixed(1)}|${(L.h * stretch).toFixed(1)}|${lean.toFixed(1)}|${L.a.toFixed(2)}|${L.halo.toFixed(2)}|${T.ink ? 1 : 0}`;
    if (css !== L.css || sy !== L.sy0) { // light everything it can reach
      const q = css.split("|"); if (css !== L.css) { lampEl.style.transform = q[0]; barEl.style.cssText = `width:${q[1]}px;height:${q[2]}px;transform:translate(-50%,-50%) rotate(${q[3]}deg)`; lampEl.style.opacity = q[4]; halo.style.opacity = q[5]; if ((q[6] === "1") !== L.ink) { L.ink = q[6] === "1"; lampEl.classList.toggle("ink", L.ink); halo.style.display = L.ink ? "none" : ""; } }
      L.css = css; L.sy0 = sy;
      heads.forEach(h => { if (h.day) return; const r = h.el.getBoundingClientRect(); if (r.bottom < -50 || r.top > vh + 50) return; h.el.style.setProperty("--lx", (L.x - r.left).toFixed(1)); h.el.style.setProperty("--ly", (cy - r.top).toFixed(1)); });
      lit.forEach(p => { const r = p.getBoundingClientRect(); if (r.bottom < -80 || r.top > vh + 80) return; const s = p.style; s.setProperty("--mx", (L.x - r.left).toFixed(0) + "px"); s.setProperty("--my", (cy - r.top).toFixed(0) + "px"); s.setProperty("--sx", clamp((r.left + r.width / 2 - L.x) * .07, -56, 56).toFixed(1)); s.setProperty("--sy", clamp((r.top + r.height / 2 - cy) * .09, -44, 60).toFixed(1)); s.setProperty("--ml", L.a.toFixed(2)); });
    }
  }

  /* ---------- One loop ---------- */
  const layout = () => { vw = document.documentElement.clientWidth; vh = innerHeight; heads.forEach(measure); place(); L0(); };
  const comp = $(".composer"), stage = $(".stage"), L0 = () => { const y = mac.offsetTop + mac.clientTop; stage.style.cssText = `--ch:${stage.clientHeight - y - comp.offsetTop}px;--mt:${y}px;--ml:${mac.offsetLeft + mac.clientLeft}px`; };
  let prev = 0, running = false; const deck = $(".stage>.deck"), light = () => duskStep.light;
  function frame(now) {
    requestAnimationFrame(frame); if (document.hidden) { prev = now; return; }
    const dt = Math.min(.05, (now - prev) / 1000 || .016), t = now / 1000; prev = now; nav.classList.toggle("shut", scrollY > 60);
    hero.on = active.kind === "hero" && H("#top").done && lamp.near; if (hero.on && !hero.lit) { hero.lit = true; hero.P = .05; }
    if (scrollY < vh * 1.3) heroStep(dt);
    const near = el => { const r = el.getBoundingClientRect(); return r.top < vh && r.bottom > 0; };
    if (near(say)) sayStep(); if (near(edge) || !wall.style.width) wallStep(); if (near(dusk) || near(day) || duskStep.light) duskStep(dt);
    lampStep(dt); air.day = active.kind === "dusk" || active.kind === "setup" || light(); air.I += ((air.day ? 0 : active.kind === "hero" ? 1 : .8) - air.I) * (1 - Math.exp(-dt * 2.6));
    if (scrollY < vh) deck.style.setProperty("--dx", (lamp.x - vw / 2).toFixed(0)); scenes.forEach(s => { if (s.seen && !s.dead) s.draw(t, dt); });
  }
  const start = () => {
    if (running) return; running = true; layout(); new ResizeObserver(layout).observe(document.body);
    if (still) { // the lamp stands still in its two scenes
      const posts = [[plain, 0, hero, hero.at], [moon, 1, end, end.x]].map(a => { const i = document.createElement("i"); i.className = "bar-l"; a[0].after(i); return [i, ...a]; });
      const once = () => { wallStep(); posts.forEach(([i, cv, M, o, x]) => { const q = inScene(cv, M, o.cam, x), b = cv.parentNode.getBoundingClientRect(); i.style.cssText = `left:${q.x - b.left}px;top:${q.y - b.top}px;width:${q.w}px;height:${q.h}px`; }); scenes.forEach(s => s.draw(4, 0)); if (scenes.some(s => !s.ready && !s.dead)) setTimeout(once, 60); }; once(); addEventListener("resize", () => { sig = sig2 = ""; once(); }); }
    else { lampEl.classList.add("lit-up"); lamp.y = vh * .5 + scrollY; prev = performance.now(); requestAnimationFrame(frame); }
    // the halo is dithered by hand, because a plain gradient this dark shows bands
    if (!still) requestIdleCallback ? requestIdleCallback(glow) : setTimeout(glow, 200);
  };
  function glow() {
    const n = 520, c = document.createElement("canvas"), x = c.getContext("2d"), d = x.createImageData(c.width = c.height = n, n); for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 4) { const r = Math.hypot(i - n / 2, j - n / 2) / (n / 2), a = r < 1 ? (.115 * Math.exp(-r * r * 9) + .05 * Math.exp(-r * r * 2.6)) * (1 - r * r) * 255 : 0; d.data[k] = 255; d.data[k + 1] = 251; d.data[k + 2] = 240; d.data[k + 3] = a + Math.random(); }
    x.putImageData(d, 0, 0); c.toBlob(b => { halo.style.backgroundImage = `url(${URL.createObjectURL(b)})`; });
  }
  Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 900))]).then(start); document.fonts.ready.then(() => running && layout());

  /* ---------- The field ---------- */
  const LINES = [[["type", "Hi Priya, than"], ["tab", 4], ["all"], ["wait", 700], ["all"], ["wait", 2600]], [["type", "Can we mo"], ["tab", 3], ["all"], ["wait", 2400]], [["type", "Bom dia a todos, se"], ["tab", 3], ["all"], ["wait", 2400]]];
  let line = 0, had = 0; const demo = MRDemo($("#demo"), { onaccept: count, ondone: () => demo.play(LINES[++line % LINES.length]), onchange: v => { const k = v.split(/\s+/).filter(Boolean).length; if (k > had) accept(k - had); had = k; } });
  $("#demo .doc").onclick = () => $("#demo textarea").focus({ preventScroll: true }); $("#demo").addEventListener("pointerdown", () => $("#demo").classList.add("used")); $("#demo textarea").addEventListener("focus", () => $("#demo").classList.add("used"));
  const begin = () => H("#top").done ? setTimeout(() => demo.play(LINES[0]), still ? 0 : 700) : setTimeout(begin, 120); begin();
  if (matchMedia("(pointer:coarse)").matches) $("#demo .try").textContent = "Tap a key";

  // On a phone the download is no use, so the buttons hand the page over to the Mac.
  if (navigator.share && matchMedia("(pointer:coarse)").matches) ["hero-dl", "final-dl", "install-dl"].forEach(id => { const a = $("#" + id), s = $$("span", a); s[0].textContent = "Send this"; s[1].textContent = "to your Mac"; a.addEventListener("click", e => { e.preventDefault(); navigator.share({ title: document.title, url: location.href.split("#")[0] }).catch(() => {}); }); });
  window.MR = { docks, lamp, hero, end, box, heads, scenes, active: () => active.kind };
})();
