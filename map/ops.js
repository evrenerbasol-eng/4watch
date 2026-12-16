'use strict';
/* 4WATCH Marine operations panel. Groups the existing controls and adds free releases of D-90 and R-90. */
(function boot(){
 if(typeof PANE!=='undefined'&&PANE)return;
 const $=id=>document.getElementById(id),el=(t,a={},h='')=>{const e=document.createElement(t);for(const k in a)e.setAttribute(k,a[k]);e.innerHTML=h;return e};
 const O=window.__ops;if(!O){setTimeout(boot,60);return}const map=O.map,empty={type:'FeatureCollection',features:[]};
 const check=(id,on)=>{const c=$(id);if(c&&c.checked!==on){c.checked=on;c.dispatchEvent(new Event('change'))}};
 // frame
 const grid=el('div',{id:'opsgrid','aria-hidden':'true'});$('map').append(grid);
 $('gridbtn').onclick=e=>{const on=grid.hidden;grid.hidden=!on;$('gridbtn').setAttribute('aria-pressed',String(on))};
 const layers=on=>{document.body.classList.toggle('lyr-open',on);$('tog').setAttribute('aria-expanded',String(on))};
 $('tog').onclick=e=>{e.stopImmediatePropagation();layers(!document.body.classList.contains('lyr-open'))};
 $('panelbtn').onclick=()=>{const off=document.body.classList.toggle('panel-off');$('panelbtn').setAttribute('aria-pressed',String(!off))};
 // planned fleet and test spills stay quiet until a tab needs them
 let fleetOn=false;const slp=map.setLayoutProperty.bind(map);const want={};
 map.setLayoutProperty=(id,k,v)=>{if(k==='visibility'&&id.startsWith('pl-')){want[id]=v;if(!fleetOn)v='none'}if(k==='visibility'&&id.startsWith('mt-')&&!testOn)v='none';return slp(id,k,v)};
 const MT=['mt-fpB','mt-fpC','mt-ev','mt-det','mt-al'];let testOn=false;function test(on){testOn=on;window.__noTest=!on;if(on)setTimeout(()=>O.setHour(O.getT()),0);check('mt-on',on);MT.forEach(id=>map.getLayer(id)&&slp(id,'visibility',on?'visible':'none'))};
 const PLN=['pl-cov','pl-sec','pl-sp','pl-loop','pl-land','pl-ln','pl-pt'];
 function fleet(on){fleetOn=on;window.__noFleet=!on;if(on)setTimeout(()=>O.setHour(O.getT()),0);document.body.classList.toggle('fleet-on',on);PLN.forEach(id=>map.getLayer(id)&&slp(id,'visibility',on?(want[id]||'visible'):'none'))}
 // panel
 const MODES=[['','None'],['l-risk','Probability of unseen oil','rk-box'],['l-pz','Performance zones','pz-box'],['l-as','Patrols, drones and ships','as-box'],['l-di','Detection index','di-box'],['l-zn','Zones by land node','zn-box'],['l-ai','Ship traffic from satellite','ai-box'],['l-tr','Ship-use map','tr-box'],['l-orc','Fleet orchestrator']];
 const ops=el('section',{class:'card',id:'ops','aria-label':'Operations'},`
  <div class="tabs" role="tablist">${[['release','Release'],['spill','Spill'],['fleet','Fleet'],['coverage','Coverage'],['test','Test']].map(([k,n])=>`<button type="button" role="tab" data-op="${k}" aria-selected="false">${n}</button>`).join('')}</div>
  <div class="body" data-for="release">
   <p>Release devices anywhere on the sea and move the time bar to see where the currents take them.</p>
   <div class="f"><span>Device</span><div class="seg" data-k="dev"><button data-v="D" type="button">D-90 drifter</button><button data-v="R" type="button">R-90 relay</button></div></div>
   <div class="f"><span>Units</span><div class="seg" data-k="n"><button data-v="1" type="button">1</button><button data-v="8" type="button">8</button><button data-v="25" type="button">25</button><button data-v="50" type="button">50</button></div></div>
   <div class="f"><span>Pattern</span><div class="seg" data-k="pat"><button data-v="cluster" type="button">Cluster</button><button data-v="line" type="button">Line</button></div></div>
   <div class="f"><span>Spread</span><div class="seg" data-k="km"><button data-v="2" type="button">2 km</button><button data-v="10" type="button">10 km</button><button data-v="30" type="button">30 km</button></div></div>
   <div class="f"><span>Wind share</span><div class="seg" data-k="al"><button data-v="0" type="button">0%</button><button data-v="0.015" type="button">1.5%</button><button data-v="0.03" type="button">3%</button></div></div>
   <div class="go"><button class="b1" id="relgo" type="button" aria-pressed="false">Place on the map</button><button class="b2" id="relclr" type="button">Clear</button></div>
   <div class="st"><div><b id="r-at">0</b>at sea</div><div><b id="r-lk">–</b>linked to land</div><div><b id="r-sh">0</b>ashore</div></div>
   <div id="dlegend"><span><i style="background:#56DDA0"></i>linked to land</span><span><i style="background:#ffd166"></i>storing data</span><span><i style="background:#ff7a3d"></i>ashore</span></div>
   <p class="note" id="relnote">Simulation on recorded Copernicus currents and wind, 30 Oct to 29 Nov 2026. Radio links use planning ranges.</p>
  </div>
  <div class="body" data-for="coverage"><div class="modes">${MODES.map(([id,n])=>`<button type="button" data-m="${id}" aria-pressed="${!id}"><i></i>${n}</button>`).join('')}</div><div id="covbox"></div></div>
  <div class="body" data-for="fleet" style="padding-bottom:4px"><p>The planned fleet: 400 pieces a day in six zones. Pick a zone to follow it.</p></div>`);
 const rcol=$('rcol');rcol.prepend(ops);
 const cov=ops.querySelector('#covbox');MODES.forEach(m=>{if(m[2]&&$(m[2]))cov.append($(m[2]));const c=m[0]&&$(m[0]);if(c&&c.closest('.lyr'))c.closest('.lyr').style.display='none'});
 function mode(id){MODES.forEach(m=>m[0]&&m[0]!==id&&check(m[0],false));if(id)check(id,true);ops.querySelectorAll('[data-m]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.m===id)));check('l-speed',!id)}
 ops.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>mode(b.dataset.m));
 let tab='';
 function open(k){if(k===tab)return;const was=tab;tab=k;rcol.dataset.op=k;ops.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.op===k)));
  ops.querySelectorAll('.body').forEach(b=>b.hidden=b.dataset.for!==k);rcol.scrollTop=0;place(false);
  if(was==='coverage')mode('');
  fleet(k==='fleet'||k==='spill');test(k==='test');if(k!=='spill'&&$('sp-place').classList.contains('arm'))$('sp-place').click()}
 ops.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>open(b.dataset.op));
 // free release
 const set={dev:'D',n:'25',pat:'cluster',km:'10',al:'0'};
 ops.querySelectorAll('.seg').forEach(s=>{const k=s.dataset.k,sync=()=>s.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===set[k])));s.onclick=e=>{const b=e.target.closest('button');if(!b)return;set[k]=b.dataset.v;sync()};sync()});
 let field=null,loading=null,placing=false;const runs=[]; // one simulation per release so each keeps its own wind share
 const LIM=400,count=()=>runs.reduce((a,r)=>a+r.sim.size,0);
 const note=t=>{$('relnote').textContent=t};
 async function ocean(){if(field)return field;if(!loading)loading=OceanField.load('data/').catch(e=>{loading=null;throw e});return field=await loading}
 function place(on){placing=on;window.__placing=on;const b=$('relgo');b.setAttribute('aria-pressed',String(on));b.textContent=on?'Click the sea · done':'Place on the map';map.getCanvas().style.cursor=on?'crosshair':'';if(on)ocean().catch(()=>note('The current data could not be loaded.'))}
 $('relgo').onclick=()=>place(!placing);$('relclr').onclick=()=>{runs.length=0;draw()};
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&placing)place(false)});
 async function release(lon,lat){const f=await ocean(),n=Math.min(+set.n,LIM-count()),km=+set.km;if(n<=0){note('The limit of '+LIM+' units is reached. Clear to start again.');return}
  const sim=DrifterSimulation.create(f,{alpha:+set.al,limit:n,stepMinutes:30}),h=Math.min(f.nt-1,Math.round(O.getT())),cx=111.32*Math.cos(lat*Math.PI/180);let tries=0;
  for(let i=0;sim.size<n&&tries<n*12;tries++){let dx=0,dy=0;if(n>1){if(set.pat==='line'){const u=(i%n)/(n-1)-.5;dx=u*km*2*.82;dy=u*km*2*.57;i++;if(tries>=n)break}else{const a=Math.random()*6.283,r=km*Math.sqrt(Math.random());dx=r*Math.cos(a);dy=r*Math.sin(a)}}
   sim.add(h,lon+dx/cx,lat+dy/110.57)}
  if(!sim.size){note('That point is on land or outside the model. Click open sea.');return}
  runs.push({sim,dev:set.dev});note(sim.size+' '+(set.dev==='D'?'D-90':'R-90')+' released. Press play to let them drift.');draw()}
 map.on('click',e=>{if(placing)release(e.lngLat.lng,e.lngLat.lat)});
 const km2=(a,b)=>{const x=(a.lon-b.lon)*111.32*Math.cos(a.lat*Math.PI/180),y=(a.lat-b.lat)*110.57;return x*x+y*y};
 let last=-1;
 function draw(){if(!map.getSource('my-pt'))return;const t=O.getT();last=t;const P=[],trail=[];
  if(field)for(const r of runs){const h=Math.max(0,Math.min(field.nt-1,Math.floor(t))),now=r.sim.at(h),hist=[24,18,12,6,3].filter(k=>h-k>=0).map(k=>r.sim.at(h-k));
   now.forEach((p,i)=>{P.push({...p,dev:r.dev});const c=hist.map(q=>q.find(x=>x.id===p.id)).filter(Boolean).map(q=>[q.lon,q.lat]);c.push([p.lon,p.lat]);if(c.length>1)trail.push({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:c}})})}
  const A=P.filter(p=>p.state==='drifting'),rg=(a,b)=>a.dev==='R'&&b.dev==='R'?5:a.dev==='R'||b.dev==='R'?3:1.5;
  const q=[],lines=[];A.forEach(p=>{let best=null,bd=1e9;for(const s of O.stations){const r=(p.dev==='R'?s.r:s.d)||0;if(!r)continue;const d=km2(p,s);if(d<=r*r&&d<bd){bd=d;best=s}}if(best){p.ok=1;q.push(p);if(A.length<120)lines.push([[p.lon,p.lat],[best.lon,best.lat]])}});
  while(q.length){const a=q.pop();for(const b of A)if(!b.ok){const r=rg(a,b);if(km2(a,b)<=r*r){b.ok=1;q.push(b);lines.push([[a.lon,a.lat],[b.lon,b.lat]])}}}
  map.getSource('my-pt').setData({type:'FeatureCollection',features:P.map(p=>({type:'Feature',properties:{s:p.state==='drifting'?(p.ok?1:0):2,d:p.dev},geometry:{type:'Point',coordinates:[p.lon,p.lat]}}))});
  map.getSource('my-tr').setData({type:'FeatureCollection',features:trail});map.getSource('my-ln').setData({type:'FeatureCollection',features:lines.map(c=>({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:c}}))});
  $('r-at').textContent=A.length;$('r-sh').textContent=P.filter(p=>p.state==='beached').length;$('r-lk').textContent=A.length?Math.round(100*A.filter(p=>p.ok).length/A.length)+'%':'–'}
 function layersUp(){for(const k of['my-tr','my-ln','my-pt'])map.addSource(k,{type:'geojson',data:empty});
  map.addLayer({id:'my-tr',type:'line',source:'my-tr',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#c9f7e2','line-width':1.4,'line-opacity':.45}});
  map.addLayer({id:'my-ln',type:'line',source:'my-ln',paint:{'line-color':'#56DDA0','line-width':1,'line-opacity':.5,'line-dasharray':[2,2]}});
  map.addLayer({id:'my-pt',type:'circle',source:'my-pt',paint:{'circle-radius':['interpolate',['linear'],['zoom'],4,['match',['get','d'],'R',5,3.2],9,['match',['get','d'],'R',9,6]],'circle-color':['match',['get','s'],1,'#56DDA0',0,'#ffd166','#ff7a3d'],'circle-stroke-color':['match',['get','d'],'R','#eafff6','#061B21'],'circle-stroke-width':['match',['get','d'],'R',2,1.2]}});
  setInterval(()=>{const t=Math.floor(O.getT());if(runs.length&&t!==Math.floor(last))draw()},90)}
 window.Ops={open,mode,release,place,fleet};
 // rail with the D-90, R-90, network and ground panels
 const rail=el('div',{id:'fleet',hidden:'',lang:'en'});$('map').append(rail);
 MarineFleet.mount(rail,[fetch('../observe/fleet.html'),fetch('../observe/fleet.css'),fetch('../observe/data/fleet-preview.json')],O.stations,{
  drop(){document.body.classList.remove('panel-off');open('release');place(true)},closeLayers(){layers(false)},
  locate(s){map.easeTo({center:[s.lon,s.lat],zoom:Math.max(map.getZoom(),7),duration:650})}}).catch(e=>console.warn('rail',e));
 open('release');
 function start(){if(!O.ready()||!map.getLayer('pl-pt'))return setTimeout(start,120);layersUp();
  ['l-blind','l-stu','r15','r57'].forEach(id=>check(id,false));test(false);fleet(false);map.getLayer('box')&&slp('box','visibility','none');
  document.querySelectorAll('[data-cat]').forEach(c=>{if(c.checked&&c.dataset.cat!=='water'&&c.dataset.cat!=='port'){c.checked=false;c.dispatchEvent(new Event('change'))}});
  const at=document.querySelector('.maplibregl-ctrl-attrib');if(at){at.classList.add('maplibregl-compact');at.classList.remove('maplibregl-compact-show');at.removeAttribute('open')}
  O.setHour(240);const W=map.getContainer().clientWidth;map.jumpTo({center:[59.25,22.95],zoom:6.0+Math.log2(Math.max(700,W)/1440)});window.__opsUser=1;window.__opsReady=1}
 start();
})();
