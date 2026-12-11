"""Topic content for the 15 CS301 demonstration modules.

Each topic has: a short summary, five key concepts (term, definition),
four practice questions, one SQL (or notation) snippet and three lab tasks.
All of it is original demonstration text written for Scholera.
"""

TOPICS = [

    {

        "slug": "Introduction-to-DBMS",

        "title": "Introduction to DBMS",

        "summary": "A database management system (DBMS) stores, protects and serves shared data to many applications. This week explains why a DBMS is preferred over ad hoc files and how its architecture separates what users see from how data is stored.",

        "concepts": [

            ("DBMS", "Software that defines, creates, queries, updates and administers databases on behalf of applications."),

            ("Data independence", "The ability to change the storage layout (physical) or the schema (logical) without rewriting applications."),

            ("Three-schema architecture", "External views for users, a conceptual schema for the whole database and an internal schema for storage."),

            ("Data model", "A set of concepts for describing data, relationships, meaning and constraints."),

            ("Database administrator", "The person responsible for schema design, access control, backup and performance."),

        ],

        "questions": [

            "Give three problems of storing course records in separate spreadsheets that a DBMS solves.",

            "Distinguish logical data independence from physical data independence with one example each.",

            "Name the three levels of the three-schema architecture and say who uses each.",

            "List two responsibilities of a database administrator.",

        ],

        "sql": "SELECT table_name\nFROM information_schema.tables\nWHERE table_schema = 'public'\nORDER BY table_name;",

        "lab": [

            "Install PostgreSQL and connect with psql.",

            "Create a database called university and list its tables.",

            "Create one table and describe it with \\d.",

        ],

    },

    {

        "slug": "Relational-Model",

        "title": "Relational Model",

        "summary": "The relational model represents all data as relations: sets of tuples that share the same attributes. Keys identify tuples and integrity constraints keep the data meaningful.",

        "concepts": [

            ("Relation", "A set of tuples over a fixed list of attributes; informally, a table."),

            ("Domain", "The set of permitted values for an attribute, such as integers or dates."),

            ("Candidate key", "A minimal set of attributes that uniquely identifies a tuple."),

            ("Primary key", "The candidate key chosen to identify tuples; it can never be NULL."),

            ("Foreign key", "Attributes that must match a key in another relation, enforcing referential integrity."),

        ],

        "questions": [

            "Why is a relation described as a set rather than a list of tuples?",

            "A table has candidate keys (student_id) and (email). Which one would you choose as primary key and why?",

            "Explain referential integrity using the Enrolment and Student tables.",

            "What is the difference between a superkey and a candidate key?",

        ],

        "sql": "CREATE TABLE student (\n  student_id  INTEGER PRIMARY KEY,\n  email       TEXT NOT NULL UNIQUE,\n  full_name   TEXT NOT NULL\n);",

        "lab": [

            "Create Student and Course tables with primary keys.",

            "Add an Enrolment table with two foreign keys.",

            "Try to insert an enrolment for a missing student and record the error.",

        ],

    },

    {

        "slug": "ER-Diagrams",

        "title": "ER Diagrams",

        "summary": "Entity-relationship diagrams let designers sketch a database before building it. Entities, attributes and relationships are mapped to relations in a systematic way.",

        "concepts": [

            ("Entity set", "A collection of similar things that can be told apart, such as all students."),

            ("Relationship set", "An association among entity sets, such as a student enrolling in a course."),

            ("Cardinality", "How many entities on one side can relate to entities on the other: 1:1, 1:N or M:N."),

            ("Weak entity", "An entity that has no key of its own and depends on an owner entity."),

            ("Mapping to tables", "Each entity becomes a table; an M:N relationship becomes a table with two foreign keys."),

        ],

        "questions": [

            "Draw an ER diagram for students, courses and enrolments, and mark the cardinalities.",

            "Why does an M:N relationship need its own table?",

            "Give an example of a weak entity and its identifying relationship.",

            "Map a 1:N relationship between Department and Instructor to tables.",

        ],

        "sql": "CREATE TABLE enrolment (\n  student_id INTEGER REFERENCES student(student_id),\n  course_id  INTEGER REFERENCES course(course_id),\n  PRIMARY KEY (student_id, course_id)\n);",

        "lab": [

            "Model a library with books, members and loans as an ER diagram.",

            "Convert the diagram into CREATE TABLE statements.",

            "Identify one weak entity in your model.",

        ],

    },

    {

        "slug": "Relational-Algebra",

        "title": "Relational Algebra",

        "summary": "Relational algebra is the procedural language behind SQL. Each operator takes relations and returns a relation, so operators can be composed into larger queries.",

        "concepts": [

            ("Selection (sigma)", "Keeps the tuples that satisfy a condition."),

            ("Projection (pi)", "Keeps only the named attributes and removes duplicate tuples."),

            ("Set operations", "Union, intersection and difference of two union-compatible relations."),

            ("Cartesian product", "Pairs every tuple of one relation with every tuple of the other."),

            ("Join", "A product followed by a selection; natural join matches equal attribute names."),

        ],

        "questions": [

            "Write an expression for the names of students enrolled in CS301.",

            "Why must relations be union-compatible for union and difference?",

            "Express a natural join using product, selection and projection.",

            "How does the algebra treat duplicates compared with SQL?",

        ],

        "sql": "-- Algebra:  pi_name( sigma_course='CS301'(Enrolment natural join Student) )\nSELECT DISTINCT s.name\nFROM student s\nJOIN enrolment e USING (student_id)\nWHERE e.course = 'CS301';",

        "lab": [

            "Translate five algebra expressions into SQL.",

            "Translate three SQL queries into algebra trees.",

            "Check each pair gives the same result on sample data.",

        ],

    },

    {

        "slug": "SQL-Fundamentals",

        "title": "SQL Fundamentals",

        "summary": "SQL is the standard language for defining and querying relational data. This week covers table definition, basic queries, aggregation and the careful handling of NULL.",

        "concepts": [

            ("DDL and DML", "Data definition (CREATE, ALTER, DROP) versus data manipulation (SELECT, INSERT, UPDATE, DELETE)."),

            ("Filtering and sorting", "WHERE restricts rows; ORDER BY sorts the result."),

            ("Aggregation", "COUNT, SUM, AVG, MIN and MAX summarise groups formed by GROUP BY."),

            ("HAVING", "Filters groups after aggregation, whereas WHERE filters rows before it."),

            ("NULL", "Represents unknown; comparisons with NULL yield unknown, so use IS NULL."),

        ],

        "questions": [

            "What is the difference between WHERE and HAVING?",

            "Why does WHERE grade = NULL never return rows?",

            "Write a query for the number of students in each course with more than 20 students.",

            "Explain what happens to NULL values in AVG and COUNT(column).",

        ],

        "sql": "SELECT course_id, COUNT(*) AS enrolled\nFROM enrolment\nGROUP BY course_id\nHAVING COUNT(*) > 20\nORDER BY enrolled DESC;",

        "lab": [

            "Load the sample university schema.",

            "Write ten queries of increasing difficulty.",

            "Add constraints and test that bad data is rejected.",

        ],

    },

    {

        "slug": "Advanced-SQL",

        "title": "Advanced SQL",

        "summary": "Advanced SQL features make complex reporting queries readable and reusable: views, common table expressions, window functions and server-side routines.",

        "concepts": [

            ("View", "A stored query presented as a virtual table; useful for hiding complexity and columns."),

            ("Common table expression", "A named temporary result defined with WITH and used within one query."),

            ("Window function", "Computes a value over related rows without collapsing them, for example RANK()."),

            ("Stored procedure", "Code stored in the database and executed on the server."),

            ("Trigger", "A function that runs automatically when a table is modified."),

        ],

        "questions": [

            "When can a view not be updated directly?",

            "Rewrite a nested subquery as a common table expression.",

            "Use RANK() to list the top three students per course.",

            "Give one advantage and one risk of using triggers.",

        ],

        "sql": "SELECT course_id, student_id, mark,\n       RANK() OVER (PARTITION BY course_id ORDER BY mark DESC) AS course_rank\nFROM results;",

        "lab": [

            "Create a view that hides personal data.",

            "Write a ranking query with a window function.",

            "Create a trigger that records updates in an audit table.",

        ],

    },

    {

        "slug": "Joins-and-Subqueries",

        "title": "Joins and Subqueries",

        "summary": "Joins combine rows from several tables; subqueries nest one query in another. Choosing the right form affects both correctness and performance.",

        "concepts": [

            ("Inner join", "Returns only rows with a match in both tables."),

            ("Outer join", "Keeps unmatched rows from one or both sides, padding with NULL."),

            ("Self join", "Joins a table to itself, for example employees and their managers."),

            ("Correlated subquery", "A subquery that refers to columns of the outer query and runs per outer row."),

            ("EXISTS versus IN", "EXISTS tests for any matching row; IN compares against a list and treats NULL carefully."),

        ],

        "questions": [

            "List students with no enrolments. Which join type do you use?",

            "What is the result of NOT IN when the subquery returns a NULL?",

            "Write a self join returning each employee next to their manager.",

            "Rewrite a correlated subquery as a join.",

        ],

        "sql": "SELECT s.name\nFROM student s\nLEFT JOIN enrolment e ON e.student_id = s.student_id\nWHERE e.student_id IS NULL;",

        "lab": [

            "Practise all four join types on the sample data.",

            "Rewrite three subqueries as joins.",

            "Compare their plans with EXPLAIN.",

        ],

    },

    {

        "slug": "Normalization",

        "title": "Normalization",

        "summary": "Normalization removes redundancy that causes update, insertion and deletion anomalies. Functional dependencies guide how a relation is split into well-designed parts.",

        "concepts": [

            ("Functional dependency", "X determines Y when equal X values always imply equal Y values."),

            ("First normal form", "Every attribute holds a single, atomic value."),

            ("Third normal form", "No non-key attribute depends transitively on the key."),

            ("BCNF", "Every determinant in a non-trivial dependency is a superkey."),

            ("Lossless decomposition", "Splitting a relation so that joining the parts recreates the original exactly."),

        ],

        "questions": [

            "Show an update anomaly in a table that stores course and instructor office together.",

            "Find the candidate keys of R(A,B,C,D) with A->B and B->C.",

            "Is a relation in 3NF always in BCNF? Explain.",

            "Decompose a relation to BCNF and check the decomposition is lossless.",

        ],

        "sql": "-- Violates 3NF: dept_head depends on dept, not on the key\n-- enrolment(student_id, course_id, dept, dept_head)\nCREATE TABLE department (dept TEXT PRIMARY KEY, dept_head TEXT);",

        "lab": [

            "Take an unnormalised order table through 1NF, 2NF and 3NF.",

            "List the functional dependencies at each step.",

            "Write the final CREATE TABLE statements.",

        ],

    },

    {

        "slug": "Transactions",

        "title": "Transactions",

        "summary": "A transaction groups operations into one logical unit of work. The ACID properties let applications rely on the database even when failures and concurrent users occur.",

        "concepts": [

            ("Atomicity", "All operations of a transaction take effect, or none do."),

            ("Consistency", "A transaction moves the database from one valid state to another."),

            ("Isolation", "Concurrent transactions behave as if they ran one after another."),

            ("Durability", "Committed changes survive crashes, normally through a write-ahead log."),

            ("Serializability", "A concurrent schedule is acceptable when equivalent to some serial schedule."),

        ],

        "questions": [

            "Describe a bank transfer failing half-way and which ACID property protects it.",

            "Build the precedence graph for a given schedule and decide if it is conflict serializable.",

            "What does write-ahead logging guarantee?",

            "Name the anomalies prevented by READ COMMITTED but not by READ UNCOMMITTED.",

        ],

        "sql": "BEGIN;\nUPDATE account SET balance = balance - 100 WHERE id = 1;\nUPDATE account SET balance = balance + 100 WHERE id = 2;\nCOMMIT;",

        "lab": [

            "Run a transfer inside a transaction and roll it back.",

            "Open two sessions and observe a non-repeatable read.",

            "Repeat at a stricter isolation level.",

        ],

    },

    {

        "slug": "Concurrency-Control",

        "title": "Concurrency Control",

        "summary": "Concurrency control lets many transactions run at once without breaking isolation. Locking, timestamps and multiversion methods trade throughput against waiting and aborts.",

        "concepts": [

            ("Shared and exclusive locks", "Many readers can hold shared locks; a writer needs an exclusive lock."),

            ("Two-phase locking", "A growing phase of acquiring locks followed by a shrinking phase of releasing them."),

            ("Deadlock", "A cycle of transactions each waiting for a lock another holds; found with a wait-for graph."),

            ("Timestamp ordering", "Orders conflicting operations by transaction start time and aborts violators."),

            ("MVCC", "Keeps several versions of a row so readers do not block writers."),

        ],

        "questions": [

            "Show how two-phase locking prevents a lost update.",

            "Draw a wait-for graph with a deadlock and choose a victim.",

            "Why can strict two-phase locking avoid cascading aborts?",

            "Explain how MVCC lets a long report run while updates continue.",

        ],

        "sql": "-- Session A\nBEGIN;\nSELECT * FROM account WHERE id = 1 FOR UPDATE;\n-- Session B blocks on the same row until A commits.",

        "lab": [

            "Reproduce a deadlock with two sessions.",

            "Observe blocking with FOR UPDATE.",

            "Explain the PostgreSQL error message you see.",

        ],

    },

    {

        "slug": "Indexing",

        "title": "Indexing",

        "summary": "Indexes speed up lookups at the cost of extra storage and slower writes. Understanding how B+ trees work explains which queries benefit.",

        "concepts": [

            ("B+ tree", "A balanced tree with sorted leaves, supporting equality, range and ordered scans."),

            ("Hash index", "Fast equality lookups; unsuitable for range queries."),

            ("Clustered index", "Determines the physical order of rows; at most one per table."),

            ("Composite index", "Covers several columns; useful for the leftmost prefix of its columns."),

            ("Covering index", "Contains every column a query needs, avoiding table access."),

        ],

        "questions": [

            "Why is a B+ tree better than a binary tree for disk-based data?",

            "Which queries can use an index on (last_name, first_name)?",

            "Give two costs of adding more indexes.",

            "When is a full table scan faster than an index scan?",

        ],

        "sql": "CREATE INDEX idx_enrolment_course\n  ON enrolment (course_id, student_id);\nEXPLAIN SELECT * FROM enrolment WHERE course_id = 301;",

        "lab": [

            "Load one million rows into a test table.",

            "Time a query before and after adding an index.",

            "Find a query where the index is ignored and explain why.",

        ],

    },

    {

        "slug": "Query-Optimization",

        "title": "Query Optimization",

        "summary": "The optimiser chooses an execution plan by estimating the cost of alternatives. Reading plans lets you find why a query is slow and what to change.",

        "concepts": [

            ("Logical and physical plans", "Algebraic form of a query versus the chosen algorithms for each operator."),

            ("Statistics", "Row counts and value distributions the optimiser uses for cost estimates."),

            ("Selection pushdown", "Applying filters as early as possible to shrink intermediate results."),

            ("Join ordering", "The order of joins strongly changes intermediate result sizes and cost."),

            ("EXPLAIN ANALYZE", "Shows the chosen plan with actual row counts and timings."),

        ],

        "questions": [

            "Why is pushing selections below joins usually beneficial?",

            "Compare nested-loop, hash and merge join in one sentence each.",

            "A plan estimates 10 rows but returns 100000. What could be wrong?",

            "Suggest two changes that could speed up a slow query.",

        ],

        "sql": "EXPLAIN (ANALYZE, BUFFERS)\nSELECT s.name, COUNT(*)\nFROM student s JOIN enrolment e USING (student_id)\nGROUP BY s.name;",

        "lab": [

            "Capture the plan of a slow query.",

            "Refresh statistics with ANALYZE and compare plans.",

            "Add one index and report the speed-up.",

        ],

    },

    {

        "slug": "Distributed-Databases",

        "title": "Distributed Databases",

        "summary": "Distributed databases spread data over several machines for scale and availability. Partitioning, replication and commit protocols each bring trade-offs.",

        "concepts": [

            ("Horizontal fragmentation", "Splits a table by rows, for example by region."),

            ("Replication", "Stores copies of data on several nodes for availability and read scaling."),

            ("CAP theorem", "During a network partition a system must choose between consistency and availability."),

            ("Two-phase commit", "A coordinator asks all participants to prepare, then tells them to commit or abort."),

            ("Eventual consistency", "Replicas converge if no new updates arrive."),

        ],

        "questions": [

            "Describe one benefit and one cost of replication.",

            "Explain why two-phase commit can block when the coordinator fails.",

            "Choose consistency or availability for a banking ledger and for a social feed, with reasons.",

            "How does a partition key affect query performance?",

        ],

        "sql": "CREATE TABLE orders_2026 PARTITION OF orders\n  FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');",

        "lab": [

            "Create a range-partitioned table.",

            "Check that queries only read relevant partitions.",

            "Discuss what changes if partitions live on different servers.",

        ],

    },

    {

        "slug": "Database-Security",

        "title": "Database Security",

        "summary": "Database security protects confidentiality, integrity and availability. This week covers access control, injection attacks and auditing.",

        "concepts": [

            ("Authentication and authorisation", "Proving who you are versus deciding what you may do."),

            ("Least privilege", "Grant users only the permissions their task requires, using GRANT and REVOKE."),

            ("SQL injection", "Untrusted input changes the meaning of a query; prevent it with parameterised statements."),

            ("Row-level security", "Policies decide which rows each user can see or change."),

            ("Auditing", "Recording who did what so incidents can be investigated."),

        ],

        "questions": [

            "Show how string concatenation lets an attacker log in without a password.",

            "Rewrite the vulnerable query using a parameterised statement.",

            "Write GRANT statements giving a reporting role read-only access.",

            "Explain how row-level security differs from a view filter.",

        ],

        "sql": "CREATE ROLE reporting NOLOGIN;\nGRANT SELECT ON enrolment TO reporting;\nALTER TABLE enrolment ENABLE ROW LEVEL SECURITY;",

        "lab": [

            "Exploit a deliberately vulnerable demo query in the lab sandbox.",

            "Fix it with a parameterised query.",

            "Create a read-only role and test its permissions.",

        ],

    },

    {

        "slug": "Final-Revision",

        "title": "Final Revision",

        "summary": "A guide to revising weeks 1 to 14: how topics connect, common mistakes and how to structure answers in the final examination.",

        "concepts": [

            ("Topic map", "Design (ER, normalisation) feeds queries (algebra, SQL), which rely on execution (indexes, optimiser, transactions)."),

            ("Notation", "Be fluent in algebra operators, functional-dependency notation and schedule diagrams."),

            ("Query writing", "State assumptions, check NULL behaviour and verify with a small example."),

            ("Design questions", "Find dependencies first, then keys, then the highest normal form reached."),

            ("Exam technique", "Show intermediate steps; partial marks are awarded for method."),

        ],

        "questions": [

            "Choose three topics you find weakest and write a one-page summary for each.",

            "Time yourself on one past-style paper and review every lost mark.",

            "Explain how an index can both help a query and hurt an update.",

            "Design a small schema from a written case study and justify its normal form.",

        ],

        "sql": "-- Revision checklist query: which weeks have you finished?\nSELECT week, topic, finished\nFROM my_revision_plan\nORDER BY week;",

        "lab": [

            "Complete the practice paper under timed conditions.",

            "Mark it against the solutions.",

            "Update your revision plan.",

        ],

    },

]
