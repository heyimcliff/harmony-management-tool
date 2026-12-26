import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { workspaceAccess } from '../app/access.ts'

function fixture(t) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  db.exec(readFileSync(new URL('../drizzle/0002_workspace_owner.sql', import.meta.url), 'utf8'))
  // Adapt the two D1 statements to a fresh SQLite database for each test.
  const env = {
    HARMONY_OWNER_EMAIL: 'owner@example.test',
    DB: {
      prepare(query) {
        const statement = db.prepare(query)
        return {
          first: async () => statement.get(),
          bind: user => ({ run: async () => statement.run(user) }),
        }
      },
    },
  }
  const access = (id, email) => {
    const headers = new Headers()
    if (id) headers.set('oai-authenticated-user-id', id)
    if (email) headers.set('oai-authenticated-user-email', email)
    return workspaceAccess(env, new Request('https://example.test/', { headers }))
  }
  return { env, access }
}

test('anonymous and invited visitors cannot claim an uninitialized workspace', async t => {
  const { access, env } = fixture(t)
  assert.equal(await access(null, env.HARMONY_OWNER_EMAIL), null)
  assert.equal((await access('guest', 'member@example.test')).canManageProjects, false)
  assert.equal((await access('guest')).canManageProjects, false)
  assert.equal((await access('owner', 'OWNER@example.test')).canManageProjects, true)
  assert.equal((await access('guest', env.HARMONY_OWNER_EMAIL)).canManageProjects, false)
  assert.equal((await access('owner')).canManageProjects, true)
})

test('missing configuration does not grant project management', async t => {
  const { access, env } = fixture(t)
  delete env.HARMONY_OWNER_EMAIL
  assert.equal((await access('guest')).canManageProjects, false)
  assert.equal((await access('guest', 'someone@example.test')).canManageProjects, false)
})

test('concurrent initialization can only bind one stable user ID', async t => {
  const { access, env } = fixture(t)
  const outcomes = await Promise.all(['a','b'].map(id => access(id, env.HARMONY_OWNER_EMAIL)))
  assert.equal(outcomes.filter(result => result.canManageProjects).length, 1)
})
