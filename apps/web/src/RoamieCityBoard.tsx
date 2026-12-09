import {useLayoutEffect,useRef,useState} from 'react';
import {roamieCities,travelCityById,parseMapsPlaceLink,publicCdnImage,type CountryId,type PreviewState} from '@rymzi/core';
import {cityBoardColumns,cityBoardTiles,type CityBoardFilter,type CityBoardTile} from '../../../packages/shared/roamieCityBoard';
import {GuidePlaceArt} from './TravelArt';
import {PlaceIllustration} from './PlaceExperience';
import {PlacePage} from './PlacePage';
import {useCityPlaces} from './useCityPlaces';
import {shareGem} from './shareGem';
import {Icon} from './icons';
import './roamie-city-board.css';
export type CityBoardSnapshot={filter:CityBoardFilter;top:number;limit:number};
export function RoamieCityBoard({state,now,id,onPost,onAttraction,onPal,initial,onRemember}:{state:PreviewState;now:Date;id:CountryId;onPost:(id:string)=>void;onAttraction:(id:string)=>void;onPal:(id:string)=>void;initial?:CityBoardSnapshot;onRemember?:(s:CityBoardSnapshot)=>void}){
 const collection=roamieCities(state,now).find(c=>c.country.id===id),guide=useCityPlaces(collection?id:null),[filter,setFilter]=useState<CityBoardFilter>(initial?.filter??'all'),[limit,setLimit]=useState(initial?.limit??24),root=useRef<HTMLElement>(null);
 useLayoutEffect(()=>{const frame=requestAnimationFrame(()=>{const parent=root.current?.closest('.app-main');if(parent)parent.scrollTop=initial?.top??0;});return()=>cancelAnimationFrame(frame);},[]);
 if(!collection)return <div className="place-page"><p>This city isn’t in your collection yet.</p></div>;
 const {country,roamies,posts}=collection,tiles=cityBoardTiles(guide.places,posts,filter),columns=cityBoardColumns(tiles.slice(0,limit));
 function remember(){onRemember?.({filter,limit,top:root.current?.closest('.app-main')?.scrollTop??0});}
 function open(tile:CityBoardTile){remember();if(tile.type==='post')onPost(tile.post.id);else onAttraction(tile.place.id);}
 return <section ref={root} className="roamie-city-board" aria-label={`${country.city} photo board`}><header className="city-board-header"><span>{country.flag} {country.name}</span>{roamies.length>0&&<div className="city-board-roamies">{roamies.slice(0,4).map(r=><button key={r.id} aria-label={`View ${r.name} in ${country.city}`} onClick={()=>{remember();onPal(r.id);}}><img src={publicCdnImage(`/avatars/${r.avatar}.webp`)} alt=""/></button>)}<small>{roamies.length} {roamies.length===1?'Roamie':'Roamies'}</small></div>}</header>
  <div className="city-board-filters" role="group" aria-label="City photos">{([{id:'all',label:'All'},{id:'attractions',label:'Attractions'},{id:'posts',label:'Roamie posts'}] as const).map(f=><button key={f.id} aria-pressed={filter===f.id} onClick={()=>{setFilter(f.id);setLimit(24);}}>{f.label}</button>)}</div>
  <div className="city-photo-masonry" role="list" aria-label={`${country.city} places`}>{columns.map((column,i)=><div className="city-photo-column" key={i} role="presentation">{column.map(tile=><article key={tile.id} role="listitem" data-city-tile={tile.type}><button className="city-photo-pin" aria-label={tile.type==='post'?`Open Roamie post ${tile.name} by ${tile.post.you?'you':tile.post.alias}`:`Open attraction ${tile.name}`} onClick={()=>open(tile)}><span className="city-photo-pin-image" style={{aspectRatio:tile.ratio}}>{tile.type==='post'?<PlaceIllustration place={tile.post}/>:<GuidePlaceArt place={tile.place}/>}{tile.type==='post'&&<><span className="city-pin-author"><img src={publicCdnImage(`/avatars/${tile.post.authorAvatar??roamies.find(r=>r.id===(tile.post.peerId??tile.post.circleFriendId))?.avatar??state.profile!.avatar}.webp`)} alt=""/></span>{(tile.post.photos?.length??0)>1&&<small className="city-pin-album">{tile.post.photos!.length} photos</small>}</>}</span><strong>{tile.name}</strong>{tile.type==='post'&&<small>{tile.post.you?'You':tile.post.alias}</small>}</button></article>)}</div>)}</div>
  {guide.loading&&filter!=='posts'&&<div className="city-board-skeletons" role="status" aria-label="Loading attractions"><span/><span/></div>}
  {guide.error&&filter!=='posts'&&<div className="city-board-empty"><p role="alert">{guide.error}</p><button onClick={guide.retry}>Retry attractions</button></div>}
  {!tiles.length&&(filter==='posts'||!guide.loading&&!guide.error)&&<div className="city-board-empty"><Icon name="camera" size={28}/><p>{filter==='posts'?'No shared places here yet.':'More places are on their way.'}</p>{filter==='posts'&&<button onClick={()=>setFilter('attractions')}>See attractions<Icon name="arrow" size={16}/></button>}</div>}
  {tiles.length>limit&&<button className="place-secondary city-board-more" onClick={()=>setLimit(n=>n+24)}>More places<Icon name="plus" size={17}/></button>}
 </section>;
}
/** Catalogue attractions use the same image, location and fixed action dock as feed places. */
export function CityAttractionPlace({state,cityId,placeId,onFavorite}:{state:PreviewState;cityId:CountryId;placeId:string;onFavorite:(id:string)=>void}){
 const guide=useCityPlaces(cityId),city=travelCityById(cityId),place=guide.places.find(p=>p.id===placeId),[expanded,setExpanded]=useState(false),[status,setStatus]=useState('');
 if(!city||!place)return <div className="city-board-empty">{guide.loading?<p role="status">Loading place…</p>:<><p role="alert">{guide.error||'This place isn’t available.'}</p>{guide.error&&<button onClick={guide.retry}>Retry place</button>}</>}</div>;
 const description=place.details?.description||place.fact,share=()=>{void shareGem({id:place.id,name:place.name,categoryId:place.categoryId,location:{city:city.city,country:city.name,source:'manual'},maps:parseMapsPlaceLink(place.mapsUrl)}).then(result=>{if(result==='copied')setStatus('Place link copied');}).catch(error=>setStatus(error.message));};
 return <PlacePage id={place.id} name={place.name} saved={!!state.launch?.places.includes(place.id)} onFavorite={onFavorite} onShare={share}><header className="checkin-detail-location"><small><Icon name="pin" size={13}/>{place.kind.toUpperCase()}</small><h1 className="page-heading">{place.name}</h1><p><Icon name="pin" size={14}/>{city.city}, {city.name}</p></header><div className="checkin-detail-photo"><GuidePlaceArt place={place} eager/></div><div className="city-place-readme"><p className={expanded?'':'is-collapsed'}>{description}</p>{description.length>240&&<button onClick={()=>setExpanded(!expanded)}>{expanded?'Less':'Read more'}</button>}</div>{!!place.details?.facts.length&&<dl className="city-place-facts">{place.details.facts.slice(0,3).map((f,i)=><div key={i}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl>}{status&&<p role="status" className="small">{status}</p>}</PlacePage>;
}
