/** Scroll only as far as needed to keep the focused field inside the visible area. */
export function fieldScrollOffset(offset:number,field:{top:number;bottom:number},viewport:{top:number;bottom:number},gap=12){
 const top=viewport.top+gap,bottom=viewport.bottom-gap;
 if(![offset,field.top,field.bottom,top,bottom].every(Number.isFinite)||bottom<=top)return offset;
 const delta=field.bottom-field.top>bottom-top?field.top-top:field.top<top?field.top-top:field.bottom>bottom?field.bottom-bottom:0;
 return Math.max(0,offset+delta);
}
