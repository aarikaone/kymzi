import {inviteRewards,type PreviewState} from '@rymzi/core';
import {Icon} from './icons';
import './bottle-boost.css';
export function BottleBoost({state,onInvite}:{state:PreviewState;onInvite?:()=>void}){
 if(!state.profile||state.profile.ageBand==='10-12')return null;const reward=inviteRewards(state);
 return <section className="bottle-boost" aria-label="Bottle visibility rewards"><div className="bottle-boost-score"><span><Icon name="spark" size={16}/>Invite points</span><strong>{reward.points.toLocaleString('en')}<small>pts</small></strong><small>{reward.joined} {reward.joined===1?'friend joined':'friends joined'}</small></div><div className="bottle-boost-priority"><span>Bottle visibility</span><div aria-label={`Discovery priority bonus ${reward.priorityBoost}`}><i/><i/><i/><i/><i/></div><strong>{reward.joined?'Boosted':'Ready to rise'}</strong></div><p>+{reward.pointsPerJoin} points per join. Only bottle matches make Roamies.</p>{onInvite&&<button onClick={onInvite}>Boost my bottle<Icon name="arrow" size={17}/></button>}</section>;
}
