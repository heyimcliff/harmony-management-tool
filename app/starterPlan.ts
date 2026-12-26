import {initial} from './seed'
import {previousTasks,previousPlan,englishPlan} from './briefs'
import {projectSchema,legacyTaskSchema,migrateTask,type Project,type Plan} from './model'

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
export function prepareTeam(source:unknown):Project{
 const raw=source as {key:string,name:string,tasks:unknown[],plan?:Plan}
 const base=projectSchema.parse(source)
 if(base.key!=='IKTB')return base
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
 return projectSchema.parse({...base,name:base.name==='Dashboard IK-TB'?initial.name:base.name,tasks,plan:base.plan?translatePlan(base.plan):englishPlan})
}
