// Reads the sheet itself when the page opens, so a refresh shows the latest text.
// The saved copy in data/experiments.js is used when the sheet cannot be read, takes too long, or fails a check.
// The columns and rules come from tools/schema.json, the same file that tools/update.py uses. Keep the checks here in step with tools/catalog.py.
const LIVE={schema:new URL("../tools/schema.json",document.currentScript.src).href,sheet:"https://docs.google.com/spreadsheets/d/1YefdTfxXTvwcdLEbZ8Rm_EP0h9L3ysHinStks4u8NVw/export?format=xlsx",wait:5000};

// An xlsx file is a zip of XML files
async function unzip(buf){
  const v=new DataView(buf),u8=new Uint8Array(buf),dec=new TextDecoder();let e=buf.byteLength-22;
  while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;
  if(e<0)throw Error("not a sheet file");
  const files={};let p=v.getUint32(e+16,true);
  for(let i=v.getUint16(e+10,true);i>0;i--){
    const method=v.getUint16(p+10,true),size=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),at=v.getUint32(p+42,true);
    files[dec.decode(u8.subarray(p+46,p+46+nl))]={method,size,at};
    p+=46+nl+v.getUint16(p+30,true)+v.getUint16(p+32,true);
  }
  return async name=>{const f=files[name];if(!f)return null;
    const s=f.at+30+v.getUint16(f.at+26,true)+v.getUint16(f.at+28,true),raw=u8.subarray(s,s+f.size);
    const text=f.method?await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text():dec.decode(raw);
    return new DOMParser().parseFromString(text,"text/xml");};
}
const tags=(n,t)=>[...n.getElementsByTagName(t)];
const colNum=ref=>{let n=0;for(const c of ref.match(/^[A-Z]+/)[0])n=n*26+c.charCodeAt(0)-64;return n-1;};

// Each tab becomes rows of cells: {t: text, num: it is a number, link: address behind the text}
async function readTabs(buf){
  const file=await unzip(buf),tabs={},rels=async p=>{const d=await file(p);return d?Object.fromEntries(tags(d,"Relationship").map(r=>[r.getAttribute("Id"),r.getAttribute("Target")])):{};};
  const ss=await file("xl/sharedStrings.xml"),strings=ss?tags(ss,"si").map(si=>tags(si,"t").filter(t=>t.parentNode.nodeName!=="rPh").map(t=>t.textContent).join("")):[];
  const wr=await rels("xl/_rels/workbook.xml.rels");
  for(const s of tags(await file("xl/workbook.xml"),"sheet")){
    const path=wr[s.getAttribute("r:id")].replace(/^\/?(xl\/)?/,""),x=await file("xl/"+path),lr=await rels("xl/"+path.replace(/([^/]+)$/,"_rels/$1.rels")),rows=[];
    const links=Object.fromEntries(tags(x,"hyperlink").map(h=>[h.getAttribute("ref"),lr[h.getAttribute("r:id")]]));
    for(const r of tags(x,"row")){
      const cells=[];
      for(const c of tags(r,"c")){
        const ref=c.getAttribute("r"),type=c.getAttribute("t"),raw=type==="inlineStr"?tags(c,"t").map(t=>t.textContent).join(""):(tags(c,"v")[0]||{}).textContent||"";
        const num=raw!==""&&(!type||type==="n");
        cells[colNum(ref)]={t:(type==="s"?strings[+raw]:num?String(+raw):raw).trim(),num,link:links[ref]};
      }
      rows.push(cells);
    }
    tabs[s.getAttribute("name")]=rows;
  }
  return tabs;
}

function splitList(s,known){
  known=[...known].sort((a,b)=>b.length-a.length);const out=[];
  while((s=s.replace(/^[ ,;]+/,""))){
    const k=known.find(k=>s.startsWith(k)&&(s.length===k.length||",;".includes(s[k.length])));
    if(k){out.push(k);s=s.slice(k.length);continue;}
    const i=s.indexOf(","),part=(i<0?s:s.slice(0,i)).trim();s=i<0?"":s.slice(i+1);if(part)out.push(part);
  }
  return out;
}
// Any suspected personal detail stops the live reading; the saved copy stays on the page
const PERSONAL=()=>["[\\p{L}\\d_.+-]+@[\\p{L}\\d_-]+\\.[\\p{L}\\d_.]+","(?<![\\d.])0\\d{1,2}-?\\d{7}(?!\\d)","(?<![\\d.])\\d{9}(?!\\d)","פרופ[׳']|ד[״\"]ר ","תלמיד(?:ה|ים|ות)? בשם|ת\\.?ז\\.?\\s*\\d|שמות התלמידים"].map(p=>new RegExp(p,"u"));

const stop=m=>{throw Error(m);};
function checker(){const personal=PERSONAL();return (where,t)=>{if(personal.some(p=>p.test(t||"")))stop(where+": possible personal detail");};}
// Every list that a column uses, in full
function publicLists(lists,schema,check){
  const pub={};
  for(const f of [...schema.experiments.fields,...schema.sources.fields])if(f.values&&!pub[f.values]){pub[f.values]=[...new Set(lists[f.values]||[])];pub[f.values].forEach(v=>check("lists",v));}
  return pub;
}
function readLists(tabs,schema){
  const lists={},L=tabs[schema.lists_sheet]||stop("lists tab is missing");
  (L[0]||[]).forEach((h,i)=>{if(h&&h.t)lists[h.t]=L.slice(1).map(r=>r[i]&&r[i].t).filter(Boolean);});
  return lists;
}
function buildCatalog(tabs,schema,saved){
  const check=checker(),lists=readLists(tabs,schema);
  const read=part=>{
    const spec=schema[part],rows=tabs[spec.sheet]||stop(spec.sheet+" tab is missing"),head=Array.from(rows[0]||[],c=>c?c.t:"");
    if(head.some((h,i)=>h&&head.indexOf(h)!==i))stop("a column appears twice");
    const fields=spec.fields.filter(f=>f.key).map(f=>({...f,i:head.indexOf(f.column)}));
    fields.forEach(f=>{if(f.i<0)stop("missing column "+f.column);});
    return rows.slice(1).filter(r=>head.some((_,i)=>r[i]&&r[i].t)).map(r=>{
      const row={},where=(r[0]&&r[0].t)||"no ID";
      for(const f of fields){
        const c=r[f.i]||{t:""},known=lists[f.values]||[];let t=c.t,v=t;
        if(f.type==="url"){const u=(c.link||t).trim();v=/^https?:\/\/\S+$/.test(u)?u:"";}
        else{
          if(!t&&f.required==="error")stop(`${where}: ${f.column} is empty`);
          if(f.type==="number")v=/^\d+$/.test(t)?+t:null;
          else if(f.type==="date"&&t){
            if(c.num)t=new Date(Math.round((+t-25569)*864e5)).toISOString().slice(0,10);
            if(!/^\d{4}-\d\d-\d\d$/.test(t)||isNaN(Date.parse(t))||new Date(t).toISOString().slice(0,10)!==t)stop(`${where}: bad date`);v=t;}
          else if(f.type==="list"||f.type==="ids")v=splitList(t,known);
          if(f.unknown==="error"&&known.length&&[].concat(v).some(x=>x&&!known.includes(x)))stop(`${where}: unknown value in ${f.column}`);
        }
        if((Array.isArray(v)?v.length:v)||!f.omit_empty)row[f.key]=v;
      }
      return row;});
  };
  const exps=read("experiments"),idRe=new RegExp(schema.id.pattern),byId=new Map();
  for(const e of exps){
    if(!idRe.test(e.id))stop("bad ID "+e.id);if(byId.has(e.id))stop("ID appears twice: "+e.id);
    byId.set(e.id,e);["name","bg","ex","notes","md","ped","what","ctx","kw"].forEach(k=>check(e.id,e[k]));e.src=[];
  }
  if(exps.length<.9*saved.experiments.length)stop("the sheet looks partial");
  for(const {exp,...s} of read("sources")){check(exp,s.d);(byId.get(exp)||stop("source of an unknown experiment "+exp)).src.push(s);}
  // Images are files in this site, so they come from the saved copy
  for(const o of saved.experiments)if(o.imgs&&byId.has(o.id))byId.get(o.id).imgs=o.imgs;
  return {date:saved.date,chapters:lists["פרק לימוד"]||[],lists:publicLists(lists,schema,check),experiments:exps};
}

async function loadSheet(){
  const stopper=new AbortController(),timer=setTimeout(()=>stopper.abort(),LIVE.wait),get=async(u,o)=>{const r=await fetch(u,{signal:stopper.signal,...o});if(!r.ok)throw Error("status "+r.status);return r;};
  try{
    const [buf,schema]=await Promise.all([get(LIVE.sheet,{credentials:"omit",cache:"no-store"}).then(r=>r.arrayBuffer()),get(LIVE.schema).then(r=>r.json())]);
    return [await readTabs(buf),schema];
  }finally{clearTimeout(timer);}
}
async function liveCatalog(){
  try{const [tabs,schema]=await loadSheet();window.CATALOG=buildCatalog(tabs,schema,window.CATALOG);window.CATALOG_LIVE=true;}
  catch(e){console.warn("Using the saved copy:",e.message);}
}
// For the intake form in the chem-sims repo: only the lists, so a mistake in an experiment row does not hold them back. Null when the sheet cannot be read.
async function liveLists(){
  try{const [tabs,schema]=await loadSheet();return publicLists(readLists(tabs,schema),schema,checker());}
  catch(e){console.warn("Using the saved lists:",e.message);return null;}
}
