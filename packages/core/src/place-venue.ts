export type PlaceVenue={placeId:string;source:'sample-places';website?:string;phone?:string;hours?:string};
export function cleanPlaceVenue(raw:PlaceVenue):PlaceVenue{
 const placeId=typeof raw?.placeId==='string'?raw.placeId.trim().slice(0,100):'';
 if(!placeId||raw.source!=='sample-places')throw new Error('Select a place from search.');
 let website:string|undefined;
 try{const u=new URL(raw.website??'');if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port)website=u.toString();}catch{}
 const phone=typeof raw.phone==='string'&&/^\+?[\d ()-]{5,30}$/.test(raw.phone)?raw.phone:undefined;
 const hours=typeof raw.hours==='string'?raw.hours.replace(/[\u0000-\u001f]/g,'').trim().slice(0,160):'';
 return {placeId,source:'sample-places',...(website?{website}:{}),...(phone?{phone}:{}),...(hours?{hours}:{})};
}
