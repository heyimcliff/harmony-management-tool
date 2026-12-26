/// <reference types="@cloudflare/workers-types" />
declare namespace Cloudflare {
  interface Env {
    DB: D1Database
    HARMONY_OWNER_EMAIL?: string
  }
}
