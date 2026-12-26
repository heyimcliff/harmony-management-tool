"use client"
import {useState,useRef,useEffect} from 'react'
import {Copy,Check,Link2,X,Ban,ChevronDown} from 'lucide-react'
import {code,type Project,type Task} from './model'

export function CopyId({id}:{id:string}){
 const [result,set]=useState('')
 useEffect(()=>{if(!result)return;const timer=setTimeout(()=>set(''),2200);return()=>clearTimeout(timer)},[result])
 return <button type="button" className="copyId" aria-label={'Copy task ID '+id} title={result||'Copy task ID'} onClick={async e=>{
  e.stopPropagation()
  const container=e.currentTarget.closest('dialog')||document.body
  try{await navigator.clipboard.writeText(id);set('Copied')}
  catch{
   const field=document.createElement('textarea')
   field.value=id;field.style.cssText='position:fixed;left:-3000px;top:0';container.appendChild(field)
   try{field.select();set(document.execCommand('copy')?'Copied':'Copy unavailable')}catch{set('Copy unavailable')}finally{field.remove()}
  }
 }}>{result==='Copied'?<Check size={15}/>:<Copy size={14}/>}
 {result&&<span role="status">{result}</span>}</button>
}

type Props={p:Project,t:Task,change:(v:Partial<Task>)=>void}
export function BlockerField({p,t,change}:Props){
 const [opened,open]=useState(false),[index,highlight]=useState(-1)
 const field=useRef<HTMLInputElement>(null)
 const linked=p.tasks.find(x=>x.id===t.blockedBy?.taskId)
 const value=t.blockedBy?.reason||'',q=value.trim().toLowerCase()
 const options=linked||!q?[]:p.tasks.filter(x=>x.id!==t.id&&(code(p,x).toLowerCase().includes(q)||x.title.toLowerCase().includes(q)))
 const shown=opened&&options.length>0
 function choose(x:Task){
  change({blockedBy:{taskId:x.id}})
  highlight(-1);open(false)
  field.current?.focus()
 }
 function move(i:number){
  highlight(i);document.getElementById('match-'+i)?.scrollIntoView({block:'nearest'})
 }
 return <div className="blockField">
 <label htmlFor="blockingTask"><Ban size={15}/>Blocked by</label>
 {linked&&<div className="linkedBlock">
 <details key={linked.id}>
 <summary><Link2 size={15}/><b>{code(p,linked)}</b><span>{linked.title}</span><ChevronDown size={15}/></summary>
 <div className="linkedInfo"><b>{linked.status} · {linked.person||'Unassigned'}</b><p>{linked.description||'No description yet.'}</p></div>
 </details>
 <button type="button" aria-label="Unlink task" title="Unlink task" onClick={()=>{change({blockedBy:{reason:value}});field.current?.focus()}}><X size={17}/></button>
 </div>}
 <div className="suggest">
 <input id="blockingTask" ref={field} type="text" role="combobox" aria-autocomplete="list" aria-expanded={shown} aria-controls={shown?'blockingOptions':undefined} aria-activedescendant={shown&&index>=0?'match-'+index:undefined}
 autoComplete="off" maxLength={600} value={value} placeholder={linked?'Add context (optional)':'Type a task ID, title or reason…'}
 onChange={e=>{change({blockedBy:{taskId:linked?.id,reason:e.target.value}});highlight(-1);open(true)}}
 onFocus={()=>open(true)} onBlur={()=>{open(false);highlight(-1)}}
 onKeyDown={e=>{
  if(!options.length)return
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault();open(true)
   move(e.key==='ArrowDown'?(index+1)%options.length:index<=0?options.length-1:index-1)
  }else if(shown&&e.key==='Enter'){
   e.preventDefault();if(options[index])choose(options[index]);else open(false)
  }else if(shown&&e.key==='Escape'){e.preventDefault();e.stopPropagation();open(false);highlight(-1)}
 }}/>
 {shown&&<div id="blockingOptions" role="listbox" aria-label="Matching tasks">
 {options.map((x,i)=><div key={x.id} id={'match-'+i} role="option" aria-selected={index===i}
 onMouseDown={e=>e.preventDefault()} onClick={()=>choose(x)}>
 <b>{code(p,x)}</b><span>{x.title}<small>{x.status}</small></span>
 </div>)}</div>}
 </div>
 <small>{linked?'Expand the linked task to read its details.':'Choose a task to link it, or leave a written reason.'}</small>
 </div>
}
