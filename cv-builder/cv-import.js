// Skilleaze CV import: reads plain CV text into the builder's fields without AI.
(function(){
var MON='(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?';
var PT='(?:'+MON+'\\s*[\'’]?\\d{2,4}|(?:19|20)\\d{2}[\\/.-]\\d{1,2}\\b|\\d{1,2}[\\/.-]\\d{2,4}|\\d{4})';
var RANGE=new RegExp(PT+'\\s*(?:-|–|—|to|till|until)\\s*(?:'+PT+'|present|current|now|till date|to date|date|ongoing)','i');
var YEAR=/\b(19|20)\d{2}\b/;
var BUL=/^\s*(?:[•●▪■◦○·\-\*–»✓✔➢➤►\uF0B7\uF0A7\uF076\uF0D8\uF0FC\uF0A8]|\d+[.)])\s*/; /* \uF0xx = Word Symbol/Wingdings bullets in exported PDFs */
var H=[
 ['summary',/^(?:professional\s+|career\s+|executive\s+)?(?:summary|profile|objective|about(?:\s+me)?|personal\s+statement|career\s+objective|overview)\b/i],
 ['exp',/^(?:work|professional|employment|career|relevant)?\s*(?:experience|employment(?:\s+history)?|work\s+history|career\s+history|internships?)\b/i],
 ['edu',/^(?:education|academic|educational|qualifications?|academic\s+qualifications?)\b/i],
 ['skills',/^(?:key\s+|core\s+|technical\s+|professional\s+|it\s+|soft\s+)?(?:skills|competenc(?:y|ies)|expertise|strengths|tools|technologies)\b/i],
 ['langs',/^languages?(?:\s+known|\s+skills)?\b/i],
 ['certs',/^(?:certifications?|certificates?|licen[cs]es?|courses?|trainings?|professional\s+development)\b/i],
 ['projects',/^(?:projects?|key\s+projects|academic\s+projects)\b/i],
 ['awards',/^(?:awards?|achievements?|honou?rs|accomplishments)\b/i],
 ['interests',/^(?:interests|hobbies|activities)\b/i],
 ['refs',/^(?:references?)\b/i],
 ['pers',/^(?:personal\s+(?:details|information|data|profile)|additional\s+information|other\s+information)\b/i],
 ['decl',/^(?:declaration)\b/i],
 ['ignore',/^(?:contact(?:\s+details|\s+information)?)\b/i]
];
function unspace(l){return l.replace(/(?:\b[A-Za-z&]\s){2,}[A-Za-z&]\b/g,function(m){return m.replace(/\s/g,'');});}
function clean(l){return unspace(l.replace(/\s+/g,' ').trim());}
var SQ={professionalsummary:'summary',careersummary:'summary',summary:'summary',profile:'summary',professionalprofile:'summary',careerobjective:'summary',objective:'summary',aboutme:'summary',coreskills:'skills',keyskills:'skills',technicalskills:'skills',corecompetencies:'skills',skills:'skills',areasofexpertise:'skills',expertise:'skills',skillsandtools:'skills',professionalexperience:'exp',workexperience:'exp',employmenthistory:'exp',workhistory:'exp',experience:'exp',careerhistory:'exp',education:'edu',academicqualifications:'edu',qualifications:'edu',educationandcertifications:'edu',languages:'langs',keyachievements:'awards',achievements:'awards',interests:'interests',hobbies:'interests',references:'refs',personaldetails:'pers',personalinformation:'pers',additionalinformation:'pers',declaration:'decl',relevantexperience:'exp',workexperiences:'exp',employmentrecord:'exp',professionalbackground:'exp',careerexperience:'exp',experiencesummary:'exp',internships:'exp',internshipexperience:'exp',projects:'projects',keyprojects:'projects',academicprojects:'projects',personalprojects:'projects',majorprojects:'projects',projectsundertaken:'projects',projectexperience:'projects',projectdetails:'projects',certifications:'certs',certificates:'certs',licensesandcertifications:'certs',awards:'awards',achievements:'awards',keyachievements:'awards'};
var NOTH=/\b(manager|engineer|coordinator|officer|executive|assistant|lead|leader|director|consultant|analyst|specialist|supervisor|intern|trainee|technician|developer|designer|administrator|accountant|associate|head|llc|l\.l\.c|ltd|pvt|inc|fze|fzco|w\.l\.l|company|group|management|planning|control|handled|delivered|completed)\b/i;
function heading(l){if(BUL.test(l))return null;var t=clean(l).replace(/[:：]\s*$/,'');if(!t||/\d/.test(t)&&!/^\d+\.\s/.test(t))return null;t=t.replace(/^\d+\.\s*/,'');var sq=t.toLowerCase().replace(/[^a-z]/g,'');if(t.length<=48&&SQ[sq])return SQ[sq];if(t.length>42||/[.@,;]/.test(t))return null;if(NOTH.test(t))return null;var w=t.split(/\s+/);if(w.length>5)return null;
 if(!(t===t.toUpperCase()||w.every(function(x){return /^[A-Z&\/]/.test(x)||/^(and|of|the|&|in|for)$/i.test(x);})))return null;
 for(var i=0;i<H.length;i++){var m=t.match(H[i][1]);if(m){var rest=t.slice(m[0].length).trim();if(!rest||/^(?:&|and|\/)\s*[A-Za-z][A-Za-z ]{0,30}$/i.test(rest))return H[i][0];}}return null;}
function nameLike(l){return /^[A-Za-z][A-Za-z.'’\- ]{2,40}$/.test(l)&&l.split(' ').length>=2&&l.split(' ').length<=5&&!heading(l);}
var COLW=/^(company|employer|organi[sz]ation|role|position|designation|title|job title|location|city|country|place|dates?|duration|period|from|to|years?)$/i;
function parse(text){
 var HW='PROFESSIONAL SUMMARY|CAREER SUMMARY|SUMMARY|PROFILE|CAREER OBJECTIVE|OBJECTIVE|ABOUT ME|CORE SKILLS|KEY SKILLS|TECHNICAL SKILLS|CORE COMPETENCIES|SKILLS|AREAS OF EXPERTISE|EXPERTISE|PROFESSIONAL EXPERIENCE|WORK EXPERIENCE|EMPLOYMENT HISTORY|WORK HISTORY|EXPERIENCE|EDUCATION|ACADEMIC QUALIFICATIONS|QUALIFICATIONS|CERTIFICATIONS|CERTIFICATES|LICENSES|PROJECTS|KEY PROJECTS|AWARDS|ACHIEVEMENTS|KEY ACHIEVEMENTS|LANGUAGES|INTERESTS|HOBBIES|REFERENCES|DECLARATION|PERSONAL DETAILS';
 var src=String(text||'').replace(/\r/g,'').replace(/\t/g,' ').split('\n').filter(function(l){return !/^\s*(?:page\s*\d+(?:\s*(?:of|\/)\s*\d+)?|\d+\s*(?:of|\/)\s*\d+)\s*$/i.test(l);}).map(function(l){var n=(l.match(/[▪•●■➢➤►]/g)||[]).length;if(n>=2&&l.length<=220){var segs=l.split(/\s*[▪•●■➢➤►]\s*/).filter(function(x){return x.trim();});if(segs.length>=3&&segs.every(function(x){return x.length<=70;})&&!/[.!]\s*$/.test(segs[1]||''))return segs.join(' | ');}return l;}).join('\n').replace(new RegExp('(^|[^A-Za-z])('+HW+')(?=\\s*[:：]?\\s+[A-Z0-9•●▪\\-])','g'),function(m,a,h,off,str){var before=str.slice(Math.max(0,off-40),off+a.length),after=str.slice(off+m.length,off+m.length+24);if(/^\s*[:：]?\s*(?:LLC|L\.L\.C|LTD|LIMITED|PVT|PRIVATE|CO\b|COMPANY|W\.L\.L|WLL|FZE|FZCO|FZ-LLC|GROUP|INC|&\s*[A-Z])/.test(after))return m;if(h.indexOf(' ')<0&&/[A-Z]{2,}[ ]$/.test(before)&&!/\n[ ]*$/.test(before))return m;return a+'\n'+h+'\n';}).replace(/\s+([•●▪■➢➤►✓✔])\s*/g,'\n$1 ').replace(/(Visa|Availability|Nationality|Notice period)\s*:/g,'\n$1:');
 var raw=src.split('\n').map(clean).filter(Boolean);
 var out={name:'',title:'',sub:'',location:'',phone:'',email:'',email2:'',website:'',linkedin:'',summary:'',skills:[],exp:[],edu:[],langs:'',extra:[]};
 var all=raw.join('\n');
 var ems=(all.match(/[\w.+-]+@[\w-]+\.[\w.-]+/g)||[]).filter(function(e,i,A){return A.map(function(x){return x.toLowerCase();}).indexOf(e.toLowerCase())===i;});if(ems[0])out.email=ems[0];if(ems[1])out.email2=ems[1];
 var li=all.match(/(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/in\/[\w%\-]+\/?/i);if(li)out.linkedin=/^https?:\/\//i.test(li[0])?li[0]:'https://'+li[0];
 var ph=all.match(/(?:\+|00)?\d[\d\s\-().]{7,}\d/);if(ph)out.phone=clean(ph[0]);
 var ws=all.match(/(?:https?:\/\/|www\.)[^\s|,]+/ig);if(ws){for(var w=0;w<ws.length;w++)if(!/linkedin/i.test(ws[w])){out.website=ws[w].replace(/^https?:\/\//,'');break;}}
 var secs={top:[]},cur='top',order=[];
 var HT={};raw.forEach(function(l){var h=heading(l);if(h){cur=h;if(!HT[h])HT[h]=clean(l).replace(/[:：]\s*$/,'').toLowerCase().replace(/\b\w/g,function(c){return c.toUpperCase();});if(!secs[cur]){secs[cur]=[];order.push(cur);}return;}(secs[cur]=secs[cur]||[]).push(l);});
 var top=secs.top||[];
 for(var i=0;i<top.length&&i<6;i++){if(nameLike(top[i])&&!out.name){out.name=top[i].replace(/\b\w/g,function(c){return c.toUpperCase();}).replace(/\B\w+/g,function(c){return c.toLowerCase();});continue;}
  if(out.name&&!out.title&&!/[@\d]|linkedin|www\./i.test(top[i])&&top[i].length<80){out.title=top[i];continue;}}
 top.forEach(function(l){l.split(/\s*[|•·●]\s*/).forEach(function(p){p=clean(p);
  if(!out.location&&p&&!/[@\d]|linkedin|www\.|http/i.test(p)&&/,/.test(p)&&p.length<50&&p!==out.title)out.location=p;});});
 var vis=raw.filter(function(l){return /^(Visa|Availability|Nationality|Notice period)\s*:/i.test(l);});if(vis.length)out.extraLine=vis.join(' · ').replace(/\s*\|\s*/g,' · ').replace(/(\s*·\s*)+/g,' · ').replace(/^\s*·\s*|\s*·\s*$/g,'');
 if(secs.summary)secs.summary=secs.summary.filter(function(l){return vis.indexOf(l)<0;});
 var restTop=top.filter(function(l){return vis.indexOf(l)<0&&l!==out.title&&!nameLike(l)&&!/[@]|linkedin|www\.|\+?\d{6,}/i.test(l.replace(/\s/g,''))&&l.length>60;});
 out.summary=(secs.summary||restTop).join(' ').replace(BUL,'');
 if(secs.skills){var cats=[],plain=[];secs.skills.forEach(function(l){l=l.replace(BUL,'');var m=l.match(/^([^:]{2,30}):\s*(.+)$/);
   if(!m&&cats.length){var lc=cats[cats.length-1];lc.list=(lc.list+', '+l.split(/\s*[,;|•·]\s*/).filter(Boolean).join(', ')).replace(/,\s*,/g,',');return;}
   if(m)cats.push({cat:clean(m[1]),list:m[2].split(/\s*[,;|•·]\s*/).filter(Boolean).join(', ')});else plain=plain.concat(l.split(/\s*[,;|•·]\s*|\s{2,}/));});
  plain=plain.map(clean).filter(function(x){return x&&x.length<60;});
  if(plain.length)cats.unshift({cat:'Core skills',list:plain.join(', ')});out.skills=cats;}
 if(secs.langs)out.langs=secs.langs.map(function(l){return l.replace(BUL,'');}).join(', ').replace(/\s*,\s*,/g,',');
 if(secs.exp){var EJ=[];secs.exp.forEach(function(l){var p=EJ[EJ.length-1];if(p&&!BUL.test(l)&&!RANGE.test(l)&&(/^[a-z0-9(]/.test(l)&&!/^\d{4}/.test(l))&&p.length>40&&!/[.!]$/.test(p)){EJ[EJ.length-1]=p+' '+l;}else EJ.push(l);});secs.exp=EJ;
  var jobs=[],j=null,lastB=false,TC=null;
  secs.exp=secs.exp.filter(function(l){var sg=l.split(/\s*\|\s*/).map(clean).filter(Boolean);if(sg.length>=3&&sg.every(function(x){return COLW.test(x);})){TC=sg.map(function(x){x=x.toLowerCase();return /company|employer|organi/.test(x)?'c':/role|position|designation|title/.test(x)?'t':/location|city|country|place/.test(x)?'l':'d';});return false;}return true;});
  secs.exp.forEach(function(l){var isB=BUL.test(l)||(j&&j.hdr.length&&(l.length>90||/[.!]$/.test(l)&&l.length>40));
   if(isB){if(!j){j={hdr:[],b:[]};jobs.push(j);}j.b.push(l.replace(BUL,''));lastB=true;return;}
   var hasD=j&&j.hdr.some(function(x){return RANGE.test(x);});if(!j||lastB||j.hdr.length>=4||(hasD&&(RANGE.test(l)||j.hdr.length>=3))){j={hdr:[],b:[]};jobs.push(j);}
   j.hdr.push(l);lastB=false;});
  out.exp=jobs.map(function(x){var d='',h=[];x.hdr.forEach(function(l){var m=l.match(RANGE);if(m&&!d){d=clean(m[0]).replace(/\s*(-|–|—|to)\s*/i,' – ');l=clean(l.replace(m[0],'').replace(/[|,(\[\]\)–—·-]+\s*$/,'').replace(/^\s*[|,–—·-]+/,''));}if(l)h.push(l);});
   /* company written first, job title on the next line ("ABC LLC — Dubai" / "Project Manager, 2022 – Present") */
   if(h.length>=2){var CO=/\b(llc|l\.l\.c|ltd|limited|inc|corp|corporation|group|company|co\.|pvt|plc|gmbh|bank|university|college|school|hospital|clinic|technologies|technology|solutions|services|systems|contracting|consult(ants|ing)|holdings|industries|enterprises|trading|international|est\.?|establishment|authority|ministry|council|foundation)\b/i,JT=/\b(manager|engineer|analyst|officer|executive|assistant|director|lead|specialist|consultant|coordinator|supervisor|developer|designer|accountant|technician|intern|trainee|associate|head|administrator|representative|nurse|teacher|lecturer|architect|advisor|adviser|agent|operator|clerk|cashier|driver|chef|foreman|inspector|surveyor|planner|controller|auditor|scientist|researcher|instructor|therapist|pharmacist|physician|doctor|president|founder|owner|partner)\b/i;
     var h0=h[0].replace(/[,–—-]\s*$/,''),h1=h[1].replace(/[,–—-]\s*$/,'');if(CO.test(h0)&&!JT.test(h0)&&JT.test(h1)&&!CO.test(h1)){h=[h1,h0.replace(/\s+[—–]\s+/,' · ')].concat(h.slice(2));}}
   var t=h[0]||'',c=h.slice(1).join(' · ');
   if(TC&&h.length===1){var sq=h[0].split(/\s*\|\s*/).map(clean).filter(Boolean),nd=TC.filter(function(k){return k!=='d';});if(sq.length===nd.length){var o={};nd.forEach(function(k,i){o[k]=sq[i];});if(o.t||o.c){t=o.t||'';c=[o.c,o.l].filter(Boolean).join(' · ');}}}
   if(!c&&t){var sg=t.split(/\s*(?:\||·|—|\s[–-]\s)\s*/).map(clean).filter(Boolean);if(sg.length>=2){t=sg[0];c=sg.slice(1).join(' · ');}else{var cm=t.split(/\s*,\s*/).map(clean).filter(Boolean);if(cm.length>=3){t=cm[0];c=cm[1]+' · '+cm.slice(2).join(', ');}else{var at=t.match(/^(.+?)\s+(?:at|@)\s+(.+)$/i);if(at){t=at[1];c=at[2];}}}}
   return {t:t,c:c,d:d,b:x.b.join('\n')};});
  var mj=[];out.exp.forEach(function(x){var p=mj[mj.length-1];if(p&&!x.t&&!x.c&&x.d&&!p.d){p.d=x.d;if(x.b)p.b=[p.b,x.b].filter(Boolean).join('\n');return;}if(p&&!x.t&&!x.c&&!x.d&&x.b){p.b=[p.b,x.b].filter(Boolean).join('\n');return;}mj.push(x);});out.exp=mj.filter(function(x){return x.t||x.c||x.d||x.b;});}
 if(secs.edu){var es=[],e=null;
  secs.edu.forEach(function(l){l=l.replace(BUL,'');var deg=/(bachelor|master|b\.?\s?tech|m\.?\s?tech|b\.?\s?e\b|m\.?\s?e\b|mba|bba|bca|mca|b\.?\s?sc|m\.?\s?sc|b\.?\s?com|m\.?\s?com|b\.?\s?a\b|m\.?\s?a\b|ph\.?d|diploma|degree|high school|secondary|higher secondary|12th|10th|hsc|ssc|sslc|puc|certificate in|associate)/i.test(l);
   if(!e||(deg&&e.deg)){e={deg:'',school:'',yrs:''};es.push(e);}
   var m=l.match(RANGE)||l.match(/\b(19|20)\d{2}\b/);if(m&&!e.yrs){e.yrs=clean(m[0]).replace(/\s*(-|–|—|to)\s*/i,' – ');l=clean(l.replace(m[0],'').replace(/[|,(–-]+\s*$/,''));}
   if(!l)return;if(deg&&!e.deg)e.deg=l;else if(!e.school)e.school=l;else if(!e.deg)e.deg=l;});
  out.edu=es.filter(function(x){return x.deg||x.school;});}
 [['certs','Certifications'],['projects','Projects'],['awards','Awards'],['interests','Interests'],['pers','Additional Information'],['refs','References'],['decl','Declaration']].forEach(function(p){if(secs[p[0]]&&secs[p[0]].length)out.extra.push({title:HT[p[0]]||p[1],items:secs[p[0]].map(function(l){return l.replace(BUL,'');}).join('\n')});});
 return out;}
function score(j){return (j.name?2:0)+(j.email?1:0)+((j.exp||[]).length?3:0)+((j.edu||[]).length?1:0)+((j.skills||[]).length?1:0);}
/* ---- Keep the original structure of award-type sections (8 Dec 2026) ----
   Source of truth = the customer's file: which lines were bullets, which were bold (sub-headings / award titles),
   which were plain paragraphs, and their order. The AI only supplies the text units; the line TYPES and ORDER come
   from the original. Item conventions used by cv-engine: "## text" = bold sub-heading (no bullet),
   "​" + text = plain paragraph (no bullet), anything else = bullet. */
var ZW='​';
function nk(s){return String(s==null?'':s).replace(/<[^>]+>/g,' ').replace(/&(?:amp;)+/g,'&').replace(/&nbsp;/g,' ').replace(/^[\s​‌]*#{1,3}\s+/,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');}
/* Whole-bold blocks of an HTML document (Word via mammoth, Google Docs / Word clipboard). Returns normalised keys. */
function boldOf(el,root){for(var n=el;n&&n!==root;n=n.parentElement){var fw=n.style&&n.style.fontWeight;if(fw){if(fw==='bold'||fw==='bolder'||+fw>=600)return true;if(fw==='normal'||fw==='lighter'||+fw<600)return false;}if(/^(B|STRONG|H[1-6])$/.test(n.tagName))return true;}return false;}
function boldKeys(html){var out=[];if(!html)return out;var d=document.createElement('div');d.innerHTML=String(html);
 var blocks=[].slice.call(d.querySelectorAll('p,h1,h2,h3,h4,h5,h6,li,td,th,div')).filter(function(b){return !b.querySelector('p,h1,h2,h3,h4,h5,h6,li,div,table');});
 blocks.forEach(function(b){var w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT,null),t,any=false,all=true;while((t=w.nextNode())){if(!/\S/.test(t.nodeValue))continue;any=true;if(!boldOf(t.parentElement,d)){all=false;break;}}if(any&&all){var k=nk(b.textContent);if(k)out.push(k);}});return out;}
/* Clipboard HTML -> text with one line per block and "• " in front of list items (keeps bullets that plain-text paste loses). */
function htmlText(html){var d=document.createElement('div');d.innerHTML=String(html||'').replace(/<br\s*\/?>/gi,'\n');[].slice.call(d.querySelectorAll('style,script,meta,title')).forEach(function(n){n.remove();});
 [].slice.call(d.querySelectorAll('li')).forEach(function(n){n.insertBefore(document.createTextNode('• '),n.firstChild);});
 [].slice.call(d.querySelectorAll('p,h1,h2,h3,h4,h5,h6,li,tr,div')).forEach(function(n){n.appendChild(document.createTextNode('\n'));});
 [].slice.call(d.querySelectorAll('td,th')).forEach(function(n){n.appendChild(document.createTextNode('  |  '));});
 return d.textContent.replace(/ /g,' ').replace(/[ \t]+\n/g,'\n').replace(/(\s*\|\s*)+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();}
var AWARD=/award|achiev|honou?r|recogni|accomplish|accolade/i;
var PAGE=/^\s*(?:page\s*\d+(?:\s*(?:of|\/)\s*\d+)?|\d+\s*(?:of|\/)\s*\d+)\s*$/i;
function keepStructure(j,text,bold){var rep=[];if(!j||!Array.isArray(j.extra)||!text)return rep;var B={};(bold||[]).forEach(function(k){B[k]=1;});
 var src=String(text).replace(/\r/g,'').split('\n').map(function(l){return l.replace(/\s+/g,' ').trim();}).filter(function(l){return l&&!PAGE.test(l);}).map(function(l){var bu=BUL.test(l)&&!/^\d+[.)]\s*\d/.test(l),t=bu?l.replace(BUL,'').trim():l,k=nk(t);return {t:t,k:k,bu:bu,bo:!!B[k]};});
 var titles=j.extra.map(function(x){return nk(x&&x.title);});
 j.extra.forEach(function(x,xi){if(!x||!AWARD.test(String(x.title||'')))return;
  var items=(Array.isArray(x.items)?x.items:String(x.items||'').split('\n')).map(function(v){return String(v==null?'':v);}).filter(function(v){return v.trim();});if(!items.length)return;
  var keys=items.map(nk),tk=titles[xi];if(!tk)return;
  /* find the section heading in the original, then where the next section starts */
  var starts=[];src.forEach(function(l,i){if(l.k===tk)starts.push(i);});if(!starts.length)return;
  var st=starts[0];for(var c=0;c<starts.length;c++){var hit=false;for(var q=starts[c]+1;q<Math.min(src.length,starts[c]+25);q++){if(src[q].k&&keys[0].indexOf(src[q].k)===0){hit=true;break;}}if(hit){st=starts[c];break;}}
  var en=src.length,byHead=false;for(var i=st+1;i<src.length;i++){var L=src[i];if(!L.bu&&(heading(L.t)||(titles.indexOf(L.k)>=0&&L.k!==tk&&L.k.length>2))){en=i;byHead=true;break;}}
  var sec=src.slice(st+1,en);if(!sec.length||!sec.some(function(l){return l.bu||l.bo;}))return; /* no bullet/bold information: leave as it is */
  var units=[],used={},ptr=0,matched=0,dup=0;
  var emit=function(lines,aiText,aiHead){var u=null;lines.forEach(function(l,n){var kind=l.bu?'b':(l.bo||(n===0&&aiHead))?'h':'p';if(u&&kind==='p'&&u.kind!=='h'){u.t+=' '+l.t;return;}u={kind:kind,t:l.t,bold:l.bu&&l.bo};units.push(u);});
   if(aiText!=null&&lines.length&&units.length&&units[units.length-1]===u&&lines.length===1)u.t=aiText;};
  var miss=function(a,b){if(b>a)emit(sec.slice(a,b));};
  items.forEach(function(it,ii){var k=keys[ii];if(!k)return;var aiHead=/^[\s​‌]*#{1,3}\s/.test(it),aiT=String(it).replace(/^[\s​‌]*#{1,3}\s+/,'').replace(/^[​‌]+/,'').trim();
   for(var s0=ptr;s0<sec.length;s0++){var l0=sec[s0].k;if(!l0||k.indexOf(l0)!==0)continue;var acc=l0,e0=s0;while(acc!==k&&e0+1<sec.length&&sec[e0+1].k&&k.indexOf(acc+sec[e0+1].k)===0){e0++;acc+=sec[e0].k;}
    if(acc===k){miss(ptr,s0);emit(sec.slice(s0,e0+1),/<[a-z]/i.test(aiT)?null:aiT,aiHead);used[k]=1;ptr=e0+1;matched++;return;}}
   if(used[k]){dup++;return;} /* the AI repeated a line that is already placed: never duplicate */
   units.push({kind:aiHead?'h':'b',t:aiT,ai:1});});
  if(matched<Math.max(1,Math.ceil(items.length*0.6)))return; /* too different from the original: keep the AI result */
  if(byHead&&sec.length-ptr<=25)miss(ptr,sec.length);
  var out=units.map(function(u){return u.kind==='h'?'## '+u.t:u.kind==='p'?ZW+u.t:(u.bold?'<b>'+u.t.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</b>':u.t);});
  var before=items.join('\n'),after=out.join('\n');if(before!==after){x.items=Array.isArray(x.items)?out:after;rep.push({title:x.title,items:out.length,matched:matched,dup:dup});}});
 return rep;}
window.SKIMPORT={parse:parse,score:score,range:RANGE,nk:nk,boldKeys:boldKeys,htmlText:htmlText,keepStructure:keepStructure};
})();
