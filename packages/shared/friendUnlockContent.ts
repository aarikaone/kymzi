import {palFindingProgress,type PreviewState} from '@rymzi/core';
export function friendUnlockContent(state:PreviewState){
 const progress=palFindingProgress(state);
 return {...progress,requirement:progress.canPlay?'Worldwide matching is unlocked.':`Invite ${progress.remaining} more ${progress.remaining===1?'friend':'friends'}.`,explanation:progress.canPlay?'Pick a postcard. Match 2 of 3 answers to connect.':'Every friend who joins earns you 100 points and boosts your bottle.',progressLabel:`${progress.count} of ${progress.goal} friends joined`,benefit:'Then open bottles. Match 2 of 3 to meet a Roamie.'};
}
