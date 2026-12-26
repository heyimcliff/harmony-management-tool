"use client"
import {useState} from 'react'
import {ChevronRight,LockKeyhole,Users,Repeat2,Trash2,X,Plus,Search,CheckCircle2} from 'lucide-react'
import {type Project,type Sprint,code} from './model'
import {effortSummary,type SprintOperation} from './sprints'
import {Modal} from './page'

export function SprintList({p,open,create}:{p:Project,open:(id:string)=>void,create?:()=>void}){
 if(!p.sprints?.length)return <section className="sprintEmpty">
  <span className="sprintIcon"><Repeat2 size={28}/></span>
  <h2>{create?'Plan your first sprint':'No shared sprints yet'}</h2>
  <p>{create?'Choose tasks from your backlog and set a goal for the team.':'When the owner shares a sprint, it will appear here.'}</p>
  {create&&<button className="primary" onClick={create}><Plus size={17}/>Create sprint</button>}
 </section>
 return <section className="sprintList" aria-label="Sprints">
 {p.sprints.map(s=>{
 const tasks=p.tasks.filter(t=>t.sprintId===s.id)
 const done=tasks.filter(t=>t.status==='Complete').length
 const pct=tasks.length?Math.round(done*100/tasks.length):0
 return <button key={s.id} className="sprintRow" onClick={()=>open(s.id)}>
 <span className="sprintIcon">{pct===100?<CheckCircle2/>:<Repeat2/>}</span>
 <span className="sprintTitle"><strong>{s.name}</strong>{s.goal&&<span>{s.goal}</span>}</span>
 {create&&<span className="sprintVisibility">{s.shared?<><Users size={15}/>Shared</>:<><LockKeyhole size={15}/>Private</>}</span>}
 <span className="sprintStats"><span>{done} of {tasks.length} complete · {effortSummary(tasks)}</span>
 <span className="sprintTrack"><span style={{width:pct+'%'}}/></span></span>
 <ChevronRight size={19}/></button>
 })}
 </section>
}

export function SprintForm({p,initial,team,busy,error,close,save}:{p:Project,initial:Sprint,team:boolean,busy:boolean,error:string,close:()=>void,save:(op:SprintOperation)=>void}){
 const [s,set]=useState(initial)
 const edit=p.sprints?.some(x=>x.id===s.id)
 const [ids,select]=useState(()=>p.tasks.filter(t=>t.sprintId===s.id).map(t=>t.id))
 const [query,search]=useState(''),[selectedOnly,toggle]=useState(false),[confirm,ask]=useState(false)
 const selected=new Set(ids)
 const tasks=p.tasks.filter(t=>!t.sprintId||t.sprintId===s.id)
 const items=tasks.filter(t=>(!selectedOnly||selected.has(t.id))&&
  [code(p,t),t.title,t.person,t.status,...t.area,p.plan?.epics.find(e=>e.id===t.epicId)?.name].join(' ').toLowerCase().includes(query.toLowerCase().trim()))
 return <Modal wide close={close}><form className="editor" onSubmit={e=>{e.preventDefault();if(!busy&&!confirm&&s.name.trim())save({sprint:s,action:edit?'edit':'create',taskIds:ids})}}>
 <div className="row top"><h2>{edit?'Manage sprint':'New sprint'}</h2><button aria-label="Close" type="button" onClick={close}><X size={20}/></button></div>
 <div className="scroll sprintFields">
 <label>Sprint name<input autoFocus required placeholder="Sprint 1" maxLength={90} value={s.name} onChange={e=>set({...s,name:e.target.value})}/></label>
 <label>Goal (optional)<textarea rows={2} placeholder="What should the team deliver?" maxLength={400} value={s.goal} onChange={e=>set({...s,goal:e.target.value})}/></label>
 {team&&<div className="shareSprint"><label className="checkline"><input type="checkbox" checked={s.shared} onChange={e=>set({...s,shared:e.target.checked})}/>Share with all invited members</label>
 <small>{s.shared?'Members can view, create, edit and delete tasks in this sprint.':'Only you can see this sprint and its tasks.'}</small></div>}
 <div className="sprintSelection"><div className="row"><b>Backlog tasks</b><button type="button" aria-pressed={selectedOnly} onClick={()=>toggle(!selectedOnly)}>{selectedOnly?'Show all available':'Show selected'} ({ids.length})</button></div>
 <small>{effortSummary(tasks.filter(t=>selected.has(t.id)))} · Tasks assigned to other sprints are excluded.</small>
 <div className="finder"><Search size={16}/><input type="search" aria-label="Search backlog" placeholder="Find by ID, title, epic, area or assignee" value={query} onKeyDown={e=>{if(e.key==='Enter')e.preventDefault()}} onChange={e=>search(e.target.value)}/></div>
 <div className="pickTasks">{items.map(t=><label key={t.id}><input type="checkbox" checked={selected.has(t.id)} onChange={e=>select(e.target.checked?[...ids,t.id]:ids.filter(n=>n!==t.id))}/>
 <small>{code(p,t)}</small><span>{t.title}</span><small>{t.effort?t.effort+' pt':'—'}</small></label>)}
 {!items.length&&<small>No matching tasks.</small>}</div></div>
 </div>
 <div className="bar">{error&&<div className="error" role="alert">{error}</div>}
 {confirm?<><b>Delete this sprint? All tasks will stay in the backlog.</b><div className="actions"><button type="button" className="secondary" onClick={()=>ask(false)}>Cancel</button><button type="button" disabled={busy} className="primary danger" onClick={()=>save({sprint:initial,action:'remove',taskIds:[]})}>Delete sprint</button></div></>:
 <div className="actions">{edit&&<button className="delete" type="button" onClick={()=>ask(true)}><Trash2 size={16}/>Delete</button>}<button className="secondary" type="button" onClick={close}>Cancel</button><button className="primary" disabled={busy||!s.name.trim()}>{edit?'Save sprint':'Create sprint'}</button></div>}
 </div></form></Modal>
}
