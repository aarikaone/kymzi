export type RoamieFeedEntry<T>={id:string;kind:'wish'|'check-in'|'memory';author:string;city:string;node:T};
function hash(value:string){let n=2166136261;for(const c of value)n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;}
/** Stable across saves and rerenders, with different stories, cities and people adjacent. */
export function mixRoamieFeed<T>(entries:RoamieFeedEntry<T>[]){
 const pending=entries.slice().sort((a,b)=>hash(a.id)-hash(b.id)),result:RoamieFeedEntry<T>[]=[];
 while(pending.length){const last=result.at(-1),position=result.length,preferred=position===0?'check-in':position===1?'wish':position===2?'memory':undefined;
  const score=(e:RoamieFeedEntry<T>)=>(e.kind===last?.kind?1000:0)+(e.author===last?.author?240:0)+(e.city===last?.city?80:0)+(preferred&&e.kind!==preferred?400:0)+hash(e.id+':'+position)%37;
  let pick=0;for(let i=1;i<pending.length;i++)if(score(pending[i])<score(pending[pick]))pick=i;
  result.push(pending.splice(pick,1)[0]);
 }return result;
}
