import {test} from 'node:test';
import assert from 'node:assert/strict';
import {encodePhotoWithResize} from '../../shared/photoEncoding.ts';
test('a detailed photo automatically shrinks until its filtered JPEG fits',async()=>{
 const sizes:number[]=[];const result=await encodePhotoWithResize(async size=>{sizes.push(size);if(size>540)throw new Error('This photo is too large. Choose another.');return 'filtered JPEG';},900);
 assert.equal(result,'filtered JPEG');assert.deepEqual(sizes,[900,720,540]);
});
test('small thumbnails are never enlarged during a size retry',async()=>{
 const sizes:number[]=[];await encodePhotoWithResize(async size=>{sizes.push(size);if(size>64)throw new Error('PHOTO_TOO_LARGE');return 'thumbnail';},128);assert.deepEqual(sizes,[128,64]);
});
test('a failed full-size export can recover without changing the chosen photo',async()=>{
 const sizes:number[]=[];await encodePhotoWithResize(async size=>{sizes.push(size);if(size===0)throw new Error('This photo is too large.');return 'saved JPEG';},0);assert.deepEqual(sizes,[0,320]);
});
test('invalid photos and other native errors remain actionable without repeated rendering',async()=>{
 let calls=0;await assert.rejects(encodePhotoWithResize(async()=>{calls++;throw new Error('Choose another photo.');},900),/Choose another photo/);assert.equal(calls,1);
});
