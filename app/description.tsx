"use client"
import {useState} from 'react'
import {Pencil,BookOpen,ListPlus} from 'lucide-react'

const headings=['Ruang lingkup','Contoh kasus','Hasil yang diharapkan']
const template=['Jelaskan siapa yang membutuhkan perubahan ini dan masalah yang ingin diselesaikan.',headings[0],'1. \n2. ',headings[1],'Tuliskan kondisi awal, tindakan dan hasil yang seharusnya terlihat.',headings[2],'Sebutkan hasil kerja dan cara memeriksanya.'].join('\n\n')
export function Description({text,update}:{text:string,update:(value:string)=>void}){
 const [editing,edit]=useState(!text.trim())
 const show=editing||!text.trim()
 return <section className="brief" aria-labelledby="brief-heading">
 <div className="row"><h3 id="brief-heading">Deskripsi dan ruang lingkup</h3>
 {text.trim()?<button type="button" onClick={()=>edit(!show)}>{show?<><BookOpen size={15}/>Pratinjau</>:<><Pencil size={14}/>Edit deskripsi</>}</button>:<button type="button" onClick={()=>{update(template);edit(true)}}><ListPlus size={16}/>Pakai kerangka</button>}
 </div>
 {show?<textarea aria-label="Deskripsi dan ruang lingkup" rows={text.length>250?12:4} maxLength={4000} value={text} placeholder="Jelaskan kebutuhan, pekerjaan yang termasuk, contoh kasus, dan hasil yang diharapkan." onChange={e=>update(e.target.value)}/>:
 <div className="briefText">{text.split(/\n{2,}/).map((part,i)=>{
  if(headings.includes(part.trim()))return <h4 key={i}>{part.trim()}</h4>
  const lines=part.split('\n')
  if(lines.every((line,n)=>line.startsWith((n+1)+'. ')))return <ol key={i}>{lines.map((line,n)=><li key={n}>{line.slice(line.indexOf(' ')+1)}</li>)}</ol>
  return <p key={i}>{part}</p>
 })}</div>}
 </section>
}
