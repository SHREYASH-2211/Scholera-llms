# LMS competitor research record

## Status and scope

Desk research was completed on 10 December 2026 using official product documentation for Canvas LMS, Moodle and Blackboard Learn Ultra. One read-only, hands-on observation was also made in Moodle's public 5.3.1 sandbox. No Canvas or Blackboard tenant was available, and no comparative usability sessions were run. The records below distinguish those evidence types; they do not claim that documented workflows were personally tested.

The comparable tasks are:

1. Find and open a specific course reading.
2. Tell whether course content is available to students.
3. Publish or read an announcement about course content.

## Platform records

### Canvas

- **Product and context:** Canvas LMS web documentation. Documentation pages were accessed 10 December 2026; no Canvas account or tenant was used.
- **Tasks documented:** A student opens Modules from Course Navigation, follows the module's progression, and opens an item. Instructor documentation describes adding files/items to modules, publishing a module with its items, and changing individual item states. Announcement instructions describe a separate course announcement form with publish/schedule options.
- **Useful pattern:** Module-level publish controls are paired with visible published/unpublished states and per-item controls. The student guide describes ordered progression and next/previous navigation. This gives instructors a bulk action while preserving item-level control, and gives students a predictable sequence.
- **Potential issue:** None established from documentation alone. The instructor guide notes that a published item can remain visible in other course areas even when its containing module is unpublished; this is a state/placement caveat, not a usability finding.
- **Screenshot:** Not captured. No Canvas test environment was available.
- **Sources:** [Publish or unpublish a module (Instructure)](https://community.instructure.com/en/kb/articles/660890-how-do-i-publish-or-unpublish-a-module-as-an-instructor) (updated 20 Aug 2026); [View Modules as a student (Instructure)](https://community.instructure.com/en/kb/articles/661313-how-do-i-view-modules-as-a-student) (updated 21 Sep 2026); [Add an announcement in a course (Instructure)](https://community.instructure.com/en/kb/articles/660643-how-do-i-add-an-announcement-in-a-course) (updated 4 Aug 2026).

### Moodle

- **Product and context:** Moodle 5.3.1, Build 20261112, Boost theme. Read-only visit on 10 December 2026 using the public `teacher` demo account in the official Moodle sandbox; course: “My first course.” The sandbox states that it resets hourly.
- **Task observed:** Inspect the course page and locate course resources and announcements at a 390 CSS-pixel viewport. The course presents a collapsible “General” section containing “News forum,” followed by collapsible topic sections with resources and activities. The first topic contains a Book resource and an Assignment.
- **Useful pattern:** Sections group resources and activities in their course context, and collapsible section headings help keep a longer course outline manageable. Moodle's documentation recommends “one section per page” for courses with many sections, with a Course index for moving between sections.
- **Observed issue (Moodle only):** At the captured width, the horizontal course menu shows only part of the “Grades” item at the right edge. It is not yet known whether the menu scrolls horizontally or whether the item is difficult to discover. This observation is not generalized to other platforms.
- **Screenshots:** [Annotated 390px course capture](./moodle-course-annotated.svg) and [original capture](./moodle-5.3-course-390.png). Captured from the live public demo on 10 Dec 2026; callouts identify visible course navigation, the News forum and topic/resource grouping.
- **Sources:** [Moodle 5.3 sandbox](https://sandbox.moodledemo.net/?lang=en_us); [Streamline your course page (MoodleDocs)](https://docs.moodle.org/en/Streamline_your_course_page) (updated 3 Jun 2025); [Course formats (MoodleDocs)](https://docs.moodle.org/en/Course_formats) (accessed 10 Dec 2026); [Announcements forum (MoodleDocs)](https://docs.moodle.org/en/Announcements_forum) (updated 25 Nov 2025).

### Blackboard Learn Ultra

- **Product and context:** Blackboard Learn Ultra instructor/student documentation, accessed 10 December 2026. No Blackboard account or tenant was used.
- **Tasks documented:** Student guidance describes searching course-content titles and opening a matching item, and accessing announcements through a separate course navigation tab. Instructor guidance describes announcement drafts, posting, scheduling, search, and read/unread states. Content visibility can be set to visible, hidden, or controlled by release conditions.
- **Useful pattern:** Course-content title search opens a matching item directly, which can reduce repeated traversal through folders or learning modules when a student already knows the reading's title. The announcement page also exposes status and search controls.
- **Potential issue:** None established from documentation alone.
- **Screenshots:** [Mobile and desktop course views](../screenshot/Blackboard.png) and [expanded Week 1 module](../screenshot/BlackBoard1.png), captured from the [Ulster University course interface guide](https://ulster.atlassian.net/wiki/spaces/SBS/pages/2571501569/Blackboard+Ultra+course+interface). These show the Course Content search icon, the Announcements tab, and nested groups under a weekly module. See the [figure captions](./COMPETITOR_RESEARCH.md#blackboard-learn-ultra) for the task comparison.
- **Sources:** [Navigate inside a course (Anthology)](https://help.anthology.com/blackboard/student/en/getting-started/navigate-inside-a-course.html) (updated 21 Nov 2026); [Announcements (Anthology)](https://help.anthology.com/blackboard/instructor/en/interact-with-students/announcements.html) (updated 21 Nov 2026); [Content release conditions (Anthology)](https://help.anthology.com/blackboard/instructor/en/course-and-content-management/content-release-conditions.html) (updated 21 Nov 2026).

## Cross-platform interaction problem

**No shared interaction problem has been established.** The current evidence is not comparable enough: Canvas and Blackboard findings above are documentation reviews, while Moodle is the only hands-on observation.

A useful follow-up hypothesis is to compare how much context a student loses when moving from an announcement about a reading to the reading itself. Run the same task in all three products and record whether the announcement links directly to the item, how many transitions it takes, and whether returning preserves the student's place. Until this is observed in each product, it is a research question—not a competitor finding.

## Scholera comparison

Scholera's publish dialog can publish a module and create a linked announcement in one database transaction. The documentation reviewed here shows announcement tools separate from module/course-content management in Canvas and Blackboard, and Moodle's default course News/Announcements forum. That does **not** establish that the products lack direct links, nor that Scholera's combined workflow is unique. Hands-on comparison remains necessary before making either claim.

## Screenshot-based first-person analysis

A first-person comparison based on the desktop captures in `screenshot/` ([Canvas 1](../screenshot/Canvas%201.png), [Canvas 2](../screenshot/Canvas%202.png), [Moodle](../screenshot/Moodle.png), [Moodle 1](../screenshot/Moodle%201.png), [Moodle 2](../screenshot/Moodle%202.png), [Moodle 3](../screenshot/Moodle%203.png)), detailing how Scholera differs and what remains to be completed, is in [COMPETITOR_RESEARCH.md](./COMPETITOR_RESEARCH.md).

## Remaining evidence

- Annotate the Canvas evidence. If a live Canvas or Blackboard course is available, use it to verify the same student reading task.
- Crop and annotate the raw captures in `screenshot/` (`Canvas 1.png`, `Canvas 2.png`, `Moodle.png`–`Moodle 3.png`).
- Capture 390 px mobile views of Canvas and SPIT Moodle inside a course, plus Canvas student-side Announcements/Files.
- Run the same reading-discovery and announcement-to-reading tasks across all three platforms.
- Only record a common interaction problem if the same issue is observed independently in each product.
