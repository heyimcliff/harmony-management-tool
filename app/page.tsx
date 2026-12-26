"use client"
import {useEffect,useState,useRef,type ReactNode} from 'react'
import {CopyId} from './blockers'
import {Ban,Plus, X, ChevronDown, Columns3, List, Search, SlidersHorizontal, Ellipsis,Flag, CircleDashed, CircleCheck, CircleDot, UserRound, FlaskConical, CloudCheck, LoaderCircle, ArrowDownToLine, ArrowUpFromLine, Pencil, Check, FolderOpen, AlertCircle, FolderPlus, Eye, LockKeyhole} from 'lucide-react'
import {newTask,projectSchema,workspace,type Project,type Task,areas, priorities, statuses,persons,code,blockerText} from './model'
import {projectImportExportEnabled} from './features'
import {loadGuest,saveGuest} from './guest'
import {type Kind} from './model'
import {applyPlan,blankPlan,epicOf,labelFor,targetOf,type Operation} from './planning'
import {Planning,PlanModal,draftFor,type Draft} from './plan-ui'
import {Monitor,Users,Layers,Milestone} from 'lucide-react'
import { brandIcon } from './brand'
import { Landscape } from './landscape'
import { ProjectDirectory, teamBoard } from './project-directory'
import {SprintForm,SprintList} from './sprint-ui'
import {applySprint,effortSummary,type SprintOperation} from './sprints'
import {durations,efforts,type Sprint} from './model'
import {Repeat2,ArrowLeft,Inbox} from 'lucide-react'
import Editor from './editor'
const labels=['be','fe','data','ui','qa','infra','docs','product']
export function Tag({area}:{area:Task['area'][number]}){return <span className={'tag '+labels[areas.indexOf(area)]}>{area}</span>}
const icons=[CircleDashed,CircleDot,Eye,FlaskConical,Ban,CircleCheck]
function Assignee({name}:{name:string}){return name?<span title={name} className="avatar">{name.trim().split(/\s+/).map(x=>x[0]).join('').slice(0,2).toUpperCase()}</span>:<span className="unassigned" title="Unassigned"><UserRound size={15}/></span>}
export function Modal({close,children,wide=false}:{close:()=>void,children:ReactNode,wide?:boolean}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const d=ref.current!;d.showModal();document.body.style.overflow='hidden';return()=>{d.close();document.body.style.overflow=''}},[])
 return <dialog ref={ref} className={wide?'wide':''} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}><div className="modalbody">{children}</div></dialog>
}
type Filter={status:string,epics:string,milestones:string,area:string,priority:string,person:string}
const clear:Filter={status:'',epics:'',milestones:'',area:'',priority:'',person:''}
export default function Page(){
 const [guest,setGuest]=useState(false),[memory,setMemory]=useState(false)
 const [projects,setProjects]=useState<Project[]>([]),[rev,setRev]=useState(0),[key,setKey]=useState(''),[busy,setBusy]=useState(false)
 const [msg,setMsg]=useState(''),[error,setError]=useState(''),[menu,setMenu]=useState(''),[view,setView]=useState('sprints')
 const [sprintId,showSprint]=useState(''),[editingSprint,setSprint]=useState<Sprint|null>(null)
 const [query,search]=useState(''),[filter,setFilter]=useState(clear),[project,setProject]=useState<Project|null>(null),[mode,setMode]=useState('')
 const [createRequestId,setCreateRequestId]=useState<string>()
 const [ticket,edit]=useState<Task|null>(null),[hover,setHover]=useState(-1),[dragId,drag]=useState(0)
 const file=useRef<HTMLInputElement>(null),dragged=useRef(0)
 const [draft,setDraft]=useState<Draft|null>(null)
 const [team,setTeam]=useState<{project:Project,rev:number}|null>(null)
 const [canManageProjects,setCanManageProjects]=useState(false)
 const [ready,setReady]=useState(false)
 const [offline,setOffline]=useState(false)
 const canTransferProjects=canManageProjects && projectImportExportEnabled
 const sharing=key==='@team'&&!guest
 const selected=sharing?team?.project:projects.find(x=>x.key===key)
 const applyTeam=(data:{project:Project,rev:number})=>setTeam(t=>!t||t.rev<data.rev?{project:projectSchema.parse(data.project),rev:data.rev}:t)
 useEffect(()=>{
  if(!sharing||!team||busy||editingSprint||draft||ticket||dragId||project)return
  let active=true,pending=false
  async function refresh(){
   if(document.hidden||pending)return
   pending=true
   try{
    const res=await fetch('/api/team?rev='+team!.rev,{cache:'no-store',redirect:'manual'})
    if(!res.ok)throw Error()
    const data=await res.json() as {project:Project,rev:number}
    if(!active)return
    if(data.project)applyTeam(data)
    setOffline(false)
   }catch{if(active)setOffline(true)}finally{pending=false}
  }
  const id=setInterval(refresh,10000)
  window.addEventListener('focus',refresh)
  document.addEventListener('visibilitychange',refresh)
  return()=>{active=false;clearInterval(id);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh)}
 },[sharing,team,busy,editingSprint,draft,ticket,dragId,project])
 
 useEffect(()=>{
 let active=true
 function openLocal(){
 if(!active)return
 try{
 const data=loadGuest()
 setGuest(true);setMemory(data.memory);setRev(data.rev);setProjects(data.projects)
 setReady(true)
 }catch{setError('Could not read local data. Back up your browser data before clearing site storage.')}
 }
 async function open(){
 const response=await fetch('/api/access',{cache:'no-store',redirect:'manual'})
 if(!response.ok)throw Error()
 const access=await response.json() as {canManageProjects:boolean}
 if(!active)return
 const local=new URLSearchParams(location.search).get('mode')==='tamu'
 if(access.canManageProjects!==true){
  if(local)window.history.replaceState(window.history.state,'','/')
  setReady(true)
  return
 }
 setCanManageProjects(true)
 if(local){openLocal();return}
 const personal=await fetch('/api/board',{cache:'no-store',redirect:'manual'})
 if(!active)return
 if(!personal.ok)throw Error()
 const mine=await personal.json() as {projects:Project[],rev:number}
 if(!active)return
 setProjects(mine.projects.length?workspace.parse(mine.projects):[]);setRev(mine.rev);setReady(true)
 }
 open().catch(()=>{if(active)setError('Could not load your projects. Check that this ChatGPT account was invited, then reload.')})
  function dismiss(e:Event){if(!(e.target as HTMLElement).closest('.anchor'))setMenu('')}
 const esc=(e:KeyboardEvent)=>{if(e.key==='Escape')setMenu('')}
 document.addEventListener('pointerdown',dismiss);document.addEventListener('keydown',esc)
 return()=>{active=false;document.removeEventListener('pointerdown',dismiss);document.removeEventListener('keydown',esc)}
 },[])
 useEffect(()=>{if(!msg)return;const t=setTimeout(()=>setMsg(''),3100);return()=>clearTimeout(t)},[msg])
 // The shared URL always opens the directory. Selection only lives in this tab.
 function choose(k:string){
  if(busy||(!canManageProjects&&k!==''&&k!=='@team'))return
  if(k!==key){setTeam(null);setOffline(false);window.scrollTo(0,0)}
  setKey(k);setMenu('');setFilter(clear);search('');setView('sprints');showSprint('');setSprint(null);setError('')
 }
 useEffect(()=>{
  if(!sharing)return
  const controller=new AbortController()
  async function loadTeam(){
   try{
    const res=await fetch('/api/team',{cache:'no-store',redirect:'manual',signal:controller.signal})
    if(!res.ok)throw Error()
    const data=await res.json() as {project:Project,rev:number}
    if(!controller.signal.aborted)applyTeam(data)
   }catch{if(!controller.signal.aborted)setError('Could not open the team board. Return to Projects and try again.')}
  }
  loadTeam()
  return()=>controller.abort()
 },[sharing])
 function toggle(m:string){setMenu(menu===m?'':m)}
 async function persist(list:Project[],note:string){
 if(!canManageProjects||busy)return false
 const parsed=workspace.safeParse(list)
 if(!parsed.success){setError('Check the project code, field values and text lengths.');return false}
 setBusy(true);setError('')
 try{
 if(guest){
 if(!memory&&!saveGuest(parsed.data,rev))throw Error('Another tab updated this project. Copy your changes and reload.')
 setRev(rev+1);setProjects(parsed.data);setMsg(memory?'Changes will last until you reload this tab.':note);return true
 }
 const r=await fetch('/api/board',{method:'PUT',headers:{'Content-Type':'application/json','X-Ruang':'1'},body:JSON.stringify({projects:parsed.data,rev})})
 if(!r.ok)throw Error(r.status===409?'Another device updated this project. Copy your changes and reload.':r.status===413?'This project exceeds the storage limit.':'Could not save changes. Try again.')
 setRev((await r.json() as {rev:number}).rev);setProjects(parsed.data);setMsg(note);return true
 }catch(e){setError(e instanceof Error?e.message:'Could not save');return false}finally{setBusy(false)}
 }
 function startProject(m:string,src?:Project){
 if(!canManageProjects)return
 setError('');setMenu('');setMode(m);setProject(src||{name:'',key:'',tasks:[],next:1})
 }
 async function importFile(f:File){
 if(!canTransferProjects)return
 try{if(f.size>1500000)throw Error()
 const data=JSON.parse(await f.text())
 if(data.format!=='ruang-1')throw Error()
 const src=projectSchema.parse(data.project)
 if(projects.some(x=>x.key===src.key)){src.key='';src.name=src.name.slice(0,145)+' (copy)'}
 startProject('import',src)
 }catch{setError('Choose a valid Harmony JSON export up to 1.5 MB.')}
 }
 function closeProject(){if(busy)return;setProject(null);setError('')}
 function openTask(t:Task,requestId?:string){setError('');setCreateRequestId(requestId);edit(t);setMenu('')}
 function closeTicket(){if(!busy){edit(null);setError('')}}
 const projectDialog=canManageProjects&&project&&<Modal close={closeProject}><form className="projectform" onSubmit={async e=>{e.preventDefault()
 if(mode!=='rename'&&projects.some(x=>x.key===project.key)){setError('That project key is taken. Choose another.');return}
 const list=mode==='rename'?projects.map(x=>x.key===key?project:x):[...projects,project]
 if(await persist(list,mode==='import'?'Copy imported':'Project saved')){choose(project.key);setProject(null)}
 }}><div className="row"><h2>{mode==='new'?(guest?'New project':'New private project'):mode==='rename'?'Rename project':'Import as new project'}</h2><button type="button" onClick={closeProject}><X size={20}/></button></div>
 {!guest&&mode!=='rename'&&<p>Only you can see this project. Shared projects stay separate.</p>}
 {mode==='import'&&<p>{project.tasks.length} tasks will be copied. Choose a unique key to keep existing projects intact.</p>}
 <label>Project name<input autoFocus required maxLength={160} value={project.name} placeholder="Freelance project name" onChange={e=>setProject({...project,name:e.target.value})}/></label>
 <label>Project key<input required pattern="[A-Z][A-Z0-9]{1,7}" maxLength={8} disabled={mode==='rename'} value={project.key} placeholder="For example, WEB" onChange={e=>setProject({...project,key:e.target.value.toUpperCase()})}/></label>
 <small>Use 2–8 characters starting with a letter. This permanent key prefixes every task number.</small>
 {error&&<div className="error">{error}</div>}<div className="actions"><button type="button" className="secondary" onClick={closeProject}>Cancel</button><button className="primary" disabled={busy||!project.name.trim()}>{mode==='new'?'Create project':mode==='import'?'Import project':'Save'}</button></div></form></Modal>
 const navigation=<>
 <header><div className="container nav"><button className="brand" aria-label="Harmony home" disabled={busy} onClick={()=>choose('')}><img src={brandIcon} alt=""/>Harmony</button><i/>
 {canManageProjects?<div className="anchor"><button disabled={busy} className="switch" onClick={()=>toggle('projects')}><FolderOpen size={18}/>Projects<ChevronDown size={15}/></button>
 {menu==='projects'&&<div className="menu projects">{key&&<><button onClick={()=>choose('')}><FolderOpen size={16}/>All projects</button><hr/></>}{!guest&&<><b>Team board</b><button onClick={()=>choose('@team')}><Users size={16}/>{teamBoard.name}{sharing&&<Check size={16}/>}</button><hr/></>}<b>{guest?'Browser projects':'Private projects'}</b>{projects.map(x=><button key={x.key} onClick={()=>choose(x.key)}>{x.name}{x.key==='IKTB'&&!guest?' (private)':''}{!sharing&&key===x.key&&<Check size={16}/>}</button>)}<hr/>{!guest&&<a className="localLink" href="/?mode=tamu"><Monitor size={16}/>Local projects</a>}<button onClick={()=>startProject('new')}><FolderPlus size={17}/>New project</button>{canTransferProjects&&<button onClick={()=>{setMenu('');file.current?.click()}}><ArrowUpFromLine size={17}/>Import JSON</button>}</div>}</div>:
 <button className="switch" disabled={busy} onClick={()=>choose('')}><FolderOpen size={18}/>Projects</button>}
 <div className="spacer"/>{(key||guest||busy)&&<span className="saved">{guest?<><Monitor size={17}/>{memory?'Temporary session':'Saved in this browser'}</>:busy?<LoaderCircle className="spin" size={17}/>:<CloudCheck size={18}/>} {!guest&&(busy?'Saving…':sharing?(offline?'Sync paused':'Synced'):'Saved')}</span>}
 {canManageProjects&&<button className="secondary newproject" aria-label="New project" onClick={()=>startProject('new')}><Plus size={17}/><span>New project</span></button>}
 {guest?<a className="signin" href="/" title="Return to workspace">Workspace</a>:<div title={sharing||!canManageProjects?"Shared with invited members":"Private projects"} className="profile">{sharing||!canManageProjects?<Users size={18}/>:<UserRound size={18}/>}</div>}
 </div></header>
 {canTransferProjects&&<input hidden type="file" accept=".json,application/json" ref={file} onChange={e=>{const f=e.target.files?.[0];if(f)importFile(f);e.target.value=''}}/>}
 </>

 if(!ready||(key&&!selected))return <div className="loading" role="status">{error?<><AlertCircle/>{error}{ready?<button className="primary" onClick={()=>choose('')}>Back to projects</button>:<button className="primary" onClick={()=>location.reload()}>Reload</button>}</>:<><LoaderCircle className="spin"/> {ready?'Opening project…':'Loading projects…'}</>}</div>
 if(!selected)return <>
  {navigation}
  <main className="container">
   {guest&&memory&&<div role="status" className="error">Browser storage is disabled. Closing or reloading this tab will discard your changes.</div>}
   {error&&!project&&<div role="alert" className="error">{error}<button aria-label="Dismiss" onClick={()=>setError('')}><X size={16}/></button></div>}
   <ProjectDirectory projects={projects} guest={guest} choose={choose} create={canManageProjects?()=>startProject('new'):undefined}/>
  </main>
  {projectDialog}
 </>
 const p=selected
 const current=p.sprints?.find(s=>s.id===sprintId)
 const inSprint=!!current&&(view==='board'||view==='list')
 const directory=view==='sprints'||(!current&&(view==='board'||view==='list'))
 const tasksInView=inSprint?p.tasks.filter(t=>t.sprintId===sprintId):p.tasks
 function visit(id:string){
  showSprint(id);setView(id?'board':'sprints');reset();setMenu('');setError('')
 }
 function manage(s?:Sprint){
  setError('');setMenu('')
  setSprint(s??{id:crypto.randomUUID(),name:'',goal:'',shared:sharing})
 }
 async function saveSprint(op:SprintOperation){
  if(!canManageProjects||busy)return
  const note=op.action==='remove'?'Sprint deleted. All tasks kept.':'Sprint saved'
  try{
   const next=applySprint(p,op)
   if(sharing){
    setBusy(true);setError('')
    const res=await fetch('/api/team',{method:'PUT',headers:{'X-Ruang':'1','Content-Type':'application/json'},redirect:'manual',body:JSON.stringify({rev:team!.rev,sprint:op})})
    if(!res.ok)throw Error(res.status===409?'This board changed. Close the dialog and reload before trying again.':'Could not save the sprint. Check your access and try again.')
    applyTeam(await res.json());setOffline(false);setMsg(note)
   }else if(!await update(next,note))return
   setSprint(null);visit(op.action==='remove'?'':op.sprint.id)
  }catch(e){setError(e instanceof Error?e.message:'Could not save this sprint.')}finally{setBusy(false)}
 }
 async function exportProject(){
  if(!canTransferProjects)return
  setMenu('')
  try{
   let file:Blob
   if(sharing){
    const result=await fetch('/api/team/export',{cache:'no-store',redirect:'manual'})
    if(!result.ok||!result.headers.get('content-type')?.includes('application/json'))throw Error()
    file=await result.blob()
   }else{
    file=new Blob([JSON.stringify({format:'ruang-1',project:p},null,2)],{type:'application/json'})
   }
   const link=document.createElement('a')
   const url=URL.createObjectURL(file)
   link.href=url
   link.download=p.key+'-'+new Date().toISOString().slice(0,10)+'.json'
   link.click()
   setTimeout(()=>URL.revokeObjectURL(url),2000)
  }catch{setError('Could not export this project. Check your access and try again.')}
 }
 function update(next:Project,note:string){return persist(projects.map(x=>x.key===p.key?next:x),note)}
 async function submit(t:Task,remove=false,requestId?:string){
 const exists=!requestId&&p.tasks.some(x=>x.id===t.id)
 if(sharing){
 if(busy)return
 const base=requestId?null:p.tasks.find(x=>x.id===t.id)??null
 setBusy(true);setError('')
 try{
  const res=await fetch('/api/team',{method:'PUT',redirect:'manual',headers:{'Content-Type':'application/json','X-Ruang':'1'},body:JSON.stringify({base,task:t,remove,requestId})})
  if(res.status===409&&requestId){
   const conflict=await res.json() as {alreadyCreated?:boolean}
   if(conflict.alreadyCreated)throw Error('Your earlier save created this task. Copy your latest edits, then open the saved task to apply them.')
  }
  if(!res.ok)throw Error(res.status===409?'This task has changed. Copy your edits, close the editor and reload before trying again.':res.status===403?'This task is no longer available in a shared sprint. Close the editor and refresh.':res.status===422?'Check the title, status, assignee, effort and blocker.':res.status===413?'Board storage is full.':'Could not save. Check your connection and invitation.')
  const data=await res.json() as {rev:number,project:Project}
  applyTeam(data);edit(null);setOffline(false)
  if(!exists){setFilter(clear);search('')}
  setMsg(remove?'Task deleted':exists?'Task updated':t.sprintId?'Task added to sprint':'Task added to backlog')
 }catch(e){
  setError(requestId&&e instanceof TypeError?'Could not confirm the save. Retry from this draft to save the task once.':e instanceof Error?e.message:'Could not confirm the save.')
 }finally{setBusy(false)}
 return
 }
 const tasks=remove?p.tasks.filter(x=>x.id!==t.id).map(x=>x.blockedBy?.taskId===t.id?{...x,blockedBy:{reason:(x.blockedBy.reason||'Linked task '+code(p,t)+' was deleted.')}}:x):exists?p.tasks.map(x=>x.id===t.id?t:x):[t,...p.tasks]
 if(await update({...p,tasks,next:exists?p.next:p.next+1},remove?'Task deleted':exists?'Changes saved':'Task created')){
 edit(null);if(!exists){setFilter(clear);search('')}
 }
 }
 function drop(i:number){
 const t=p.tasks.find(t=>t.id===dragged.current)
 setHover(-1);drag(0);dragged.current=0
 if(!t||t.status===statuses[i]||busy)return
 if(statuses[i]==='Blocked'){openTask({...t,status:'Blocked'});return}
 const next={...t,status:statuses[i],blockedBy:undefined}
 submit(next)
 }
 const plan=p.plan||blankPlan
 const kind:Kind|null=view==='epics'||view==='milestones'?view:null
 const noun=kind?labelFor(kind).toLowerCase():'task'
 const groups=['epics','milestones'] as const
 const milestoneOf=(t:Task)=>plan.milestones.find(m=>m.id===targetOf(p,t))
 function openDraft(d:Draft){setError('');setMenu('');setDraft(d)}
 function focus(k:Kind,id:string){showSprint('');setView('backlog');setFilter({...clear,[k]:id});search('');setMenu('')}
 function fresh(status:Task['status']=statuses.find(v=>v===filter.status)||'To do'){
  const t=newTask(p.next,status)
  if(inSprint)t.sprintId=sprintId
  t.person=persons.find(name=>name===filter.person)||''
  if(plan.epics.some(e=>e.id===filter.epics))t.epicId=filter.epics
  else if(plan.milestones.some(m=>m.id===filter.milestones))t.milestoneId=filter.milestones
  openTask(t,sharing?crypto.randomUUID():undefined)
 }
 async function savePlan(op:Operation){
  if(busy)return
  const note=labelFor(op.kind)+(op.action==='remove'?' deleted. All tasks were kept.':' saved')
  try{
   const next=applyPlan(p,op)
   if(sharing){
    setBusy(true);setError('')
    const res=await fetch('/api/team',{method:'PUT',headers:{'X-Ruang':'1','Content-Type':'application/json'},redirect:'manual',body:JSON.stringify({rev:team!.rev,planning:op})})
    if(!res.ok)throw Error(res.status===409?'This board has changed. Copy your edits, close the editor and reload.':res.status===413?'Board storage is full.':'Could not save. Check the fields and your connection.')
    applyTeam(await res.json() as {project:Project,rev:number});setOffline(false);setMsg(note)
   }else if(!await update(next,note))return
   setDraft(null);reset()
  }catch(e){setError(e instanceof Error?e.message:'Could not save changes.')}finally{setBusy(false)}
 }
 const done=tasksInView.filter(t=>t.status==='Complete').length,percent=Math.round(100*done/(tasksInView.length||1))
 const filtered=tasksInView.filter(t=>(!filter.status||filter.status===t.status)&&(!filter.epics||(t.epicId||'-')===filter.epics)&&(!filter.milestones||(targetOf(p,t)||'-')===filter.milestones)&&(!filter.person||(t.person||'-')===filter.person)&&(!filter.area||t.area.some(a=>a===filter.area))&&(!filter.priority||filter.priority===t.priority)&&[code(p,t),t.title,t.description,blockerText(p,t),t.status,t.person,epicOf(p,t)?.name,milestoneOf(t)?.name,...t.area].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
 const count=Object.values(filter).filter(Boolean).length
 const reset=()=>{setFilter(clear);search('')}
 function card(t:Task){
 const blocked=t.status==='Blocked'
 const chip=<span className="blocked" title={blockerText(p,t)}><Ban size={12}/>Blocked</span>
 return <article key={t.id} className={'task '+(dragId===t.id?'drag':'')} draggable={!busy&&view==='board'} onDragStart={e=>{dragged.current=t.id;e.dataTransfer.setData('text/plain',code(p,t));e.dataTransfer.effectAllowed='move';drag(t.id)}} onDragEnd={()=>{setHover(-1);drag(0);dragged.current=0}}>
 <span className="cardtop"><span className="code">{code(p,t)}<CopyId id={code(p,t)}/></span><span className={'prior pr'+priorities.indexOf(t.priority)} title={'Priority '+t.priority}><Flag size={14} fill="currentColor"/>{t.priority}</span></span>
 <span className="taskTitle"><button className="openCard" disabled={busy} onClick={()=>openTask(t)} aria-label={code(p,t)+' '+t.title}><strong>{t.title}</strong></button>
 {view==='backlog'&&t.sprintId&&<span className="taskGroup"><Repeat2 size={13}/>{p.sprints?.find(s=>s.id===t.sprintId)?.name}</span>}
 {t.epicId?<span className="taskGroup" title={milestoneOf(t)?.name}><Layers size={13}/>{epicOf(p,t)?.name}</span>:t.milestoneId&&<span className="taskGroup"><Milestone size={13}/>{milestoneOf(t)?.name}</span>}</span>
 <span className="tags">{t.effort&&<span className="pointChip" title={'Effort · '+durations[efforts.indexOf(t.effort)]}>{t.effort} {t.effort===1?'pt':'pts'}</span>}{blocked&&view==='board'&&chip}{t.area.map(a=><Tag key={a} area={a}/>)}</span>
 {(view==='list'||view==='backlog')&&(blocked?chip:<span className={'status s'+statuses.indexOf(t.status)}>{t.status}</span>)}
 <span className="foot"><span>{t.type}</span><Assignee name={t.person}/><span className="who">{t.person||'Unassigned'}</span></span>
 </article>
 }
 return <>
 {navigation}
 <main className="container">
 {guest&&memory&&<div role="status" className="error">Browser storage is disabled. Closing or reloading this tab will discard your changes.</div>}
 {sharing&&offline&&<div className="error" role="alert">Sync paused. The board will retry automatically.</div>}
 <section className="hero">
 <Landscape/>
 <div className="eyebrow">{inSprint&&<>{p.name} · </>}{guest?<><Monitor size={15}/>{memory?'Guest · Temporary session':'Guest · This browser only'}</>:sharing?<><Users size={16}/>{inSprint?(current?.shared?'Shared sprint':'Private sprint'):'Team board · Invite only'}</>:<><LockKeyhole size={14}/>Private project</>}</div>
 <div className="projecthead"><h1>{inSprint?current?.name:p.name}</h1>
 {canManageProjects&&(!sharing||canTransferProjects)&&<div className="anchor">
  <button aria-label="Project settings" className="dots" onClick={()=>toggle('tools')}><Ellipsis size={23}/></button>
  {menu==='tools'&&<div className="menu tools">
   {!sharing&&<button onClick={()=>startProject('rename',p)}><Pencil size={16}/>Rename project</button>}
   {canTransferProjects&&<>
    <button onClick={exportProject}><ArrowDownToLine size={16}/>Export project (JSON)</button>
    <button onClick={()=>{setMenu('');file.current?.click()}}><ArrowUpFromLine size={16}/>{sharing?'Import as private project':'Import project'}</button>
   </>}
  </div>}
 </div>}
 </div>
 {directory?<div className="sprintOverview">{p.sprints?.length||0} {p.sprints?.length===1?'sprint':'sprints'}{canManageProjects?' · '+p.tasks.length+(p.tasks.length===1?' task':' tasks')+' in backlog':' shared with you'}</div>:<div className="progress"><div><div style={{width:percent+'%'}}/></div><b>{percent}%</b><span>·</span>{done} of {tasksInView.length} {tasksInView.length===1?'task':'tasks'} complete</div>}
 </section>
 {inSprint&&current&&<div className="sprintHeader">
 <button disabled={busy} onClick={()=>visit('')}><ArrowLeft size={16}/>All sprints</button>
 <span>{effortSummary(tasksInView)}</span>
 {canManageProjects&&<button disabled={busy} className="secondary" onClick={()=>manage(current)}><Pencil size={15}/>Manage sprint</button>}
 {current.goal&&<p>{current.goal}</p>}</div>}
 <div className="toolbar"><div className="views">
 {((inSprint?[['board','Kanban',Columns3],['list','List',List]] as const:[['sprints','Board',Columns3],['backlog','Backlog',Inbox],['epics','Epics',Layers],['milestones','Milestones',Milestone]] as const)).map(([id,title,Icon])=>{
 const active=id===(directory?'sprints':view)
 return (canManageProjects||inSprint||id==='sprints')&&<button key={id} disabled={busy} aria-pressed={active} className={active?'active':''} onClick={()=>{if(!inSprint){reset();showSprint('')}setView(id);setMenu('')}}><Icon size={18}/>{title}</button>
 })}
 </div>
 <div className="spacer"/>{directory?canManageProjects&&<button disabled={busy} className="primary" onClick={()=>manage()}><Plus size={18}/>New sprint</button>:<><div className="finder"><Search size={17}/><input type="search" placeholder={'Search '+noun+'s'+'...'} value={query} aria-label={'Search '+noun+'s'} onChange={e=>search(e.target.value)}/></div>
 {kind?<button className="primary add" disabled={busy} onClick={()=>openDraft(draftFor(kind))}><Plus size={18}/>Add {noun}</button>:<>
 <div className="anchor filters"><button className={'secondary '+(count?'chosen':'')} onClick={()=>toggle('filters')}><SlidersHorizontal size={16}/>Filter{count?' ('+count+')':''}</button>
 {menu==='filters'&&<div className="menu filterpanel"><div className="row"><b>Filter tasks</b><button onClick={reset}>Reset</button></div>
 {(['area','priority','person','status'] as const).map((f,i)=><label key={f}>{['Area','Priority','Assignee','Status'][i]}<select value={filter[f]} onChange={e=>setFilter({...filter,[f]:e.target.value})}><option value="">All</option>{[areas,priorities,[...persons,'-'],statuses][i].map(v=><option value={v} key={v}>{v==='-'?'Unassigned':v}</option>)}</select></label>)}
 {canManageProjects&&groups.map(k=><label key={k}>{labelFor(k)}<select value={filter[k]} onChange={e=>setFilter({...filter,[k]:e.target.value})}><option value="">All</option><option value="-">No {labelFor(k)}</option>{plan[k].map(m=><option value={m.id} key={m.id}>{m.name}</option>)}</select></label>)}
 <button className="primary" onClick={()=>setMenu('')}>Show {filtered.length} {filtered.length===1?'task':'tasks'}</button></div>}</div>
 <button className="primary add" disabled={busy} onClick={()=>fresh()}><Plus size={18}/>Add task</button></>}</>}</div>
 {!kind&&groups.some(k=>filter[k])&&<div className="planScope">{groups.map(k=>filter[k]&&<button key={k} onClick={()=>setFilter({...filter,[k]:''})}>{filter[k]==='-'?'No '+labelFor(k):labelFor(k)+' · '+(plan[k].find(m=>m.id===filter[k])?.name||'Deleted')}<X size={14}/></button>)}<span>{filtered.length} {filtered.length===1?'task':'tasks'}</span></div>}
 {error&&!project&&!ticket&&!draft&&!editingSprint&&<div className="error">{error}<button onClick={()=>setError('')}><X size={16}/></button></div>}
 {directory?<SprintList p={p} open={visit} create={canManageProjects?()=>manage():undefined}/>:kind?<Planning p={p} kind={kind} query={query} open={openDraft} focus={focus} reset={reset}/>:!filtered.length&&(query||count)?<div className="empty">No matching tasks.<button className="secondary" onClick={reset}>Clear filters and search</button></div>:
 view==='board'?<div className="board">{statuses.map((status,i)=>{
 const group=filtered.filter(t=>t.status===status),Icon=icons[i]
 return <section className={'lane s'+i+(hover===i?' over':'')} key={status} onDragOver={e=>{if(dragged.current){e.preventDefault();setHover(i)}}} onDrop={e=>{e.preventDefault();drop(i)}}>
 <div className="lanehead"><Icon size={19} strokeWidth={2.4}/><h2>{status}</h2><span>{group.length}</span><button aria-label={'Add task to '+status} onClick={()=>fresh(status)}><Plus size={19}/></button></div>
 {group.map(card)}
 <button className="addline" onClick={()=>fresh(status)}><Plus size={16}/>Add task</button></section>
 })}</div>:<div className="list">{filtered.map(card)}{!filtered.length&&<button className="addline" onClick={()=>fresh()}>+ Add first task</button>}</div>}
 </main>
 {msg&&<div className="toast" role="status"><Check size={18}/>{msg}</div>}
 {draft&&<PlanModal p={p} draft={draft} busy={busy} error={error} close={()=>{setDraft(null);setError('')}} save={savePlan}/>}
 {editingSprint&&canManageProjects&&<SprintForm p={p} initial={editingSprint} team={sharing} busy={busy} error={error} close={()=>{if(!busy){setSprint(null);setError('')}}} save={saveSprint}/>}
 {ticket&&<Editor p={p} shared={sharing} owner={canManageProjects} original={ticket} id={code(p,ticket)} exists={!createRequestId&&ticket.id<p.next} busy={busy} error={error} cancel={closeTicket} save={(task,remove)=>submit(task,remove,createRequestId)}/>}
 {projectDialog}
 </>
}
