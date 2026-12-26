import {env} from 'cloudflare:workers'
import {projectSchema,type Project} from '../../model'
import {initial} from '../../seed'
import batch from './batch.json'

export const dynamic='force-dynamic'
const send=(v:object,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}})
const read=()=>env.DB.prepare("SELECT revision,payload FROM team_board WHERE project_key='IKTB'").first<{revision:number,payload:string}>()
async function hash(data:string){
 const result=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data))
 return Array.from(new Uint8Array(result),b=>b.toString(16).padStart(2,'0')).join('')
}
const eq=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b)
function verify(p:Project){
 const ids=new Set(p.tasks.map(t=>t.id))
 const names=new Set(p.tasks.map(t=>t.title.trim().toLowerCase()))
 const added=p.tasks.filter(t=>t.id>=16)
 const matched=eq(added,batch.tasks)&&eq(p.plan?.epics.slice(-batch.plan.epics.length),batch.plan.epics)&&eq(p.plan?.milestones.slice(-batch.plan.milestones.length),batch.plan.milestones)
 return {count:p.tasks.length,ids:ids.size,names:names.size,next:p.next,matched,epics:p.plan?.epics.length,milestones:p.plan?.milestones.length,blocked:added.filter(t=>t.status==='Blocked').length,juan:added.filter(t=>t.person==='Juan Niko').length,completeBriefs:added.filter(t=>t.description.includes('Acceptance criteria')&&t.description.includes('Definition of Done')).length}
}
// Single fixed release batch. There is no input for project selection, tickets or queries.
export async function POST(req:Request){
 const k=req.headers.get('X-Import-Key')||''
 if(k.length!==64||await hash(k)!=='c735996964cca92912cfced211463742599e0f9a2758ba6d393ffa58ad8c3c90'||req.headers.has('origin'))return send({},403)
 const mode=req.headers.get('X-Mode')
 if(mode!=='check'&&mode!=='apply')return send({},400)
 const row=await read()
 if(!row)return send({},404)
 const p=JSON.parse(row.payload) as Project
 if(p.key!=='IKTB'||!p.plan||!p.blockerVersion||!projectSchema.safeParse(p).success)return send({invalid:true},409)
 const altered=initial.tasks.filter(t=>!p.tasks.some(x=>x.id===t.id&&x.title===t.title&&x.description===t.description)).map(t=>t.id)
 if(altered.length)return send({altered},409)
 if(p.next===215)return send({state:'already stored',revision:row.revision,...verify(p)})
 if(p.tasks.length!==15||p.next!==16||row.revision!==4)return send({state:'board changed'},409)
 const candidate={...p,next:215,tasks:[...p.tasks,...batch.tasks],plan:{...p.plan,epics:[...p.plan.epics,...batch.plan.epics],milestones:[...p.plan.milestones,...batch.plan.milestones]}}
 const payload=JSON.stringify(candidate)
 const parsed=projectSchema.safeParse(candidate)
 if(!parsed.success||new TextEncoder().encode(payload).length>1500000)return send({invalidBatch:true},422)
 const summary=verify(candidate as Project)
 if(summary.ids!==214||summary.names!==214||!summary.matched||summary.completeBriefs!==199)return send({invalid:summary},409)
 const fingerprint=await hash(payload)
 if(mode==='check')return send({state:'ready',revision:row.revision,fingerprint,...summary})
 if(req.headers.get('X-Batch')!==fingerprint)return send({recheck:true},409)
 const saved=await env.DB.prepare("UPDATE team_board SET revision=revision+1,payload=? WHERE project_key='IKTB' AND revision=? AND payload=?").bind(payload,row.revision,row.payload).run()
 if(saved.meta.changes!==1)return send({state:'conflict'},409)
 const after=await read()
 if(!after||after.payload!==payload)return send({state:'verify again'},409)
 const stored=JSON.parse(after.payload) as Project
 return send({state:'stored',revision:after.revision,preserved:eq(stored.tasks.slice(0,15),p.tasks),...verify(stored)})
}

