import {afterEach,expect,it,vi} from 'vitest';
import {act,renderHook} from '@testing-library/react';
import {JOURNEY_TICK_MS,WORLD_JOURNEY_STEPS,useWorldJourneyGuide} from '../../../packages/shared/useWorldJourneyGuide';
afterEach(()=>vi.useRealTimers());
it('animates every educational scene once and waits for the final city choice',async()=>{
 vi.useFakeTimers();const h=renderHook(()=>useWorldJourneyGuide(false));
 for(let i=0;i<WORLD_JOURNEY_STEPS.length;i++){
  expect(h.result.current.index).toBe(i);expect(h.result.current.finished).toBe(false);
  await act(()=>vi.advanceTimersByTimeAsync(WORLD_JOURNEY_STEPS[i].beats*JOURNEY_TICK_MS));
 }
 expect(h.result.current.index).toBe(4);expect(h.result.current.finished).toBe(true);
 await act(()=>vi.advanceTimersByTimeAsync(60000));expect(h.result.current.index).toBe(4);
 act(()=>h.result.current.replay());expect(h.result.current.index).toBe(0);expect(h.result.current.finished).toBe(false);
});
it('pauses without skipping content and cleans up timers when closed',async()=>{
 vi.useFakeTimers();const h=renderHook(()=>useWorldJourneyGuide(false));await act(()=>vi.advanceTimersByTimeAsync(800));
 const before=h.result.current.tick;act(()=>h.result.current.togglePause());await act(()=>vi.advanceTimersByTimeAsync(12000));
 expect(h.result.current.tick).toBe(before);expect(h.result.current.index).toBe(0);
 act(()=>h.result.current.togglePause());await act(()=>vi.advanceTimersByTimeAsync(400));expect(h.result.current.tick).toBe(before+1);
 h.unmount();expect(vi.getTimerCount()).toBe(0);
});
it('lets reduced-motion users advance at their own pace and revisit a scene',async()=>{
 vi.useFakeTimers();const h=renderHook(()=>useWorldJourneyGuide(true));await act(()=>vi.advanceTimersByTimeAsync(60000));expect(h.result.current.index).toBe(0);
 for(let i=0;i<4;i++)act(()=>h.result.current.next());expect(h.result.current.finished).toBe(true);
 act(()=>h.result.current.previous());expect(h.result.current.index).toBe(3);expect(h.result.current.finished).toBe(false);expect(vi.getTimerCount()).toBe(0);
});
