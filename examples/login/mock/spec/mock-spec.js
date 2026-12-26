"use strict";(()=>{function p(s,t="",e=""){let n=document.createElement(s);return t&&(n.className=t),e&&(n.textContent=e),n}function b(s,t,e){f(s,"left",`${t}px`),f(s,"top",`${e}px`)}function f(s,t,e){s.style.getPropertyValue(t)!==e&&s.style.setProperty(t,e)}function k(s,t,e,n,i){let o=Math.max(8,window.innerWidth-t-8),r=Math.max(8,window.innerHeight-e-8),l={left:8,top:8},a=1/0,d=(c,h)=>{let y={left:u(c,8,o),top:u(h,8,r)},g=N(s,y,t,e);for(let T of n){if(g>=a)return;g+=P(T,y,t,e)}for(let T of i)g+=P(T,y,t,e)*.1;g<a&&([l,a]=[y,g])};d(s.right+8,s.top),d(s.left-8-t,s.top);for(let c=8;c<r+32;c+=32)for(let h=8;h<o+32;h+=32)d(h,c);return l}function R(s,t,e){let n=(r,l)=>e.some(a=>Math.abs(a.left-r.left)<t+l&&Math.abs(a.top-r.top)<t+l);if(!n(s,0))return s;let i=window.innerWidth-t,o=window.innerHeight-t;for(let r=2;r<=120;r+=2)for(let[l,a]of[[-r,0],[0,r],[r,0],[0,-r]]){let d={left:s.left+l,top:s.top+a};if(!(d.left<0||d.top<0||d.left>i||d.top>o)&&!n(d,2))return d}return s}function u(s,t,e){return Math.max(t,Math.min(s,e))}function N(s,t,e,n){let i=s.left+s.width/2,o=s.top+s.height/2;return Math.hypot(i-u(i,t.left,t.left+e),o-u(o,t.top,t.top+n))}function P(s,t,e,n){let i=Math.min(s.right,t.left+e)-Math.max(s.left,t.left),o=Math.min(s.bottom,t.top+n)-Math.max(s.top,t.top);return i>0&&o>0?i*o:0}var m="description";var w=class{constructor(t,e,n,i){this.spec=t;this.onSelect=e;let o=p("button","close","\xD7");o.ariaLabel="\u4E00\u89A7\u3092\u9589\u3058\u308B",o.addEventListener("click",i),this.moveButton.addEventListener("click",n),this.atTop=!1;let r=p("header");r.append(p("h2","",t.screen.name),this.moveButton,o),this.body.append(...S(t.screen,t.layout.screen),this.table(t)),this.el.ariaLabel="\u4ED5\u69D8\u306E\u4E00\u89A7",this.el.append(r,this.body)}spec;onSelect;el=p("section","list");moveButton=p("button","move");body=p("div","body");rows=new Map;columns=new Map;get atTop(){return this.el.classList.contains("top")}set atTop(t){this.el.classList.toggle("top",t),this.moveButton.textContent=t?"\u2193 \u4E0B\u306B\u79FB\u3059":"\u2191 \u4E0A\u306B\u79FB\u3059"}setStatuses(t){for(let[e,{row:n,status:i}]of this.rows){let o=t.get(e);i.textContent!==o&&(i.textContent=o),n.hidden=o==="\u8981\u7D20\u306A\u3057"&&this.spec.elements[e].common===!0}for(let{cells:e,keys:n}of this.columns.values()){let i=n.every(o=>this.rows.get(o).row.hidden);for(let o of e)o.hidden=i}}select(t){for(let[e,{row:n}]of this.rows)n.ariaSelected=String(e===t)}keepScroll(t){let{scrollLeft:e,scrollTop:n}=this.body;t(),this.body.scrollTo({left:e,top:n,behavior:"instant"})}table(t){let e=Object.entries(t.elements);for(let l of t.layout.list){let a=([,c])=>l===m||c.fields.some(([h])=>h===l),d=e.filter(a).map(([c])=>c);this.columns.set(l,{cells:[],keys:d})}let n=p("tr");for(let l of["\u30AD\u30FC","\u72B6\u614B",...this.columns.keys()]){let a=p("th","",l===m?"\u8AAC\u660E":l);a.scope="col",n.append(a),this.columns.get(l)?.cells.push(a)}let i=p("thead");i.append(n);let o=p("tbody");for(let[l,a]of e)o.append(this.row(l,a));let r=p("table","specs");return r.append(i,o),r}row(t,e){let n=p("tr");n.ariaSelected="false",n.addEventListener("click",l=>{l.target.closest("a")||getSelection()?.type==="Range"||this.onSelect(n.ariaSelected==="true"?null:t)});let i=p("td");i.append(p("button","key",t));let o=p("td","status");n.append(i,o);let r=new Map(e.fields);for(let[l,{cells:a}]of this.columns){let d=l===m?p("td","description"):p("td","value",r.get(l));l===m&&(d.innerHTML=e.descriptionHtml),a.push(d),n.append(d)}return this.rows.set(t,{row:n,status:o}),n}};function S(s,t){let e=new Map(s.fields),n=[],i=null;for(let o of t)if(o===m){if(!s.descriptionHtml)continue;let r=p("div","description");r.innerHTML=s.descriptionHtml,n.push(r),i=null}else e.has(o)&&(i||n.push(i=p("dl")),i.append(p("dt","",o),p("dd","",e.get(o))));return n}function E(s){let t=s.scrollHeight-s.clientHeight;if(t<=0)return null;let e=Math.min(80,t/3);return s.scrollTop>=t-e?"bottom":s.scrollTop<=e?"top":null}function H(s){return s===document.scrollingElement||s.clientWidth>=window.innerWidth/2&&s.clientHeight>=window.innerHeight/2}var A=`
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
`;function M(s){if(!s.checkVisibility({visibilityProperty:!0,opacityProperty:!0}))return!1;let{width:t,height:e}=s.getBoundingClientRect();return t>0&&e>0}function I(s,t){if(!M(s))return null;let{left:e,top:n,right:i,bottom:o}=s.getBoundingClientRect(),r=(a,d,c,h)=>{e=Math.max(e,a),n=Math.max(n,d),i=Math.min(i,c),o=Math.min(o,h)};r(0,0,window.innerWidth,window.innerHeight);for(let a=s;getComputedStyle(a).position!=="fixed";){let d=a.parentElement;if(!d||d===document.body||d===document.documentElement)break;if(getComputedStyle(d).overflow!=="visible"){let c=d.getBoundingClientRect();r(c.left,c.top,c.right,c.bottom)}a=d}if(i<=e||o<=n)return null;let l=new DOMRect(e,n,i-e,o-n);return _(s,l,t)?null:l}function _(s,t,e){let n=document.elementsFromPoint(t.left+t.width/2,t.top+t.height/2).find(i=>i!==e);for(let i=n??null;i;i=i.parentElement){if(i.contains(s)||s.contains(i))return!1;if(getComputedStyle(i).position==="fixed")return!0}return!1}var v="data-spec",x=20,L=class{constructor(t){this.spec=t;let e=document.createElement("style");e.textContent=A,this.host.attachShadow({mode:"open"}).append(e,this.layer),this.host.setAttribute("popover","manual"),this.toggle.title="\u4ED5\u69D8\u30A2\u30A4\u30B3\u30F3\u306E\u8868\u793A/\u975E\u8868\u793A",this.toggle.ariaPressed="true",this.toggle.addEventListener("click",()=>this.setEnabled(!this.enabled));let n=p("button","","\u5168\u3066\u958B\u304F");n.addEventListener("click",()=>this.openAll());let i=p("button","","\u5168\u3066\u9589\u3058\u308B");i.addEventListener("click",()=>this.closeAll()),this.listToggle.ariaPressed="false",this.listToggle.addEventListener("click",()=>this.setListOpen(this.list.el.hidden===!0)),this.toolbar.append(this.listToggle,n,i,this.toggle),this.list=new w(t,o=>this.select(o),()=>{this.listHome=this.list.atTop?"bottom":"top",this.moveList(!this.list.atTop)},()=>this.setListOpen(!1)),this.list.el.hidden=!0,this.layer.append(this.list.el,this.toolbar),window.addEventListener("resize",()=>this.rearrange()),document.addEventListener("scroll",o=>this.onScroll(o.target),!0);for(let o of["pointerdown","pointerup","mousedown","mouseup","click","keydown","keyup"])this.host.addEventListener(o,r=>r.stopPropagation());this.layer.addEventListener("mousedown",o=>{o.target.closest("button")&&o.preventDefault()}),window.addEventListener("keydown",o=>{o.key!=="Escape"||![...this.popups.values()].some(r=>!r.el.hidden)||(this.closeAll(),o.preventDefault(),o.stopImmediatePropagation())},!0)}spec;host=document.createElement("mock-spec-overlay");layer=p("div","layer");toggle=p("button","toggle","\u4ED5\u69D8");icons=new Map;highlights=[];popups=new Map;toolbar=p("div","toolbar");list;listToggle=p("button","","\u4E00\u89A7");listHome="bottom";scroller=null;edges=new WeakMap;selected=null;enabled=!0;start(){let t=()=>{this.update(),requestAnimationFrame(t)};t()}setEnabled(t){this.enabled=t,this.toggle.ariaPressed=String(t);for(let e of this.toolbar.querySelectorAll("button"))e!==this.toggle&&(e.hidden=!t);t||(this.closeAll(),this.setListOpen(!1))}setListOpen(t){if(this.list.el.hidden=!t,t){let e=this.scroller??document.scrollingElement;this.list.atTop=this.listHome==="top"||e!==null&&E(e)==="bottom"}this.listToggle.ariaPressed=String(t),t||this.select(null),this.rearrange()}moveList(t){this.list.atTop!==t&&(this.list.atTop=t,this.rearrange())}onScroll(t){let e=t instanceof Element?t:document.scrollingElement;if(!e||!H(e))return;this.scroller=e;let n=E(e);n!==this.edges.get(e)&&(this.edges.set(e,n),!this.list.el.hidden&&(n==="bottom"?this.moveList(!0):n==="top"&&this.moveList(this.listHome==="top")))}select(t){if(this.selected=t,this.list.select(t),t===null)return;let e=[...document.querySelectorAll(`[${v}="${CSS.escape(t)}"]`)].filter(M);if(e.length===0)return;e[0].scrollIntoView({block:"center",inline:"nearest",behavior:"instant"});for(let l=e[0];l;l=l.parentElement)this.edges.set(l,E(l));let n=this.list.el.offsetHeight,i=e.map(l=>{let{top:a,bottom:d}=l.getBoundingClientRect();return(a+d)/2}),o=i.filter(l=>l>=0&&l<=n).length,r=i.filter(l=>l>=window.innerHeight-n&&l<=window.innerHeight).length;o!==r&&this.moveList(o<r)}rearrange(){for(let t of this.popups.values())t.offset=null}update(){this.attach();let t=new Map,e=new Map;if(this.enabled)for(let o of document.querySelectorAll(`[${v}]`)){let r=o.getAttribute(v);e.set(r,e.get(r)||M(o));let l=I(o,this.host);if(!l)continue;let a=t.get(r);a?a.push(l):t.set(r,[l])}for(let[o,r]of this.icons)t.has(o)||(r.remove(),this.icons.delete(o));let n=[];for(let[o,r]of t){let l=r[0],a={left:u(l.right-x/2,0,window.innerWidth-x),top:u(l.top-x/2,0,window.innerHeight-x)},d=R(a,x,n);n.push(d),b(this.icons.get(o)??this.addIcon(o),d.left,d.top)}let i=new Set(this.popups.keys());this.selected!==null&&i.add(this.selected),this.updateHighlights([...i].flatMap(o=>(t.get(o)??[]).map(r=>({rect:r,selected:o===this.selected})))),this.updateList(e),this.placePopups()}attach(){let t=[...document.querySelectorAll("dialog:modal")].at(-1)??document.documentElement;this.host.parentNode!==t?this.list.keepScroll(()=>this.show(t)):this.host.matches(":popover-open")||this.host.showPopover()}show(t){t.append(this.host),this.host.showPopover()}updateList(t){let e=!this.list.el.hidden,n=e&&!this.list.atTop?this.list.el.offsetHeight:0;if(f(this.toolbar,"bottom",`${n+12}px`),!e)return;let i=new Map;for(let o of Object.keys(this.spec.elements)){let r=t.get(o);i.set(o,r===void 0?"\u8981\u7D20\u306A\u3057":r?"":"\u975E\u8868\u793A")}this.list.setStatuses(i)}addIcon(t){let e=this.entry(t),n=p("button",e?"icon":"icon missing",e?"i":"!");return n.ariaLabel=e?`${t}\u306E\u4ED5\u69D8`:`${t}\u306E\u4ED5\u69D8\u304C\u3042\u308A\u307E\u305B\u3093`,n.title=n.ariaLabel,n.addEventListener("click",()=>this.popups.has(t)?this.close(t):this.open(t)),this.icons.set(t,n),this.layer.append(n),n}entry(t){return Object.hasOwn(this.spec.elements,t)?this.spec.elements[t]:void 0}openAll(){for(let t of document.querySelectorAll(`[${v}]`)){let e=t.getAttribute(v);this.entry(e)&&!this.popups.has(e)&&this.open(e)}}open(t){let e=this.entry(t),n=p("button","close","\xD7");n.ariaLabel="\u9589\u3058\u308B",n.addEventListener("click",()=>this.close(t));let i=p("header");i.append(p("div","key",t),n);let o=p("section","popup");o.append(i),e?o.append(...S(e,this.spec.layout.popup)):o.append(p("p","","\u3053\u306E\u30AD\u30FC\u306F\u4ED5\u69D8\u66F8(YAML)\u306B\u66F8\u304B\u308C\u3066\u3044\u307E\u305B\u3093\u3002")),o.addEventListener("pointerdown",()=>{for(let{el:l}of this.popups.values())l.classList.toggle("front",l===o)});let r=p("div","line");this.layer.append(r,o),this.popups.set(t,{el:o,line:r,offset:null})}close(t){let e=this.popups.get(t);e?.el.remove(),e?.line.remove(),this.popups.delete(t)}closeAll(){for(let t of[...this.popups.keys()])this.close(t)}updateHighlights(t){for(;this.highlights.length>t.length;)this.highlights.pop().remove();for(;this.highlights.length<t.length;){let e=p("div","highlight");this.highlights.push(e),this.layer.prepend(e)}t.forEach(({rect:e,selected:n},i)=>{let o=this.highlights[i];o.classList.toggle("selected",n),b(o,e.left,e.top),f(o,"width",`${e.width}px`),f(o,"height",`${e.height}px`)})}placePopups(){let t=[];for(let[i,o]of this.popups){let r=this.icons.get(i)?.getBoundingClientRect();o.el.hidden=o.line.hidden=!r,r?o.offset?C(o,r,o.offset):t.push([o,r]):o.offset=null}if(t.length===0)return;let e=this.highlights.map(i=>i.getBoundingClientRect()),n=[this.toolbar,this.list.el,...this.icons.values()].map(i=>i.getBoundingClientRect());for(let i of this.popups.values())i.offset&&n.push(i.el.getBoundingClientRect());for(let[i,o]of t){let{left:r,top:l}=k(o,i.el.offsetWidth,i.el.offsetHeight,n,e);i.offset={left:r-o.left,top:l-o.top},C(i,o,i.offset),n.push(i.el.getBoundingClientRect())}}};function C({el:s,line:t},e,n){let i=e.left+n.left,o=e.top+n.top;b(s,i,o);let r=e.left+e.width/2,l=e.top+e.height/2,a=u(r,i,i+s.offsetWidth)-r,d=u(l,o,o+s.offsetHeight)-l;b(t,r,l),f(t,"width",`${Math.hypot(a,d)}px`),f(t,"transform",`rotate(${Math.atan2(d,a)}rad)`)}var O=window.__MOCK_SPEC__;O?new L(O).start():console.error("mock-spec: \u4ED5\u69D8\u30C7\u30FC\u30BF\u304C\u3042\u308A\u307E\u305B\u3093\u3002\u753B\u9762\u3054\u3068\u306EJavaScript(\u4F8B: spec/login.js)\u3092\u8AAD\u307F\u8FBC\u3093\u3067\u304F\u3060\u3055\u3044\u3002");})();
