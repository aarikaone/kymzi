import {useState} from 'react';
import {DEFAULT_PHOTO_RECIPE,PHOTO_FILTERS,type PhotoRecipe,type PhotoLook} from '../../../packages/shared/photoFilters';
import {FilterPhoto} from './PhotoFilterPreview';

type Adjustment=keyof PhotoLook|'intensity';
const adjustments:{id:Adjustment;label:string;min:number;max:number}[]=[
 {id:'exposure',label:'Light',min:-50,max:50},{id:'contrast',label:'Contrast',min:-50,max:50},{id:'saturation',label:'Color',min:-50,max:50},
 {id:'warmth',label:'Warmth',min:-50,max:50},{id:'fade',label:'Fade',min:0,max:50},{id:'intensity',label:'Strength',min:0,max:100},
];
export function PhotoEditorControls({source,recipe,onChange,disabled}:{source:string;recipe:PhotoRecipe;onChange:(recipe:PhotoRecipe)=>void;disabled:boolean}){
 const [custom,setCustom]=useState(false),[active,setActive]=useState<Adjustment>('exposure'),control=adjustments.find(a=>a.id===active)!,value=active==='intensity'?recipe.intensity:recipe.tune[active];
 function change(value:number){onChange(active==='intensity'?{...recipe,intensity:value}:{...recipe,tune:{...recipe.tune,[active]:value}});}
 return <div className="checkin-editor-controls"><div className="checkin-editor-tabs" role="group" aria-label="Photo tools"><button disabled={disabled} aria-pressed={!custom} onClick={()=>setCustom(false)}>Filters</button><button disabled={disabled} aria-pressed={custom} onClick={()=>setCustom(true)}>Custom</button>{custom&&<button className="checkin-reset" disabled={disabled} onClick={()=>onChange(DEFAULT_PHOTO_RECIPE)}>Reset</button>}</div>
  <div className="checkin-editor-panel"><div className="checkin-editor-pane" aria-hidden={!custom}><div className="checkin-custom-panel"><div className="checkin-adjustments" role="group" aria-label="Custom adjustments">{adjustments.map(a=><button disabled={disabled} key={a.id} aria-pressed={active===a.id} onClick={()=>setActive(a.id)}>{a.label}</button>)}</div><label className="checkin-slider"><span>{control.label}<output>{value}</output></span><input type="range" aria-label={control.label} min={control.min} max={control.max} value={value} disabled={disabled} onChange={e=>change(Number(e.target.value))}/></label></div></div><div className="checkin-editor-pane" aria-hidden={custom}><div className="checkin-filter-rail" aria-label="Photo filters">{PHOTO_FILTERS.map(p=><button key={p.id} disabled={disabled} aria-label={`${p.name} filter`} aria-pressed={recipe.preset===p.id} onClick={()=>onChange({...recipe,preset:p.id,intensity:100})}><span><FilterPhoto thumbnail source={source} recipe={{preset:p.id,intensity:100,tune:DEFAULT_PHOTO_RECIPE.tune}}/></span><small>{p.name}</small></button>)}</div></div></div>
 </div>;
}
