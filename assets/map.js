/* Live wildlife map banner. Data: assets/data/*.json (rebuild with build_data.py), topped up live from iNaturalist.
   Network calls: api.inaturalist.org (sightings), server.arcgisonline.com (imagery, road and place names). No tracking, no storage. */
(function(){
'use strict';
var SHOT=document.documentElement.classList.contains('shot'), QS=location.search;
var $=function(s){return document.querySelector(s)}, $$=function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};
var fmt=function(n){return n.toLocaleString('en-SG')};
var ACRES=[103.7242237,1.3866050];                       // OpenStreetMap: ACRES Wildlife Rescue Centre, 91 Jalan Lekar
var INAT='https://api.inaturalist.org/v1/';
var API=INAT+'observations?place_id=6734&verifiable=true&taxon_id=1&per_page=200&order_by=id&order=asc';
var CLS={Mam:'mam',Ave:'ave',Rep:'rep',Amp:'rep'}, COL={mam:'#ffab1a',ave:'#6cc5ff',rep:'#f58fc4',bug:'#3ddbb0'};
var GROUP={Mam:'Mammal',Ave:'Bird',Rep:'Reptile',Amp:'Amphibian',Ins:'Insect',Ara:'Spider',Mol:'Mollusc',Act:'Fish',Ani:'Animal'};
var SECTOR={housing:'Housing',building:'Building',water:'Water and drainage',health:'Healthcare',road:'Road',school:'School',park:'Park',land:'Land works',rail:'Rail'};
var STAGE={now:'under way',soon:'at tender stage',later:'planned'};
var obs=[], seen={}, sites=[], hitCount=[], lastId=0, nextAt=0, map, ready=false, cur=[], shown=[], explore=false, spin=true;
var F={g:'all',win:7,ver:false,view:'meet'};
var SPEC=[], Q={p50:1,p90:20}, YEAR_USED=0;
// encounter tendency of a project: mammal, reptile and amphibian sightings within 500 m over the past year (build_tendency.py)
// weekly chance: share of weeks in which at least one mammal, reptile or amphibian is logged within 500 m (Poisson, from a year of records)
// s[7] is this week's scored forecast (assets/data/forecast.json, build_forecast.py); the yearly figure is only the fallback
var FC=null;
function chance(s){ return s[7]!=null? s[7] : 1-Math.exp(-(s[5]||0)/52); }
// three orders, the same everywhere: brief (80% and up), watch (45 to 80%), routine (under 45%)
function tend(s){ var c=chance(s); return c>=.8?3:(c>=.45?2:0); }
var TCOL=['#59616a','#59616a','#ffd166','#ff5a3c'], TLAB=['Low','Low','Medium','High'], ORD=[0,0,1,2], ONAME=['Low','Medium','High'], OCOL=['#c9d3cc','#ffd166','#ff5a3c'], OACT=['Carry on. Keep the hotline on the board.','Remind the supervisor on Monday.','Tell the crew what to do before work starts.'];
function showProj(){ return !beyond&&(!explore||(F.view!=='wild'&&F.view!=='next'&&F.view!=='sea'&&F.view!=='ally')); }
var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var phone=function(){return innerWidth<900}, beyond=false;
var NOW=function(){return SHOT? new Date('2026-11-30T17:05:00+08:00') : new Date();};
function parseT(t){ if(!t) return null; var d=new Date(t.length<=10? t+'T12:00:00+08:00' : t); return isNaN(d)?null:d; }
function ago(d){ var m=Math.round((NOW()-d)/60000); if(m<1)return 'just now'; if(m<60)return m+' min ago'; var h=Math.round(m/60); if(h<24)return h+' h ago'; var dd=Math.round(h/24); return dd+(dd===1?' day ago':' days ago'); }
function area(p){ if(!p) return 'Singapore'; var a=p.replace(/,?\s*(Singapore|SG)\b.*$/i,'').replace(/\s+\d{6}$/,'').trim(); return a||'Singapore'; }
function dist(ay,ax,by,bx){ return Math.hypot((ay-by)*110574,(ax-bx)*111320*0.99972); }
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function cls(o){return CLS[o.g]||'bug';}

/* ── spatial index of projects ── */
var CELL=0.005, grid={};
function nearSites(y,x,r){ var cy=Math.floor(y/CELL),cx=Math.floor(x/CELL),out=[];
  for(var dy=-1;dy<=1;dy++)for(var dx=-1;dx<=1;dx++){ var g=grid[(cy+dy)+'|'+(cx+dx)]; if(!g)continue;
    for(var i=0;i<g.length;i++){ var s=sites[g[i]]; if(dist(y,x,s[1],s[0])<=r) out.push(g[i]); } }
  return out; }
function square(lng,lat,half){ var dy=half/110574, dx=half/111320; return [[[lng-dx,lat-dy],[lng+dx,lat-dy],[lng+dx,lat+dy],[lng-dx,lat+dy],[lng-dx,lat-dy]]]; }

/* ── numbers for the banner (always the full week), then the map (filtered) ── */
function refresh(){
  var now=NOW(), week=now-7*864e5, day=now-864e5, near=0, near2=0, nDay=0, nVer=0, nWarm=0, nIns=0, species={};
  hitCount=new Uint16Array(sites.length);
  cur=obs.filter(function(o){return o.d && o.d>=week && o.d<=+now+36e5;});
  cur.forEach(function(o){ if(o.s) species[o.s]=1; if(o.d>=day) nDay++; if(o.q) nVer++; if(CLS[o.g]){ nWarm++; if(nearSites(o.y,o.x,200).length) near2++; } else if(o.g==='Ins') nIns++;
    var ns=nearSites(o.y,o.x,500); if(ns.length){ near++; ns.forEach(function(i){hitCount[i]++;}); } });
  var nHit=0; for(var i=0;i<hitCount.length;i++) if(hitCount[i]) nHit++;
  tween($('#bigN'),cur.length); tween($('#sVer'),nVer); tween($('#sDay'),nDay); tween($('#sSp'),Object.keys(species).length); var nHigh=sites.filter(function(s){return tend(s)>=2;}).length; tween($('#sSites'),nHigh);
  var rh=$('#repHigh'); if(rh){ rh.textContent=fmt(nHigh); }
  if(!YEAR_USED){ tw.sSites=0; $('#sSites').textContent='…'; if(rh) rh.textContent='…'; }   // ratings not built yet
  $('#sNear').textContent=fmt(near2);   // birds, reptiles, mammals and frogs within 200 m of a project
  var sw=$('#sWarm'); if(sw){ sw.textContent=fmt(nWarm); $('#sIns').textContent=cur.length? Math.round(100*nIns/cur.length)+'%':'0%'; }
  $('#nAll').textContent=fmt(cur.length);
  var rn=$('#repNear'); if(rn) rn.textContent=$('#sNear').textContent;
  ticker();
  var rank=function(o){var c=cls(o);return c==='mam'?0:c==='rep'?1:2;};
  cards=cur.filter(function(o){return o.ph&&o.d>=now-2*864e5;}).sort(function(a,b){return rank(a)-rank(b)||b.d-a.d;}).slice(0,24);
  draw();
}
function draw(){
  var now=RP?RP.t:NOW(), from=RP?RP.t0:now-F.win*864e5, feats=[], fresh=[], lit=RP?2.5*36e5:6*36e5;   // in a replay 'now' is the replay clock
  shown=cur.filter(function(o){return o.d>=from && o.d<=+now+(RP?0:36e5) && (F.g==='all'||cls(o)===F.g) && (!F.ver||o.q) && (!explore||F.view!=='ally'||F.who==null||whoHit(WHO[F.who],o));});
  var topIds={}; shown.filter(function(o){return F.g!=='all'||cls(o)!=='bug';}).sort(function(a,b){return b.d-a.d;}).slice(0,14).forEach(function(o){topIds[o.i]=1;});
  shown.forEach(function(o){ var c=cls(o), pr=c==='mam'?0:c==='rep'?1:c==='ave'?2:3;
    var f={type:'Feature',geometry:{type:'Point',coordinates:[o.x,o.y]},properties:{i:o.i,k:'ic-'+c,c:COL[c],w:pr<2?1:(pr===2?.8:.45),sk:pr*1e6+(now-o.d)/6e4,n:o.n,p:o.p||'',t:+o.d,g:o.g,q:o.q,top:topIds[o.i]?1:0}};
    feats.push(f); if(o.d>=now-lit) fresh.push(f); });
  if(!ready) return;
  map.getSource('obs').setData({type:'FeatureCollection',features:feats});
  map.getSource('fresh').setData({type:'FeatureCollection',features:fresh});
  if(RP) return;   // a replay only moves the sightings; the projects stay as they are
  map.getSource('proj').setData({type:'FeatureCollection',features:!showProj()?[]:sites.map(function(s,i){
    return {type:'Feature',geometry:{type:'Polygon',coordinates:square(s[0],s[1],phone()?120:70)},properties:{i:i,h:(18+(s[4]-5)*22)*[1,1,1.6,2.4][tend(s)],col:TCOL[tend(s)]}}; })});
  if(map.getSource('ord')) map.getSource('ord').setData({type:'FeatureCollection',features:sites.map(function(s,i){ if(s[3]!=='now') return null; var o=ORD[tend(s)]; return {type:'Feature',geometry:{type:'Point',coordinates:[s[0],s[1]]},properties:{i:i,t:o,on:(F.ord==null||F.ord===o)?1:0}}; }).filter(Boolean)});
  map.getSource('clash').setData({type:'FeatureCollection',features:sites.filter(function(s){return (s[5]||0)>0;}).map(function(s){return {type:'Feature',geometry:{type:'Point',coordinates:[s[0],s[1]]},properties:{w:chance(s)}};})});
  applyView();
  inView();
}
/* ── replay the week: the clock runs from seven days ago to now, and each sighting appears when it was logged ── */
var RP=null;
function rpFmt(t,o){ try{ return new Intl.DateTimeFormat('en-GB',Object.assign({timeZone:'Asia/Singapore'},o)).format(new Date(t)); }catch(e){ return ''; } }
function rpClock(){ if(!RP) return; var hr=+rpFmt(RP.t,{hour:'2-digit',hour12:false}), night=hr<7||hr>=19;
  $('#rpDay').textContent=rpFmt(RP.t,{weekday:'short',day:'numeric',month:'short'}); $('#rpTime').textContent=rpFmt(RP.t,{hour:'2-digit',minute:'2-digit',hour12:false});
  var s=$('#rpSun'); s.textContent=night?'Night':'Day'; s.className='rp-sun'+(night?' n':''); $('#rpN').textContent=fmt(shown.length); $('#rpFill').style.width=(100*(RP.t-RP.t0)/(RP.end-RP.t0)).toFixed(1)+'%'; }
function replayStop(){ if(!RP) return; RP=null; document.body.classList.remove('replay'); $('#xClock').hidden=true; var b=$('#xReplay'); b.setAttribute('aria-pressed','false'); b.textContent='▶ Replay the week'; draw(); }
function replayStart(){ if(!ready||RP||beyond) return; if(pop) pop.remove(); tourEnd(); if(!explore) enter(true);
  F.view='wild'; press('#fView','view','wild'); F.g='all'; var end=+NOW(), t0=end-7*864e5, all=cur.filter(function(o){return o.d>=t0&&o.d<=end;}).length;
  RP={t0:t0,t:t0,end:end,last:0}; document.body.classList.add('replay'); $('#xClock').hidden=false; $('#rpAll').textContent=fmt(all);
  var b=$('#xReplay'); b.setAttribute('aria-pressed','true'); b.textContent='■ Stop replay'; draw(); rpClock();
  var start=performance.now(), DUR=RM?4000:34000;
  (function step(ts){ if(!RP) return; var k=Math.min(1,Math.max(0,(ts-start)/DUR)); RP.t=t0+k*(end-t0);
    if(ts-RP.last>90||k===1){ RP.last=ts; draw(); rpClock(); }
    if(k<1) requestAnimationFrame(step); else setTimeout(replayStop,3000); })(start); }
var tw={};
function tween(el,to){ var id=el.id, from=tw[id]||0; tw[id]=to; if(SHOT||from===to){el.textContent=fmt(to);return;}
  var t0=performance.now(); (function step(t){ var k=Math.min(1,(t-t0)/1400), e=1-Math.pow(1-k,3); el.textContent=fmt(Math.round(from+(to-from)*e)); if(k<1)requestAnimationFrame(step); })(t0); }
function applyView(){ if(!ready) return; var v=beyond?'beyond':(explore?F.view:'home'), vis=function(id,on){ if(map.getLayer(id)) map.setLayoutProperty(id,'visibility',on?'visible':'none'); };
  vis('heat',v==='home'||v==='wild'); vis('glow',v==='home'||v==='wild'); vis('clash',v==='meet'); var nx=v==='next', by=v==='beyond', se=v==='sea'; vis('dots',v!=='sites'&&!nx&&!by&&!se); vis('icons',v!=='sites'&&!nx&&!by&&!se); vis('ring',v!=='sites'&&!nx&&!by&&!se); vis('sea-h',se); vis('sea',se); vis('seaw',se); vis('spot',!by); vis('forest',nx); vis('forest-l',nx); vis('rdr-h',nx); vis('rdr',nx);
  var od=v==='sites'; vis('proj',!od); vis('ord-h',od); vis('ord',od); vis('ord-ring',od); vis('ord-t',od); vis('coast-l',od); vis('spot',!by&&!od);
  if(!by&&map.getLayer('sat')){ map.setPaintProperty('sat','raster-brightness-max',od?.3:.56); map.setPaintProperty('sat','raster-saturation',od?-1:-.72); }
  $('#top').setAttribute('data-view',v); }
function placeNear(s){ var best=null, bd=900; cur.forEach(function(o){ if(!o.p||/^(Singapore|SG|Central|East|West|North|South|North[- ]?east|Central Region)$/i.test(area(o.p))) return; var d=dist(o.y,o.x,s[1],s[0]); if(d<bd){ bd=d; best=o; } }); return best?' near '+esc(area(best.p)):''; }
function topList(b){ var el=$('#xTop'); if(F.view==='ally'){ return allyList(el); } if(F.view==='next'){ return nextList(b,el); } if(F.view==='sea'){ return seaList(el); } if(F.view!=='meet'&&F.view!=='sites'){ el.innerHTML=''; return; }
  var c=[], out=[], od=F.view==='sites'; sites.forEach(function(s,i){ if(od? (s[3]==='now'&&(F.ord==null||ORD[tend(s)]===F.ord)&&b.contains([s[0],s[1]])) : ((s[5]||0)>0&&b.contains([s[0],s[1]]))) c.push(i); });
  c.sort(function(p,q){return (chance(sites[q])-chance(sites[p]))||(sites[q][5]-sites[p][5]);});
  for(var k=0;k<c.length&&out.length<5;k++){ var s=sites[c[k]]; if(out.some(function(o){return dist(s[1],s[0],sites[o][1],sites[o][0])<600;})) continue; out.push(c[k]); }
  el.innerHTML=out.length?'<b class="th">'+(od&&F.ord!=null?ONAME[F.ord]+' chance, in view':'Highest chance in view')+'</b>'+out.map(function(ix,r){ var s=sites[ix], names=(s[6]||[]).slice(0,2).map(function(k){return SPEC[k];}).filter(Boolean);
    return '<button data-i="'+ix+'"><span class="rk">'+(r+1)+'</span><span><b>'+Math.round(chance(s)*100)+(FC?'% this week':'% of weeks')+'</b> · '+(SECTOR[s[2]]||'Building')+' project'+placeNear(s)+'<small>'+fmt(s[5])+' sightings a year'+(names.length?' · '+names.map(esc).join(', '):'')+'</small></span></button>'; }).join('')
    :'<b class="th">'+(YEAR_USED?'No rated projects in view':'Site ratings are still being built')+'</b>';
}
function inView(){
  if(!ready||!explore) return; var b=map.getBounds(), sp={}, n=0, np=0, nh=0;
  shown.forEach(function(o){ if(b.contains([o.x,o.y])){ n++; sp[o.n]=1; } });
  var no=[0,0,0]; sites.forEach(function(s){ if(b.contains([s[0],s[1]])){ np++; if(tend(s)>=2) nh++; if(s[3]==='now') no[ORD[tend(s)]]++; } });
  var KEY='<span class="key"><span><i style="background:#ff5a3c"></i>High</span><span><i style="background:#ffd166"></i>Medium</span><span><i style="background:#59616a"></i>Low</span></span>';
  var T={meet:'<b>Where wildlife and building sites meet.</b> The brighter the glow, the more animals are logged right beside a project.<small><b>'+fmt(nh)+'</b> of '+fmt(np)+' projects in view have a medium or high chance of wildlife this week. Each tile shows its chance:</small>'+KEY,
    wild:'<b>'+fmt(n)+'</b> animal sightings · <b>'+fmt(Object.keys(sp).length)+'</b> species in view.<small>Logged by the public in the last 7 days. Pick a group above, or click any animal.</small>',
    sites:'<b>This week’s forecast.</b> The chance that each project under way meets wildlife'+(FC?', '+FC.w:'')+'.<span class="ordb">'+[2,1,0].map(function(k){ return '<button type="button" data-ord="'+k+'" aria-pressed="'+(F.ord===k)+'" style="--c:'+OCOL[k]+'"><i class="o'+k+'"></i>'+ONAME[k]+'<b>'+fmt(no[k])+'</b></button>'; }).join('')+'</span><small>'+(F.ord==null?'Tap a level to show only those sites. Tap a site for its forecast.':OACT[F.ord])+' <a href="#forecast">How the forecast scores ›</a></small>'};
  T.ally='<b>Who else works for the wild.</b> ACRES and fourteen others that NParks and ACRES themselves name.<small>Four have a door: they are the pins. The rest work on an animal: tap one and the map shows where it was logged this week.</small>';
  T.next=nextText(b);
  T.sea='<b>The sea.</b> Sea animals logged in Singapore’s waters, with the marine works beside them.<small>Three years of public records, not the last 7 days. Orange: otters and turtles. Blue: fish. Green: crabs, clams and corals. White rings: marine works. Click a dot or a ring.</small>';
  $('#inview').innerHTML=T[F.view]; topList(b);
}

/* ── ticker + latest card ── */
function ticker(){
  var pick=cur.filter(function(o){return cls(o)!=='bug';}).sort(function(a,b){return b.d-a.d;}).slice(0,26);
  var h=pick.map(function(o){return '<span><i style="background:'+COL[cls(o)]+'"></i>'+ago(o.d)+' · <b>'+esc(o.n)+'</b> · '+esc(area(o.p))+'</span>';}).join('');
  $('#ticker').innerHTML=h+h;
}
var cards=[], ci=0, cardNow=null;
function card(){   // a stack of three: the newest in front, the older two pushed back and fading
  if(!cards.length) return; var o=cards[ci%cards.length]; ci++;
  if(cardNow&&cards.length>1&&o.i===cardNow.i){ o=cards[ci%cards.length]; ci++; }   // never the same sighting twice in a row
  cardNow=o;
  var st=$('#card'), el=document.createElement('button'); el.type='button'; el.className='wm-card in'; el.title='Show this sighting on the map'; el.dataset.p=0;
  el.innerHTML='<div class="im" style="background-image:url('+esc(o.ph[0])+')"></div><div class="tx"><small>'+esc((GROUP[o.g]||'Animal')+' · '+ago(o.d))+'</small><b>'+esc(o.n)+'</b><span>'+esc(area(o.p))+'</span><em>'+esc('Photo '+o.ph[1].replace('some rights reserved ','')+' · iNaturalist')+'</em></div>';
  Array.prototype.slice.call(st.querySelectorAll('.wm-card')).forEach(function(c){ var k=(+c.dataset.p||0)+1; c.dataset.p=k; c.tabIndex=-1; c.setAttribute('aria-hidden','true');
    if(k>2){ c.classList.add('gone'); setTimeout(function(){ if(c.parentNode) c.parentNode.removeChild(c); },1300); } });
  st.appendChild(el); setTimeout(function(){ el.classList.remove('in'); },50);
  if(ready) map.getSource('spot').setData({type:'FeatureCollection',features:[{type:'Feature',geometry:{type:'Point',coordinates:[o.x,o.y]},properties:{}}]});
}
$('#card').addEventListener('click',function(){ if(!cardNow||!ready) return; if(!explore) enter(true); map.jumpTo({zoom:Math.max(map.getZoom(),14.6)}); popObs({i:cardNow.i,n:cardNow.n,p:cardNow.p,t:+cardNow.d,g:cardNow.g,q:cardNow.q},[cardNow.x,cardNow.y]); });

/* ── data in ── */
function add(rows){ rows.forEach(function(r){ if(seen[r[0]]) return; seen[r[0]]=1;
  obs.push({i:r[0],x:r[1],y:r[2],g:r[3],n:r[4],d:parseT(r[5]),p:r[6],q:r[7]?1:0,ph:r[8]||null,s:r[9]||0}); if(r[0]>lastId) lastId=r[0]; }); }
function fromApi(o){ if(!o.location||o.obscured||!o.license_code) return null; if(/domestic/i.test((o.taxon||{}).preferred_common_name||'')) return null;   // pets logged as if wild
  var t=o.taxon||{}, sp=(t.rank_level!=null&&t.rank_level<=10)?(t.min_species_taxon_id||+String(t.min_species_ancestry||t.id||0).split(',').pop()||0):0, ll=o.location.split(','), ph=null, p=(o.photos||[])[0];
  if(p&&p.license_code&&p.url) ph=[p.url.replace('square','small'),p.attribution||''];
  return [o.id,+(+ll[1]).toFixed(5),+(+ll[0]).toFixed(5),(t.iconic_taxon_name||'Animalia').slice(0,3),t.preferred_common_name||t.name||'Unidentified',o.time_observed_at||o.observed_on,(o.place_guess||'').slice(0,60),o.quality_grade==='research'?1:0,ph||0,sp]; }
function clock(d){ try{ return new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false,timeZone:'Asia/Singapore'}).format(d);}catch(e){return d.toTimeString().slice(0,8);} }
function poll(){
  nextAt=Date.now()+5*60000; $('#chk').textContent=clock(NOW()).slice(0,5);
  if(SHOT) return; var page=0;
  (function next(){ if(page++>=4) return refresh();
    fetch(API+'&id_above='+lastId,{headers:{Accept:'application/json'}}).then(function(r){return r.json();}).then(function(j){
      var rows=(j.results||[]); rows.forEach(function(o){ if(o.id>lastId) lastId=o.id; var r=fromApi(o); if(r) add([r]); });
      if(rows.length===200) setTimeout(next,1200); else refresh();
    }).catch(function(){ refresh(); });
  })();
}
setInterval(function(){ $('#mSgt').textContent=clock(NOW()); var s=Math.max(0,Math.round((nextAt-Date.now())/1000)); $('#nxt').textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0'); if(s===0&&!SHOT) poll(); },1000);
$('#mSgt').textContent=clock(NOW());

/* ── the map ── */
var PAD0={left:0,top:0,right:0,bottom:0};
var HOME=function(){return phone()?{center:[103.82,1.34],zoom:9.6,pitch:46,bearing:-12,padding:{left:0,top:150,right:0,bottom:0}}:(function(){ var left=Math.round(Math.min(680,innerWidth*.44)), room=Math.max(420,innerWidth-left);   // the island fills the space right of the headline
    return {center:[103.83,1.345],zoom:Math.max(10.3,Math.min(11.9,Math.log2(2.5*room))),pitch:57,bearing:-12,padding:{left:left,top:90,right:0,bottom:0}}; })();};
map=new maplibregl.Map(Object.assign({container:'map',pixelRatio:Math.min(window.devicePixelRatio||1,innerWidth<900?1.5:2),attributionControl:false,preserveDrawingBuffer:SHOT,fadeDuration:SHOT?0:300,maxPitch:75,minZoom:9,maxZoom:17.5,maxBounds:[[103.2,0.95],[104.5,1.7]],
  style:{version:8,sources:{sat:{type:'raster',tiles:['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],tileSize:256,maxzoom:18},road:{type:'raster',tiles:['https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}'],tileSize:256,maxzoom:18},place:{type:'raster',tiles:['https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}'],tileSize:256,maxzoom:18}},
    layers:[{id:'bg',type:'background',paint:{'background-color':'#05090a'}},{id:'sat',type:'raster',source:'sat',paint:{'raster-brightness-max':.56,'raster-saturation':-.72,'raster-contrast':.16}},{id:'road',type:'raster',source:'road',minzoom:12.5,paint:{'raster-opacity':.75}},{id:'place',type:'raster',source:'place',minzoom:10.4,paint:{'raster-opacity':.92}}]}},HOME()));
map.jumpTo(HOME());
new maplibregl.Marker({element:$('#xGoWrap'),anchor:'center'}).setLngLat([103.795,1.372]).addTo(map);   // the call to action sits in the middle of the island   // padding keeps the island clear of the headline panel
map.scrollZoom.disable();
map.addControl(new maplibregl.NavigationControl({visualizePitch:true}),'top-right');
function badge(c,cb){ var g=document.getElementById('g-'+c).outerHTML.replace(/ id="[^"]*"/,'');
  var svg='<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72" viewBox="0 0 72 72"><circle cx="36" cy="36" r="35.5" fill="#05090a" fill-opacity=".55"/><circle cx="36" cy="36" r="30" fill="'+COL[c]+'" stroke="#ffffff" stroke-width="4.5"/><g transform="translate(15.6 15.6) scale(1.7)">'+g+'</g></svg>';
  var im=new Image(72,72); im.onload=function(){ if(!map.hasImage('ic-'+c)) map.addImage('ic-'+c,im,{pixelRatio:2}); cb(); }; im.onerror=cb; im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg); }
map.on('style.load',function(){
  var FC={type:'FeatureCollection',features:[]};
  ['obs','fresh','proj','spot','clash'].forEach(function(s){map.addSource(s,{type:'geojson',data:FC});});
  try{map.setLight({anchor:'map',position:[1.5,200,40],intensity:.5,color:'#ffffff'});}catch(e){}
  map.addLayer({id:'heat',type:'heatmap',source:'obs',maxzoom:14,paint:{'heatmap-weight':['get','w'],'heatmap-intensity':['interpolate',['linear'],['zoom'],9,.55,13,1.6],'heatmap-radius':['interpolate',['linear'],['zoom'],9,11,11,22,13,40],'heatmap-opacity':['interpolate',['linear'],['zoom'],11.5,.78,14,0],
    'heatmap-color':['interpolate',['linear'],['heatmap-density'],0,'rgba(255,96,48,0)',.18,'rgba(255,96,48,.34)',.45,'rgba(255,150,50,.62)',.75,'rgba(255,205,96,.84)',1,'rgba(255,248,222,.97)']}});
  // 'where they meet': building projects weighted by the wildlife logged beside them
  map.addLayer({id:'clash',type:'heatmap',source:'clash',maxzoom:15,layout:{visibility:'none'},paint:{'heatmap-weight':['get','w'],'heatmap-intensity':['interpolate',['linear'],['zoom'],9,.45,13,1.3],'heatmap-radius':['interpolate',['linear'],['zoom'],9,12,11,24,13,46],'heatmap-opacity':.82,
    'heatmap-color':['interpolate',['linear'],['heatmap-density'],0,'rgba(255,45,85,0)',.15,'rgba(190,30,70,.42)',.4,'rgba(255,69,58,.72)',.7,'rgba(255,170,60,.9)',1,'rgba(255,250,220,.98)']}});
  map.addLayer({id:'proj',type:'fill-extrusion',source:'proj',paint:{'fill-extrusion-color':['get','col'],'fill-extrusion-height':['get','h'],'fill-extrusion-base':0,'fill-extrusion-vertical-gradient':true,'fill-extrusion-opacity':.78}});
  map.addLayer({id:'glow',type:'circle',source:'obs',paint:{'circle-pitch-alignment':'map','circle-color':['get','c'],'circle-blur':1,'circle-opacity':['interpolate',['linear'],['zoom'],11,0,12.5,.3],'circle-radius':['interpolate',['linear'],['zoom'],9,5,11,10,13,20]}});
  map.addLayer({id:'dots',type:'circle',source:'obs',paint:{'circle-color':['get','c'],'circle-opacity':['interpolate',['linear'],['zoom'],10.5,.35,12,.9],'circle-radius':['interpolate',['linear'],['zoom'],9,1.2,12,2.6,15,4],'circle-stroke-color':'rgba(5,9,10,.85)','circle-stroke-width':1}});
  map.addLayer({id:'ring',type:'circle',source:'fresh',paint:{'circle-color':'rgba(0,0,0,0)','circle-stroke-color':['get','c'],'circle-stroke-width':1.6,'circle-radius':SHOT?18:8,'circle-stroke-opacity':SHOT?.5:.9}});
  map.addLayer({id:'spot',type:'circle',source:'spot',paint:{'circle-color':'rgba(255,255,255,.14)','circle-stroke-color':'#fff','circle-stroke-width':2,'circle-radius':22}});
  /* this week's orders: the glowing coastline and the three glyphs of the 'sites' view */
  map.addSource('ord',{type:'geojson',data:FC}); map.addSource('coast',{type:'geojson',data:FC});
  map.addLayer({id:'coast-l',type:'line',source:'coast',layout:{visibility:'none','line-join':'round'},paint:{'line-color':'#9be8a4','line-width':1.6,'line-opacity':.85,'line-blur':.6}});
  var ON=['get','on'], DIM=function(v,d){ return ['case',['==',ON,1],v,d]; };
  map.addLayer({id:'ord-h',type:'circle',source:'ord',filter:['==',['get','t'],2],layout:{visibility:'none'},paint:{'circle-color':'rgba(0,0,0,0)','circle-radius':10,'circle-stroke-color':'#ff5a3c','circle-stroke-width':1.2,'circle-stroke-opacity':0}});
  map.addLayer({id:'ord',type:'circle',source:'ord',filter:['<',['get','t'],2],layout:{visibility:'none'},paint:{'circle-radius':['interpolate',['linear'],['zoom'],10,['match',['get','t'],1,3.6,1.6],15,['match',['get','t'],1,7,3.6]],
    'circle-color':['match',['get','t'],1,'rgba(255,209,102,.16)','#c9d3cc'],'circle-stroke-color':['match',['get','t'],1,'#ffd166','#0b0f0d'],'circle-stroke-width':['match',['get','t'],1,1.6,.6],'circle-opacity':DIM(1,.15),'circle-stroke-opacity':DIM(1,.15)}});
  map.addLayer({id:'ord-ring',type:'circle',source:'ord',filter:['==',['get','t'],2],layout:{visibility:'none'},paint:{'circle-radius':['interpolate',['linear'],['zoom'],10,7.5,15,13],'circle-color':'rgba(255,90,60,.14)','circle-stroke-color':'#ff5a3c','circle-stroke-width':1.4,'circle-opacity':DIM(1,.2),'circle-stroke-opacity':DIM(1,.2)}});
  map.addLayer({id:'ord-t',type:'circle',source:'ord',filter:['==',['get','t'],2],layout:{visibility:'none'},paint:{'circle-radius':['interpolate',['linear'],['zoom'],10,2.6,15,4.6],'circle-color':'#ff5a3c','circle-stroke-color':'#fff','circle-stroke-width':1,'circle-opacity':DIM(1,.25),'circle-stroke-opacity':DIM(.9,.2)}});
  fetch('assets/data/coast.json').then(function(r){return r.json();}).then(function(c){ map.getSource('coast').setData({type:'FeatureCollection',features:c.rings.map(function(r){return {type:'Feature',geometry:{type:'LineString',coordinates:r},properties:{}};})}); }).catch(function(){});
  var left=4; ['mam','ave','rep','bug'].forEach(function(c){ badge(c,function(){ if(--left) return;
    map.addLayer({id:'icons',type:'symbol',source:'obs',filter:['any',['==',['get','top'],1],['>=',['zoom'],12]],layout:{'icon-image':['get','k'],'icon-size':['interpolate',['linear'],['zoom'],9,.62,12,.7,15,.95],'icon-padding':['interpolate',['linear'],['zoom'],12,14,15,3],'symbol-sort-key':['get','sk'],'icon-allow-overlap':false}},'ring'); applyView(); }); });
  var el=document.createElement('div'); el.className='pin'; el.innerHTML='<div class="lab">ACRES Wildlife Rescue Centre<small>91 Jalan Lekar · where they are taken</small></div><div class="stem"></div><div class="dot"></div>';
  new maplibregl.Marker({element:el,anchor:'bottom'}).setLngLat(ACRES).addTo(map);
  ALLY.forEach(function(a){ if(a.own) return; var e=document.createElement('button'); e.type='button'; e.className='pin ally'; e.setAttribute('aria-label',a.n+', '+a.a);
    e.innerHTML='<div class="lab">'+a.s+'</div><div class="stem"></div><div class="dot"></div>'; e.addEventListener('click',function(ev){ ev.stopPropagation(); showAlly(a.k); });
    new maplibregl.Marker({element:e,anchor:'bottom'}).setLngLat(a.ll).addTo(map); });
  window.BEV_SITE=function(i){ if(!ready||!sites[i]) return; if(beyond) leaveBeyond(true); $('#top').scrollIntoView({behavior:RM?'auto':'smooth'}); if(explore&&F.view!=='meet'&&F.view!=='sites'){ var vb=$('[data-view=meet]'); if(vb) vb.click(); } popProj(i); if(!SHOT) map.easeTo({center:[sites[i][0],sites[i][1]],zoom:Math.max(map.getZoom(),13.2),offset:[0,phone()?40:150],duration:900}); };
  window.BEV_VIEW=function(v,ord,ll){ if(!ready) return; if(beyond) leaveBeyond(true); $('#top').scrollIntoView({behavior:RM?'auto':'smooth'}); if(!explore) enter(true); if(pop) pop.remove(); if(v==='next') loadRadar();
    F.view=v; F.ord=(ord==null?null:ord); F.who=null; press('#fView','view',v); draw(); map.easeTo(ll?{center:ll,zoom:13.4,duration:1100}:{center:[103.82,1.352],zoom:phone()?10.2:11.2,duration:1100}); setTimeout(inView,1200); inView(); };
  $('#xTop').addEventListener('click',function(e){ var w=e.target.closest('button[data-who]'), a=e.target.closest('button[data-ally]'); if(a){ showAlly(a.getAttribute('data-ally')); return; } if(!w) return; var k=+w.getAttribute('data-who'); F.who=(F.who===k?null:k); if(pop) pop.remove(); draw(); inView(); });
  $('#inview').addEventListener('click',function(e){ var b=e.target.closest('[data-ord]'); if(!b) return; var k=+b.getAttribute('data-ord'); F.ord=(F.ord===k?null:k); draw(); inView(); });
  window.BEV_GOTO=function(ll){ if(!ready) return; if(beyond) leaveBeyond(true); $('#top').scrollIntoView({behavior:RM?'auto':'smooth'}); if(!explore) enter(true); if(pop) pop.remove(); map.easeTo({center:ll,zoom:13.4,pitch:50,duration:1100}); };
  $$('[data-ally]').forEach(function(b){ b.addEventListener('click',function(){ $('#top').scrollIntoView({behavior:RM?'auto':'smooth'}); showAlly(b.getAttribute('data-ally')); }); });
  ready=true; draw(); card();
  if(!SHOT){
    var t0=performance.now();
    /* the map only works when somebody can see it: off screen or in a background tab, both loops idle and the map stops redrawing */
    var seen=true, lastP=0, lastD=0; if('IntersectionObserver' in window) new IntersectionObserver(function(es){ seen=es[es.length-1].isIntersecting; },{threshold:0}).observe($('#top'));
    (function pulse(t){ requestAnimationFrame(pulse); if(!seen||document.hidden||t-lastP<66) return; lastP=t;   // about 15 updates a second is plenty for a ring
      var k=((t-t0)%2200)/2200; var ringOn=explore?(F.view!=='sites'&&F.view!=='next'&&F.view!=='sea'):true;
      if(ringOn){ map.setPaintProperty('ring','circle-radius',8+k*18); map.setPaintProperty('ring','circle-stroke-opacity',.9*(1-k)); }
      if(explore&&F.view==='sites'&&map.getLayer('ord-h')){ var e=1-Math.pow(1-k,3); map.setPaintProperty('ord-h','circle-radius',9+e*20); map.setPaintProperty('ord-h','circle-stroke-opacity',['*',.75*(1-e),['get','on']]); } })(t0);
    ['mousedown','touchstart','wheel'].forEach(function(e){map.getCanvas().addEventListener(e,function(){spin=false;},{passive:true});});
    (function drift(t){ requestAnimationFrame(drift); t=t||performance.now(); var dt=t-lastD; if(dt<33) return; lastD=t;   // about 30 steps a second, same turning speed as before
      if(spin&&!RM&&!explore&&!document.hidden&&seen) map.setBearing(map.getBearing()+.00072*Math.min(dt,100)); })();
    setInterval(function(){ if(!pop||!pop.isOpen()) card(); },5200);
  }
  if(/[?&]explore/.test(QS)) enter(true);
  var at=(QS.match(/[?&]at=([\d.,]+)/)||[])[1]; if(at){ at=at.split(','); map.jumpTo({center:[+at[0],+at[1]],zoom:+at[2],pitch:52,bearing:-10}); }
});
map.on('moveend',inView);
var rz; window.addEventListener('resize',function(){ clearTimeout(rz); rz=setTimeout(function(){ if(!explore&&ready){ map.resize(); map.jumpTo(HOME()); } },250); });

/* ── click: a sighting or a project ── */
var pop=null;
function show(ll,html){ if(pop) pop.remove(); if(!explore) enter(true); if(!SHOT) map.easeTo({center:ll,offset:[0,phone()?40:150],duration:600}); pop=new maplibregl.Popup({offset:18,maxWidth:'290px',closeOnMove:false}).setLngLat(ll).setHTML(html).addTo(map); return pop; }
/* ── what ACRES rescued in FY2024-25 (the species lists in its annual report), used on every sighting card ── */
var ACRES_BIRDS='|asianglossystarling|asiankoel|bandedwoodpecker|blackbittern|blacknapedoriole|blacknapedtern|bluecrownedhangingparrot|bluetailedbeeeater|bluethroatedbeeeater|bluewingedpitta|brahminykite|brownboobook|brownshrike|buffyfishowl|changeablehawkeagle|chestnutwingedcuckoo|cinnamonbittern|collaredkingfisher|commonflameback|commonhillmyna|commonmyna|commonswift|coppersmithbarbet|crestedgoshawk|crestedserpenteagle|emeralddove|eurasiantreesparrow|feralpigeon|greynightjar|hoodedpitta|housecrow|houseswift|indiancuckoo|jambufruitdove|japanesesparrowhawk|javanmunia|javanmyna|kingquail|lacedwoodpecker|largehawkcuckoo|largetailednightjar|lessergreenleafbird|littleegret|longtailednightjar|longtailedparakeet|longtailedshrike|malayanpiedfantail|olivebackedsunbird|olivewingedbulbul|orientaldollarbird|orientaldwarfkingfisher|orientalmagpierobin|orientalpiedhornbill|orientalscopsowl|orientalwhiteeye|peregrinefalcon|piedimperialpigeon|piedtriller|pinkneckedgreenpigeon|redleggedcrake|redwattledlapwing|rockpigeon|ruddykingfisher|rufouswoodpecker|rustybreastedcuckoo|scalybreastedmunia|siberianbluerobin|siberianthrush|sootyheadedbulbul|spotteddove|spottedwoodowl|striatedheron|sundapygmywoodpecker|sundascopsowl|swinhoeswhiteeye|thickbilledgreenpigeon|tigershrike|watercock|whitebelliedseaeagle|whitebreastedwaterhen|whitethroatedkingfisher|yellowbittern|yellowrumpedflycatcher|yellowventedbulbul|zebradove|';
var ACRES_BIRD_KINDS=/junglefowl|egret|heron|cuckoo|munia|nightjar|sparrowhawk/i;
var ACRES_OTHERS=/bronzeback|clouded monitor|water monitor|kukri|spitting cobra|king cobra|hawksbill|rat ?snake|coral ?snake|malayan racer|whip ?snake|paradise (tree|flying) ?snake|twin-barred|reticulated python|sunbeam ?snake|pit ?viper|wolf ?snake|house bat|pipistrelle|fruit bat|palm civet|treeshrew|mouse[- ]?deer|macaque|plantain squirrel|colugo|pangolin/i;
var ACRES_GLUE=/myna|pigeon|house crow|tree sparrow|spotted dove|zebra dove|sunbird|kingfisher|magpie.robin|palm civet|squirrel|treeshrew|wolf ?snake|reticulated python|water monitor|paradise (tree|flying) ?snake/i;
function onAcresList(name){ var n=String(name||''); return ACRES_OTHERS.test(n)||ACRES_BIRD_KINDS.test(n)||ACRES_BIRDS.indexOf('|'+n.toLowerCase().replace(/[^a-z]/g,'')+'|')>=0; }
var SIGNS={
  mam:['it is hurt or limping, stuck, lying in the open by day and not moving off, or a young one has been alone for hours.','it is moving normally and has a way out.'],
  ave:['it is on the ground and cannot fly, a wing droops, or it is stuck in netting or on a glue trap.','it is a feathered young bird hopping and calling. Its parents are usually close.'],
  rep:['it is hurt, stuck in netting, a pit, a drain or a glue trap, or it does not move off when work comes near.','it is basking or passing through. Give it room and time.']
};
function siteBlock(p){ var c=CLS[p.g]||'bug';
  if(c==='bug') return '<div class="site"><small>If it turns up on your site</small><span>Not something ACRES is called for. Enjoy it and leave it be.</span></div>';
  var on=onAcresList(p.n);
  return '<div class="site"><small>If it turns up on your site</small>'+
    '<span class="ok'+(on?'':' no')+'">'+(on?'✓ On ACRES\' rescue list, FY2024-25':'Not named on ACRES\' latest rescue list')+'</span>'+
    '<span><strong>It needs help if</strong> '+SIGNS[c][0]+'</span><span><strong>Leave it be if</strong> '+SIGNS[c][1]+'</span>'+
    (ACRES_GLUE.test(p.n)?'<span>ACRES freed this kind of animal from glue traps in 2024.</span>':'')+
    (on?'':'<span>ACRES still takes calls for any wild animal in real distress.</span>')+'</div>';
}
/* ── who else works for wildlife. Names, members and addresses as NParks, ACRES and each body publish them (read 2 Dec 2026).
   A pin only where the body publishes an address the public can find. Working groups have no building, so they sit on the animal. ── */
var WG_LIST='https://avs.nparks.gov.sg/outreach/resources/wildlife-working-groups/', NAT_COMM='https://biodiversitysg.nparks.gov.sg/community-in-nature/sg-nature-community/';
var ALLY=[
  {k:'acres',own:1,ll:ACRES,s:'ACRES',n:'ACRES Wildlife Rescue Centre',a:'91 Jalan Lekar',d:'Where rescued wild animals are taken. Rescue hotline 9783 7782, 7am to 1am.',u:'https://acres.org.sg/',ul:'acres.org.sg'},
  {k:'nparks',ll:[103.8179136,1.3085088],s:'NParks',n:'National Parks Board',a:'Headquarters, 1 Cluny Road, Singapore Botanic Gardens',d:'The government agency for wildlife, through its Animal & Veterinary Service, which lists eight wildlife working groups it works with. Animal Response Centre: 1800-476-1600, 24 hours.',u:WG_LIST,ul:'NParks’ list of working groups'},
  {k:'mandai',ll:[103.7940374,1.4037076],s:'Mandai',n:'Mandai Wildlife Group · Mandai Nature',a:'Mandai Wildlife Reserve, 80 Mandai Lake Road',d:'Mandai Nature is on the core committee of Our Wild Neighbours with ACRES, NParks and the Otter Working Group. Mandai Wildlife Group is a member of the Otter Working Group.',u:'https://www.mandainature.org/en/home.html',ul:'mandainature.org'},
  {k:'nss',ll:[103.8853396,1.3134972],s:'Nature Society',n:'Nature Society (Singapore)',a:'510 Geylang Road, The Sunflower',d:'Co-chairs the Straw-headed Bulbul Working Group with NParks.',u:'https://www.nss.org.sg/',ul:'nss.org.sg'}
];
var WHO=[
  [/otter/i,0,'Otter Working Group','NParks, NUS, ACRES, PAssion Wave, PUB, Mandai Wildlife Group and members of the public.',NAT_COMM],
  [/pangolin/i,0,'Singapore Pangolin Working Group','On NParks’ list of wildlife working groups.',WG_LIST],
  [/civet/i,0,'Civet Working Group','On NParks’ list of wildlife working groups.',WG_LIST],
  [/macaque/i,0,'Long-tailed Macaque Working Group','On NParks’ list of wildlife working groups.',WG_LIST],
  [/langur|surili/i,0,'Raffles’ Banded Langur Working Group','On NParks’ list of wildlife working groups.',WG_LIST],
  [/straw-headed bulbul/i,0,'Straw-headed Bulbul Working Group','Formed in 2021, co-chaired by NParks and Nature Society (Singapore).','https://www.nparks.gov.sg/nature/community-in-nature/straw-headed-bulbul-working-group'],
  [0,{Rep:1},'Reptile Working Group','On NParks’ list of wildlife working groups.',WG_LIST],
  [0,{Rep:1,Amp:1},'Herpetological Society of Singapore','Enthusiasts who build public respect for Singapore’s reptiles and amphibians.','https://herpsocsg.com/']
];
function whoHit(w,o){ return w[0]? w[0].test(o.n) : !!w[1][o.g]; }
var WHO2=[['Roadkill Working Group','Animals killed on roads. On NParks’ list of wildlife working groups.',WG_LIST],['Our Wild Neighbours','Living beside wildlife. Core committee: Mandai Nature, ACRES, NParks and the Otter Working Group.','https://www.ourwildneighbours.sg/'],['Jane Goodall Institute (Singapore)','The local chapter of the organisation founded by Dr Jane Goodall.','https://janegoodall.org.sg/']];
function allyList(el){ var from=NOW()-F.win*864e5, wk=cur.filter(function(o){return o.d>=from;});
  el.innerHTML='<b class="th">With a door · tap to fly there</b><span class="allyp">'+ALLY.map(function(a){return '<button type="button" data-ally="'+a.k+'">'+a.s+'</button>';}).join('')+'</span>'+
    '<b class="th">On an animal · tap to see it on the map</b>'+WHO.map(function(w,i){ var n=wk.filter(function(o){return whoHit(w,o);}).length, on=F.who===i;
      return '<button type="button" data-who="'+i+'" aria-pressed="'+on+'"><span class="rk n">'+fmt(n)+'</span><span><b>'+w[2]+'</b><small>'+w[3]+'</small></span></button>'+(on?'<a class="allyl one" href="'+w[4]+'" target="_blank" rel="noopener">Open their page ›</a>':''); }).join('')+
    '<b class="th">Everywhere</b>'+WHO2.map(function(w){return '<a class="allyl" href="'+w[2]+'" target="_blank" rel="noopener"><b>'+w[0]+' ›</b><small>'+w[1]+'</small></a>';}).join('')+
    '<small class="allyn">The number is sightings on the map this week. A zero can mean hidden: threatened animals are kept off the map. Names and members as NParks and ACRES publish them, read 2 Dec 2026. None is a partner of this site.</small>'; }
function whoBlock(p){ var hit=WHO.filter(function(w){ return w[0]? w[0].test(p.n) : !!w[1][p.g]; }); if(!hit.length) return '';
  return '<div class="site who"><small>Who else works on this animal</small>'+hit.map(function(w){ return '<span><a href="'+w[4]+'" target="_blank" rel="noopener">'+w[2]+' ›</a> '+w[3]+'</span>'; }).join('')+'</div>'; }
function allyHtml(a){ return '<div class="pp"><div class="tx"><small>'+(a.own?'Where they are taken':'Also works for wildlife')+'</small><b>'+esc(a.n)+'</b><span>'+esc(a.a)+'</span><span>'+esc(a.d)+'</span>'+
  '<a href="'+a.u+'" target="_blank" rel="noopener">'+esc(a.ul)+' ›</a>'+(a.own?'':'<em>Listed by CVC Engineers from public pages. Not a partner of this site.</em>')+'</div></div>'; }
function showAlly(k){ var a=ALLY.filter(function(x){return x.k===k;})[0]; if(!a||!ready) return false; if(beyond) leaveBeyond(true);
  show(a.ll,allyHtml(a)); if(!SHOT) map.easeTo({center:a.ll,zoom:Math.max(map.getZoom(),12.6),offset:[0,phone()?40:150],duration:900}); return true; }
function obsHtml(p,x){ x=x||{};
  return '<div class="pp">'+(x.photo?'<div class="im" style="background-image:url('+esc(x.photo)+')"></div>':'')+'<div class="tx"><small>'+(GROUP[p.g]||'Animal')+' · '+ago(new Date(+p.t))+'</small><b>'+esc(p.n)+'</b>'+(x.sci&&x.sci!==p.n?'<i>'+esc(x.sci)+'</i>':'')+
    '<span class="ok'+(+p.q?'':' no')+'">'+(+p.q?'✓ Species confirmed by other naturalists':'Awaiting a second opinion on the species')+'</span>'+
    '<span>'+esc(area(p.p))+'</span>'+(x.by?'<em>Logged by '+esc(x.by)+' · '+esc(x.lic)+' · iNaturalist</em>':'<em>Loading the record…</em>')+
    '<a href="https://www.inaturalist.org/observations/'+p.i+'" target="_blank" rel="noopener">Open on iNaturalist ›</a>'+siteBlock(p)+whoBlock(p)+'<a class="rp" href="#report">Found one in trouble? Report it ›</a></div></div>'; }
function popObs(p,ll){
  var pp=show(ll,obsHtml(p)); map.getSource('spot').setData({type:'FeatureCollection',features:[{type:'Feature',geometry:{type:'Point',coordinates:ll},properties:{}}]});
  if(SHOT) return;
  fetch(INAT+'observations/'+p.i,{headers:{Accept:'application/json'}}).then(function(r){return r.json();}).then(function(j){
    var o=(j.results||[])[0]; if(!o||pop!==pp) return; var ph=(o.photos||[]).filter(function(q){return q.license_code&&q.url;})[0];
    pp.setHTML(obsHtml(p,{photo:ph?ph.url.replace('square','medium'):null,sci:(o.taxon||{}).name,by:(o.user||{}).login||'a contributor',lic:(o.license_code||'').toUpperCase().replace('CC-','CC ')}));
  }).catch(function(){});
}
function popProj(i){
  var s=sites[i], from=NOW()-F.win*864e5, near=cur.filter(function(o){return o.d>=from&&dist(o.y,o.x,s[1],s[0])<=500;}), t=tend(s);
  var names=(s[6]||[]).map(function(k){return SPEC[k];}).filter(Boolean);
  show([s[0],s[1]],'<div class="pp"><div class="tx"><small>'+(SECTOR[s[2]]||'Building')+' project · '+(STAGE[s[3]]||'planned')+'</small>'+
    '<b>'+TLAB[t]+' chance of wildlife this week</b><span class="tbar t'+t+'"><i></i><i></i><i></i><i></i></span>'+
    (FC?'<span>Forecast for '+FC.w+': a '+Math.round(chance(s)*100)+'% chance that someone logs a mammal or reptile within 500 m of this project. <a href="#forecast" style="margin:0;display:inline;font-size:inherit">How the forecast scores ›</a></span>':'<span>In about '+Math.round(chance(s)*100)+'% of weeks, someone logs a mammal or reptile within 500 m of this project.</span>')+
    '<span>'+fmt(s[5]||0)+' mammal, reptile and amphibian sightings within 500 m in the past year. '+near.length+' animals of all kinds in the '+(F.win===1?'last 24 hours':'last 7 days')+'.</span>'+
    (names.length?'<span>Most logged here: '+names.map(esc).join(', ')+'.</span>':'')+
    '<a class="rp" href="#report" data-loc="'+s[1]+','+s[0]+'">Found one here? What to do ›</a>'+
    '<em>An index from public sightings, not a forecast. Threatened species are not counted because their locations are hidden. Project shown without its name.</em></div></div>');
}
map.on('click',function(e){ if(!ready) return; var tg=e.originalEvent&&e.originalEvent.target; if(tg&&tg.closest&&tg.closest('.pin.ally')) return;
  var box=[[e.point.x-7,e.point.y-7],[e.point.x+7,e.point.y+7]], L=['dots'].concat(map.getLayer('icons')?['icons']:[]);
  if(explore&&F.view==='sea'){ var sq=map.getLayer('sea')&&map.queryRenderedFeatures(box,{layers:['seaw','sea']})[0]; if(sq){ var sp=sq.properties;
    if(sq.layer.id==='seaw'){ var w=SEA.works[sp.i]; show([w[0],w[1]],'<div class="pp"><div class="tx"><small>'+(w[3]==='planned'?'Planned, not started':'Under way')+'</small><b>'+esc(w[2])+'</b><span>'+esc(w[4])+' project, shown without its name.</span><a href="sea.html#crew">What a marine crew should do ›</a></div></div>'); }
    else show(sq.geometry.coordinates.slice(),'<div class="pp"><div class="tx"><small>'+esc(SEA.kinds[sp.k][0])+'</small><b>'+esc(sp.n)+'</b><span>Logged in '+esc(seaWhen(sp.t))+' by a member of the public.</span><a href="sea.html#crew">What a marine crew should do ›</a></div></div>'); } return; }
  if(explore&&F.view==='next'){ var q=map.getLayer('rdr')&&map.queryRenderedFeatures(box,{layers:['rdr']})[0]; if(q) popRdr(q.properties.i); return; }
  var f=map.queryRenderedFeatures(box,{layers:L})[0];
  if(f) return popObs(f.properties,f.geometry.coordinates.slice());
  if(explore&&F.view==='sites'){ var oq=map.getLayer('ord')&&map.queryRenderedFeatures(box,{layers:['ord-t','ord-ring','ord']})[0]; if(oq) popProj(oq.properties.i); return; }
  var g=map.queryRenderedFeatures(e.point,{layers:['proj']})[0];
  if(g) return popProj(g.properties.i);
});
map.on('mousemove',function(e){ if(!ready) return; var L=['dots','proj'].concat(map.getLayer('icons')?['icons']:[]).concat(map.getLayer('ord')?['ord','ord-ring','ord-t']:[]);
  map.getCanvas().style.cursor=map.queryRenderedFeatures(e.point,{layers:L}).length?'pointer':''; });

/* ── explore mode ── */
function enter(quiet){
  if(explore) return; explore=true; spin=false; document.body.classList.add('explore'); map.scrollZoom.enable(); map.resize(); map.setPadding(PAD0); draw();
  if(!quiet) map.easeTo({center:[103.82,1.352],zoom:phone()?10.2:11.3,pitch:50,duration:SHOT?0:1400});
  inView();
}
function leave(){
  replayStop(); if(beyond) leaveBeyond(true); closeDrawer(); tourEnd(); explore=false; document.body.classList.remove('explore'); map.scrollZoom.disable(); if(pop) pop.remove(); map.resize();
  F.g='all'; F.view='meet'; F.ord=null; F.who=null; press('#fGroup','g','all'); press('#fView','view','meet'); draw();
  map.easeTo(Object.assign({duration:SHOT?0:1400},HOME())); spin=true;
}
function press(sel,key,val){ $$(sel+' button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset[key]===val);}); }
$('#xGo').addEventListener('click',function(){enter();});
$('#xBack').addEventListener('click',leave);
$('#xReplay').addEventListener('click',function(){ if(RP) replayStop(); else replayStart(); });
$('#rpStop').addEventListener('click',replayStop);
$$('#fView button').forEach(function(b){ b.addEventListener('click',replayStop,true); });
/* In the explore view the report steps open as a drawer over the map: the visitor stays where they were looking. */
var repHome=null;
function openDrawer(){ var card=$('#repCard'); if(!card) return false; tourEnd();
  if(!repHome){ repHome=document.createComment('report card'); card.parentNode.insertBefore(repHome,card); }
  if(!$('#repClose')){ var b=document.createElement('button'); b.id='repClose'; b.type='button'; b.className='rep-close'; b.innerHTML='<span>Back to the map</span> ×'; card.insertBefore(b,card.firstChild); b.addEventListener('click',closeDrawer); }
  $('#top').appendChild(card); card.classList.add('in-map','in'); document.body.classList.add('rep-open'); card.scrollTop=0; if(pop) pop.remove(); return true; }
function closeDrawer(){ var card=$('#repCard'); if(!card||!repHome||!card.classList.contains('in-map')) return;
  card.classList.remove('in-map'); document.body.classList.remove('rep-open'); repHome.parentNode.insertBefore(card,repHome.nextSibling); }
document.addEventListener('keydown',function(e){ if(e.key==='Escape') closeDrawer(); });
function toReport(e){ if(e) e.preventDefault(); if(explore&&openDrawer()) return; if(window.BEV_UNFOLD) window.BEV_UNFOLD('report'); var r=$('#report'); if(r) setTimeout(function(){ r.scrollIntoView({behavior:SHOT?'auto':'smooth'}); },80); }
$('#xReport').addEventListener('click',toReport);
/* ── 'Next to start': the clearing radar inside the map. Loaded only when someone opens the view. ── */
var RDR=null, rdrBusy=false, RCOL=['','#ffffff','#ffd166','#ff5a3c'], RLAB=['','Near the forest','At the forest edge','Touching the forest'];
function rdrWhat(r){ return (r[10]?'House rebuild':(SECTOR[r[2]]||'Building')+' project')+(r[8]?' near '+esc(r[8]):''); }
function rdrEdge(r){ var ha=(r[5]>=20?fmt(Math.round(r[5])):String(r[5]))+' ha'; return r[4]===0?'Inside a '+ha+' forest':r[4]+' m from a '+ha+' forest'; }
/* ── the sea: three years of sea animals and the marine works beside them (assets/data/sea.json, build_sea.py) ── */
function seaWhen(s){ var a=String(s||'').split('-'), M=['January','February','March','April','May','June','July','August','September','October','November','December']; return a.length>1?M[+a[1]-1]+' '+a[0]:'the past three years'; }
var SEA=null, seaBusy=false, SEACOL={m:'#ff8a5c',f:'#6cc5ff',i:'#3ddbb0'};
function loadSea(){ if(SEA||seaBusy||!ready) return; seaBusy=true;
  fetch('assets/data/sea.json'+DV).then(function(r){return r.json();}).then(function(d){ SEA=d;
    map.addSource('sea',{type:'geojson',data:{type:'FeatureCollection',features:d.pts.map(function(p){return {type:'Feature',geometry:{type:'Point',coordinates:[p[0],p[1]]},properties:{f:d.kinds[p[2]][1],k:p[2],n:p[3],t:p[4]}};})}});
    map.addSource('seaw',{type:'geojson',data:{type:'FeatureCollection',features:d.works.map(function(w,i){return {type:'Feature',geometry:{type:'Point',coordinates:[w[0],w[1]]},properties:{i:i,s:w[3]}};})}});
    var col=['match',['get','f'],'m',SEACOL.m,'f',SEACOL.f,SEACOL.i];
    map.addLayer({id:'sea-h',type:'circle',source:'sea',layout:{visibility:'none'},paint:{'circle-radius':['interpolate',['linear'],['zoom'],10,8,15,20],'circle-color':col,'circle-opacity':.2,'circle-blur':.8}});
    map.addLayer({id:'sea',type:'circle',source:'sea',layout:{visibility:'none'},paint:{'circle-radius':['interpolate',['linear'],['zoom'],10,3.4,15,7],'circle-color':col,'circle-stroke-color':'#05090a','circle-stroke-width':1.2}});
    map.addLayer({id:'seaw',type:'circle',source:'seaw',layout:{visibility:'none'},paint:{'circle-radius':['interpolate',['linear'],['zoom'],10,6,15,11],'circle-color':['match',['get','s'],'planned','#ffffff','rgba(255,255,255,0)'],'circle-stroke-color':'#ffffff','circle-stroke-width':2.2}});
    seaBusy=false; applyView(); inView();
  }).catch(function(){ seaBusy=false; }); }
function seaList(el){
  if(!SEA){ el.innerHTML='<b class="th">Loading…</b>'; return; }
  var tot=SEA.kinds.reduce(function(a,k){return a+k[2];},0), on=SEA.kinds.reduce(function(a,k){return a+k[3];},0);
  el.innerHTML='<b class="th">The sea, three years of records</b>'+
    '<button disabled><span class="rk" style="background:'+SEACOL.i+';color:#111">●</span><span><b>'+fmt(tot)+'</b> sea animals logged<small>'+fmt(on)+' on the map · '+fmt(tot-on)+' with the place hidden (turtles, otters, other threatened animals)</small></span></button>'+
    SEA.kinds.filter(function(k){return k[2];}).sort(function(a,b){return b[2]-a[2];}).slice(0,5).map(function(k){ return '<button disabled><span class="rk" style="background:'+SEACOL[k[1]]+';color:#111">●</span><span><b>'+fmt(k[2])+'</b> · '+esc(k[0])+'<small>'+esc(k[4])+'</small></span></button>'; }).join('')+
    '<button disabled><span class="rk" style="background:#fff;color:#111">○</span><span><b>'+fmt(SEA.works.length)+'</b> marine works<small>reclamation, jetties and sea walls; filled ring = not started</small></span></button>'+
    '<a class="more" href="sea.html">Open the sea page: all nine kinds, and what a marine crew should do ›</a>'; }
function loadRadar(){ if(RDR||rdrBusy||!ready) return; rdrBusy=true;
  Promise.all([fetch('assets/data/radar.json'+DV).then(function(r){return r.json();}),fetch('assets/data/forest.json'+DV).then(function(r){return r.json();})]).then(function(a){
    RDR=a[0];
    map.addSource('forest',{type:'geojson',data:a[1]});
    map.addLayer({id:'forest',type:'fill',source:'forest',layout:{visibility:'none'},paint:{'fill-color':'#3fd07c','fill-opacity':.4}});
    map.addLayer({id:'forest-l',type:'line',source:'forest',layout:{visibility:'none'},paint:{'line-color':'#8cf0a6','line-width':1,'line-opacity':.7}});
    map.addSource('rdr',{type:'geojson',data:{type:'FeatureCollection',features:RDR.rows.map(function(r,i){return {type:'Feature',geometry:{type:'Point',coordinates:[r[0],r[1]]},properties:{i:i,c:r[9],s:r[10]}};})}});
    map.addLayer({id:'rdr-h',type:'circle',source:'rdr',filter:['>=',['get','c'],2],layout:{visibility:'none'},paint:{'circle-radius':['interpolate',['linear'],['zoom'],10,['match',['get','c'],3,13,9],15,30],'circle-color':['match',['get','c'],3,'#ff5a3c','#ffd166'],'circle-opacity':.22,'circle-blur':.7}});
    map.addLayer({id:'rdr',type:'circle',source:'rdr',layout:{visibility:'none'},paint:{'circle-radius':['interpolate',['linear'],['zoom'],10,['match',['get','c'],3,5.5,2,4.5,3],15,['match',['get','c'],3,11,2,9,7]],
      'circle-color':['match',['get','c'],3,'#ff5a3c',2,'#ffd166','#ffffff'],'circle-stroke-color':'#0b0f0d','circle-stroke-width':1.5,'circle-opacity':['match',['get','s'],1,.55,1]}});
    rdrBusy=false; applyView(); inView();
  }).catch(function(){ rdrBusy=false; });
}
function nextText(b){
  if(!RDR) return '<b>Sites that meet the forest next.</b><small>Loading the forest outlines…</small>';
  var n=0, e=0, t=0; RDR.rows.forEach(function(r){ if(b.contains([r[0],r[1]])){ n++; if(r[9]>=2) e++; if(r[9]===3) t++; } });
  return '<b>Sites that meet the forest next.</b> Projects on record that have not broken ground, against forest of 2 hectares or more.<small><b>'+fmt(t)+'</b> in view touch the forest, <b>'+fmt(e)+'</b> are within 200 m, <b>'+fmt(n)+'</b> within 600 m.</small>'+
    '<span class="key"><span><i style="background:#ff5a3c"></i>touching</span><span><i style="background:#ffd166"></i>at the edge</span><span><i style="background:#fff"></i>near</span><span><i style="background:#3fd07c;border-radius:3px"></i>forest</span></span>';
}
function nextList(b,el){
  if(!RDR){ el.innerHTML='<b class="th">Loading…</b>'; return; }
  var out=[]; for(var k=0;k<RDR.rows.length&&out.length<5;k++){ var r=RDR.rows[k]; if(!r[10]&&b.contains([r[0],r[1]])) out.push(k); }
  el.innerHTML=(out.length?'<b class="th">Brief these first</b>'+out.map(function(ix,n){ var r=RDR.rows[ix];
    return '<button data-r="'+ix+'"><span class="rk" style="background:'+RCOL[r[9]]+';color:#111">'+(n+1)+'</span><span><b>'+rdrEdge(r)+'</b> · '+rdrWhat(r)+'<small>'+(r[3]==='soon'?'Out to tender now':'Planned, not started')+(r[6]?' · '+fmt(r[6])+' sightings a year nearby':'')+'</small></span></button>'; }).join('')
    :'<b class="th">No larger works near forest in view</b>')+'<a class="more" href="radar.html">The full radar, with the season ahead ›</a>';
}
function popRdr(i){ var r=RDR.rows[i], names=(r[7]||[]).map(function(k){return RDR.species[k];}).filter(Boolean), ch=Math.round((1-Math.exp(-(r[6]||0)/52))*100);
  show([r[0],r[1]],'<div class="pp"><div class="tx"><small style="color:'+RCOL[r[9]]+'">'+RLAB[r[9]]+' · '+(r[3]==='soon'?'out to tender now':'not started')+'</small><b>'+rdrWhat(r)+'</b><span>'+rdrEdge(r)+'</span>'+
    (r[6]?'<span><strong>'+fmt(r[6])+'</strong> mammal and reptile sightings a year within 500 m.</span>':'<span>No mammal or reptile sightings logged within 500 m in the past year.</span>')+
    (names.length?'<span>Most logged: '+names.map(esc).join(', ')+'</span>':'')+
    '<a href="poster.html">Brief this crew: print the poster ›</a><a class="rp" href="#report" data-loc="'+r[1]+','+r[0]+'">Found one here? What to do ›</a></div></div>'); }
$('#xTop').addEventListener('click',function(e){ var b=e.target.closest('button[data-r]'); if(!b||!RDR) return; var r=RDR.rows[+b.dataset.r]; map.jumpTo({center:[r[0],r[1]],zoom:Math.max(map.getZoom(),14.6)}); popRdr(+b.dataset.r); });
$$('#fView button').forEach(function(b){ b.addEventListener('click',function(){ if(b.dataset.view==='next') loadRadar(); if(b.dataset.view==='sea'){ loadSea(); if(ready&&!SHOT) map.easeTo({center:[103.84,1.255],zoom:phone()?9.8:10.9,pitch:40,duration:1200}); } }); });

/* ── Beyond Singapore: the map zooms out to the region as if from orbit. Fifteen places, each with one animal, one number,
      and who to tell about wildlife crime there. Facts and channels were read at source on 30 Nov 2026; 'ok' marks confirmed hotlines.
      The page only shows numbers: it sends nothing and stores nothing. ── */
var SGB=[[103.2,0.95],[104.5,1.7]], bMarks=[], BEY=null, bAuto=null, bIdx=-1;
var ID_HOW='We could not confirm a current hotline number. Use the Ministry of Forestry, its Gakkum enforcement office, or the local nature agency (BKSDA).';
var REPORT=[
  {c:'Singapore',ll:[103.82,1.35],side:'b',ok:1,who:'National Parks Board (NParks)',num:'1800-476-1600',how:'or email cites@nparks.gov.sg. NParks says reports are kept strictly confidential.',extra:'ACRES also runs a wildlife crime hotline: 9783 7782.',src:'nparks.gov.sg · acres.org.sg',
   n:'67%',a:'Sunda pangolin',t:'of pangolins rescued in Singapore were treated and returned to the wild between 2015 and 2021. Rescue works when someone calls.',fs:'Aziz and others, Oryx, 2024'},
  {c:'Peninsular Malaysia',home:1,ll:[102.2,4.3],side:'l',ok:1,who:'Department of Wildlife and National Parks (PERHILITAN)',num:'1-800-88-5151',how:'or the e-aduan form at wildlife.gov.my.',src:'PERHILITAN, via Bernama 2025 and Malay Mail 2026',
   n:'<150',a:'Malayan tiger',t:'Malayan tigers are left in the wild, down from about 3,000 in the 1950s. Snares and poaching did most of it.',fs:'First National Tiger Survey, via Malay Mail, 2024'},
  {c:'Sarawak',home:1,ll:[112.9,2.6],side:'l',ok:1,who:'Forest Department Sarawak',num:'1-800-88-7777',how:'The hotline listed on the department\'s own website.',extra:'Sarawak Forestry Corporation also takes reports; a 2026 press report gives its toll-free line as 1800-88-2526.',src:'forestry.sarawak.gov.my · Malay Mail 2026',
   n:'2,170',a:'Helmeted hornbill',t:'helmeted hornbill heads and casques were seized from traffickers in just three years. Its solid casque is carved like ivory. Sarawak is known as the Land of the Hornbills.',fs:'TRAFFIC, 2016'},
  {c:'Sabah',home:1,ll:[117.0,5.6],side:'r',ok:1,who:'Sabah Wildlife Department',num:'088-254767',how:'The department\'s 24-hour line.',src:'Malay Mail, 2026',
   n:'0',a:'Sumatran rhinoceros',t:'Sumatran rhinos are left in Malaysia. The last one, a female named Iman, died in Sabah on 23 November 2019. About 80 remain, all in Indonesia.',fs:'Sabah Wildlife Department, via Mongabay, 2019'},
  {c:'Brunei',ll:[114.7,4.6],side:'t',ok:0,who:'Wildlife Division',how:'We found no public tip line. Tell the Wildlife Division or the police.',
   n:'70%',a:'Proboscis monkey',t:'is how far proboscis monkey numbers have fallen in about forty years. It lives on Borneo and nowhere else on Earth.',fs:'IUCN assessment, 2015'},
  {c:'Kalimantan',ll:[114.0,-1.2],side:'b',ok:0,who:'Indonesia: Ministry of Forestry, law enforcement (Gakkum)',how:ID_HOW,
   n:'148,500',a:'Bornean orangutan',t:'Bornean orangutans were lost between 1999 and 2015, about half of them. Most died in forest that was still standing: killed, not cleared.',fs:'Voigt and others, Current Biology, 2018'},
  {c:'Sumatra',ll:[99.3,1.6],side:'l',ok:0,who:'Indonesia: Ministry of Forestry, law enforcement (Gakkum)',how:ID_HOW,
   n:'<800',a:'Tapanuli orangutan',t:'Tapanuli orangutans exist, all in one forest. Science only recognised them as a species in 2017. They are the rarest great ape.',fs:'Nater and others, 2017, via IUCN'},
  {c:'Thailand',home:1,ll:[100.5,14.6],side:'l',ok:1,who:'Department of National Parks (DNP)',num:'1362',how:'The DNP hotline for wildlife offences, including sales seen online.',src:'WWF Thailand · The Nation',
   n:'179–223',a:'Indochinese tiger',t:'wild tigers, up from 148 to 189. Thailand is the first country in Southeast Asia to increase its tigers, after years of patrols against poachers.',fs:'Thai government estimate, via WWF, 2024'},
  {c:'Vietnam',ll:[107.6,16.3],side:'r',ok:1,who:'Education for Nature Vietnam (ENV)',num:'1800-1522',how:'Toll-free from inside Vietnam. ENV passes reports to the authorities.',src:'Education for Nature Vietnam',
   n:'1992',a:'Saola',t:'is the year science first learned the saola existed. It was last photographed in the wild in 2013. A few dozen may remain.',fs:'WWF, 2013'},
  {c:'Cambodia',home:1,ll:[104.92,11.9],side:'r',ok:1,who:'Wildlife Rapid Rescue Team',num:'012 500 094',how:'A Forestry Administration unit supported by Wildlife Alliance. The line is confidential.',src:'Wildlife Alliance',
   n:'105',a:'Irrawaddy dolphin',t:'Irrawaddy dolphins live in the Mekong, up from 89 in 2020. There were about 200 in 1997.',fs:'Cambodian fisheries ministry, 2024 · WWF census, 2020'},
  {c:'Laos',home:1,ll:[102.63,18.4],side:'t',ok:1,who:'National Wildlife Crime Reporting hotline',num:'1528',how:'The government line, open 24 hours.',extra:'For an animal that needs rescue: Lao Conservation Trust for Wildlife, 1601.',src:'CITES Standing Committee paper · Vientiane Times 2026',
   n:'300–400',a:'Asian elephant',t:'wild elephants remain in the country once called the Land of a Million Elephants.',fs:'Study reported by Mongabay'},
  {c:'Philippines',home:1,ll:[121.5,14.2],side:'r',ok:0,who:'Department of Environment and Natural Resources (DENR)',how:'Reports go through the DENR Action Center to its Biodiversity Management Bureau. We could not confirm a current number.',
   n:'392',a:'Philippine eagle',t:'breeding pairs of the Philippine eagle are thought to remain. It is the national bird, and it lives nowhere else.',fs:'Sutton and others, Animal Conservation, 2023'},
  {c:'Myanmar',home:1,ll:[96.1,20.6],side:'t',ok:0,who:'Forest Department',how:'We found no public tip line. Tell the Forest Department or the police.',
   n:'14,000',a:'Burmese star tortoise',t:'Burmese star tortoises now exist, bred back from 175 animals after the pet trade wiped them out in the wild. It can be undone.',fs:'Wildlife Conservation Society, 2019'},
  {c:'India',home:1,ll:[79.5,22.0],side:'r',ok:0,who:'Wildlife Crime Control Bureau (WCCB)',how:'The bureau takes complaints online at wccb.gov.in. We could not confirm a helpline number. The state forest department and the police also take reports.',
   n:'3,682',a:'Bengal tiger',t:'tigers were counted in 2022, about three quarters of all the wild tigers on Earth, and more than double the 1,706 of 2010.',fs:'National Tiger Conservation Authority, 2022'},
  {c:'Bangladesh',home:1,ll:[89.9,23.4],side:'t',ok:0,who:'Forest Department, Wildlife Crime Control Unit',how:'The unit runs a 24-hour hotline, but we could not confirm its number. Ask the Forest Department.',
   n:'125',a:'Sundarbans tiger',t:'tigers, at least, live in the Sundarbans mangroves, up from 114 in 2018.',fs:'Bangladesh Forest Department census, 2024'}
];
function bSq(u){ return String(u||'').replace(/\/(medium|large|original)\.(\w+)/,'/square.$2'); }
function bData(c){ return BEY&&BEY.countries&&BEY.countries[c]; }
function bLife(c){ var d=bData(c); if(!d||!d.top||!d.top.length) return '';
  return '<div class="b-life"><small>Also living here</small><p><b>'+fmt(d.threatened)+'</b> animal species listed as threatened have been logged in '+esc(d.place_name||c)+' by the public, out of '+fmt(d.species)+'.</p>'+
    '<div class="b-top">'+d.top.map(function(t){ return '<figure><i style="background-image:url('+esc(t.photo)+')"></i><figcaption>'+esc(t.name)+'</figcaption></figure>'; }).join('')+'</div>'+
    '<em>iNaturalist, all years. Photos: '+d.top.map(function(t){return esc(t.cr);}).join('; ')+'.</em></div>'; }
function bCard(i,auto){ var r=REPORT[i], el=$('#beyondCard'), d=bData(r.c), f=d&&d.flag; bIdx=i;
  el.innerHTML='<button class="t-x" data-b="x" aria-label="Close">×</button>'+
    (f&&f.photo?'<div class="b-hero" style="background-image:url('+esc(f.large||f.photo)+'),url('+esc(f.photo)+')"><span>Photo '+esc(f.cr)+'</span></div>':'')+
    '<div class="b-body"><small>'+esc(r.c)+' · '+esc(r.a)+'</small><b class="b-n">'+esc(r.n)+'</b><p class="b-t">'+esc(r.t)+'</p><em>'+esc(r.fs)+'</em>'+
    (r.home?'<button type="button" class="b-home" data-b="msg"><i></i><span><b>Workers from here help build Singapore.</b>Family at home? Carry the message ›</span></button>':'')+
    '<div class="b-rep"><small>'+(r.ok?'Seen it being sold or smuggled here? Tell':'No confirmed hotline here. Tell')+'</small><b class="who">'+esc(r.who)+'</b>'+
    (r.num?'<a class="num" href="tel:'+r.num.replace(/[^0-9+]/g,'')+'">'+esc(r.num)+'</a>':'')+'<p>'+esc(r.how)+'</p>'+(r.extra?'<p>'+esc(r.extra)+'</p>':'')+
    (r.c==='Singapore'?'':'<p class="sg"><b>Heading for Singapore?</b> Tell NParks too: cites@nparks.gov.sg.</p>')+
    (r.src?'<em>Source: '+esc(r.src)+'. Read 30 Nov 2026; check before you rely on it.</em>':'<em>Looked for on 30 Nov 2026.</em>')+'</div>'+bLife(r.c)+
    '<div class="b-nav"><button data-b="prev" aria-label="Previous place">‹</button><span>'+(i+1)+' of '+REPORT.length+(bAuto?' · playing':'')+'</span><button data-b="next" class="go">Next ›</button></div></div>';
  var nx=bData(REPORT[(i+1)%REPORT.length].c); if(nx&&nx.flag&&nx.flag.photo){ new Image().src=nx.flag.photo; new Image().src=nx.flag.large||nx.flag.photo; }
  el.classList.remove('is-msg'); document.body.classList.add('bcard');
  el.hidden=false; el.scrollTop=0; bMarks.forEach(function(mk,k){ mk.getElement().classList.toggle('on',k===i); });
  if(!auto) map.easeTo({center:r.ll,zoom:bZoom(),pitch:0,bearing:0,duration:900,padding:bPad()}); }
function bZoom(){ return phone()?2.3:3.35; }
function bPad(){ return phone()?{top:60,bottom:Math.round(innerHeight*.5),left:0,right:0}:{top:0,bottom:0,left:Math.min(470,innerWidth*.3),right:Math.min(400,innerWidth*.24)}; }
function bStop(){ if(bAuto){ clearInterval(bAuto); bAuto=null; } }
function bPlay(){ bStop(); bAuto=setInterval(function(){ if(!beyond){ bStop(); return; } bCard((bIdx+1)%REPORT.length,true); },6500); bCard(bIdx<0?0:bIdx,true); }
function bPins(){ bMarks.forEach(function(mk){ mk.remove(); }); bMarks=[];
  REPORT.forEach(function(r,i){ var d=bData(r.c), f=d&&d.flag, el=document.createElement('button'); el.type='button'; el.className='b-pin '+(r.side||'r')+(r.ok?' ok':'')+(r.c==='Singapore'?' sg':'')+(r.home?' home':'');
    el.innerHTML='<i'+(f&&f.photo?' style="background-image:url('+esc(bSq(f.photo))+')"':'')+'></i><span><b>'+esc(r.n)+'</b>'+esc(r.c)+'</span>';
    el.addEventListener('click',function(ev){ ev.stopPropagation(); bStop(); bCard(i); });
    var an={r:'left',l:'right',t:'bottom',b:'top'}[r.side||'r'], off={r:[-17,0],l:[17,0],t:[0,17],b:[0,-17]}[r.side||'r'];
    bMarks.push(new maplibregl.Marker({element:el,anchor:an,offset:off}).setLngLat(r.ll).addTo(map)); }); }
var bWait=0;
function enterBeyond(){ if(beyond) return; replayStop();
  if(!ready){ if(!bWait) bWait=setInterval(function(){ if(ready){ clearInterval(bWait); bWait=0; enterBeyond(); } },200); return; } if(!explore) enter(true); tourEnd(); closeDrawer(); if(pop) pop.remove(); beyond=true; bIdx=-1; document.body.classList.add('beyond');
  map.setMaxBounds(null); map.setMinZoom(1);
  try{ if(map.setProjection) map.setProjection({type:'globe'}); }catch(e){}
  try{ if(map.setSky) map.setSky({'sky-color':'#04070c','horizon-color':'#11405c','fog-color':'#04070c','sky-horizon-blend':.6,'horizon-fog-blend':.6,'fog-ground-blend':.4,'atmosphere-blend':['interpolate',['linear'],['zoom'],0,1,5,1,7,0]}); }catch(e){}
  map.setPaintProperty('sat','raster-saturation',-.08); map.setPaintProperty('sat','raster-brightness-max',.92); map.setPaintProperty('sat','raster-contrast',.06);
  applyView(); draw();
  map.flyTo({center:phone()?[100.5,10]:[106,9],zoom:bZoom(),pitch:0,bearing:0,padding:bPad(),duration:SHOT?0:5200,essential:true});
  var go=function(){ bPins(); bLines(); setTimeout(function(){ if(beyond&&bIdx<0) bPlay(); },SHOT?0:5600); };
  if(BEY) go(); else fetch('assets/data/beyond.json'+DV).then(function(x){return x.json();}).then(function(j){ BEY=j; }).catch(function(){}).then(go);
  $('#beyondPanel').hidden=false; $('#xHome').hidden=false; }
function leaveBeyond(quiet){ if(!beyond) return; bStop(); bLinesOff(); beyond=false; document.body.classList.remove('beyond','bcard'); $('#beyondPanel').hidden=true; $('#beyondCard').hidden=true; $('#xHome').hidden=true;
  bMarks.forEach(function(mk){ mk.remove(); }); bMarks=[];
  map.setPaintProperty('sat','raster-saturation',-.72); map.setPaintProperty('sat','raster-brightness-max',.56); map.setPaintProperty('sat','raster-contrast',.16);
  var home=function(){ try{ if(map.setProjection) map.setProjection({type:'mercator'}); }catch(e){} map.setMinZoom(9); map.setMaxBounds(SGB); applyView(); draw(); inView(); };
  if(quiet||SHOT){ map.jumpTo({center:[103.82,1.352],zoom:11.3}); home(); return; }
  map.flyTo({center:[103.82,1.352],zoom:11.3,pitch:50,bearing:0,padding:PAD0,duration:4200,essential:true}); map.once('moveend',home); }
$('#xBeyond').addEventListener('click',enterBeyond);
$('#xHome').addEventListener('click',function(){ leaveBeyond(); });
/* The grid. Places Singapore's construction workers may come from are wired to their neighbours, in two trunks that meet at Singapore,
   and pulses of light run along the wires toward Singapore. Gold wires are the way home (India, Peninsular Malaysia), pulsing outward.
   Each wire is one feature; 'o' is its place in the relay, so a pulse hands over from wire to wire. */
var bDash=0, GRID=[['India','Bangladesh',0],['Bangladesh','Myanmar',1],['Myanmar','Thailand',2],['Laos','Thailand',2],['Cambodia','Thailand',2],['Thailand','Peninsular Malaysia',3],['Peninsular Malaysia','Singapore',4],
  ['Philippines','Sabah',2],['Sabah','Sarawak',3],['Sarawak','Singapore',4]], HOMEW=[['Singapore','India',0],['Singapore','Peninsular Malaysia',0]];
function bLL(c){ for(var k=0;k<REPORT.length;k++) if(REPORT[k].c===c) return REPORT[k].ll; }
function bArc(a,b,bow){ var dx=b[0]-a[0], dy=b[1]-a[1], mx=(a[0]+b[0])/2-dy*bow, my=(a[1]+b[1])/2+dx*bow, o=[];
  for(var k=0;k<=24;k++){ var t=k/24, u=1-t; o.push([u*u*a[0]+2*u*t*mx+t*t*b[0], u*u*a[1]+2*u*t*my+t*t*b[1]]); } return o; }
function bGrad(p,hot,tail){ var T='rgba(0,0,0,0)', s=[0,T], last=0, add=function(x,c){ x=Math.min(1,Math.max(0,x)); if(x>last+.001){ s.push(x,c); last=x; } };
  if(p>=0&&p<=1.25){ add(p-.42,T); add(p-.1,tail); add(p,hot); add(p+.03,T); }
  if(last<1) s.push(1,T); return ['interpolate',['linear'],['line-progress']].concat(s); }
function bLines(){ var mk=function(list,bow){ return {type:'FeatureCollection',features:list.map(function(g,k){ return {type:'Feature',properties:{k:k},geometry:{type:'LineString',coordinates:bArc(bLL(g[0]),bLL(g[1]),bow)}}; })}; };
  if(!map.getSource('bgrid')){
    map.addSource('bgrid',{type:'geojson',lineMetrics:true,data:mk(GRID,.1)}); map.addSource('bhome',{type:'geojson',lineMetrics:true,data:mk(HOMEW,-.2)});
    var L={'line-cap':'round','line-join':'round'};
    map.addLayer({id:'bl-case',type:'line',source:'bgrid',layout:L,paint:{'line-color':'#021426','line-width':7,'line-blur':2,'line-opacity':.6}});
    map.addLayer({id:'bh-case',type:'line',source:'bhome',layout:L,paint:{'line-color':'#1c1200','line-width':7,'line-blur':2,'line-opacity':.55}});
    map.addLayer({id:'bl-glow',type:'line',source:'bgrid',layout:L,paint:{'line-color':'#19b4ff','line-width':16,'line-blur':12,'line-opacity':.6}});
    map.addLayer({id:'bl',type:'line',source:'bgrid',layout:L,paint:{'line-color':'#d6f3ff','line-width':2.2,'line-opacity':.95}});
    map.addLayer({id:'bh-glow',type:'line',source:'bhome',layout:L,paint:{'line-color':'#ffae1f','line-width':15,'line-blur':12,'line-opacity':.55}});
    map.addLayer({id:'bh',type:'line',source:'bhome',layout:L,paint:{'line-color':'#ffe2a3','line-width':2.2,'line-opacity':.95}});
    GRID.forEach(function(g,k){ map.addLayer({id:'bp'+k,type:'line',source:'bgrid',filter:['==',['get','k'],k],layout:L,paint:{'line-width':6,'line-blur':1.2,'line-gradient':bGrad(-1)}}); });
    HOMEW.forEach(function(g,k){ map.addLayer({id:'bq'+k,type:'line',source:'bhome',filter:['==',['get','k'],k],layout:L,paint:{'line-width':6,'line-blur':1.2,'line-gradient':bGrad(-1)}}); }); }
  bIds().forEach(function(id){ map.setLayoutProperty(id,'visibility','visible'); });
  var t0=Date.now(), STEP=620, CYC=7.4, beat=-1, sgEl=bMarks[0]&&bMarks[0].getElement();
  clearInterval(bDash); bDash=setInterval(function(){ if(!beyond||!map.getLayer('bp0')) return; var T=(Date.now()-t0)/STEP;
    GRID.forEach(function(g,k){ var q=(((T-g[2])%CYC)+CYC)%CYC; map.setPaintProperty('bp'+k,'line-gradient',bGrad(q<=1.25?q:-1,'#ffffff','rgba(95,212,255,.85)')); });
    var h=(((T-5.6)%CYC)+CYC)%CYC/1.6; HOMEW.forEach(function(g,k){ map.setPaintProperty('bq'+k,'line-gradient',bGrad(h<=1.25?h:-1,'#fff6dc','rgba(255,196,84,.85)')); });
    var n=Math.floor((T-5)/CYC); if(n!==beat&&T>=5){ beat=n; if(sgEl){ sgEl.classList.remove('zap'); void sgEl.offsetWidth; sgEl.classList.add('zap'); } }   /* the pulse arrives: Singapore lights up */
  },45); }
function bIds(){ return ['bl-case','bh-case','bl-glow','bl','bh-glow','bh'].concat(GRID.map(function(g,k){return 'bp'+k;}),HOMEW.map(function(g,k){return 'bq'+k;})); }
function bLinesOff(){ clearInterval(bDash); bDash=0; bIds().forEach(function(id){ if(map.getLayer(id)) map.setLayoutProperty(id,'visibility','none'); }); }
/* the messenger card: voice first, for workers who do not read or write. The page itself sends nothing: every button opens the worker's own phone app.
   The four translations were drafted by computer and need a native speaker's check (CONFIRM-WITH-ACRES.md). */
var MSG={en:['English','If you see wild animals being caught, sold or packed to send away: do not buy, do not confront anyone. Call the wildlife hotline there. If it is coming to Singapore, tell me. I will tell the people here who can stop it.'],
  bn:['বাংলা','বন্য প্রাণী ধরা, বিক্রি বা পাঠানোর জন্য প্যাক করতে দেখলে: কিনবেন না, কারও সঙ্গে তর্ক করবেন না। সেখানকার বন্যপ্রাণী হটলাইনে ফোন করুন। যদি তা সিঙ্গাপুরে আসছে, আমাকে জানান। যারা এটা থামাতে পারে, আমি এখানে তাদের জানাব।'],
  ta:['தமிழ்','காட்டு விலங்குகளைப் பிடிப்பதை, விற்பதை அல்லது அனுப்புவதற்காகப் பொதி செய்வதைப் பார்த்தால்: வாங்க வேண்டாம், யாரையும் எதிர்க்க வேண்டாம். அங்குள்ள வனவிலங்கு உதவி எண்ணை அழையுங்கள். அது சிங்கப்பூருக்கு வருகிறது என்றால், எனக்குச் சொல்லுங்கள். அதைத் தடுக்கக்கூடியவர்களிடம் நான் இங்கே தெரிவிப்பேன்.'],
  my:['မြန်မာ','တောရိုင်းတိရစ္ဆာန်များကို ဖမ်းဆီးခြင်း၊ ရောင်းချခြင်း သို့မဟုတ် ပို့ရန် ထုပ်ပိုးခြင်းကို တွေ့လျှင် မဝယ်ပါနှင့်၊ မည်သူ့ကိုမျှ မတားဆီးပါနှင့်။ ထိုနေရာရှိ တောရိုင်းတိရစ္ဆာန် ဟော့လိုင်းသို့ ဖုန်းဆက်ပါ။ စင်္ကာပူသို့ လာနေပါက ကျွန်ုပ်ကို ပြောပါ။ တားဆီးနိုင်သူများကို ဤနေရာတွင် ကျွန်ုပ် အကြောင်းကြားပါမည်။'],
  zh:['中文','如果看到有人捕捉、买卖或打包运送野生动物：不要买，不要当面阻止。请拨打当地的野生动物举报热线。如果是要运往新加坡，请告诉我，我会通知这里能够阻止的人。']};
var mLang='en';
function bMsg(){ bStop(); var el=$('#beyondCard'), t=MSG[mLang][1];
  var mail='mailto:cites@nparks.gov.sg?subject='+encodeURIComponent('Wildlife that may be coming to Singapore')+'&body='+encodeURIComponent('I am passing on what my family told me.\n\nWhat they saw:\nWhere, and when:\nWhere it may be going:\n\nI did not see this myself.');
  el.innerHTML='<button class="t-x" data-b="x" aria-label="Close">×</button><div class="b-body m-body"><small>Carry the message</small><b class="m-h">You are the link.</b>'+
    '<p class="b-t">Your family sees what happens at home. You know who to tell here. Wild animals taken there are often shipped through Singapore.</p>'+
    '<a class="m-big wa" href="https://wa.me/6597837782" target="_blank" rel="noopener"><i class="mic"></i><span><b>Speak it. No writing.</b>Send ACRES a voice message in your own language, or forward the photo your family sent.</span></a>'+
    '<a class="m-big" href="tel:18004761600"><i class="tel"></i><span><b>Call NParks: 1800-476-1600</b>The government office for wildlife trade. It says reports are kept strictly confidential.</span></a>'+
    '<a class="m-big" href="tel:+6597837782"><i class="tel"></i><span><b>Call ACRES: 9783 7782</b>Not sure who to tell? Ask ACRES.</span></a>'+
    '<div class="m-what"><small>What really comes to Singapore</small><b>Nobody ships a tiger. They ship what fits in a bag.</b>'+
    '<ul><li><i>42</i><span>animal smuggling cases caught at Singapore’s borders in 2024. Most were pets: birds, puppies, kittens and fish. 18 involved live wildlife.</span></li>'+
    '<li><i>58</i><span>Indian star tortoises in one traveller’s luggage at Changi Airport, August 2024. He was jailed for 16 months.</span></li>'+
    '<li><i>35.7 kg</i><span>of rhino horn in air cargo labelled as furniture fittings, November 2025, on its way to Laos. Singapore’s largest such seizure.</span></li></ul>'+
    '<p>So listen for the small things: birds, tortoises, puppies and kittens, and scales, horn or ivory. And where they are being sent.</p><em>National Parks Board and ICA, 2025 and 2026 releases</em></div>'+
    '<div class="m-home"><small>Send this home to your family</small><div class="m-lang">'+Object.keys(MSG).map(function(k){ return '<button type="button" data-ml="'+k+'"'+(k===mLang?' class="on"':'')+'>'+MSG[k][0]+'</button>'; }).join('')+'</div>'+
    '<p class="m-txt" lang="'+mLang+'">'+esc(t)+'</p><a class="m-send" href="https://wa.me/?text='+encodeURIComponent(t)+'" target="_blank" rel="noopener">Send on WhatsApp ›</a></div>'+
    '<ul class="m-no"><li><b>Do not confront</b> anyone.</li><li><b>Do not buy it</b> to save it.</li><li><b>Do not post it</b> online.</li></ul>'+
    '<p class="m-fine">Can write? <a href="'+mail+'">Email cites@nparks.gov.sg</a>. Family can also report at home: tap their place on the globe for the number. This page sends nothing and stores nothing; you send it yourself, from your own phone. A call or message is not anonymous unless the service says so.</p>'+
    '<div class="b-nav"><button data-b="resume">‹ Back to the places</button><span></span></div></div>';
  el.classList.add('is-msg'); document.body.classList.add('bcard');
  el.hidden=false; el.scrollTop=0; bMarks.forEach(function(mk){ mk.getElement().classList.remove('on'); }); }
$('#beyondCard').addEventListener('click',function(e){ var l=e.target.closest('[data-ml]'); if(l){ mLang=l.dataset.ml; var y=this.scrollTop; bMsg(); this.scrollTop=y; return; }
  var b=e.target.closest('[data-b]'); if(!b) return; var k=b.dataset.b; bStop();
  if(k==='x'){ this.hidden=true; document.body.classList.remove('bcard'); bMarks.forEach(function(mk){ mk.getElement().classList.remove('on'); }); }
  else if(k==='msg') bMsg(); else if(k==='resume') bCard(bIdx<0?0:bIdx);
  else if(k==='next') bCard((bIdx+1)%REPORT.length); else if(k==='prev') bCard((bIdx-1+REPORT.length)%REPORT.length); });
$('#beyondPanel').addEventListener('click',function(e){ if(e.target.closest('[data-b=play]')) bPlay(); else if(e.target.closest('[data-b=msg]')) bMsg(); });

/* ── guided tour: ten stops. Each flies and zooms to a place with one picture, one number, one line, and one question.
      Figures are the ones used elsewhere on the site; the answers follow the page's own call-or-leave guidance. ── */
var RARE=null, ti=-1, tScore={};
var TOUR=[
  {where:'Jalan Lekar',c:[103.7242,1.3866],z:15.4,p:58,b:-20,view:'wild',img:'assets/img/sanctuary-sign.jpg',cr:'Photo: ACRES',n:'15,045',
   t:'calls to one hotline in a year, and <b>3,476 wild animals rescued</b>. Every one of them came through this small centre.',src:'ACRES Annual Report FY2024-25',
   q:'A bird is stuck to a glue trap in your site store.',a:'call',w:'Do not pull it off. ACRES freed 294 animals from glue traps in 2024.'},
  {where:'Mandai',c:[103.79404,1.40371],z:14.4,p:60,b:28,view:'meet',img:'assets/img/hx-mandai.jpg',cr:'Drawn from the report',n:'265',
   t:'wildlife sightings a year beside one building project that has not started yet. In 2023, workers near here found <b>a pangolin asleep in their cable trunking.</b>',src:'iNaturalist, past year · MS News, 22 Dec 2023',
   q:'A pangolin is curled up in your cable trunking at 7am.',a:'call',w:'It is critically endangered. Keep people and vehicles back and call straight away.'},
  {where:'Central Catchment',c:[103.815,1.366],z:13.2,p:46,b:-12,view:'wild',rare:'Banded Surili',n:'40',
   t:'sightings this year of the <b>banded surili</b>, a critically endangered monkey that lives in this canopy and almost nowhere else in Singapore.',src:'iNaturalist, 2026',
   q:'A troop of black-and-white monkeys passes high overhead.',a:'leave',w:'They are passing through. Keep the noise down and let them go.'},
  {where:'Yio Chu Kang',c:[103.82768,1.37007],z:14.6,p:58,b:-30,view:'next',img:'assets/img/life-wash.jpg',cr:'Illustration',n:'7 m',
   t:'from the forest edge to a housing project on record here that has not started. <b>Colugos and mousedeer</b> are logged beside it.',src:'Clearing radar · iNaturalist, past year',
   q:'A colugo is clinging to a tree on your boundary at dusk.',a:'leave',w:'It is resting before it glides. Leave it be and keep lights off it.'},
  {where:'Upper Thomson',c:[103.826,1.381],z:14.4,p:58,b:40,view:'meet',img:'assets/img/hx-sandshrew.jpg',cr:'Drawn from the report',n:'500 g',
   t:'The weight of a baby pangolin <b>found alone on a construction site here</b> in 2017. It was raised by hand and named Sandshrew.',src:'The Straits Times, via NIE, 3 May 2017',
   q:'A baby animal is alone on your site, with no mother in sight.',a:'call',w:'Do not pick it up. Keep people back, send a photo and let ACRES judge.'},
  {where:'Bukit Timah',c:[103.7765,1.3545],z:14.6,p:60,b:-38,view:'next',img:'assets/img/life-toolbox.jpg',cr:'Illustration',n:'0 m',
   t:'The distance from forest of projects on record here that have not started. <b>Brief the crew before the first tree comes down.</b>',src:'Clearing radar · public planning records',
   q:'A snake is curled up under the pallet you need to move.',a:'call',w:'Stop work at that spot and keep people back. Do not try to catch or kill it.'},
  {where:'Pasir Ris',c:[103.92991,1.39577],z:14.6,p:56,b:20,view:'next',img:'assets/img/life-lunch.jpg',cr:'Illustration',n:'6 m',
   t:'from a 36-hectare forest to a building project on record here that has not started. <b>Water monitors</b> are logged beside it.',src:'Clearing radar · iNaturalist, past year',
   q:'A monitor lizard walks across the site and into the drain.',a:'leave',w:'It is passing through. Keep people back and let it go. No call needed.'},
  {where:'Senoko',c:[103.8005,1.4615],z:14.2,p:55,b:15,view:'wild',img:'assets/img/hx-senoko.jpg',cr:'Drawn from the report',n:'1 call',
   t:'A factory worker here saw a python stuck in a drainage pipe and rang ACRES. <b>Six rescuers worked three and a half hours</b> to free it.',src:'Mothership, 3 Oct 2021',
   q:'A python is wedged in a drainage pipe and not moving.',a:'call',w:'Do not pull it free yourself. Call, and keep watch from a distance.'},
  {where:'Pulau Ubin',c:[103.962,1.409],z:13.4,p:50,b:-15,view:'wild',rare:'Straw-headed Bulbul',n:'243',
   t:'sightings this year of the <b>straw-headed bulbul</b>, a critically endangered songbird. Singapore is one of the last places it is still heard.',src:'iNaturalist, 2026',
   q:'You photograph one singing by the jetty.',a:'leave',w:'It needs nothing from you. Log it, but keep the exact spot to yourself: it is trapped for the song-bird trade.'},
  {where:'Your site',c:[103.82,1.352],z:11.2,p:48,b:0,view:'meet',img:'assets/img/illus-watch-a.jpg',cr:'Illustration',n:'Now yours',
   t:'Every glow on this map is wildlife logged beside a building project. <b>See what lives beside yours.</b>',
   acts:'<div class="t-acts"><button data-t="near">◎ Check near me</button><button data-t="beyond">Zoom out: beyond Singapore</button></div>'}
];
function tourQuiz(s,i){ if(!s.q) return ''; var done=tScore[i];
  return '<div class="t-q'+(done?' done '+(done==='ok'?'ok':'no'):'')+'"><span>Would you call? '+esc(s.q)+'</span><div><button data-t="ans" data-a="call"'+(s.a==='call'?' data-right="1"':'')+'>Call ACRES</button><button data-t="ans" data-a="leave"'+(s.a==='leave'?' data-right="1"':'')+'>Leave it be</button></div>'+
    '<p><b>'+(s.a==='call'?'Call ACRES.':'Leave it be.')+'</b> '+esc(s.w)+'</p></div>'; }
function tourShow(i){ ti=i; var s=TOUR[i], el=$('#tour'); document.body.classList.add('touring'); closeDrawer(); if(pop) pop.remove();
  if(s.view){ if(s.view==='next') loadRadar(); F.view=s.view; press('#fView','view',F.view); draw(); }
  map.flyTo({center:s.c,zoom:s.z,pitch:s.p||50,bearing:s.b||0,duration:SHOT?0:2600,essential:true});
  var img=s.img, cr=s.cr, qs=TOUR.filter(function(x){return x.q;}).length, right=Object.keys(tScore).filter(function(k){return tScore[k]==='ok';}).length;
  if(s.rare&&RARE){ var sp=RARE.species.filter(function(x){return x.name===s.rare;})[0]; if(sp){ img=sp.photo[0]; cr='Photo '+sp.photo[1].replace('some rights reserved ','').replace(/,?\s*uploaded by.*$/,''); } }
  el.innerHTML=(img?'<div class="t-im" style="background-image:url('+esc(img)+')">'+(cr?'<span>'+esc(cr)+'</span>':'')+'</div>':'')+
    '<div class="t-tx"><small>Stop '+(i+1)+' of '+TOUR.length+' · '+esc(s.where)+'</small><b class="t-n">'+s.n+'</b><p>'+s.t+'</p>'+(s.src?'<em>'+esc(s.src)+'</em>':'')+tourQuiz(s,i)+
    (i===TOUR.length-1&&Object.keys(tScore).length?'<p class="t-score">You got <b>'+right+' of '+qs+'</b> right.</p>':'')+(s.acts||'')+
    '<div class="t-nav"><button data-t="prev" aria-label="Previous stop"'+(i?'':' disabled')+'>‹</button><i>'+TOUR.map(function(_,k){return '<u class="'+(k===i?'on':'')+'"></u>';}).join('')+'</i>'+
    (i<TOUR.length-1?'<button data-t="next" class="go">Next ›</button>':'<button data-t="end" class="go">Explore on my own ›</button>')+'</div></div>'+
    '<button class="t-x" data-t="end" aria-label="End the tour">×</button>';
  el.hidden=false; el.scrollTop=0; }
function tourEnd(){ if(ti<0) return; ti=-1; document.body.classList.remove('touring'); $('#tour').hidden=true; }
$('#tour').addEventListener('click',function(e){ var b=e.target.closest('[data-t]'); if(!b) return; var t=b.dataset.t;
  if(t==='ans'){ var q=b.closest('.t-q'); if(q.classList.contains('done')) return; var ok=!!b.dataset.right; tScore[ti]=ok?'ok':'no'; q.classList.add('done',ok?'ok':'no'); b.classList.add('picked'); return; }
  if(t==='next') tourShow(ti+1); else if(t==='prev') tourShow(ti-1); else if(t==='end') tourEnd(); else if(t==='near'){ tourEnd(); $('#xLoc').click(); } else if(t==='report'){ tourEnd(); toReport(); } else if(t==='beyond'){ tourEnd(); enterBeyond(); } });
$('#xTour').addEventListener('click',function(){ if(!ready) return; if(!explore) enter(true); tScore={}; tourShow(0); });
document.addEventListener('keydown',function(e){ if(ti<0) return; if(e.key==='ArrowRight'&&ti<TOUR.length-1) tourShow(ti+1); else if(e.key==='ArrowLeft'&&ti>0) tourShow(ti-1); else if(e.key==='Escape') tourEnd(); });

document.addEventListener('click',function(e){ var a=e.target.closest&&e.target.closest('.wm a[href="#report"]'); if(!a) return;
  if(a.dataset.loc) window.dispatchEvent(new CustomEvent('bev:site',{detail:a.dataset.loc})); toReport(e); });
$('#xLoc').addEventListener('click',function(){ var b=this; if(!navigator.geolocation){ b.textContent='Location not available'; return; } b.textContent='Finding you…';
  navigator.geolocation.getCurrentPosition(function(p){ b.textContent='◎ Near me'; var y=p.coords.latitude, x=p.coords.longitude, best=-1, bd=1e9;
    sites.forEach(function(s,i){ var d=dist(y,x,s[1],s[0]); if(d<bd){ bd=d; best=i; } });
    if(best<0||bd>1500){ map.flyTo({center:[x,y],zoom:14.5}); show([x,y],'<div class="pp"><div class="tx"><small>Your location</small><b>No mapped project within 1.5 km</b><span>Zoom in to see what has been logged around you.</span><a class="rp" href="#report" data-loc="'+y+','+x+'">Found an animal here? What to do ›</a></div></div>'); return; }
    map.jumpTo({center:[sites[best][0],sites[best][1]],zoom:15,pitch:52}); popProj(best);
  }, function(){ b.textContent='Location not available'; }, {timeout:10000}); });
document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&explore) leave(); });
$$('#fGroup button').forEach(function(b){b.addEventListener('click',function(){F.g=b.dataset.g;press('#fGroup','g',F.g);draw();});});
$$('#fView button').forEach(function(b){b.addEventListener('click',function(){F.view=b.dataset.view;F.ord=null;F.who=null;press('#fView','view',F.view);if(pop)pop.remove();draw();});});
$('#xTop').addEventListener('click',function(e){ var b=e.target.closest('button[data-i]'); if(!b) return; var i=+b.dataset.i; map.jumpTo({center:[sites[i][0],sites[i][1]],zoom:Math.max(map.getZoom(),14.4)}); popProj(i); });
$$('#fPlace button').forEach(function(b){b.addEventListener('click',function(){var p=b.dataset.p.split(',');map.flyTo({center:[+p[0],+p[1]],zoom:+p[2]-(phone()?.6:0),pitch:52,bearing:-10,speed:.8,curve:1.5});});});

/* ── rare sightings ── */
function rare(d){ RARE=d;
  var mon=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var date=function(s){ if(!s) return 'unknown'; var a=s.split('-'); return (+a[2])+' '+mon[+a[1]-1]+' '+a[0]; };
  $('#rWeek').textContent=fmt(d.week);
  $('#rGrid').innerHTML=d.species.map(function(s,i){
    return '<a class="sp'+(i>=12?' sp-x':'')+'" href="spot.html#t'+s.id+'" style="--d:'+(i%6*.06)+'s"><div class="im" style="background-image:url('+esc(s.photo[0])+')"><span class="pill '+s.st+'">'+esc(s.status)+'</span></div><div class="tx">'+
      '<h3>'+esc(s.name)+'</h3><span class="sci">'+esc(s.sci)+'</span>'+
      '<div class="n"><b>'+fmt(s.year)+'</b><span>logged in Singapore<br>in '+d.year+'</span></div>'+
      '<div class="meta"><b>'+fmt(s.all)+'</b> on record in all · last on <b>'+date(s.last)+'</b></div>'+
      '<div class="cr">'+esc(s.auth.replace(/^THE SINGAPORE RED DATA BOOK$/,'Singapore Red Data Book'))+' · Photo '+esc(s.photo[1].replace('some rights reserved ','').replace(/,?\s*uploaded by.*$/,''))+'</div><span class="more">How to spot one ›</span></div></a>'; }).join('');
  var rest=d.species.length-12, rb=$('#rAll');
  if(rest>0&&rb){ rb.hidden=false; rb.innerHTML='Show '+rest+' more threatened animals <span>›</span>';
    rb.addEventListener('click',function(){ $('#rGrid').classList.add('all'); $$('.sp-x').forEach(function(el){el.classList.add('in');}); rb.hidden=true; }); }
  $('#rFine').innerHTML='<b>About these cards.</b> The '+d.species.length+' most threatened native animals with records in Singapore on iNaturalist, out of '+fmt(d.species_total)+' threatened native species logged here. Status is as listed by the authority named on each card. Snapshot of '+date(d.built)+'; '+fmt(d.ytd)+' such sightings logged in '+d.year+' so far.';
  if('IntersectionObserver' in window&&!SHOT){ var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.15}); $$('.sp').forEach(function(el){io.observe(el);}); }
  else $$('.sp').forEach(function(el){el.classList.add('in');});
  if(SHOT) return; var d7=new Date(Date.now()-7*864e5).toISOString().slice(0,10);
  fetch(INAT+'observations?place_id=6734&threatened=true&native=true&verifiable=true&taxon_id=1&per_page=0&d1='+d7,{headers:{Accept:'application/json'}}).then(function(r){return r.json();}).then(function(j){ if(j.total_results!=null) $('#rWeek').textContent=fmt(j.total_results); }).catch(function(){});
}

var DV='?t='+Math.floor(Date.now()/36e5);   // hourly stamp, so a refreshed snapshot is picked up
Promise.all([fetch('assets/data/sites.json'+DV).then(function(r){return r.json();}),fetch('assets/data/sightings.json'+DV).then(function(r){return r.json();}),fetch('assets/data/forecast.json'+DV).then(function(r){return r.json();}).catch(function(){return null;})]).then(function(a){
  sites=a[0].pts; var fe=a[2]&&a[2].ledger&&a[2].ledger.filter(function(e){return e.p&&e.n===sites.length;}).pop();
  if(fe){ var MO=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], dd=function(x){var p=x.split('-');return (+p[2])+' '+MO[+p[1]-1];}; FC={w:dd(fe.from)+' to '+dd(fe.to)}; sites.forEach(function(s,i){ s[7]=fe.p[i]/100; }); }
  SPEC=a[0].species||[]; Q=a[0].quantiles||Q; YEAR_USED=a[0].year_used||0; sites.forEach(function(s,i){ var k=Math.floor(s[1]/CELL)+'|'+Math.floor(s[0]/CELL); (grid[k]=grid[k]||[]).push(i); });
  lastId=a[1].last_id||0; add(a[1].obs); refresh(); card(); poll();
});
fetch('assets/data/rare.json'+DV).then(function(r){return r.json();}).then(rare);
})();
