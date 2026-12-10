#!/usr/bin/env node
/**
 * Uploads the 120 demonstration files to the private `course-materials` bucket
 * and inserts their metadata rows into `public.materials`.
 *
 * Order matters for consistency: the file is uploaded FIRST and the metadata row
 * is inserted only afterwards, so no row ever points at a missing object.
 * If the insert fails, the uploaded object is removed again.
 *
 * Safe to re-run: materials that already exist are skipped, and existing storage
 * objects are never overwritten (upsert is disabled).
 *
 * Authentication: signs in as the professor demo account using the public
 * publishable key. No service-role key is needed or used. Provide the password at
 * run time (it is never stored in this repository):
 *
 *   SEED_PROFESSOR_PASSWORD='...' npm run seed:storage
 *
 * Requires `schema.sql` and `seed.sql` to have been executed first.
 */
import { createClient } from '@supabase/supabase-js'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const BUCKET = 'course-materials'
const COURSE_ID = 'c0000000-0000-4000-8000-000000000301'
const CURRENT_WEEK = 14
const QUERY_PAGE_SIZE = 1000
const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const assetsDir = path.join(scriptDir, '..', 'supabase', 'seed-assets')

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
const email = process.env.SEED_PROFESSOR_EMAIL || 'professor@example.com'
const password = process.env.SEED_PROFESSOR_PASSWORD

function fail(message) {
  console.error(`\nError: ${message}\n`)
  process.exit(1)
}

if (!url || !key) fail('VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY must be set in .env')
if (!password) fail("Set SEED_PROFESSOR_PASSWORD, e.g.  SEED_PROFESSOR_PASSWORD='...' npm run seed:storage")

const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })

/** Same sanitising rule as the web app so paths are always storage-safe. */
function toStorageFileName(name) {
  return name.normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '-').replace(/[^A-Za-z0-9._-]/g, '_')
}

const { data: authData, error: signInError } = await supabase.auth.signInWithPassword({ email, password })
if (signInError) fail(`Could not sign in as ${email}: ${signInError.message}`)
console.log(`Signed in as ${authData.user.email}`)

const manifest = JSON.parse(await readFile(path.join(assetsDir, 'manifest.json'), 'utf8'))
if (!Array.isArray(manifest) || manifest.length !== 120) {
  fail(`Expected 120 sample materials in manifest.json, found ${manifest?.length ?? 0}.`)
}

async function fetchAllRows(queryForPage) {
  const rows = []
  let offset = 0
  let totalCount = null
  while (totalCount === null || offset < totalCount) {
    const { data, error, count } = await queryForPage(offset, offset + QUERY_PAGE_SIZE - 1)
    if (error) throw error
    totalCount = count ?? offset + data.length
    rows.push(...data)
    if (!data.length) break
    offset += data.length
  }
  return rows
}

// Confirm the course and modules exist (seed.sql must have run) and the professor is a member.
let modules
try {
  modules = await fetchAllRows((start, end) =>
    supabase.from('modules').select('id', { count: 'exact' }).eq('course_id', COURSE_ID).range(start, end),
  )
} catch (error) {
  fail(`Could not read modules: ${error.message}`)
}
if (!modules || modules.length < 15) {
  fail(`Found ${modules?.length ?? 0} modules for CS301 but expected 15. Run supabase/schema.sql and supabase/seed.sql first.`)
}

let existingRows
try {
  existingRows = await fetchAllRows((start, end) =>
    supabase.from('materials').select('id', { count: 'exact' }).eq('course_id', COURSE_ID).range(start, end),
  )
} catch (error) {
  fail(`Could not read existing materials: ${error.message}`)
}
const existingIds = new Set(existingRows.map((row) => row.id))

let uploaded = 0
let skipped = 0
const failures = []
const DAY_MS = 24 * 60 * 60 * 1000

for (const item of manifest) {
  if (existingIds.has(item.id)) {
    skipped += 1
    continue
  }

  const storagePath = `${COURSE_ID}/${item.module_id}/${item.id}/${toStorageFileName(item.file_name)}`
  const fileBytes = await readFile(path.join(assetsDir, 'files', item.file_name))

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(storagePath, fileBytes, { contentType: item.mime_type, upsert: false })
  // "already exists" means an earlier run uploaded the file but did not insert the row: continue.
  const alreadyUploaded = uploadError && /already exists|Duplicate/i.test(uploadError.message)
  if (uploadError && !alreadyUploaded) {
    failures.push(`${item.file_name}: upload failed (${uploadError.message})`)
    continue
  }

  // Spread upload dates across the semester so only the current week shows as "New".
  const weeksAgo = CURRENT_WEEK - item.week
  const createdAt = new Date(Date.now() - weeksAgo * 7 * DAY_MS - (item.id.slice(-2) * 60 * 60 * 1000)).toISOString()

  const { error: insertError } = await supabase.from('materials').insert({
    id: item.id,
    course_id: COURSE_ID,
    module_id: item.module_id,
    file_name: item.file_name,
    file_type: item.file_type,
    mime_type: item.mime_type,
    size_bytes: item.size_bytes,
    storage_path: storagePath,
    is_demo: true,
    uploaded_by: authData.user.id,
    created_at: createdAt,
  })

  if (insertError) {
    // Keep database and storage consistent: remove the object we just uploaded.
    if (!alreadyUploaded) await supabase.storage.from(BUCKET).remove([storagePath])
    failures.push(`${item.file_name}: metadata insert failed (${insertError.message})`)
    continue
  }

  uploaded += 1
  if (uploaded % 10 === 0) console.log(`  ${uploaded} files uploaded...`)
}

console.log(`\nDone. Uploaded ${uploaded}, skipped ${skipped} that already existed, ${failures.length} failed.`)
if (failures.length) {
  console.error('\nFailures:\n - ' + failures.join('\n - '))
  process.exit(1)
}
