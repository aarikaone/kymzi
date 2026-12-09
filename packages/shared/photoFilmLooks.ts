export type FilmLookId='film35'|'disposable'|'goldenhour'|'coast'|'alpine'|'midnight'|'pastel'|'deepnoir';
export type PhotoFilmRender={key:string;cube:number[];dimension:number;grain:number;previewSize?:number};
export const FILM_LOOKS:{id:FilmLookId;name:string;grain:number}[]=[
 {id:'film35',name:'35mm',grain:.025},{id:'disposable',name:'Disposable',grain:.04},
 {id:'goldenhour',name:'Golden',grain:0},{id:'coast',name:'Coast',grain:0},
 {id:'alpine',name:'Alpine',grain:0},{id:'midnight',name:'Midnight',grain:.012},
 {id:'pastel',name:'Pastel',grain:.006},{id:'deepnoir',name:'Noir',grain:.022},
];
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
function tone(v:number,contrast:number,lift:number,shoulder:number,gamma:number){return lift+(1-lift-shoulder)*Math.pow(clamp((v-.5)*contrast+.5),gamma);}
/** Original Kymzi color grades: nonlinear tone curves, selective hues and split tones. */
export function filmGrade(id:FilmLookId,r:number,g:number,b:number):[number,number,number]{
 const l=.2126*r+.7152*g+.0722*b,shadow=(1-l)**2,light=l*l,mid=4*l*(1-l),green=clamp((g-Math.max(r,b))*3),blue=clamp((b-r)*2+(b-g)*1.5);
 let saturation=1,contrast=1,lift=0,shoulder=0,gamma=1;
 switch(id){
  case 'film35':saturation=1.06;contrast=1.12;lift=.022;shoulder=.035;gamma=1.03;break;
  case 'disposable':saturation=.94;contrast=1.16;lift=.055;shoulder=.035;gamma=.93;break;
  case 'goldenhour':saturation=1.08;contrast=1.05;lift=.012;shoulder=.035;gamma=.96;break;
  case 'coast':saturation=1.16;contrast=1.10;lift=.01;shoulder=.01;gamma=.93;break;
  case 'alpine':saturation=.92;contrast=1.24;lift=.006;shoulder=.015;break;
  case 'midnight':saturation=.85;contrast=1.32;shoulder=.015;gamma=1.08;break;
  case 'pastel':saturation=.74;contrast=.85;lift=.07;shoulder=.05;gamma=.96;break;
  case 'deepnoir':{const v=tone(.24*r+.64*g+.12*b,1.4,.008,.008,1.03);return [v,v,v];}
 }
 r=tone(l+(r-l)*saturation,contrast,lift,shoulder,gamma);g=tone(l+(g-l)*saturation,contrast,lift,shoulder,gamma);b=tone(l+(b-l)*saturation,contrast,lift,shoulder,gamma);
 switch(id){
  case 'film35':r+=-.015*shadow+.03*light+.035*green;g+=.015*shadow+.009*light-.015*green;b+=.022*shadow-.026*light-.025*green;break;
  case 'disposable':r+=.028*light+.012*mid;g+=.035*shadow+.016*light;b+=.015*shadow-.035*light;break;
  case 'goldenhour':r+=.09*mid+.025*light;g+=.035*mid+.012*light;b+=-.06*mid-.055*light+.025*shadow;break;
  case 'coast':r+=-.045*blue-.03*green+.025*light;g+=.065*blue+.025*green;b+=.045*blue+.03*green;break;
  case 'alpine':r+=-.025*shadow-.025*blue;g+=.012*shadow-.035*green+.01*blue;b+=.045*shadow+.01*blue;break;
  case 'midnight':r+=-.035*shadow+.065*light;g+=.015*shadow+.025*light;b+=.085*shadow-.035*light+.025*blue;break;
  case 'pastel':r+=.025*mid;g-=.012*mid;b+=.025*shadow-.018*light;break;
 }
 return [clamp(r),clamp(g),clamp(b)];
}
const cache=new Map<string,PhotoFilmRender>();
/** Red varies fastest, then green, then blue: Core Image's RGBA cube order. */
export function filmRender(id:string,intensity:number):PhotoFilmRender|undefined{
 const preset=FILM_LOOKS.find(p=>p.id===id),strength=Math.round(Math.max(0,Math.min(100,Number.isFinite(intensity)?intensity:0)));
 if(!preset||!strength)return;
 const key=`film-v1:${id}:${strength}`,cached=cache.get(key);if(cached){cache.delete(key);cache.set(key,cached);return cached;}
 const dimension=17,cube:number[]=[],amount=strength/100;
 for(let b=0;b<dimension;b++)for(let g=0;g<dimension;g++)for(let r=0;r<dimension;r++){
  const input=[r/16,g/16,b/16],graded=filmGrade(preset.id,input[0],input[1],input[2]);
  cube.push(...graded.map((v,i)=>input[i]+(v-input[i])*amount),1);
 }
 const result={key,cube,dimension,grain:preset.grain*amount};cache.set(key,result);
 if(cache.size>24)cache.delete(cache.keys().next().value!);return result;
}
export function applyFilmCube(pixels:Uint8ClampedArray,look:PhotoFilmRender){
 const {cube,dimension:n}=look,last=n-1;
 for(let i=0;i<pixels.length;i+=4){
  const r=pixels[i]/255*last,g=pixels[i+1]/255*last,b=pixels[i+2]/255*last,r0=Math.floor(r),g0=Math.floor(g),b0=Math.floor(b),rx=r-r0,gx=g-g0,bx=b-b0;
  for(let channel=0;channel<3;channel++){
   let value=0;
   for(let z=0;z<2;z++)for(let y=0;y<2;y++)for(let x=0;x<2;x++){
    const weight=(x?rx:1-rx)*(y?gx:1-gx)*(z?bx:1-bx),index=((Math.min(last,b0+z)*n+Math.min(last,g0+y))*n+Math.min(last,r0+x))*4+channel;
    value+=cube[index]*weight;
   }
   pixels[i+channel]=value*255;
  }
 }
 return pixels;
}
export function applyFilmGrain(pixels:Uint8ClampedArray,amount:number,width:number){
 if(!amount)return pixels;
 for(let i=0;i<pixels.length;i+=4){const p=i/4,x=p%width,y=Math.floor(p/width),seed=Math.sin(x*12.9898+y*78.233)*43758.5453,noise=(seed-Math.floor(seed)-.5)*amount*255;for(let c=0;c<3;c++)pixels[i+c]+=noise;}
 return pixels;
}
