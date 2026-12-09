import {normalizedPlaceText,type PlaceFeedItem,type TravelPlace} from '@rymzi/core';
export type CityBoardFilter='all'|'attractions'|'posts';
export type CityBoardTile={id:string;ratio:number;name:string;type:'post';post:PlaceFeedItem}|{id:string;ratio:number;name:string;type:'attraction';place:TravelPlace};
/** Keep distinct shared posts; avoid a second catalogue tile for the same attraction. */
export function cityBoardTiles(places:readonly TravelPlace[],posts:readonly PlaceFeedItem[],filter:CityBoardFilter):CityBoardTile[]{
 const uniquePosts=[...new Map(posts.map(p=>[p.id,p])).values()],uniquePlaces=[...new Map(places.map(p=>[p.id,p])).values()],covered=new Set(uniquePosts.flatMap(p=>[p.artworkId??'',normalizedPlaceText(p.name)]));
 const shared:CityBoardTile[]=uniquePosts.map(p=>({id:'post:'+p.id,type:'post',name:p.name,post:p,ratio:p.photos?.length?1:.78}));
 const attractions:CityBoardTile[]=uniquePlaces.filter(p=>filter==='attractions'||!covered.has(p.id)&&!covered.has(normalizedPlaceText(p.name))).map((p,i)=>({id:'attraction:'+p.id,type:'attraction',name:p.name,place:p,ratio:[.74,1.12,.88,.8,1.02][i%5]}));
 if(filter==='posts')return shared;if(filter==='attractions')return attractions;
 const mixed:CityBoardTile[]=[];let i=0,j=0;while(i<shared.length||j<attractions.length){if(i<shared.length)mixed.push(shared[i++]);for(let n=0;n<2&&j<attractions.length;n++)mixed.push(attractions[j++]);}return mixed;
}
/** Two balanced columns, shared by web and native for the same visual ordering. */
export function cityBoardColumns<T extends {ratio:number}>(tiles:readonly T[]):[T[],T[]]{const columns:[T[],T[]]=[[],[]],height=[0,0];for(const tile of tiles){const i=height[0]<=height[1]?0:1;columns[i].push(tile);height[i]+=1/tile.ratio+.32;}return columns;}
