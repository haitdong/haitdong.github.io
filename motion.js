const clip=document.querySelector('video'), control=document.querySelector('#motion'), preference=matchMedia('(prefers-reduced-motion: reduce)');
function sync(){control.textContent=clip.paused?'Play animation':'Pause animation';}
control.hidden=false;control.addEventListener('click',()=>clip.paused?clip.play().catch(sync):clip.pause());
clip.addEventListener('play',sync);clip.addEventListener('pause',sync);clip.addEventListener('error',()=>control.hidden=true);
preference.addEventListener('change',e=>{if(e.matches)clip.pause()});if(!preference.matches)clip.play().catch(sync);
