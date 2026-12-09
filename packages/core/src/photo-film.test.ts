import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_PHOTO_RECIPE,PHOTO_FILTERS,applyPhotoRecipe,photoRenderLook} from '../../shared/photoFilters.ts';
import {filmGrade} from '../../shared/photoFilmLooks.ts';

function photo(){const pixels=new Uint8ClampedArray(32*32*4);for(let y=0;y<32;y++)for(let x=0;x<32;x++){const i=(y*32+x)*4;pixels.set([x*8,y*8,(x*5+y*3)%256,255-(x%4)],i);}return pixels;}
test('the eight curated film looks have valid, cached RGBA color cubes',()=>{
 assert.deepEqual(PHOTO_FILTERS.map(p=>p.name),['Original','35mm','Disposable','Golden','Coast','Alpine','Midnight','Pastel','Noir']);
 for(const preset of PHOTO_FILTERS.slice(1)){const recipe={...DEFAULT_PHOTO_RECIPE,preset:preset.id},look=photoRenderLook(recipe)!;assert.equal(look.dimension,17);assert.equal(look.cube.length,17**3*4);assert.ok(look.cube.every(v=>Number.isFinite(v)&&v>=0&&v<=1));assert.equal(photoRenderLook(recipe),look);assert.equal(photoRenderLook({...recipe,intensity:0}),undefined);}
});
test('each film grade is visibly distinct and zero strength restores original pixels and alpha',()=>{
 const original=photo(),results=new Set<string>();
 for(const preset of PHOTO_FILTERS){const recipe={...DEFAULT_PHOTO_RECIPE,preset:preset.id},pixels=applyPhotoRecipe(photo(),recipe,32);results.add(Buffer.from(pixels).toString('base64'));for(let i=3;i<pixels.length;i+=4)assert.equal(pixels[i],original[i]);assert.deepEqual(applyPhotoRecipe(photo(),{...recipe,intensity:0},32),original);}
 assert.equal(results.size,9);
});
test('film grades use nonlinear tones and Noir remains monochrome after grain',()=>{
 const middle=filmGrade('film35',.5,.5,.5),black=filmGrade('film35',0,0,0),white=filmGrade('film35',1,1,1);assert.ok(middle.some((v,i)=>Math.abs(v-(black[i]+white[i])/2)>.005));
 const recipe={...DEFAULT_PHOTO_RECIPE,preset:'deepnoir'},pixels=applyPhotoRecipe(photo(),recipe,32);for(let i=0;i<pixels.length;i+=4){assert.equal(pixels[i],pixels[i+1]);assert.equal(pixels[i+1],pixels[i+2]);}
 assert.deepEqual(applyPhotoRecipe(photo(),recipe,32),pixels);
});
