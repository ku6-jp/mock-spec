"use strict";(()=>{function p(r,t="",e=""){let n=document.createElement(r);return t&&(n.className=t),e&&(n.textContent=e),n}function v(r,t,e){u(r,"left",`${t}px`),u(r,"top",`${e}px`)}function u(r,t,e){r.style.getPropertyValue(t)!==e&&r.style.setProperty(t,e)}function k(r,t,e,n,i){let o=Math.max(8,window.innerWidth-t-8),s=Math.max(8,window.innerHeight-e-8),l={left:8,top:8},d=1/0,a=(c,f)=>{let y={left:h(c,8,o),top:h(f,8,s)},b=N(r,y,t,e);for(let T of n){if(b>=d)return;b+=P(T,y,t,e)}for(let T of i)b+=P(T,y,t,e)*.1;b<d&&([l,d]=[y,b])};a(r.right+8,r.top),a(r.left-8-t,r.top);for(let c=8;c<s+32;c+=32)for(let f=8;f<o+32;f+=32)a(f,c);return l}function R(r,t,e){let n=(s,l)=>e.some(d=>Math.abs(d.left-s.left)<t+l&&Math.abs(d.top-s.top)<t+l);if(!n(r,0))return r;let i=window.innerWidth-t,o=window.innerHeight-t;for(let s=2;s<=120;s+=2)for(let[l,d]of[[-s,0],[0,s],[s,0],[0,-s]]){let a={left:r.left+l,top:r.top+d};if(!(a.left<0||a.top<0||a.left>i||a.top>o)&&!n(a,2))return a}return r}function h(r,t,e){return Math.max(t,Math.min(r,e))}function N(r,t,e,n){let i=r.left+r.width/2,o=r.top+r.height/2;return Math.hypot(i-h(i,t.left,t.left+e),o-h(o,t.top,t.top+n))}function P(r,t,e,n){let i=Math.min(r.right,t.left+e)-Math.max(r.left,t.left),o=Math.min(r.bottom,t.top+n)-Math.max(r.top,t.top);return i>0&&o>0?i*o:0}var g="description";var w=class{constructor(t,e,n,i){this.spec=t;this.onSelect=e;let o=p("button","close","\xD7");o.ariaLabel="\u4E00\u89A7\u3092\u9589\u3058\u308B",o.addEventListener("click",i),this.moveButton.addEventListener("click",n),this.atTop=!1;let s=p("header");s.append(p("h2","",t.screen.name),this.moveButton,o),this.body.append(...S(t.screen,t.layout.screen),this.table(t)),this.el.ariaLabel="\u4ED5\u69D8\u306E\u4E00\u89A7",this.el.append(s,this.body)}spec;onSelect;el=p("section","list");moveButton=p("button","move");body=p("div","body");tbody=p("tbody");rows=new Map;columns=new Map;get atTop(){return this.el.classList.contains("top")}set atTop(t){this.el.classList.toggle("top",t),this.moveButton.textContent=t?"\u2193 \u4E0B\u306B\u79FB\u3059":"\u2191 \u4E0A\u306B\u79FB\u3059"}setStatuses(t){for(let[e,{row:n,status:i}]of this.rows){let o=t.get(e);i.textContent!==o&&(i.textContent=o),n.hidden=o==="\u8981\u7D20\u306A\u3057"&&this.spec.elements[e].common===!0}for(let{cells:e,keys:n}of this.columns.values()){let i=n.every(o=>this.rows.get(o).row.hidden);for(let o of e)o.hidden=i}}sort(t){let e=new Set([...t,...this.rows.keys()]);this.tbody.append(...[...e].flatMap(n=>this.rows.get(n)?.row??[]))}select(t){for(let[e,{row:n}]of this.rows)n.ariaSelected=String(e===t)}keepScroll(t){let{scrollLeft:e,scrollTop:n}=this.body;t(),this.body.scrollTo({left:e,top:n,behavior:"instant"})}table(t){let e=Object.entries(t.elements);for(let s of t.layout.list){let l=([,a])=>s===g||a.fields.some(([c])=>c===s),d=e.filter(l).map(([a])=>a);this.columns.set(s,{cells:[],keys:d})}let n=p("tr");for(let s of["\u30AD\u30FC","\u72B6\u614B",...this.columns.keys()]){let l=p("th","",s===g?"\u8AAC\u660E":s);l.scope="col",n.append(l),this.columns.get(s)?.cells.push(l)}let i=p("thead");i.append(n);for(let[s,l]of e)this.tbody.append(this.row(s,l));let o=p("table","specs");return o.append(i,this.tbody),o}row(t,e){let n=p("tr");n.ariaSelected="false",n.addEventListener("click",l=>{l.target.closest("a")||getSelection()?.type==="Range"||this.onSelect(n.ariaSelected==="true"?null:t)});let i=p("td");i.append(p("button","key",t));let o=p("td","status");n.append(i,o);let s=new Map(e.fields);for(let[l,{cells:d}]of this.columns){let a=l===g?p("td","description"):p("td","value",s.get(l));l===g&&(a.innerHTML=e.descriptionHtml),d.push(a),n.append(a)}return this.rows.set(t,{row:n,status:o}),n}};function S(r,t){let e=new Map(r.fields),n=[],i=null;for(let o of t)if(o===g){if(!r.descriptionHtml)continue;let s=p("div","description");s.innerHTML=r.descriptionHtml,n.push(s),i=null}else e.has(o)&&(i||n.push(i=p("dl")),i.append(p("dt","",o),p("dd","",e.get(o))));return n}function E(r){let t=r.scrollHeight-r.clientHeight;if(t<=0)return null;let e=Math.min(80,t/3);return r.scrollTop>=t-e?"bottom":r.scrollTop<=e?"top":null}function H(r){return r===document.scrollingElement||r.clientWidth>=window.innerWidth/2&&r.clientHeight>=window.innerHeight/2}var A=`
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
dl + .description { margin-top: 8px; border-top: 1px solid #e5e7eb; }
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
.list .move { padding: 2px 10px; border: 1px solid #d1d5db; border-radius: 6px; background: #fff; color: #1d4ed8; }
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
`;function M(r){if(!r.checkVisibility({visibilityProperty:!0,opacityProperty:!0}))return!1;let{width:t,height:e}=r.getBoundingClientRect();return t>0&&e>0}function I(r,t){if(!M(r))return null;let{left:e,top:n,right:i,bottom:o}=r.getBoundingClientRect(),s=(d,a,c,f)=>{e=Math.max(e,d),n=Math.max(n,a),i=Math.min(i,c),o=Math.min(o,f)};s(0,0,window.innerWidth,window.innerHeight);for(let d=r;getComputedStyle(d).position!=="fixed";){let a=d.parentElement;if(!a||a===document.body||a===document.documentElement)break;if(getComputedStyle(a).overflow!=="visible"){let c=a.getBoundingClientRect();s(c.left,c.top,c.right,c.bottom)}d=a}if(i<=e||o<=n)return null;let l=new DOMRect(e,n,i-e,o-n);return _(r,l,t)?null:l}function _(r,t,e){let n=document.elementsFromPoint(t.left+t.width/2,t.top+t.height/2).find(i=>i!==e);for(let i=n??null;i;i=i.parentElement){if(i.contains(r)||r.contains(i))return!1;if(getComputedStyle(i).position==="fixed")return!0}return!1}var m="data-spec",x=20,L=class{constructor(t){this.spec=t;let e=document.createElement("style");e.textContent=A,this.host.attachShadow({mode:"open"}).append(e,this.layer),this.host.setAttribute("popover","manual"),this.toggle.title="\u4ED5\u69D8\u30A2\u30A4\u30B3\u30F3\u306E\u8868\u793A/\u975E\u8868\u793A",this.toggle.ariaPressed="true",this.toggle.addEventListener("click",()=>this.setEnabled(!this.enabled));let n=p("button","","\u5168\u3066\u958B\u304F");n.addEventListener("click",()=>this.openAll());let i=p("button","","\u5168\u3066\u9589\u3058\u308B");i.addEventListener("click",()=>this.closeAll()),this.listToggle.ariaPressed="false",this.listToggle.addEventListener("click",()=>this.setListOpen(this.list.el.hidden===!0)),this.toolbar.append(this.listToggle,n,i,this.toggle),this.list=new w(t,o=>this.select(o),()=>{this.listHome=this.list.atTop?"bottom":"top",this.moveList(!this.list.atTop)},()=>this.setListOpen(!1)),this.list.el.hidden=!0,this.layer.append(this.list.el,this.toolbar),window.addEventListener("resize",()=>this.rearrange()),document.addEventListener("scroll",o=>this.onScroll(o.target),!0);for(let o of["pointerdown","pointerup","mousedown","mouseup","click","keydown","keyup"])this.host.addEventListener(o,s=>s.stopPropagation());this.layer.addEventListener("mousedown",o=>{o.target.closest("button")&&o.preventDefault()}),window.addEventListener("keydown",o=>{o.key!=="Escape"||![...this.popups.values()].some(s=>!s.el.hidden)||(this.closeAll(),o.preventDefault(),o.stopImmediatePropagation())},!0)}spec;host=document.createElement("mock-spec-overlay");layer=p("div","layer");toggle=p("button","toggle","\u4ED5\u69D8");icons=new Map;highlights=[];popups=new Map;toolbar=p("div","toolbar");list;listToggle=p("button","","\u4E00\u89A7");listHome="bottom";scroller=null;edges=new WeakMap;selected=null;enabled=!0;start(){let t=()=>{this.update(),requestAnimationFrame(t)};t()}setEnabled(t){this.enabled=t,this.toggle.ariaPressed=String(t);for(let e of this.toolbar.querySelectorAll("button"))e!==this.toggle&&(e.hidden=!t);t||(this.closeAll(),this.setListOpen(!1))}setListOpen(t){if(this.list.el.hidden=!t,t){this.list.sort([...document.querySelectorAll(`[${m}]`)].map(n=>n.getAttribute(m)));let e=this.scroller??document.scrollingElement;this.list.atTop=this.listHome==="top"||e!==null&&E(e)==="bottom"}this.listToggle.ariaPressed=String(t),t||this.select(null),this.rearrange()}moveList(t){this.list.atTop!==t&&(this.list.atTop=t,this.rearrange())}onScroll(t){let e=t instanceof Element?t:document.scrollingElement;if(!e||!H(e))return;this.scroller=e;let n=E(e);n!==this.edges.get(e)&&(this.edges.set(e,n),!this.list.el.hidden&&(n==="bottom"?this.moveList(!0):n==="top"&&this.moveList(this.listHome==="top")))}select(t){if(this.selected=t,this.list.select(t),t===null)return;let e=[...document.querySelectorAll(`[${m}="${CSS.escape(t)}"]`)].filter(M);if(e.length===0)return;e[0].scrollIntoView({block:"center",inline:"nearest",behavior:"instant"});for(let l=e[0];l;l=l.parentElement)this.edges.set(l,E(l));let n=this.list.el.offsetHeight,i=e.map(l=>{let{top:d,bottom:a}=l.getBoundingClientRect();return(d+a)/2}),o=i.filter(l=>l>=0&&l<=n).length,s=i.filter(l=>l>=window.innerHeight-n&&l<=window.innerHeight).length;o!==s&&this.moveList(o<s)}rearrange(){for(let t of this.popups.values())t.offset=null}update(){this.attach();let t=new Map,e=new Map;if(this.enabled)for(let o of document.querySelectorAll(`[${m}]`)){let s=o.getAttribute(m);e.set(s,e.get(s)||M(o));let l=I(o,this.host);if(!l)continue;let d=t.get(s);d?d.push(l):t.set(s,[l])}for(let[o,s]of this.icons)t.has(o)||(s.remove(),this.icons.delete(o));let n=[];for(let[o,s]of t){let l=s[0],d={left:h(l.right-x/2,0,window.innerWidth-x),top:h(l.top-x/2,0,window.innerHeight-x)},a=R(d,x,n);n.push(a),v(this.icons.get(o)??this.addIcon(o),a.left,a.top)}let i=new Set(this.popups.keys());this.selected!==null&&i.add(this.selected),this.updateHighlights([...i].flatMap(o=>(t.get(o)??[]).map(s=>({rect:s,selected:o===this.selected})))),this.updateList(e),this.placePopups()}attach(){let t=[...document.querySelectorAll("dialog:modal")].at(-1)??document.documentElement;this.host.parentNode!==t?this.list.keepScroll(()=>this.show(t)):this.host.matches(":popover-open")||this.host.showPopover()}show(t){t.append(this.host),this.host.showPopover()}updateList(t){let e=!this.list.el.hidden,n=e&&!this.list.atTop?this.list.el.offsetHeight:0;if(u(this.toolbar,"bottom",`${n+12}px`),!e)return;let i=new Map;for(let o of Object.keys(this.spec.elements)){let s=t.get(o);i.set(o,s===void 0?"\u8981\u7D20\u306A\u3057":s?"":"\u975E\u8868\u793A")}this.list.setStatuses(i)}addIcon(t){let e=this.entry(t),n=p("button",e?"icon":"icon missing",e?"i":"!");return n.ariaLabel=e?`${t}\u306E\u4ED5\u69D8`:`${t}\u306E\u4ED5\u69D8\u304C\u3042\u308A\u307E\u305B\u3093`,n.title=n.ariaLabel,n.addEventListener("click",()=>this.popups.has(t)?this.close(t):this.open(t)),this.icons.set(t,n),this.layer.append(n),n}entry(t){return Object.hasOwn(this.spec.elements,t)?this.spec.elements[t]:void 0}openAll(){for(let t of document.querySelectorAll(`[${m}]`)){let e=t.getAttribute(m);this.entry(e)&&!this.popups.has(e)&&this.open(e)}}open(t){let e=this.entry(t),n=p("button","close","\xD7");n.ariaLabel="\u9589\u3058\u308B",n.addEventListener("click",()=>this.close(t));let i=p("header");i.append(p("div","key",t),n);let o=p("section","popup");o.append(i),e?o.append(...S(e,this.spec.layout.popup)):o.append(p("p","","\u3053\u306E\u30AD\u30FC\u306F\u4ED5\u69D8\u66F8(YAML)\u306B\u66F8\u304B\u308C\u3066\u3044\u307E\u305B\u3093\u3002")),o.addEventListener("pointerdown",()=>{for(let{el:l}of this.popups.values())l.classList.toggle("front",l===o)});let s=p("div","line");this.layer.append(s,o),this.popups.set(t,{el:o,line:s,offset:null})}close(t){let e=this.popups.get(t);e?.el.remove(),e?.line.remove(),this.popups.delete(t)}closeAll(){for(let t of[...this.popups.keys()])this.close(t)}updateHighlights(t){for(;this.highlights.length>t.length;)this.highlights.pop().remove();for(;this.highlights.length<t.length;){let e=p("div","highlight");this.highlights.push(e),this.layer.prepend(e)}t.forEach(({rect:e,selected:n},i)=>{let o=this.highlights[i];o.classList.toggle("selected",n),v(o,e.left,e.top),u(o,"width",`${e.width}px`),u(o,"height",`${e.height}px`)})}placePopups(){let t=[];for(let[i,o]of this.popups){let s=this.icons.get(i)?.getBoundingClientRect();o.el.hidden=o.line.hidden=!s,s?o.offset?C(o,s,o.offset):t.push([o,s]):o.offset=null}if(t.length===0)return;let e=this.highlights.map(i=>i.getBoundingClientRect()),n=[this.toolbar,this.list.el,...this.icons.values()].map(i=>i.getBoundingClientRect());for(let i of this.popups.values())i.offset&&n.push(i.el.getBoundingClientRect());for(let[i,o]of t){let{left:s,top:l}=k(o,i.el.offsetWidth,i.el.offsetHeight,n,e);i.offset={left:s-o.left,top:l-o.top},C(i,o,i.offset),n.push(i.el.getBoundingClientRect())}}};function C({el:r,line:t},e,n){let i=e.left+n.left,o=e.top+n.top;v(r,i,o);let s=e.left+e.width/2,l=e.top+e.height/2,d=h(s,i,i+r.offsetWidth)-s,a=h(l,o,o+r.offsetHeight)-l;v(t,s,l),u(t,"width",`${Math.hypot(d,a)}px`),u(t,"transform",`rotate(${Math.atan2(a,d)}rad)`)}var O=window.__MOCK_SPEC__;O?new L(O).start():console.error("mock-spec: \u4ED5\u69D8\u30C7\u30FC\u30BF\u304C\u3042\u308A\u307E\u305B\u3093\u3002\u753B\u9762\u3054\u3068\u306EJavaScript(\u4F8B: spec/login.js)\u3092\u8AAD\u307F\u8FBC\u3093\u3067\u304F\u3060\u3055\u3044\u3002");})();
