"use client"
import {descriptionLimit} from './model'
import {useState} from 'react'
import {Pencil,BookOpen,ListPlus} from 'lucide-react'

const headings=['Scope','Example','Expected outcome']
const template=['Who needs this change and why?',headings[0],'1. Describe the work.\n2. Identify the inputs and expected behavior.',headings[1],'Give a starting condition, an action and the expected result.',headings[2],'Explain how to verify the result and what evidence, review or handoff completes the work.'].join('\n\n')
export function Description({text,update}:{text:string,update:(value:string)=>void}){
 const [editing,edit]=useState(!text.trim())
 const show=editing||!text.trim()
 return <section className="brief" aria-labelledby="brief-heading">
 <div className="row"><h3 id="brief-heading">Description</h3>
 {text.trim()?<button type="button" onClick={()=>edit(!show)}>{show?<><BookOpen size={15}/>Preview</>:<><Pencil size={14}/>Edit description</>}</button>:<button type="button" onClick={()=>{update(template);edit(true)}}><ListPlus size={16}/>Use template</button>}
 </div>
 {show?<textarea aria-label="Description" rows={text.length>250?12:4} maxLength={descriptionLimit} value={text} placeholder="Explain the goal, scope, example, acceptance criteria and how to verify completion." onChange={e=>update(e.target.value)}/>:
 <div className="briefText">{text.split(/\n{2,}/).map((part,i)=>{
  if(headings.includes(part.trim()))return <h4 key={i}>{part.trim()}</h4>
  const lines=part.split('\n')
  if(lines.every((line,n)=>line.startsWith((n+1)+'. ')))return <ol key={i}>{lines.map((line,n)=><li key={n}>{line.slice(line.indexOf(' ')+1)}</li>)}</ol>
  return <p key={i}>{part}</p>
 })}</div>}
 </section>
}
