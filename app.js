
(function(){
  var arts = (window.KB_INDEX||[]);
  var byCat = {};
  arts.forEach(function(a){ byCat[a.c] = (byCat[a.c]||0)+1; });
  var state = { q:"", cat:"all", src:"all", sort:"new" };
  var $ = function(s){ return document.querySelector(s); };
  var cards = $("#cards"), count = $("#count"), q = $("#q"), sort = $("#sort");
  function esc(s){ return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];}); }
  function ts(d){ return Date.parse(d); }
  function render(){
    var toks = state.q.toLowerCase().split(/\s+/).filter(Boolean);
    var rows = arts.filter(function(a){
      if(state.cat !== "all" && a.c !== state.cat) return false;
      if(state.src !== "all" && (a.src||"hz") !== state.src) return false;
      if(!toks.length) return true;
      var hay = (a.t+" "+a.s+" "+(a.p||"")+" "+(a.g||"")+" "+(a.n||"")+" "+(a.sn||"")).toLowerCase();
      return toks.every(function(t){ return hay.indexOf(t) >= 0; });
    });
    rows.sort(function(x,y){ return state.sort === "new" ? ts(y.d)-ts(x.d) : ts(x.d)-ts(y.d); });
    count.textContent = rows.length ? ("共 " + rows.length + " 篇") : "没有匹配的文章";
    if(!rows.length){ cards.innerHTML = '<div class="empty">换个关键词试试，比如 stripe、外链、reddit、定价</div>'; return; }
    cards.innerHTML = rows.map(function(a){
      var tags = (a.g||"").split("|").filter(Boolean).slice(0,5).map(function(t){ return '<span class="tag">'+esc(t)+'</span>'; }).join("");
      return '<a class="card" href="article/'+a.i+'.html">'
        + '<div class="top"><span class="cat">'+esc(a.n)+'</span><span>'+esc(a.d)+' · '+esc(a.sn||'')+(a.ad?' · <span class="badge">公告/推广</span>':'')+(a.rm?' · <span class="badge">原文已下架</span>':'')+'</span></div>'
        + '<h3>'+esc(a.t)+'</h3>'
        + '<p>'+esc(a.s)+'</p>'
        + '<div class="tags">'+tags+'</div></a>';
    }).join("");
  }
  q.addEventListener("input", function(){ state.q = q.value.trim(); render(); });
  sort.addEventListener("change", function(){ state.sort = sort.value; render(); });
  document.querySelectorAll(".chip[data-cat]").forEach(function(ch){
    ch.addEventListener("click", function(){
      document.querySelectorAll(".chip[data-cat]").forEach(function(c){ c.classList.remove("on"); });
      ch.classList.add("on");
      state.cat = ch.getAttribute("data-cat");
      render();
    });
  });
  document.querySelectorAll(".chip[data-src]").forEach(function(ch){
    ch.addEventListener("click", function(){
      document.querySelectorAll(".chip[data-src]").forEach(function(c){ c.classList.remove("on"); });
      ch.classList.add("on");
      state.src = ch.getAttribute("data-src");
      render();
    });
  });
  var p = new URLSearchParams(location.search);
  if(p.get("cat")){
    var ch = document.querySelector('.chip[data-cat="'+p.get("cat")+'"]');
    if(ch) ch.click();
  }
  if(p.get("src")){
    var chs = document.querySelector('.chip[data-src="'+p.get("src")+'"]');
    if(chs) chs.click();
  }
  render();
})();
