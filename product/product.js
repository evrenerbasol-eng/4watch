(()=>{const t=document.querySelector('.time svg'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const io=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting&&e.target.classList.add('on')),{threshold:.35});document.querySelectorAll('.slide').forEach(s=>io.observe(s));
function f(){const r=t.getBoundingClientRect(),H=innerHeight,k=still?1:Math.max(0,Math.min(1,(H-r.top)/(H*.5+r.height)));const p=Math.min(1,k/.6);t.style.setProperty('--p',p);t.style.setProperty('--d',p>.98?1:0);t.style.setProperty('--q',Math.max(0,Math.min(1,(k-.58)/.34)))}
if(t){addEventListener('scroll',()=>requestAnimationFrame(f),{passive:true});addEventListener('resize',f);f()}})();
