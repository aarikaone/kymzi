import {expect,it,vi} from 'vitest';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import {FilterPhoto} from './PhotoFilterPreview';
import {drawCheckInPhoto,loadCheckInImage} from './checkInPhoto';
import {DEFAULT_PHOTO_RECIPE} from '../../../packages/shared/photoFilters';
vi.mock('./checkInPhoto',()=>({drawCheckInPhoto:vi.fn(),loadCheckInImage:vi.fn()}));
it('keeps the chosen photo visible while the canvas is loading and shares the decode with thumbnails',async()=>{
 let done!:(image:HTMLImageElement)=>void;vi.mocked(loadCheckInImage).mockImplementationOnce(()=>new Promise(resolve=>{done=resolve;}));
 const view=render(<><FilterPhoto source="photo-shared" recipe={DEFAULT_PHOTO_RECIPE}/><FilterPhoto thumbnail source="photo-shared" recipe={{...DEFAULT_PHOTO_RECIPE,preset:'pop'}}/></>);
 expect(view.container.querySelectorAll('img[src="photo-shared"]')).toHaveLength(2);expect(loadCheckInImage).toHaveBeenCalledTimes(1);expect(screen.getAllByRole('img')[0].getAttribute('style')).toContain('opacity: 0');
 done(new Image());await waitFor(()=>expect(drawCheckInPhoto).toHaveBeenCalledTimes(2));expect(screen.getAllByRole('img')[0].getAttribute('style')).toContain('opacity: 1');
});
it('makes a failed preview retryable instead of leaving a blank canvas',async()=>{
 vi.mocked(loadCheckInImage).mockRejectedValueOnce(new Error('Decode failed')).mockResolvedValueOnce(new Image());
 render(<FilterPhoto source="photo-retry" recipe={DEFAULT_PHOTO_RECIPE}/>);
 fireEvent.click(await screen.findByRole('button',{name:'Retry photo preview'}));
 await waitFor(()=>expect(screen.queryByRole('button',{name:'Retry photo preview'})).toBeNull());await waitFor(()=>expect(screen.getByRole('img').getAttribute('style')).toContain('opacity: 1'));
});
