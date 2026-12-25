"use client"
import {Description} from './description'
import {useState,useRef} from 'react'
import {Plus, X, Trash2} from 'lucide-react'
import {PlanFields} from './plan-ui'
import {type Project,type Task,areas, priorities, statuses,types,check} from './model'
import {Modal,Tag} from './page'
export default function Editor({p,shared,original,id,exists,people,busy,error,cancel,save}:{p:Project,shared:boolean,original:Task,id:string,exists:boolean,people:string[],busy:boolean,error:string,cancel:()=>void,save:(t:Task,remove?:boolean)=>void}){
 const scroller=useRef<HTMLDivElement>(null)
 function jump(id:string){
  const body=scroller.current
  if(!body)return
  const target=body.querySelector<HTMLElement>('#'+id)
  body.scrollTop=target?body.scrollTop+target.getBoundingClientRect().top-body.getBoundingClientRect().top-14:0
 }
 const [t,set]=useState(original),[confirm,ask]=useState('')
 const change=(v:Partial<Task>)=>set({...t,...v})
 function close(){if(JSON.stringify(t)!==JSON.stringify(original))ask('discard');else cancel()}
 function checks(key:'ac'|'dod',label:string){
 const items=t[key]
 const put=(list:typeof items)=>change({[key]:list})
 return <section className="checks" id={key==='ac'?'criteria':'done'}><h3>{label} <span>{items.filter(c=>c.done).length}/{items.length}</span></h3>
 {items.map((x,i)=><div key={i} className="row"><input type="checkbox" aria-label={'Tandai '+x.text} checked={x.done} onChange={()=>put(items.map((y,j)=>j===i?{...y,done:!y.done}:y))}/><textarea rows={x.text.length>80?3:1} maxLength={500} aria-label={label+' '+(i+1)} placeholder="Tulis kriteria…" className={x.done?'struck':''} value={x.text} onChange={e=>put(items.map((y,j)=>j===i?{...y,text:e.target.value}:y))}/><button type="button" aria-label="Hapus butir" onClick={()=>put(items.filter((_,j)=>i!==j))}><X size={16}/></button></div>)}
 {items.length<40&&<button className="link" type="button" onClick={()=>put([...items,check('')])}><Plus size={16}/>Tambah butir</button>}</section>
 }
 const clean=(xs:Task['ac'])=>xs.filter(x=>x.text.trim())
 const ac=clean(t.ac),dod=clean(t.dod)
 const invalid=t.status==='Selesai'&&(t.blocked.trim()||[...ac,...dod].some(x=>!x.done))
 return <Modal wide close={close}><form className="editor" onSubmit={e=>{e.preventDefault();if(!confirm&&!invalid&&t.title.trim())save({...t,person:t.person.trim(),blocked:t.blocked.trim(),ac,dod})}}>
 <div className="row top"><b>{exists?id:'Tugas baru · '+id}{shared?' · Papan tim':''}</b><button type="button" onClick={close} aria-label="Tutup"><X size={21}/></button></div>
 <div className="shortcuts" aria-label="Bagian tugas">
 <button type="button" onClick={()=>jump('start')}>Deskripsi</button>
 <button type="button" onClick={()=>jump('settings')}>Detail tugas</button>
 <button type="button" onClick={()=>jump('criteria')}>Checklist ({[...t.ac,...t.dod].filter(c=>c.done).length}/{t.ac.length+t.dod.length})</button>
 </div>
 <div className="scroll" ref={scroller}><label>Judul tugas<input className="big" required autoFocus={!exists} maxLength={160} value={t.title} placeholder="Apa yang perlu dikerjakan?" onChange={e=>change({title:e.target.value})}/></label>
 <Description text={t.description} update={description=>change({description})}/>
 <div id="settings" className="grid3">{(['status','priority','type'] as const).map((k,i)=><label key={k}>{['Status','Prioritas','Jenis'][i]}<select value={t[k]} onChange={e=>change({[k]:e.target.value})}>{[statuses,priorities,types][i].map(v=><option key={v}>{v}</option>)}</select></label>)}</div>
 <PlanFields p={p} t={t} change={change}/>
 <section><h3>Area pekerjaan</h3><div className="tags">{areas.map(a=><button key={a} className={'option '+(t.area.includes(a)?'picked':'')} type="button" aria-pressed={t.area.includes(a)} onClick={()=>change({area:t.area.includes(a)?t.area.length>1?t.area.filter(x=>x!==a):t.area:[...t.area,a]})}><Tag area={a}/></button>)}</div></section>
 <div className="grid3"><label>Penanggung jawab<input list="people" value={t.person} maxLength={60} placeholder="Nama anggota" onChange={e=>change({person:e.target.value})}/><datalist id="people">{Array.from(new Set(['Tech Lead',...people])).map(name=><option key={name}>{name}</option>)}</datalist></label>
 <label>Tenggat<input type="date" value={t.due} onChange={e=>change({due:e.target.value})}/></label><label>Estimasi (jam)<input type="number" min="0" max="999" step="any" value={t.hours||''} placeholder="Belum diisi" onChange={e=>change({hours:+e.target.value})}/></label></div>

 <label>Di luar lingkup<textarea rows={2} maxLength={4000} value={t.out} placeholder="Apa yang tidak dikerjakan pada tiket ini?" onChange={e=>change({out:e.target.value})}/></label>
 <label>Hambatan<input maxLength={300} value={t.blocked} placeholder="Kosongkan jika tugas bisa dilanjutkan" onChange={e=>change({blocked:e.target.value})}/></label>
 <label>Referensi dan dependensi<textarea rows={2} maxLength={4000} value={t.reference} placeholder="Tiket terkait, OQ, atau tautan PR" onChange={e=>change({reference:e.target.value})}/></label>
 {checks('ac','Kriteria penerimaan')}{checks('dod','Definition of Done')}
 </div>
 {confirm?<div className="bar"><b>{confirm==='delete'?'Hapus tugas ini secara permanen?':'Buang perubahan yang belum disimpan?'}</b><div className="actions"><button className="secondary" type="button" onClick={()=>ask('')}>Kembali</button><button className="primary danger" type="button" disabled={busy} onClick={()=>confirm==='delete'?save(original,true):cancel()}>{confirm==='delete'?'Hapus tugas':'Buang perubahan'}</button></div></div>:
 <div className="bar">{(invalid||error)&&<div className="error" role="alert">{invalid?'Tuntaskan checklist dan kosongkan hambatan sebelum menandai selesai.':error}</div>}
 <div className="actions">{exists&&!shared&&<button type="button" className="delete" onClick={()=>ask('delete')}><Trash2 size={16}/>Hapus</button>}<button className="secondary" type="button" onClick={close}>Batal</button><button className="primary" disabled={busy||!!invalid||!t.title.trim()}>{busy?'Menyimpan…':exists?'Simpan perubahan':'Buat tugas'}</button></div></div>}
 </form></Modal>
}
