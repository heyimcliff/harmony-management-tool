import {z} from 'zod'
import {itemSchema,projectSchema,type Project,type Task,type Kind,type Plan} from './model'
export const blankPlan:Plan={epics:[],milestones:[]}
export const labelFor=(k:Kind)=>k==='epics'?'Epic':'Milestone'
export const epicOf=(p:Project,t:Task)=>p.plan?.epics.find(e=>e.id===t.epicId)
export const targetOf=(p:Project,t:Task)=>t.epicId?epicOf(p,t)?.milestoneId:t.milestoneId
export const forItem=(p:Project,kind:Kind,id?:string)=>p.tasks.filter(t=>(kind==='epics'?t.epicId:targetOf(p,t))===id)
export const planningSchema=z.object({
 kind:z.enum(['epics','milestones']),record:itemSchema,action:z.enum(['create','edit','remove']),
 taskIds:z.array(z.number().int().positive()).max(1000).optional()
}).strict()
export type Operation=z.infer<typeof planningSchema>

export function applyPlan(p:Project,op:Operation):Project{
 const {record,kind,action,taskIds}=op, id=record.id
 const plan={...(p.plan||blankPlan)},items=plan[kind]
 const exists=items.some(i=>i.id===id)
 if(exists===(action==='create'))throw Error('This list has changed. Reopen it and try again.')
 if(action!=='remove'&&items.some(i=>i.id!==id&&i.name.toLowerCase()===record.name.toLowerCase()))
  throw Error('This '+labelFor(kind).toLowerCase()+' name is taken. Choose another.')
 plan[kind]=action==='create'?[...items,record]:action==='remove'?items.filter(i=>i.id!==id):items.map(i=>i.id===id?record:i)
 let tasks=p.tasks
 if(kind==='milestones'&&action==='remove'){
  plan.epics=plan.epics.map(e=>e.milestoneId===id?{...e,milestoneId:undefined}:e)
  tasks=tasks.map(t=>t.milestoneId===id?{...t,milestoneId:undefined}:t)
 }
 if(kind==='epics'){
  const was=items.find(e=>e.id===id)
  const select=new Set(taskIds)
  if(taskIds&&taskIds.some(n=>!tasks.some(t=>t.id===n)))throw Error('The task list has changed.')
  tasks=tasks.map(t=>{
   if(action!=='remove'&&taskIds&&select.has(t.id))return {...t,epicId:id,milestoneId:undefined}
   if(t.epicId===id&&(action==='remove'||taskIds))return {...t,epicId:undefined,milestoneId:was?.milestoneId}
   return t
  })
 }
 const result=projectSchema.safeParse({...p,tasks,plan})
 if(!result.success)throw Error('Check the name, date and links between epics and milestones.')
 return result.data
}
