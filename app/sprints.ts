import {z} from 'zod'
import {projectSchema,sprintSchema,type Project,type Task} from './model'

export const sprintOperation=z.object({
 action:z.enum(['create','edit','remove']),
 sprint:sprintSchema,
 taskIds:z.array(z.number().int().positive()).max(1000)
}).strict()
export type SprintOperation=z.infer<typeof sprintOperation>

export function applySprint(p:Project,op:SprintOperation):Project {
 const {action,sprint,taskIds}=op
 const all=p.sprints??[],id=sprint.id
 if(all.some(s=>s.id===id)===(action==='create'))throw Error('The sprint list has changed. Reload and try again.')
 if(action!=='remove'&&all.some(s=>s.id!==id&&s.name.toLowerCase()===sprint.name.toLowerCase()))
   throw Error('Choose a different sprint name.')
 const selected=new Set(action==='remove'?[]:taskIds)
 const available=new Set(p.tasks.filter(t=>!t.sprintId||t.sprintId===id).map(t=>t.id))
 if([...selected].some(i=>!available.has(i)))throw Error('A task is unavailable. Refresh before assigning it.')
 const sprints=action==='create'?[sprint,...all]:action==='remove'?all.filter(s=>s.id!==id):all.map(s=>s.id===id?sprint:s)
 const tasks=p.tasks.map(t=>selected.has(t.id)?{...t,sprintId:id}:t.sprintId===id?{...t,sprintId:undefined}:t)
 return projectSchema.parse({...p,sprints,tasks})
}

export function withoutTask(tasks:Task[],id:number){
 return tasks.filter(t=>t.id!==id).map(t=>t.blockedBy?.taskId===id?{...t,blockedBy:{reason:'The linked task was deleted. Review this blocker.'}}:t)
}

export function effortSummary(tasks:Task[]){
 const points=tasks.reduce((n,t)=>n+(t.effort??0),0)
 const missing=tasks.filter(t=>!t.effort).length
 return points+' '+(points===1?'pt':'pts')+(missing?' · '+missing+' unestimated':'')
}
