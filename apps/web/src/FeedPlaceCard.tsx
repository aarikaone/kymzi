import {GemPhotoCarousel} from './GemPhotoCarousel';
import {publicCdnImage} from '@rymzi/core';
import {useState,type ReactNode} from 'react';
import {isPlaceFavorite,palFor,placeCategory,receivedPlaceFavs,type PreviewState,type PlaceFeedItem} from '@rymzi/core';
import {PlaceFavoriteButton,PlaceFavoriteBurst} from './PlaceFavorite';
import {Icon} from './icons';
import './feed-cards.css';
import './roamie-feed.css';
type Props={place:PlaceFeedItem;state:PreviewState;art:ReactNode;onFavorite:(id:string)=>void;onOpen:(id:string)=>void;onPal?:(id:string)=>void;activity?:'check-in'|'memory'};
export function FeedPlaceCard({place,state,art,onFavorite,onOpen,onPal,activity}:Props){
 const [burst,setBurst]=useState(0),saved=isPlaceFavorite(state,place.id),pal=place.peerId?palFor(state,place.peerId):null,avatar=pal?.imageAvatar??place.authorAvatar??(place.you?state.profile?.avatar:undefined),author=place.you?'You shared':`${place.alias}’s find`,kind=activity??place.activity??(place.maps?'gem':'check-in'),checkin=kind==='check-in';
 const identity=<>{avatar&&<img src={publicCdnImage(`/avatars/${avatar}.webp`)} alt=""/>}<span><strong>{checkin?(place.you?'You':place.alias):author}</strong><small>{place.location.city}</small></span></>;
 const favorite=<PlaceFavoriteButton id={place.id} name={place.name} saved={saved} onFavorite={onFavorite} onSaved={()=>setBurst(n=>n+1)}/>;
 if(checkin)return <article className={'feed-checkin feed-photo-checkin'+(place.venue?' is-square':'')} data-feed-kind="check-in" aria-label={`${place.alias} · ${place.name} · ${place.location.city}`}>
  <button className="feed-checkin-photo" onClick={()=>onOpen(place.id)} aria-label={`Explore ${place.name}, ${place.location.city}`}>{art}<span className="feed-checkin-shade"/><span className="feed-checkin-location"><small><Icon name="pin" size={12}/>CHECKED IN</small><strong role="heading" aria-level={2}>{place.name}</strong><span>{place.location.city} · {place.location.country}</span></span><PlaceFavoriteBurst token={saved?burst:0}/></button>
  <footer className="feed-checkin-footer"><button className="feed-checkin-person" aria-label={`View check-in shared by ${place.you?'you':place.alias}`} onClick={()=>onOpen(place.id)}>{avatar&&<img src={publicCdnImage(`/avatars/${avatar}.webp`)} alt=""/>}<span><strong>{place.you?'You':place.alias}</strong><small>Checked in · {new Date(place.checkedInAt).toLocaleDateString('en',{month:'short',day:'numeric'})}</small></span></button>{favorite}</footer>{place.tip&&<p className="feed-checkin-note">{place.tip}</p>}
 </article>;
 if(kind==='memory')return <article className="feed-photo-memory" data-feed-kind="memory" aria-label={`${place.alias} · ${place.name} · ${place.location.city}`}><header><span className="feed-memory-person">{avatar&&<img src={publicCdnImage(`/avatars/${avatar}.webp`)} alt=""/>}<span><strong>{place.you?'Your memories':place.alias}</strong><small><Icon name="camera" size={12}/>PHOTO MEMORIES</small></span></span><time dateTime={place.checkedInAt}>{new Date(place.checkedInAt).toLocaleDateString('en',{month:'short',day:'numeric'})}</time></header><div className="feed-memory-cover">{place.photos?.length?<GemPhotoCarousel photos={place.photos} name={place.name} city={place.location.city}/>:<button aria-label={`Explore ${place.name}, ${place.location.city}`} onClick={()=>onOpen(place.id)}>{art}</button>}<PlaceFavoriteBurst token={saved?burst:0}/></div><footer><div className="feed-memory-place"><h2 className="page-heading"><button aria-label={place.photos?.length?`Explore ${place.name}, ${place.location.city}`:undefined} onClick={()=>onOpen(place.id)}>{place.name}</button></h2><small><Icon name="pin" size={12}/>{place.location.city} · {place.location.country}</small></div>{favorite}</footer>{place.tip&&<p className="feed-checkin-note">{place.tip}</p>}</article>;
 return <article className="feed-gem" data-feed-kind="gem" aria-label={`${place.alias} · ${place.name} · ${place.location.city}`}>
  <header>{pal&&onPal?<button className="feed-author" onClick={()=>onPal(pal.id)}>{identity}</button>:<span className="feed-author">{identity}</span>}<span className="feed-gem-label"><Icon name="spark" size={13}/>SHARED GEM</span></header>
  <div className="feed-gem-cover">{place.photos?.length?<GemPhotoCarousel photos={place.photos} name={place.name} city={place.location.city}/>:<button className="gem-cover-open" onClick={()=>onOpen(place.id)} aria-label={`Explore ${place.name}, ${place.location.city}`}>{art}</button>}<PlaceFavoriteBurst token={saved?burst:0}/></div>
  <div className="feed-gem-caption"><div><h2 className="page-heading">{place.photos?.length?<button className="gem-place-open" onClick={()=>onOpen(place.id)} aria-label={`Explore ${place.name}, ${place.location.city}`}>{place.name}</button>:place.name}</h2><small>{placeCategory(place.categoryId)!.label}</small></div>{favorite}</div>
  {place.tip&&<p className="feed-gem-tip">{place.tip}</p>}
  {(place.preview||place.you)&&<footer>{place.preview&&<small>Illustrated preview</small>}{place.you&&<small aria-label={`${receivedPlaceFavs(state,place.id)} favourites received`}>{receivedPlaceFavs(state,place.id)} saves</small>}</footer>}
 </article>;
}
