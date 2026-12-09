/** Keep the selected photo and look; reduce output dimensions when JPEG limits require it. */
export async function encodePhotoWithResize(render:(size:number)=>Promise<string>,requestedSize:number){
 const requested=Number.isFinite(requestedSize)&&requestedSize>0?Math.max(32,Math.min(900,Math.floor(requestedSize))):0;
 const sizes=requested?[requested,...[720,540,420,320,256,128,64].filter(size=>size<requested)]:[0,320,256,128,64];
 let lastError:unknown;
 for(const size of sizes){
  try{return await render(size);}
  catch(error){
   if(!/too large|photo_too_large/i.test(String((error as Error)?.message??error)))throw error;
   lastError=error;
  }
 }
 throw lastError;
}
