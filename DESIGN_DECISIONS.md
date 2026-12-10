# Design decisions

These explain the reasoning behind the main interface choices. They are design rationale, not user-test findings. Sourced competitor desk research and its limitations are recorded in [research/README.md](research/README.md); no comparative usability testing or common competitor problem has been established.

## Context: week 14, not week 1

An empty course looks tidy; a real one has 15 modules and 120 files. Layouts were judged against the full dataset: collapsed modules, search before browsing, compact rows, and the current week opened by default.

## Course dashboards and enrollment

- **My Courses is the first navigation destination.** Course selection and administration are separate from course content, so joining or creating a class does not replace Modules and Announcements.
- **The professor dashboard is a compact course list, not an analytics dashboard.** Each row keeps course identity, actual student/module counts, enrollment-code actions, and management controls together so routine tasks are one step away.
- **The student join path starts with a professor-shared code; discovery is optional.** Search exposes basic details only for courses whose professor enabled discovery, and never returns enrollment codes. Discovery is not authorization.
- **Membership is granted by a database RPC, not a client insert.** The server checks the trusted database role, exact code, archive state, duplicate membership and repeated invalid attempts before granting access. Role assignments remain administrator-managed.
- **The selected course scopes page data and Realtime subscriptions.** Switching the selector refreshes modules, announcements and unread counts and resubscribes to course-specific events, preventing updates from one course appearing in another.
- **No course-count cap is introduced.** Supabase result loading pages through the configured REST row limit, including limits as low as 25; the storage seeder uses the same approach to find existing sample files.

## Visual language

- **Light theme only, navy `#173B57`, off-white page (`#F5F6F8`) with white content surfaces and 1 px grey borders.** Navy on white has strong contrast and reads as institutional.
- **4 px radius, no shadows on content, no gradients, glass or glow.** Structure comes from borders and spacing, which keeps long lists calm.
- **Inter**, 14 px body in dense lists, 16 px for inputs on phones (avoids iOS zoom-on-focus).
- **Status is never colour alone.** Draft = dashed border + "Draft" label + dotted-circle icon; Published = check icon + label; Unread = dot + "Unread" label + bold title; New = "New" label. Errors and successes carry an icon and a text prefix for screen readers.
- Motion is limited to a spinner, the chevron state, and a pulsing indeterminate bar.

## Navigation and layout

- **Left sidebar (desktop):** brand, course information and selector, My Courses, Modules, Announcements, user and log out. Course administration remains easy to find without hiding the two core content areas.
- **Bottom bar (mobile):** My Courses, Modules, Announcements, Account. Placed in thumb reach; the Account sheet holds course info, switch account, log out and demonstration mode.
- **Course info distinguishes simulated from actual counts.** The DBMS course's 200-student assignment scenario is labeled as a demonstration figure, separately from real authenticated enrollments. It is never used as an email recipient count; notification emails go only to actual enrolled student accounts. Newly created courses use actual enrollment counts.

## Modules

- **Search is the first control** on the student page. The brief's scenario is finding one reading on a phone 20 minutes before class; browsing 14 modules is the slower path.
- **Search results are individual files with their week and module** shown above the file details, with a "Go to module" link. A bare file name such as "Worksheet.docx" is ambiguous across 15 modules.
- **File names wrap fully** and are never truncated, because many names differ only at the end.
- **"Recently added" and "New"** (last 7 days) answer "what changed since I last looked". A "Current week" badge and a "Go to week 14" button give a one-tap route to the likely target.
- **Newest week first**, since in week 14 the recent weeks matter most.
- **Professor view uses the same list structure** so the two perspectives feel like one product; management actions sit directly on each module and file, rather than in a separate admin screen. Draft modules have an amber left edge, dashed badge and the words "Hidden from students".
- **Destructive actions** use a confirmation dialog that names what will be deleted and how many files are affected. If the action fails the dialog stays open with the error.
- **Uploads:** progress is shown only when the browser can measure it; otherwise an indeterminate bar and the words "progress cannot be measured". Failed uploads stay in the list with the reason and a Retry button, and the same file cannot be queued twice at once.
- **Professor module actions are intentionally asymmetric.** Upload and Publish are visible beside the module; Edit, Delete and Unpublish are grouped in an accessible secondary menu to keep the frequent upload path short.

## Announcements

- **Publishing is a deliberate, three-state flow** (confirm, in progress, result). The confirmation shows the actual enrolled student account count. A successful publish sends an individual email to each enrolled student's account address; the result reports delivery counts and allows failed recipients to be retried without re-emailing successful recipients. The simulated 200-student figure is never presented as actual email delivery.
- **Failure preserves input.** Content stays in the form and in the dialog; the button becomes "Try again".
- **Preview before publishing** shows exactly the student-facing layout.
- **Students are never interrupted:** no modal pop-ups. Unread items are marked with a left bar, label and bold title, with a count in the navigation. Opening an announcement marks it read; it can be marked unread again.
- **Linked modules** open the Modules page at that module, expanded.
- **Email delivery** uses a server-side SMTP transport. Publishing a module, publishing an announcement, or adding a PDF to an already-published module emails only currently enrolled students. Draft modules are never emailed; the teacher's name and course details appear in the message. SMTP credentials remain server-side.
- **Email links carry the course ID** so a student enrolled in multiple subjects lands in the correct course and module rather than whichever course was selected last.

## Publish and announce

The publish dialog offers an optional checkbox, **Announce these materials to students**, with a title and message prefilled from the module that can be edited in place. The module and announcement are written by one database function in one transaction, so students never see a published module without its announcement, or an announcement pointing at an unpublished module. This is a potential extra-credit workflow convenience; no claim is made about other platforms. The available desk research and remaining comparison work are recorded in [research/README.md](research/README.md).

## Real-time updates

Updates arrive silently and a **small notice** (bottom-right on desktop, above the bottom bar on mobile) says what changed with a "View" link. It does not take focus, cover course content, or require dismissal. Lists refresh in place, keeping expanded modules and search state, so a student reading a file list is not disturbed.

## Accessibility

Semantic landmarks and headings, a skip link, labelled form controls, visible 2 px focus outlines, keyboard-operable dialogs (focus moves in, Tab is trapped, Escape closes, focus returns), `aria-expanded` on collapsibles, `aria-pressed` on filter chips, `role="status"`/`"alert"` for feedback, and 44 px minimum touch targets on phones.

## Trade-offs

- Read status is set when an announcement is opened, which can mark something read that was only skimmed. A visible "Mark as unread" balances this.
- Realtime cannot notify students of an unpublish (their RLS hides the row); the refresh on tab focus covers the common case.
- Inline PDF preview is unreliable on some phones, so Download and Open in new tab are always shown.
