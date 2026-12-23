/* One lamp lights the whole page. It is the text caret: it writes each heading, then goes to work as the
   slider handle, the end of a rewrite, the light on the metal, and at last opens into the daylight page.
   What the visitor writes in the first field travels with it. Headings come half written, and Tab, a scroll or a
   moment's wait finishes them. One loop drives everything; scenes off screen cost nothing; the page scrolls by itself
   only when Tab asks it to. */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)], S = window.MRSample;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
  const io = x => (x = clamp(x), x < .5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2), sm = x => (x = clamp(x), x * x * (3 - 2 * x));
  const mouse = { x: innerWidth * .35, y: innerHeight * .5, seen: false };
  addEventListener("pointermove", e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.seen = e.pointerType !== "touch"; }, { passive: true });
  let vw = innerWidth, vh = innerHeight, sig = "", sig2 = "", running = false, armed = false; const nav = $(".nav");

  /* ---------- The hour: the lamp has the colour of the light outside ---------- */
  const LIGHTS = [["dawn", [1, .9, .84], "255 234 218", "#fff8f2", "#f2dccb"], ["day", [.95, .985, 1], "244 249 255", "#fff", "#e3e9f0"], ["gold", [1, .85, .6], "255 222 164", "#fff3dc", "#f2d09a"], ["night", [1, .94, .84], "255 243 220", "#fffaf0", "#eee2cb"]];
  const asked = /[?&]hour=(\d+)/.exec(location.search), hourNow = () => asked ? +asked[1] % 24 : new Date().getHours(), lightAt = h => h < 5 ? 3 : h < 9 ? 0 : h < 17 ? 1 : h < 20 ? 2 : 3;
  let tint = [1, .985, .955], lightNo = -1;
  const setLight = i => { const first = lightNo < 0; lightNo = i; const [, q, rgb, a, b] = LIGHTS[i], s = document.documentElement.style; tint = q; s.setProperty("--lit", rgb); s.setProperty("--bar1", a); s.setProperty("--bar2", b); sig = sig2 = ""; if (!first && !still) glow(); };
  const clock = $("#clock"), tick = () => { const d = new Date(), t = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); clock.innerHTML = "<b></b> "; clock.firstChild.textContent = d.toLocaleDateString("en", { weekday: "short" }); clock.append(t);
    $("#hour").textContent = `It’s ${t} where you are, so the lamp ${["has just been lit", "is as white as the day", "has turned to gold", "glows warm"][lightAt(hourNow())]}.`; };
  clock.onclick = () => setLight((lightNo + 1) % 4);   // the menu bar clock also turns the light

  /* ---------- What the visitor wrote. It lives in these variables and nowhere else ---------- */
  const wordsIn = t => t.split(/\s+/).filter(Boolean), STOCK = "Thanks for getting back to me so quickly.", mine = { text: "", typed: 0, bank: 0, taken: 0, on: false };
  const own = () => mine.on && wordsIn(mine.text).length > 1, phrase = () => {
    if (!own()) return STOCK;
    let w = []; for (const s of mine.text.replace(/\s+/g, " ").match(/[^.!?]+[.!?]*/g) || []) { w.push(...wordsIn(s)); if (w.length > 3) break; }
    const cut = w.length > 12, t = w.slice(0, 12).map(q => q.slice(0, 18)).join(" ").replace(cut ? /[,;:.!?]*$/ : /[,;:]*$/, ""); return cut ? t + "…" : /[.!?…]$/.test(t) ? t : t + (/^(can|could|would|will|shall|should|may|do|does|did|are|is|was|were|have|has|what|when|where|who|why|how|which)\b/i.test(t) ? "?" : ".");
  };

  /* ---------- Words as capsules ---------- */
  const words = (el, text, open) => {
    el.replaceChildren(...text.split(" ").flatMap(q => { const s = document.createElement("span"), b = document.createElement("b"); s.className = "pw" + (open ? "" : " pill"); b.textContent = q; s.append(b); return [s, " "]; }));
    return $$(".pw", el);
  };
  // Words close into capsules and open again as other words; from `split` on they are only suggested.
  const recast = (el, text, split, between) => {
    const id = el.turn = (el.turn || 0) + 1, grey = l => l.forEach((w, i) => w.classList.toggle("gh", i >= split)); if (still) { between && between(); return grey(words(el, text, true)); }
    const ws = $$(".pw", el); ws.forEach((w, i) => { w.style.setProperty("--dl", (ws.length - 1 - i) * 18 + "ms"); w.style.setProperty("--p", "var(--g2)"); w.classList.add("pill"); }); el.cast = -performance.now();
    setTimeout(() => { if (id !== el.turn) return; between && between(); const n = words(el, text, false); grey(n); n.forEach((w, i) => { w.style.setProperty("--p", i < split ? "var(--g1)" : "var(--g3)"); w.style.setProperty("--dl", 60 + i * 46 + "ms"); }); el.cast = performance.now(); el.offsetWidth; requestAnimationFrame(() => n.forEach(w => w.classList.remove("pill"))); }, 420 + ws.length * 14);
  };
  const castPen = el => { const ws = $$(".pw:not(.gh)", el), t = performance.now() - Math.abs(el.cast || 0), i = !el.cast ? ws.length - 1 : el.cast < 0 ? Math.max(0, ws.length - 1 - Math.floor(t / 18)) : Math.min(ws.length - 1, Math.floor(t / 46)); return tail(ws[i], { quick: !!el.cast && t < 1800 }); };
  const ramp = ["--g0", "--g1", "--g2", "--g3"], shade = (w, k) => w.style.setProperty("--p", `var(${ramp[Math.floor(k / 2) + 1] || "--g4"})`);

  /* ---------- Headings the lamp writes ---------- */
  const heads = $$(".g").map(el => {
    [...el.childNodes].forEach(n => {
      if (n.nodeType !== 3) return;
      n.replaceWith(...n.textContent.trim().split(/\s+/).flatMap(q => { const b = document.createElement("b"); b.textContent = q; return [b, " "]; }));
    });
    return { el, ws: $$("b", el).map(b => ({ el: b })), lines: [], at: 0, done: still, day: !!el.closest(".day"), keep: +el.dataset.cut || 1e3 };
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
    h.ws.forEach(w => { w.end = h.lines.slice(0, w.line).reduce((a, l) => a + l.x1 - l.x0, 0) + w.x + w.w - h.lines[w.line].x0; });
  };
  const textOf = l => l.map(w => w.el.textContent).join(" ");
  const finish = h => { if (!h.done) { if (h.at) count(textOf(h.ws.slice(h.keep))); tip.classList.remove("up"); h.done = true; h.at = 1; h.ws.forEach(w => { w.el.classList.remove("part"); w.el.classList.add("on"); }); } };
  const keep = (h, n) => { const from = h.keep; tip.textContent = n > 1 ? "`" : "Tab"; tap(n > 1 ? "all" : "tab"); h.keep = Math.min(h.ws.length, from + n); count(textOf(h.ws.slice(from, h.keep))); };
  // Where the lamp is after writing the fraction h.at of the heading, in viewport coordinates.
  const pen = h => {
    let d = h.at * h.len, i = 0; while (i < h.lines.length - 1 && d > h.lines[i].x1 - h.lines[i].x0) { d -= h.lines[i].x1 - h.lines[i].x0; i++; }
    const l = h.lines[i], r = h.el.getBoundingClientRect(); return { line: i, lx: l.x0 + d, x: r.left + l.x0 + d + h.fs * .095, y: r.top + l.y + h.fs * .02, w: Math.max(4, h.fs * .062), h: h.fs * .9, halo: .8, ink: h.day };
  };
  const write = (h, dt, near) => {
    if (!h.done && near) {
      const goal = h.keep < h.ws.length ? h.ws[h.keep - 1].end / h.len : 1; h.at = Math.min(goal, h.at + dt * 1150 / h.len / clamp(1150 / h.len, .55, 1)); const p = pen(h);
      h.ws.forEach(w => { if (w.line < p.line || (w.line === p.line && w.x + w.w * .4 < p.lx)) w.el.classList.add("on"); });
      if (h.at === 1) finish(h);
      else if (h.at === goal) { // the rest is suggested: it waits for Tab, and for people who only read it does not wait long
        if (!h.wait) { h.wait = 0; h.el.classList.add("sug"); tip.textContent = "Tab"; }
        const end = p.line === h.lines.length - 1; tip.style.top = (p.line && end ? h.fs * .5 + 10 : -h.fs * .45 - 46) + "px"; tip.classList.toggle("up", vw > 700 && (!p.line || end));   // never over another line
        h.wait += dt; if (!armed && h.wait > 1.15) { keep(h, h.once ? 99 : 1); h.once = true; h.wait = .75; }
      }
    }
    return pen(h);
  };
  // The menu bar counts the words finished on this page, as the app's own icon can. The last scene adds them up.
  const tallies = $$(".tally"), minis = $$(".mini"), sum = { words: 0, letters: 0, shown: 0, run: 0 }, show = v => tallies.forEach(t => { t.textContent = v; });
  const count = text => {
    const n = wordsIn(text).length, run = sum.run; if (!n) return; sum.words += n; sum.letters += text.length;
    if (still) return show(sum.shown = sum.words);
    for (let i = 1; i <= n; i++) setTimeout(() => { if (run !== sum.run) return; show(++sum.shown); tallies.forEach(t => t.animate([{ transform: "translateY(.7em)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 260, easing: "cubic-bezier(.16,1,.3,1)" })); }, (i - 1) * Math.min(90, 420 / n));
    minis.forEach(m => m.animate([{ filter: "brightness(1)" }, { filter: "brightness(1.5) drop-shadow(0 0 7px #fff)", offset: .25 }, { filter: "brightness(1)" }], { duration: 800, easing: "cubic-bezier(.16,1,.3,1)" }));
  };
  const recount = () => { sum.run++; sum.words = sum.letters = sum.shown = 0; show(0); };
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
      if (key) { tap("tab"); count(W[w].el.textContent); } else if (w > 2) { tip.classList.remove("up"); count(textOf(W.slice(4))); }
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
    const sh = [[gl.VERTEX_SHADER, "#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0,1);}"], [gl.FRAGMENT_SHADER, "#version 300 es\nprecision highp float;out vec4 o;uniform vec2 R;uniform float T;uniform vec3 Q;\n" + NOISE + frag]].map(([t, c]) => { const s = gl.createShader(t); gl.shaderSource(s, c); gl.compileShader(s); gl.attachShader(pr, s); return s; });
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
        gl.viewport(0, 0, w, h); gl.uniform2f(u("R"), w, h); gl.uniform1f(u("T"), t); gl.uniform3f(u("Q"), ...tint); gl.drawArrays(gl.TRIANGLES, 0, 3);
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
  c*=Q;c=1.-exp(-c*1.5);o=vec4(vec3(10.,10.,11.)/255.+max(c+(hash(gl_FragCoord.xy)-.5)/140.*step(.002,c.r),0.),1.);return;}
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
 c=c*Q;c=1.-exp(-c*1.55);c+=(hash(gl_FragCoord.xy)-.5)/160.;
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

  const moon = $("#moon"), end = { x: -1.62, I: still ? 1 : 0, cam: [0, 0], on: false };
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
 float g=.115*exp(-r*r*1.9)+.075*exp(-r*1.2);vec3 c=mix(vec3(.55,.68,.96),Q,clamp(g*8.,0.,1.))*(g*(.06+1.1*n)*I+.022*n*(.35+.65*I));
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
 c*=.62+.38*smoothstep(-.15,.18,map(p+vec3(0,-.24,.06)*15.64/F)*F/15.64);c*=Q;c=c/(1.+c*.24)+(hash(gl_FragCoord.xy)-.5)/200.;
 a*=smoothstep(1.,.78,abs(q.y));o=vec4(max(c,0.)*a,a);}`;
  const metal = $("#metal"), wall = $("#wall"), edge = $("#edge"), ledger = $("#ledger"), box = { x: 0, y: 0, w: 0, h: 0, r: 0, p: 0, hs: .6 };
  const pinned = { k: 0, hit: 0 }, drops = Array.from({ length: N }, (_, i) => ({ x: Math.cos(i * 2.4) * .9 * Math.sqrt((i + .5) / N) * 1.4, y: Math.sin(i * 2.4) * .8 * Math.sqrt((i + .5) / N), vx: 0, vy: 0, f: .15 + .034 * (i * 7 % 5), r: .1 }));
  const wallStep = () => {
    const r = edge.getBoundingClientRect(), h = $(".stick", edge).offsetHeight, p = still ? 1 : clamp(-r.top / (r.height - h)), u = still ? 1 : io((p - .05) / .5), slim = vw <= 900, inner = ledger.clientWidth;
    const W = slim ? Math.min(vw - 52, (vw - 12) / 1.1) : Math.min(inner * .5, h * .98, 900), D = W * (slim ? .76 : .645), bx = slim ? (vw - W) / 2 : (vw + inner) / 2 - W * 1.03, by = slim ? h * .8 - D : (h - D) / 2, o = Math.max(vw, h) * .06, k = sm((u - .62) / .36);
    Object.assign(box, { p, x: mix(-o, bx, u), y: mix(-o, by, u), w: mix(vw + 2 * o, W, u), h: mix(h + 2 * o, D, u), r: mix(0, W * .036, sm(u * 1.6)), b: k * Math.max(6, W * .0145), hs: Math.sqrt(W * D) / h * 1.02, fx: bx + W / 2, H: h, top: r.top <= 0 ? Math.min(0, r.bottom - h) : r.top });
    wall.style.cssText = `transform:translate(${box.x}px,${box.y}px);width:${box.w}px;height:${box.h}px;border-radius:${box.r}px;opacity:${sm(p / .22)};--bz:${box.b.toFixed(1)}px;--k:${k.toFixed(3)};` + `--mx:${(lamp.vx0 - box.x).toFixed(0)}px;--my:${(lamp.vy0 - box.top - box.y).toFixed(0)}px`;
  };
  shader(metal, METAL, (gl, u, t, dt) => {
    const H2 = box.H / 2, cx = (box.x + box.w / 2 - vw / 2) / H2, room = box.h * .3 * pinned.k, cy = -(box.y + (box.h - room) / 2 - H2) / H2, hx = (box.w / 2 - box.b) / H2, hy = ((box.h - room) / 2 - box.b) / H2, co = Math.max(0, box.r - box.b) / H2, n = 2, my = mouse.y - box.top, near = mouse.seen && my > 0 && my < box.H, tight = sm((box.p - .1) / .4);
    const wide = vw > 900, cf = wide ? (box.fx - vw / 2) / H2 : 0, gx = near ? (wide ? clamp((mouse.x - vw / 2) / H2, cf - box.hs * .5, cf + box.hs * .5) : (mouse.x - vw / 2) / H2) : (wide ? cf : cx) + Math.sin(t * .6) * box.hs * .4, gy = near ? -(my - H2) / H2 : cy + Math.cos(t * .47) * hy * .5, h = Math.min(dt || .016, .033) / n;
    for (let k = 0; k < n; k++) drops.forEach((b, i) => {
      b.r = box.hs * b.f * (1 - .16 * pinned.k); const tx = mix(cf * .5 + Math.sin(i * 2.1 + t * .13) * hx * (wide ? .55 : .72), gx, near ? Math.max(tight, .55) : tight), ty = mix(Math.cos(i * 1.3 + t * .17) * hy * .66, gy, near ? Math.max(tight, .55) : tight);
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

  /* The visitor's sentence inside the wall. It runs for the edge, and the edge does not let it out */
  const cell = $("#mine"), cellP = $("p", cell), push = $(".try", cell); let bits = [];
  const cellFit = () => {
    if (still) return; const W = box.w - 2 * box.b, H = box.h - 2 * box.b; cell.style.cssText += `;width:${W}px;height:${H}px;--mf:${(W * (bits.length > 8 ? .06 : bits.length > 5 ? .078 : .092)).toFixed(1)}`; cell.at = [box.x + box.b, box.y + box.b, W, H];
    bits.forEach(b => { b.hx = cellP.offsetLeft + b.el.offsetLeft; b.hy = cellP.offsetTop + b.el.offsetTop; b.w = b.el.offsetWidth; b.h = b.el.offsetHeight; });
    const l = bits[Math.min(2, bits.length - 1)]; push.style.left = l.hx + l.w / 2 + "px"; push.style.top = bits[0].hy - 52 + "px";
  };
  const cellFill = t => { cellP.replaceChildren(...t.split(" ").map(q => { const e = document.createElement("span"); e.textContent = q; return e; })); bits = $$("span", cellP).map(el => ({ el, x: 0, y: 0, vx: 0, vy: 0, t: 0, free: 0, sq: 0, ox: 0 })); $("small", cell).textContent = own() ? "You typed this. It never left this page." : "Written here. It stays here."; cell.at = null; };
  const run = () => bits.forEach((b, i) => { b.x = cell.at[2] * .7; b.y = 0; b.vx = b.vy = 0; b.t = .05 + i * .075; b.free = .9; });
  const shove = (px, py) => bits.forEach(b => { const dx = b.hx + b.x + b.w / 2 - px, dy = b.hy + b.y + b.h / 2 - py, d = Math.hypot(dx, dy) || 1, f = 900 + 2600 * Math.exp(-d / 260); b.vx += dx / d * f; b.vy += dy / d * f * .8; b.free = .75; });
  const cellStep = dt => {
    const on = box.p > .56 && H("#edge").done; if (on && (!cell.at || Math.abs(cell.at[2] - box.w + 2 * box.b) > 1)) { cellFit(); if (cell.on) cell.on = "fit"; }
    if (on && !cell.on) run(); if (!!cell.on !== on) cell.style.opacity = on ? 1 : 0; cell.on = on; pinned.k += ((on ? 1 : 0) - pinned.k) * (1 - Math.exp(-dt * 4)); pinned.hit *= Math.exp(-dt * 5.5); if (pinned.hit < .004) pinned.hit = 0;
    if (!on) return; const [X, Y, W, HH] = cell.at; cell.style.transform = `translate(${X}px,${Y}px)`;
    bits.forEach(b => {
      if (b.t > 0) { b.t -= dt; b.el.style.opacity = 0; if (b.t <= 0) { b.vx = -W * 3.2; b.vy = (Math.random() - .7) * 260; } return; }
      const n = 3, h = dt / n; for (let k = 0; k < n; k++) {
        if (b.free > 0) b.free -= h; else { b.vx += (-b.x * 95 - b.vx * 11) * h; b.vy += (-b.y * 95 - b.vy * 11) * h; } b.x += b.vx * h; b.y += b.vy * h;
        [["x", "vx", b.hx, b.w, W], ["y", "vy", b.hy, b.h, HH]].forEach(([p, v, home, size, max]) => { const lo = 3 - home, hi = max - size - 3 - home, over = b[p] < lo ? lo : b[p] > hi ? hi : null; if (over === null) return; b[p] = over; const f = Math.abs(b[v]); if (f > 160) { const g = Math.min(1, f / 1700); pinned.hit = Math.max(pinned.hit, g); if (p === "x") { b.sq = g; b.ox = over === lo ? 0 : 100; } drops.forEach(d => { d[v] += (p === "x" ? -1 : 1) * Math.sign(b[v]) * g * .16 * (p === "x" ? -1 : 1); }); } b[v] *= -.42; b.free = Math.min(b.free, .16); });
      }
      b.sq *= Math.exp(-dt * 9); b.el.style.opacity = 1; b.el.style.transformOrigin = b.ox + "% 50%"; b.el.style.transform = `translate(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px) scale(${(1 - b.sq * .42).toFixed(3)},${(1 + b.sq * .22).toFixed(3)})`;
    });
    wall.style.setProperty("--hit", pinned.hit.toFixed(2));
  };
  cell.addEventListener("pointerdown", e => { if (!cell.at) return; const r = cell.getBoundingClientRect(); cell.classList.add("used"); shove(e.clientX - r.left, e.clientY - r.top); });

  /* ---------- 2. The sentence the lamp writes as you scroll ---------- */
  const say = $("#say"), state = $("#state"), sayText = state.textContent.trim();
  let sayAt = 0, sw = words(state, sayText, still);
  const sayFit = () => { state.style.fontSize = ""; const k = vh * .8 / state.offsetHeight; if (k < 1) state.style.fontSize = parseFloat(getComputedStyle(state).fontSize) * Math.sqrt(k) * .98 + "px"; };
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
  const big = $("#big"), rng = $("#len"), slide = $(".slide"), rail = $(".rail"), bigText = big.textContent.trim(); let lw = words(big, bigText, true); rail.innerHTML = "<i></i>".repeat(15); const dots = $$("i", rail); let was = 15;
  const setLen = () => {
    const l = S.lengths[rng.value - 1], n = l[1]; slide.style.setProperty("--at", n / 15 * 100 + "%"); $("#lname").textContent = l[0]; $("#lsize").textContent = l[2]; rng.setAttribute("aria-valuetext", l[0] + ", " + l[2]);
    lw.forEach((w, i) => { w.style.setProperty("--dl", (n > was ? Math.max(0, i - was) : Math.max(0, was - 1 - i)) * 34 + "ms"); w.classList.toggle("pill", i >= n); shade(w, Math.max(0, i - n)); });
    dots.forEach((d, i) => { d.classList.toggle("on", i < n); d.style.transitionDelay = Math.abs(i - was) * 18 + "ms"; }); was = n;
  };
  rng.oninput = setLen;
  const drag = e => { const r = slide.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 15; let b = 0; S.lengths.forEach((l, i) => { if (Math.abs(l[1] - x) < Math.abs(S.lengths[b][1] - x)) b = i; }); if (rng.value != b + 1) { rng.value = b + 1; setLen(); } };
  rng.addEventListener("pointerdown", e => { if (e.pointerType === "mouse") e.preventDefault(); rng.focus({ preventScroll: true }); rng.setPointerCapture(e.pointerId); drag(e); });
  rng.addEventListener("pointermove", e => { if (rng.hasPointerCapture(e.pointerId)) drag(e); });
  big.onclick = e => { const i = lw.indexOf(e.target.closest(".pw")); if (i > -1) { rng.value = S.lengths.findIndex(l => i < l[1]) + 1; setLen(); } }; setLen();
  // Fifteen words from any opening: the visitor's own, and a close of the right length.
  const CLOSES = ["", "Cheers!", "Talk soon.", "See you soon.", "Have a lovely weekend.", "Have a great day tomorrow.", "Let me know if that works.", "Let me know if you have questions.", "Let me know if you have any questions.", "Let me know if you have any other questions.", "Let me know if you have any questions before Friday.", "Let me know if you have any questions before the weekend.", "Let me know if you have any questions about it before Friday.", "Let me know if you have any questions before we meet on Friday."].map(s => s.replace(/'/g, "’"));

  const showLen = tour($("#length .lens"), [[1000, 4], [2700, 1], [4300, 3]].map(([ms, v]) => [ms, () => { rng.value = v; setLen(); }]));

  /* ---------- 5. Rewrite ---------- */
  const seg = $("#seg"), rw = $("#rw"), typo = s => s.replace(/'/g, "’"); $("#was").textContent = S.before;
  seg.innerHTML = '<span class="thumb"></span><span class="try" aria-hidden="true">Pick another</span>' + S.rewrites.map((r, i) => `<label><input class="vh" type="radio" name="rw" value="${i}"${i ? "" : " checked"}>${r[0]}</label>`).join("");
  const thumb = $(".thumb", seg), place = () => { const l = $("input:checked", seg).parentNode; thumb.style.cssText = `width:${l.offsetWidth}px;height:${l.offsetHeight}px;transform:translate(${l.offsetLeft}px,${l.offsetTop}px)`;
    const all = $$("label", seg), n = all[(all.indexOf(l) + 1) % all.length], to = n.offsetTop > all[0].offsetTop ? all[l === all[1] ? 0 : 1] : n; seg.style.setProperty("--tx", Math.max(56, to.offsetLeft + to.offsetWidth / 2) + "px"); };
  words(rw, typo(S.rewrites[0][1]), true);
  seg.onchange = e => {
    place(); if (e.isTrusted) rw.setAttribute("aria-live", "polite"); recast(rw, typo(S.rewrites[+e.target.value][1]), 1e3);
  };
  const showRw = tour(seg, [[1500, 1], [4200, 6], [7200, 3]].map(([ms, v]) => [ms, () => { const i = $$("input", seg)[v]; i.checked = true; i.dispatchEvent(new Event("change", { bubbles: true })); }]));

  /* ---------- 6. One window that turns into every app ---------- */
  const apps = $("#apps"), win = $("#win"), line = $("#line"), caps = $$("#caps li"), place6 = { i: -1, j: 0, t: 0, looks: [] }; caps.forEach((c, i) => c.style.setProperty("--i", i));
  const looksOf = i => { // name, typeface, written, suggested
    const t = phrase(), w = t.split(" "), n = Math.ceil(w.length * .45), at = (name, face, q) => [name, face, q.slice(0, n).join(" "), q.slice(n).join(" ")], chat = t.replace(/[.…]$/, "").toLowerCase().split(" ");
    return [[at("Mail", 0, w), at("Pages", 2, w), ["Terminal", 3, 'git commit -m "fix', 'the login test"']], [at("Slack", 1, chat), at("Mail", 0, w)], [["Até", "amanhã"], ["À", "demain"], ["Hasta", "mañana"], ["Bis", "morgen"], ["A", "domani"], ["See you", "tomorrow"]].map(l => ["Pages", 2, ...l]),
      ["teh", "the", ":coffee:", "☕️", "/sig", "Best, Ana"].map(x => ["Notes", 6, x, ""]), [at("Mail", 0, w)], [["Menu bar", 5, sum.words + (sum.words === 1 ? " word" : " words"), "so far"]]][i];
  };
  const look = () => { const [name, face, a, b] = place6.looks[place6.j]; place6.t = 0; recast(line, b ? a + " " + b : a, a.split(" ").length, () => { win.dataset.on = place6.i === 4 ? 4 : face; $("#wname").textContent = name; }); };
  const setApp = i => { if (i === place6.i) return; place6.i = i; place6.j = 0; place6.looks = looksOf(i); caps.forEach((c, k) => c.classList.toggle("on", k === i)); look(); };
  const appStep = dt => { const r = apps.getBoundingClientRect(); setApp(Math.min(5, Math.floor(clamp(-r.top / (r.height - vh)) * 6))); if ((place6.t += dt) > (place6.i === 3 ? 1.7 : 2.7) && place6.looks.length > 1) { place6.j = (place6.j + 1) % place6.looks.length; look(); } };

  /* ---------- Carry the visitor's sentence down the page ---------- */
  const carry = () => {
    const t = phrase(), me = own(), w = t.split(" "); if (t + me === carry.t) return; carry.t = t + me;
    sw = words(state, me ? t + " You’ve typed something like that before. Keep the next words with one key, or keep typing and they make way." : sayText, still); sayAt = 0; if (still) sw.forEach(s => shade(s, 0));
    lw = words(big, me ? (w.length < 15 ? t + " " + CLOSES[Math.min(13, 15 - w.length)] : w.slice(0, 15).join(" ")).trim() : bigText, true); was = 15; setLen();
    cellFill(t); place6.i = -1; if (still) setApp(0); else { const [, , a, b] = looksOf(0)[0]; words(line, a + " " + b, true).forEach((s, i) => s.classList.toggle("gh", i >= a.split(" ").length)); } if (running) layout();
  };

  /* ---------- The score ---------- */
  const score = $("#score"), tale = $("#tale");
  const total = () => {
    const h = H("#dusk"), T = mine.typed, K = sum.words, s = Math.round(sum.letters * .3); if (!K) return;   // 40 words a minute is 200 letters a minute
    const line1 = T ? `You typed ${T} ${T === 1 ? "word" : "words"}.` : "You typed nothing.", line2 = T ? `The page finished ${K}.` : `The page finished ${K} words.`;
    const b = q => { const e = document.createElement("b"); e.textContent = q; if (h.done) e.className = "on"; return [e, " "]; }; score.replaceChildren(...line1.split(" ").flatMap(b), document.createElement("br"), ...line2.split(" ").flatMap(b));
    h.ws = $$("b", score).map(el => ({ el })); if (running) measure(h); total.b = h.ws.map(w => w.el).filter(e => parseInt(e.textContent) === K).pop(); total.K = K;
    tale.innerHTML = "<span></span><b>Stop typing the predictable part.</b> "; tale.firstChild.textContent = `That’s ${sum.letters} letters you didn’t type, or about ${s < 90 ? s + " seconds" : Math.round(s / 60) + " minutes"} at 40 words a minute.`;
  };
  const roll = () => { if (still || !total.b) return; const e = total.b, K = total.K, dot = e.textContent.replace(/\d/g, ""), t0 = performance.now(); e.style.minWidth = e.offsetWidth + "px"; const f = () => { const k = clamp((performance.now() - t0) / 1100); e.textContent = Math.round(K * (1 - (1 - k) ** 4)) + dot; if (k < 1) requestAnimationFrame(f); }; f(); };

  /* ---------- Tab writes the page ----------
     Only while the caret is in the page: after the visitor's own sentence, or after a click on the button or on a
     heading. Reaching the button with Tab does not switch it on, so nobody is caught by it. Escape gives Tab back. */
  const coarse = matchMedia("(pointer:coarse)").matches, penEl = $("#pen"), penB = $(".pk b", penEl); let glide = null, queued = false, tapped = 0;
  const waiting = () => { const h = active.h; return !glide && h && !h.done && h.keep < h.ws.length ? h : null; };
  const stops = () => {
    const y = e => e.getBoundingClientRect().top + scrollY, pin = (e, k) => y(e) + k * Math.max(0, e.offsetHeight - vh), head = s => y($(s + " h2")) - Math.min(vh * .2, 150), mid = e => y(e) - Math.max(116, still ? (vh - e.offsetHeight) / 2 : 0);
    let last = -1e9; return [pin(say, .93), head("#context"), mid($(".two")), head("#length"), mid($(".lens")), head("#rewrite"), mid($(".was")), head("#quiet"), ...caps.map((c, i) => still ? mid(c) : pin(apps, (i + .5) / 6)), pin(edge, .8), y($("#ledger h3")) - Math.max(116, vh * .22), pin(dusk, .2)].filter(v => v - last > vh * .3 && (last = v, true));
  };
  const arm = on => { armed = on; penEl.classList.toggle("armed", on); penStep(); };
  const land = () => { arm(false); $("#final-dl").focus({ preventScroll: true }); };   // the last Tab ends on the download
  const step = all => {
    const h = waiting(); if (h) return keep(h, all ? 99 : 1); if (all) return; if (glide) { queued = true; return; }
    const l = stops(), to = l.find(v => v > scrollY + 12); if (to === undefined) return land(); const d = to - scrollY;
    if (still) { scrollTo({ top: to, behavior: "instant" }); if (to === l[l.length - 1]) land(); return; }
    glide = { from: scrollY, to, t: 0, s: clamp(d / vh * 1.15, .85, 3.4), ease: d > vh * 1.4 ? sm : io, last: to === l[l.length - 1] };
  };
  const glideStep = dt => { const g = glide; g.t = Math.min(1, g.t + dt / g.s); scrollTo({ top: mix(g.from, g.to, g.ease(g.t)), behavior: "instant" }); if (g.t < 1) return; glide = null; if (g.last) return land(); if (queued) { queued = false; setTimeout(step, 180); } };
  const penStep = () => { const h = waiting(), up = armed || scrollY > vh * .45 && !["hero", "dusk", "setup"].includes(active.kind) && dusk.getBoundingClientRect().top > vh * .4, t = armed && h ? "Keep a word" : armed ? "Next" : coarse ? "Keep writing" : "Write the page with"; penEl.classList.toggle("up", up); penEl.classList.toggle("half", armed && !!h); if (penB.textContent !== t) penB.textContent = t; };
  const take = () => { arm(true); penEl.classList.add("up"); penEl.focus({ preventScroll: true }); };
  const press = all => { penEl.classList.add("down"); setTimeout(() => penEl.classList.remove("down"), 140); step(all); };
  penEl.addEventListener("click", () => { take(); press(); });
  penEl.addEventListener("keydown", e => {
    if (!armed || e.metaKey || e.ctrlKey || e.altKey) return; const all = e.key === "`" || e.code === "Backquote"; if (e.key === "Escape" || e.key === "Tab" && e.shiftKey) return arm(false);
    if (e.key !== "Tab" && !all) return; e.preventDefault(); if (e.repeat && (glide || e.timeStamp - tapped < 130)) return; tapped = e.timeStamp; press(all);
  });
  penEl.addEventListener("blur", () => armed && arm(false));
  heads.forEach(h => { if (h.el.dataset.cut) h.el.addEventListener("click", () => { if (!getSelection().toString()) take(); }); });
  ["wheel", "touchstart", "pointerdown"].forEach(n => addEventListener(n, () => { glide = null; queued = false; }, { passive: true, capture: true }));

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
    heading("#rewrite"), { kind: "rw", on: top(rw, .66), get: () => castPen(rw) },
    heading("#quiet"), { kind: "apps", on: top(apps, .35), get: () => { const b = apps.getBoundingClientRect(); return Object.assign(castPen(line), { fixed: b.top <= 0 && b.bottom >= vh, quick: true, ink: win.dataset.on === "2" }); } },
    { kind: "edge", h: H("#edge"), on: top(edge, .55), get: (dt, near) => {
      const h = H("#edge"), b = edge.getBoundingClientRect(), fixed = b.top <= 0 && b.bottom >= box.H; if (box.p > .015 && !h.done) return Object.assign(write(h, dt, near), { fixed });
      const slim = vw <= 900, l = h.lines[1] || h.lines[0]; return { x: slim ? Math.max(12, box.x - 11) : Math.max(h.done ? h.el.getBoundingClientRect().left + l.x1 + 44 : vw * .05, box.x - 30), y: box.top + box.y + box.h / 2, w: slim ? 6 : 9, h: Math.min(box.h * .62, box.H * .5), halo: .9 + pinned.hit * 1.6, fixed, quick: box.p > .02 };
    } },
    { kind: "ledger", on: top($("#ledger"), .5), get: () => { const e = $("#ledger h3"), r = document.createRange(); r.selectNodeContents(e); const q = r.getBoundingClientRect(); return { x: q.right + 7, y: q.top + q.height / 2, w: 4, h: 28, halo: .7 }; } },
    { kind: "dusk", h: H("#dusk"), on: top(dusk, .55), get: () => { const b = dusk.getBoundingClientRect(); if (lamp.near && !H("#dusk").done) { finish(H("#dusk")); roll(); } return Object.assign(inScene(moon, 1, end.cam, end.x), { fixed: b.top <= 0 && b.bottom >= vh, gone: dawn > .02 }); } },
    { kind: "setup", on: () => dawn > .52, get: () => { const r = document.createRange(); r.selectNodeContents(setup.lastChild); const q = r.getBoundingClientRect(), fs = parseFloat(getComputedStyle(setup).fontSize); return { x: q.right + fs * .095, y: q.top + q.height / 2, w: fs * .062, h: fs * .86, halo: 0, ink: true, fixed: dusk.getBoundingClientRect().bottom >= vh, rigid: true, snap: true }; } },
    heading("#need"), heading("#questions")
  ];
  let active = docks[0], lit = $$(".lit"), last = null;
  function lampStep(dt) {
    // while Tab is writing, a heading keeps the lamp until it is finished
    let i = 0; docks.every((d, k) => { if (d.on()) i = k; return !(armed && i === k && d.h && !d.h.done && d.h.el.dataset.cut); }); active = docks[i]; docks.forEach((d, k) => { if (d.h && k < i) finish(d.h); });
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
  const layout = () => { vw = document.documentElement.clientWidth; vh = innerHeight; heads.forEach(measure); place(); sayFit(); cell.at = null; L0(); };
  if (still) addEventListener("scroll", () => penStep(), { passive: true });
  const comp = $(".composer"), stage = $(".stage"), L0 = () => { const y = mac.offsetTop + mac.clientTop; stage.style.cssText = `--ch:${stage.clientHeight - y - comp.offsetTop}px;--mt:${y}px;--ml:${mac.offsetLeft + mac.clientLeft}px`; };
  let prev = 0; const deck = $(".stage>.deck"), light = () => duskStep.light;
  function frame(now) {
    requestAnimationFrame(frame); if (document.hidden) { prev = now; return; }
    const dt = Math.min(.05, (now - prev) / 1000 || .016), t = now / 1000; prev = now; nav.classList.toggle("shut", scrollY > 60);
    hero.on = active.kind === "hero" && H("#top").done && lamp.near; if (hero.on && !hero.lit) { hero.lit = true; hero.P = .05; }
    if (scrollY < vh * 1.3) heroStep(dt);
    if (glide) glideStep(dt);
    const near = el => { const r = el.getBoundingClientRect(); return r.top < vh && r.bottom > 0; };
    if (near(say)) sayStep(); if (near(apps)) appStep(dt); if (near(edge) || !wall.style.width) { wallStep(); cellStep(dt); } const e = near(dusk); if (e && !frame.dusk) total(); frame.dusk = e; if (e || near(day) || duskStep.light) duskStep(dt);
    lampStep(dt); penStep(); air.day = active.kind === "dusk" || active.kind === "setup" || light(); air.I += ((air.day ? 0 : active.kind === "hero" ? 1 : .8) - air.I) * (1 - Math.exp(-dt * 2.6));
    if (scrollY < vh) deck.style.setProperty("--dx", (lamp.x - vw / 2).toFixed(0)); scenes.forEach(s => { if (s.seen && !s.dead) s.draw(t, dt); });
  }
  const start = () => {
    if (running) return; running = true; carry(); layout(); setLight(lightAt(hourNow())); tick(); setInterval(tick, 2e4); new ResizeObserver(layout).observe(document.body);
    if (still) { // the lamp stands still in its two scenes
      const posts = [[plain, 0, hero, hero.at], [moon, 1, end, end.x]].map(a => { const i = document.createElement("i"); i.className = "bar-l"; a[0].after(i); return [i, ...a]; });
      new IntersectionObserver(e => e[0].isIntersecting && total(), { rootMargin: "100%" }).observe(dusk);
      const once = () => { wallStep(); posts.forEach(([i, cv, M, o, x]) => { const q = inScene(cv, M, o.cam, x), b = cv.parentNode.getBoundingClientRect(); i.style.cssText = `left:${q.x - b.left}px;top:${q.y - b.top}px;width:${q.w}px;height:${q.h}px`; }); scenes.forEach(s => s.draw(4, 0)); if (scenes.some(s => !s.ready && !s.dead)) setTimeout(once, 60); }; once(); addEventListener("resize", () => { sig = sig2 = ""; once(); }); }
    else { lampEl.classList.add("lit-up"); lamp.y = vh * .5 + scrollY; prev = performance.now(); requestAnimationFrame(frame); }
    // the halo is dithered by hand, because a plain gradient this dark shows bands
    if (!still) requestIdleCallback ? requestIdleCallback(glow) : setTimeout(glow, 200);
  };
  function glow() {
    const [R, G, B] = LIGHTS[lightNo][2].split(" "), n = 520, c = document.createElement("canvas"), x = c.getContext("2d"), d = x.createImageData(c.width = c.height = n, n); for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 4) { const r = Math.hypot(i - n / 2, j - n / 2) / (n / 2), a = r < 1 ? (.115 * Math.exp(-r * r * 9) + .05 * Math.exp(-r * r * 2.6)) * (1 - r * r) * 255 : 0; d.data[k] = R; d.data[k + 1] = G; d.data[k + 2] = B; d.data[k + 3] = a + Math.random(); }
    x.putImageData(d, 0, 0); c.toBlob(b => { halo.style.backgroundImage = `url(${URL.createObjectURL(b)})`; });
  }
  Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 900))]).then(start); document.fonts.ready.then(() => running && layout());

  /* ---------- The field ---------- */
  const now = hourNow(), LINES = [[["type", innerWidth < 701 ? "Hi Priya, than" : `Good ${now < 5 || now > 17 ? "evening" : now < 12 ? "morning" : "afternoon"} Pri`], ["tab", 4], ["all"], ["wait", 700], ["all"], ["wait", 2600]], [["type", "Can we mo"], ["tab", 3], ["all"], ["wait", 2400]], [["type", "Bom dia a todos, se"], ["tab", 3], ["all"], ["wait", 2400]]];
  let turn = 0, had = 0, settle = 0; const demo = MRDemo($("#demo"), {
    onaccept: t => { mine.taken += wordsIn(t).length; count(t); }, onnext: () => { take(); press(); }, ondone: () => demo.play(LINES[++turn % LINES.length]),
    ontake: () => { mine.on = true; mine.bank = mine.typed = 0; mine.taken = wordsIn($("#demo textarea").value).length; recount(); },   // from here on it is the visitor's own count
    onchange: v => {
      const k = wordsIn(v).length; if (k > had) accept(k - had); had = k; if (!mine.on) return;
      if (!k) { mine.bank = mine.typed; mine.taken = 0; } mine.text = v; mine.typed = mine.bank + Math.max(0, k - mine.taken); clearTimeout(settle); settle = setTimeout(carry, 350);
    } });
  $("#demo .doc").onclick = () => $("#demo textarea").focus({ preventScroll: true }); $("#demo").addEventListener("pointerdown", () => $("#demo").classList.add("used")); $("#demo textarea").addEventListener("focus", () => $("#demo").classList.add("used"));
  const begin = () => H("#top").done ? setTimeout(() => demo.play(LINES[0]), still ? 0 : 700) : setTimeout(begin, 120); begin();
  if (matchMedia("(pointer:coarse)").matches) $("#demo .try").textContent = "Tap a key";

  // On a phone the download is no use, so the buttons hand the page over to the Mac.
  if (navigator.share && matchMedia("(pointer:coarse)").matches) ["hero-dl", "final-dl", "install-dl"].forEach(id => { const a = $("#" + id), s = $$("span", a); s[0].textContent = "Send this"; s[1].textContent = "to your Mac"; a.addEventListener("click", e => { e.preventDefault(); navigator.share({ title: document.title, url: location.href.split("#")[0] }).catch(() => {}); }); });
  window.MR = { stops, phrase, mine, sum, setLight, docks, lamp, hero, end, box, heads, scenes, active: () => active.kind };
})();
