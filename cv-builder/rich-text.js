/* Skilleaze rich text: safe formatting inside CV fields (bold, italic, underline, colour, alignment, lists, links),
   the floating editing toolbar, and Word (DOCX) helpers. Plain text stays plain; formatted text is stored as a small safe HTML subset. */
(function(){
if(window.SKRT&&window.SKRT.__full)return;
const RICH=/<\/?(b|strong|i|em|u|s|strike|del|a|span|font|ul|ol|li|br|div|p)\b/i;
const escT=t=>String(t??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const fixAmp=s=>String(s??'').replace(/&amp;(?:amp;)+/g,'&amp;');
const unAmp=s=>String(s??'').replace(/&(?:amp;)+/g,'&');
const UNW=/^<span style="display:block;text-align:(left|center|right|justify)">([\s\S]*)<\/span>$/;
function unwrap(v){v=String(v??'');let al='',m;while((m=UNW.exec(v))){al=al||m[1];v=m[2];}return [al,v];}
const escA=t=>escT(t).replace(/"/g,'&quot;');
const COLOR=/^(#[0-9a-f]{3,8}|rgb\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\))$/i;
const ALIGN=/^(left|center|right|justify)$/;
const FONTOK=/^(arial|calibri|carlito|cambria|garamond|eb garamond|cormorant garamond|georgia|helvetica|lato|tahoma|times new roman|times|trebuchet ms|verdana|sans-serif|serif)$/i;
function fam(v){const p=String(v||'').split(',').map(x=>x.replace(/["']/g,'').trim()).filter(Boolean);if(!p.length||!p.every(x=>FONTOK.test(x)))return '';return p.map(x=>/\s/.test(x)?"'"+x+"'":x).join(', ');}
function hex(c){c=String(c||'').trim();const m=/rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(c);if(m)return '#'+[m[1],m[2],m[3]].map(n=>(+n).toString(16).padStart(2,'0')).join('');return COLOR.test(c)?c:'';}
function walk(node,out,top){
  for(const n of node.childNodes){
    if(n.nodeType===3){out.push(escT(n.nodeValue));continue;}
    if(n.nodeType!==1)continue;const t=n.tagName.toLowerCase();const inner=[];walk(n,inner,false);const h=inner.join('');
    if(t==='br'){out.push('<br>');continue;}
    if(t==='b'||t==='strong'||(n.style&&(n.style.fontWeight==='bold'||+n.style.fontWeight>=600))&&t!=='span'){out.push(h?'<b>'+h+'</b>':'');continue;}
    if(t==='i'||t==='em'){out.push(h?'<i>'+h+'</i>':'');continue;}
    if(t==='u'){out.push(h?'<u>'+h+'</u>':'');continue;}
    if(t==='s'||t==='strike'||t==='del'){out.push(h?'<s>'+h+'</s>':'');continue;}
    if(t==='a'){const href=n.getAttribute('href')||'';if(/^(https?:|mailto:|tel:)/i.test(href)&&h)out.push('<a href="'+escA(href)+'">'+h+'</a>');else out.push(h);continue;}
    if(t==='ul'||t==='ol'){if(h)out.push('<'+t+' style="margin:4px 0;padding-left:20px">'+h+'</'+t+'>');continue;}
    if(t==='li'){out.push('<li style="margin:0 0 2px">'+h+'</li>');continue;}
    let col='',w='',st='',dec='',al='',ff='',fz='';
    if(t==='font'){col=hex(n.getAttribute('color'));ff=fam(n.getAttribute('face'));}
    if(n.style){col=col||hex(n.style.color);w=n.style.fontWeight;st=n.style.fontStyle;dec=n.style.textDecorationLine||n.style.textDecoration||'';al=n.style.textAlign;ff=ff||fam(n.style.fontFamily);const z=String(n.style.fontSize||'');if(/^(0?\.\d+|[12](\.\d+)?)em$/.test(z)&&Math.abs(parseFloat(z)-1)>0.01)fz=z;}
    let x=h;if(w==='bold'||+w>=600)x='<b>'+x+'</b>';if(st==='italic')x='<i>'+x+'</i>';if(/underline/.test(dec))x='<u>'+x+'</u>';if(/line-through/.test(dec))x='<s>'+x+'</s>';
    if((col||ff||fz)&&x)x='<span style="'+(col?'color:'+col+';':'')+(ff?'font-family:'+ff+';':'')+(fz?'font-size:'+fz:'')+'">'+x+'</span>';
    if(t==='div'||t==='p'){if(ALIGN.test(al||'')&&x)x='<span style="display:block;text-align:'+al+'">'+x+'</span>';out.push((out.length&&!/<br>$/.test(out[out.length-1])?'<br>':'')+x);continue;}
    if(ALIGN.test(al||'')&&t==='span'&&/display:\s*block/.test(n.getAttribute('style')||''))x='<span style="display:block;text-align:'+al+'">'+x+'</span>';
    out.push(x);
  }
}
function clean(html){const d=document.createElement('template');d.innerHTML=fixAmp(html);const out=[];walk(d.content,out,true);
  return out.join('').replace(/^(<br>)+|(<br>)+$/g,'').replace(/(<br>){3,}/g,'<br><br>');}
function isRich(s){return RICH.test(String(s??''));}
function plain(s){s=String(s??'');if(!isRich(s))return unAmp(s);s=fixAmp(s);const d=document.createElement('div');d.innerHTML=s.replace(/<br\s*\/?>/gi,'\n').replace(/<\/li>/gi,'\n');return d.textContent.replace(/\n{3,}/g,'\n\n').trim();}
// value -> safe HTML for display (plain strings are escaped)
function html(s){s=String(s??'');return isRich(s)?clean(s):escT(unAmp(s));}
function hasFormat(h){return /<(b|i|u|s|a|span|ul|ol|li)\b/.test(h);}
// prepare a field for editing: alignment wrapper moves onto the element itself
function toEdit(n,v){v=String(v??'');const u=unwrap(v);const al=u[0];const wrapped=u[1]!==v;v=u[1];
  n.innerHTML=(wrapped||isRich(v))?clean(v):escT(unAmp(v)).replace(/\n/g,'<br>');if(al&&al!=='left'){n.style.textAlign=al;if(getComputedStyle(n).display==='inline')n.style.display='block';}else{n.style.textAlign='';}n.dataset.al=al&&al!=='left'?al:'';}
function fromEdit(n,multiline){let h=clean(n.innerHTML).replace(/&nbsp;/g,' ');h=unwrap(h)[1];const al=n.dataset.al||'';
  if(!hasFormat(h)&&!(al&&al!=='left')){const d=document.createElement('div');d.innerHTML=h.replace(/<br>/g,'\n');let t=d.textContent;t=multiline?t.replace(/\n{3,}/g,'\n\n'):t.replace(/\s*\n+\s*/g,' ');return t.replace(/[ \t]+/g,' ').trim();}
  if(!multiline)h=h.replace(/<br>/g,' ');h=h.trim();if(!plain(h).trim())return '';return al&&al!=='left'?'<span style="display:block;text-align:'+al+'">'+h+'</span>':h;}

/* ---------- toolbar ---------- */
const I={s:'<path d="M16 4H9a3 3 0 0 0-2.83 4"/><path d="M14 12a4 4 0 0 1 0 8H6"/><path d="M4 12h16"/>',fsUp:'<path d="M3.5 13h6"/><path d="m2 16 4.5-9 4.5 9"/><path d="M18 16V7"/><path d="m14 11 4-4 4 4"/>',fsDown:'<path d="M3.5 13h6"/><path d="m2 16 4.5-9 4.5 9"/><path d="M18 7v9"/><path d="m14 12 4 4 4-4"/>',join:'<path d="M4 6h11a4 4 0 0 1 0 8H8"/><path d="m11 11-3 3 3 3"/><path d="M4 20h8"/>',clear:'<path d="m7 21-4.3-4.3a1 1 0 0 1 0-1.4l9.6-9.6a1 1 0 0 1 1.4 0l5.6 5.6a1 1 0 0 1 0 1.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>',undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',redo:'<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
 b:'<path d="M6 4h8a4 4 0 0 1 0 8H6z"/><path d="M6 12h9a4 4 0 0 1 0 8H6z"/>',i:'<path d="M19 4h-9M14 20H5M15 4 9 20"/>',u:'<path d="M6 4v6a6 6 0 0 0 12 0V4"/><path d="M4 20h16"/>',
 color:'<path d="m5 16 7-13 7 13"/><path d="M7.5 11.5h9"/>',left:'<path d="M3 6h18M3 12h12M3 18h16"/>',center:'<path d="M3 6h18M6 12h12M4 18h16"/>',right:'<path d="M3 6h18M9 12h12M5 18h16"/>',justify:'<path d="M3 6h18M3 12h18M3 18h18"/>',
 ul:'<path d="M9 6h12M9 12h12M9 18h12"/><circle cx="4" cy="6" r="1.2"/><circle cx="4" cy="12" r="1.2"/><circle cx="4" cy="18" r="1.2"/>',ol:'<path d="M10 6h11M10 12h11M10 18h11"/><path d="M4 4v4M3 8h2M3 12.5a1 1 0 0 1 2 0c0 .8-2 1.5-2 2.5h2M3 17h1.5a1 1 0 0 1 0 2H3"/>',
 ind:'<path d="M21 6H11M21 12H11M21 18H11"/><path d="m3 8 4 4-4 4"/>',out:'<path d="M21 6H11M21 12H11M21 18H11"/><path d="m7 8-4 4 4 4"/>',hd:'<path d="M4 5v14M14 5v14M4 12h10"/><path d="M18 9h3M19.5 9v10"/>',
 link:'<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',unlink:'<path d="M18.8 13.2 21 11a5 5 0 0 0-7-7l-2.2 2.2M5.2 10.8 3 13a5 5 0 0 0 7 7l2.2-2.2M8 2v3M2 8h3M16 22v-3M22 16h-3"/>'};
const TIP={s:'Strikethrough',fsUp:'Larger text',fsDown:'Smaller text',font:'Font',undo:'Undo',redo:'Redo',b:'Bold',i:'Italic',u:'Underline',color:'Text colour',left:'Align left',center:'Align centre',right:'Align right',justify:'Justify',ul:'Bullets on / off for the selected lines',ol:'Numbered list',ind:'Sub-bullet (Tab)',out:'Back to a main bullet (Shift+Tab)',hd:'Heading line (no bullet)',link:'Add link',unlink:'Remove link',clear:'Clear formatting',join:'Join broken lines (text split across lines when it was copied)'};
const GROUPS=[['undo','redo'],['font','fsDown','fsUp'],['b','i','u','s','color'],['left','center','right','justify'],['ul','ol','ind','out','hd'],['link','unlink','clear','join']];
let bar=null,pal=null,cur=null,accent='#042D7C';
function css(){if(document.getElementById('skrt-css'))return;const s=document.createElement('style');s.id='skrt-css';s.textContent=`
.skrt{position:fixed;z-index:2147482000;display:flex;align-items:center;gap:2px;background:#FFFFFF;border:1px solid #E3E4E8;border-radius:14px;box-shadow:0 14px 36px rgba(4,45,124,.16);padding:5px;font-family:Lato,system-ui,sans-serif;max-width:calc(100vw - 16px);overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.skrt::-webkit-scrollbar{display:none}
.skrt button{all:unset;box-sizing:border-box;flex:none;width:34px;height:34px;border-radius:9px;display:flex;align-items:center;justify-content:center;color:#2C3E50;cursor:pointer;position:relative}
.skrt button:hover{background:#F1F3F6;color:#042D7C}.skrt button.on{background:#EEF2FA;color:#042D7C}.skrt button[disabled]{opacity:.3;cursor:default;background:none}
.skrt button:focus-visible{outline:2px solid #042D7C;outline-offset:1px}
.skrt button.fn{width:auto;min-width:118px;max-width:150px;padding:0 8px 0 10px;gap:6px;justify-content:space-between;font-size:13px;font-weight:700;border:1px solid #E3E4E8}.skrt button.fn .fl{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.skrt-fn{position:fixed;z-index:2147482001;background:#fff;border:1px solid #E3E4E8;border-radius:14px;box-shadow:0 14px 36px rgba(4,45,124,.16);padding:6px;display:flex;flex-direction:column;gap:2px;min-width:210px;max-height:340px;overflow:auto}
.skrt-fn .ttl{font-size:11px;font-weight:900;letter-spacing:.1em;color:#5B6470;padding:8px 10px 4px;font-family:Lato,system-ui,sans-serif}
.skrt-fn button{all:unset;cursor:pointer;padding:9px 10px;border-radius:9px;font-size:15px;color:#2C3E50;display:flex;justify-content:space-between;gap:10px}.skrt-fn button:hover{background:#F1F3F6}.skrt-fn button.on{background:#EEF2FA;color:#042D7C;font-weight:700}
.skrt i{flex:none;width:1px;height:20px;background:#E3E4E8;margin:0 4px}
.skrt .sw{position:absolute;left:9px;right:9px;bottom:5px;height:3px;border-radius:2px}
.skrt-pal{position:fixed;z-index:2147482001;background:#fff;border:1px solid #E3E4E8;border-radius:14px;box-shadow:0 14px 36px rgba(4,45,124,.16);padding:10px;display:grid;grid-template-columns:repeat(4,30px);gap:8px}
.skrt-pal button{all:unset;cursor:pointer;width:30px;height:30px;border-radius:999px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.12)}.skrt-pal button:hover{transform:scale(1.08)}
.skrt-pal .ttl{grid-column:1/-1;font-size:11px;font-weight:900;letter-spacing:.1em;color:#5B6470}
.skrt.dock{position:static!important;z-index:auto;box-shadow:none;width:100%;max-width:100%;box-sizing:border-box;border-radius:14px;padding:6px 8px;flex-wrap:nowrap}
.skrt.dock .hint{flex:1 1 auto;min-width:0;padding:0 10px;font-size:12px;color:#5B6470;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:right}
.skrt.dock.live .hint{color:#042D7C;font-weight:700}
.skrt:not(.dock) .hint{display:none}
@media (max-width:640px){.skrt{left:8px!important;right:8px;top:auto!important;bottom:calc(76px + env(safe-area-inset-bottom));justify-content:flex-start}}`;document.head.appendChild(s);}
const svg=d=>`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
function build(){css();bar=document.createElement('div');bar.className='skrt';bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','Text formatting');
  bar.innerHTML=GROUPS.map(g=>g.map(k=>k==='font'?`<button type="button" class="fn" data-k="font" title="Font" aria-label="Font" aria-haspopup="listbox"><span class="fl">Font</span><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></button>`:`<button type="button" data-k="${k}" title="${TIP[k]}" aria-label="${TIP[k]}">${svg(I[k])}${k==='color'?'<span class="sw"></span>':''}</button>`).join('')).join('<i></i>');
  bar.insertAdjacentHTML('beforeend','<span class="hint">Click any text on the CV to format it</span>');bar.style.display='none';document.body.appendChild(bar);
  bar.addEventListener('mousedown',e=>e.preventDefault());bar.addEventListener('touchstart',e=>{if(e.target.closest('button'))e.preventDefault();},{passive:false});
  bar.addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(!b||b.disabled)return;if(!cur){if(/^(undo|redo)$/.test(b.dataset.k))hist(b.dataset.k);return;}run(b.dataset.k,b);});
  bar.addEventListener('touchend',e=>{const b=e.target.closest('button[data-k]');if(!b||b.disabled)return;e.preventDefault();if(!cur){if(/^(undo|redo)$/.test(b.dataset.k))hist(b.dataset.k);return;}run(b.dataset.k,b);});}
function hist(k){/* app-level undo/redo (whole CV: lists, page setup, edits) */if(typeof window.SKHIST!=='function')return false;if(cur){const n=cur;try{n.blur();}catch(e){}setTimeout(()=>window.SKHIST(k),60);return true;}return window.SKHIST(k);}
function run(k,btn){const n=cur;if(!n)return;n.focus({preventScroll:true});
  if(k==='join'){const f=n.closest('[data-f]')||n;f.dispatchEvent(new CustomEvent('skrt-join',{bubbles:false}));return;}
  if(k==='color'){openPal(btn);return;}
  if(k==='font'){if(pal){closePal();return;}openFont(btn);return;}
  if(['left','center','right','justify'].includes(k)){n.dataset.al=k==='left'?'':k;n.style.textAlign=k==='left'?'':k;if(k!=='left'&&getComputedStyle(n).display==='inline')n.style.display='block';sync();return;}
  if(k==='link'){const sel=getSelection();if(!sel||sel.isCollapsed){alert('Select the text you want to link first.');return;}const r=sel.getRangeAt(0).cloneRange();let u=prompt('Link address (https://…, mailto: or tel:)','https://');if(!u)return;u=u.trim();if(!/^(https?:|mailto:|tel:)/i.test(u))u=(/@/.test(u)?'mailto:':'https://')+u.replace(/^\/+/,'');sel.removeAllRanges();sel.addRange(r);document.execCommand('createLink',false,u);sync();return;}
  if((k==='ul'||k==='ol')&&cur){listify(k);sync();return;}if(k==='ind'||k==='out'||k==='hd'){lineOp(k);sync();return;}if(k==='undo'||k==='redo'){const b0=n.innerHTML;let en=false;try{en=document.queryCommandEnabled(k);}catch(e){}if(en){try{document.execCommand(k,false,null);}catch(e){}}if(n.innerHTML===b0)hist(k);sync();return;}if(k==='fsUp'||k==='fsDown'){resize(k==='fsUp'?1:-1);return;}const C={s:'strikeThrough',undo:'undo',redo:'redo',b:'bold',i:'italic',u:'underline',ul:'insertUnorderedList',ol:'insertOrderedList',unlink:'unlink',clear:'removeFormat'}[k];
  try{document.execCommand('styleWithCSS',false,false);}catch(e){}document.execCommand(C,false,null);sync();}

/* Font size for the selected text: one step = 10% of the field's own size, kept between 70% and 180%.
   Stored as a relative size (em) so it follows the CV's text size and page fitting. */
function resize(d){const n=cur;if(!n)return;const sel=getSelection();if(!sel||!sel.rangeCount)return;let rg=sel.getRangeAt(0);
  if(sel.isCollapsed||!n.contains(rg.commonAncestorContainer)){rg=document.createRange();rg.selectNodeContents(n);sel.removeAllRanges();sel.addRange(rg);}
  const base=parseFloat(getComputedStyle(n).fontSize)||13;let el=rg.startContainer.nodeType===1?rg.startContainer:rg.startContainer.parentElement;if(!el||!n.contains(el))el=n;
  const now=parseFloat(getComputedStyle(el).fontSize)||base;const target=Math.max(base*0.7,Math.min(base*1.8,now+d*base*0.1));
  try{document.execCommand('styleWithCSS',false,false);}catch(e){}document.execCommand('fontSize',false,'7');
  n.querySelectorAll('font[size="7"]').forEach(f=>{const sp=document.createElement('span');while(f.firstChild)sp.appendChild(f.firstChild);f.replaceWith(sp);sp.querySelectorAll('span').forEach(x=>{x.style.fontSize='';});
    const pp=parseFloat(getComputedStyle(sp.parentElement||n).fontSize)||base;const em=Math.round(target/pp*100)/100;if(Math.abs(em-1)>0.01)sp.style.fontSize=em+'em';
    if(!sp.getAttribute('style'))sp.replaceWith(...sp.childNodes);});
  sync();}
/* Bullets / numbering for the SELECTED LINES of a text field (summary, paragraphs…): only those lines change.
   Clicking the same button again on bulleted lines turns them back into normal lines; bullet <-> number switches. */
function listLines(k){const t=cur;const tag=k==='ul'?'ul':'ol';const sel=getSelection();const S='',E='';
  let rg=sel&&sel.rangeCount?sel.getRangeAt(0):null;if(!rg||!t.contains(rg.commonAncestorContainer)){rg=document.createRange();rg.selectNodeContents(t);rg.collapse(false);}
  const a=rg.cloneRange();a.collapse(true);const b=rg.cloneRange();b.collapse(false);b.insertNode(document.createTextNode(E));a.insertNode(document.createTextNode(S));
  const tp=document.createElement('template');tp.innerHTML=clean(t.innerHTML);const lines=[];let L={h:'',l:null};const push=()=>{lines.push(L);L={h:'',l:null};};const has=h=>h.replace(/<[^>]+>|&nbsp;/g,'').trim();
  const visit=node=>{for(const c of [...node.childNodes]){if(c.nodeType===1&&(c.tagName==='UL'||c.tagName==='OL')){if(has(L.h))push();else if(L.h){const keep=L.h;L={h:'',l:null};[...c.children].forEach((li,q)=>lines.push({h:(q===0?keep:'')+li.innerHTML,l:c.tagName.toLowerCase()}));continue;}[...c.children].forEach(li=>lines.push({h:li.innerHTML,l:c.tagName.toLowerCase()}));continue;}
    if(c.nodeType===1&&c.tagName==='BR'){push();continue;}
    if(c.nodeType===1&&c.tagName==='SPAN'&&/display:\s*block/.test(c.getAttribute('style')||'')){if(has(L.h))push();visit(c);if(has(L.h))push();continue;}
    L.h+=c.nodeType===3?escT(c.nodeValue):c.outerHTML;}};
  visit(tp.content);if(has(L.h)||L.h||!lines.length)push();
  let si=lines.findIndex(x=>x.h.includes(S)),ei=lines.findIndex(x=>x.h.includes(E));if(si<0)si=ei<0?lines.length-1:ei;if(ei<0)ei=si;if(ei<si){const q=si;si=ei;ei=q;}
  const pick=lines.slice(si,ei+1).filter(x=>has(x.h.replace(/[]/g,''))||lines.length===1);const off=pick.length&&pick.every(x=>x.l===tag);
  for(let q=si;q<=ei;q++){if(!has(lines[q].h.replace(/[]/g,''))&&ei>si)continue;lines[q].l=off?null:tag;}
  let out='';for(let q=0;q<lines.length;){const x=lines[q];if(x.l){let items='';let j=q;while(j<lines.length&&lines[j].l===x.l){items+='<li>'+(lines[j].h||'&nbsp;')+'</li>';j++;}out+='<'+x.l+'>'+items+'</'+x.l+'>';q=j;}else{out+=x.h+(q+1<lines.length&&!lines[q+1].l?'<br>':'');q++;}}
  t.innerHTML=out;if(t.querySelector('ul,ol')&&getComputedStyle(t).display==='inline')t.style.display='block';
  try{const w=document.createTreeWalker(t,NodeFilter.SHOW_TEXT);let sN=null,sO=0,eN=null,eO=0,nd;const kill=[];while((nd=w.nextNode())){const v=nd.nodeValue;const i1=v.indexOf(S),i2=v.indexOf(E);if(i1>=0){sN=nd;sO=i1;}if(i2>=0){eN=nd;eO=i2;}if(i1>=0||i2>=0)kill.push(nd);}
    kill.forEach(nd=>{const v=nd.nodeValue;const i1=v.indexOf(S);nd.nodeValue=v.replace(/[]/g,'');if(nd===eN&&i1>=0&&i1<eO)eO--;});
    const rr=document.createRange();if(sN)rr.setStart(sN,Math.min(sO,sN.nodeValue.length));else{rr.selectNodeContents(t);rr.collapse(false);}if(eN)rr.setEnd(eN,Math.min(eO,eN.nodeValue.length));sel.removeAllRanges();sel.addRange(rr);}catch(x){}
  try{t.dispatchEvent(new Event('input',{bubbles:true}));}catch(x){}}
/* ---------- line types inside a list field (see SKLK in cv-engine.js): set on the <li> as data-mk, saved from there ---------- */
function selLis(t){const lis=[...t.querySelectorAll('li')];const sl=getSelection();const rg=sl&&sl.rangeCount?sl.getRangeAt(0):null;if(!rg||!t.contains(rg.commonAncestorContainer))return [];return lis.filter(li=>{try{return rg.intersectsNode(li);}catch(e){return false;}});}
function liBullet(li){const cs=getComputedStyle(li);return cs.display==='list-item'&&cs.listStyleType!=='none';}
function setKind(li,k){const ul=li.parentElement;const ucs=ul?getComputedStyle(ul):null;const pl=ucs?parseFloat(ucs.paddingLeft)||0:0;const uls=ucs?ucs.listStyleType:'disc';const was=li.dataset.mk||'';
  li.style.fontWeight='';li.style.marginLeft='';li.style.display='list-item';
  if(k==='h'){li.style.listStyle='none';li.style.display='block';li.style.marginLeft=(-pl)+'px';if(!li.querySelector('b,strong')&&li.textContent.trim())li.innerHTML='<b>'+li.innerHTML+'</b>';}
  else if(k==='p'){li.style.listStyle='none';}
  else if(k==='n'){li.style.listStyle=(uls==='decimal'?'lower-alpha':'circle')+' outside';li.style.marginLeft=(pl?18:36)+'px';}
  else{li.style.listStyle=(uls==='none'?'disc':uls)+' outside';if(!pl)li.style.marginLeft='18px';if(uls==='none')k='b';}
  if(was==='h'&&k!=='h'){const kids=[...li.childNodes].filter(c=>!(c.nodeType===3&&!c.nodeValue.trim()));if(kids.length===1&&kids[0].nodeType===1&&/^(B|STRONG)$/.test(kids[0].tagName))li.innerHTML=kids[0].innerHTML;}
  if(k)li.dataset.mk=k;else delete li.dataset.mk;}
function caretLi(t){const sl=getSelection();const an=sl&&sl.anchorNode;const ae=an&&(an.nodeType===1?an:an.parentElement);const li=ae&&ae.closest&&ae.closest('li');return li&&t.contains(li)?li:null;}
function lineOp(k){const t=cur;if(!t||!t.dataset.ul)return;let hit=selLis(t);if(!hit.length){const li=caretLi(t);if(li)hit=[li];}if(!hit.length)return;
  if(k==='ind')hit.forEach(li=>{const m=li.dataset.mk||'';if(m===''||m==='b')setKind(li,'n');});
  else if(k==='out')hit.forEach(li=>{if((li.dataset.mk||'')==='n')setKind(li,'');});
  else if(k==='hd'){const all=hit.every(li=>li.dataset.mk==='h');hit.forEach(li=>setKind(li,all?'':'h'));}
  try{t.dispatchEvent(new Event('input',{bubbles:true}));}catch(x){}}
function listKeys(n){if(n._skrtKeys||!n.dataset.ul)return;n._skrtKeys=1;
  n.addEventListener('keydown',ev=>{if(ev.key==='Tab'&&!ev.altKey&&!ev.ctrlKey&&!ev.metaKey){ev.preventDefault();const c=cur;cur=n;lineOp(ev.shiftKey?'out':'ind');cur=c;return;}
});
  /* Enter at the end of a heading starts a normal bullet line (runs the moment the new line exists, before any typing) */
  n.addEventListener('input',ev=>{if(ev.inputType!=='insertParagraph')return;const li=caretLi(n);if(li&&li.dataset.mk==='h'&&!li.textContent.replace(/\u00a0/g,' ').trim())setKind(li,'');});}
function listify(k){if(cur&&cur.dataset.ul){const lis=[...cur.querySelectorAll('li')];let hit=selLis(cur);if(!hit.length){const li=caretLi(cur);if(li)hit=[li];}
    const listNone=getComputedStyle(cur).listStyleType==='none';const nonB=hit.filter(li=>!liBullet(li));
    /* the whole list selected: switch the list itself (bullets / numbers / none) as before */
    if(!hit.length||(hit.length===lis.length&&(listNone?hit.every(li=>!li.dataset.mk):!nonB.length))){cur.dispatchEvent(new CustomEvent('skrt-list',{detail:k,bubbles:false}));return;}
    /* some lines: bullets on (if any of them has none) or off, only for those lines; the editor saves it from the lines themselves */
    const on=nonB.length>0;hit.forEach(li=>setKind(li,on?'':'p'));cur.dispatchEvent(new CustomEvent('skrt-item',{detail:{k,done:true,items:[]},bubbles:false}));return;}
  if(cur&&!cur.dataset.ul){listLines(k);return;}const sel=getSelection();const an=sel&&sel.anchorNode;const ae=an&&(an.nodeType===1?an:an.parentElement);let t=cur;if(cur.dataset.ul){const li=ae&&ae.closest('li');if(!li||!cur.contains(li))return;t=li;}
  const tag=k==='ul'?'UL':'OL';
  /* lists anywhere inside the field (they can sit inside a wrapper span/div): clicking the same list button again removes the bullets */
  const top=[...t.querySelectorAll('ul,ol')].filter(l=>{const p=l.parentElement&&l.parentElement.closest('ul,ol');return !p||!t.contains(p);});
  if(top.length&&!t.matches('li')){const same=top.every(l=>l.tagName===tag);
    top.forEach(l=>{if(same){const h=[...l.children].map(li=>li.innerHTML).filter(x=>x.replace(/<[^>]+>|&nbsp;/g,'').trim()).join('<br>');const tmp=document.createElement('span');tmp.innerHTML=h;const prev=l.previousSibling;const needBr=prev&&!(prev.nodeType===1&&/^(BR|DIV|P)$/.test(prev.tagName))&&String(prev.textContent||'').trim();const frag=document.createDocumentFragment();if(needBr)frag.appendChild(document.createElement('br'));while(tmp.firstChild)frag.appendChild(tmp.firstChild);l.replaceWith(frag);}
      else{const nl=document.createElement(tag.toLowerCase());if(l.getAttribute('style'))nl.setAttribute('style',l.getAttribute('style'));nl.innerHTML=l.innerHTML;l.replaceWith(nl);}});
    t.innerHTML=t.innerHTML.replace(/^(\s*<br\s*\/?>)+|(<br\s*\/?>\s*)+$/gi,'');
    try{t.dispatchEvent(new Event('input',{bubbles:true}));}catch(x){}
    try{const e=document.createRange();e.selectNodeContents(t);e.collapse(false);sel.removeAllRanges();sel.addRange(e);}catch(x){}return;}
  const ex=[...t.querySelectorAll(':scope > ul, :scope > ol')];let html;
  if(ex.length){const same=ex.every(l=>l.tagName===tag);html=same?ex.map(l=>[...l.children].map(li=>li.innerHTML).join('<br>')).join('<br>'):t.innerHTML.replace(/<(\/?)(ul|ol)\b/gi,'<$1'+tag.toLowerCase());if(same){const rest=t.cloneNode(true);rest.querySelectorAll(':scope > ul, :scope > ol').forEach(l=>l.remove());const pre=rest.innerHTML.replace(/(<br>)+$/,'');html=(pre?pre+'<br>':'')+html;}}
  else{const parts=t.innerHTML.split(/<br\s*\/?>|<\/div>\s*<div[^>]*>|<\/p>\s*<p[^>]*>/i).map(s=>s.replace(/^<(div|p)[^>]*>|<\/(div|p)>$/gi,'').trim()).filter(s=>s.replace(/<[^>]+>|&nbsp;/g,'').trim());if(!parts.length)parts.push('&nbsp;');html='<'+tag.toLowerCase()+'>'+parts.map(p=>'<li>'+p+'</li>').join('')+'</'+tag.toLowerCase()+'>';}
  if(getComputedStyle(cur).display==='inline'){cur.style.display='inline-block';cur.style.verticalAlign='top';}
  const r=document.createRange();r.selectNodeContents(t);sel.removeAllRanges();sel.addRange(r);let ok=false;try{ok=document.execCommand('insertHTML',false,html);}catch(e){}
  if(!ok||!t.innerHTML.toLowerCase().includes('<'+tag.toLowerCase()) && !ex.length){t.innerHTML=html;}
  try{const e=document.createRange();e.selectNodeContents(t);e.collapse(false);sel.removeAllRanges();sel.addRange(e);}catch(x){}}
function openPal(btn){closePal();pal=document.createElement('div');pal.className='skrt-pal';const cols=[['Automatic',''],['Black','#111111'],['Dark grey','#444444'],['CV colour',accent],['Navy','#1F3A5F'],['Blue','#1E4D8C'],['Maroon','#6E2633'],['Green','#2E5E4E']];
  pal.innerHTML='<div class="ttl">TEXT COLOUR</div>'+cols.map(([l,c])=>`<button type="button" title="${l}" aria-label="${l}" data-c="${c}" style="background:${c||'linear-gradient(135deg,#fff 45%,#D33 46%,#D33 54%,#fff 55%)'}"></button>`).join('');
  document.body.appendChild(pal);const r=btn.getBoundingClientRect();pal.style.left=Math.min(innerWidth-pal.offsetWidth-8,Math.max(8,r.left-10))+'px';pal.style.top=(r.bottom+6+pal.offsetHeight>innerHeight?r.top-pal.offsetHeight-6:r.bottom+6)+'px';
  pal.addEventListener('mousedown',e=>e.preventDefault());pal.addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b)return;cur&&cur.focus({preventScroll:true});try{document.execCommand('styleWithCSS',false,true);}catch(x){}
    document.execCommand('foreColor',false,b.dataset.c||getComputedStyle(cur).color);try{document.execCommand('styleWithCSS',false,false);}catch(x){}closePal();sync();});}
const FONTS=[['Template font',''],['Arial','Arimo, Arial, sans-serif'],['Calibri','Carlito, Calibri, sans-serif'],['Cambria','Caladea, Cambria, serif'],['Garamond','"EB Garamond", Garamond, serif'],['Georgia','Gelasio, Georgia, serif'],['Lato','Lato, sans-serif'],['Merriweather','Merriweather, serif'],['Montserrat','Montserrat, sans-serif'],['Open Sans','"Open Sans", sans-serif'],['Raleway','Raleway, sans-serif'],['Roboto','Roboto, Arial, sans-serif'],['Source Sans 3','"Source Sans 3", sans-serif'],['Times New Roman','Tinos, "Times New Roman", serif']];
function curFont(){let v='';try{v=document.queryCommandValue('fontName')||'';}catch(e){}v=String(v).split(',')[0].replace(/["']/g,'').trim();const tf=cur?String(getComputedStyle(cur).fontFamily).split(',')[0].replace(/["']/g,'').trim():'';return {v,tf};}
function openFont(btn){closePal();pal=document.createElement('div');pal.className='skrt-fn';pal.setAttribute('role','listbox');const {v,tf}=curFont();
  pal.innerHTML='<div class="ttl">FONT</div>'+FONTS.map(([l,c])=>{const on=c?l.toLowerCase()===v.toLowerCase()&&v.toLowerCase()!==tf.toLowerCase():!v||v.toLowerCase()===tf.toLowerCase();return `<button type="button" role="option" data-f="${c.replace(/"/g,'&quot;')}" class="${on?'on':''}" style="font-family:${(c||'inherit').replace(/"/g,"'")}">${l}${on?'<span>✓</span>':''}</button>`;}).join('');
  document.body.appendChild(pal);const r=btn.getBoundingClientRect();pal.style.left=Math.min(innerWidth-pal.offsetWidth-8,Math.max(8,r.left))+'px';pal.style.top=(r.bottom+6+pal.offsetHeight>innerHeight?Math.max(8,r.top-pal.offsetHeight-6):r.bottom+6)+'px';
  pal.addEventListener('mousedown',e=>e.preventDefault());pal.addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(!b||!cur)return;cur.focus({preventScroll:true});const fam=b.dataset.f;const sel=getSelection();
    if(!sel||!sel.rangeCount||sel.isCollapsed||!cur.contains(sel.anchorNode)){const rg=document.createRange();rg.selectNodeContents(cur);sel.removeAllRanges();sel.addRange(rg);}
    const all=sel.toString().trim()===cur.textContent.trim();
    if(!fam){if(all){cur.querySelectorAll('[style*="font-family"]').forEach(x=>x.style.fontFamily='');cur.querySelectorAll('font[face]').forEach(x=>x.removeAttribute('face'));}else{try{document.execCommand('styleWithCSS',false,true);}catch(x){}document.execCommand('fontName',false,getComputedStyle(cur).fontFamily);}}
    else{try{document.execCommand('styleWithCSS',false,true);}catch(x){}document.execCommand('fontName',false,fam);}
    try{document.execCommand('styleWithCSS',false,false);}catch(x){}cur.dispatchEvent(new Event('input',{bubbles:true}));closePal();sync();});}
function closePal(){if(pal){pal.remove();pal=null;}}
function fitHint(){/* the docked hint shows only when there is room for it (more buttons now), never as a cut-off letter */if(!bar)return;const h=bar.querySelector('.hint');if(!h)return;h.style.visibility='';if(bar.classList.contains('dock')&&h.clientWidth<150)h.style.visibility='hidden';}
function sync(){fitHint();if(!bar||!cur)return;const q=c=>{try{return document.queryCommandState(c);}catch(e){return false;}};
  const st={s:q('strikeThrough'),b:q('bold'),i:q('italic'),u:q('underline'),ul:q('insertUnorderedList'),ol:q('insertOrderedList')};const al=cur.dataset.al||'left';
  bar.querySelectorAll('button[data-k]').forEach(b=>{const k=b.dataset.k;b.classList.toggle('on',!!st[k]||k===al);});
  let col='';try{col=document.queryCommandValue('foreColor');}catch(e){}const sw=bar.querySelector('.sw');if(sw)sw.style.background=col||'#2C3E50';
  const fl=bar.querySelector('.fn .fl');if(fl){const {v,tf}=curFont();const k=FONTS.find(([l])=>l.toLowerCase()===(v||tf).toLowerCase());fl.textContent=k?k[0]:(v||tf||'Font');fl.style.fontFamily=k&&k[1]?k[1]:'';}}
function place(){if(!bar||!cur||bar.classList.contains('dock'))return;if(innerWidth<=640){bar.style.top='';bar.style.left='';return;}const r=cur.getBoundingClientRect();const bw=bar.offsetWidth,bh=bar.offsetHeight;
  let y=r.top-bh-10;if(y<70)y=r.bottom+10;const x=Math.min(innerWidth-bw-8,Math.max(8,r.left+r.width/2-bw/2));bar.style.top=y+'px';bar.style.left=x+'px';}
function show(n,opt){if(!bar)build();dock();cur=n;bar.querySelectorAll('button[data-k]').forEach(b=>b.disabled=false);bar.classList.add('live');const ht=bar.querySelector('.hint');if(ht)ht.textContent='Formatting: '+(n.dataset.f?String(n.dataset.f).split('.')[0].replace(/^exp$/,'experience').replace(/^edu$/,'education'):'text');accent=(opt&&opt.accent)||accent;const multi=!!(opt&&opt.multi),list=!!(opt&&opt.lists);
  bar.querySelectorAll('[data-k=ul],[data-k=ol]').forEach(b=>b.disabled=!list);bar.querySelectorAll('[data-k=ind],[data-k=out],[data-k=hd]').forEach(b=>b.disabled=!n.dataset.ul);listKeys(n);const fk=String(n.dataset.f||'');const inl=getComputedStyle(n).display==='inline'&&!n.dataset.al;const par=n.parentElement;const solo=!par||par.textContent.replace(/\s+/g,'')===n.textContent.replace(/\s+/g,'');const noAl=!!(opt&&opt.noAlign)||/^heads\./.test(fk)||(inl&&!solo);bar.querySelectorAll('[data-k=left],[data-k=center],[data-k=right],[data-k=justify]').forEach(b=>{b.disabled=noAl;b.title=noAl?'Alignment is set by the template here':TIP[b.dataset.k];});
  bar.style.display='flex';place();sync();}
function hide(n){if(cur&&n&&cur!==n)return;cur=null;closePal();if(!bar)return;if(bar.classList.contains('dock')){idle();return;}bar.style.display='none';}
function idle(){if(!bar)return;bar.classList.remove('live');const fl=bar.querySelector('.fn .fl');if(fl){fl.textContent='Font';fl.style.fontFamily='';}bar.querySelectorAll('button[data-k]').forEach(b=>{b.disabled=!(/^(undo|redo)$/.test(b.dataset.k)&&typeof window.SKHIST==='function');b.classList.remove('on');});const ht=bar.querySelector('.hint');if(ht)ht.textContent='Click any text on the CV to format it';fitHint();}
function dock(){const h=document.querySelector('[data-skrt-dock]');const want=h&&innerWidth>640?h:null;if(want){if(!bar)build();if(bar.parentNode!==want){want.appendChild(bar);bar.classList.add('dock');bar.style.top='';bar.style.left='';bar.style.display='flex';if(!cur)idle();}}else if(bar&&bar.classList.contains('dock')){bar.classList.remove('dock');document.body.appendChild(bar);bar.querySelectorAll('button[data-k]').forEach(b=>b.disabled=false);if(!cur)bar.style.display='none';else place();}}
setInterval(dock,400);addEventListener('resize',dock);
document.addEventListener('selectionchange',()=>{if(cur&&document.activeElement===cur)sync();});
addEventListener('scroll',()=>{if(cur)place();},true);addEventListener('resize',()=>{if(cur)place();});
document.addEventListener('keydown',e=>{if(!cur||document.activeElement!==cur||!(e.metaKey||e.ctrlKey))return;const k=e.key.toLowerCase();if(k==='b'||k==='i'||k==='u'){e.preventDefault();run(k);}});

/* ---------- Word (DOCX) ---------- */
// rich string -> array of docx runs, honouring bold/italic/underline/colour/links and line breaks
function runs(X,s,base,mk){s=String(s??'');if(!isRich(s))return [mk(s,base)];const d=document.createElement('template');d.innerHTML=clean(s);const out=[];
  const go=(node,st)=>{for(const n of node.childNodes){if(n.nodeType===3){if(n.nodeValue)out.push({t:n.nodeValue,st:Object.assign({},st)});continue;}if(n.nodeType!==1)continue;const t=n.tagName.toLowerCase();const s2=Object.assign({},st);
    if(t==='br'){out.push({br:1,st});continue;}if(t==='b')s2.bold=true;if(t==='i')s2.italics=true;if(t==='u')s2.underline={};if(t==='span'&&n.style.color)s2.color=hex(n.style.color).replace('#','');if(t==='a')s2.link=n.getAttribute('href');if(t==='li'||t==='ul'||t==='ol')continue;go(n,s2);}};
  go(d.content,{});
  return out.map(o=>{if(o.br)return mk('',Object.assign({},base,{break:1}));const {link,...st}=o.st;const r=mk(o.t,Object.assign({},base,st,link?{color:'0563C1',underline:{}}:{}));return link&&X.ExternalHyperlink?new X.ExternalHyperlink({link,children:[r]}):r;});}
function align(X,s){const m=/^<span style="display:block;text-align:(left|center|right|justify)">/.exec(String(s??''));if(!m||!X.AlignmentType)return undefined;return {left:X.AlignmentType.LEFT,center:X.AlignmentType.CENTER,right:X.AlignmentType.RIGHT,justify:X.AlignmentType.JUSTIFIED}[m[1]];}
// a multi-paragraph rich field (e.g. summary) -> docx paragraphs, lists become bullets / numbers
function paras(X,s,base,mk,P){s=String(s??'');const al=align(X,s);const o=al?{alignment:al}:{};
  if(!isRich(s))return s.split(/\n+/).filter(t=>t.trim()).map(t=>P([mk(t,base)],o));
  const d=document.createElement('template');d.innerHTML=clean(s);const res=[];let buf=document.createElement('div');
  const flush=()=>{const h=buf.innerHTML.replace(/^(<br>)+|(<br>)+$/g,'');if(h.replace(/<[^>]+>/g,'').trim())h.split(/<br><br>/).forEach(part=>res.push(P(runs(X,part,base,mk),o)));buf=document.createElement('div');};
  const root=d.content.childNodes.length===1&&d.content.firstChild.nodeType===1&&/display:\s*block/.test(d.content.firstChild.getAttribute('style')||'')?d.content.firstChild:d.content;
  for(const n of [...root.childNodes]){const t=n.nodeType===1?n.tagName.toLowerCase():'';
    if(t==='ul'||t==='ol'){flush();[...n.children].forEach((li,i)=>res.push(P(runs(X,li.innerHTML,base,mk),Object.assign({},o,t==='ul'?{bullet:{level:0}}:{numbering:{reference:'sk-num',level:0}}))));}
    else buf.appendChild(n.cloneNode(true));}
  flush();return res;}
const numbering={config:[{reference:'sk-num',levels:[{level:0,format:'decimal',text:'%1.',alignment:'left',style:{paragraph:{indent:{left:360,hanging:260}}}}]}]};
// square/rounded/circle photo as PNG with transparent corners, matching the preview crop
function photoPng(src,shape){return new Promise(ok=>{if(!src)return ok(null);const img=new Image();img.crossOrigin='anonymous';img.onload=()=>{const S=360,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');
  const r=shape==='circle'?S/2:shape==='square'?0:S*(typeof shape==='number'?shape:.14);if(r>0){x.beginPath();x.moveTo(r,0);x.arcTo(S,0,S,S,r);x.arcTo(S,S,0,S,r);x.arcTo(0,S,0,0,r);x.arcTo(0,0,S,0,r);x.closePath();x.clip();}
  const m=Math.min(img.width,img.height),sx=(img.width-m)/2,sy=(img.height-m)*.15;x.drawImage(img,sx,sy,m,m,0,0,S,S);
  c.toBlob(b=>{if(!b)return ok(null);b.arrayBuffer().then(a=>ok(new Uint8Array(a)));},'image/png');};img.onerror=()=>ok(null);img.src=src;});}


// Join lines that were hard-wrapped by a PDF / Word copy-paste ("...with practical\nsingle-engine...") back into one paragraph,
// so the text fills the width and alignment/justify works. Blank lines and bullet lines are kept.
// mode 'para' (summary): join any wrapped line; mode 'bullets': only join continuation lines that start in lower case.
function reflow(v,mode){v=String(v??'');if(!/\n|<br\s*\/?>/i.test(v))return v;
  const parts=v.split(/(\n|<br\s*\/?>)/i);const segs=[],brk=[];for(let i=0;i<parts.length;i+=2){segs.push(parts[i]);if(i+1<parts.length)brk.push(parts[i+1]);}
  const P=t=>String(t).replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').trim();
  const full=segs.slice(0,-1).map(P).filter(Boolean);if(full.length<2)return v;
  const avg=full.reduce((a,t)=>a+t.length,0)/full.length;if(avg<45)return v; // short lines = written that way on purpose
  const BUL=/^([•·▪‣◦●○■□➢➤►\-\*–—]|\d{1,2}[.)]\s)/;
  let out=segs[0];
  for(let i=1;i<segs.length;i++){const a=P(segs[i-1]),b=P(segs[i]);
    const join=a&&b&&!BUL.test(b)&&a.length>=35&&(mode==='bullets'?(/^[a-z(]/.test(b)&&!/[.!?;:]$/.test(a)):(/^[a-z(0-9]/.test(b)||!/[.!?:]$/.test(a)));
    out=join?out.replace(/\s+$/,'')+' '+segs[i].replace(/^\s+/,''):out+brk[i-1]+segs[i];}
  return out;}

// Keep inline formatting (bold/italic/underline/colour/size spans) when a field is edited as plain text in the form:
// unchanged lines keep their rich version; changed lines get each formatted phrase re-applied if that phrase is still there.
function rewrap(old,val){old=String(old==null?'':old);val=String(val==null?'':val);
  const E=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const P=s=>String(s).replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&');
  const inner=old.replace(/^<span style="display:block;text-align:[a-z]+">([\s\S]*)<\/span>$/,'$1');
  const oldLines=inner.split(/<br\s*\/?>|\n|<\/(?:p|div|li)>/i).map(x=>x.replace(/<\/?(?:p|div|li|ul|ol)\b[^>]*>/gi,''));
  const byPlain=new Map();oldLines.forEach(h=>{const k=P(h).trim();if(k&&!byPlain.has(k))byPlain.set(k,h);});
  const marks=[];const rx=/<(b|strong|i|em|u|span|font)\b[^>]*>([^<]{1,200})<\/\1>/gi;let m;while((m=rx.exec(inner))){const t=P(m[2]).trim();if(t.length>=2)marks.push({open:m[0].slice(0,m[0].indexOf('>')+1),close:'</'+m[1]+'>',t});}
  const out=val.split('\n').map(line=>{const k=line.trim();if(byPlain.has(k))return byPlain.get(k).trim();let h=E(line);
    marks.forEach(mk=>{const et=E(mk.t);const i=h.indexOf(et);if(i<0)return;const before=h.slice(0,i);if((before.match(/</g)||[]).length!==(before.match(/>/g)||[]).length)return;h=before+mk.open+et+mk.close+h.slice(i+et.length);});return h;});
  const res=out.join('<br>');return /<(b|strong|i|em|u|span|font)\b/i.test(res)?res:val;}

/* Broken-line repair: text copied from a PDF or another tool often keeps the source's line wraps
   ("...experience in" / "Neurosurgical ICU ..."), so one sentence shows as two lines or two bullets.
   Joins a line to the one above only when the sentence clearly continues, and drops AI marker tags
   such as "[expanded]". mode 'para' = paragraph field (summary), 'list' = bullet / item field. */
const AITAG=/[ \t]*\[(?:expanded|rewritten|added|new|edited|improved|revised|enhanced|updated|optimi[sz]ed|tailored|quantified|ai(?:[- ]?(?:generated|written|added|enhanced))?)\]/gi;
function joinLines(v,mode){if(v==null)return v;v=String(v);const v0=v;const P=l=>plain(l).replace(/[\u200b\u200c\u2060]/g,'').replace(/\u00a0/g,' ').trim();
  /* tag-only lines (e.g. a lone "[expanded]") go; other lines just lose the tag */
  v=v.split('\n').map(l=>{if(!AITAG.test(l)){AITAG.lastIndex=0;return l;}AITAG.lastIndex=0;const t=l.replace(AITAG,'');return P(t)===''&&P(l)!==''?null:t;}).filter(l=>l!==null).join('\n');
  const marked=l=>/^[\u200b\u200c\u2060]/.test(l)||/^\s*#{1,3}\s/.test(l)||/^\s*<b>[^<]*<\/b>\s*$/.test(l);
  const bstart=t=>/^([•●▪■◦○·*–»✓✔➢➤►]|-\s|\d{1,2}[.)]\s)/.test(t);
  const CONN=/(,|\b(and|or|of|to|the|in|with|for|a|an|by|on|at|from|as|into|through|including|such as|via|its|their|our|your)|&|[–-])$/;const LBL=/^[A-Z][A-Za-z /&().'-]{1,32}:\s/;
  const SPLIT=/<\/span>\s*(?=<span style="display:block)/;
  const segs=l=>l.split(SPLIT).map((x,k,a)=>k<a.length-1?x+'</span>':x);
  const L=v.split('\n');const mx=Math.max(0,...L.flatMap(l=>segs(l).map(x=>P(x).length)));
  const CAPS=t=>/[A-Z]{3}/.test(t)&&t===t.toUpperCase();const ok=(prev,cur)=>{const pp=P(prev),pc=P(cur);if(mode==='raw'&&(CAPS(pp)||CAPS(pc)||/[|@]|\b(19|20)\d{2}\b/.test(pc)))return false;if(!(pp&&pc)||marked(cur)||/^\s*#{1,3}\s/.test(prev)||bstart(pc)||/:$/.test(pp)||LBL.test(pc))return false;
    const end=/[.!?]["')\]]?$/.test(pp);
    return (/^[a-z(]/.test(pc)&&!end)||(!end&&CONN.test(pp))||(mx>=60&&mx<=140&&pp.length>=0.8*mx&&(mode==='para'?true:(!end&&pc.length<=0.6*mx&&/[.!?]$/.test(pc))));};
  const W=/^(<span style="display:block[^"]*">)([\s\S]*)<\/span>$/;
  const glueTo=(prev,cur)=>{const g=/[A-Za-z]-$/.test(P(prev))?'':' ';const a=prev.match(W),b=cur.match(W);
    return a&&b?a[1]+a[2].replace(/\s+$/,'')+g+b[2].replace(/^\s+/,'')+'</span>':a?a[1]+a[2].replace(/\s+$/,'')+g+cur.replace(/^\s+/,'')+'</span>':prev.replace(/\s+$/,'')+g+(b?b[2]:cur).replace(/^\s+/,'');};
  /* inside one line: two block spans show as two lines; merge only where the sentence continues */
  const L2=L.map(l=>{const S=segs(l);if(S.length<2)return l;const o=[S[0]];const raw=l.split(SPLIT);for(let k=1;k<S.length;k++){const p=o[o.length-1],c=S[k];const a=p.match(W),b=c.match(W);if(a&&b&&a[1]===b[1]&&ok(p,c))o[o.length-1]=glueTo(p,c);else o.push(c);}return o.length===S.length?l:o.join(' ');});
  const out=[L2[0]];
  for(let i=1;i<L2.length;i++){const prev=out[out.length-1],cur=L2[i];if(ok(prev,cur))out[out.length-1]=glueTo(prev,cur);else out.push(cur);}
  const r=out.join('\n');return r===v0?v0:r;}
document.addEventListener('paste',e=>{const n=e.target&&e.target.closest&&e.target.closest('[data-f][contenteditable="true"],[data-f][contenteditable=""]');if(!n||!e.clipboardData)return;
  const t=e.clipboardData.getData('text/plain');if(!t||!/\n/.test(t)&&!AITAG.test(t)){AITAG.lastIndex=0;return;}AITAG.lastIndex=0;
  const f=n.dataset.f||'';const r=joinLines(t.replace(/\r\n?/g,'\n'),/summary|profile|objective/i.test(f)?'para':'list');if(r===t.replace(/\r\n?/g,'\n'))return;
  e.preventDefault();try{document.execCommand('insertText',false,r);}catch(x){}},true);
addEventListener('resize',()=>{try{fitHint();}catch(e){}});
window.SKRT={__full:true,joinLines,setKind,lineOp,rewrap,reflow,unwrap,fixAmp,clean,isRich,plain,html,toEdit,fromEdit,show,hide,runs,paras,align,numbering,photoPng};
})();
