import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPhotoPreviewRenderer} from '../../../apps/mobile/components/nativePhotoPreview.ts';

const jpeg='data:image/jpeg;base64,'+'a'.repeat(120);
test('shares in-flight and completed previews instead of rendering a look twice',async()=>{
 let calls=0,finish!:(value:string)=>void;
 const preview=createPhotoPreviewRenderer(async()=>{calls++;return new Promise<string>(resolve=>{finish=resolve;});});
 const one=preview('photo',[1],true),two=preview('photo',[1],true);
 assert.equal(one,two);assert.equal(calls,1);finish(jpeg);
 assert.equal(await one,jpeg);assert.equal(await preview('photo',[1],true),jpeg);assert.equal(calls,1);
});
test('prioritizes the selected look ahead of queued thumbnails and limits native work',async()=>{
 const started:string[]=[],finishes:(()=>void)[]=[];
 const preview=createPhotoPreviewRenderer(async source=>{started.push(source);return new Promise<string>(resolve=>finishes.push(()=>resolve(jpeg)));});
 const pending=[preview('thumb-1',[1],true),preview('thumb-2',[1],true),preview('thumb-3',[1],true),preview('selected-photo',[2])];
 assert.deepEqual(started,['thumb-1','thumb-2']);finishes[0]();await pending[0];await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(started,['thumb-1','thumb-2','selected-photo']);finishes[1]();await pending[1];await new Promise(resolve=>setImmediate(resolve));
 assert.equal(started[3],'thumb-3');finishes[2]();finishes[3]();await Promise.all(pending);
});
test('failed renders can be retried and do not prevent the next photo from rendering',async()=>{
 let calls=0;const preview=createPhotoPreviewRenderer(async()=>{if(++calls===1)throw new Error('Decode failed');return jpeg;});
 await assert.rejects(preview('photo',[1]),/Decode failed/);
 assert.equal(await preview('photo',[1]),jpeg);assert.equal(calls,2);
});
test('does not reuse a different photo or a different adjustment',async()=>{
 let calls=0;const preview=createPhotoPreviewRenderer(async()=>{calls++;return jpeg;});
 await preview('first-photo',[1]);await preview('second-photo',[1]);await preview('first-photo',[2]);assert.equal(calls,3);
});

test('different film cubes do not share a cached image when the tuning matrix is identical',async()=>{
 let calls=0;const preview=createPhotoPreviewRenderer(async()=>{calls++;return jpeg;});
 await preview('photo',[1],true,{key:'coast',cube:[],dimension:17,grain:0});await preview('photo',[1],true,{key:'alpine',cube:[],dimension:17,grain:0});assert.equal(calls,2);
});
