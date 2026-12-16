// Illustrative motion only. No readings, coverage or deliveries are inferred here.
export function mountSignalDisplay(panel){
  const get=id=>panel.querySelector('#'+id);
  const display=get('signalView'), pause=get('signalPlay');
  const sender=display.querySelector('[data-sender]'),receiver=display.querySelector('[data-receiver]');
  const arc=get('contactArc'),trail=get('contactTrail'),point=get('contactPoint'),ink=get('contactInk');
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const bottom=111, stepTime=2.5, tau=Math.PI*2;
  // x, nominal height, travel, cycles per loop, phase. The shore endpoint stays fixed.
  const poles=[
    [24,57,10,2,0.58], [48,35,10,3,4.33], [72,71,12,2,1.27],
    [96,44,11,3,3.05], [120,61,10,2,4.52],
    [154,76,10,3,0.44], [181,48,12,2,3.91], [208,63,10,3,2.01],
    [248,82,0,0,0]
  ];
  const hops=[[3,5],[5,7],[7,8],[0,2],[2,4],[4,6],[6,8],[1,3]];
  // The loop begins with a drifter handing a packet to a relay.
  const period=stepTime*hops.length;
  const attr=(obj,k,v)=>obj.setAttribute(k,v);
  const fix=x=>Math.round(x*100)/100;
  const clamp=u=>Math.min(1,Math.max(0,u));
  const ease=u=>clamp(u)**2*(3-2*clamp(u));
  const fade=(el,n)=>attr(el,'opacity',fix(clamp(n)));
  function svg(to,tag,attrs){
    const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [k,v] of Object.entries(attrs))attr(el,k,v);
    to.appendChild(el);return el;
  }
  let ticks='';
  for(let x=12;x<=267;x+=4)ticks+='M'+x+' 111v-'+(x%12===0?4:2);
  attr(get('signalTicks'),'d',ticks);
  const nodes=poles.map(([x,h,amount,rate,phase],index)=>{
    const relay=index>=5&&index<=7, shore=index===8;
    const name=shore?'SHORE':relay?'R-90':'D-90';
    const line=svg(get('poles'),'rect',{x:x-.55,width:1.1,fill:'url(#poleTint)'});
    const root=svg(get('signalNodes'),'g',{'data-kind':name});
    const halo=svg(root,'circle',{r:17,fill:'url(#linkHalo)'});
    const ripple=svg(root,'circle',{fill:'none',stroke:'#74e7b8','stroke-width':.75});
    const ring=svg(root,'circle',{fill:'none',stroke:'#76e8b0','stroke-width':.88});
    const glow=svg(root,'circle',{r:8,fill:'url(#capGlow)'});
    const tip=svg(root,'rect',{x:-2.15,y:-2.15,width:4.3,height:4.3,rx:.55,fill:'#82f2d6'});
    if(relay)svg(root,'rect',{x:-3.75,y:-3.75,width:7.5,height:7.5,rx:1,stroke:'#84f1d5','stroke-opacity':.67,fill:'none','stroke-width':.72});
    if(shore)svg(root,'path',{d:'M-5.5-2v-3.5H-2M2-5.5h3.5V-2M5.5 2v3.5H2M-2 5.5h-3.5V2',fill:'none',stroke:'#96edd7','stroke-width':1});
    return {x,h,amount,rate,phase,name,root,line,halo,ripple,ring,glow,tip};
  });
  let lastHop=-1;
  function paint(seconds){
    const t=((seconds%period)+period)%period, beat=t/stepTime;
    const idx=Math.floor(beat), u=beat-idx, [src,dst]=hops[idx];
    const a=nodes[src],b=nodes[dst],phi=tau*t/period;
    if(idx!==lastHop){
      sender.textContent=a.name; receiver.textContent=b.name;
      attr(ink,'x1',a.x);attr(ink,'x2',b.x);
      lastHop=idx;
    }
    const active=ease(u/.17)*ease((1-u)/.19);
    const capture=ease((u-.49)/.19)*ease((1-u)/.23);
    const pulse=ease((u-.58)/.42);
    nodes.forEach((n,i)=>{
      const f=phi*n.rate+n.phase;
      const wave=.78*Math.sin(f)+.22*Math.sin(phi*(n.rate+2)+n.phase*1.37);
      const contact=i===dst?capture:i===src?active*ease((.82-u)/.32):0;
      const strength=n.h+n.amount*wave+(n.amount?contact*2.35:0);
      n.y=fix(bottom-strength);
      attr(n.root,'transform','translate('+n.x+' '+n.y+')');
      attr(n.line,'y',n.y+4.9);
      attr(n.line,'height',fix(bottom-n.y-4.9));
      fade(n.line,.63+strength*.0025+contact*.19);
      fade(n.glow,.5+contact*.48);attr(n.glow,'r',fix(7.2+3.7*contact));
      attr(n.tip,'fill',contact>.6?'#d2fff0':'#7fead2');
      fade(n.halo,i===dst?active*.84:i===src?contact*.5:0);
      fade(n.ring,i===dst?active*.48+capture*.36:i===src?contact*.32:0);
      attr(n.ring,'r',fix(i===dst?12.7-2.3*capture:7.5+contact*.8));
      fade(n.ripple,i===dst?.55*(1-pulse)*ease((u-.58)/.10):0);
      attr(n.ripple,'r',fix(10+8*pulse));
    });
    // A shallow, transient link. Endpoints track the two signal tips every frame.
    const cx=(a.x+b.x)*.5,cy=Math.max(7,Math.min(a.y,b.y)-15);
    const at=v=>[fix(a.x+(b.x-a.x)*v),fix((1-v)**2*a.y+2*(1-v)*v*cy+v*v*b.y)];
    attr(arc,'d','M'+a.x+' '+a.y+'Q'+cx+' '+cy+' '+b.x+' '+b.y);
    fade(arc,active*.72);
    const travel=clamp((u-.16)/.51);
    const q=travel*.74+ease(travel)*.26;
    const pos=at(q),near=at(Math.max(0,q-.15)),mid=at(Math.max(0,q-.075));
    attr(point,'transform','translate('+pos.join(' ')+')');
    attr(trail,'d','M'+near.join(' ')+'L'+mid.join(' ')+'L'+pos.join(' '));
    const light=ease((u-.15)/.075)*ease((.71-u)/.07);
    fade(point,light);fade(trail,light*.68);
  }
  let time=.99, paused=motion.matches, raf=0, prior=null;
  function frame(now){
    if(prior===null)prior=now;
    if(now-prior>=1000/30-.65){
      time=(time+Math.min(94,now-prior)/1000)%period;
      prior=now;paint(time);
    }
    raf=requestAnimationFrame(frame);
  }
  function sync(){
    const stop=panel.hidden||document.hidden||paused;
    if(stop&&raf){cancelAnimationFrame(raf);raf=0;prior=null}
    if(!stop&&!raf)raf=requestAnimationFrame(frame);
    const label=paused?'Play signal animation':'Pause signal animation';
    pause.classList.toggle('is-paused',paused);
    attr(pause,'title',label);attr(pause,'aria-label',label);
  }
  pause.addEventListener('click',()=>{paused=!paused;sync()});
  const reduce=e=>{paused=e.matches;sync()};
  if(motion.addEventListener)motion.addEventListener('change',reduce);else motion.addListener(reduce);
  document.addEventListener('visibilitychange',sync);
  new MutationObserver(sync).observe(panel,{attributes:true,attributeFilter:['hidden']});
  paint(time);sync();
}
