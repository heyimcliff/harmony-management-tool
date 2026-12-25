"use client"
import {useEffect,useState,useRef,type ReactNode} from 'react'
import {Plus, X, ChevronDown, Columns3, List, Search, SlidersHorizontal, Ellipsis,Flag, CircleDashed, CircleCheck, CircleDot, UserRound, CalendarDays, ListChecks, CloudCheck, LoaderCircle, ArrowDownToLine, ArrowUpFromLine, Pencil, Check, FolderOpen, Clock3, Ban, Trash2, AlertCircle, FolderPlus, Eye, LockKeyhole} from 'lucide-react'
import {newTask,projectSchema,workspace,type Project,type Task,areas, priorities, statuses,types,doneChecks,code,check} from './model'
import {loadGuest,saveGuest} from './guest'
import {type Kind} from './model'
import {applyPlan,blankPlan,epicOf,labelFor,targetOf,type Operation} from './planning'
import {Planning,PlanModal,draftFor,type Draft} from './plan-ui'
import {Monitor,Users,Layers,Milestone} from 'lucide-react'
import Editor from './editor'
const labels=['be','fe','data','ui','qa','infra','docs','product']
export function Tag({area}:{area:Task['area'][number]}){return <span className={'tag '+labels[areas.indexOf(area)]}>{area}</span>}
const icons=[CircleDashed,CircleDot,Eye,CircleCheck]
const day=(v:string)=>new Date(v+'T00:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'short'})
function Assignee({name}:{name:string}){return name?<span title={name} className="avatar">{name.trim().split(/\s+/).map(x=>x[0]).join('').slice(0,2).toUpperCase()}</span>:<span className="unassigned" title="Belum ditugaskan"><UserRound size={15}/></span>}
function saveFile(p:Project){
 const url=URL.createObjectURL(new Blob([JSON.stringify({format:'ruang-1',project:p},null,2)],{type:'application/json'}))
 const a=document.createElement('a');a.href=url;a.download=p.key+'-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
export function Modal({close,children,wide=false}:{close:()=>void,children:ReactNode,wide?:boolean}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const d=ref.current!;d.showModal();document.body.style.overflow='hidden';return()=>{d.close();document.body.style.overflow=''}},[])
 return <dialog ref={ref} className={wide?'wide':''} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}><div className="modalbody">{children}</div></dialog>
}
type Filter={epics:string,milestones:string,area:string,priority:string,person:string,blocked:boolean}
const clear:Filter={epics:'',milestones:'',area:'',priority:'',person:'',blocked:false}
export default function Page(){
 const [guest,setGuest]=useState(false),[memory,setMemory]=useState(false)
 const [projects,setProjects]=useState<Project[]>([]),[rev,setRev]=useState(0),[key,setKey]=useState(''),[busy,setBusy]=useState(false)
 const [msg,setMsg]=useState(''),[error,setError]=useState(''),[menu,setMenu]=useState(''),[view,setView]=useState('board')
 const [query,search]=useState(''),[filter,setFilter]=useState(clear),[project,setProject]=useState<Project|null>(null),[mode,setMode]=useState('')
 const [ticket,edit]=useState<Task|null>(null),[hover,setHover]=useState(-1),[dragId,drag]=useState(0)
 const file=useRef<HTMLInputElement>(null),dragged=useRef(0)
 const [draft,setDraft]=useState<Draft|null>(null)
 const [team,setTeam]=useState<{project:Project,rev:number}|null>(null)
 const [offline,setOffline]=useState(false)
 const sharing=key==='@team'&&!guest
 const p=(sharing?team?.project:projects.find(x=>x.key===key)||projects[0]) as Project
 const applyTeam=(data:{project:Project,rev:number})=>setTeam(t=>!t||t.rev<data.rev?{project:projectSchema.parse(data.project),rev:data.rev}:t)
 useEffect(()=>{
  if(!sharing||!team||busy||draft||ticket||dragId||project)return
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
 },[sharing,team,busy,draft,ticket,dragId,project])
 
 useEffect(()=>{
 let active=true
 function openLocal(){
 if(!active)return
 try{
 const data=loadGuest()
 setGuest(true);setMemory(data.memory);setRev(data.rev);setProjects(data.projects)
 try{setKey(localStorage.getItem('ruang-guest-key')||'')}catch{}
 }catch{setError('Data lokal tidak dapat dibaca. Salin cadangan browser sebelum menghapus data situs.')}
 }
 async function open(){
 if(new URLSearchParams(location.search).get('mode')==='tamu'){openLocal();return}
 const [shared,personal]=await Promise.all(['/api/team','/api/board'].map(path=>fetch(path,{cache:'no-store',redirect:'manual'})))
 if(!active)return
 if(!shared.ok||!personal.ok)throw Error()
 const group=await shared.json() as {project:Project,rev:number}
 const mine=await personal.json() as {projects:Project[],rev:number}
 if(!active)return
 applyTeam(group)
 setProjects(mine.projects.length?workspace.parse(mine.projects):[]);setRev(mine.rev);setKey('@team')
 }
 open().catch(()=>{if(active)setError('Papan tim belum dapat dimuat. Pastikan akun ChatGPT ini menerima undangan Site, lalu muat ulang.')})
  function dismiss(e:Event){if(!(e.target as HTMLElement).closest('.anchor'))setMenu('')}
 const esc=(e:KeyboardEvent)=>{if(e.key==='Escape')setMenu('')}
 document.addEventListener('pointerdown',dismiss);document.addEventListener('keydown',esc)
 return()=>{active=false;document.removeEventListener('pointerdown',dismiss);document.removeEventListener('keydown',esc)}
 },[])
 useEffect(()=>{if(!msg)return;const t=setTimeout(()=>setMsg(''),3100);return()=>clearTimeout(t)},[msg])
 function choose(k:string){setKey(k);try{localStorage.setItem(guest?'ruang-guest-key':'ruang-key',k)}catch{};setMenu('');setFilter(clear);search('');setView('board');setError('')}
 function toggle(m:string){setMenu(menu===m?'':m)}
 async function persist(list:Project[],note:string){
 if(busy)return false
 const parsed=workspace.safeParse(list)
 if(!parsed.success){setError('Periksa kembali isian, kode unik proyek, dan panjang teks.');return false}
 setBusy(true);setError('')
 try{
 if(guest){
 if(!memory&&!saveGuest(parsed.data,rev))throw Error('Tab lain mengubah data ini. Salin perubahanmu, lalu muat ulang.')
 setRev(rev+1);setProjects(parsed.data);setMsg(memory?'Perubahan hanya berlaku sampai tab dimuat ulang':note);return true
 }
 const r=await fetch('/api/board',{method:'PUT',headers:{'Content-Type':'application/json','X-Ruang':'1'},body:JSON.stringify({projects:parsed.data,rev})})
 if(!r.ok)throw Error(r.status===409?'Ada pembaruan di perangkat lain. Salin perubahanmu lalu muat ulang.':r.status===413?'Ukuran data melebihi kapasitas ruang kerja.':'Gagal menyimpan perubahan. Silakan coba lagi.')
 setRev((await r.json() as {rev:number}).rev);setProjects(parsed.data);setMsg(note);return true
 }catch(e){setError(e instanceof Error?e.message:'Gagal menyimpan');return false}finally{setBusy(false)}
 }
 function startProject(m:string,src?:Project){
 setError('');setMenu('');setMode(m);setProject(src||{name:'',key:'',tasks:[],next:1})
 }
 async function importFile(f:File){
 try{if(f.size>1500000)throw Error()
 const data=JSON.parse(await f.text())
 if(data.format!=='ruang-1')throw Error()
 const src=projectSchema.parse(data.project)
 if(projects.some(x=>x.key===src.key)){src.key='';src.name=src.name.slice(0,145)+' (salinan)'}
 startProject('import',src)
 }catch{setError('Berkas tidak valid. Pilih ekspor JSON Ruang Kerja hingga 1,5 MB.')}
 }
 function closeProject(){if(busy)return;setProject(null);setError('')}
 function openTask(t:Task){setError('');edit(t);setMenu('')}
 function closeTicket(){if(!busy){edit(null);setError('')}}
 function update(next:Project,note:string){return persist(projects.map(x=>x.key===p.key?next:x),note)}
 async function submit(t:Task,remove=false){
 const exists=p.tasks.some(x=>x.id===t.id)
 if(!remove&&t.status==='Selesai'&&(t.blocked.trim()||doneChecks(t)<t.dod.length+t.ac.length)){setError('Selesaikan checklist dan hapus hambatan sebelum menandai selesai.');return}
 if(sharing){
 if(busy||remove)return
 const base=p.tasks.find(x=>x.id===t.id)??null
 setBusy(true);setError('')
 try{
  const res=await fetch('/api/team',{method:'PUT',redirect:'manual',headers:{'Content-Type':'application/json','X-Ruang':'1'},body:JSON.stringify({base,task:t})})
  if(!res.ok)throw Error(res.status===409?'Tiket ini berubah sejak dibuka. Salin perubahanmu, tutup editor lalu muat ulang sebelum mencoba lagi.':res.status===422?'Periksa judul, isian dan checklist.':res.status===413?'Kapasitas papan telah tercapai.':'Perubahan belum tersimpan. Periksa koneksi dan akses undangan.')
  const data=await res.json() as {rev:number,project:Project}
  applyTeam(data);edit(null);setOffline(false)
  if(!exists){setFilter(clear);search('')}
  setMsg(exists?'Perubahan tersimpan di papan tim':'Tugas dibuat di papan tim')
 }catch(e){setError(e instanceof Error?e.message:'Perubahan belum tersimpan.')}finally{setBusy(false)}
 return
 }
 const tasks=remove?p.tasks.filter(x=>x.id!==t.id):exists?p.tasks.map(x=>x.id===t.id?t:x):[t,...p.tasks]
 if(await update({...p,tasks,next:exists?p.next:p.next+1},remove?'Tugas dihapus':exists?'Perubahan tersimpan':'Tugas dibuat')){
 edit(null);if(!exists){setFilter(clear);search('')}
 }
 }
 function drop(i:number){
 const t=p.tasks.find(t=>t.id===dragged.current)
 setHover(-1);drag(0);dragged.current=0
 if(!t||t.status===statuses[i]||busy)return
 const next={...t,status:statuses[i]}
 if(i===3&&(t.blocked||doneChecks(t)<t.dod.length+t.ac.length)){openTask(next);return}
 submit(next)
 }
 if(!p)return <div className="loading">{error?<><AlertCircle/>{error}<button className="primary" onClick={()=>location.reload()}>Muat ulang</button></>:<><LoaderCircle className="spin"/> Membuka ruang kerja…</>}</div>
 const plan=p.plan||blankPlan
 const kind:Kind|null=view==='epics'||view==='milestones'?view:null
 const noun=kind?labelFor(kind):'tugas'
 const groups=['epics','milestones'] as const
 const milestoneOf=(t:Task)=>plan.milestones.find(m=>m.id===targetOf(p,t))
 function openDraft(d:Draft){setError('');setMenu('');setDraft(d)}
 function focus(k:Kind,id:string){setView('board');setFilter({...clear,[k]:id});search('');setMenu('')}
 function fresh(status:Task['status']='Backlog'){
  const t=newTask(p.next,status)
  if(plan.epics.some(e=>e.id===filter.epics))t.epicId=filter.epics
  else if(plan.milestones.some(m=>m.id===filter.milestones))t.milestoneId=filter.milestones
  openTask(t)
 }
 async function savePlan(op:Operation){
  if(busy)return
  const note=labelFor(op.kind)+(op.action==='remove'?' dihapus. Semua tugas tetap ada.':' tersimpan')
  try{
   const next=applyPlan(p,op)
   if(sharing){
    setBusy(true);setError('')
    const res=await fetch('/api/team',{method:'PUT',headers:{'X-Ruang':'1','Content-Type':'application/json'},redirect:'manual',body:JSON.stringify({rev:team!.rev,planning:op})})
    if(!res.ok)throw Error(res.status===409?'Papan tim sudah berubah. Salin perubahanmu, lalu tutup dan muat ulang.':res.status===413?'Kapasitas papan telah tercapai.':'Perubahan belum tersimpan. Periksa isian dan koneksi.')
    applyTeam(await res.json() as {project:Project,rev:number});setOffline(false);setMsg(note)
   }else if(!await update(next,note))return
   setDraft(null);reset()
  }catch(e){setError(e instanceof Error?e.message:'Gagal menyimpan perubahan.')}finally{setBusy(false)}
 }
 const persons=Array.from(new Set(p.tasks.map(t=>t.person).filter(Boolean)))
 const done=p.tasks.filter(t=>t.status==='Selesai').length,percent=Math.round(100*done/(p.tasks.length||1))
 const filtered=p.tasks.filter(t=>(!filter.epics||(t.epicId||'-')===filter.epics)&&(!filter.milestones||(targetOf(p,t)||'-')===filter.milestones)&&(!filter.person||(t.person||'-')===filter.person)&&(!filter.area||t.area.some(a=>a===filter.area))&&(!filter.blocked||t.blocked)&&(!filter.priority||filter.priority===t.priority)&&[code(p,t),t.title,t.description,t.reference,t.blocked,t.person,epicOf(p,t)?.name,milestoneOf(t)?.name,...t.area].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
 const count=Object.values(filter).filter(Boolean).length
 const reset=()=>{setFilter(clear);search('')}
 function card(t:Task){
 const n=doneChecks(t),total=t.ac.length+t.dod.length
 return <button key={t.id} className={'task '+(dragId===t.id?'drag':'')} disabled={busy} draggable={view==='board'} onClick={()=>openTask(t)} onDragStart={e=>{dragged.current=t.id;e.dataTransfer.setData('text/plain',code(p,t));e.dataTransfer.effectAllowed='move';drag(t.id)}} onDragEnd={()=>{setHover(-1);drag(0);dragged.current=0}}>
 <span className="cardtop"><span className="code">{code(p,t)}</span><span className={'prior pr'+priorities.indexOf(t.priority)} title={'Prioritas '+t.priority}><Flag size={14} fill="currentColor"/>{t.priority}</span></span>
 <span className="taskTitle"><strong>{t.title}</strong>
 {t.epicId?<span className="taskGroup" title={milestoneOf(t)?.name}><Layers size={13}/>{epicOf(p,t)?.name}</span>:t.milestoneId&&<span className="taskGroup"><Milestone size={13}/>{milestoneOf(t)?.name}</span>}</span>
 <span className="tags">{t.area.map(a=><Tag key={a} area={a}/>)}{t.blocked&&<span className="blocked" title={t.blocked}><Ban size={12}/>Terhambat</span>}</span>
 {view==='list'&&<span className={'status s'+statuses.indexOf(t.status)}>{t.status}</span>}
 <span className="foot"><span className={total>0&&n===total?'complete':''}><ListChecks size={17}/>{n}/{total}</span>{t.due&&<span className="date"><CalendarDays size={14}/>{day(t.due)}</span>}{t.hours>0&&<span><Clock3 size={14}/>{t.hours}j</span>}<Assignee name={t.person}/></span>
 </button>
 }
 return <>
 <header><div className="container nav"><div className="brand"><img src="/favicon.svg" alt=""/>Ruang Kerja</div><i/>
 <div className="anchor"><button disabled={busy} className="switch" onClick={()=>toggle('projects')}><FolderOpen size={18}/>Proyek<ChevronDown size={15}/></button>
 {menu==='projects'&&<div className="menu projects">{!guest&&<><b>Papan tim</b><button onClick={()=>choose('@team')}><Users size={16}/>Dashboard IK-TB{sharing&&<Check size={16}/>}</button><hr/></>}<b>{guest?'Proyek browser':'Proyek pribadi'}</b>{projects.map(x=><button key={x.key} onClick={()=>choose(x.key)}>{x.name}{x.key==='IKTB'&&!guest?' (pribadi)':''}{!sharing&&p.key===x.key&&<Check size={16}/>}</button>)}<hr/>{!guest&&<a className="localLink" href="/?mode=tamu"><Monitor size={16}/>Data lokal lama</a>}<button onClick={()=>startProject('new')}><FolderPlus size={17}/>Proyek baru</button><button onClick={()=>{setMenu('');file.current?.click()}}><ArrowUpFromLine size={17}/>Impor JSON</button></div>}</div>
 <div className="spacer"/><span className="saved">{guest?<><Monitor size={17}/>{memory?'Sesi sementara':'Disimpan di browser'}</>:busy?<LoaderCircle className="spin" size={17}/>:<CloudCheck size={18}/>} {!guest&&(busy?'Menyimpan…':sharing?(offline?'Sinkronisasi tertunda':'Tersinkron'):'Tersimpan')}</span>
 <button className="secondary newproject" aria-label="Proyek baru" onClick={()=>startProject('new')}><Plus size={17}/><span>Proyek baru</span></button>{guest?<a className="signin" href="/" title="Kembali ke papan bersama">Papan tim</a>:<div title={sharing?"Papan bersama anggota undangan":"Proyek pribadi"} className="profile">{sharing?<Users size={18}/>:<UserRound size={18}/>}</div>}
 </div></header>
 <input hidden type="file" accept=".json,application/json" ref={file} onChange={e=>{const f=e.target.files?.[0];if(f)importFile(f);e.target.value=''}}/>
 <main className="container">
 {guest&&memory&&<div role="status" className="error">Penyimpanan browser dinonaktifkan. Ekspor proyek sebelum menutup atau memuat ulang tab.</div>}
 {sharing&&offline&&<div className="error" role="alert">Sinkronisasi tertunda. Papan akan mencoba lagi secara otomatis.</div>}
 <section className="hero">
 <div className="eyebrow">{guest?<><Monitor size={15}/>{memory?'Tamu · Sesi sementara':'Tamu · Hanya di browser ini'}</>:sharing?<><Users size={16}/>Papan tim · Khusus undangan</>:<><LockKeyhole size={14}/>Proyek privat</>}</div>
 <div className="projecthead"><h1>{p.name}</h1>
 <div className="anchor"><button aria-label="Pengaturan proyek" className="dots" onClick={()=>toggle('tools')}><Ellipsis size={23}/></button>
 {menu==='tools'&&<div className="menu tools">{!sharing&&<button onClick={()=>startProject('rename',p)}><Pencil size={16}/>Ubah nama proyek</button>}<button onClick={()=>{setMenu('');saveFile(p)}}><ArrowDownToLine size={16}/>Ekspor proyek (JSON)</button><button onClick={()=>{setMenu('');file.current?.click()}}><ArrowUpFromLine size={16}/>{sharing?'Impor sebagai proyek pribadi':'Impor proyek'}</button></div>}</div>
 </div>
 <div className="progress"><div><div style={{width:percent+'%'}}/></div><b>{percent}%</b><span>·</span>{done} dari {p.tasks.length} tugas selesai</div>
 </section>
 <div className="toolbar"><div className="views">
 {([['board','Papan',Columns3],['list','Daftar',List],['epics','Epic',Layers],['milestones','Milestone',Milestone]] as const).map(([id,title,Icon])=><button key={id} aria-pressed={view===id} className={view===id?'active':''} onClick={()=>{if(view!==id&&(kind||id==='epics'||id==='milestones'))reset();setView(id);setMenu('')}}><Icon size={18}/>{title}</button>)}
 </div>
 <div className="spacer"/><div className="finder"><Search size={17}/><input type="search" placeholder={'Cari '+noun+'...'} value={query} aria-label={'Cari '+noun} onChange={e=>search(e.target.value)}/></div>
 {kind?<button className="primary add" disabled={busy} onClick={()=>openDraft(draftFor(kind))}><Plus size={18}/>Tambah {noun}</button>:<>
 <div className="anchor filters"><button className={'secondary '+(count?'chosen':'')} onClick={()=>toggle('filters')}><SlidersHorizontal size={16}/>Filter{count?' ('+count+')':''}</button>
 {menu==='filters'&&<div className="menu filterpanel"><div className="row"><b>Filter tugas</b><button onClick={reset}>Atur ulang</button></div>
 {(['area','priority','person'] as const).map((f,i)=><label key={f}>{['Area','Prioritas','Penanggung jawab'][i]}<select value={filter[f]} onChange={e=>setFilter({...filter,[f]:e.target.value})}><option value="">Semua</option>{[areas,priorities,[...persons,'-']][i].map(v=><option value={v} key={v}>{v==='-'?'Belum ditugaskan':v}</option>)}</select></label>)}
 {groups.map(k=><label key={k}>{labelFor(k)}<select value={filter[k]} onChange={e=>setFilter({...filter,[k]:e.target.value})}><option value="">Semua</option><option value="-">Tanpa {labelFor(k)}</option>{plan[k].map(m=><option value={m.id} key={m.id}>{m.name}</option>)}</select></label>)}
 <label className="checkline"><input type="checkbox" checked={filter.blocked} onChange={e=>setFilter({...filter,blocked:e.target.checked})}/>Hanya yang terhambat</label>
 <button className="primary" onClick={()=>setMenu('')}>Lihat {filtered.length} tugas</button></div>}</div>
 <button className="primary add" disabled={busy} onClick={()=>fresh()}><Plus size={18}/>Tambah tugas</button></>}</div>
 {!kind&&groups.some(k=>filter[k])&&<div className="planScope">{groups.map(k=>filter[k]&&<button key={k} onClick={()=>setFilter({...filter,[k]:''})}>{filter[k]==='-'?'Tanpa '+labelFor(k):labelFor(k)+' · '+(plan[k].find(m=>m.id===filter[k])?.name||'Sudah dihapus')}<X size={14}/></button>)}<span>{filtered.length} tugas</span></div>}
 {error&&!project&&!ticket&&!draft&&<div className="error">{error}<button onClick={()=>setError('')}><X size={16}/></button></div>}
 {kind?<Planning p={p} kind={kind} query={query} open={openDraft} focus={focus} reset={reset}/>:!filtered.length&&(query||count)?<div className="empty">Tidak ada tugas yang cocok.<button className="secondary" onClick={reset}>Hapus filter dan pencarian</button></div>:
 view==='board'?<div className="board">{statuses.map((status,i)=>{
 const group=filtered.filter(t=>t.status===status),Icon=icons[i]
 return <section className={'lane s'+i+(hover===i?' over':'')} key={status} onDragOver={e=>{if(dragged.current){e.preventDefault();setHover(i)}}} onDrop={e=>{e.preventDefault();drop(i)}}>
 <div className="lanehead"><Icon size={19} strokeWidth={2.4}/><h2>{status}</h2><span>{group.length}</span><button aria-label={'Tambah tugas di '+status} onClick={()=>fresh(status)}><Plus size={19}/></button></div>
 {group.map(card)}
 <button className="addline" onClick={()=>fresh(status)}><Plus size={16}/>Tambah tugas</button></section>
 })}</div>:<div className="list">{filtered.map(card)}{!filtered.length&&<button className="addline" onClick={()=>fresh()}>+ Tambah tugas pertama</button>}</div>}
 </main>
 {msg&&<div className="toast" role="status"><Check size={18}/>{msg}</div>}
 {draft&&<PlanModal p={p} draft={draft} busy={busy} error={error} close={()=>{setDraft(null);setError('')}} save={savePlan}/>}
 {ticket&&<Editor p={p} shared={sharing} original={ticket} id={code(p,ticket)} people={persons} exists={ticket.id<p.next} busy={busy} error={error} cancel={closeTicket} save={submit}/>}
 {project&&<Modal close={closeProject}><form className="projectform" onSubmit={async e=>{e.preventDefault()
 if(mode!=='rename'&&projects.some(x=>x.key===project.key)){setError('Kode proyek sudah digunakan. Pilih kode lain.');return}
 const list=mode==='rename'?projects.map(x=>x.key===p.key?project:x):[...projects,project]
 if(await persist(list,mode==='import'?'Salinan berhasil diimpor':'Proyek disimpan')){choose(project.key);setProject(null)}
 }}><div className="row"><h2>{mode==='new'?(guest?'Proyek baru':'Proyek pribadi baru'):mode==='rename'?'Ubah nama proyek':'Impor sebagai proyek baru'}</h2><button type="button" onClick={closeProject}><X size={20}/></button></div>
 {!guest&&mode!=='rename'&&<p>Hanya kamu yang bisa melihat proyek ini. Papan tim Dashboard IK-TB tetap terpisah.</p>}
 {mode==='import'&&<p>{project.tasks.length} tugas akan disalin. Pilih kode unik untuk menjaga proyek lain tetap utuh.</p>}
 <label>Nama proyek<input autoFocus required maxLength={160} value={project.name} placeholder="Nama proyek freelance" onChange={e=>setProject({...project,name:e.target.value})}/></label>
 <label>Kode proyek<input required pattern="[A-Z][A-Z0-9]{1,7}" maxLength={8} disabled={mode==='rename'} value={project.key} placeholder="Misalnya WEB" onChange={e=>setProject({...project,key:e.target.value.toUpperCase()})}/></label>
 <small>2–8 karakter, dimulai dengan huruf. Kode ini menjadi awalan nomor tugas dan tidak bisa diubah.</small>
 {error&&<div className="error">{error}</div>}<div className="actions"><button type="button" className="secondary" onClick={closeProject}>Batal</button><button className="primary" disabled={busy||!project.name.trim()}>{mode==='new'?'Buat proyek':mode==='import'?'Impor proyek':'Simpan'}</button></div></form></Modal>}
 </>
}
