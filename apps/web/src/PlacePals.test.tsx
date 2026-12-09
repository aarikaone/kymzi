import {expect,it,vi} from 'vitest';
import {render,screen,within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {emptyPreview,emptyLaunch,simulatePalUnlock,seedGlobalPals,placeCheckInFeed,palSummaries,publishMapsPlace,parseMapsPlaceLink} from '@rymzi/core';
import {PlaceDetail} from './PlaceExperience';
const now=new Date();
const seed=()=>seedGlobalPals(simulatePalUnlock({...emptyPreview(now),profile:{name:'123456',avatar:'cloud',ageBand:'25-30',city:'Bengaluru',country:'India'},launch:emptyLaunch(now)},now),now);
const draft=(city='Osaka')=>({id:'own',name:'Little Garden',categoryId:'park' as const,location:{city,country:'Japan',source:'maps' as const},maps:parseMapsPlaceLink(`https://maps.apple.com/?q=Garden,+${city},+Japan`)});
it('opens the check-in owner and keeps fixed Save and Message actions',async()=>{
 const state=seed(),place=placeCheckInFeed(state,undefined,now).find(p=>p.countryId==='JP')!,pal=palSummaries(state).find(p=>p.id===place.peerId)!,open=vi.fn(),share=vi.fn(),message=vi.fn(),u=userEvent.setup();
 render(<PlaceDetail state={state} now={now} id={place.id} onMessage={message} onFavorite={()=>{}} onCheckIn={share} onPal={open}/>);
 expect(screen.getByRole('heading',{name:place.name})).toBeTruthy();expect(screen.getByText('Shared this place · '+new Date(place.checkedInAt).toLocaleDateString('en',{month:'short',day:'numeric'}))).toBeTruthy();
 await u.click(screen.getByRole('button',{name:`View ${pal.alias}’s profile`}));expect(open).toHaveBeenCalledWith(pal.id);
 const actions=screen.getByRole('group',{name:'Place actions'});expect(within(actions).getAllByRole('button')).toHaveLength(2);await u.click(within(actions).getByRole('button',{name:'Message'}));expect(message).toHaveBeenCalledWith(pal.id,place.id);expect(share).not.toHaveBeenCalled();
});
it('shows an honest empty city row instead of unrelated Roamies',()=>{
 const state=publishMapsPlace(seed(),draft(),now);render(<PlaceDetail state={state} now={now} id="own" onFavorite={()=>{}} onCheckIn={()=>{}} onPal={()=>{}}/>);
 const pals=screen.getByRole('region',{name:'Roamies in Osaka'});expect(within(pals).queryAllByRole('button')).toHaveLength(0);expect(within(pals).getByText('No Roamies here yet.')).toBeTruthy();
});
it('keeps the city-Roamies section private for younger children',()=>{
 const state=publishMapsPlace({...emptyPreview(now),profile:{name:'123456',avatar:'cloud',ageBand:'10-12',city:'Tokyo',country:'Japan'}},draft('Tokyo'),now);
 render(<PlaceDetail state={state} now={now} id="own" onFavorite={()=>{}} onCheckIn={()=>{}} onPal={()=>{}}/>);expect(screen.queryByRole('region',{name:/Roamies in/})).toBeNull();expect(screen.getByRole('heading',{name:'Little Garden'})).toBeTruthy();
});
