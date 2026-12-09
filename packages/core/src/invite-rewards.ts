import {palFindingProgress} from './launch.ts';
import type {PreviewState} from './preview.ts';
export const POINTS_PER_INVITE_JOIN=100;
/** Local prototype rewards for distinct confirmed joins, never copied/shared links. */
export function inviteRewards(state:PreviewState){
 const joined=palFindingProgress(state).friends.filter(r=>r.invite.kind==='friend').length;
 return {joined,points:joined*POINTS_PER_INVITE_JOIN,pointsPerJoin:POINTS_PER_INVITE_JOIN,priorityBoost:joined*8};
}
