import {z} from 'zod'
const oldStatuses=['Backlog','Dikerjakan','Ditinjau','Selesai'] as const
export const statuses=['To do','In progress','In Review','On Test','Complete'] as const
export const persons=['Adillah Fatih','Derbi Tri','Rizky Dermawan'] as const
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
export const taskSchema=z.object({
 id:z.number().int().positive().max(999999),title,description:z.string().max(descriptionLimit),
 area:z.array(z.enum(areas)).min(1).max(8),type:z.enum(types),priority:z.enum(priorities),
 status:z.enum(statuses),person:z.union([z.enum(persons),z.literal('')]),
 epicId:optionalId,milestoneId:optionalId
}).strict()
export type Task=z.infer<typeof taskSchema>
export function migrateTask(t:LegacyTask):Task{
 const person=t.person==='Tech Lead'?persons[0]:persons.find(n=>n.toLowerCase()===t.person.trim().toLowerCase())||''
 const prose=(items:LegacyTask['ac'])=>items.map(c=>c.text.replace(/([^.!?])$/,'$1.')).join(' ')
 const description=[t.description,prose(t.ac),prose(t.dod)].filter(Boolean).join('\n\n')
 return taskSchema.parse({
  id:t.id,title:t.title,description,person,
  area:t.area.map(a=>areas[oldAreas.indexOf(a)]),type:types[oldTypes.indexOf(t.type)],
  priority:priorities[oldPriorities.indexOf(t.priority)],
  status:({Backlog:'To do',Dikerjakan:'In progress',Ditinjau:'In Review',Selesai:'Complete'} as const)[t.status],
  epicId:t.epicId,milestoneId:t.milestoneId
 })
}
const unique=(arr:unknown[])=>new Set(arr).size===arr.length
export const projectSchema=z.object({
 key:z.string().regex(/^[A-Z][A-Z0-9]{1,7}$/),name:title,next:z.number().int().positive().max(1000000),
 tasks:z.array(z.union([taskSchema,legacyTaskSchema.transform(t=>migrateTask(t))])).max(1000),plan:planSchema.optional()
}).refine(p=>{
 const {epics,milestones}=p.plan??{epics:[],milestones:[]}
 const e=new Set(epics.map(x=>x.id)),m=new Set(milestones.map(x=>x.id))
 return [epics,milestones].every(list=>unique(list.map(x=>x.id))&&unique(list.map(x=>x.name.toLowerCase())))&&
 milestones.every(x=>!x.milestoneId)&&epics.every(x=>!x.due&&(!x.milestoneId||m.has(x.milestoneId)))&&
 unique(p.tasks.map(t=>t.id))&&p.tasks.every(t=>t.id<p.next&&(!t.epicId||e.has(t.epicId))&&(!t.milestoneId||(!t.epicId&&m.has(t.milestoneId))))
})
export type Project=z.infer<typeof projectSchema>
export const workspace=z.array(projectSchema).min(1).max(100).refine(ps=>unique(ps.map(p=>p.key)))
export const code=(p:Project,t:Task)=>p.key+'-'+String(t.id).padStart(3,'0')
export function newTask(id:number,status:Task['status']='To do'):Task{
 return {id,status,title:'',description:'',area:['BE'],type:'Task',priority:'Medium',person:''}
}
