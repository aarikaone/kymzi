import {beforeEach,expect,it,vi} from 'vitest';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import {NativeFilterPhoto} from '../../mobile/components/NativePhotoFilterPreview';
import {nativePhotoFilterEngine} from '../../mobile/components/nativePhotoFilterEngine';
import {DEFAULT_PHOTO_RECIPE} from '../../../packages/shared/photoFilters';

vi.mock('react-native',()=>({
 View:({children}:any)=><div>{children}</div>,Text:({children}:any)=><span>{children}</span>,
 Image:({source,onLoad,onError}:any)=><img alt="Photo" src={source.uri} onLoad={onLoad} onError={onError}/>,
 Pressable:({children,onPress,accessibilityLabel}:any)=><button aria-label={accessibilityLabel} onClick={onPress}>{children}</button>,
 ActivityIndicator:()=><span role="status">Loading photo</span>,StyleSheet:{create:(styles:any)=>styles,absoluteFillObject:{}},
}));
vi.mock('react-native-svg',()=>({default:()=>null,Defs:()=>null,Filter:()=>null,FeColorMatrix:()=>null,Image:()=>null}));
vi.mock('../../mobile/components/nativePhotoFilterEngine',()=>{const engine={engine:'Core Image',renderAsync:vi.fn(),renderLookAsync:vi.fn()};return {nativePhotoFilterEngine:engine,renderPhotoWithEngine:(source:any,matrix:any,limit:any,look:any,size:any)=>look?engine.renderLookAsync(source,matrix,{...look,previewSize:size},limit):engine.renderAsync(source,matrix,limit)};});
const engine=vi.mocked(nativePhotoFilterEngine!.renderAsync),jpeg=(n:string)=>'data:image/jpeg;base64,'+n.repeat(120),pop={...DEFAULT_PHOTO_RECIPE,preset:'pop'};
beforeEach(()=>{engine.mockReset();vi.mocked(nativePhotoFilterEngine!.renderLookAsync!).mockReset();});

it('shows the original photo directly and restores it immediately after comparing a filter',async()=>{
 const source=jpeg('a'),filtered=jpeg('b'),onLoad=vi.fn();engine.mockResolvedValue(filtered);
 const view=render(<NativeFilterPhoto source={source} recipe={DEFAULT_PHOTO_RECIPE} onLoad={onLoad}/>);
 expect(screen.getByRole('img').getAttribute('src')).toBe(source);fireEvent.load(screen.getByRole('img'));
 await waitFor(()=>expect(onLoad).toHaveBeenCalledTimes(1));expect(engine).not.toHaveBeenCalled();
 view.rerender(<NativeFilterPhoto source={source} recipe={pop} onLoad={onLoad}/>);
 await waitFor(()=>expect(screen.getAllByRole('img')).toHaveLength(2));fireEvent.load(screen.getAllByRole('img')[1]);
 await waitFor(()=>expect(onLoad).toHaveBeenCalledTimes(2));
 view.rerender(<NativeFilterPhoto source={source} recipe={DEFAULT_PHOTO_RECIPE} onLoad={onLoad}/>);
 await waitFor(()=>expect(onLoad).toHaveBeenCalledTimes(3));expect(screen.getAllByRole('img')).toHaveLength(1);expect(screen.queryByRole('status')).toBeNull();
});

it('keeps the selected photo visible during rendering and offers retry after a native failure',async()=>{
 const source=jpeg('c'),filtered=jpeg('d'),onError=vi.fn(),onLoad=vi.fn();engine.mockRejectedValueOnce(new Error('Preview failed')).mockResolvedValue(filtered);
 render(<NativeFilterPhoto source={source} recipe={pop} onError={onError} onLoad={onLoad}/>);
 expect(screen.getByRole('img').getAttribute('src')).toBe(source);
 await waitFor(()=>expect(onError).toHaveBeenCalledWith('Preview failed'));expect(onLoad).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('button',{name:'Retry photo preview'}));
 await waitFor(()=>expect(screen.getAllByRole('img')).toHaveLength(2));expect(screen.getAllByRole('img')[1].getAttribute('src')).toBe(filtered);
 fireEvent.load(screen.getAllByRole('img')[1]);await waitFor(()=>expect(onLoad).toHaveBeenCalledTimes(1));expect(engine).toHaveBeenCalledTimes(2);
});

it('ignores a late preview from a different selected photo',async()=>{
 let finish!:(uri:string)=>void;engine.mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;})).mockResolvedValue(jpeg('g'));
 const view=render(<NativeFilterPhoto source={jpeg('e')} recipe={pop}/>);
 view.rerender(<NativeFilterPhoto source={jpeg('f')} recipe={pop}/>);
 await waitFor(()=>expect(screen.getAllByRole('img')).toHaveLength(2));finish(jpeg('h'));
 await new Promise(resolve=>setTimeout(resolve,0));expect(screen.getAllByRole('img').map(img=>img.getAttribute('src'))).toEqual([jpeg('f'),jpeg('g')]);
});

it('renders a film lookup even when its custom-adjustment matrix is identity',async()=>{
 const source=jpeg('i'),filtered=jpeg('j'),renderFilm=vi.mocked(nativePhotoFilterEngine!.renderLookAsync!);renderFilm.mockResolvedValue(filtered);
 render(<NativeFilterPhoto source={source} recipe={{...DEFAULT_PHOTO_RECIPE,preset:'coast'}}/>);
 await waitFor(()=>expect(screen.getAllByRole('img')).toHaveLength(2));expect(screen.getAllByRole('img')[1].getAttribute('src')).toBe(filtered);
 expect(renderFilm).toHaveBeenCalledWith(source,expect.any(Array),expect.objectContaining({key:'film-v1:coast:100',dimension:17,previewSize:900}),180000);expect(engine).not.toHaveBeenCalled();
});
