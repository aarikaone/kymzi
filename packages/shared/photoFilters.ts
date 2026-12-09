import {FILM_LOOKS,filmRender,applyFilmCube,applyFilmGrain} from './photoFilmLooks.ts';
export type PhotoLook={exposure:number;contrast:number;saturation:number;warmth:number;fade:number};
export type PhotoPreset={id:string;name:string;group:'Clean'|'Sun'|'Film'|'Night';look:PhotoLook};
const look=(exposure=0,contrast=0,saturation=0,warmth=0,fade=0):PhotoLook=>({exposure,contrast,saturation,warmth,fade});
const presetRows:[string,string,PhotoPreset['group'],PhotoLook][]=[
 ['original','Original','Clean',look()],['pop','Pop','Clean',look(3,14,26)],['crisp','Crisp','Clean',look(4,20,5,-3)],['airy','Airy','Clean',look(12,-10,-8,3,5)],['lush','Lush','Clean',look(2,8,38,-4)],['postcard','Postcard','Clean',look(4,16,16,8)],
 ['sundaze','Sundaze','Sun',look(6,4,16,22,4)],['golden','Golden','Sun',look(4,12,8,34)],['riviera','Riviera','Sun',look(6,8,24,-12)],['peach','Peach','Sun',look(9,-5,-10,20,7)],['desert','Desert','Sun',look(3,16,-18,30,6)],['azure','Azure','Sun',look(3,10,16,-28)],
 ['analog','Analog','Film',look(0,10,-20,10,13)],['faded','Faded','Film',look(5,-15,-18,5,20)],['nostalgia','Nostalgia','Film',look(1,4,-32,24,12)],['mono','Mono','Film',look(2,18,-100)],['silver','Silver','Film',look(6,4,-100,-6,10)],['noir','Noir','Film',look(-4,40,-100)],
 ['bluehour','Blue hour','Night',look(0,13,5,-30,3)],['neon','Neon','Night',look(0,28,45,-12)],['moon','Moon','Night',look(9,-4,-25,-20,4)],['cinema','Cinema','Night',look(-2,24,-18,-6,6)],['ember','Ember','Night',look(-2,24,10,25)],['afterglow','Afterglow','Night',look(4,10,-8,14,12)],
];
const LEGACY_PHOTO_FILTERS:readonly PhotoPreset[]=presetRows.map(([id,name,group,value])=>({id,name,group,look:value}));
export const PHOTO_FILTERS:readonly PhotoPreset[]=[LEGACY_PHOTO_FILTERS[0],...FILM_LOOKS.map(p=>({id:p.id,name:p.name,group:'Film' as const,look:look()}))];
export const DEFAULT_PHOTO_TUNE:PhotoLook=look();
export type PhotoRecipe={preset:string;intensity:number;tune:PhotoLook};
export const DEFAULT_PHOTO_RECIPE:PhotoRecipe={preset:'original',intensity:100,tune:{...DEFAULT_PHOTO_TUNE}};
const clamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,Number.isFinite(n)?n:0));
export function photoColorMatrix(recipe:PhotoRecipe):number[]{
 const preset=PHOTO_FILTERS.find(p=>p.id===recipe.preset)??LEGACY_PHOTO_FILTERS.find(p=>p.id===recipe.preset)??PHOTO_FILTERS[0],strength=clamp(recipe.intensity,0,100)/100;
 const v=Object.fromEntries(Object.keys(DEFAULT_PHOTO_TUNE).map(key=>{const k=key as keyof PhotoLook;return [key,clamp(preset.look[k]*strength+(recipe.tune[k]??0),-100,100)];})) as PhotoLook;
 const s=Math.max(0,1+v.saturation/100),c=1+v.contrast/100,b=2**(v.exposure/100),fade=Math.max(0,v.fade)/100*.35,w=v.warmth/100*.15;
 const rows=[.2126,.7152,.0722].map((l,i)=>[0,1,2].map(j=>((i===j?s:0)+(1-s)*[.2126,.7152,.0722][j])*c*b*(1-fade)));
 const offset=(.5-.5*c)*b*(1-fade)+fade;
 return [...rows[0],0,offset+w,...rows[1],0,offset,...rows[2],0,offset-w,0,0,0,1,0];
}
/** Same sRGB transform for Canvas pixels and the native SVG editor/export. */
export function applyPhotoMatrix(pixels:Uint8ClampedArray,m:readonly number[]){for(let i=0;i<pixels.length;i+=4){const r=pixels[i]/255,g=pixels[i+1]/255,b=pixels[i+2]/255;pixels[i]=(m[0]*r+m[1]*g+m[2]*b+m[4])*255;pixels[i+1]=(m[5]*r+m[6]*g+m[7]*b+m[9])*255;pixels[i+2]=(m[10]*r+m[11]*g+m[12]*b+m[14])*255;}return pixels;}

export const photoRenderLook=(recipe:PhotoRecipe)=>filmRender(recipe.preset,recipe.intensity);
/** Shared color-cube pipeline for browser previews and saved JPEGs. */
export function applyPhotoRecipe(pixels:Uint8ClampedArray,recipe:PhotoRecipe,width:number){const film=photoRenderLook(recipe);if(film)applyFilmCube(pixels,film);applyPhotoMatrix(pixels,photoColorMatrix(recipe));if(film)applyFilmGrain(pixels,film.grain,width);return pixels;}
