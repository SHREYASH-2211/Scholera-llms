# Scholera

A university Learning Management System prototype for the **Modules** and **Announcements** pages, with Professor and Student perspectives. Built for a UI/UX Design Intern take-home assignment.

Sample course: **Database Management Systems (CS301)**, week 14 of 15, 15 modules, 120 downloadable materials.

**Stack:** React 19 + Vite, JavaScript, Tailwind CSS 3, Lucide React, React Router, Supabase (PostgreSQL, Auth, Storage, Realtime), Vercel. There is no custom backend; every permission is enforced by Row Level Security in the database.

---

## 1. Installation

Requires Node.js 20 or newer.

```bash
npm install
cp .env.example .env      # fill in Supabase and server-only SMTP settings (section 2)
npm run dev               # http://localhost:5173
npm run build             # production build into dist/
```

## 2. Environment variables

`.env` (never committed; it is in `.gitignore`):

```
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Find both in Supabase: **Project Settings → API Keys / Data API**. Only the URL and the **publishable** key belong in the frontend. The publishable key is designed to be public because Row Level Security decides what it can do. Never prefix server secrets with `VITE_`, commit them, or put them in browser code.

Course emails use Nodemailer on the server and your SMTP account. Add these server-only values to local `.env` and Vercel Environment Variables:

```
SUPABASE_SERVICE_ROLE_KEY=             # Supabase secret/service-role key; server only
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
SMTP_FROM=Scholera <notifications@your-verified-domain.edu>
APP_URL=https://your-deployed-app.example
```

Use an SMTP provider and a sender address/domain it has verified. Student recipients come from the real email addresses on enrolled students' Scholera profiles; each student receives an individual email. Do not send secrets or real student addresses through the browser or commit them. Local Vite development also serves the notification endpoint from the server-side middleware in `vite.config.js`.

## 3. Supabase setup: exact steps

Prerequisites: a Supabase project and a private bucket named `course-materials`. The SQL creates or configures this private bucket with a 20 MB limit. Authentication users and their database-assigned roles are managed in Supabase; the two demonstration accounts are optional.

Run the SQL files in **Supabase Dashboard → SQL Editor → New query**, pasting each file's full contents and pressing **Run**, in this order:

| Order | File | What it does |
|---|---|---|
| 1 | `supabase/schema.sql` | Tables, constraints, indexes, role mapping, RLS policies, Storage policies, `publish_module` function |
| 2 | `supabase/seed.sql` | CS301 and the empty demo course, memberships, 15 modules (week 15 = draft), 6 announcements, 2 read receipts |
| 3 | `supabase/multi_course.sql` | Adds course ownership, private enrollment codes, discovery, archival, enrollment RPCs, rate limiting and course-level access rules |
| 4 | `supabase/realtime.sql` | Adds tables to the `supabase_realtime` publication |
| 5 | `supabase/email_notifications.sql` | Adds private, idempotent email-delivery status records (no recipient email addresses are copied into this table) |

These scripts are safe to re-run: they use idempotent DDL, conflict-safe demo seed rows and fixed IDs, so they do not overwrite user-created content. Re-running `schema.sql` after course archival is also safe: its access policies continue to deny students archived course content, including stored files.

If the earlier schema, seed, multi-course and realtime scripts were already applied, apply **only** `email_notifications.sql` in the SQL Editor. Apply the files in the listed order on a fresh project so the migration can backfill owners and generate codes for the existing demo courses before adding email delivery state.

Expected result of step 1: "Success. No rows returned." If you see an error mentioning `storage.buckets`, confirm the `course-materials` bucket exists (Storage → New bucket → name `course-materials`, **Public bucket off**).

### Sample files (120 real files)

`seed.sql` deliberately does **not** insert material rows, because each row needs a real file in Storage. The files are already generated in `supabase/seed-assets/files/` and described in `supabase/seed-assets/manifest.json`. Upload them with:

```bash
SEED_PROFESSOR_PASSWORD='<professor account password>' npm run seed:storage
```

The script signs in as the professor with the publishable key (no secret key needed), then for each file **uploads it first and inserts the metadata row second**. If the insert fails, it deletes the uploaded object again. Re-running skips files that already exist and never overwrites objects. It paginates through existing rows, including when PostgREST `max_rows` is configured as 25. Expected first-run output: `Done. Uploaded 120, skipped 0 that already existed, 0 failed.`

To regenerate the sample files (optional; needs `python-docx python-pptx reportlab matplotlib pillow` and `ffmpeg`): `python3 scripts/generate_seed_assets.py`.

The Vite production build copies files from `public/` and bundled imports. `supabase/seed-assets/` is neither imported by the app nor copied into `dist/`; it remains available to the explicit storage seeding workflow.

### Authentication setup

- Roles are **not** selected in the UI. `public.role_assignments` is database-admin-only (RLS enabled, no client policies or privileges); a trigger creates `profiles` from this trusted mapping. The app reads `profiles.role` after sign-in. Users cannot edit their own role.
- For a real email test, provision student accounts with real inboxes that you control; the `example.com` demo addresses are placeholders, not deliverable test recipients.
- To add an account, first add its trusted role assignment in **Supabase SQL Editor** (substitute real values):

  ```sql
  insert into public.role_assignments (email, role, display_name)
  values ('new.professor@university.edu', 'professor', 'Professor Name');
  ```

  Then create the account in **Authentication → Users** using that exact email. The database trigger creates its profile. For an Auth user that already exists, backfill it with:

  ```sql
  insert into public.profiles (id, email, full_name, role)
  select u.id, u.email, ra.display_name, ra.role
  from auth.users u
  join public.role_assignments ra on lower(ra.email) = lower(u.email)
  where lower(u.email) = lower('new.professor@university.edu')
  on conflict (id) do update
    set email = excluded.email, full_name = excluded.full_name, role = excluded.role;
  ```

  Professors create and own courses from **My Courses**. To authorize another professor to manage a specific existing course, an administrator may add that professor as a course manager directly in SQL (substitute the actual course UUID and assigned email):

  ```sql
  insert into public.course_members (course_id, user_id, member_role)
  select 'COURSE-UUID'::uuid, p.id, 'professor'
  from public.profiles p
  where lower(p.email) = lower('manager@university.edu')
  on conflict (course_id, user_id) do nothing;
  ```

  Students enter the current enrollment code in **My Courses**; client-side membership insertion is denied. There is no public registration in Scholera. Disable **Allow new users to sign up** in Authentication → Sign In / Providers if accounts should only be provisioned by administrators. Passwords are never stored in source.

### Storage policies (in `schema.sql`)

Objects in the `course-materials` bucket use the path `<course_id>/<module_id>/<material_id>/<file name>`, so every path is unique and tied to a course, module and material. A database check constraint enforces this format.

| Operation | Allowed for |
|---|---|
| Upload (`insert`) | Professors of the course in the first path segment |
| Delete | Professors of the course |
| Read / create signed URL | Professors of the course; members of the course **only if the object belongs to a published module** |
| Update / overwrite | Nobody (no policy) |
| Anything for `anon` | Nobody |

The bucket is forced private, limited to 20 MB, and restricted to the supported MIME types. The app only hands out signed URLs that expire after 60 seconds (downloads) or 5 minutes (previews).

## 4. Real-time updates

`supabase/realtime.sql` publishes `modules`, `materials`, `announcements` and `read_receipts`. The app (`src/hooks/useRealtimeCourse.js`) subscribes with the signed-in user's session, so **Supabase evaluates that user's RLS policies**: a student receives events only for rows they may read, never drafts.

- A professor publishes an announcement → the student's Announcements list and unread count update without a refresh, and a small notice appears with a "View" link.
- A professor publishes a module, or uploads to a published module → the student's Modules page refreshes and shows a notice.
- Events are batched (800 ms), so ten uploads give one refresh and one notice.
- The subscription is removed when the user signs out, changes role, or the shell unmounts.
- Notices are `aria-live="polite"`, never take focus, and auto-dismiss.

Limitations of Realtime, handled as far as possible:
- When a professor **unpublishes** a module, the row becomes invisible to students and RLS sends them no event. Their page refreshes when the tab next becomes visible, or on the next event.
- Realtime `DELETE` events are not RLS-filtered by Supabase. The app only uses events as a trigger to refetch, so no deleted row content is shown.

## 5. Workflows

**Professor** (`professor@example.com`)
1. *My Courses:* Create a course, edit its details, copy or regenerate its enrollment code, view enrolled students, and archive it. Set course discovery on only when students should be able to find its basic details; search never returns enrollment codes.
2. *Modules:* New module (starts as draft) → Upload files (multiple, choose or drag) → Publish. Tick **Announce these materials to students** in the publish dialog to also create a linked announcement; both are written by one database function in one transaction.
3. Edit, delete (with confirmation), expand/collapse all, search every material (including drafts), filter by type, download, remove files.
4. *Announcements:* New announcement → Save draft → Preview → Publish… → confirmation with the actual enrolled account count → publishing and email delivery → success or per-recipient failure/retry. If publishing fails, the text is kept and Retry is offered.
5. Publishing a module emails the currently enrolled students. Uploading a PDF to an already published module emails them about the new file; uploads to drafts and non-PDF files do not send an email.

**Student** (`student@example.com`)
1. *My Courses:* discover courses that allow discovery, search by course name/code/professor, and join only with a valid code; or enter a code directly. Duplicate enrollment, archived courses and repeated invalid-code attempts are handled by the database.
2. *Modules:* search first (file names and module titles), compact file-type filters, three recently added files, **Go to week 14**, collapsible modules, Preview (PDF, images, video) and Download.
3. *Announcements:* All / Unread filter, search, mark read/unread (stored in `read_receipts`), **View materials · Week N** links directly to the associated published module. No pop-ups.

**Switching accounts:** sidebar (or **Account** on mobile) → *Switch account* or *Log out*.

**Demonstration mode:** sidebar → *Demonstration mode*. Simulates upload failures, publishing failures and a database connection failure. Failures are raised in the browser *before* any request is sent, so no cloud data changes.

## 6. Design decisions

See [DESIGN_DECISIONS.md](DESIGN_DECISIONS.md). In short: light theme only, navy `#173B57`, flat surfaces with 1 px grey borders and 4 px radius, Inter, dense but readable lists designed for week 14 (many modules, many files), status shown by icon and text as well as colour.

### Mobile design justification

The priority scenario is a student finding one reading on a phone 20 minutes before class. Therefore: the search field is the first control, text is 16 px (prevents iOS zoom), file names wrap fully instead of truncating and always show their week and module, touch targets are at least 44 px, the current week opens by default and has a one-tap shortcut, and the desktop sidebar becomes compact bottom navigation within thumb reach. Nothing scrolls horizontally. Professors can create courses, upload, publish and write announcements on a phone using the same components.

## 7. Intentional scope reductions

- No grading, attendance, chat, AI features, payments, push/SMS notifications, or public registration.
- The DBMS course's 200-student figure is a demonstration value stored in `courses.demo_enrollment_count`; it is not the recipient count. Email recipients are actual enrolled student accounts with email addresses. New courses use actual enrollment counts.
- No module reordering, no folders inside modules, no drag-to-reorder, no file versioning, no editing of a published announcement's text.
- No automated browser/integration test suite is included; verification is described below.

## 8. Known limitations

- Email requires a configured SMTP account and a provider-verified sender address. A successful SMTP submission is reported per actual enrolled student; push and SMS are not sent.
- Files are uploaded straight from the browser, so the 20 MB limit is the practical limit; there is no resumable upload.
- Upload progress is real for uploads (XMLHttpRequest events). If the browser reports no length, an indeterminate bar is shown instead of a percentage.
- Previewing PDFs inside the page is not reliable on every mobile browser; "Open in new tab" and "Download" are always offered. PPTX and DOCX have no preview.
- If deleting the stored object fails after the database row was removed, the object is orphaned. The app tells the professor; students can never reach it.
- Realtime unpublish behaviour: see section 4.
- The sample files are small, generated demonstration documents, labelled as such.

## 9. Simulated functionality

- The DBMS assignment's simulated class size of 200 (separate from actual enrolled accounts and email recipients).
- The *Demonstration mode* failure switches.
- Sample learning materials and announcements (labelled "Demo" / demonstration text).

Nothing else is mocked: authentication, data, files and real-time updates all use Supabase.

## 10. Vercel deployment

1. Push the project to GitHub.
2. In Vercel: **Add New → Project**, import the repository. Framework preset: **Vite** (build `npm run build`, output `dist`).
3. **Settings → Environment Variables:** add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for Production and Preview. Add `SUPABASE_SERVICE_ROLE_KEY`, all `SMTP_*` values and `APP_URL` as server-side variables (never with a `VITE_` prefix).
4. Deploy. `vercel.json` rewrites app routes to `index.html` so `/modules` and `/announcements` work on refresh; Vercel serves `/api/course-notifications` as a server function.
5. In Supabase: **Authentication → URL Configuration**, set the Site URL to your Vercel URL.

## 11. Verification performed

- `npm run build` succeeds. Vite reports a 600 kB minified JavaScript chunk warning; the build is functional, but further code-splitting is a possible performance improvement.
- `npm test` passes nine unit tests. The seed manifest and asset folder each contain 120 files, with no missing assets; `dist/` contains no sample documents.
- In an isolated local PostgreSQL test cluster, `schema.sql`, `seed.sql`, and `multi_course.sql` were applied; `multi_course.sql` was then re-run successfully. Test identities for two professors and two students verified owner/other-professor access, discoverable search output, successful and duplicate enrollment, invalid-code throttling, published-only module/material/announcement/Storage visibility, archived-course denial, and denied self-role/arbitrary-membership writes.
- **Hosted workflow check:** on [scholera-lms.vercel.app](https://scholera-lms.vercel.app), a professor in Networking (CNN023) observed upload progress and a simulated failure, retried a real sample PDF upload, and published a module and linked announcement. At 390 px, a student found and opened the reading, read the announcement, then refreshed to confirm persistence. The original hosted Retry/Publish checks used browser automation rather than ordinary taps.
- **Email delivery:** implementation uses the authenticated professor session, server-side course membership lookup and Nodemailer SMTP. Actual SMTP delivery has not been verified until the deployment is configured with a real SMTP account, verified sender and real enrolled student email addresses.
- **Local mobile interaction check:** after the toolbar and scroll-margin fix, ordinary clicks retried an upload successfully at 390 px and opened the Publish dialog at both 390 px and 768 px. This UI fix, the dashboard-feedback fix, and the archive-aware SQL change have **not** been deployed to Vercel.
- **Still unverified on the live project:** the full RLS regression matrix, Realtime delivery, and archive restrictions against the deployed Supabase database. The disposable workflow content created in CNN023 also remains published pending cleanup confirmation.

## 12. Post-setup test checklist

1. Provision two professor accounts and two student accounts using the role-assignment process above. Verify students cannot edit their profile role or insert `course_members` rows.
2. As each professor, create a course and verify the other professor cannot edit/archive it unless explicitly assigned as a manager. Edit details, copy and regenerate a code, inspect the student list, then archive a disposable test course.
3. As each student, join multiple courses using their codes. Verify invalid codes, rate limiting, archived courses, duplicate enrollment and leaving. Search by title, subject code and professor; confirm non-discoverable courses are absent and no enrollment code appears in results.
4. Switch between courses and confirm module, announcement, unread-count and Realtime updates stay scoped to the selected course. Attempt draft and cross-course reads via the authenticated client and verify RLS denies them.
5. Confirm the professor sees 15 modules and all 120 demo materials; students see the 14 published weeks and 112 materials (the eight week-15 files are intentionally hidden while that module is a draft). Rerun `seed:storage` and confirm it skips existing files.
6. Upload, preview and download a real file as a professor/student respectively. Verify Storage paths begin with the selected course UUID and a student cannot access a draft module object's URL.
7. Publish an announcement in one browser and verify only members of that course receive the Realtime update and unread count changes. Check draft, in-progress, failure/retry and success states; verify the DBMS figure of 200 remains labeled simulated while actual students are counted separately.
8. Configure SMTP with a verified sender and test delivery to a real test student. Confirm only enrolled students receive module/announcement emails, PDFs in published modules send one email, draft uploads do not, and failed deliveries can be retried without resending successful recipients.
9. Exercise an empty course, no search results, empty announcements and mobile layouts at 390 px, especially Student Modules search, filters, filenames and file actions.

## 13. AI use and research

AI assistance was used to inspect and extend the existing source, prepare the multi-course migration and client workflows, update documentation, and identify validation gaps. Competitor desk research cites official product documentation; one Moodle demo screenshot was captured and annotated. No Canvas/Blackboard hands-on observations, comparative usability sessions, or shared interaction problem are claimed. Remaining evidence collection is in [research/README.md](research/README.md).
