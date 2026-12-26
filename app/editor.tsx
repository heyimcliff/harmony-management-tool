"use client"
import {Description} from './description'
import {useState,useRef} from 'react'
import {X, Trash2} from 'lucide-react'
import {PlanFields} from './plan-ui'
import {type Project,type Task,areas, priorities, statuses,types,persons} from './model'
import {Modal,Tag} from './page'
export default function Editor({p,shared,original,id,exists,busy,error,cancel,save}:{p:Project,shared:boolean,original:Task,id:string,exists:boolean,busy:boolean,error:string,cancel:()=>void,save:(t:Task,remove?:boolean)=>void}){
 const scroller=useRef<HTMLDivElement>(null)
 function jump(id:string){
  const body=scroller.current
  if(!body)return
  const target=body.querySelector<HTMLElement>('#'+id)
  body.scrollTop=target?body.scrollTop+target.getBoundingClientRect().top-body.getBoundingClientRect().top-14:0
 }
 const [t,set]=useState(original),[confirm,ask]=useState('')
 const change=(v:Partial<Task>)=>set({...t,...v})
 function close(){if(JSON.stringify(t)!==JSON.stringify(original))ask('discard');else cancel()}
 return <Modal wide close={close}><form className="editor" onSubmit={e=>{e.preventDefault();if(!busy&&!confirm&&t.title.trim())save(t)}}>
 <div className="row top"><b>{exists?id:'New task · '+id}{shared?' · Team board':''}</b><button type="button" onClick={close} aria-label="Close"><X size={21}/></button></div>
 <div className="shortcuts" aria-label="Task navigation">
 <button type="button" onClick={()=>jump('start')}>Description</button>
 <button type="button" onClick={()=>jump('settings')}>Task details</button>
 </div>
 <div className="scroll" ref={scroller}><label>Task title<input className="big" required autoFocus={!exists} maxLength={160} value={t.title} placeholder="What needs to be done?" onChange={e=>change({title:e.target.value})}/></label>
 <Description text={t.description} update={description=>change({description})}/>
 <div id="settings" className="grid3">{(['status','priority','type'] as const).map((k,i)=><label key={k}>{['Status','Priority','Type'][i]}<select value={t[k]} onChange={e=>change({[k]:e.target.value})}>{[statuses,priorities,types][i].map(v=><option key={v}>{v}</option>)}</select></label>)}</div>
 <label>Assignee<select value={t.person} onChange={e=>change({person:e.target.value as Task['person']})}><option value="">Unassigned</option>{persons.map(name=><option key={name}>{name}</option>)}</select></label>
 <PlanFields p={p} t={t} change={change}/>
 <section><h3>Work areas</h3><div className="tags">{areas.map(a=><button key={a} className={'option '+(t.area.includes(a)?'picked':'')} type="button" aria-pressed={t.area.includes(a)} onClick={()=>change({area:t.area.includes(a)?t.area.length>1?t.area.filter(x=>x!==a):t.area:[...t.area,a]})}><Tag area={a}/></button>)}</div></section>
 </div>
 {confirm?<div className="bar"><b>{confirm==='delete'?'Permanently delete this task?':'Discard unsaved changes?'}</b><div className="actions"><button className="secondary" type="button" onClick={()=>ask('')}>Back</button><button className="primary danger" type="button" disabled={busy} onClick={()=>confirm==='delete'?save(original,true):cancel()}>{confirm==='delete'?'Delete task':'Discard changes'}</button></div></div>:
 <div className="bar">{error&&<div className="error" role="alert">{error}</div>}
 <div className="actions">{exists&&!shared&&<button type="button" className="delete" onClick={()=>ask('delete')}><Trash2 size={16}/>Delete</button>}<button className="secondary" type="button" onClick={close}>Cancel</button><button className="primary" disabled={busy||!t.title.trim()}>{busy?'Saving…':exists?'Save changes':'Create task'}</button></div></div>}
 </form></Modal>
}
