// Data comes from data/experiments.js, generated from the sheet by tools/update.py.
const {date:SAVED_DATE,chapters:CHAPTERS,experiments:DATA}=window.CATALOG;
// Tells whether the page shows the sheet as it is now, or the saved copy (see js/live.js)
document.querySelectorAll("[data-status]").forEach(e=>e.textContent=window.CATALOG_LIVE?"מעודכן מהגיליון":`עותק שמור מ-${SAVED_DATE}`);

// Order comes from the number in the CHEM ID, compared as a number, so CHEM-1000 follows CHEM-999
// Images come from the files in images/, named by experiment (CHEM-039.webp). The first one is the main image, on the card.
// The experiment window shows the second one (CHEM-039-2.webp) when there is one, otherwise the main image.
DATA.forEach(d=>{const m=d.imgs&&d.imgs[0];d.img=m?`images/${m.f}`:"";d.imgS=m?`images/small/${m.f}`:"";const w=d.imgs&&d.imgs[1]||m;d.win=w?`images/${w.f}`:"";d.winS=w?`images/small/${w.f}`:"";d.credit=w&&w.c||"";});
// Texts that came from the old Word file say ״סעיף 71״. The number is the CHEM number, so the site says ״ניסוי 71״.
const NUMS="\\d{1,4}(?:(?:,\\s*|\\s+)(?:ו[-־])?\\d{1,4})*(?![\\d.]\\d|\\d)";
const oldRefs=t=>String(t||"").replace(new RegExp(`סעיפים\\s+(?=${NUMS})`,"g"),"ניסויים ").replace(new RegExp(`(?:סעיף|פעילות)\\s+(?=${NUMS})`,"g"),"ניסוי ").replace(/(רא[וה]\s+)(?=\d{1,4}[).,])/g,"$1ניסוי ");
DATA.forEach(d=>["what","bg","ex","notes","md","ped","ctx"].forEach(k=>{if(d[k])d[k]=oldRefs(d[k]);}));
DATA.forEach(d=>d.num=parseInt(String(d.id).split("-")[1],10)||0);
const YEAR_ORDER=["תשע״ה","תשע״ו","תשע״ז","תשע״ח","תשע״ט","תש״פ","תשפ״א","תשפ״ב","תשפ״ג","תשפ״ד","תשפ״ה","תשפ״ו","תשפ״ז","תשפ״ח","תשפ״ט"];
const yIdx=y=>{const i=YEAR_ORDER.indexOf(y);return i<0?999:i;};
DATA.forEach(d=>d.years.sort((a,b)=>yIdx(a)-yIdx(b)));
// Status values come from the ״מצב ביצוע״ list in ״רשימות״; this is only their order in the filter
const STATUS_ORDER=["בוצע עם תלמידים","בוצע","בוצע חלקית","מתבצע כעת","נבדק על ידי מורה","נוסה ללא הצלחה","טרם נוסה","לא ידוע"];
const STATUS_CLS={"בוצע עם תלמידים":"st-done","בוצע":"st-done","בוצע חלקית":"st-part","מתבצע כעת":"st-now","נבדק על ידי מורה":"st-teach","נוסה ללא הצלחה":"st-fail","טרם נוסה":"st-not","לא ידוע":"st-unk"};
// Until the sheet has a ״מצב ביצוע״ column: a listed teacher or year counts as ״בוצע״, otherwise ״לא ידוע״
// Sheet texts that only say there is nothing to say. They are not shown, and stay in the sheet as they are.
const NOT_DONE=["לא.","עדיין לא.","לא בוצע."],NO_INFO=["לא תועד ביצוע במסמך.","לא תועדו הערות נוספות.","לא צוינה תיקיית חומרים מקומית.","לא צוינה תיקיית חומרים בשרת.","עדיין אין."];
const clean=t=>String(t||"").split("\n").filter(l=>!NO_INFO.includes(l.trim())).join("\n").trim();
DATA.forEach(d=>{d.notDone=NOT_DONE.includes((d.ex||"").trim());d.ex=d.notDone?"":clean(d.ex);d.notes=clean(d.notes);});
DATA.forEach(d=>d.status=d.status||((d.teachers.length||d.years.length)?"בוצע עם תלמידים":d.notDone?"טרם נוסה":"לא ידוע"));
const _st=new Set(DATA.map(d=>d.status));
const STATUS=STATUS_ORDER.filter(x=>_st.has(x)).concat([..._st].filter(x=>!STATUS_ORDER.includes(x)));
const badge=d=>d.status==="לא ידוע"?"":`<span class="badge ${STATUS_CLS[d.status]||""}">${d.status}</span>`;
// Level 2 scope: ״רמה 2 חלקי״ is a label inside the level 2 section
DATA.forEach(d=>d.scope=d.levels.includes("רמה 2 חלקי")?["חלקי"]:d.levels.includes("רמה 2")?["מלא"]:[]);
// Card summary: the sheet's ״תקציר לכרטיס״ when it exists, otherwise the first sentence of ״רקע וכיוון לחקר״
const summary=d=>{if(d.what)return d.what;const b=(d.bg||"").trim();
  // First sentence that describes the experiment, not where its files are
  const parts=b.match(/[\s\S]*?[.!?](?=\s|$)|[\s\S]+$/g)||[];
  return (parts.map(x=>x.trim()).find(x=>x.length>=35&&!/(^|[\s(:–-])(בתיקי|מקורות נוספים|אין מאמר|ראו |שמור |אותה תיקייה)/.test(x))||parts[0]||"").trim();};
// The sheet keeps ״ניסוי מעבדה כיתתי״; the site shows its own name
const LEVEL_LABEL={"ניסוי מעבדה כיתתי":"מעבדה מודרכת"};
const lvl=l=>LEVEL_LABEL[l]||l;

// Sections. A section with no experiments is hidden and appears by itself once the sheet has one.
const SECTIONS=[
 {key:"all",label:"כל המאגר",levels:null},
 {key:"l3",label:"חקר רמה 3",levels:["רמה 3"]},
 {key:"l2",label:"חקר רמה 2",levels:["רמה 2","רמה 2 חלקי"]},
 {key:"l1",label:"חקר רמה 1",levels:["רמה 1"]},
 {key:"lab",label:"מעבדה מודרכת",levels:["ניסוי מעבדה כיתתי"]},
 {key:"demo",label:"הדגמות",levels:["הדגמה"]},
];
SECTIONS.forEach(s=>s.items=s.levels?DATA.filter(d=>d.levels.some(l=>s.levels.includes(l))):DATA);
const visible=k=>{const s=SECTIONS.find(x=>x.key===k);return !!s&&(s.key==="all"||s.items.length>0);};
let section="all";
const cur=()=>SECTIONS.find(s=>s.key===section);
const pool=()=>cur().items;

const GROUPS=[
 {key:"status",label:"בוצע בחמד״ע?",all:"הכול",fixed:STATUS},
 {key:"levels",label:"רמה",all:"כל הרמות",onlyAll:true},
 {key:"scope",label:"מלא / חלקי",all:"מלא וחלקי",only:"l2"},
 {key:"topics",label:"נושא",all:"כל הנושאים"},
 {key:"methods",label:"שיטת מדידה",all:"כל השיטות"},
 {key:"teachers",label:"מורה",all:"כל המורים"},
 {key:"years",label:"שנה",all:"כל השנים",order:YEAR_ORDER},
 {key:"ch",label:"פרק לימוד",all:"כל הפרקים",multi:true,order:CHAPTERS}
];
// A filter is offered only where it can narrow the list: at least two values in this section
const activeGroups=()=>GROUPS.filter(g=>{if(g.only&&g.only!==section)return false;if(g.onlyAll&&section!=="all")return false;
  if(g.fixed)return true;const vals=new Set(pool().flatMap(d=>d[g.key]));
  // A multi-choice filter also narrows when only one value is used, as long as some experiments have none
  return vals.size>1||(g.multi&&vals.size===1&&pool().some(d=>!d[g.key].length));});
const isSet=k=>{const v=sel[k];return Array.isArray(v)?v.length>0:!!v;};
const RECENT=10,PAGE=10;

function norm(s){return (s||"").toLowerCase().replace(/[֑-ׇ]/g,"").replace(/[״"׳'`]/g,"")
  .replace(/ך/g,"כ").replace(/ם/g,"מ").replace(/ן/g,"נ").replace(/ף/g,"פ").replace(/ץ/g,"צ")
  .replace(/[–—\-\/(),.;:]/g," ").replace(/\s+/g," ").trim();}
function lev(a,b,max){if(Math.abs(a.length-b.length)>max)return max+1;let p=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){const c=[i];let best=i;for(let j=1;j<=b.length;j++){c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));if(c[j]<best)best=c[j];}
  if(best>max)return max+1;p=c;}return p[b.length];}
const PREFIX=/^[והבלמשכ]/;
// The folder has its own button, so a "חומר נלווה" source with the same link is not shown again
const linkKey=u=>{try{return decodeURIComponent(u||"").split("?")[0].replace(/\/+$/,"");}catch(e){return u||"";}};
DATA.forEach(d=>{if(d.folder)d.src=d.src.filter(x=>!(x.t==="חומר נלווה"&&x.url&&linkKey(x.url)===linkKey(d.folder)));});
DATA.forEach(d=>{d._text=norm([d.id,d.name,d.levels.map(lvl),d.ch,d.topics,d.methods,d.teachers,d.years,d.bg,d.ex,d.notes,d.ped||"",d.kw,d.md,d.src.map(s=>s.title+" "+(s.d||""))].flat().join(" "));
  d._words=[...new Set(d._text.split(" "))];d._title=norm(d.name+" "+d.kw+" "+d.topics.join(" "));});
// Match tiers: 4 = whole word (also with prefix letters), 3 = start of a word, 2 = inside a word (4+ letters), 1 = typo.
// For each search word, only the best tier found anywhere counts.
function strips(w){const out=[w];let t=w;for(let i=0;i<2&&t.length>3&&PREFIX.test(t);i++){t=t.slice(1);out.push(t);}return out;}
DATA.forEach(d=>{d._stems=d._words.map(strips);});
function tier(d,tok){
  const qforms=tok.length>=5?strips(tok).filter(q=>q.length>=4):[tok];
  if(d._stems.some(ws=>ws.some(w=>qforms.includes(w))))return 4;
  if(d._stems.some(ws=>ws.some(w=>w.startsWith(tok))))return 3;
  if(tok.length>=4&&d._text.includes(tok))return 2;
  const max=tok.length>=9?2:tok.length>=5?1:0;if(!max)return 0;
  for(const w of d._words){if(w.length<4)continue;
    if(lev(tok,w,max)<=max)return 1;
    if(tok.length>=6&&w.length>tok.length&&lev(tok,w.slice(0,tok.length),max)<=max)return 1;}
  return 0;}
const SYN=[["אקונומיקה","היפוכלוריט"],["uv","אולטרה"],["ספקטרוסקופיה","ספקטרופוטומטריה","ספקטרופוטומטר"],["tlc","כרומטוגרפיה"],
 ["ph","חומציות"],["פרמנגנט","פרמנגנאט"],["כהל","כוהל","כהלים","אלכוהול"],["rgb","צילום"],["עכירות","נפלומטר"]].map(g=>g.map(norm));
const synOf=t=>{const out=[];for(const g of SYN)if(g.includes(t))out.push(...g.filter(x=>x!==t));return out;};
const _cache=new Map();
function scores(q){
  if(_cache.has(q))return _cache.get(q);
  const toks=norm(q).split(" ").filter(t=>t.length>1),res=new Map();
  if(!toks.length){DATA.forEach(d=>res.set(d.id,1));}
  else{
    const per=toks.map(t=>{const alts=synOf(t);const m=new Map(DATA.map(d=>[d.id,Math.max(tier(d,t),...alts.map(a=>tier(d,a)))]));const best=Math.max(...m.values());
      return {t,m,need:best>=4?4:best};});
    DATA.forEach(d=>{let s=0;for(const p of per){const v=p.m.get(d.id);if(!v||v<p.need){s=0;break;}s+=v+(d._title.includes(p.t)?0.5:0);}if(s)res.set(d.id,s);});
  }
  _cache.set(q,res);return res;}
function searchScore(d,q){return scores(q).get(d.id)||0;}

const sel={};GROUPS.forEach(g=>sel[g.key]=g.multi?[]:"");
let query="",shown=RECENT+PAGE,showAll=false;
// Sorting. "" means the default for the view: newest first on the opening list, best match in a search, experiment number otherwise.
// added = ״נוסף למאגר״, content = ״עדכון תוכני אחרון״. ״עודכן לאחרונה״ is internal and is not used here.
const SORTS={added:"נוספו לאחרונה",content:"עודכנו לאחרונה",num:"לפי מספר ניסוי",match:"לפי התאמה לחיפוש"};
let sort="";
const plain=()=>!query.trim()&&!anyFilter()&&!showAll;
const sortNow=()=>sort||(query.trim()?"match":plain()?"added":"num");
// Newest first; experiments without a date come last
const byDate=k=>(a,b)=>(!a[k]-!b[k])||b[k].localeCompare(a[k])||b.num-a.num;
const sortList=(list,by)=>by==="added"||by==="content"?[...list].sort(byDate(by)):by==="match"?[...list].sort((a,b)=>searchScore(b,query)-searchScore(a,query)||a.num-b.num):[...list].sort((a,b)=>a.num-b.num);
// ״כל מה שאינו רמה 3״ in the level filter: any experiment that has a level other than 3, also when it is listed as level 3 too
const NOT_L3="not-l3",isNotL3=d=>d.levels.some(l=>l!=="רמה 3");
// Multi-choice: an experiment passes when it has at least one of the chosen values
const passes=(d,skip)=>GROUPS.every(g=>{if(g.key===skip||!isSet(g.key))return true;if(g.key==="levels"&&sel.levels===NOT_L3)return isNotL3(d);const v=[].concat(d[g.key]);
  return g.multi?sel[g.key].some(x=>v.includes(x)):v.includes(sel[g.key]);});
const anyFilter=()=>GROUPS.some(g=>isSet(g.key));
// List options take no markup: invisible direction marks keep English terms and the count in place
const plainBidi=s=>String(s).replace(LTR,m=>{const t=ltrRun(m);return "\u2066"+t+"\u2069"+m.slice(t.length);});
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fmtDate=s=>{const m=String(s||"").match(/^(\d{4})-(\d{2})-(\d{2})/);return m?`${+m[3]}.${+m[2]}.${m[1]}`:"";};

function renderNav(){
  document.getElementById("nav").innerHTML=SECTIONS.filter(s=>visible(s.key)).map(s=>
    `<button data-sec="${s.key}" ${s.key===section?'aria-current="page"':""}>${s.label}</button>`).join("");
  document.getElementById("crumb").textContent=`כימיה / ${cur().label}`;
  document.getElementById("qlabel").textContent=section==="all"?"חיפוש במאגר":`חיפוש ב${cur().label}`;
}
function renderSelects(){
  const box=document.getElementById("selects"),act=box.contains(document.activeElement)?document.activeElement:null;
  const keep=act&&act.dataset.k?{k:act.dataset.k,v:act.type==="checkbox"?act.value:null}:null,top=box.querySelector(".chks")?.scrollTop||0;
  const hits=pool().filter(d=>searchScore(d,query)>0);
  document.getElementById("selects").innerHTML=activeGroups().map(g=>{
    let v=g.fixed?[...g.fixed]:[...new Set(pool().flatMap(d=>d[g.key]))];
    if(g.multi){const o=g.order;v=o.filter(x=>v.includes(x)||sel[g.key].includes(x)).concat(v.filter(x=>!o.includes(x)));}
    else if(!g.fixed)v.sort(g.order?(a,b)=>yIdx(a)-yIdx(b):(a,b)=>a.localeCompare(b,"he"));
    if(g.multi){const chosen=sel[g.key];
      const boxes=v.map(x=>{const n=hits.filter(d=>passes(d,g.key)&&d[g.key].includes(x)).length,on=chosen.includes(x);
        return `<label class="chk${!n&&!on?" off":""}"><input type="checkbox" data-k="${g.key}" value="${esc(x)}" ${on?"checked":""} ${!n&&!on?"disabled":""}><span>${esc(x)}</span><small>${n}</small></label>`;}).join("");
      return `<details class="fld multi" style="margin-bottom:14px" ${chosen.length||openMulti[g.key]?"open":""} data-g="${g.key}"><summary>${g.label}<span class="mcount">${chosen.length?`נבחרו ${chosen.length}`:g.all}</span></summary><div class="chks">${boxes}</div>${chosen.length?`<button class="clear mclear" data-k="${g.key}">ניקוי הבחירה</button>`:""}</details>`;}
    const opts=v.map(x=>{const n=hits.filter(d=>passes(d,g.key)&&[].concat(d[g.key]).includes(x)).length;
      return `<option value="${esc(x)}" ${sel[g.key]===x?"selected":""} ${!n&&sel[g.key]!==x?"disabled":""}>${esc(plainBidi(g.key==="levels"?lvl(x):x))}‏ (${n})</option>`;}).join("");
    return `<div class="fld" style="margin-bottom:14px"><label for="f-${g.key}">${g.label}</label><select id="f-${g.key}" data-k="${g.key}"><option value="">${g.all}</option>${g.key==="levels"?`<option value="${NOT_L3}" ${sel.levels===NOT_L3?"selected":""}>כל מה שאינו רמה 3‏ (${hits.filter(d=>passes(d,"levels")&&isNotL3(d)).length})</option>`:""}${opts}</select></div>`;
  }).join("");
  const chks=box.querySelector(".chks");if(chks)chks.scrollTop=top;
  if(keep)[...box.querySelectorAll("[data-k]")].find(e=>e.dataset.k===keep.k&&(keep.v===null||e.value===keep.v))?.focus({preventScroll:true});
  document.querySelectorAll(".clearall").forEach(b=>b.hidden=!(anyFilter()||query.trim()));
  const nf=GROUPS.filter(g=>isSet(g.key)).length;document.getElementById("fcount").textContent=nf?`(${nf})`:"";
}

// Every file or link is a row in ״מקורות״. Its group is decided here, by the type in the sheet.
const SRC_GROUPS=[
 {key:"full",label:"תיאור מלא",types:["תיאור מלא"]},
 {key:"work",label:"חומרי עבודה",types:["הוראות ניסוי","דף עבודה לתלמיד","תשובות לדף עבודה","נתונים ותוצאות לדוגמה","מדריך למורה","רקע לתלמיד והכנה למבחן בעל פה","הוראות ללבורנט","תדריך לתלמיד"]},
 {key:"media",label:"סרטונים, אנימציות וסימולציות",types:["סרטון","אנימציה","סימולציה","תמונה"]},
 {key:"reports",label:"תוצרי תלמידים",types:["דוח תלמידים"]},
 {key:"slide",label:"שקף לתלמידים",types:[]},
 {key:"ext",label:"מאמרים ומקורות חיצוניים",types:[]},
 {key:"sp",label:"קבצים בענן של חמד״ע",types:[]},
 {key:"other",label:"חומרים נוספים",types:[]}
];
const isVideo=u=>/youtube\.com|youtu\.be|vimeo\.com/.test(u||"");
// A student slide is found by its title (״שקף להצגה לתלמידים…״). Articles and other background rows are split by where the link goes.
const BG_TYPES=["מאמר","חומר נלווה","מצגת"];
const isSlide=x=>/^שקף/.test((x.title||"").trim());
function srcGroup(x){
  if(isSlide(x))return "slide";
  const g=SRC_GROUPS.find(g=>g.types.includes(x.t));
  if(g)return g.key;
  if(isVideo(x.url))return "media";
  if(BG_TYPES.includes(x.t))return isSP(x.url)?"sp":"ext";
  return "other";}
// Student reports in the Hemda cloud open only with a Hemda account
const STAFF_ONLY="(פתוח למורי חמד״ע בלבד)",isLockedReport=x=>x.t==="דוח תלמידים"&&isSP(x.url);
const isSP=u=>/sharepoint\.com/.test(u||"");
const playIcon='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11l9-5.5z"/></svg>';
const TOPIC_COLORS=["--l3","--l1","--l4","--l2","--l5","--l6"];
const _topics=[...new Set(DATA.flatMap(d=>d.topics))].sort((a,b)=>a.localeCompare(b,"he"));
const tcol=t=>`var(${TOPIC_COLORS[Math.max(0,_topics.indexOf(t))%TOPIC_COLORS.length]})`;
const SV=p=>`<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const ICONS=[
 [/ספקטרופוטומטר/,SV('<rect x="15" y="8" width="10" height="24" rx="1.5"/><path d="M15 18h10" /><rect x="15.5" y="18.5" width="9" height="13" fill="currentColor" opacity=".35" stroke="none"/><path d="M3 24h9M28 24h9" stroke-dasharray="2 2.5"/>')],
 [/פלואורסצנציה/,SV('<rect x="14" y="12" width="12" height="20" rx="1.5"/><rect x="14.5" y="20" width="11" height="11.5" fill="currentColor" opacity=".35" stroke="none"/><path d="M20 4v4M10 7l3 3M30 7l-3 3M6 16h4M30 16h4"/>')],
 [/אור/,SV('<circle cx="20" cy="15" r="6"/><path d="M20 3v3M20 24v3M8 15H5M35 15h-3M11.5 6.5l2 2M28.5 6.5l-2 2"/><path d="M12 35h16M16 31h8"/>')],
 [/ORP|pH|חשמלית|גז \(/,SV('<rect x="9" y="5" width="22" height="13" rx="2.5"/><path d="M13 11h6"/><path d="M20 18v6"/><path d="M11 24h18l-2 11H13z"/><path d="M12 30h16" opacity=".5"/>')],
 [/RGB|צילום|מיקרוסקופ/,SV('<rect x="5" y="11" width="30" height="21" rx="3"/><path d="M14 11l2.5-4h7l2.5 4"/><circle cx="16" cy="22" r="3" fill="currentColor" opacity=".35"/><circle cx="24" cy="22" r="3" fill="currentColor" opacity=".6"/><circle cx="20" cy="27" r="3" fill="currentColor" opacity=".85" stroke="none"/>')],
 [/כרומטוגרפיה/,SV('<rect x="11" y="4" width="18" height="32" rx="1.5"/><path d="M13 31h14" opacity=".5"/><circle cx="16" cy="12" r="2.3" fill="currentColor" stroke="none"/><circle cx="24" cy="16" r="2.3" fill="currentColor" stroke="none" opacity=".7"/><circle cx="16" cy="21" r="2.3" fill="currentColor" stroke="none" opacity=".45"/>')],
 [/עכירות/,SV('<path d="M10 7h20M12 7v25a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7"/><g fill="currentColor" stroke="none" opacity=".6"><circle cx="17" cy="20" r="1.2"/><circle cx="22" cy="23" r="1.2"/><circle cx="19" cy="27" r="1.2"/><circle cx="24" cy="29" r="1.2"/><circle cx="16" cy="30" r="1.2"/><circle cx="23" cy="17" r="1.2"/></g>')],
 [/מאזניים/,SV('<path d="M9 12h22M20 12v6"/><path d="M8 18h24l2 15H6z"/><rect x="14" y="23" width="12" height="6" rx="1" fill="currentColor" opacity=".35" stroke="none"/>')],
 [/משורה|נפח/,SV('<path d="M14 5h12M16 5v27h8V5M11 35h18"/><rect x="16.5" y="18" width="7" height="13.5" fill="currentColor" opacity=".35" stroke="none"/><path d="M20 11h4M20 16h4M20 21h4M20 26h4"/>')],
 [/מוליכות|מתח$|זרם|וולטמטריה|חיישן/,SV('<rect x="9" y="5" width="22" height="13" rx="2.5"/><path d="M13 11h6"/><path d="M17 18v14M23 18v14"/><path d="M8 26c4-3 8 3 12 0s8 3 12 0" opacity=".5"/>')],
 [/מדחום|טמפרטורה/,SV('<path d="M16 8a4 4 0 0 1 8 0v15a7 7 0 1 1-8 0z"/><circle cx="20" cy="29" r="3.6" fill="currentColor" opacity=".5" stroke="none"/><path d="M20 15v11"/>')],
 [/תצפית|ספירה|ממדים|גובה/,SV('<path d="M4 20s6-10 16-10 16 10 16 10-6 10-16 10S4 20 4 20z"/><circle cx="20" cy="20" r="5" fill="currentColor" opacity=".35"/>')],
 [/זמן|שעון/,SV('<circle cx="20" cy="22" r="12"/><path d="M20 22v-6M20 22l4 3M17 5h6M20 5v5"/>')],
];
const FLASK=SV('<path d="M15 5h10M17 5v10L8 31a3 3 0 0 0 2.6 4.5h18.8A3 3 0 0 0 32 31l-9-16V5"/><path d="M11 26h18l3 5.5a3 3 0 0 1-2.6 4H10.6a3 3 0 0 1-2.6-4z" fill="currentColor" opacity=".35" stroke="none"/>');
const iconFor=d=>{for(const m of d.methods)for(const [re,svg] of ICONS)if(re.test(m))return svg;return FLASK;};
// Materials as chips, one per source type, work materials first. On the card and at the top of the experiment window.
// One item opens directly. Several items, or one without a link, lead to their place in the experiment window.
const MAX_MATS=3;
// With only a few chips on a card, these come first
const CARD_FIRST=["מדריך למורה","דף עבודה לתלמיד","סימולציה","סרטון","תיאור מלא","מאמר"];
const cardRank=l=>{const i=CARD_FIRST.indexOf(l);return i<0?99:i;};
const LOCK='<svg class="lock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" role="img" aria-label="נדרשת כניסה לחשבון חמד״ע"><title>נדרשת כניסה לחשבון חמד״ע</title><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
function materials(d,inWindow){
  const order=SRC_GROUPS.map(g=>g.key),m=new Map();
  d.src.forEach(x=>{const g=srcGroup(x),label=g==="slide"?"שקף לתלמידים":x.t||"מקור",o=m.get(label)||{label,t:g==="slide"?"מצגת":x.t,g,items:[],at:order.indexOf(g)};
    o.items.push(x);o.at=Math.min(o.at,order.indexOf(g));o.g=order[o.at];m.set(label,o);});
  const all=[...m.values()].sort((a,b)=>(inWindow?0:cardRank(a.label)-cardRank(b.label))||a.at-b.at),text=o=>o.label+(o.items.length>1?` (${o.items.length})`:"")+(o.items.some(isLockedReport)?" "+STAFF_ONLY:"");
  const go=(key,cls,style,inner,title)=>`<button class="mat ${cls}" data-id="${d.id}" data-go="${key}" ${style} ${title?`title="${esc(title)}"`:""}>${inner}</button>`;
  const link=(url,style,inner,title)=>`<a class="mat" href="${esc(url)}" target="_blank" rel="noopener" ${style} ${title?`title="${esc(title)}"`:""}>${inner}</a>`;
  // One hidden chip is shown instead of ״+1״
  const show=!inWindow&&all.length>MAX_MATS+1?all.slice(0,MAX_MATS):all,rest=all.slice(show.length);
  return show.map(o=>{const one=o.items.length===1&&o.items[0].url,style=`style="--t:${srcType(o.t)[0]}"`,inner=srcType(o.t)[1]+`<span>${esc(text(o))}</span>`+(o.items.every(x=>isSP(x.url))?LOCK:"");
      return one?link(one,style,inner,"פתיחה: "+o.items[0].title):go(o.g,"",style,inner);}).join("")
    +(rest.length?go(rest[0].g,"rest","",`ועוד ${rest.length} סוגים`,rest.map(text).join(", ")):"")
    +(!inWindow&&d.folder?link(d.folder,'style="--t:var(--green)"',FOLDER_ICON+"<span>תיקיית חומרים</span>"+(isSP(d.folder)?LOCK:"")):"")
    +(d.rel.some(r=>DATA.some(x=>x.id===r))?go("rel",inWindow?"":"rest",'style="--t:var(--green)"',inWindow?`<span>ניסויים קשורים (${d.rel.filter(r=>DATA.some(x=>x.id===r)).length})</span>`:"ניסויים קשורים"):"");}
const card=d=>{const by=sortNow(),mats=materials(d),date=by==="added"&&d.added?`נוסף ${fmtDate(d.added)}`:by==="content"&&d.content?`עודכן ${fmtDate(d.content)}`:"";
  return `<article class="card${d.img?" hasimg":""}">${d.img?`<div class="cimg"><img src="${esc(d.imgS)}" alt="" loading="lazy"></div>`:`<div class="cicon">${iconFor(d)}</div>`}<div class="cbody">
  <div class="crow"><span class="cid">${d.id}</span><span class="lv">${d.levels.map(l=>esc(lvl(l))).join(" · ")}</span>${date?`<span class="cdate">${date}</span>`:""}${badge(d)}</div>
  <h3><button class="ttlbtn open" data-id="${d.id}">${richH(d.name)}</button></h3>
  ${summary(d)?`<p class="what">${richH(summary(d))}</p>`:""}
  <div class="tline">${d.topics.slice(0,3).map(esc).join(" · ")}${d.topics.length>3?` · ועוד ${d.topics.length-3}`:""}</div>
  <div class="facts">${d.methods.length?`<span><b>שיטת מדידה:</b> ${d.methods.map(rich).join(", ")}</span>`:""}${d.ch.length?`<span><b>${d.ch.length>1?"פרקים":"פרק"}:</b> ${d.ch.map(esc).join(", ")}</span>`:""}${d.years.length?`<span><b>בוצע:</b> ${esc(d.years[d.years.length-1])}${d.years.length>1?` ועוד ${d.years.length-1}`:""}</span>`:""}</div>
  <div class="cfoot"><div class="mats">${mats}</div><button class="open" data-id="${d.id}">לפרטי הניסוי ←</button></div>
</div></article>`;};

function render(){
  renderNav();
  const P=pool(),by=sortNow(),dated=by==="added"||by==="content",browsing=plain()&&dated;
  let res;const T=document.getElementById("ltitle"),C=document.getElementById("lcount"),S=document.getElementById("lside");
  document.getElementById("sort").innerHTML=Object.keys(SORTS).filter(k=>k!=="match"||query.trim()).map(k=>`<option value="${k}" ${k===by?"selected":""}>${SORTS[k]}</option>`).join("");
  if(browsing){
    const latest=fmtDate(P.reduce((m,d)=>d[by]>m?d[by]:m,""));
    // Only experiments with a content date count as updated; the full list keeps the others at the end
    const base=by==="content"?P.filter(d=>d.content):P;
    res=sortList(base,by).slice(0,RECENT);
    T.textContent=SORTS[by];C.textContent=`${res.length} מתוך ${P.length} ניסויים${latest?` · ${by==="added"?"הוספה אחרונה":"עדכון אחרון"} ${latest}`:""}`;
    S.innerHTML=P.length>res.length?`<button class="link" id="all">לכל הניסויים ←</button>`:"";
  }else{
    res=sortList(P.filter(d=>searchScore(d,query)>0&&passes(d)),by);
    T.textContent=query.trim()||anyFilter()?"תוצאות":(section==="all"?"כל הניסויים":cur().label);C.textContent=`${res.length} מתוך ${P.length} ניסויים`;
    S.innerHTML=(!query.trim()&&!anyFilter())?`<button class="link" id="recent">→ חזרה לרשימה הקצרה</button>`:"";
  }
  // Search inside a section, with a way out to the whole collection
  const W=document.getElementById("widen");
  if(section!=="all"&&query.trim()){
    const n=DATA.filter(d=>searchScore(d,query)>0).length;
    W.innerHTML=`<div class="widen"><span>החיפוש הוא בתוך ${esc(cur().label)}.</span><button class="link" id="widenbtn">חיפוש בכל המאגר (${n}) ←</button></div>`;
  }else W.innerHTML="";
  const total=res.length;if(!browsing)res=res.slice(0,shown);
  document.getElementById("list").innerHTML=(res.length?res.map(card).join(""):`<div class="empty">${browsing?"אין כאן עדיין ניסויים עם תאריך עדכון.":"לא נמצאו ניסויים. נסו מילה אחרת או הרחיבו את הסינון."}</div>`)
    +`<div class="endrow">`+(browsing&&P.length>total?`<button class="more" id="all2">${total<RECENT?"לכל הניסויים":`הצגת עוד ${Math.min(PAGE,P.length-RECENT)} ניסויים`}</button>`:"")
    +(!browsing&&total>shown?`<button class="more" id="more">הצגת עוד ${Math.min(PAGE,total-shown)} ניסויים</button>`:"")
    +(res.length>3?`<button class="totop" id="totop">↑ לראש הרשימה</button>`:"")+`</div>`;
  renderSelects();
}

// Keep chemical formulas and English terms (Fe³⁺, H₂O₂, OCl⁻, UV) in left-to-right order inside Hebrew text
const LTR=/[A-Za-z][A-Za-z0-9₀-₉⁰-⁹¹²³⁺⁻·]*(?:[ ]?[-–\/(),'’.:+]*[ ]?[(]?[A-Za-z0-9][A-Za-z0-9₀-₉⁰-⁹¹²³⁺⁻·]*[)]?)*/g;
// A closing bracket whose opening bracket is in the Hebrew text stays outside the run
const ltrRun=t=>{while(t.endsWith(")")&&(t.split(")").length>t.split("(").length))t=t.slice(0,-1);return t;};
const FIN={"כ":"[כך]","מ":"[מם]","נ":"[נן]","פ":"[פף]","צ":"[צץ]"};
let _hlQ=null,_hlRe=null;
function hlRe(){
  if(_hlQ===query)return _hlRe;_hlQ=query;
  const toks=norm(query).split(" ").filter(t=>t.length>1);
  const forms=new Set();toks.forEach(t=>{forms.add(t);synOf(t).forEach(x=>forms.add(x));if(t.length>=5)strips(t).filter(x=>x.length>=4).forEach(x=>forms.add(x));});
  const whole=t=>DATA.some(d=>d._stems.some(ws=>ws.includes(t)));
  const parts=[...forms].sort((a,b)=>b.length-a.length).map(t=>[...t].map(c=>FIN[c]||c.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("[\u0591-\u05C7״׳\"']*")+(whole(t)?"(?![\u05D0-\u05EAa-z])":""));
  _hlRe=parts.length?new RegExp(parts.join("|"),"gi"):null;return _hlRe;}
function richH(s){const re=hlRe();if(!re)return rich(s);
  return rich(String(s||"").replace(re,m=>"\u0001"+m+"\u0002")).replace(/\u0001/g,"<mark>").replace(/\u0002/g,"</mark>");}
function rich(s){s=String(s||"");let out="",last=0;for(const m of s.matchAll(LTR)){if(m.index<last)continue;const t=ltrRun(m[0]);out+=esc(s.slice(last,m.index))+`<bdi dir="ltr">${esc(t)}</bdi>`;last=m.index+t.length;}return out+esc(s.slice(last));}

const secHash=()=>section==="all"?"":"#s-"+section;
// Opening an experiment adds a history entry, so the browser's Back button closes the window
function setHash(h,push){try{const u=h||location.pathname+location.search;if(push)history.pushState({dlg:1},"",u);else history.replaceState(h&&/^#CHEM-/.test(h)?history.state:null,"",u);}catch(e){}}
// One icon and one colour per source type, by the ״סוג מקור״ list in the sheet. The type name is always written next to the icon.
const SI=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const PAGE_PATH='<path d="M12 21H6V3h8l4 4v4"/><path d="M14 3v4h4"/>';
const FOLDER_ICON=SI('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>');
const SRC_TYPES={
 "מאמר":["#2563eb",SI('<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 11h6M9 14h6M9 17h4"/>')],
 "חומר נלווה":["#78716c",SI('<path d="M19.5 11.5l-7.6 7.6a4.6 4.6 0 0 1-6.5-6.5l8-8a3.1 3.1 0 0 1 4.4 4.4l-7.9 7.9a1.6 1.6 0 0 1-2.2-2.2l7.1-7.1"/>')],
 "סרטון":["#dc2626",SI('<circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l5.5-3.5z" fill="currentColor"/>')],
 "אנימציה":["#be185d",SI('<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M7 5v14M17 5v14M3 9.7h4M3 14.3h4M17 9.7h4M17 14.3h4"/>')],
 "תמונה":["#a21caf",SI('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.6"/><path d="M21 16l-5-5-8 8"/>')],
 "דוח תלמידים":["#7c3aed",SI('<path d="M12 5L2 10l10 5 10-5z"/><path d="M6 12.5V17c3.5 2.6 8.5 2.6 12 0v-4.5M22 10v5"/>')],
 "הוראות ניסוי":["#0f766e",SI('<path d="M9 3h6M10 3v6l-5.3 9.2A1.9 1.9 0 0 0 6.3 21h11.4a1.9 1.9 0 0 0 1.6-2.8L14 9V3"/><path d="M7.5 15h9"/>')],
 "הוראות ללבורנט":["#4d7c0f",SI('<path d="M4 3h6M14 3h6M5 3v14.5a2 2 0 0 0 4 0V3M15 3v14.5a2 2 0 0 0 4 0V3M5 12h4M15 9h4"/>')],
 "תיאור מלא":["#475569",SI('<path d="M4 6h16M4 10h16M4 14h16M4 18h9"/>')],
 "דף עבודה לתלמיד":["#a16207",SI(PAGE_PATH+'<path d="M9 11h4M9 14.5h2"/><path d="M20.5 13.5l-5.5 5.5-2 .6.6-2 5.5-5.5z"/>')],
 "תשובות לדף עבודה":["#15803d",SI(PAGE_PATH+'<path d="M9 11h4M9 14.5h2"/><path d="M13 18l2.5 2.5 5-5.5"/>')],
 "מצגת":["#c2410c",SI('<path d="M3 4h18M4.5 4v11h15V4M12 15v3M8 21l4-3 4 3"/>')],
 "סימולציה":["#0e7490",SI('<circle cx="12" cy="12" r="1.5" fill="currentColor"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>')],
 "נתונים ותוצאות לדוגמה":["#4f46e5",SI('<path d="M4 3v17h17"/><path d="M7.5 15.5l4-4.5 3 2.5 5-7"/>')],
 "מדריך למורה":["#1e40af",SI('<path d="M12 6.5C10 5 7 4.5 3 4.5V18c4 0 7 .5 9 2 2-1.5 5-2 9-2V4.5c-4 0-7 .5-9 2zM12 6.5V20"/>')],
 "רקע לתלמיד והכנה למבחן בעל פה":["#92400e",SI('<path d="M4 4h16v12h-9l-5 4.5V16H4z"/><path d="M8 8.5h8M8 12h5"/>')]
};
// A type that was added to the sheet and has no icon here yet
const OTHER_TYPE=["var(--muted)",SI('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>')];
const srcType=t=>Object.hasOwn(SRC_TYPES,t)?SRC_TYPES[t]:OTHER_TYPE;
const srcIcon=t=>{const [color,svg]=srcType(t);return `<span class="sico" style="--t:${color}">${svg}</span>`;};
// Marks English terms only in a text that starts in Hebrew; an English title is already in one direction
const srcText=t=>/^[^A-Za-zא-ת]*[א-ת]/.test(t||"")?rich(t):esc(t||"");
function srcItem(x){
  const meta=[x.y||"",x.t+(isLockedReport(x)?" "+STAFF_ONLY:""),isSP(x.url)?"הענן של חמד״ע":""].filter(Boolean).map(esc).join(" · ");
  const inner=`${srcIcon(x.t)}<span class="stxt"><strong dir="auto">${srcText(x.title)}</strong><small>${meta}${x.url?"":" · אין קישור בגיליון"}</small>${x.d?`<span class="sdesc" dir="auto">${srcText(x.d)}</span>`:""}</span>`;
  return x.url?`<a class="scard" href="${esc(x.url)}" target="_blank" rel="noopener">${inner}</a>`:`<div class="scard nolink">${inner}</div>`;}
// Scrolls the experiment window to a group of materials and marks it for a moment
function goTo(key,smooth){const t=document.getElementById("g-"+key);if(!t)return;t.scrollIntoView({behavior:smooth&&!matchMedia("(prefers-reduced-motion:reduce)").matches?"smooth":"auto",block:"start"});
  t.classList.remove("hit");void t.offsetWidth;t.classList.add("hit");t.focus({preventScroll:true});}
function openDetail(id,go){
  const d=DATA.find(x=>x.id===id);if(!d)return;
  // ״ניסוי 71״ and ״ניסויים 100, 101 ו-102״ open the experiment
  const refBtn=(n,label)=>{const t=DATA.find(x=>x.num===+n);return t?`<button class="ref" data-id="${t.id}" title="${t.id} · ${esc(t.name)}">${label}</button>`:label;};
  const refs=html=>html.replace(new RegExp(`(\\(?)(ניסוי|ניסויים)\\s+(${NUMS})(\\)?)`,"g"),(all,open,word,nums,close)=>word==="ניסוי"&&/^\d+$/.test(nums)?`<span class="nb">${open}${refBtn(nums,"ניסוי "+nums)}${close||""}</span>`:`${open}${word} ${nums.replace(/\d+/g,n=>refBtn(n,n))}${close||""}`);
  const txt=b=>refs(richH(b)).replace(/\n/g,"<br>");
  const chip=(k,v,label)=>`<button class="fchip" data-k="${k}" data-v="${esc(v)}" title="הצגת כל הניסויים: ${esc(label||v)}"><span>${rich(label||v)}</span></button>`;
  const row=(label,items,wide)=>items?`<div class="frow${wide?" wide":""}"><span class="flabel">${label}</span><div class="fvals">${items}</div></div>`:"";
  // ״תיאור מלא״ is a button under the description, not a material card
  const groups=SRC_GROUPS.filter(g=>g.key!=="full"&&g.key!=="slide").map(g=>({g,items:d.src.filter(x=>srcGroup(x)===g.key)})).filter(x=>x.items.length);
  const slides=d.src.filter(x=>srcGroup(x)==="slide");
  const fulls=d.src.filter(x=>srcGroup(x)==="full"&&x.url);
  const fullBtns=fulls.length?`<div class="fullrow">${fulls.map(x=>`<a class="act" href="${esc(x.url)}" target="_blank" rel="noopener">${srcType("תיאור מלא")[1]}${fulls.length>1?esc(x.title):"תיאור מלא"}</a>`).join("")}</div>`:"";
  const rels=d.rel.map(r=>DATA.find(x=>x.id===r)).filter(Boolean);
  const longBg=(d.bg||"").length>120;
  const dlg=document.getElementById("dlg");
  dlg.style.setProperty("--c",tcol(d.topics[0]));
  // What most people need comes first. Who did it, when, and all the topics are folded at the end.
  const jumps=materials(d,true);
  const more=[d.ex?`<div><h3>ביצוע בחמד״ע</h3><div class="ptext">${txt(d.ex)}</div></div>`:"",
    `<div class="facts2">${row("ביצעו",d.teachers.map(v=>chip("teachers",v)).join(""))}${row("שנים",d.years.map(v=>chip("years",v)).join(""))}${row("נושאים",d.topics.map(t=>`<button class="fchip topic" data-k="topics" data-v="${esc(t)}" style="--c:${tcol(t)}" title="הצגת כל הניסויים: ${esc(t)}"><i></i>${esc(t)}</button>`).join(""),true)}</div>`].join("");
  const moreTitle=[d.ex?"ביצוע בחמד״ע":"",d.teachers.length?"מורים":"",d.years.length?"שנים":"",d.topics.length?"נושאים":""].filter(Boolean).join(", ");
  dlg.innerHTML=`<div class="dhead">
     <div class="dmain">
       <div class="dtop"><span class="dicon">${iconFor(d)}</span><div class="dmeta"><span class="cid">${d.id}</span></div></div>
       <h2 id="dtitle">${rich(d.name)}</h2>
       ${d.what?`<p class="dwhat">${richH(d.what)}</p>`:""}
       <div class="dact">${d.folder?`<a class="act primary" href="${esc(d.folder)}" target="_blank" rel="noopener">${FOLDER_ICON}${isSP(d.folder)?"תיקיית החומרים בענן של חמד״ע"+LOCK:"קישור לחומרים"}</a>`:`<span class="nofolder">אין תיקיית חומרים</span>`}</div>
       ${jumps?`<div class="mats jumps">${jumps}</div>`:""}
     </div>
     <button class="close" aria-label="סגירה">×</button></div>
   <div class="dbody">
     <div class="dtopbody${d.win?" withimg":""}">${d.win?`<figure class="dfig"><a href="${esc(d.win)}" target="_blank" rel="noopener" title="הצגת התמונה בגודל מלא"><img src="${esc(d.winS)}" alt="${esc((d.credit?d.credit+": ":"")+d.name)}"></a>${d.credit?`<figcaption>${esc(d.credit)}</figcaption>`:""}</figure>`:""}<div class="facts2">
       ${row("רמה",d.levels.map(v=>chip("levels",v,lvl(v))).join(""))}
       ${row("בוצע בחמד״ע?",d.status==="לא ידוע"?"":chip("status",d.status))}
       ${row("שיטת מדידה",d.methods.map(v=>chip("methods",v)).join("")+(d.md&&norm(d.md)!==norm(d.methods.join(" "))?`<details class="mdet"><summary>פירוט המדידה</summary><div>${rich(d.md)}</div></details>`:""))}
       ${row("פרק לימוד",d.ch.map(v=>chip("ch",v)).join(""),d.ch.length>2)}
     </div></div>
     ${d.notes?`<section class="sec callout"><h3>הערות לביצוע</h3><div class="ptext">${txt(d.notes)}</div></section>`:""}
     ${d.bg?`<section class="sec" id="g-full" tabindex="-1"><h3>רקע וכיוון לחקר</h3><div class="ptext${longBg?" clamp":""}" id="bgtext">${txt(d.bg)}</div>${longBg?`<button class="link more-text" id="bgmore" aria-expanded="false" aria-controls="bgtext">קריאת המשך</button>`:""}${fullBtns}</section>`:(fullBtns?`<section class="sec" id="g-full" tabindex="-1"><h3>תיאור מלא</h3>${fullBtns}</section>`:"")}
     ${(d.ctx||"").trim()?`<section class="sec"><h3>איפה זה פוגש אותנו</h3><div class="ptext">${txt(d.ctx)}</div></section>`:""}
     ${d.ped?`<section class="sec"><h3>הערות פדגוגיות</h3><div class="ptext">${txt(d.ped)}</div></section>`:""}
     <div class="notices"><p class="safety">אין לבצע ניסוי ללא אישור והשגחה של מורה לכימיה</p>
     ${[d.folder,...d.src.map(x=>x.url)].some(isSP)?`<p class="safety">חלק מהקישורים פתוחים לצוות חמד״ע בלבד</p>`:""}</div>
     ${slides.length?`<section class="sec" id="g-slide" tabindex="-1"><h3>שקף לתלמידים</h3><div class="scards">${slides.map(i=>srcItem(i)).join("")}</div></section>`:""}
     ${groups.map(x=>`<section class="sec" id="g-${x.g.key}" tabindex="-1"><h3>${x.g.label}</h3><div class="scards">${x.items.map(i=>srcItem(i)).join("")}</div></section>`).join("")}
     ${rels.length?`<section class="sec" id="g-rel" tabindex="-1"><h3>ניסויים קשורים</h3><div class="rels">${rels.map(r=>`<button class="rel" data-rel="${r.id}"><span class="cid">${r.id}</span><span>${rich(r.name)}</span></button>`).join("")}</div></section>`:""}
     ${moreTitle?`<details class="fold" ${query.trim()&&richH(d.ex).includes("<mark>")?"open":""}><summary>${moreTitle}</summary><div class="foldin">${more}<p class="fhint">לחיצה על תגית מציגה את כל הניסויים שלה.</p></div></details>`:""}
   </div>`;
  dlg.dataset.id=d.id;
  if(location.hash!=="#"+d.id)setHash("#"+d.id,!dlg.open);
  if(!dlg.open)dlg.showModal();
  // Show ״קריאת המשך״ only when the text is really cut off at this width
  const bt=dlg.querySelector("#bgtext.clamp");if(bt&&bt.scrollHeight<=bt.clientHeight+2){bt.classList.remove("clamp");dlg.querySelector("#bgmore")?.remove();}
  dlg.scrollTop=0;dlg.querySelector(".close").focus({preventScroll:true});if(go)goTo(go);
}
function resetFilters(){GROUPS.forEach(g=>sel[g.key]=g.multi?[]:"");}
function setSection(k){section=visible(k)?k:"all";resetFilters();showAll=false;shown=RECENT;render();}
function applyFilter(k,v){section="all";resetFilters();sel[k]=GROUPS.find(g=>g.key===k)?.multi?[v]:v;if(query.trim())sort="";query="";qEl.value="";shown=RECENT;
  keepEntry=true;document.getElementById("dlg").close();render();document.querySelector(".listhead").scrollIntoView({behavior:"smooth",block:"start"});}

const qEl=document.getElementById("q");
// Starting or clearing a search goes back to the default order
qEl.addEventListener("input",e=>{if(!query.trim()!==!e.target.value.trim())sort="";query=e.target.value;shown=RECENT;render();});
document.getElementById("sort").addEventListener("change",e=>{sort=e.target.value;shown=RECENT;render();});
const openMulti={};
document.getElementById("selects").addEventListener("toggle",e=>{const g=e.target.dataset&&e.target.dataset.g;if(g)openMulti[g]=e.target.open;},true);
document.getElementById("selects").addEventListener("change",e=>{const k=e.target.dataset.k;if(!k)return;
  if(e.target.type==="checkbox"){const s=new Set(sel[k]);e.target.checked?s.add(e.target.value):s.delete(e.target.value);sel[k]=[...s];}
  else sel[k]=e.target.value;shown=RECENT;render();});
document.addEventListener("click",e=>{
  const nb=e.target.closest("nav button");if(nb){setSection(nb.dataset.sec);setHash(secHash());return;}
  if(e.target.classList.contains("mclear")){sel[e.target.dataset.k]=[];shown=RECENT;render();return;}
  if(e.target.classList.contains("clearall")){resetFilters();if(query.trim())sort="";query="";qEl.value="";render();return;}
  if(e.target.id==="widenbtn"){section="all";resetFilters();shown=RECENT;render();setHash("");return;}
  if(e.target.id==="all2")sort=sortNow(); // keep the same order when the list goes on
  if(e.target.id==="all"||e.target.id==="all2"){showAll=true;shown=RECENT+PAGE;render();return;}
  if(e.target.id==="recent"){showAll=false;if(sort==="num")sort="";render();return;}
  if(e.target.id==="dense"){setDense(!dense);return;}
  if(e.target.id==="totop"){document.querySelector(".listhead").scrollIntoView({behavior:"smooth",block:"start"});return;}
  if(e.target.id==="more"){shown+=PAGE;render();return;}
  const go=e.target.closest(".list [data-go]");if(go){openDetail(go.dataset.id,go.dataset.go);return;}
  const o=e.target.closest(".open");if(o){openDetail(o.dataset.id);return;}
});
const dlg=document.getElementById("dlg");
dlg.addEventListener("click",e=>{
  if(e.target===dlg||e.target.closest(".close")){dlg.close();return;}
  if(e.target.id==="bgmore"){const t=document.getElementById("bgtext");const o=t.classList.toggle("clamp");e.target.textContent=o?"קריאת המשך":"הצגת פחות";e.target.setAttribute("aria-expanded",String(!o));return;}
  const f=e.target.closest(".fchip");if(f){applyFilter(f.dataset.k,f.dataset.v);return;}
  const rf=e.target.closest("button.ref");if(rf){openDetail(rf.dataset.id);return;}
  const r=e.target.closest("button[data-rel]");if(r){openDetail(r.dataset.rel);return;}
  const g=e.target.closest("[data-go]");if(g)goTo(g.dataset.go,true);
});
let keepEntry=false;
dlg.addEventListener("close",()=>{const pushed=history.state&&history.state.dlg&&/^#CHEM-/.test(location.hash);
  if(pushed&&!keepEntry){history.back();return;}keepEntry=false;setHash(secHash());});
document.getElementById("ftoggle").addEventListener("click",e=>{const a=document.querySelector("aside");const open=a.classList.toggle("open");e.currentTarget.setAttribute("aria-expanded",open);});
// Links: #CHEM-123 opens an experiment, #s-l3 opens a section. A hidden section falls back to the whole collection.
function route(){
  const h=decodeURIComponent(location.hash.slice(1));
  if(DATA.some(x=>x.id===h)){if(!(dlg.open&&dlg.dataset.id===h))openDetail(h);return;}
  if(dlg.open){keepEntry=true;dlg.close();}
  const m=h.match(/^s-([a-z0-9]+)$/);
  if(m){const k=visible(m[1])?m[1]:"all";if(k!==section)setSection(k);if(k!==m[1])setHash("");return;}
}
window.addEventListener("hashchange",route);
// Dense list: remembered in this browser only
let dense=false;
function setDense(on){dense=on;document.getElementById("list").classList.toggle("compact",on);const b=document.getElementById("dense");b.setAttribute("aria-pressed",String(on));b.textContent=on?"תצוגה מלאה":"תצוגה צפופה";
  try{localStorage.setItem("catalog-dense",on?"1":"");}catch(e){}}
try{dense=!!localStorage.getItem("catalog-dense");}catch(e){}
function start(st){if(st&&st.sel){query=st.query||"";qEl.value=query;section=visible(st.section)?st.section:"all";showAll=!!st.showAll;sort=SORTS[st.sort]?st.sort:"";GROUPS.forEach(g=>{if(st.sel[g.key]!==undefined)sel[g.key]=st.sel[g.key];});}
  setDense(dense);render();route();}
// Inside Claude, keep the search and filters when a new version loads
const hot=window.claude?.hot;hot?.snapshot?.(()=>({query,section,showAll,sel,sort}));
if(hot?.ready)hot.ready(start);else start(hot?.data);
