import {initial} from './seed'
import {previousTasks,previousPlan,englishPlan} from './briefs'
import {projectSchema,legacyTaskSchema,migrateTask,type Project,type Plan,type Task} from './model'

function translatePlan(plan:Plan):Plan{
 function rename(kind:keyof Plan){
  return plan[kind].map(item=>{
   const old=previousPlan[kind].find(i=>i.id===item.id)
   const en=englishPlan[kind].find(i=>i.id===item.id)
   return old&&en?{...item,name:item.name===old.name&&!plan[kind].some(other=>other.id!==item.id&&other.name.toLowerCase()===en.name.toLowerCase())?en.name:item.name,description:item.description===old.description?en.description:item.description}:item
  })
 }
 return {epics:rename('epics'),milestones:rename('milestones')}
}
const byId:Record<number,string>={1:'setup',2:'setup',3:'setup',4:'setup',5:'scope',6:'data',7:'scope',8:'scope',9:'scope',10:'results',11:'upload',12:'data',13:'data',14:'results',15:'upload'}
// Restore the six confirmed blockers once. A later status change must stay changed.
const known:Record<number,Task['blockedBy']>={
 6:{taskId:8,reason:'OQ-002 and OQ-004 · Awaiting the release indicator list and the diabetes definition and unit.'},
 7:{reason:'OQ-021–OQ-025 · Awaiting client confirmation of K01–K04 on locking, stale reviews, audit history and comparison years.'},
 10:{taskId:8,reason:'OQ-007 · The researcher must approve the 2025 inputs, script and reference results before acceptance testing.'},
 12:{taskId:6,reason:'The data dictionary needs the final indicator list, definitions and units.'},
 13:{taskId:8,reason:'OQ-007 · The R contract needs approved sample inputs and outputs for the 2025 baseline.'},
 15:{taskId:8,reason:'OQ-001 and OQ-014 · Waiting for the official workbook and the matching BPS boundary and code reference.'}
}
function restore(tasks:Task[]):Task[]{
 return tasks.map(t=>{
  const original=initial.tasks.find(a=>a.id===t.id)
  if(!original||t.title!==original.title||t.status==='Complete')return t
  const person=[6,7,8].includes(t.id)&&(t.person==='Adillah Fatih'||!t.person)?'Juan Niko':t.person
  const blocker=known[t.id]
  if(!blocker||t.status!==original.status&&t.status!=='Blocked')return {...t,person}
  const target=tasks.find(a=>a.id===blocker.taskId)
  const taskId=target&&target.status!=='Complete'?target.id:undefined
  return {...t,person,status:'Blocked',blockedBy:{taskId,reason:blocker.reason}}
 })
}
export function prepareTeam(source:unknown):Project{
 const raw=source as {key:string,name:string,tasks:unknown[],plan?:Plan}
 const base=projectSchema.parse(source)
 if(base.key!=='IKTB')return base
 if(base.blockerVersion)return base
 const tasks=base.tasks.map((task,i)=>{
  const old=legacyTaskSchema.safeParse(raw.tasks[i])
  const t=base.plan?task:{...task,epicId:byId[task.id]}
  if(!old.success)return t
  const a=old.data,defaults=previousTasks.find(x=>x.id===a.id)
  const replacement=initial.tasks.find(x=>x.id===a.id)
  if(!defaults||!replacement)return t
  const title=a.title===defaults.title?replacement.title:t.title
  if(a.description!==defaults.short&&a.description!==defaults.long)return {...t,title}
  const extra=[...a.ac,...a.dod].filter(c=>!defaults.criteria.includes(c.text)&&!defaults.expanded.includes(c.text))
  return {...t,title,description:migrateTask({...a,description:replacement.description,ac:extra,dod:[]}).description}
 })
 return projectSchema.parse({...base,name:base.name==='Dashboard IK-TB'?initial.name:base.name,blockerVersion:1,tasks:restore(tasks),plan:base.plan?translatePlan(base.plan):englishPlan})
}
