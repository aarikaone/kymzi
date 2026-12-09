import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fieldScrollOffset} from '../../shared/keyboardVisibility.ts';

test('a caption below the keyboard scrolls into the available area',()=>{
 const target=fieldScrollOffset(100,{top:400,bottom:478},{top:100,bottom:350});
 assert.equal(target,240);assert.equal(478-(target-100),338);
});
test('visible captions do not move while typing',()=>assert.equal(fieldScrollOffset(140,{top:160,bottom:238},{top:100,bottom:350}),140));
test('a caption above the visible area scrolls back without a negative offset',()=>{
 assert.equal(fieldScrollOffset(140,{top:80,bottom:158},{top:100,bottom:350}),108);
 assert.equal(fieldScrollOffset(0,{top:80,bottom:158},{top:100,bottom:350}),0);
});
test('large text fields align at the top and remain stable on the next measurement',()=>{
 const target=fieldScrollOffset(50,{top:180,bottom:480},{top:100,bottom:300});assert.equal(target,118);
 assert.equal(fieldScrollOffset(target,{top:112,bottom:412},{top:100,bottom:300}),target);
});
