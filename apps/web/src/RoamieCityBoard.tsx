import {useState} from 'react';
import {roamieCities,travelCityById,parseMapsPlaceLink,type CountryId,type PreviewState} from '@rymzi/core';
import {cityPostcards} from '../../../packages/shared/cityPostcards';
import type {CityBoardFilter} from '../../../packages/shared/roamieCityBoard';
import {CityPostcardDeck} from './CityPostcardDeck';
import {GuidePlaceArt} from './TravelArt';
import {PlacePage} from './PlacePage';
import {useCityPlaces} from './useCityPlaces';
import {shareGem} from './shareGem';
import {Icon} from './icons';
import './roamie-city-board.css';
import './city-postcards.css';
export type CityBoardSnapshot={filter:CityBoardFilter;top:number;limit:number;cardId?:string};
export function RoamieCityBoard({state,now,id,onSpot,onPost,onAttraction,onPal,onFavorite,onQuestion,initial,onRemember}:{state:PreviewState;now:Date;id:CountryId;onSpot:(postId:string)=>void;onPost:(postId:string)=>void;onAttraction:(id:string)=>void;onPal:(id:string)=>void;onFavorite:(id:string)=>void;onQuestion:(postId:string,body:string)=>void|Promise<void>;initial?:CityBoardSnapshot;onRemember?:(s:CityBoardSnapshot)=>void}){
 const collection=roamieCities(state,now).find(c=>c.country.id===id),guide=useCityPlaces(collection?id:null);
 if(!collection||!state.profile)return <div className="city-board-empty"><p>This city isn’t in your collection yet.</p></div>;
 const cards=cityPostcards(collection,state.profile,guide.places);
 return <section className="city-deck-page" aria-label={`${collection.country.city} photo board`}><CityPostcardDeck cards={cards} state={state} initialId={initial?.cardId} onChange={cardId=>onRemember?.({filter:'all',top:0,limit:10,cardId})} onFavorite={onFavorite} onPost={onPost} onSpot={onSpot} onPal={onPal} onQuestion={onQuestion}/>
  <div className="city-deck-attractions"><div className="city-deck-attraction-heading"><h2>Explore nearby</h2><Icon name="compass" size={17}/></div><div className="city-deck-attraction-rail" aria-label={`${collection.country.city} attractions`} role="list">{guide.places.map(place=><article key={place.id} role="listitem"><button aria-label={`Open attraction ${place.name}`} onClick={()=>onAttraction(place.id)}><span className="city-deck-attraction-image"><GuidePlaceArt place={place}/></span><strong>{place.name}</strong><small>{place.kind}</small></button></article>)}{guide.loading&&[0,1,2].map(i=><span key={i} className="city-deck-attraction-skeleton" aria-hidden="true"/>)}</div>{guide.loading&&<span className="city-deck-announcement" role="status">Loading attractions</span>}{guide.error&&<div className="city-deck-load-error"><span role="alert">{guide.error}</span><button onClick={guide.retry}>Retry</button></div>}{!guide.loading&&!guide.error&&!guide.places.length&&<p className="city-deck-load-error">More places are on their way.</p>}</div>
 </section>;
}
/** Catalogue attractions use the same image, location and fixed action dock as feed places. */
export function CityAttractionPlace({state,cityId,placeId,onFavorite}:{state:PreviewState;cityId:CountryId;placeId:string;onFavorite:(id:string)=>void}){
 const guide=useCityPlaces(cityId),city=travelCityById(cityId),place=guide.places.find(p=>p.id===placeId),[expanded,setExpanded]=useState(false),[status,setStatus]=useState('');
 if(!city||!place)return <div className="city-board-empty">{guide.loading?<p role="status">Loading place…</p>:<><p role="alert">{guide.error||'This place isn’t available.'}</p>{guide.error&&<button onClick={guide.retry}>Retry place</button>}</>}</div>;
 const description=place.details?.description||place.fact,share=()=>{void shareGem({id:place.id,name:place.name,categoryId:place.categoryId,location:{city:city.city,country:city.name,source:'manual'},maps:parseMapsPlaceLink(place.mapsUrl)}).then(result=>{if(result==='copied')setStatus('Place link copied');}).catch(error=>setStatus(error.message));};
 return <PlacePage id={place.id} name={place.name} saved={!!state.launch?.places.includes(place.id)} onFavorite={onFavorite} onShare={share}><header className="checkin-detail-location"><small><Icon name="pin" size={13}/>{place.kind.toUpperCase()}</small><h1 className="page-heading">{place.name}</h1><p><Icon name="pin" size={14}/>{city.city}, {city.name}</p></header><div className="checkin-detail-photo"><GuidePlaceArt place={place} eager/></div><div className="city-place-readme"><p className={expanded?'':'is-collapsed'}>{description}</p>{description.length>240&&<button onClick={()=>setExpanded(!expanded)}>{expanded?'Less':'Read more'}</button>}</div>{!!place.details?.facts.length&&<dl className="city-place-facts">{place.details.facts.slice(0,3).map((f,i)=><div key={i}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl>}{status&&<p role="status" className="small">{status}</p>}</PlacePage>;
}
