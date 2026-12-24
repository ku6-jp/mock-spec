"use strict";(()=>{function l(n,t="",e=""){let s=document.createElement(n);return t&&(s.className=t),e&&(s.textContent=e),s}function m(n,t,e){f(n,"left",`${t}px`),f(n,"top",`${e}px`)}function f(n,t,e){n.style.getPropertyValue(t)!==e&&n.style.setProperty(t,e)}function S(n,t,e,s,i){let o=Math.max(8,window.innerWidth-t-8),r=Math.max(8,window.innerHeight-e-8),a={left:8,top:8},p=1/0,d=(c,u)=>{let v={left:h(c,8,o),top:h(u,8,r)},g=H(n,v,t,e);for(let E of s){if(g>=p)return;g+=k(E,v,t,e)}for(let E of i)g+=k(E,v,t,e)*.1;g<p&&([a,p]=[v,g])};d(n.right+8,n.top),d(n.left-8-t,n.top);for(let c=8;c<r+32;c+=32)for(let u=8;u<o+32;u+=32)d(u,c);return a}function h(n,t,e){return Math.max(t,Math.min(n,e))}function H(n,t,e,s){let i=n.left+n.width/2,o=n.top+n.height/2;return Math.hypot(i-h(i,t.left,t.left+e),o-h(o,t.top,t.top+s))}function k(n,t,e,s){let i=Math.min(n.right,t.left+e)-Math.max(n.left,t.left),o=Math.min(n.bottom,t.top+s)-Math.max(n.top,t.top);return i>0&&o>0?i*o:0}var x=class{constructor(t,e,s){this.spec=t;this.onSelect=e;let i=l("button","close","\xD7");i.ariaLabel="\u4E00\u89A7\u3092\u9589\u3058\u308B",i.addEventListener("click",s);let o=l("header");o.append(l("h2","",t.screen.name),i),this.body.append(...L(t.screen),this.table(t)),this.el.ariaLabel="\u4ED5\u69D8\u306E\u4E00\u89A7",this.el.append(o,this.body)}spec;onSelect;el=l("section","list");body=l("div","body");rows=new Map;columns=new Map;setStatuses(t){for(let[e,{row:s,status:i}]of this.rows){let o=t.get(e);i.textContent!==o&&(i.textContent=o),s.hidden=o==="\u8981\u7D20\u306A\u3057"&&this.spec.elements[e].common===!0}for(let{cells:e,keys:s}of this.columns.values()){let i=s.every(o=>this.rows.get(o).row.hidden);for(let o of e)o.hidden=i}}select(t){for(let[e,{row:s}]of this.rows)s.ariaSelected=String(e===t)}keepScroll(t){let{scrollLeft:e,scrollTop:s}=this.body;t(),this.body.scrollTo({left:e,top:s,behavior:"instant"})}table(t){let e=Object.entries(t.elements);for(let[a,p]of e)for(let[d]of p.fields){let c=this.columns.get(d);c?c.keys.push(a):this.columns.set(d,{cells:[],keys:[a]})}let s=l("tr");for(let a of["\u30AD\u30FC","\u72B6\u614B","\u8AAC\u660E",...this.columns.keys()]){let p=l("th","",a);p.scope="col",s.append(p),this.columns.get(a)?.cells.push(p)}let i=l("thead");i.append(s);let o=l("tbody");for(let[a,p]of e)o.append(this.row(a,p));let r=l("table","specs");return r.append(i,o),r}row(t,e){let s=l("tr");s.ariaSelected="false",s.addEventListener("click",p=>{p.target.closest("a")||getSelection()?.type==="Range"||this.onSelect(s.ariaSelected==="true"?null:t)});let i=l("td");i.append(l("button","key",t));let o=l("td","status"),r=l("td","description");r.innerHTML=e.descriptionHtml,s.append(i,o,r);let a=new Map(e.fields);for(let[p,{cells:d}]of this.columns){let c=l("td","value",a.get(p));d.push(c),s.append(c)}return this.rows.set(t,{row:s,status:o}),s}};function L(n){let t=l("div","description");if(t.innerHTML=n.descriptionHtml,n.fields.length===0)return[t];let e=l("dl");for(let[s,i]of n.fields)e.append(l("dt","",s),l("dd","",i));return[t,e]}var T=`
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
`;function y(n){if(!n.checkVisibility({visibilityProperty:!0,opacityProperty:!0}))return!1;let{width:t,height:e}=n.getBoundingClientRect();return t>0&&e>0}function R(n,t){if(!y(n))return null;let{left:e,top:s,right:i,bottom:o}=n.getBoundingClientRect(),r=(p,d,c,u)=>{e=Math.max(e,p),s=Math.max(s,d),i=Math.min(i,c),o=Math.min(o,u)};r(0,0,window.innerWidth,window.innerHeight);for(let p=n;getComputedStyle(p).position!=="fixed";){let d=p.parentElement;if(!d||d===document.body||d===document.documentElement)break;if(getComputedStyle(d).overflow!=="visible"){let c=d.getBoundingClientRect();r(c.left,c.top,c.right,c.bottom)}p=d}if(i<=e||o<=s)return null;let a=new DOMRect(e,s,i-e,o-s);return C(n,a,t)?null:a}function C(n,t,e){let s=document.elementsFromPoint(t.left+t.width/2,t.top+t.height/2).find(i=>i!==e);for(let i=s??null;i;i=i.parentElement){if(i.contains(n)||n.contains(i))return!1;if(getComputedStyle(i).position==="fixed")return!0}return!1}var b="data-spec",w=20,M=class{constructor(t){this.spec=t;let e=document.createElement("style");e.textContent=T,this.host.attachShadow({mode:"open"}).append(e,this.layer),this.host.setAttribute("popover","manual"),this.toggle.title="\u4ED5\u69D8\u30A2\u30A4\u30B3\u30F3\u306E\u8868\u793A/\u975E\u8868\u793A",this.toggle.ariaPressed="true",this.toggle.addEventListener("click",()=>this.setEnabled(!this.enabled));let s=l("button","","\u5168\u3066\u958B\u304F");s.addEventListener("click",()=>this.openAll());let i=l("button","","\u5168\u3066\u9589\u3058\u308B");i.addEventListener("click",()=>this.closeAll()),this.listToggle.ariaPressed="false",this.listToggle.addEventListener("click",()=>this.setListOpen(this.list.el.hidden===!0)),this.toolbar.append(this.listToggle,s,i,this.toggle),this.list=new x(t,o=>this.select(o),()=>this.setListOpen(!1)),this.list.el.hidden=!0,this.layer.append(this.list.el,this.toolbar),window.addEventListener("resize",()=>this.rearrange());for(let o of["pointerdown","pointerup","mousedown","mouseup","click","keydown","keyup"])this.host.addEventListener(o,r=>r.stopPropagation());this.layer.addEventListener("mousedown",o=>{o.target.closest("button")&&o.preventDefault()}),window.addEventListener("keydown",o=>{o.key!=="Escape"||![...this.popups.values()].some(r=>!r.el.hidden)||(this.closeAll(),o.preventDefault(),o.stopImmediatePropagation())},!0)}spec;host=document.createElement("mock-spec-overlay");layer=l("div","layer");toggle=l("button","toggle","\u4ED5\u69D8");icons=new Map;highlights=[];popups=new Map;toolbar=l("div","toolbar");list;listToggle=l("button","","\u4E00\u89A7");selected=null;enabled=!0;start(){let t=()=>{this.update(),requestAnimationFrame(t)};t()}setEnabled(t){this.enabled=t,this.toggle.ariaPressed=String(t);for(let e of this.toolbar.querySelectorAll("button"))e!==this.toggle&&(e.hidden=!t);t||(this.closeAll(),this.setListOpen(!1))}setListOpen(t){this.list.el.hidden=!t,this.list.el.classList.remove("top"),this.listToggle.ariaPressed=String(t),t||this.select(null),this.rearrange()}select(t){if(this.selected=t,this.list.select(t),t===null)return;let e=[...document.querySelectorAll(`[${b}="${CSS.escape(t)}"]`)].filter(y);if(e.length===0)return;e[0].scrollIntoView({block:"center",inline:"nearest",behavior:"instant"});let s=this.list.el.offsetHeight,i=e.map(p=>{let{top:d,bottom:c}=p.getBoundingClientRect();return(d+c)/2}),o=i.filter(p=>p>=0&&p<=s).length,r=i.filter(p=>p>=window.innerHeight-s&&p<=window.innerHeight).length;(this.list.el.classList.contains("top")?r<o:o<r)&&(this.list.el.classList.toggle("top"),this.rearrange())}rearrange(){for(let t of this.popups.values())t.offset=null}update(){this.attach();let t=new Map,e=new Map;if(this.enabled)for(let i of document.querySelectorAll(`[${b}]`)){let o=i.getAttribute(b);e.set(o,e.get(o)||y(i));let r=R(i,this.host);if(!r)continue;let a=t.get(o);a?a.push(r):t.set(o,[r])}for(let[i,o]of this.icons)t.has(i)||(o.remove(),this.icons.delete(i));for(let[i,o]of t){let r=o[0];m(this.icons.get(i)??this.addIcon(i),h(r.right-w/2,0,window.innerWidth-w),h(r.top-w/2,0,window.innerHeight-w))}let s=new Set(this.popups.keys());this.selected!==null&&s.add(this.selected),this.updateHighlights([...s].flatMap(i=>(t.get(i)??[]).map(o=>({rect:o,selected:i===this.selected})))),this.updateList(e),this.placePopups()}attach(){let t=[...document.querySelectorAll("dialog:modal")].at(-1)??document.documentElement;this.host.parentNode!==t?this.list.keepScroll(()=>this.show(t)):this.host.matches(":popover-open")||this.host.showPopover()}show(t){t.append(this.host),this.host.showPopover()}updateList(t){let e=!this.list.el.hidden,s=e&&!this.list.el.classList.contains("top")?this.list.el.offsetHeight:0;if(f(this.toolbar,"bottom",`${s+12}px`),!e)return;let i=new Map;for(let o of Object.keys(this.spec.elements)){let r=t.get(o);i.set(o,r===void 0?"\u8981\u7D20\u306A\u3057":r?"":"\u975E\u8868\u793A")}this.list.setStatuses(i)}addIcon(t){let e=this.entry(t),s=l("button",e?"icon":"icon missing",e?"i":"!");return s.ariaLabel=e?`${t}\u306E\u4ED5\u69D8`:`${t}\u306E\u4ED5\u69D8\u304C\u3042\u308A\u307E\u305B\u3093`,s.title=s.ariaLabel,s.addEventListener("click",()=>this.popups.has(t)?this.close(t):this.open(t)),this.icons.set(t,s),this.layer.append(s),s}entry(t){return Object.hasOwn(this.spec.elements,t)?this.spec.elements[t]:void 0}openAll(){for(let t of document.querySelectorAll(`[${b}]`)){let e=t.getAttribute(b);this.entry(e)&&!this.popups.has(e)&&this.open(e)}}open(t){let e=this.entry(t),s=l("button","close","\xD7");s.ariaLabel="\u9589\u3058\u308B",s.addEventListener("click",()=>this.close(t));let i=l("header");i.append(l("div","key",t),s);let o=l("section","popup");o.append(i),e?o.append(...L(e)):o.append(l("p","","\u3053\u306E\u30AD\u30FC\u306F\u4ED5\u69D8\u66F8(YAML)\u306B\u66F8\u304B\u308C\u3066\u3044\u307E\u305B\u3093\u3002")),o.addEventListener("pointerdown",()=>{for(let{el:a}of this.popups.values())a.classList.toggle("front",a===o)});let r=l("div","line");this.layer.append(r,o),this.popups.set(t,{el:o,line:r,offset:null})}close(t){let e=this.popups.get(t);e?.el.remove(),e?.line.remove(),this.popups.delete(t)}closeAll(){for(let t of[...this.popups.keys()])this.close(t)}updateHighlights(t){for(;this.highlights.length>t.length;)this.highlights.pop().remove();for(;this.highlights.length<t.length;){let e=l("div","highlight");this.highlights.push(e),this.layer.prepend(e)}t.forEach(({rect:e,selected:s},i)=>{let o=this.highlights[i];o.classList.toggle("selected",s),m(o,e.left,e.top),f(o,"width",`${e.width}px`),f(o,"height",`${e.height}px`)})}placePopups(){let t=[];for(let[i,o]of this.popups){let r=this.icons.get(i)?.getBoundingClientRect();o.el.hidden=o.line.hidden=!r,r?o.offset?P(o,r,o.offset):t.push([o,r]):o.offset=null}if(t.length===0)return;let e=this.highlights.map(i=>i.getBoundingClientRect()),s=[this.toolbar,this.list.el,...this.icons.values()].map(i=>i.getBoundingClientRect());for(let i of this.popups.values())i.offset&&s.push(i.el.getBoundingClientRect());for(let[i,o]of t){let{left:r,top:a}=S(o,i.el.offsetWidth,i.el.offsetHeight,s,e);i.offset={left:r-o.left,top:a-o.top},P(i,o,i.offset),s.push(i.el.getBoundingClientRect())}}};function P({el:n,line:t},e,s){let i=e.left+s.left,o=e.top+s.top;m(n,i,o);let r=e.left+e.width/2,a=e.top+e.height/2,p=h(r,i,i+n.offsetWidth)-r,d=h(a,o,o+n.offsetHeight)-a;m(t,r,a),f(t,"width",`${Math.hypot(p,d)}px`),f(t,"transform",`rotate(${Math.atan2(d,p)}rad)`)}var A=window.__MOCK_SPEC__;A?new M(A).start():console.error("mock-spec: \u4ED5\u69D8\u30C7\u30FC\u30BF\u304C\u3042\u308A\u307E\u305B\u3093\u3002\u753B\u9762\u3054\u3068\u306EJavaScript(\u4F8B: spec/login.js)\u3092\u8AAD\u307F\u8FBC\u3093\u3067\u304F\u3060\u3055\u3044\u3002");})();
