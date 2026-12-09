import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {render,screen,waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {webcrypto,createHash} from 'node:crypto';
import {emptyPreview,emptyLaunch,beginWorldEntry,beginDayCard,questionById,preparePlacePostcard,placePostcard,activePlacePostcard,palFindingProgress,pendingWorldEntry,inviteFromToken,inviteRewards,invitedFriends,roamieCities,type PreviewState} from '@rymzi/core';
import App from './App';
import {packPostcard} from './test-postcard-editor';
const KEY='rymzi.preview.v1',NOW=new Date('2026-12-08T06:00:00Z');
let nonce=0;const crypto={nonce:()=> (++nonce).toString(16).padStart(32,'0'),digest:async(value:string)=>createHash('sha256').update(value).digest('hex')};
const base=():PreviewState=>({...emptyPreview(NOW),profile:{name:'123456',username:'ava_roams',age13Confirmed:true,avatar:'cloud',ageBand:'25-30'},launch:emptyLaunch(NOW)});
function seed(s=base()){localStorage.setItem(KEY,JSON.stringify(s));window.history.replaceState(null,'','/#/home');return s;}
const saved=()=>JSON.parse(localStorage.getItem(KEY)!) as PreviewState;
async function bottle(){const s=beginDayCard(beginWorldEntry(base(),NOW),NOW),ids=s.launch!.preparation!.ids,answers=ids.map(id=>questionById(id)!.choices![0].label);return placePostcard(s,await preparePlacePostcard(s,'JP','jp-3',{ids,answers},crypto,NOW));}
beforeEach(()=>{vi.useFakeTimers({toFake:['Date']});vi.setSystemTime(NOW);vi.stubGlobal('crypto',webcrypto);vi.stubGlobal('matchMedia',()=>({matches:true,addEventListener:()=>{},removeEventListener:()=>{}}));});
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();vi.restoreAllMocks();});
it('starts with a closed adventure door and bottle creation, without a tab bar',async()=>{
 seed();const u=userEvent.setup();render(<App/>);expect(screen.getByRole('region',{name:'Your doorway to Roamies'})).toBeTruthy();expect(screen.getByRole('img',{name:/A closed door to the world/})).toBeTruthy();expect(screen.queryByRole('navigation')).toBeNull();await waitFor(()=>expect(pendingWorldEntry(saved())).toBe(true));await u.click(screen.getByRole('button',{name:'Start my journey'}));expect(screen.getByRole('dialog',{name:'Your bottle journey'})).toBeTruthy();for(let i=0;i<4;i++)await u.click(screen.getByRole('button',{name:'Next'}));await u.click(screen.getByRole('button',{name:'Choose my first city'}));await waitFor(()=>expect(window.location.hash).toBe('#/postcard-create'));expect(saved().daily.playsToday).toBe(0);expect(palFindingProgress(saved()).count).toBe(0);
});
it('keeps sharing on the drifting screen and gives no credit for copying an invitation',async()=>{
 const before=seed(await bottle()),u=userEvent.setup();render(<App/>);await u.click(screen.getByRole('button',{name:'Copy link'}));const link=await navigator.clipboard.readText(),invite=inviteFromToken(new URL(link).hash.slice('#/join/'.length),NOW);expect(invite.kind).toBe('friend');expect(invite.ids).toEqual([]);expect(window.location.hash).toBe('#/home');expect(screen.getByRole('region',{name:'Your doorway to Roamies'})).toBeTruthy();expect(screen.queryByRole('navigation')).toBeNull();expect(palFindingProgress(saved()).count).toBe(0);expect(activePlacePostcard(saved())?.inviteId).toBe(activePlacePostcard(before)?.inviteId);expect(saved().daily).toEqual(before.daily);
});
it('automatically previews five joins in order, opens the door and shows tabs only after entering',async()=>{
 const initial=seed(await bottle()),u=userEvent.setup();let view=render(<App/>);
 await u.dblClick(screen.getByRole('button',{name:'Demo'}));
 for(let i=1;i<=5;i++){await waitFor(()=>expect(screen.getByText(`${i} ${i===1?'friend':'friends'} joined · ${i*100} pts`)).toBeTruthy(),{timeout:2200});expect(palFindingProgress(saved()).count).toBe(i);expect(screen.getByRole('progressbar',{name:'Friend invite progress'}).getAttribute('aria-valuenow')).toBe(String(i));expect(window.location.hash).toBe('#/home');expect(screen.queryByRole('navigation')).toBeNull();expect(screen.queryByRole('dialog')).toBeNull();if(i<5){expect(screen.getByRole('img',{name:/A closed door to the world/})).toBeTruthy();expect(screen.getByRole('button',{name:'Demo'}).hasAttribute('disabled')).toBe(true);}}
 expect(screen.queryByText(/YOUR HELLO IS OUT THERE/i)).toBeNull();
 expect(await screen.findByRole('button',{name:'Enter the world'})).toBeTruthy();expect(pendingWorldEntry(saved())).toBe(true);view.unmount();view=render(<App/>);expect(await screen.findByRole('button',{name:'Enter the world'})).toBeTruthy();expect(screen.queryByRole('navigation')).toBeNull();await u.click(screen.getByRole('button',{name:'Enter the world'}));expect(await screen.findByRole('navigation',{name:'Main navigation'})).toBeTruthy();expect(pendingWorldEntry(saved())).toBe(false);expect(activePlacePostcard(saved())?.inviteId).toBe(activePlacePostcard(initial)?.inviteId);expect(saved().daily).toEqual(initial.daily);expect(document.querySelectorAll('.connection-rail [data-relationship=friend]')).toHaveLength(0);expect(document.querySelectorAll('.connection-rail [data-relationship=roamie]')).toHaveLength(0);expect(inviteRewards(saved()).points).toBe(500);expect(invitedFriends(saved())).toHaveLength(0);expect(roamieCities(saved(),NOW)).toHaveLength(0);expect(saved().social.proofs).toEqual(initial.social.proofs);
},15000);

it('creates a real bottle from the launch and returns straight to the closed waiting door',async()=>{seed();const u=userEvent.setup();render(<App/>);await u.click(screen.getByRole('button',{name:'Start my journey'}));expect(screen.getByRole('dialog',{name:'Your bottle journey'})).toBeTruthy();for(let i=0;i<4;i++)await u.click(screen.getByRole('button',{name:'Next'}));await u.click(screen.getByRole('button',{name:'Choose my first city'}));await screen.findByRole('region',{name:'Choose your postcard city'});await u.type(screen.getByRole('textbox',{name:'Search postcard cities'}),'Tokyo');await u.click(screen.getByRole('button',{name:'Choose Tokyo'}));await u.click(await screen.findByRole('button',{name:'Choose Tokyo Tower'}));await u.click(await screen.findByRole('button',{name:'Make my postcard'}));await packPostcard(u);await u.click(screen.getByRole('button',{name:'Bottle & release'}));expect(await screen.findByRole('button',{name:'Invite friends'})).toBeTruthy();expect(window.location.hash).toBe('#/home');expect(screen.getByRole('img',{name:/A closed door to the world/})).toBeTruthy();expect(screen.queryByRole('navigation')).toBeNull();expect(activePlacePostcard(saved())?.drift?.cities).toHaveLength(10);expect(saved().daily.playsToday).toBe(0);expect(palFindingProgress(saved()).count).toBe(0);},15000);

it('can close or replay the journey without creating a bottle, crediting friends, or leaving Home',async()=>{
 seed();const u=userEvent.setup();render(<App/>);await u.click(screen.getByRole('button',{name:'Start my journey'}));
 expect(screen.getByRole('dialog',{name:'Your bottle journey'})).toBeTruthy();expect(activePlacePostcard(saved())).toBeUndefined();
 for(let i=0;i<4;i++)await u.click(screen.getByRole('button',{name:'Next'}));await u.click(screen.getByRole('button',{name:'Replay'}));
 expect(screen.getByRole('heading',{name:/A little you/})).toBeTruthy();await u.keyboard('{Escape}');
 expect(screen.queryByRole('dialog')).toBeNull();expect(window.location.hash).toBe('#/home');expect(activePlacePostcard(saved())).toBeUndefined();expect(palFindingProgress(saved()).count).toBe(0);expect(saved().daily.playsToday).toBe(0);
 expect(screen.getByRole('button',{name:'Start my journey'})).toBeTruthy();
});
