# Competitor Research & Comparison (From My Point of View)

I compared **Canvas LMS**, **Moodle**, and **Blackboard Learn Ultra** against the **Scholera** prototype I built for university **Modules** and **Announcements**. My evidence comes from two Canvas instructor walkthrough captures ([Canvas 1](../screenshot/Canvas%201.png), [Canvas 2](../screenshot/Canvas%202.png)) and four captures from my actual college Moodle portal at Sardar Patel Institute of Technology ([Moodle login](../screenshot/Moodle.png), [Moodle home](../screenshot/Moodle%201.png), [Moodle My Courses](../screenshot/Moodle%202.png), [Moodle course view](../screenshot/Moodle%203.png)), alongside the earlier [Moodle 5.3 mobile capture](./moodle-5.3-course-390.png).

---

## 1. What I Observed in the Screenshots

### Canvas LMS ([Canvas 1.png](../screenshot/Canvas%201.png), [Canvas 2.png](../screenshot/Canvas%202.png))

![Canvas Dashboard showing Published and Unpublished Courses](../screenshot/Canvas%201.png)
*Figure 1: Canvas Dashboard (`Canvas 1.png`) splitting Published vs. Unpublished courses with card-level Publish buttons and a right-hand To Do sidebar.*

![Canvas Course Modules showing three-column navigation and Module 1](../screenshot/Canvas%202.png)
*Figure 2: Canvas Modules (`Canvas 2.png`) showing the global left rail, 17-item course menu, Module 1 checkmarks, and right-hand action sidebar.*

- **Dashboard (`Canvas 1.png`):** Canvas separates courses into **Published Courses** and **Unpublished Courses** (`Canvas - 101`, `Your Guided Course Template`), putting a direct **`Publish`** button on unpublished course cards. A global left icon rail (`Account`, `Dashboard`, `Courses`, `Calendar`, `Inbox`, `History`, `Commons`, `Help`) stays fixed on the left, while a right sidebar lists `To Do`, `Coming Up`, `Start a New Course`, and `View Grades`.
- **Course Modules (`Canvas 2.png`):** Inside `Canvas 101 > Modules`, Canvas uses a **three-column desktop layout**: the global icon rail, a 17-item course menu (`Home`, `Announcements`, `Assignments`, `Discussions`, `Grades`, `People`, `Pages`, `Files`, `Syllabus`, `Outcomes`, `Rubrics`, `Quizzes`, `Modules`, `BigBlueButton`, `Collaborations`, `Attendance`, `New Analytics`), the central module cards (`Module 1` with `Collapse All`, `View Progress`, `Publish All`, `+ Module`), and a right action rail (`Course Status: Unpublished / Publish`, `Import Existing Content`, `New Announcement`, `To Do`).
- **What works in Canvas:**
  - **Explicit publish state at every level:** Green checkmarks on modules and individual items, `Publish` / `Unpublished` pills, and crossed-eye icons on hidden navigation tabs make it immediately obvious to a professor what students can and cannot see before class.
  - **Bulk + granular controls in one place:** `Collapse All` and `Publish All` sit right beside `+ Module`, while each module row has a quick `+` button to add content without leaving the Modules screen.
- **What breaks down in Canvas:**
  - **Three competing navigation layers:** When a professor just wants to upload slides the night before class or a student wants one reading, they have to scan past a 17-link course menu on the left and an 8-button sidebar on the right.
  - **Split announcement workflow:** `Announcements` sits in the left course menu (and is hidden with an eye-slash in `Canvas 2.png`), while `New Announcement` sits in the far-right action rail of Modules—separating the act of publishing a module from telling students about it.

### Moodle — My College Portal at SPIT ([Moodle.png](../screenshot/Moodle.png) – [Moodle 3.png](../screenshot/Moodle%203.png))

![Moodle SPIT Login page with session timeout message](../screenshot/Moodle.png)
*Figure 3: SPIT Moodle login screen (`Moodle.png`) showing the centered university sign-in card and session-timeout alert.*

![Moodle SPIT Home page with left navigation tree, categories, and calendar](../screenshot/Moodle%201.png)
*Figure 4: SPIT Moodle Home (`Moodle 1.png`) showing the three-column layout with Main menu, deep Navigation course tree, Course categories, and Calendar.*

![Moodle SPIT My Courses card grid](../screenshot/Moodle%202.png)
*Figure 5: SPIT Moodle My Courses (`Moodle 2.png`) with decorative geometric card banners and course filter/sort controls.*

![Moodle SPIT DWM Lab course view showing General section and Announcements](../screenshot/Moodle%203.png)
*Figure 6: SPIT Moodle course page (`Moodle 3.png`) where the `General` block, `Announcements` forum, and `Opened/Closed` assignment cards occupy the above-the-fold view.*

![Moodle 5.3 mobile capture at 390px](./moodle-5.3-course-390.png)
*Figure 7: Moodle 5.3 mobile capture at 390 px (`moodle-5.3-course-390.png`) showing the collapsed course layout on phone width.*

- **Login & Home (`Moodle.png`, `Moodle 1.png`):** After signing into `moodle.spit.ac.in`, the home page greets me (`Hi, Shreyash!`) and splits into three columns: a `Main menu` (`Site news`) + deep `Navigation` tree on the left (listing all enrolled courses under `My courses`), a `Course categories` directory (`Computer Engineering (15)`, `MCA (4)`, `ABL (12)`, etc.) in the center, and a `Calendar` on the right.
- **My Courses (`Moodle 2.png`):** `my/courses.php` shows a `Course overview` card grid with `All`, `Search`, `Sort by last accessed`, and `Card` view filters. Each card dedicates nearly half its height to a decorative geometric banner pattern, showing only the course title (`Fourth yr -DWM LAB -Assign`, `HMI-CS306`, `BDA_PE_2025-26_EVEN`), professor name, an occasional completion percentage (`90% complete`), and a `⋮` menu.
- **Inside a Course (`Moodle 3.png`):** Opening `DWM Lab` reveals a permanent left `Navigation` tree containing both every course I have ever joined and 14 nested topic links (`General`, `DA3 DWM`, `DA1 EXP1`, `Topic 7`–`Topic 10`). In the main pane under `General`, `Announcements` is buried as just another large boxed forum item above massive `ISE DWM`, `ISE2 DWM PRACTICAL`, `DA1 ISE`, and `DA4 LAB ISE` assignment cards—each showing multi-line `Opened:` and `Closed:` timestamps.
- **What works in Moodle:**
  - **Collapsible topic sections (`General`, topics + `Collapse all`):** Grouping resources and activities under collapsible course sections keeps all semester material in one chronological outline, and `My courses` includes search and sort controls (`Sort by last accessed`).
- **What breaks down in Moodle (tied to student & professor tasks):**
  - **Students miss announcements and hunt across sections:** In `Moodle 3.png`, `Announcements` looks visually identical to an assignment card inside `General`—there is no unread badge, no unread filter, and no direct jump from an announcement to a specific week's files.
  - **Everything above the fold is administrative clutter:** On `DWM Lab`, the `General` block and oversized `Opened/Closed` assignment boxes push actual weekly lab handouts far down the page, while the left sidebar still lists 10+ unrelated courses and generic `Topic 7`–`Topic 10` placeholders.
  - **Wasted space on `My courses`:** Decorative geometric card banners take up half the viewport (`Moodle 2.png`) while telling me nothing about unread announcements or how many modules exist.

---

### Blackboard Learn Ultra

![Blackboard Ultra mobile and desktop course views from Ulster University](../screenshot/Blackboard.png)

*Figure 8. Ulster compares mobile and desktop course views. The mobile view puts the search icon beside Course Content and keeps Announcements in the course navigation. The desktop view shows the expandable content groups side by side with course staff and details.*

![Blackboard Ultra course tools and an expanded Week 1 module](../screenshot/BlackBoard1.png)

*Figure 9. The source annotations mark the Course tools and Course area. In the expanded Week 1 module, students can read the descriptions of Learn, Explore Further, and Investigate before opening a group. The Explore Further description mentions readings and resources.*

- **What works:** The mobile search shortcut gives students a direct route when they remember the title. The short descriptions in Week 1 help students choose a group when they are browsing by purpose.
- **Task-specific friction:** On the browsing route, a student who only remembers a topic may need to pick the correct week, then open a group such as Explore Further before seeing individual readings. The screen also offers search, so the screenshots establish a browsing trade-off rather than a search limitation.
- **Evidence:** Student-facing examples from the [Ulster University Blackboard Ultra course interface guide](https://ulster.atlassian.net/wiki/spaces/SBS/pages/2571501569/Blackboard+Ultra+course+interface), captured from the documentation. I did not test an authenticated Blackboard course.

---

## 2. How Scholera Compares with Canvas, Moodle, and Blackboard

| Area | Canvas (Observed) | Moodle at SPIT (Observed) | Scholera (What I Built) |
|---|---|---|---|
| **Navigation & chrome** | Global left rail + 17-item course menu + right action sidebar (3 columns). | Top header + persistent nested `Navigation` tree listing every course + right calendar/blocks. | **Single flat sidebar (3 routes: `My Courses`, `Modules`, `Announcements`)** on desktop and a 4-item bottom bar (`My Courses`, `Modules`, `Announcements`, `Account`) on mobile. |
| **Course dashboard (`My Courses`)** | Split Published/Unpublished cards + right-hand `To Do` & `Start a New Course`. | Decorative geometric pattern cards with only title, professor, and optional `% complete`. | **Compact horizontal course rows** with course code badge, term, real student & module counts (professor) or unread announcement count (student), enrollment code copy/rotate, edit, archive/unarchive, and delete. |
| **Finding a file before class (Week 14)** | Modules list all items inside expandable groups; `Files` is a separate tab in the 17-item menu. | Chronological sections from Week 1 downward (`General` + `Topic 7..10`); no file-type filter or cross-module file search in the course view. | **Search-first sticky toolbar** (`file name`, `topic`, or `week`), **file-type filter chips** (`PDF`, `Slides`, `Documents`, `Images`, `Video`), **newest week first**, current week expanded by default, **`Go to week N`** + **`Jump to week`** dropdown, and search results showing `Week N · Module Title` + `Go to module`. |
| **Uploading & publishing (Professor)** | Add item via `+` per module, toggle per-item/module checkmarks, then go to right rail to click `New Announcement`. | Turn editing on, upload into individual topic blocks, then separately post in the `Announcements` forum. | **Inline `Upload files` + drag-and-drop directly on any module card** with visible per-file upload progress, failure/retry states, and a single **"Publish and announce"** modal that publishes the module and creates + emails a linked announcement in one database transaction. |
| **Announcements** | Separate course menu tab; `New Announcement` in Modules sidebar; no inline link back to a week in the observed screens. | Forum activity card (`Site news` / `Announcements`) inside `General` with no unread badge or read/unread filter on the course page. | **First-class Announcements page** with `All / Unread` filter, search, `Mark all as read` / `Mark as unread`, live Realtime updates, **pre-publish audience summary + post-publish email delivery receipt** (with failed-recipient retry), and a **`View materials · Week N`** button that opens and expands the linked module directly. |
| **Visual language** | Multi-color course cards, mixed icon rails, floating Help badge. | Decorative geometric banners, session-timeout login card, mixed card heights, emojis in greeting (`👋`). | **Light-only navy (`#173B57`) and white institutional palette**, 1 px borders, flat surfaces, flat, matte styling without gradients or glow, wrapped (never truncated) filenames, and 44 px mobile touch targets. |

### Finding One Reading Before Class

A student with 20 minutes before class might remember the topic or file type without knowing which week contains the reading. The Canvas instructor capture shows items grouped under modules and a separate Files destination. The SPIT Moodle capture shows resources grouped under course sections. In the Blackboard Week 1 capture, an expanded module still contains nested groups such as Explore Further. [Blackboard Learn Ultra documentation](./README.md#blackboard-learn-ultra) describes course-content title search that can open a match directly, giving students a shortcut past folder browsing.

In Scholera, I put search at the top of Modules. It matches filenames, module topics, and week numbers across the course. Students can filter to PDFs, open a matching file directly, or use the current-week shortcut and Recently added list when they have less information. Each result shows its week and module, so students keep the context of the reading. A linked announcement also offers **View materials · Week N**, which opens and expands the relevant module. [Student Modules](../src/components/modules/StudentModulesView.jsx) · [Student Announcements](../src/components/announcements/StudentAnnouncementsView.jsx)

**Design decision:** A student should be able to find a reading without knowing where the professor filed it. This is a design rationale. The current screenshots and documentation leave the shared usability finding open. To verify it, try finding the same reading with partial information in all three products and record which search and browsing shortcuts are available.

**Potential extra credit:** Scholera lets the professor publish next week's module and post a linked announcement from the same dialog. This removes a separate composing and linking step. The Canvas screenshot shows a separate **New Announcement** action. The Blackboard captures show student navigation. They leave the equivalent professor workflow unverified, so the three-platform extra-credit comparison remains open. [Publish dialog](../src/components/modules/PublishModuleDialog.jsx) · [Evidence notes](./README.md#scholera-comparison)

### What I Intentionally Stole
1. **From Canvas:** Clear **Draft vs. Published** visibility right on each module row (`Draft` dashed badge + amber border + `Hidden from students` vs. `Published` check badge) and bulk `Expand all` / `Collapse all` controls.
2. **From Moodle:** Chronological collapsible weekly sections and course overview search/filtering on `My Courses`, stripped of the decorative card art and nested tree clutter.

### What I Deliberately Did Not Do
1. **No 17-item course sidebar or persistent cross-course tree:** Students opening Scholera 20 minutes before class should never have to fight 15 unused course tools or old semester courses in a sidebar.
2. **No buried announcement forum:** Announcements are never hidden as an activity link inside "Week 0 / General"—they have their own top-level destination with an unread count in the nav and direct links back to module materials.
3. **No truncated filenames or decorative card banners:** In Week 14 with 120 files, `W14-Database-Security-Quick-Reference-Sheet.pdf` needs to wrap completely so students can distinguish `Lecture-Notes.pdf` from `Quick-Reference-Sheet.pdf` on a phone.

---

## 3. What Is Left (Honest Gaps in My Research & Project)

### A. What Is Left in the Research
1. **Annotated versions of the new `screenshot/` files:** `Canvas 1.png`, `Canvas 2.png`, and `Moodle.png`–`Moodle 3.png` are currently raw browser screenshots (and the Canvas ones still show the Brave/YouTube frame around them). I still need to crop and annotate them with callouts tying each problem to a specific user task for the 1–2 page research deliverable.
2. **Mobile-width (390 px) captures of Canvas and SPIT Moodle:** All 6 new screenshots in `screenshot/` are desktop captures. I have a 390 px capture of Moodle 5.3 (`moodle-5.3-course-390.png`), but not yet a phone-width capture of Canvas Modules/Announcements or SPIT Moodle inside a course.
3. **Canvas Student-side & Announcements screenshots:** `Canvas 1.png` and `Canvas 2.png` show the instructor dashboard and Modules; I have not yet captured how Canvas renders Announcements and Files to a student.

### B. What Is Left / Intentionally Cut in Scholera
1. **Per-item publish/unpublish inside a module:** Canvas lets professors publish or unpublish individual items inside a published module (`Canvas 2.png` checkmarks per quiz). In Scholera, publishing/unpublishing works at the **module** level (individual files uploaded to a published module become visible immediately; draft modules keep all files hidden).
2. **Scheduled announcements & editing published announcements:** Both Canvas and Blackboard support scheduling an announcement for a future time; in Scholera, announcements save as drafts and publish immediately, and published announcement text cannot be edited afterward.
3. **Inline preview for PPTX and DOCX:** Scholera previews PDFs, images, and videos in-app, whereas PPTX and DOCX files are download-only.
4. **Module reordering & file versioning:** Professors can edit a module's week number (`1–52`), but there is no drag-to-reorder handle (like Canvas's 6-dot handle in `Canvas 2.png`) and no in-place file replacement/versioning.
5. **Live deployment & E2E verification:** The latest UI polish, professor login redirect to `My Courses`, course **Unarchive** / **Delete** RPCs (`unarchive_course`, `delete_course`), and live SMTP delivery still need to be applied via [multi_course.sql](../supabase/multi_course.sql) and verified end-to-end on the deployed Supabase + Vercel instance (current automated coverage is 9 Node unit tests).
