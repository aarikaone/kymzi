import {Icon} from './icons';
import './checkin-shared.css';

export function CheckInShared({image,place,city}:{image:string;place:string;city:string}){
 return <section className="checkin-shared" role="status" aria-live="polite">
  <div className="checkin-shared-art" aria-hidden="true"><span className="checkin-shared-ring"/><div className="checkin-shared-photo"><img src={image} alt=""/></div>{[0,1,2].map(i=><span key={i} className={'checkin-shared-person person-'+i}><Icon name="user" size={20}/></span>)}<span className="checkin-shared-check"><Icon name="check" size={25}/></span></div>
  <h1>Shared with your Roamies</h1>
  <p><Icon name="pin" size={15}/><span>{place} · {city}</span></p>
 </section>;
}
