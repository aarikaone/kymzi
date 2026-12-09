import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {render,screen,within,waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {emptyPreview,emptyLaunch,simulatePalUnlock,seedGlobalPals,roamieCities,type PreviewState} from '@rymzi/core';
import App from './App';
const NOW=new Date('2026-12-09T06:00:00Z'),KEY='rymzi.preview.v1';
function seed(){const s=seedGlobalPals(simulatePalUnlock({...emptyPreview(NOW),profile:{name:'123456',username:'ava_roams',age13Confirmed:true,avatar:'cloud',ageBand:'25-30'},launch:emptyLaunch(NOW)},NOW),NOW);localStorage.setItem(KEY,JSON.stringify(s));window.history.replaceState(null,'','/#/passport');return s;}
beforeEach(()=>{vi.useFakeTimers({toFake:['Date']});vi.setSystemTime(NOW);});afterEach(()=>{vi.useRealTimers();vi.restoreAllMocks();});
it('opens a city photo board and reuses the feed detail for shared places, preserving the board filter',async()=>{
 const s=seed(),u=userEvent.setup();render(<App/>);expect(screen.getByRole('button',{name:'Cities'}).getAttribute('aria-pressed')).toBe('true');
 await u.click(screen.getByRole('button',{name:'Explore Tokyo, Japan'}));const board=await screen.findByRole('region',{name:'Tokyo photo board'});
 expect(within(board).getByRole('list',{name:'Tokyo places'})).toBeTruthy();await within(board).findAllByRole('button',{name:/^Open attraction /});
 const post=roamieCities(s,NOW).find(c=>c.country.id==='JP')!.posts[0];
 await u.click(within(board).getByRole('button',{name:'Roamie posts'}));expect(within(board).queryByRole('button',{name:/^Open attraction /})).toBeNull();
 await u.click(within(board).getByRole('button',{name:`Open ${post.name}, 1 Roamie shared this spot`}));
 const shared=await screen.findByRole('region',{name:`${post.name} through your Roamies`});await u.click(within(shared).getByRole('button',{name:`Open ${post.alias}’s post at ${post.name}`}));
 expect(window.location.hash).toBe('#/journal/'+encodeURIComponent(post.id));expect(document.querySelector('.place-detail-page')).toBeTruthy();expect(document.querySelector('.checkin-detail-location')?.textContent).toContain('Tokyo');expect(screen.getByRole('group',{name:'Place actions'})).toBeTruthy();
 await u.click(screen.getByRole('button',{name:'Go back'}));await screen.findByRole('region',{name:`${post.name} through your Roamies`});await u.click(screen.getByRole('button',{name:'Go back'}));expect(await screen.findByRole('region',{name:'Tokyo photo board'})).toBeTruthy();expect(screen.getByRole('button',{name:'Roamie posts'}).getAttribute('aria-pressed')).toBe('true');
 await u.click(screen.getByRole('button',{name:'Go back'}));expect(await screen.findByRole('button',{name:'Explore Tokyo, Japan'})).toBeTruthy();
});
it('opens a catalogue attraction with location and fixed actions, and saves it to Favorites',async()=>{
 seed();const u=userEvent.setup();render(<App/>);await u.click(screen.getByRole('button',{name:'Explore Tokyo, Japan'}));await u.click(screen.getByRole('button',{name:'Attractions'}));
 const attraction=(await screen.findAllByRole('button',{name:/^Open attraction /}))[0],name=attraction.getAttribute('aria-label')!.slice('Open attraction '.length);await u.click(attraction);
 expect(await screen.findByRole('heading',{name})).toBeTruthy();expect(window.location.hash).toMatch(/^#\/roamie-city\/JP\/place\//);expect(document.querySelector('.checkin-detail-location')?.textContent).toContain('Tokyo, Japan');expect(document.querySelector('.checkin-detail-photo')).toBeTruthy();
 const actions=screen.getByRole('group',{name:'Place actions'});expect(within(actions).getByRole('button',{name:'Share a place'})).toBeTruthy();await u.click(within(actions).getByRole('button',{name:'Save this place'}));expect(within(actions).getByRole('button',{name:'Saved to Favs'}).getAttribute('aria-pressed')).toBe('true');
 await u.click(screen.getByRole('button',{name:'Go back'}));expect(await screen.findByRole('button',{name:'Attractions'})).toHaveProperty('ariaPressed','true');await u.click(screen.getByRole('button',{name:'Go back'}));await u.click(screen.getByRole('button',{name:'Favorites'}));await waitFor(()=>expect(screen.getByRole('button',{name:`Open saved ${name}`})).toBeTruthy());
});
