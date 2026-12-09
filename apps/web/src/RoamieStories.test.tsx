import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {render,screen,waitFor,within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {emptyPreview,emptyLaunch,simulatePalUnlock,seedGlobalPals,placeCheckInFeed,placeMessageQuestion,palDMMessages,favoritePlaces,type PreviewState} from '@rymzi/core';
import App from './App';
const KEY='rymzi.preview.v1',NOW=new Date('2026-12-08T08:00:00Z');
function seed(){const s=seedGlobalPals(simulatePalUnlock({...emptyPreview(NOW),profile:{name:'123456',username:'ava_roams',age13Confirmed:true,avatar:'cloud',ageBand:'25-30'},launch:emptyLaunch(NOW)},NOW),NOW);localStorage.setItem(KEY,JSON.stringify(s));window.history.replaceState(null,'','/#/home');return s;}
const saved=()=>JSON.parse(localStorage.getItem(KEY)!) as PreviewState;
beforeEach(()=>{vi.useFakeTimers({toFake:['Date']});vi.setSystemTime(NOW);});afterEach(()=>vi.useRealTimers());
it('mixes all three story types and keeps the order stable after a save and city filtering',async()=>{
 const s=seed(),u=userEvent.setup();render(<App/>);const stories=screen.getByRole('region',{name:'Roamie stories'}),order=()=>[...stories.querySelectorAll(':scope>[data-story-id]')].map(e=>e.getAttribute('data-story-id'));
 expect(new Set([...stories.querySelectorAll(':scope>[data-story-kind]')].slice(0,3).map(e=>e.getAttribute('data-story-kind'))).size).toBe(3);
 expect(stories.querySelector('.feed-checkin-location')).toBeTruthy();expect(stories.querySelector('.feed-photo-memory')).toBeTruthy();expect(stories.querySelector('.feed-gem')).toBeNull();const before=order(),place=placeCheckInFeed(s,undefined,NOW).find(p=>p.activity==='check-in')!;
 await u.click(within(stories).getByRole('button',{name:'Favorite '+place.name}));expect(order()).toEqual(before);
 await u.click(screen.getByRole('button',{name:place.location.city}));expect(order().every(id=>before.includes(id))).toBe(true);await u.click(screen.getByRole('button',{name:'Everywhere'}));expect(order()).toEqual(before);
});
it('opens the photo check-in, saves it, and prepares a contextual DM without sending until confirmed',async()=>{
 const initial=seed(),place=placeCheckInFeed(initial,undefined,NOW).find(p=>p.activity==='check-in')!,u=userEvent.setup();let view=render(<App/>);
 await u.click(screen.getByRole('button',{name:`Explore ${place.name}, ${place.location.city}`}));expect(screen.getByRole('heading',{name:place.name})).toBeTruthy();expect(document.querySelector('.checkin-detail-photo')).toBeTruthy();expect(document.querySelector('.checkin-detail-location')!.nextElementSibling).toHaveProperty('className','checkin-detail-photo');
 await u.click(screen.getByRole('button',{name:'Save to favorites'}));expect(favoritePlaces(saved(),NOW).some(p=>p.id===place.id)).toBe(true);const before=palDMMessages(saved(),place.peerId!).length;
 await u.click(screen.getByRole('button',{name:'Message'}));const input=screen.getByRole('textbox',{name:'Your message'}) as HTMLTextAreaElement;expect(input.value).toBe(`Any tips for visiting ${place.name}?`);expect(palDMMessages(saved(),place.peerId!)).toHaveLength(before);
 await u.click(screen.getByRole('button',{name:'Send message'}));expect(screen.getByRole('log').textContent).toContain(`Any tips for visiting ${place.name}?`);expect(palDMMessages(saved(),place.peerId!).at(-1)?.body).toContain(place.name);
 await u.click(screen.getByRole('button',{name:'Go back'}));await waitFor(()=>expect(screen.getByRole('heading',{name:place.name})).toBeTruthy());view.unmount();view=render(<App/>);expect(screen.getByRole('button',{name:'Saved to favorites'})).toBeTruthy();expect(saved().daily).toEqual(initial.daily);expect(saved().social.proofs).toEqual(initial.social.proofs);
});
it('does not prepare a place question for a different Roamie or an unknown place',()=>{const s=seed(),places=placeCheckInFeed(s,undefined,NOW).filter(p=>p.peerId);expect(placeMessageQuestion(s,places[0].peerId!,places[1].id,NOW)).toBe('');expect(placeMessageQuestion(s,places[0].peerId!,'missing',NOW)).toBe('');});
