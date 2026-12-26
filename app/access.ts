// Only called from server routes. Sites verifies visitors and supplies their identity.
// Bind the verified owner once, never grant ownership to the first visitor.
export async function workspaceAccess(env: Cloudflare.Env, request: Request) {
  const user = request.headers.get('oai-authenticated-user-id')?.trim()
  if (!user) return null

  const readOwner = () => env.DB.prepare(
    'SELECT user_id FROM workspace_owner WHERE singleton = 1'
  ).first<{user_id: string}>()
  let owner = await readOwner()
  if (!owner) {
    const expected = env.HARMONY_OWNER_EMAIL?.trim().toLowerCase()
    const email = request.headers.get('oai-authenticated-user-email')?.trim().toLowerCase()
    if (expected && email === expected) {
      await env.DB.prepare(
        'INSERT OR IGNORE INTO workspace_owner(singleton,user_id) VALUES (1,?)'
      ).bind(user).run()
      // Re-read the winning row in case two requests initialized concurrently.
      owner = await readOwner()
    }
  }
  return {user, canManageProjects: owner?.user_id === user}
}

export function privateResponse(data: unknown, status = 200) {
  return Response.json(data, {status, headers: {'Cache-Control': 'private, no-store'}})
}
