"use strict";(()=>{function l(s,t="",e=""){let n=document.createElement(s);return t&&(n.className=t),e&&(n.textContent=e),n}function b(s,t,e){f(s,"left",`${t}px`),f(s,"top",`${e}px`)}function f(s,t,e){s.style.getPropertyValue(t)!==e&&s.style.setProperty(t,e)}function T(s,t,e,n,o){let i=Math.max(8,window.innerWidth-t-8),r=Math.max(8,window.innerHeight-e-8),d={left:8,top:8},p=1/0,a=(c,u)=>{let x={left:h(c,8,i),top:h(u,8,r)},g=H(s,x,t,e);for(let E of n){if(g>=p)return;g+=S(E,x,t,e)}for(let E of o)g+=S(E,x,t,e)*.1;g<p&&([d,p]=[x,g])};a(s.right+8,s.top),a(s.left-8-t,s.top);for(let c=8;c<r+32;c+=32)for(let u=8;u<i+32;u+=32)a(u,c);return d}function h(s,t,e){return Math.max(t,Math.min(s,e))}function H(s,t,e,n){let o=s.left+s.width/2,i=s.top+s.height/2;return Math.hypot(o-h(o,t.left,t.left+e),i-h(i,t.top,t.top+n))}function S(s,t,e,n){let o=Math.min(s.right,t.left+e)-Math.max(s.left,t.left),i=Math.min(s.bottom,t.top+n)-Math.max(s.top,t.top);return o>0&&i>0?o*i:0}var v=class{constructor(t,e,n){this.onSelect=e;let o=l("button","close","\xD7");o.ariaLabel="\u4E00\u89A7\u3092\u9589\u3058\u308B",o.addEventListener("click",n);let i=l("header");i.append(l("h2","",t.screen.name),o),this.body.append(...L(t.screen),this.table(t)),this.el.ariaLabel="\u4ED5\u69D8\u306E\u4E00\u89A7",this.el.append(i,this.body)}onSelect;el=l("section","list");body=l("div","body");rows=new Map;setStatus(t,e){let n=this.rows.get(t).status;n.textContent!==e&&(n.textContent=e)}select(t){for(let[e,{row:n}]of this.rows)n.ariaSelected=String(e===t)}keepScroll(t){let{scrollLeft:e,scrollTop:n}=this.body;t(),this.body.scrollTo({left:e,top:n,behavior:"instant"})}table(t){let e=Object.entries(t.elements),n=[...new Set(e.flatMap(([,p])=>p.fields.map(([a])=>a)))],o=l("tr");for(let p of["\u30AD\u30FC","\u72B6\u614B","\u8AAC\u660E",...n]){let a=l("th","",p);a.scope="col",o.append(a)}let i=l("thead");i.append(o);let r=l("tbody");for(let[p,a]of e)r.append(this.row(p,a,n));let d=l("table","specs");return d.append(i,r),d}row(t,e,n){let o=l("tr");o.ariaSelected="false",o.addEventListener("click",a=>{a.target.closest("a")||getSelection()?.type==="Range"||this.onSelect(o.ariaSelected==="true"?null:t)});let i=l("td");i.append(l("button","key",t));let r=l("td","status"),d=l("td","description");d.innerHTML=e.descriptionHtml,o.append(i,r,d);let p=new Map(e.fields);for(let a of n)o.append(l("td","value",p.get(a)));return this.rows.set(t,{row:o,status:r}),o}};function L(s){let t=l("div","description");if(t.innerHTML=s.descriptionHtml,s.fields.length===0)return[t];let e=l("dl");for(let[n,o]of s.fields)e.append(l("dt","",n),l("dd","",o));return[t,e]}var R=`
:host {
  all: initial !important;
  display: block !important;
  position: fixed !important;
  inset: 0 !important;
  width: 100vw !important;
  height: 100vh !important;
  overflow: visible !important;
  background: transparent !important;
  pointer-events: none !important;
  z-index: 2147483647 !important;
}
* { box-sizing: border-box; }
[hidden] { display: none !important; }
.layer { font: 14px/1.6 system-ui, sans-serif; color: #1f2937; }
button { font: inherit; cursor: pointer; pointer-events: auto; }
button:focus-visible { outline: 2px solid #1d4ed8; outline-offset: 2px; }

.icon {
  position: fixed; z-index: 1; width: 20px; height: 20px; padding: 0;
  border: 2px solid #fff; border-radius: 50%;
  background: #2563eb; color: #fff;
  font-size: 12px; font-weight: 700; line-height: 1;
  box-shadow: 0 1px 4px rgb(0 0 0 / .4);
}
.icon.missing { background: #b45309; }

.highlight {
  position: fixed; border: 2px solid #2563eb; border-radius: 4px;
  background: rgb(37 99 235 / .1);
}

.highlight.selected { border: 3px solid #c2410c; background: rgb(194 65 12 / .12); }

.popup {
  position: fixed; z-index: 2; width: max-content; max-width: min(360px, calc(100vw - 16px));
  max-height: min(480px, calc(100vh - 16px)); overflow: auto;
  padding: 12px 16px; border: 1px solid #d1d5db; border-radius: 8px;
  background: #fff; box-shadow: 0 8px 24px rgb(0 0 0 / .25);
  pointer-events: auto; user-select: text; overflow-wrap: anywhere;
}
.popup.front { z-index: 3; }
.line { position: fixed; height: 0; border-top: 2px dashed #2563eb; transform-origin: 0 0; }
header { display: flex; align-items: center; gap: 8px; }
.close { border: 0; background: none; color: #4b5563; font-size: 18px; line-height: 1.4; }
.popup .key { flex: 1; }
.key { color: #4b5563; font: 12px/1.6 ui-monospace, monospace; }
dl { display: grid; grid-template-columns: auto 1fr; gap: 4px 12px; margin: 8px 0 0; padding-top: 8px; border-top: 1px solid #e5e7eb; }
dt { color: #4b5563; }
dd { margin: 0; white-space: pre-wrap; }
.description table { border-collapse: collapse; }
.description th, .description td { padding: 2px 8px; border: 1px solid #d1d5db; }
.description code { font-family: ui-monospace, monospace; background: #f3f4f6; }

.list {
  position: fixed; z-index: 4; left: 0; right: 0; bottom: 0; height: 45vh;
  display: flex; flex-direction: column;
  border-top: 1px solid #9ca3af; background: #fff;
  box-shadow: 0 0 16px rgb(0 0 0 / .25); pointer-events: auto; user-select: text;
}
.list.top { top: 0; bottom: auto; border-top: 0; border-bottom: 1px solid #9ca3af; }
.list > header { padding: 8px 16px; border-bottom: 1px solid #e5e7eb; }
.list h2 { flex: 1; margin: 0; font-size: 16px; }
.list .body { flex: 1; overflow: auto; overscroll-behavior: contain; padding: 0 16px 16px; }
.specs { width: 100%; margin-top: 12px; border-collapse: separate; border-spacing: 0; border-left: 1px solid #d1d5db; }
.specs > * > tr > * { padding: 6px 10px; border: solid #d1d5db; border-width: 0 1px 1px 0; text-align: left; vertical-align: top; }
.specs > thead th { position: sticky; top: 0; border-top-width: 1px; background: #f3f4f6; white-space: nowrap; }
.specs > tbody > tr { cursor: pointer; }
.specs > tbody > tr:hover { background: #f9fafb; }
.specs > tbody > tr[aria-selected="true"] { background: #ffedd5; }
.specs .key { padding: 0; border: 0; background: none; color: #1d4ed8; white-space: nowrap; }
.specs .status { color: #92400e; white-space: nowrap; }
.specs .description { min-width: 240px; }
.specs .value { min-width: 72px; white-space: pre-wrap; }
.specs .description > :first-child { margin-top: 0; }
.specs .description > :last-child { margin-bottom: 0; }

.toolbar { position: fixed; z-index: 5; right: 12px; bottom: 12px; display: flex; gap: 8px; }
.toolbar button {
  padding: 4px 12px; border: 1px solid #1d4ed8; border-radius: 999px;
  background: #fff; color: #1d4ed8; box-shadow: 0 1px 4px rgb(0 0 0 / .4);
}
.toolbar [aria-pressed="true"] { background: #2563eb; color: #fff; }
@media print { .layer { display: none; } }
`;function y(s){if(!s.checkVisibility({visibilityProperty:!0,opacityProperty:!0}))return!1;let{width:t,height:e}=s.getBoundingClientRect();return t>0&&e>0}function k(s,t){if(!y(s))return null;let{left:e,top:n,right:o,bottom:i}=s.getBoundingClientRect(),r=(p,a,c,u)=>{e=Math.max(e,p),n=Math.max(n,a),o=Math.min(o,c),i=Math.min(i,u)};r(0,0,window.innerWidth,window.innerHeight);for(let p=s;getComputedStyle(p).position!=="fixed";){let a=p.parentElement;if(!a||a===document.body||a===document.documentElement)break;if(getComputedStyle(a).overflow!=="visible"){let c=a.getBoundingClientRect();r(c.left,c.top,c.right,c.bottom)}p=a}if(o<=e||i<=n)return null;let d=new DOMRect(e,n,o-e,i-n);return C(s,d,t)?null:d}function C(s,t,e){let n=document.elementsFromPoint(t.left+t.width/2,t.top+t.height/2).find(o=>o!==e);for(let o=n??null;o;o=o.parentElement){if(o.contains(s)||s.contains(o))return!1;if(getComputedStyle(o).position==="fixed")return!0}return!1}var m="data-spec",w=20,M=class{constructor(t){this.spec=t;let e=document.createElement("style");e.textContent=R,this.host.attachShadow({mode:"open"}).append(e,this.layer),this.host.setAttribute("popover","manual"),this.toggle.title="\u4ED5\u69D8\u30A2\u30A4\u30B3\u30F3\u306E\u8868\u793A/\u975E\u8868\u793A",this.toggle.ariaPressed="true",this.toggle.addEventListener("click",()=>this.setEnabled(!this.enabled));let n=l("button","","\u5168\u3066\u958B\u304F");n.addEventListener("click",()=>this.openAll());let o=l("button","","\u5168\u3066\u9589\u3058\u308B");o.addEventListener("click",()=>this.closeAll()),this.listToggle.ariaPressed="false",this.listToggle.addEventListener("click",()=>this.setListOpen(this.list.el.hidden===!0)),this.toolbar.append(this.listToggle,n,o,this.toggle),this.list=new v(t,i=>this.select(i),()=>this.setListOpen(!1)),this.list.el.hidden=!0,this.layer.append(this.list.el,this.toolbar),window.addEventListener("resize",()=>this.rearrange());for(let i of["pointerdown","pointerup","mousedown","mouseup","click","keydown","keyup"])this.host.addEventListener(i,r=>r.stopPropagation());this.layer.addEventListener("mousedown",i=>{i.target.closest("button")&&i.preventDefault()}),window.addEventListener("keydown",i=>{i.key!=="Escape"||![...this.popups.values()].some(r=>!r.el.hidden)||(this.closeAll(),i.preventDefault(),i.stopImmediatePropagation())},!0)}spec;host=document.createElement("mock-spec-overlay");layer=l("div","layer");toggle=l("button","toggle","\u4ED5\u69D8");icons=new Map;highlights=[];popups=new Map;toolbar=l("div","toolbar");list;listToggle=l("button","","\u4E00\u89A7");selected=null;enabled=!0;start(){let t=()=>{this.update(),requestAnimationFrame(t)};t()}setEnabled(t){this.enabled=t,this.toggle.ariaPressed=String(t);for(let e of this.toolbar.querySelectorAll("button"))e!==this.toggle&&(e.hidden=!t);t||(this.closeAll(),this.setListOpen(!1))}setListOpen(t){this.list.el.hidden=!t,this.list.el.classList.remove("top"),this.listToggle.ariaPressed=String(t),t||this.select(null),this.rearrange()}select(t){if(this.selected=t,this.list.select(t),t===null)return;let e=[...document.querySelectorAll(`[${m}="${CSS.escape(t)}"]`)].filter(y);if(e.length===0)return;e[0].scrollIntoView({block:"center",inline:"nearest",behavior:"instant"});let n=this.list.el.offsetHeight,o=e.map(p=>{let{top:a,bottom:c}=p.getBoundingClientRect();return(a+c)/2}),i=o.filter(p=>p>=0&&p<=n).length,r=o.filter(p=>p>=window.innerHeight-n&&p<=window.innerHeight).length;(this.list.el.classList.contains("top")?r<i:i<r)&&(this.list.el.classList.toggle("top"),this.rearrange())}rearrange(){for(let t of this.popups.values())t.offset=null}update(){this.attach();let t=new Map,e=new Map;if(this.enabled)for(let o of document.querySelectorAll(`[${m}]`)){let i=o.getAttribute(m);e.set(i,e.get(i)||y(o));let r=k(o,this.host);if(!r)continue;let d=t.get(i);d?d.push(r):t.set(i,[r])}for(let[o,i]of this.icons)t.has(o)||(i.remove(),this.icons.delete(o));for(let[o,i]of t){let r=i[0];b(this.icons.get(o)??this.addIcon(o),h(r.right-w/2,0,window.innerWidth-w),h(r.top-w/2,0,window.innerHeight-w))}let n=new Set(this.popups.keys());this.selected!==null&&n.add(this.selected),this.updateHighlights([...n].flatMap(o=>(t.get(o)??[]).map(i=>({rect:i,selected:o===this.selected})))),this.updateList(e),this.placePopups()}attach(){let t=[...document.querySelectorAll("dialog:modal")].at(-1)??document.documentElement;this.host.parentNode!==t?this.list.keepScroll(()=>this.show(t)):this.host.matches(":popover-open")||this.host.showPopover()}show(t){t.append(this.host),this.host.showPopover()}updateList(t){let e=!this.list.el.hidden,n=e&&!this.list.el.classList.contains("top")?this.list.el.offsetHeight:0;if(f(this.toolbar,"bottom",`${n+12}px`),!!e)for(let o of Object.keys(this.spec.elements)){let i=t.get(o);this.list.setStatus(o,i===void 0?"\u8981\u7D20\u306A\u3057":i?"":"\u975E\u8868\u793A")}}addIcon(t){let e=this.entry(t),n=l("button",e?"icon":"icon missing",e?"i":"!");return n.ariaLabel=e?`${t}\u306E\u4ED5\u69D8`:`${t}\u306E\u4ED5\u69D8\u304C\u3042\u308A\u307E\u305B\u3093`,n.title=n.ariaLabel,n.addEventListener("click",()=>this.popups.has(t)?this.close(t):this.open(t)),this.icons.set(t,n),this.layer.append(n),n}entry(t){return Object.hasOwn(this.spec.elements,t)?this.spec.elements[t]:void 0}openAll(){for(let t of document.querySelectorAll(`[${m}]`)){let e=t.getAttribute(m);this.entry(e)&&!this.popups.has(e)&&this.open(e)}}open(t){let e=this.entry(t),n=l("button","close","\xD7");n.ariaLabel="\u9589\u3058\u308B",n.addEventListener("click",()=>this.close(t));let o=l("header");o.append(l("div","key",t),n);let i=l("section","popup");i.append(o),e?i.append(...L(e)):i.append(l("p","","\u3053\u306E\u30AD\u30FC\u306F\u4ED5\u69D8\u66F8(YAML)\u306B\u66F8\u304B\u308C\u3066\u3044\u307E\u305B\u3093\u3002")),i.addEventListener("pointerdown",()=>{for(let{el:d}of this.popups.values())d.classList.toggle("front",d===i)});let r=l("div","line");this.layer.append(r,i),this.popups.set(t,{el:i,line:r,offset:null})}close(t){let e=this.popups.get(t);e?.el.remove(),e?.line.remove(),this.popups.delete(t)}closeAll(){for(let t of[...this.popups.keys()])this.close(t)}updateHighlights(t){for(;this.highlights.length>t.length;)this.highlights.pop().remove();for(;this.highlights.length<t.length;){let e=l("div","highlight");this.highlights.push(e),this.layer.prepend(e)}t.forEach(({rect:e,selected:n},o)=>{let i=this.highlights[o];i.classList.toggle("selected",n),b(i,e.left,e.top),f(i,"width",`${e.width}px`),f(i,"height",`${e.height}px`)})}placePopups(){let t=[];for(let[o,i]of this.popups){let r=this.icons.get(o)?.getBoundingClientRect();i.el.hidden=i.line.hidden=!r,r?i.offset?P(i,r,i.offset):t.push([i,r]):i.offset=null}if(t.length===0)return;let e=this.highlights.map(o=>o.getBoundingClientRect()),n=[this.toolbar,this.list.el,...this.icons.values()].map(o=>o.getBoundingClientRect());for(let o of this.popups.values())o.offset&&n.push(o.el.getBoundingClientRect());for(let[o,i]of t){let{left:r,top:d}=T(i,o.el.offsetWidth,o.el.offsetHeight,n,e);o.offset={left:r-i.left,top:d-i.top},P(o,i,o.offset),n.push(o.el.getBoundingClientRect())}}};function P({el:s,line:t},e,n){let o=e.left+n.left,i=e.top+n.top;b(s,o,i);let r=e.left+e.width/2,d=e.top+e.height/2,p=h(r,o,o+s.offsetWidth)-r,a=h(d,i,i+s.offsetHeight)-d;b(t,r,d),f(t,"width",`${Math.hypot(p,a)}px`),f(t,"transform",`rotate(${Math.atan2(a,p)}rad)`)}var A=window.__MOCK_SPEC__;A?new M(A).start():console.error("mock-spec: \u4ED5\u69D8\u30C7\u30FC\u30BF\u304C\u3042\u308A\u307E\u305B\u3093\u3002\u753B\u9762\u3054\u3068\u306EJavaScript(\u4F8B: spec/login.js)\u3092\u8AAD\u307F\u8FBC\u3093\u3067\u304F\u3060\u3055\u3044\u3002");})();
