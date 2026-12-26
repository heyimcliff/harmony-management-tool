import { Columns3, FolderOpen, LockKeyhole, Monitor, Plus, Users } from 'lucide-react'
import type { Project } from './model'
import { Landscape } from './landscape'

export const teamBoard = { key: 'IKTB', name: 'IK-TB Dashboard' }

type DirectoryProps = {
  projects: Project[]
  guest: boolean
  choose: (key: string) => void
  create?: () => void
}

export function ProjectDirectory({ projects, guest, choose, create }: DirectoryProps) {
  function entry(item: Pick<Project, 'key' | 'name'>, shared = false) {
    const Icon = shared ? Users : guest ? Monitor : LockKeyhole
    return (
      <button key={item.key} className="projectEntry" onClick={() => choose(shared ? '@team' : item.key)}>
        <span className="entryIcon"><Icon size={23} /></span>
        <span className="entryTitle">
          <strong>{item.name}</strong>
          <span>{item.key} · {shared ? 'Team board' : guest ? 'This browser only' : 'Only you'}</span>
        </span>
        <span className="entryAction"><Columns3 size={17} /> Open board</span>
      </button>
    )
  }

  return (
    <div className="directory">
      <section className="hero">
        <Landscape />
        <div className="eyebrow"><FolderOpen size={17} /> {guest ? 'This browser' : 'Workspace'}</div>
        <h1>Projects</h1>
        <p>Choose a project to open its board.</p>
      </section>
      {!guest && <section className="directoryGroup">
        <h2>Shared projects</h2>
        {entry(teamBoard, true)}
      </section>}
      {create && <section className="directoryGroup">
        <h2>{guest ? 'Local projects' : 'Private projects'}</h2>
        {projects.map(item => entry(item))}
        {!projects.length && (
          <button className="emptyProject" onClick={create}>
            <Plus size={18} /> {guest ? 'Create a local project' : 'Create a private project'}
          </button>
        )}
      </section>}
    </div>
  )
}
