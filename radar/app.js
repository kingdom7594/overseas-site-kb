
let DATA = [], LIB = [], DETAILS = {}, DETAILS_LOADED = false;
let LINK_INDEX = [], SHARD_MAP = {}, SHARD_CACHE = {}, SIGNALS = {}, META = {};
let SNAPSHOT = '2026-09-28', SNAPSHOT_MS = Date.parse(SNAPSHOT + 'T00:00:00Z');
let LIB_TOTAL = 12000, LINK_DOMAINS = 2257, NEW90 = 0;
const COLORS = ['#0f766e','#1d4ed8','#b45309','#7c3aed','#be123c','#0369a1','#4d7c0f','#a16207','#0e7490','#9333ea'];
const MIXC = {organic:'#059669',direct:'#2563eb',referrals:'#d97706',social:'#db2777',email:'#7c3aed',genai:'#0d9488',paid_search:'#dc2626',display:'#ea580c',affiliates:'#64748b',social_paid:'#be185d'};
const MIXN = {organic:'自然搜索',direct:'直接访问',referrals:'引荐',social:'社交',email:'邮件',genai:'生成式 AI',paid_search:'付费搜索',display:'展示广告',affiliates:'联盟',social_paid:'社交付费'};
const FREEL = {free:'免费',freemium:'免费+付费',paid:'付费',unknown:'未标注'};
const TABS = [['top','总榜'],['growth','增长榜'],['new','新品雷达'],['lib','外链库'],['opps','机会雷达','规划中']];
const state = {view:'top', cat:'', q:'', topFree:'', topSort:'v', minVis:10000, growthFree:'', newDays:90, newFree:'', newTraffic:false, newSort:'r', libQ:'', page:{top:1,growth:1,new:1,lib:1}, pageSize:50, libPageSize:30};
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = n => { if(n==null||isNaN(n)) return '—'; if(n>=1e9) return (n/1e9).toFixed(2)+'B'; if(n>=1e6) return (n/1e6).toFixed(2)+'M'; if(n>=1e3) return (n/1e3).toFixed(1)+'K'; return String(n); };
const fmtInt = n => n==null?'—':Number(n).toLocaleString('en-US');
const fmtMom = m => { if(m==null) return '<span class="mom na">—</span>'; const cls=m>0?'up':m<0?'down':''; const s=m>0?'+':''; return `<span class="mom ${cls}">${s}${Number(m).toFixed(1)}%</span>`; };
const domainColor = d => { let h=0; for(const ch of d) h=(h*31+ch.codePointAt(0))>>>0; return COLORS[h%COLORS.length]; };
const ico = d => { const c=(d.replace(/^www\./,'')[0]||'?').toUpperCase(); return `<span class="sico" style="background:${domainColor(d)}">${esc(c)}</span>`; };
const daysFromSnapshot = r => { if(!r) return null; const t=new Date(r+'T00:00:00Z').getTime(); if(isNaN(t)) return null; return Math.round((SNAPSHOT_MS-t)/86400000); };


// derived data (computed after DATA loads)
let CATS = [], MOM_N = 0, CURVES = 0, WITHV = 0;
function computeDerived(){
  NEW90 = DATA.filter(x=>{const d=daysFromSnapshot(x.r); return d!=null && d>=0 && d<=90;}).length;
  CATS = (()=>{ const m={}; DATA.forEach(x=>(x.c||[]).forEach(c=>m[c]=(m[c]||0)+1)); return Object.entries(m).filter(([k,v])=>k && k!=='其他' && v>=20 && !/商業|數據/.test(k)).sort((a,b)=>b[1]-a[1]).map(([k,v])=>({name:k,count:v})); })();
MOM_N = DATA.filter(x=>x.m!=null).length;
CURVES = (META && META.counts && META.counts.with_monthly) || DATA.filter(x=>(x.mo||[]).length).length;
WITHV = DATA.filter(x=>x.v!=null).length;
}
function renderHeaderStats(){
  const arr = [
    ['收录站点', fmtInt(DATA.length), '全量基线'],
    ['有流量数据', fmtInt(WITHV), (WITHV/DATA.length*100).toFixed(0)+'% 覆盖'],
    ['近 90 天新站', fmtInt(NEW90), '相对快照日'],
    ['12 月曲线', fmtInt(CURVES), '月度估算'],
    ['有环比数据', fmtInt(MOM_N), '增长榜可用'],
    ['外链页面', fmtInt(LIB_TOTAL), LINK_DOMAINS+' 域有明细'],
  ];
  $('#stats').innerHTML = arr.map(([k,v,x])=>`<div class="stat"><div class="k">${k}</div><div class="v">${v}</div><div class="x">${x}</div></div>`).join('');
  $('#momTotal').textContent = fmtInt(MOM_N);
}
function renderTabs(){
  $('#tabs').innerHTML = TABS.map(([id,label,tag])=>`<button class="tab ${state.view===id?'on':''}" data-v="${id}">${label}${tag?`<span class="soon">${tag}</span>`:''}</button>`).join('');
  $$('#tabs .tab').forEach(b=>b.onclick=()=>{ state.view=b.dataset.v; renderAll(); });
  $$('.panel').forEach(p=>p.classList.toggle('on', p.id==='panel-'+state.view));
}
function renderSidebar(){
  const total = DATA.length;
  let html = `<button class="catbtn ${state.cat===''?'on':''}" data-cat=""><span>全部</span><span class="n">${fmtInt(total)}</span></button>`;
  html += CATS.map(c=>`<button class="catbtn ${state.cat===c.name?'on':''}" data-cat="${esc(c.name)}"><span>${esc(c.name)}</span><span class="n">${fmtInt(c.count)}</span></button>`).join('');
  $('#catlist').innerHTML = html;
  $$('#catlist .catbtn').forEach(b=>b.onclick=()=>{ state.cat=b.dataset.cat; state.page.top=state.page.growth=state.page.new=1; renderAll(); });
}

// filtering
function baseFilter(x){
  if(state.cat && !(x.c||[]).includes(state.cat)) return false;
  if(state.q){ const q=state.q.toLowerCase(); if(!((x.d||'').toLowerCase().includes(q) || (x.n||'').toLowerCase().includes(q) || (x.z||'').toLowerCase().includes(q) || (x.c||[]).join(' ').toLowerCase().includes(q))) return false; }
  return true;
}
function sortTop(list){
  const k=state.topSort;
  return list.slice().sort((a,b)=>{
    if(k==='v') return (b.v||-1)-(a.v||-1);
    if(k==='st') return (b.st||-1)-(a.st||-1);
    if(k==='b') return (b.b||-1)-(a.b||-1);
    if(k==='g') return (a.g==null?1e12:a.g)-(b.g==null?1e12:b.g);
    if(k==='r') return (b.r||'').localeCompare(a.r||'');
    if(k==='m') return (b.m==null?-1e9:b.m)-(a.m==null?-1e9:a.m);
    return 0;
  });
}
function topList(){ return sortTop(DATA.filter(x=>baseFilter(x) && (!state.topFree || x.f===state.topFree))); }
function growthList(){ return DATA.filter(x=>baseFilter(x) && (!state.growthFree || x.f===state.growthFree) && x.m!=null && (x.v||0)>=state.minVis).sort((a,b)=>b.m-a.m); }
function newList(){
  return DATA.filter(x=>{ if(!baseFilter(x)) return false; if(state.newFree && x.f!==state.newFree) return false; if(state.newTraffic && x.v==null) return false; const d=daysFromSnapshot(x.r); return d!=null && d>=0 && d<=state.newDays; })
    .sort((a,b)=>{
      if(state.newSort==='v') return (b.v||-1)-(a.v||-1);
      if(state.newSort==='m') return (b.m==null?-1e9:b.m)-(a.m==null?-1e9:a.m);
      return (b.r||'').localeCompare(a.r||'');
    });
}

// table render
function headTop(){ return `<tr><th>#</th><th>站点</th><th>分类</th><th>免费</th><th class="num">月访问量</th><th class="num">环比</th><th class="num">自然流量</th><th class="num">反链</th><th class="num">全球排名</th><th class="num">注册时间</th></tr>`; }
function headGrowth(){ return `<tr><th>#</th><th>站点</th><th>分类</th><th>免费</th><th class="num">月访问量</th><th class="num">环比</th><th class="num">自然流量</th><th class="num">全球排名</th><th class="num">注册时间</th></tr>`; }
function headNew(){ return `<tr><th>#</th><th>站点</th><th>分类</th><th>免费</th><th class="num">月访问量</th><th class="num">环比</th><th class="num">注册日期</th><th class="num">新站天数</th><th>数据</th></tr>`; }
function siteCell(x){ return `<div class="sitecell">${ico(x.d)}<div style="min-width:0"><div class="sname" title="${esc(x.n)}">${esc(x.n)}${(()=>{const d=daysFromSnapshot(x.r);return (d!=null&&d>=0&&d<=90)?'<span class="newbadge">NEW</span>':'';})()}</div><div class="sdom">${esc(x.d)}</div><div class="sdesc" title="${esc(x.z)}">${esc(x.z||'暂无简介')}</div></div></div>`; }
function catsCell(x){ const c=x.c||[]; return `<div class="cats">${c.slice(0,2).map(k=>`<span class="cat">${esc(k)}</span>`).join('')}${c.length>2?`<span class="cat">+${c.length-2}</span>`:''}</div>`; }
function freeCell(x){ return x.f?`<span class="free ${x.f}">${FREEL[x.f]||esc(x.f)}</span>`:'<span class="empty">—</span>'; }
function rowTop(x,i){ return `<tr data-d="${esc(x.d)}"><td class="num empty">${i+1}</td><td>${siteCell(x)}</td><td>${catsCell(x)}</td><td>${freeCell(x)}</td><td class="num">${fmt(x.v)}</td><td class="num">${fmtMom(x.m)}</td><td class="num">${fmt(x.st)}</td><td class="num">${fmt(x.b)}</td><td class="num">${x.g==null?'—':'#'+fmtInt(x.g)}</td><td class="num empty">${x.r||'—'}</td></tr>`; }
function rowGrowth(x,i){ return `<tr data-d="${esc(x.d)}"><td class="num empty">${i+1}</td><td>${siteCell(x)}</td><td>${catsCell(x)}</td><td>${freeCell(x)}</td><td class="num">${fmt(x.v)}</td><td class="num">${fmtMom(x.m)}</td><td class="num">${fmt(x.st)}</td><td class="num">${x.g==null?'—':'#'+fmtInt(x.g)}</td><td class="num empty">${x.r||'—'}</td></tr>`; }
function rowNew(x,i){ const d=daysFromSnapshot(x.r); return `<tr data-d="${esc(x.d)}"><td class="num empty">${i+1}</td><td>${siteCell(x)}</td><td>${catsCell(x)}</td><td>${freeCell(x)}</td><td class="num">${fmt(x.v)}</td><td class="num">${fmtMom(x.m)}</td><td class="num">${x.r||'—'}</td><td class="num">${d==null?'—':d+' 天'}</td><td class="empty" style="font-size:11px">${x.v!=null?(x.mo&&x.mo.length)?'流量·曲线':'仅流量':'无流量'}</td></tr>`; }

function pager(el, total, page, size, setter){
  const pages=Math.max(1, Math.ceil(total/size)); page=Math.min(page,pages);
  const from = total? (page-1)*size+1:0, to=Math.min(total,page*size);
  el.innerHTML = `<button data-a="first" ${page<=1?'disabled':''}>« 首页</button><button data-a="prev" ${page<=1?'disabled':''}>‹ 上一页</button><span>第 <b>${from}–${to}</b> 条 / 共 <b>${fmtInt(total)}</b> 条 · 页 <b>${page}</b> / ${pages}</span><button data-a="next" ${page>=pages?'disabled':''}>下一页 ›</button><button data-a="last" ${page>=pages?'disabled':''}>末页 »</button>`;
  el.querySelectorAll('button').forEach(b=>b.onclick=()=>{ if(b.disabled) return; if(b.dataset.a==='first') setter(1); else if(b.dataset.a==='last') setter(pages); else if(b.dataset.a==='prev') setter(page-1); else setter(page+1); });
}
function renderMain(){
  if(state.view==='top'){
    const list=topList(); state.page.top=Math.min(state.page.top, Math.max(1,Math.ceil(list.length/state.pageSize)));
    const st=(state.page.top-1)*state.pageSize, rows=list.slice(st, st+state.pageSize);
    $('#topTable thead').innerHTML=headTop();
    $('#topTable tbody').innerHTML=rows.length?rows.map((x,i)=>rowTop(x,st+i)).join(''):`<tr><td colspan="10" class="empty" style="padding:26px;text-align:center">没有符合条件的站点</td></tr>`;
    $('#topCount').innerHTML=`共 <b>${fmtInt(list.length)}</b> 站${state.cat?' · '+esc(state.cat):''}${state.q?' · 搜索「'+esc(state.q)+'」':''}`;
    pager($('#topPager'), list.length, state.page.top, state.pageSize, p=>{state.page.top=p;renderMain();});
    bindRows('#topTable');
  } else if(state.view==='growth'){
    const list=growthList(); state.page.growth=Math.min(state.page.growth, Math.max(1,Math.ceil(list.length/state.pageSize)));
    const st=(state.page.growth-1)*state.pageSize, rows=list.slice(st, st+state.pageSize);
    $('#growthTable thead').innerHTML=headGrowth();
    $('#growthTable tbody').innerHTML=rows.length?rows.map((x,i)=>rowGrowth(x,st+i)).join(''):`<tr><td colspan="9" class="empty" style="padding:26px;text-align:center">当前门槛下没有符合条件的环比数据，试着降低月访问门槛</td></tr>`;
    $('#growthCount').innerHTML=`共 <b>${fmtInt(list.length)}</b> 站（月访 ≥ ${fmtInt(state.minVis)}）`;
    pager($('#growthPager'), list.length, state.page.growth, state.pageSize, p=>{state.page.growth=p;renderMain();});
    bindRows('#growthTable');
  } else if(state.view==='new'){
    const list=newList(); state.page.new=Math.min(state.page.new, Math.max(1,Math.ceil(list.length/state.pageSize)));
    const st=(state.page.new-1)*state.pageSize, rows=list.slice(st, st+state.pageSize);
    $('#newTable thead').innerHTML=headNew();
    $('#newTable tbody').innerHTML=rows.length?rows.map((x,i)=>rowNew(x,st+i)).join(''):`<tr><td colspan="9" class="empty" style="padding:26px;text-align:center">没有符合条件的新站</td></tr>`;
    $('#newCount').innerHTML=`共 <b>${fmtInt(list.length)}</b> 站（注册 ≤ ${state.newDays} 天）`;
    pager($('#newPager'), list.length, state.page.new, state.pageSize, p=>{state.page.new=p;renderMain();});
    bindRows('#newTable');
  } else if(state.view==='lib'){
    renderLibTable();
  }
}
function bindRows(sel){ $$(sel+' tbody tr[data-d]').forEach(tr=>tr.onclick=()=>openDrawer(tr.dataset.d)); }

// drawer
function findSite(d){ return DATA.find(x=>x.d===d); }
function sparkSvg(mo){
  if(!mo || !mo.length) return '<div class="dnote">该站暂无 12 个月流量曲线（基线未覆盖）。</div>';
  const vs=mo.map(p=>p[1]), mx=Math.max(...vs), mn=Math.min(...vs);
  const W=520,H=150,P=22;
  const pts=vs.map((v,i)=>`${(P+(i/(Math.max(1,vs.length-1)))*(W-2*P)).toFixed(1)},${(H-P-((v-mn)/(mx-mn||1))*(H-2*P)).toFixed(1)}`).join(' ');
  const area=`${P},${H-P} ${pts} ${W-P},${H-P}`;
  const dots=vs.map((v,i)=>`<circle cx="${(P+(i/(Math.max(1,vs.length-1)))*(W-2*P)).toFixed(1)}" cy="${(H-P-((v-mn)/(mx-mn||1))*(H-2*P)).toFixed(1)}" r="2.6" fill="var(--accent)"/>`).join('');
  const labels=mo.map((p,i)=> (i===0||i===mo.length-1||i%3===0) ? `<text x="${(P+(i/(Math.max(1,vs.length-1)))*(W-2*P)).toFixed(1)}" y="${H-4}" font-size="9" fill="var(--muted)" text-anchor="${i===0?'start':i===mo.length-1?'end':'middle'}">${String(p[0]).slice(0,7)}</text>`:'' ).join('');
  return `<div class="chartbox"><svg viewBox="0 0 ${W} ${H}" role="img"><polygon points="${area}" fill="var(--accent)" opacity=".10"/><polyline points="${pts}" fill="none" stroke="var(--accent)" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>${dots}${labels}<text x="${P}" y="13" font-size="10" fill="var(--muted)">${fmt(mx)}</text><text x="${P}" y="${H-P-2}" font-size="10" fill="var(--muted)">${fmt(mn)}</text></svg><div class="chartmeta"><span>月度访问量估算（Similarweb 口径 · 截至 2026-09 快照）</span><span>${mo.length} 个月</span></div></div>`;
}
function mixHtml(mix){
  if(!mix) return '<div class="dnote">该站暂无渠道构成数据。</div>';
  const keys=Object.keys(MIXC).filter(k=>mix[k]!=null);
  const sum=keys.reduce((s,k)=>s+(mix[k]||0),0)||1;
  const bar=keys.map(k=>`<i style="width:${(100*(mix[k]||0)/sum).toFixed(1)}%;background:${MIXC[k]}" title="${MIXN[k]} ${(100*(mix[k]||0)).toFixed(1)}%"></i>`).join('');
  const lg=keys.map(k=>`<span><em style="background:${MIXC[k]}"></em>${MIXN[k]} ${(100*(mix[k]||0)).toFixed(0)}%</span>`).join('');
  return `<div class="mixbar">${bar}</div><div class="mixlegend">${lg}</div>`;
}
async function ensureDetails(){
  if(DETAILS_LOADED) return;
  try{ const r=await fetch('data/details.json'); DETAILS=await r.json(); }catch(e){ DETAILS={}; }
  DETAILS_LOADED=true;
}
async function openDrawer(d){
  const base=findSite(d); if(!base) return;
  await ensureDetails();
  const det=DETAILS[d]||{};
  const x=Object.assign({}, base, {mo: det.mo||[], mi: det.mi||null, k: det.k||[]});
  $('#d-name').innerHTML=`${ico(x.d)}<span>${esc(x.n)}</span>`;
  $('#d-domain').innerHTML=`${esc(x.d)} · <a href="https://${esc(x.d)}" target="_blank" rel="noopener nofollow">访问官网 ↗</a>`;
  $('#d-badges').innerHTML=(x.c||[]).map(c=>`<span class="cat">${esc(c)}</span>`).join('')+(x.f?`<span class="free ${x.f}">${FREEL[x.f]||x.f}</span>`:'');
  const dSince=daysFromSnapshot(x.r);
  const kpis = [
    ['月访问量估算', x.v==null?'—':fmt(x.v), ''],
    ['环比（MoM）', x.m==null?'—':(x.m>0?'+':'')+Number(x.m).toFixed(1)+'%', ''],
    ['自然搜索流量', x.st==null?'—':fmt(x.st), ''],
    ['反链（估算）', x.b==null?'—':fmt(x.b), ''],
    ['全球排名', x.g==null?'—':'#'+fmtInt(x.g), ''],
    ['域名注册', x.r||'—', dSince!=null&&dSince>=0&&dSince<=90?'新站 '+dSince+' 天':''],
  ];
  let body = `<div class="kpis">${kpis.map(([k,v,note])=>`<div class="kpi"><div class="k">${k}</div><div class="v">${v}${note?`<small>${note}</small>`:''}</div></div>`).join('')}</div>`;
  if(x.z) body += `<p>${esc(x.z)}</p>`;
  body += `<h4>12 个月流量曲线</h4>${sparkSvg(x.mo)}`;
  body += `<h4>渠道构成</h4>${mixHtml(x.mi)}`;
  body += `<h4>头部关键词（top ${Math.min(8,(x.k||[]).length)}）</h4>`;
  if((x.k||[]).length){
    body += `<table class="kwt"><thead><tr><th>关键词</th><th class="num">搜索量</th><th class="num">CPC</th></tr></thead><tbody>${x.k.slice(0,8).map(k=>`<tr><td>${esc(k[0])}</td><td class="num">${fmt(k[1])}</td><td class="num">${k[2]==null?'—':'$'+Number(k[2]).toFixed(2)}</td></tr>`).join('')}</tbody></table>`;
  } else { body += `<div class="dnote">该站暂无关键词快照（基线 4,288 站有关键词数据）。</div>`; }
  body += `<h4>数据说明与外部验证</h4><div class="dnote">数据截至 <b>2026-09-28</b>（开源基线快照）。流量/排名为 Similarweb 口径估算，反链为 Semrush 口径，关键词为 top 快照；均不是实时值。${x.nd?` 目录收录：${x.nd} 个。`:''}${x.bb?` 博客外链：${x.bb}。`:''}${x.l?` 收录月：${esc(x.l)}。`:''}</div>`;
  body += `<div class="dbtns"><a class="btn primary" href="https://${esc(x.d)}" target="_blank" rel="noopener nofollow">访问官网 ↗</a><a class="btn" href="https://www.similarweb.com/website/${esc(x.d)}/" target="_blank" rel="noopener nofollow">Similarweb 查看</a><a class="btn" href="https://ahrefs.com/backlink-checker?input=${esc(x.d)}" target="_blank" rel="noopener nofollow">Ahrefs 反链</a><button class="btn" onclick="navigator.clipboard&&navigator.clipboard.writeText('${esc(x.d)}')">复制域名</button></div>`;
  $('#d-body').innerHTML=body;
  $('#drawer').classList.add('on'); $('#mask').classList.add('on'); $('#drawer').setAttribute('aria-hidden','false');
}
function closeDrawer(){ $('#drawer').classList.remove('on'); $('#mask').classList.remove('on'); $('#drawer').setAttribute('aria-hidden','true'); }

// lib
function renderLibTable(){
  const q=state.libQ.trim().toLowerCase();
  const list=LIB.filter(x=>!q || (x.src+' '+x.url+' '+x.title+' '+(x.plat||'')).toLowerCase().includes(q));
  state.page.lib=Math.min(state.page.lib, Math.max(1,Math.ceil(list.length/state.libPageSize)));
  const st=(state.page.lib-1)*state.libPageSize, rows=list.slice(st, st+state.libPageSize);
  $('#libTable thead').innerHTML=`<tr><th>#</th><th>来源页面</th><th>来源域</th><th>标题</th><th>平台</th><th class="num">权重分</th><th class="num">链向站数</th><th>目标示例</th></tr>`;
  $('#libTable tbody').innerHTML=rows.length?rows.map((x,i)=>`<tr><td class="num empty">${st+i+1}</td><td><a href="${esc(x.url)}" target="_blank" rel="noopener nofollow">${esc(x.url.replace(/^https?:\/\//,'').slice(0,46))}${x.url.length>54?'…':''}</a></td><td>${esc(x.src)}</td><td><div class="sdesc" style="max-width:240px" title="${esc(x.title)}">${esc(x.title||'—')}</div></td><td class="empty" style="font-size:11px">${esc(x.plat||'—')}</td><td class="num">${x.ascore!=null?x.ascore:'—'}</td><td class="num">${x.nt!=null?x.nt:'—'}</td><td class="empty" style="font-size:11px">${(x.targets||[]).map(t=>esc(t.d)).join(', ')||'—'}</td></tr>`).join(''):`<tr><td colspan="8" class="empty" style="padding:26px;text-align:center">没有匹配的来源页</td></tr>`;
  $('#libCount').innerHTML=`原型展示 <b>${fmtInt(list.length)}</b> / 260 条示例（完整 ${fmtInt(LIB_TOTAL)} 页）`;
  pager($('#libPager'), list.length, state.page.lib, state.libPageSize, p=>{state.page.lib=p;renderLibTable();});
}
async function renderComp(domain){
  const d=(domain||'').trim().toLowerCase().replace(/^https?:\/\//,'').replace(/\/.*$/,'').replace(/^www\./,'');
  if(!d){ $('#compResult').innerHTML=''; return; }
  let rows = SHARD_CACHE[d];
  if(!rows && SHARD_MAP[d]!==undefined){
    const sh = SHARD_MAP[d];
    $('#compResult').innerHTML = '<div class="dnote">加载外链明细中…</div>';
    try{
      const r = await fetch('data/links/shards/shard-'+sh+'.json');
      const obj = await r.json();
      SHARD_CACHE[sh] = obj;
      rows = obj[d];
    }catch(e){ rows = null; }
  }
  if(rows){
    $('#compResult').innerHTML=`<div class="sum">找到 <b>${rows.length}</b> 条 dofollow 外链来源（按权重分排序；每域仅 top 100，不是全量）· <span class="empty">数据为 2026-08 快照</span></div><div class="tblwrap" style="max-height:360px"><table class="rt"><thead><tr><th>#</th><th>来源页</th><th>标题</th><th>锚文本</th><th>平台</th><th class="num">权重分</th><th class="num">首见</th></tr></thead><tbody>${rows.map((r,i)=>`<tr><td class="num empty">${i+1}</td><td><a href="${esc(r.u)}" target="_blank" rel="noopener nofollow">${esc(String(r.u||'').replace(/^https?:\/\//,'').slice(0,38))}</a></td><td><div class="sdesc" style="max-width:180px">${esc(r.s||'—')}</div></td><td class="empty">${esc(String(r.a||'—')).slice(0,26)}</td><td class="empty">${esc(Array.isArray(r.p)?r.p.join(','):(r.p||'—'))}</td><td class="num">${r.s2||'—'}</td><td class="num empty">${r.f?new Date(r.f*1000).toISOString().slice(0,10):'—'}</td></tr>`).join('')}</tbody></table></div>`;
  } else if(SHARD_MAP[d]!==undefined){
    $('#compResult').innerHTML=`<div class="dnote">该域在 2,257 个覆盖域中，但明细加载失败，请稍后重试。</div>`;
  } else {
    $('#compResult').innerHTML=`<div class="dnote">该域不在基线外链明细覆盖的 2,257 个域中（基线只覆盖了部分站点，且每域仅 top 100）。后续会用 OpenPageRank / Common Crawl / DataForSEO 按需补齐。</div>`;
  }
}

// CSV
function downloadCsv(filename, rows){
  const csv = rows.map(r=>r.map(v=>{ v=v==null?'':String(v); return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v; }).join(',')).join('\n');
  const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'});
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=filename; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
function exportRows(name, list, cols){
  const rows=[cols.map(c=>c[1])];
  list.forEach(x=>rows.push(cols.map(c=>c[0](x))));
  downloadCsv(name, rows);
}
const COLS = { d:x=>x.d, n:x=>x.n, c:x=>(x.c||[]).join('|'), f:x=>FREEL[x.f]||x.f||'', v:x=>x.v, m:x=>x.m, st:x=>x.st, b:x=>x.b, g:x=>x.g, r:x=>x.r, l:x=>x.l };
function bindToolbar(){
  $('#topFree').onchange=e=>{state.topFree=e.target.value;state.page.top=1;renderMain();};
  $('#topSort').onchange=e=>{state.topSort=e.target.value;state.page.top=1;renderMain();};
  $('#topCsv').onclick=()=>exportRows('出海雷达-总榜.csv', topList(), [[COLS.d,'domain'],[COLS.n,'name'],[COLS.c,'categories'],[COLS.f,'free'],[COLS.v,'visits'],[COLS.m,'mom'],[COLS.st,'sem_traffic'],[COLS.b,'backlinks'],[COLS.g,'global_rank'],[COLS.r,'registered']]);
  $('#minVis').onchange=e=>{state.minVis=+e.target.value;state.page.growth=1;renderMain();};
  $('#growthFree').onchange=e=>{state.growthFree=e.target.value;state.page.growth=1;renderMain();};
  $('#growthCsv').onclick=()=>exportRows('出海雷达-增长榜.csv', growthList(), [[COLS.d,'domain'],[COLS.n,'name'],[COLS.c,'categories'],[COLS.f,'free'],[COLS.v,'visits'],[COLS.m,'mom'],[COLS.st,'sem_traffic'],[COLS.g,'global_rank'],[COLS.r,'registered']]);
  $('#newDays').onchange=e=>{state.newDays=+e.target.value;state.page.new=1;renderMain();};
  $('#newFree').onchange=e=>{state.newFree=e.target.value;state.page.new=1;renderMain();};
  $('#newTraffic').onchange=e=>{state.newTraffic=e.target.checked;state.page.new=1;renderMain();};
  $('#newSort').onchange=e=>{state.newSort=e.target.value;state.page.new=1;renderMain();};
  $('#newCsv').onclick=()=>exportRows('出海雷达-新品雷达.csv', newList(), [[COLS.d,'domain'],[COLS.n,'name'],[COLS.c,'categories'],[COLS.f,'free'],[COLS.v,'visits'],[COLS.m,'mom'],[COLS.r,'registered'],[x=>daysFromSnapshot(x.r),'days_since_snapshot']]);
  $('#resetFilters').onclick=()=>{state.cat='';state.q='';$('#q').value='';state.topFree='';$('#topFree').value='';state.growthFree='';$('#growthFree').value='';state.newFree='';$('#newFree').value='';state.newTraffic=false;$('#newTraffic').checked=false;state.page={top:1,growth:1,new:1,lib:1};renderAll();};
}
function renderAll(){ renderTabs(); renderSidebar(); renderMain(); }

// init
renderHeaderStats();
bindToolbar();
$('#q').addEventListener('input',e=>{ const v=e.target.value; clearTimeout(window._qt); window._qt=setTimeout(()=>{ state.q=v; state.page={top:1,growth:1,new:1,lib:1}; renderAll(); },140); });
$('#libQ').addEventListener('input',e=>{ const v=e.target.value; clearTimeout(window._lqt); window._lqt=setTimeout(()=>{ state.libQ=v; state.page.lib=1; renderLibTable(); },140); });
$('#compForm').addEventListener('submit',e=>{ e.preventDefault(); renderComp($('#compDom').value); });
$('#libCsv').onclick=()=>exportRows('出海雷达-外链库示例.csv', LIB, [[x=>x.url,'source_url'],[x=>x.src,'source_domain'],[x=>x.title,'title'],[x=>x.plat,'platform'],[x=>x.ascore,'ascore'],[x=>x.nt,'target_count'],[x=>Array.isArray(x.targets)?x.targets.map(t=>t.d).join('|'):'','targets'],[x=>x.seen,'last_seen']]);
$('#mask').onclick=closeDrawer; $('#d-close').onclick=closeDrawer;
document.addEventListener('keydown',e=>{ if(e.key==='Escape'){closeDrawer(); $('#dataModal').classList.remove('on');} if(e.key==='/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault(); $('#q').focus();} });
$('#openData').onclick=$('#openData2').onclick=(e)=>{ if(e) e.preventDefault(); $('#dataModal').classList.add('on'); };
$('#closeData').onclick=()=>$('#dataModal').classList.remove('on');
$('#dataModal').onclick=e=>{ if(e.target===$('#dataModal')) $('#dataModal').classList.remove('on'); };
function renderSignals(){
  const el=$('#signalsBlock'); if(!el) return;
  const ns=(SIGNALS.new_sites||[]).slice(0,8), tr=(SIGNALS.trends||[]).slice(0,8), rr=(SIGNALS.rank_risers||[]).slice(0,8);
  if(!ns.length && !tr.length && !rr.length){ el.innerHTML=''; return; }
  let h='<div class="roadmap" style="margin-top:0;margin-bottom:12px"><h3>最新信号 <span class="empty" style="font-weight:400;font-size:11px">来自 L1/L2 刷新层（阶段 2 已接入的数据源）</span></h3><div class="plan-grid">';
  if(rr.length) h+='<div class="plan"><b>排名上升（Tranco 代理）</b>'+rr.map(x=>`<div>${esc(x.d)} <span class="mom up">+${x.delta}</span> <span class="empty">#${x.now}</span></div>`).join('')+'</div>';
  if(ns.length) h+='<div class="plan"><b>新站 / 新品发现</b>'+ns.map(x=>`<div><a href="${esc(x.url)}" target="_blank" rel="noopener nofollow">${esc(x.name).slice(0,36)}</a> <span class="empty">${esc(x.source)}</span></div>`).join('')+'</div>';
  if(tr.length) h+='<div class="plan"><b>Google Trends 热搜</b>'+tr.map(x=>`<div>${esc(x.title)} <span class="empty">${esc(x.traffic||'')}</span></div>`).join('')+'</div>';
  h+='</div><div class="hint" style="margin:8px 0 0">信号为阶段 2 刷新层自动采集，尚在原型阶段：尚未与站点主榜关联，后续将接入变化榜/新品雷达。</div></div>';
  el.innerHTML=h;
}
async function fetchJson(u, def){ try{ const r=await fetch(u); if(!r.ok) throw 0; return await r.json(); }catch(e){ return def; } }
async function boot(){
  const [meta, idx, lib, linkIdx, sig] = await Promise.all([
    fetchJson('data/meta.json', {}), fetchJson('data/sites.index.json', []),
    fetchJson('data/library.json', []), fetchJson('data/links/index.json', {}), fetchJson('data/signals.json', {})
  ]);
  META=meta||{}; DATA=idx||[]; LIB=lib||[]; SIGNALS=sig||{};
  SNAPSHOT=(META.snapshot_date)||'2026-09-28'; SNAPSHOT_MS=Date.parse(SNAPSHOT+'T00:00:00Z');
  LINK_INDEX=(linkIdx&&linkIdx.domains)||[]; SHARD_MAP=(linkIdx&&linkIdx.shard)||{};
  LIB_TOTAL=(META.counts&&META.counts.library_pages)||LIB.length; LINK_DOMAINS=LINK_INDEX.length||2257;
  computeDerived();
  renderHeaderStats(); renderSignals();
  await renderComp('chatgpt.com');
  const p=new URLSearchParams(location.search);
  if(p.get('view')&&TABS.some(t=>t[0]===p.get('view'))) state.view=p.get('view');
  if(p.get('cat')) state.cat=p.get('cat');
  if(p.get('q')){state.q=p.get('q'); $('#q').value=state.q;}
  if(p.get('days')) state.newDays=+p.get('days');
  if(p.get('modal')) $('#dataModal').classList.add('on');
  renderAll();
  if(p.get('open')) setTimeout(()=>openDrawer(p.get('open')),30);
}
boot();
