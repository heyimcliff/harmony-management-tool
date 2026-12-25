import {z} from 'zod'
export const statuses=['Backlog','Dikerjakan','Ditinjau','Selesai'] as const
export const priorities=['Tinggi','Sedang','Rendah'] as const
export const areas=['BE','FE','Data','UI/UX','QA','Infra','Docs','Produk'] as const
export const types=['Fitur','Tugas','Bug','Riset','Dokumentasi','Refaktor'] as const
export const check=(text:string,done=false)=>({text,done})
const title=z.string().trim().min(1).max(160), text=z.string().max(4000)
const checks=z.array(z.object({text:z.string().trim().min(1).max(500),done:z.boolean()})).max(40)
export const taskSchema=z.object({
  id:z.number().int().positive().max(999999),title,description:text,out:text,reference:text,
  area:z.array(z.enum(areas)).min(1).max(8),type:z.enum(types),priority:z.enum(priorities),
  status:z.enum(statuses),person:z.string().max(60),due:z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/),
  hours:z.number().min(0).max(999),blocked:z.string().max(300),ac:checks,dod:checks
})
export type Task=z.infer<typeof taskSchema>
const unique=(arr:unknown[])=>new Set(arr).size===arr.length
export const projectSchema=z.object({
 key:z.string().regex(/^[A-Z][A-Z0-9]{1,7}$/),name:title,next:z.number().int().positive().max(1000000),
 tasks:z.array(taskSchema).max(1000)
}).refine(p=>unique(p.tasks.map(t=>t.id))&&p.tasks.every(t=>t.id<p.next))
export type Project=z.infer<typeof projectSchema>
export const workspace=z.array(projectSchema).min(1).max(100).refine(ps=>unique(ps.map(p=>p.key)))
export const doneChecks=(t:Task)=>[...t.ac,...t.dod].filter(c=>c.done).length
export const code=(p:Project,t:Task)=>p.key+'-'+String(t.id).padStart(3,'0')
export function newTask(id:number,status:Task['status']='Backlog'):Task{
 return {id,status,title:'',description:'',out:'',reference:'',area:['BE'],type:'Tugas',priority:'Sedang',person:'',due:'',hours:0,blocked:'',ac:[],dod:['Kriteria penerimaan terpenuhi','Hasil diperiksa dan bukti kerja dicatat'].map(x=>check(x))}
}
