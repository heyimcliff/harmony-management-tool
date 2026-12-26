"use client"
import {useState} from 'react'
import {Ban,Layers,Milestone,CalendarDays,Plus,Pencil,X,Trash2,Flag,ListChecks,CircleCheck} from 'lucide-react'
import {code,type Task,type Project,type Item,type Kind} from './model'
import {labelFor,blankPlan,epicOf,targetOf,forItem,type Operation} from './planning'
import {Modal} from './page'

export type Draft={kind:Kind,record:Item,create:boolean}
export const draftFor=(kind:Kind,record?:Item):Draft=>({kind,create:!record,record:record||{id:crypto.randomUUID(),name:'',description:'',due:''}})
export function PlanFields({p,t,change}:{p:Project,t:Task,change:(v:Partial<Task>)=>void}){
 const {epics,milestones}=p.plan||blankPlan
 return <div className="ties">
 <label>Epic<select value={t.epicId||''} onChange={e=>{
 const epicId=e.target.value||undefined
 change({epicId,milestoneId:epicId?undefined:targetOf(p,t)})
 }}><option value="">No epic</option>{epics.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select></label>
 <label>Milestone<select value={targetOf(p,t)||''} disabled={!!t.epicId} onChange={e=>change({milestoneId:e.target.value||undefined})}><option value="">No milestone</option>{milestones.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select></label>
 {t.epicId?<small>This task inherits its milestone from the epic. Edit the epic to change it.</small>:!epics.length&&<small>Create feature groups and release targets in the Epics and Milestones tabs.</small>}
 </div>
}

type ViewProps={p:Project,kind:Kind,query:string,open:(d:Draft)=>void,focus:(kind:Kind,id:string)=>void,reset:()=>void}
function dateLabel(date:string){
 return new Date(date+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})
}
export function Planning({p,kind,query,open,focus,reset}:ViewProps){
 const plan=p.plan||blankPlan, epic=kind==='epics',label=labelFor(kind)
 const items=plan[kind],none=forItem(p,kind).length
 const shown=items.filter(r=>[r.name,r.description].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
 if(!epic)shown.sort((a,b)=>(a.due||'z').localeCompare(b.due||'z'))
 const Icon=epic?Layers:Milestone
 return <section className={'planning '+kind}>
 <div className="planIntro"><p>{epic?'Group related tasks into a feature or workstream.':'Set release targets and track progress across linked epics.'}</p>
 {none>0&&<button className="textlink" onClick={()=>focus(kind,'-')}>{none} {none===1?'task':'tasks'} without {epic?'an epic':'a milestone'}</button>}</div>
 {!shown.length&&<div className="empty">
 <Icon size={34}/>{items.length?<><strong>No matching {epic?'epics':'milestones'}</strong><button className="secondary" onClick={reset}>Clear search</button></>:<><strong>No {epic?'epics':'milestones'} yet</strong><button className="secondary" onClick={()=>open(draftFor(kind))}><Plus size={17}/>Create first {label.toLowerCase()}</button></>}
 </div>}
 <div className="planGrid">{shown.map(r=>{
 const tasks=forItem(p,kind,r.id)
 const done=tasks.filter(t=>t.status==='Complete').length
 const blocked=tasks.filter(t=>t.status==='Blocked').length
 const percent=tasks.length?Math.round(100*done/tasks.length):0
 const complete=tasks.length>0&&done===tasks.length
 const late=r.due&&!complete&&new Date(r.due+'T23:59:59').getTime()<Date.now()
 const target=plan.milestones.find(m=>m.id===r.milestoneId)
 const pieces=plan.epics.filter(e=>e.milestoneId===r.id)
 return <article className={'planCard '+(complete?'fulfilled':'')} key={r.id}>
 <div className="planHead"><div className="planGlyph"><Icon size={20}/></div>
 <div className="planMeta">{epic?<><Flag size={14}/>{target?.name||'No milestone'}</>:<span className={late?'late':''}><CalendarDays size={15}/>{r.due?dateLabel(r.due):'No target date'}{late?' · Overdue':''}</span>}</div>
 <button className="pencil" title={'Edit '+label} aria-label={'Edit '+r.name} onClick={()=>open(draftFor(kind,r))}><Pencil size={16}/></button></div>
 <h2>{r.name}</h2>
 {r.description&&<p>{r.description}</p>}
 {!epic&&pieces.length>0&&<div className="pieces">{pieces.map(e=><button key={e.id} onClick={()=>focus('epics',e.id)} title={'View tasks '+e.name}><Layers size={13}/>{e.name}</button>)}</div>}
 <div className="measure"><div className="row"><span>{complete&&<CircleCheck size={16}/>} {done} of {tasks.length} {tasks.length===1?'task':'tasks'} complete</span><b>{percent}%</b></div><progress value={done} max={tasks.length||1} aria-label={'Progress for '+r.name}/></div>
 <div className="planFoot">{blocked?<span className="blocked"><Ban size={13}/>{blocked} blocked</span>:<span>{complete?'Complete':tasks.length?(tasks.length-done)+' remaining':'No tasks yet'}</span>}
 <button className="textlink" onClick={()=>focus(kind,r.id)}><ListChecks size={16}/>View tasks</button></div>
 </article>
 })}</div></section>
}

export function PlanModal({draft,p,close,save,error,busy}:{draft:Draft,p:Project,close:()=>void,save:(op:Operation)=>void,error:string,busy:boolean}){
 const {kind,record,create}=draft
 const [item,set]=useState(record),[confirm,ask]=useState(''),[query,search]=useState('')
 const [selected,select]=useState(()=>forItem(p,kind,record.id).map(t=>t.id))
 const epic=kind==='epics',label=labelFor(kind),plan=p.plan||blankPlan
 const related=forItem(p,kind,record.id)
 const changed=JSON.stringify(item)!==JSON.stringify(record)||selected.slice().sort().join()!==related.map(t=>t.id).sort().join()
 const matches=p.tasks.filter(t=>[t.title,code(p,t)].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
 const move=p.tasks.filter(t=>selected.includes(t.id)&&t.epicId!==item.id&&(t.epicId||t.milestoneId&&t.milestoneId!==item.milestoneId))
 const stop=()=>{if(!busy){if(confirm)ask('');else if(changed)ask('discard');else close()}}
 const submit=()=>save({kind,record:{...item,name:item.name.trim()},action:create?'create':'edit',...(epic?{taskIds:selected}:{})})
 return <Modal close={stop} wide>
 <form className="editor planEdit" onSubmit={e=>{e.preventDefault();if(!confirm&&item.name.trim()){if(epic&&move.length)ask('move');else submit()}}}>
 <div className="row top"><h2>{create?'Add':'Edit'} {label}</h2><button type="button" onClick={stop} aria-label="Close"><X size={19}/></button></div>
 <div className="scroll">
 <label>{label} name<input className="big" required maxLength={90} value={item.name} placeholder={epic?'For example, Cluster map':'For example, Beta release'} onChange={e=>set({...item,name:e.target.value})}/></label>
 <label>{epic?'Scope':'Release goal'}<textarea rows={2} maxLength={1200} value={item.description} onChange={e=>set({...item,description:e.target.value})} placeholder={epic?'What does this feature include?':'What should be ready by this milestone?'}/></label>
 {epic?<label>Milestone<select value={item.milestoneId||''} onChange={e=>set({...item,milestoneId:e.target.value||undefined})}>
 <option value="">No milestone</option>{plan.milestones.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label>:
 <label>Target date (optional)<input type="date" min="0001-01-01" max="9999-12-31" value={item.due} onChange={e=>set({...item,due:e.target.value})}/></label>}
 {epic?<div className="assign">
 <div className="row"><h3>Tasks in this epic ({selected.length})</h3><input aria-label="Search tasks for this epic" type="search" placeholder="Search by key or title" value={query} onChange={e=>search(e.target.value)}/></div>
 <small>Each task belongs to one epic at a time and inherits the selected milestone.</small>
 <div className="choices">{matches.map(t=><label key={t.id}><input type="checkbox" checked={selected.includes(t.id)} onChange={e=>select(e.target.checked?[...selected,t.id]:selected.filter(n=>n!==t.id))}/><span>{code(p,t)}</span><div>{t.title}{t.epicId&&t.epicId!==item.id&&<small>Current epic · {epicOf(p,t)?.name}</small>}</div></label>)}
 {!matches.length&&<small>{p.tasks.length?'No matching tasks.':'Add tasks after saving the epic.'}</small>}</div></div>:<small>Assign this milestone to an epic or a standalone task. Progress updates when tasks reach Complete.</small>}
 </div>
 <div className="bar">
 {error&&<div className="error" role="alert">{error}</div>}
 {confirm?<><b>{confirm==='discard'?'Discard unsaved changes?':confirm==='move'?'Move '+move.length+(move.length===1?' task':' tasks')+' to this epic?':'Delete this '+label.toLowerCase()+'?'}</b>
 {confirm==='remove'&&<small>{epic?'All tasks will keep their current milestone.':'All epics and tasks will remain without this milestone.'}</small>}
 <div className="actions"><button type="button" className="secondary" onClick={()=>ask('')}>Back</button>
 <button type="button" className={'primary '+(confirm==='move'?'':'danger')} disabled={busy} onClick={()=>{if(confirm==='discard')close();else if(confirm==='remove')save({kind,record,action:'remove'});else submit()}}>{confirm==='discard'?'Discard changes':confirm==='remove'?'Delete '+label:'Move and save'}</button></div></>:
 <div className="actions">{!create&&<button type="button" className="delete" onClick={()=>ask('remove')}><Trash2 size={16}/>Delete</button>}<button type="button" className="secondary" onClick={stop}>Cancel</button><button className="primary" disabled={busy||!item.name.trim()}>{busy?'Saving…':'Save '+label}</button></div>}
 </div></form></Modal>
}
