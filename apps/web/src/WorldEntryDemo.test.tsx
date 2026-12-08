import {useState} from 'react';
import {act,renderHook} from '@testing-library/react';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {createHash} from 'node:crypto';
import {emptyPreview,emptyLaunch,beginWorldEntry,beginDayCard,questionById,preparePlacePostcard,placePostcard,activePlacePostcard,palFindingProgress,makeJoinInvite,rememberInvite,acceptJoinInvite,collectPostcard,receiverPreviewProfile,type PreviewState} from '@rymzi/core';
import {useWorldEntry,WORLD_ENTRY_DEMO_INTERVAL} from '../../../packages/shared/useWorldEntry';

const NOW=new Date('2026-12-08T06:00:00Z');let nonce=0;
const crypto={nonce:()=> (++nonce).toString(16).padStart(32,'0'),digest:async(value:string)=>createHash('sha256').update(value).digest('hex')};
async function bottle(){const base:PreviewState={...emptyPreview(NOW),profile:{name:'123456',username:'ava_roams',age13Confirmed:true,avatar:'cloud',ageBand:'25-30'},launch:emptyLaunch(NOW)},s=beginDayCard(beginWorldEntry(base,NOW),NOW),ids=s.launch!.preparation!.ids,answers=ids.map(id=>questionById(id)!.choices![0].label);return placePostcard(s,await preparePlacePostcard(s,'JP','jp-3',{ids,answers},crypto,NOW));}
function join(s:PreviewState){const invite=makeJoinInvite(s,crypto,NOW),next=rememberInvite(s,invite,NOW);return collectPostcard(next,acceptJoinInvite(invite,receiverPreviewProfile(next,invite),crypto,NOW),NOW);}
function harness(initial:PreviewState){let persisted=initial;const entered=vi.fn(),hook=renderHook(()=>{const [state,setState]=useState(initial);const flow=useWorldEntry(state,async action=>{await Promise.resolve();const next=action(state);persisted=next;setState(next);return next;},crypto,()=>{},entered,false);return {state,flow};});return {...hook,entered,persisted:()=>persisted};}
beforeEach(()=>{vi.useFakeTimers();vi.setSystemTime(NOW);});
afterEach(()=>vi.useRealTimers());

it('commits one preview friend per beat with native-style async state callbacks, then waits for the door',async()=>{
 const initial=await bottle(),h=harness(initial);let running:Promise<void>;
 act(()=>{running=h.result.current.flow.demo();void h.result.current.flow.demo();});
 expect(h.result.current.flow.busy).toBe(true);
 for(let count=1;count<=5;count++){await act(async()=>{await vi.advanceTimersByTimeAsync(WORLD_ENTRY_DEMO_INTERVAL);});expect(h.result.current.flow.progress.count).toBe(count);expect(h.result.current.flow.demoJoined).toBe(count);expect(h.result.current.flow.ready).toBe(count===5);}
 await running!;expect(h.result.current.flow.opened).toBe(false);expect(h.result.current.flow.busy).toBe(false);expect(h.entered).not.toHaveBeenCalled();
 await act(async()=>{await vi.advanceTimersByTimeAsync(1900);});expect(h.result.current.flow.opened).toBe(true);
 expect(new Set(h.result.current.flow.progress.friends.map(f=>f.person.name)).size).toBe(5);expect(h.persisted().daily).toEqual(initial.daily);expect(activePlacePostcard(h.persisted())?.inviteId).toBe(activePlacePostcard(initial)?.inviteId);
});

it('keeps existing friends and demonstrates only the remaining joins',async()=>{
 const initial=join(join(await bottle())),h=harness(initial),existing=palFindingProgress(initial).friends.map(f=>f.person.name);let running:Promise<void>;
 act(()=>{running=h.result.current.flow.demo();});
 for(let count=3;count<=5;count++){await act(async()=>{await vi.advanceTimersByTimeAsync(WORLD_ENTRY_DEMO_INTERVAL);});expect(h.result.current.flow.progress.count).toBe(count);}
 await running!;expect(h.result.current.flow.progress.friends.slice(0,2).map(f=>f.person.name)).toEqual(existing);
});

it('cancels the pending join on leaving the screen',async()=>{
 const h=harness(await bottle());let running:Promise<void>;
 act(()=>{running=h.result.current.flow.demo();});
 await act(async()=>{await vi.advanceTimersByTimeAsync(WORLD_ENTRY_DEMO_INTERVAL);});expect(palFindingProgress(h.persisted()).count).toBe(1);
 h.unmount();await running!;await vi.advanceTimersByTimeAsync(WORLD_ENTRY_DEMO_INTERVAL*6);
 expect(palFindingProgress(h.persisted()).count).toBe(1);expect(vi.getTimerCount()).toBe(0);
});
