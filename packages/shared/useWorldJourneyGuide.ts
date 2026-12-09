import {useEffect,useState} from 'react';

export const WORLD_JOURNEY_STEPS=[
 {id:'pack',title:'A little you.\nIn a bottle.',copy:'Pick 3 questions. Pack your answers.',beats:10},
 {id:'city',title:'You choose\nthe first city.',copy:'Your bottle starts somewhere you love.',beats:9},
 {id:'door',title:'5 friends.\nOne open door.',copy:'Invite 5 friends to join. Your adventure opens.',beats:15},
 {id:'drift',title:'10 cities.\n10 days.',copy:'We pick the route. A new city every day.',beats:16},
 {id:'match',title:'Someone opens it.\nA Roamie begins.',copy:'They answer your 3 questions. Match 2 to connect.',beats:10},
] as const;
export const JOURNEY_TICK_MS=400;
export const JOURNEY_ANSWERS=['Coffee','Mountains','Sunset'];
export const JOURNEY_CITIES=[
 {name:'Tokyo',flag:'🇯🇵',x:40,y:90},{name:'Paris',flag:'🇫🇷',x:100,y:55},
 {name:'Rome',flag:'🇮🇹',x:160,y:90},{name:'London',flag:'🇬🇧',x:220,y:55},
 {name:'Rio',flag:'🇧🇷',x:280,y:90},{name:'Seoul',flag:'🇰🇷',x:280,y:235},
 {name:'Bangkok',flag:'🇹🇭',x:220,y:270},{name:'Nairobi',flag:'🇰🇪',x:160,y:235},
 {name:'Sydney',flag:'🇦🇺',x:100,y:270},{name:'Lisbon',flag:'🇵🇹',x:40,y:235},
] as const;
export const journeyRouteSVG=(active:number)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 330"><ellipse cx="160" cy="166" rx="125" ry="103" fill="#151b24" stroke="#374350"/><ellipse cx="160" cy="166" rx="65" ry="103" fill="none" stroke="#2d3946"/><path d="M40 166h240M55 120h210M55 212h210" stroke="#2d3946"/><path d="M40 90Q70 20 100 55T160 90T220 55T280 90Q320 165 280 235Q250 305 220 270T160 235T100 270T40 235Q0 165 40 90" stroke="#9680bd" stroke-width="1.5" stroke-dasharray="4 7" fill="none"/>${JOURNEY_CITIES.map((p,i)=>`<circle cx="${p.x}" cy="${p.y}" r="${i===active?15:11}" fill="${i<=active?'#d5f88f':'#242938'}" stroke="${i<=active?'#d5f88f':'#6c6082'}"/><text x="${p.x}" y="${p.y+4}" text-anchor="middle" fill="${i<=active?'#172116':'#b9aacb'}" font-family="sans-serif" font-size="10" font-weight="700">${i+1}</text>`).join('')}</svg>`;
export const journeyCitySVG=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 330"><circle cx="160" cy="151" r="109" fill="#211d34"/><circle cx="233" cy="91" r="24" fill="#c8beff" opacity=".5"/><path d="M43 254h234" stroke="#817696" stroke-width="2"/><path d="M62 254V155h43v99m-32-78h20m-20 22h20m-20 22h20m122 34V135h38v119m-27-97h15m-15 22h15m-15 22h15" stroke="#a69ac1" stroke-width="3" fill="#302943"/><path d="m123 254 37-166 37 166m-60-62h46m-53 33h60m-44-77h28M160 63v26" fill="none" stroke="#d5f88f" stroke-width="4" stroke-linecap="round"/><path d="m122 228 38-36 38 36m-58-52 20-28 20 28" stroke="#90a36c" stroke-width="2" fill="none"/><path d="M52 270q108 15 216-1" stroke="#527b94" fill="none"/><path d="m74 75 3 6 6 3-6 3-3 6-3-6-6-3 6-3Z" fill="#d5f88f"/></svg>`;

/** Educational only: never creates a bottle, credits an invite, or consumes a play. */
export function useWorldJourneyGuide(reduced:boolean){
 const [frame,setFrame]=useState({step:0,tick:0,finished:false,run:0}),[paused,setPaused]=useState(false);
 const last=WORLD_JOURNEY_STEPS.length-1;
 useEffect(()=>{
  if(reduced||paused||frame.finished)return;
  const timer=setInterval(()=>setFrame(f=>{
   if(f.finished)return f;
   if(f.tick+1<WORLD_JOURNEY_STEPS[f.step].beats)return {...f,tick:f.tick+1};
   return f.step===last?{...f,finished:true}:{...f,step:f.step+1,tick:0};
  }),JOURNEY_TICK_MS);
  return()=>clearInterval(timer);
 },[reduced,paused,frame.finished,frame.run,last]);
 function move(step:number){setFrame(f=>({...f,step,tick:0,finished:reduced&&step===last}));}
 return {...frame,last,paused,step:WORLD_JOURNEY_STEPS[frame.step],index:frame.step,
  progress:reduced||frame.finished?1:frame.tick/WORLD_JOURNEY_STEPS[frame.step].beats,
  finished:frame.finished||reduced&&frame.step===last,
  next:()=>move(Math.min(last,frame.step+1)),previous:()=>move(Math.max(0,frame.step-1)),
  togglePause:()=>setPaused(p=>!p),replay:()=>{setFrame(f=>({step:0,tick:0,finished:false,run:f.run+1}));setPaused(false);},
 };
}
