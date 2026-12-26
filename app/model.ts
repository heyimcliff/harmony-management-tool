import {z} from 'zod'
const oldStatuses=['Backlog','Dikerjakan','Ditinjau','Selesai'] as const
export const statuses=['To do','In progress','In Review','On Test','Blocked','Complete'] as const
export const persons=['Adillah Fatih','Derbi Tri','Rizky Dermawan','Juan Niko'] as const
const oldPriorities=['Tinggi','Sedang','Rendah'] as const
const oldTypes=['Fitur','Tugas','Bug','Riset','Dokumentasi','Refaktor'] as const
const oldAreas=['BE','FE','Data','UI/UX','QA','Infra','Docs','Produk'] as const
export const priorities=['High','Medium','Low'] as const
export const areas=['BE','FE','Data','UI/UX','QA','Infra','Docs','Product'] as const
export const types=['Feature','Task','Bug','Research','Documentation','Refactor'] as const
export const descriptionLimit=50000
const title=z.string().trim().min(1).max(160), text=z.string().max(4000)
const checks=z.array(z.object({text:z.string().trim().min(1).max(500),done:z.boolean()})).max(40)
const planId=z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/).refine(v=>v!=='-')
const optionalId=planId.optional()
export const itemSchema=z.object({
 id:planId, name:z.string().trim().min(1).max(90),description:z.string().trim().max(1200),
 due:z.union([z.literal(''),z.string().date()]), milestoneId:optionalId
}).strict()
export type Item=z.infer<typeof itemSchema>
export const planSchema=z.object({
 epics:z.array(itemSchema).max(300), milestones:z.array(itemSchema).max(150)
})
export type Plan=z.infer<typeof planSchema>
export type Kind=keyof Plan
export const legacyTaskSchema=z.object({
  id:z.number().int().positive().max(999999),title,description:text,out:text,reference:text,
  area:z.array(z.enum(oldAreas)).min(1).max(8),type:z.enum(oldTypes),priority:z.enum(oldPriorities),
  status:z.enum(oldStatuses),person:z.string().max(60),due:z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/),
  hours:z.number().min(0).max(999),blocked:z.string().max(300),ac:checks,dod:checks,epicId:optionalId,milestoneId:optionalId
})
export type LegacyTask=z.infer<typeof legacyTaskSchema>
export const efforts=[0.5,1,2,3,5,8] as const
export const durations=['1 hour','2 hours','4 hours','1 day','2 days','5 days']
export const sprintSchema=z.object({
 id:planId,name:z.string().trim().min(1).max(90),goal:z.string().trim().max(400),shared:z.boolean()
}).strict()
export type Sprint=z.infer<typeof sprintSchema>
export const taskSchema=z.object({
 id:z.number().int().positive().max(999999),title,description:z.string().max(descriptionLimit),
 area:z.array(z.enum(areas)).min(1).max(8),type:z.enum(types),priority:z.enum(priorities),
 status:z.enum(statuses),person:z.union([z.enum(persons),z.literal('')]),
 epicId:optionalId,milestoneId:optionalId,
 sprintId:optionalId,effort:z.union([z.literal(0.5),z.literal(1),z.literal(2),z.literal(3),z.literal(5),z.literal(8)]).optional(),
 blockedBy:z.object({taskId:z.number().int().positive().max(999999).optional(),reason:z.string().trim().max(600).optional()}).strict().optional()
}).strict().refine(t=>t.status==='Blocked'
 ? !!(t.blockedBy?.taskId||t.blockedBy?.reason)&&t.blockedBy?.taskId!==t.id
 : !t.blockedBy)
export type Task=z.infer<typeof taskSchema>
export function migrateTask(t:LegacyTask):Task{
 const person=t.person==='Tech Lead'?persons[0]:persons.find(n=>n.toLowerCase()===t.person.trim().toLowerCase())||''
 const prose=(items:LegacyTask['ac'])=>items.map(c=>c.text.replace(/([^.!?])$/,'$1.')).join(' ')
 const description=[t.description,prose(t.ac),prose(t.dod)].filter(Boolean).join('\n\n')
 return taskSchema.parse({
  id:t.id,title:t.title,description,person,
  area:t.area.map(a=>areas[oldAreas.indexOf(a)]),type:types[oldTypes.indexOf(t.type)],
  priority:priorities[oldPriorities.indexOf(t.priority)],
  ...(t.blocked.trim()&&t.status!=='Selesai'?{blockedBy:{reason:t.blocked.trim()}}:{}),
  status:t.blocked.trim()&&t.status!=='Selesai'?'Blocked':({Backlog:'To do',Dikerjakan:'In progress',Ditinjau:'In Review',Selesai:'Complete'} as const)[t.status],
  epicId:t.epicId,milestoneId:t.milestoneId
 })
}
export function validLinks(tasks:Task[]){
 const links=new Map(tasks.map(t=>[t.id,t.blockedBy?.taskId]))
 const done=new Set<number>()
 for(const task of tasks){
  const seen=new Set<number>()
  let id:number|undefined=task.id
  while(id!==undefined&&!done.has(id)){
   if(!links.has(id)||seen.has(id))return false
   seen.add(id);id=links.get(id)
  }
  seen.forEach(n=>done.add(n))
 }
 return true
}
export function blockerText(p:Project,t:Task){
 const linked=p.tasks.find(v=>v.id===t.blockedBy?.taskId)
 return [linked&&code(p,linked),t.blockedBy?.reason||linked?.title].filter(Boolean).join(' · ')
}
const unique=(arr:unknown[])=>new Set(arr).size===arr.length
export const projectSchema=z.object({
 key:z.string().regex(/^[A-Z][A-Z0-9]{1,7}$/),name:title,next:z.number().int().positive().max(1000000),
 sprints:z.array(sprintSchema).max(300).optional(),
 tasks:z.array(z.union([taskSchema,legacyTaskSchema.transform(t=>migrateTask(t))])).max(1000),plan:planSchema.optional(),blockerVersion:z.literal(1).optional()
}).refine(p=>{
 const {epics,milestones}=p.plan??{epics:[],milestones:[]}
 const e=new Set(epics.map(x=>x.id)),m=new Set(milestones.map(x=>x.id))
 const sprints=p.sprints??[]
 return unique(sprints.map(s=>s.id))&&unique(sprints.map(s=>s.name.toLowerCase()))&&
 p.tasks.every(t=>!t.sprintId||sprints.some(s=>s.id===t.sprintId))&&[epics,milestones].every(list=>unique(list.map(x=>x.id))&&unique(list.map(x=>x.name.toLowerCase())))&&
 milestones.every(x=>!x.milestoneId)&&epics.every(x=>!x.due&&(!x.milestoneId||m.has(x.milestoneId)))&&
 validLinks(p.tasks)&&unique(p.tasks.map(t=>t.id))&&p.tasks.every(t=>t.id<p.next&&(!t.epicId||e.has(t.epicId))&&(!t.milestoneId||(!t.epicId&&m.has(t.milestoneId))))
})
export type Project=z.infer<typeof projectSchema>
export const workspace=z.array(projectSchema).min(1).max(100).refine(ps=>unique(ps.map(p=>p.key)))
export const code=(p:Project,t:Task)=>p.key+'-'+String(t.id).padStart(3,'0')
export function newTask(id:number,status:Task['status']='To do'):Task{
 return {id,status,title:'',description:'',area:['BE'],type:'Task',priority:'Medium',person:''}
}
