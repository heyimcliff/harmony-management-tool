import {env} from 'cloudflare:workers'
import {privateResponse, workspaceAccess} from '../../access'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const access = await workspaceAccess(env, request)
  if (!access) return privateResponse({}, 401)
  return privateResponse({canManageProjects: access.canManageProjects})
}
