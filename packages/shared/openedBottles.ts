import type {OpenedBottle,OpenedBottleStatus} from '@rymzi/core';
export type OpenedBottleFilter='all'|'matched'|'no-match';
export const OPENED_BOTTLE_FILTERS=[{id:'all',label:'All'},{id:'matched',label:'Matched'},{id:'no-match',label:'No match'}] as const;
export const openedBottleLabel=(status:OpenedBottleStatus)=>status==='unfinished'?'In progress':status==='matched'?'Matched':'No match';
export function filteredOpenedBottles(items:OpenedBottle[],filter:OpenedBottleFilter){return filter==='all'?items:items.filter(item=>item.status===filter);}
export function openedBottleTime(at:string,now=new Date()){return new Date(at).toLocaleString('en',{month:'short',day:'numeric',...(new Date(at).getFullYear()!==now.getFullYear()?{year:'numeric' as const}:{}),hour:'numeric',minute:'2-digit'});}
