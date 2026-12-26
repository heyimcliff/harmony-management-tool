"use client"
import {BlockerField,CopyId} from './blockers'
import {Description} from './description'
import {useState,useRef} from 'react'
import {X, Trash2} from 'lucide-react'
import {PlanFields} from './plan-ui'
import {type Project,type Task,efforts,durations,areas, priorities, statuses,types,persons,code,validLinks} from './model'
import {Modal,Tag} from './page'
export default function Editor({p,shared,owner,original,id,exists,busy,error,cancel,save}:{p:Project,shared:boolean,owner:boolean,original:Task,id:string,exists:boolean,busy:boolean,error:string,cancel:()=>void,save:(t:Task,remove?:boolean)=>void}){
 const scroller=useRef<HTMLDivElement>(null)
 function jump(id:string){
  const body=scroller.current
  if(!body)return
  const target=body.querySelector<HTMLElement>('#'+id)
  body.scrollTop=target?body.scrollTop+target.getBoundingClientRect().top-body.getBoundingClientRect().top-14:0
 }
 const [t,set]=useState(original),[confirm,ask]=useState('')
 const change=(v:Partial<Task>)=>set({...t,...v})
 const exact=t.status==='Blocked'&&!t.blockedBy?.taskId?t.blockedBy?.reason?.trim().toUpperCase():undefined
 const link=exact?p.tasks.find(x=>code(p,x)===exact):undefined
 const updated:Task={...t,blockedBy:t.status==='Blocked'?(link?{taskId:link.id}:t.blockedBy):undefined}
 const issue=t.status!=='Blocked'?'':exact===id||t.blockedBy?.taskId===t.id?'A task cannot block itself.':
  !updated.blockedBy?.taskId&&!updated.blockedBy?.reason?.trim()?'Link a task or enter a reason.':
  !validLinks([...p.tasks.filter(x=>x.id!==t.id),updated])?'This link would create a circular dependency.':''
 function close(){if(JSON.stringify(t)!==JSON.stringify(original))ask('discard');else cancel()}
 return <Modal wide close={close}><form className="editor" onSubmit={e=>{e.preventDefault();if(!busy&&!confirm&&!issue&&t.title.trim())save(updated)}}>
 <div className="row top"><span className="ticketId"><b>{exists?id:shared?'New task':'New task · '+id}</b>{exists&&<CopyId id={id}/>}{shared&&<span> · Team board</span>}</span><button type="button" onClick={close} aria-label="Close"><X size={21}/></button></div>
 <div className="shortcuts" aria-label="Task navigation">
 <button type="button" onClick={()=>jump('start')}>Task details</button>
 <button type="button" onClick={()=>jump('description')}>Description</button>
 </div>
 <div className="scroll" ref={scroller}><label>Task title<input className="big" required autoFocus={!exists} maxLength={160} value={t.title} placeholder="What needs to be done?" onChange={e=>change({title:e.target.value})}/></label>
 <div id="settings" className="grid3">{(['status','priority','type'] as const).map((k,i)=><label key={k}>{['Status','Priority','Type'][i]}<select value={t[k]} onChange={e=>change({[k]:e.target.value})}>{[statuses,priorities,types][i].map(v=><option key={v}>{v}</option>)}</select></label>)}</div>
 {t.status==='Blocked'&&<><BlockerField p={p} t={t} change={change}/>{issue&&<small className="blockIssue" role="status">{issue}</small>}</>}
 <div className="assignment"><label>Assignee<select value={t.person} onChange={e=>change({person:e.target.value as Task['person']})}><option value="">Unassigned</option>{persons.map(name=><option key={name}>{name}</option>)}</select></label>
 <label>Effort<select value={t.effort??''} onChange={e=>change({effort:e.target.value?Number(e.target.value) as Task['effort']:undefined})}>
 <option value="">Unestimated</option>{efforts.map((n,i)=><option key={n} value={n}>{n} {n===1?'pt':'pts'} · {durations[i]}</option>)}</select></label></div>
 {owner&&<><label>Sprint<select value={t.sprintId??''} onChange={e=>change({sprintId:e.target.value||undefined})}>
 <option value="">Backlog only</option>{p.sprints?.map(s=><option key={s.id} value={s.id}>{s.name}{shared?(s.shared?' · Shared':' · Private'):''}</option>)}</select></label>
 <PlanFields p={p} t={t} change={change}/></>}
 <section><h3>Work areas</h3><div className="tags">{areas.map(a=><button key={a} className={'option '+(t.area.includes(a)?'picked':'')} type="button" aria-pressed={t.area.includes(a)} onClick={()=>change({area:t.area.includes(a)?t.area.length>1?t.area.filter(x=>x!==a):t.area:[...t.area,a]})}><Tag area={a}/></button>)}</div></section>
 <div id="description"><Description text={t.description} update={description=>change({description})}/></div>
 </div>
 {confirm?<div className="bar">{error&&<div className="error" role="alert">{error}</div>}<b>{confirm==='delete'?(t.sprintId?'Delete this task permanently from the sprint and the project?':'Permanently delete this task?'):'Discard unsaved changes?'}</b><div className="actions"><button className="secondary" type="button" onClick={()=>ask('')}>Back</button><button className="primary danger" type="button" disabled={busy} onClick={()=>confirm==='delete'?save(original,true):cancel()}>{confirm==='delete'?'Delete task':'Discard changes'}</button></div></div>:
 <div className="bar">{error&&<div className="error" role="alert">{error}</div>}
 <div className="actions">{exists&&<button type="button" className="delete" onClick={()=>ask('delete')}><Trash2 size={16}/>Delete</button>}<button className="secondary" type="button" onClick={close}>Cancel</button><button className="primary" disabled={busy||!!issue||!t.title.trim()}>{busy?'Saving…':exists?'Save changes':'Create task'}</button></div></div>}
 </form></Modal>
}
