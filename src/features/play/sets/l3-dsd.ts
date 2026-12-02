import type { CourseSection, QuestionSet } from "../types";
import { figuresFrom } from "./figures";

/**
 * T Level Digital Production, Design and Development, core content area 6
 * (Data): 6.10 data models, entity–relationship diagrams. Written from the
 * deck in academic-materials (decks/l3-dsd-core/er-diagrams) and in its terms:
 * crow's-foot notation, maximum only (a bar is "one", a crow's foot is
 * "many"), the music app's ARTIST and TRACK, the rows the class predicted and
 * the database's recorded answers to them, and the link entity that resolves
 * a many-to-many line. For the session after, as a Do Now, or as the exit
 * ticket.
 *
 * Pictures are rendered from scripts/play-figures/l3-dsd.html.
 */

const figure = figuresFrom("l3-dsd");

export const erDiagrams: QuestionSet = {
  id: "l3-dsd-er-diagrams",
  course: "T Level DSD · Core",
  title: "Entity–relationship diagrams",
  spec: "6.10",
  questions: [
    {
      id: "repeats",
      prompt: "A search for 'United Kingdom' in this table misses one of Dua Lipa's tracks. Which?",
      image: figure("one-table", "One table of a music app's tracks with columns title, year, artist and country. Levitating, 2020, Dua Lipa, United Kingdom. Houdini, 2023, Dua Lipa, United Kingdom. Anti-Hero, 2022, Taylor Swift, United States. Training Season, 2024, Dua Lipa, UK. Last Last, 2022, Burna Boy, Nigeria."),
      choices: [{ text: "Levitating" }, { text: "Houdini" }, { text: "Training Season" }, { text: "Last Last" }],
      answer: 2,
      explanation: "Training Season's country is typed 'UK'. A fact typed in many rows drifts apart, and a change means editing every row. Store each artist once, in its own table, and point each track at it: one fact, one place.",
    },
    {
      id: "draw-line",
      prompt: "Each SCHOOL employs many TEACHERs; each TEACHER works at one SCHOOL. Which line shows it?",
      choices: [
        { image: figure("school-a", "SCHOOL and TEACHER joined by a line labelled employs: a bar at the SCHOOL end, a crow's foot at the TEACHER end.") },
        { image: figure("school-b", "SCHOOL and TEACHER joined by a line labelled employs: a crow's foot at the SCHOOL end, a bar at the TEACHER end.") },
        { image: figure("school-c", "SCHOOL and TEACHER joined by a line labelled employs: a crow's foot at both ends.") },
        { image: figure("school-d", "SCHOOL and TEACHER joined by a line labelled employs: a bar at both ends.") },
      ],
      answer: 0,
      explanation: "Each end answers 'how many?' for the entity it touches. A school has many teachers, so the crow's foot goes at the TEACHER end; a teacher has one school, so the bar goes at the SCHOOL end.",
      askTwice: true,
    },
    {
      id: "parts-fk",
      prompt: "Which part of this diagram is a foreign key?",
      image: figure("parts", "The music app's diagram, with four numbered parts. ARTIST has artist_id, name and country; TRACK has track_id, title, year and artist_id. A line labelled makes joins them, a bar at the ARTIST end and a crow's foot at the TRACK end. Part 1 points at the ARTIST heading. Part 2 points at artist_id in ARTIST. Part 3 points at the line. Part 4 points at artist_id in TRACK."),
      choices: [{ text: "Part 1" }, { text: "Part 2" }, { text: "Part 3" }, { text: "Part 4" }],
      answer: 3,
      explanation: "A foreign key copies another entity's primary key: artist_id in TRACK copies ARTIST's key, linking each track to its artist. Part 1 is an entity, Part 2 is ARTIST's primary key and Part 3 is the relationship.",
      askTwice: true,
    },
    {
      id: "pk-rule",
      prompt: "What makes an attribute a good primary key?",
      choices: [
        { text: "No two rows can share its value" },
        { text: "It is the first column in the table" },
        { text: "It is the attribute people search by most" },
        { text: "It copies a key from another entity" },
      ],
      answer: 0,
      explanation: "A primary key picks out exactly one row, so no two rows may share it: two artists can share a name, but never an artist_id. Copying another entity's key is what a foreign key does.",
    },
    {
      id: "read-line",
      prompt: "Read this line from ORDER to CUSTOMER. What does it say?",
      image: figure("customer-order", "CUSTOMER (PK customer_id, name) and ORDER (PK order_id, date, FK customer_id) joined by a line labelled places, with a bar at the CUSTOMER end and a crow's foot at the ORDER end."),
      choices: [
        { text: "Each order is placed by one customer" },
        { text: "Each order is placed by many customers" },
        { text: "Each customer places only one order" },
        { text: "Each order can be placed by no customer" },
      ],
      answer: 0,
      explanation: "Read from one entity, along the line, to the mark at the far end. From ORDER the far end is a bar: one customer. From CUSTOMER the far end is a crow's foot: a customer places many orders.",
    },
    {
      id: "espresso",
      prompt: "This row is added to the database built from the diagram. What does the database do?",
      image: figure("espresso", "TRACK table with track_id, title, year and artist_id: rows 1 to 5, Levitating, Houdini, Anti-Hero, Training Season and Last Last, pointing at artists 1, 1, 2, 1 and 3. ARTIST table: 1 Dua Lipa, 2 Taylor Swift, 3 Burna Boy. New row: TRACK (6, Espresso, 2024, 9)."),
      choices: [
        { text: "Refuses it: there is no artist 9" },
        { text: "Refuses it: track 6 already exists" },
        { text: "Accepts it" },
        { text: "Accepts it, and adds an empty artist 9" },
      ],
      answer: 0,
      explanation: "A foreign key must match a primary key that exists, and no artist has id 9, so the database refuses the row: 'FOREIGN KEY constraint failed'. Track 6 is new, so its primary key breaks no rule.",
      askTwice: true,
    },
    {
      id: "cold-heart",
      prompt: "Elton John has been added as artist 4. What does the database do with this row?",
      image: figure("cold-heart", "TRACK table with track_id, title and artist_id: 1 Levitating, 2 Houdini, 3 Anti-Hero, 4 Training Season, 5 Last Last. ARTIST table: 1 Dua Lipa, 2 Taylor Swift, 3 Burna Boy, 4 Elton John. New row: TRACK (2, Cold Heart, 2021, 4)."),
      choices: [
        { text: "Refuses it: track 2 is already Houdini" },
        { text: "Refuses it: artist 4 has no tracks yet" },
        { text: "Accepts it" },
        { text: "Replaces Houdini with Cold Heart" },
      ],
      answer: 0,
      explanation: "Two rows never share a primary key, and track_id 2 belongs to Houdini, so the row is refused. Artist 4 exists, so the foreign key is fine. Give the track an unused id, 6, and it is accepted.",
    },
    {
      id: "no-tracks",
      prompt: "ARTIST (4, Elton John, United Kingdom) is added. No track points at artist 4 yet. What does the database do?",
      choices: [
        { text: "Accepts it" },
        { text: "Refuses it: every artist needs a track" },
        { text: "Refuses it: United Kingdom is already stored" },
      ],
      answer: 0,
      explanation: "The foreign key's rule is checked on the TRACK side: each track must point at an artist that exists. An artist that nothing points at yet breaks no rule.",
    },
    {
      id: "fk-side",
      prompt: "Each MENTOR runs many WORKSHOPs; each WORKSHOP has one MENTOR. Where does the foreign key go?",
      choices: [
        { text: "mentor_id, in WORKSHOP" },
        { text: "workshop_id, in MENTOR" },
        { text: "In both entities" },
        { text: "In a new link entity" },
      ],
      answer: 0,
      explanation: "The foreign key goes at the many end, because a cell holds one value. Each workshop has one mentor, so one mentor_id fits; a mentor's workshop_id cell would need a list.",
      askTwice: true,
    },
    {
      id: "delete",
      prompt: "Artist 2 is deleted from this database. What does the database do?",
      image: figure("delete", "ARTIST table: 1 Dua Lipa, 2 Taylor Swift, marked Delete, 3 Burna Boy. TRACK table with title and artist_id: Levitating 1, Houdini 1, Anti-Hero 2, Training Season 1, Last Last 3."),
      choices: [
        { text: "Refuses: Anti-Hero still points at artist 2" },
        { text: "Deletes Taylor Swift and leaves Anti-Hero as it is" },
        { text: "Deletes Taylor Swift and sets Anti-Hero's artist to 1" },
        { text: "Deletes Taylor Swift and every track" },
      ],
      answer: 0,
      explanation: "Deleting her would leave Anti-Hero's artist_id pointing at a row that is gone, so the foreign key refuses: 'FOREIGN KEY constraint failed'. Her tracks must go, or be pointed elsewhere, first.",
    },
    {
      id: "one-to-one",
      prompt: "Both ends of the line are now bars. What can an artist no longer do?",
      image: figure("one-to-one", "ARTIST (PK artist_id, name, country) and TRACK (PK track_id, title, year, FK artist_id) joined by a line labelled makes, with a bar at both ends."),
      choices: [
        { text: "Make a second track" },
        { text: "Make any track" },
        { text: "Share a country with another artist" },
        { text: "Change their name" },
      ],
      answer: 0,
      explanation: "A bar at the TRACK end says each artist makes one track: the line is now one-to-one. Dua Lipa could keep Levitating, but Houdini and Training Season would have nowhere to go.",
    },
    {
      id: "many-to-many",
      prompt: "A playlist holds many tracks; a track is on many playlists. Why can't the database be built as drawn?",
      image: figure("many-to-many", "PLAYLIST (PK playlist_id, name) and TRACK (PK track_id, title) joined by a line labelled holds, with a crow's foot at both ends."),
      choices: [
        { text: "Either foreign key would need a list in one cell" },
        { text: "TRACK has no primary key" },
        { text: "The line has no name" },
        { text: "A track cannot be in a playlist" },
      ],
      answer: 0,
      explanation: "With a crow's foot at both ends, neither side has room for the foreign key: a playlist's track_id would be '1, 3, 5', a track's playlist_id '1, 2'. A cell holds one value.",
    },
    {
      id: "link-entity",
      prompt: "A STUDENT takes many COURSEs; a COURSE has many STUDENTs. What do you add to the diagram?",
      choices: [
        { text: "An ENROLMENT entity whose key is student_id and course_id together" },
        { text: "A course_id attribute in STUDENT" },
        { text: "A student_id attribute in COURSE" },
        { text: "A crow's foot at both ends of the line" },
      ],
      answer: 0,
      explanation: "A link entity holds one pair per row: one student on one course. Both its keys are foreign keys, and together they are its primary key, so the many-to-many line becomes two one-to-many lines.",
      askTwice: true,
    },
    {
      id: "entry-pk",
      prompt: "Playlists 1 and 2 and tracks 1 to 5 exist. Which new ENTRY row is refused?",
      image: figure("entry-rows", "The ENTRY table. Columns: playlist_id (PK, FK) and track_id (PK, FK). Rows: 1, 1. 1, 3. 2, 1. A note: the primary key is playlist_id and track_id together."),
      choices: [{ text: "(1, 3)" }, { text: "(2, 3)" }, { text: "(2, 5)" }],
      answer: 0,
      explanation: "ENTRY's primary key is the pair, so each pair is stored once. Track 3 is already on playlist 1. Each number may repeat on its own: track 1 is on playlists 1 and 2.",
    },
    {
      id: "role",
      prompt: "Cold Heart is linked to its artists by a CREDIT entity. Each credit is 'main' or 'featured'. Where does role go?",
      choices: [{ text: "In CREDIT" }, { text: "In ARTIST" }, { text: "In TRACK" }],
      answer: 0,
      explanation: "An artist can be main on one track and featured on another, and a track has both. Role is a fact about the pair, so it belongs in the link entity, where it has one value per row.",
    },
    {
      id: "length",
      prompt: "Which entity holds a track's length, length_s?",
      choices: [{ text: "TRACK" }, { text: "ARTIST" }, { text: "Both" }],
      answer: 0,
      explanation: "One track has one length, so it fits one cell in TRACK. In ARTIST it would need a list, one for each of their tracks, and in both it would be stored twice.",
    },
  ],
};

export const dataAccess: QuestionSet = {
  id: "l3-dsd-data-access",
  course: "T Level DSD · Core",
  title: "Controlling access to data",
  spec: "6",
  questions: [
    {
      id: "authenticate",
      prompt: "Priya types her username and password into the college's records system. What is the system doing?",
      choices: [{ text: "Authentication" }, { text: "Authorisation" }, { text: "Encryption" }, { text: "Auditing" }],
      answer: 0,
      explanation: "Authentication checks who you are: a password, a fingerprint or a code from an app proves Priya is Priya. What she may do once she is in is a separate check.",
    },
    {
      id: "authorise",
      prompt: "Priya is logged in. She opens the grades table and the system checks whether she may. What is this step?",
      choices: [{ text: "Authorisation" }, { text: "Authentication" }, { text: "Identification" }, { text: "Validation" }],
      answer: 0,
      explanation: "Authorisation checks what you may do: which data you can see or change. Authentication comes first (who are you?), then authorisation (what are you allowed?).",
      askTwice: true,
    },
    {
      id: "least-privilege",
      prompt: "A new receptionist only books student appointments. Which access follows the principle of least privilege?",
      choices: [
        { text: "The booking screen only" },
        { text: "The booking screen and all student records" },
        { text: "An administrator account, in case they need it" },
        { text: "The same access as their manager" },
      ],
      answer: 0,
      explanation: "Least privilege means the least access needed to do the job, and no more. Extra access is extra risk: a mistake, a stolen password or a curious look can reach more data.",
      askTwice: true,
    },
    {
      id: "permissions",
      prompt: "A student can view her own grades but cannot change them. Which permission does she have?",
      choices: [{ text: "Read only" }, { text: "Read and write" }, { text: "Write only" }, { text: "Delete" }],
      answer: 0,
      explanation: "Read lets you see data; write lets you change it; delete lets you remove it. Seeing without changing is read only.",
    },
    {
      id: "rbac-what",
      prompt: "In role-based access control (RBAC), what are permissions given to?",
      choices: [
        { text: "Roles, such as Teacher or Finance, which users are then given" },
        { text: "Each user, one by one" },
        { text: "Rules about time and place that apply to everyone" },
        { text: "Whoever created the file" },
      ],
      answer: 0,
      explanation: "In RBAC the Teacher role holds the permissions, and every teacher is given that role. A user's access comes from their job, not from settings made for them alone.",
      askTwice: true,
    },
    {
      id: "rbac-new-staff",
      prompt: "40 new teachers join in September. Why does RBAC make setting up their access quick?",
      choices: [
        { text: "Each is given the Teacher role, which already has the right permissions" },
        { text: "Teachers do not need passwords" },
        { text: "Each teacher picks their own permissions" },
        { text: "RBAC gives everyone access to everything" },
      ],
      answer: 0,
      explanation: "The Teacher role is set up once. Giving it to 40 people is 40 small steps, not 40 sets of permissions, and every teacher gets exactly the same access.",
    },
    {
      id: "rbac-move",
      prompt: "Sam moves from teaching to the finance office. With RBAC, what should the administrator do?",
      choices: [
        { text: "Remove the Teacher role and give the Finance role" },
        { text: "Give the Finance role and keep the Teacher role" },
        { text: "Nothing: Sam keeps his old access" },
        { text: "Give Sam an administrator account" },
      ],
      answer: 0,
      explanation: "Keeping old roles after a move is privilege creep: Sam would still see grades he no longer needs. Swap the role so his access matches the job he does now.",
    },
    {
      id: "rubac-what",
      prompt: "In rule-based access control (RuBAC), what decides whether a request is allowed?",
      choices: [
        { text: "Rules set by an administrator, checked on every request" },
        { text: "The role the user has been given" },
        { text: "The owner of each file" },
        { text: "The user, when they log in" },
      ],
      answer: 0,
      explanation: "RuBAC applies rules to every request, such as 'only between 08:00 and 18:00' or 'only from the college network'. The same rule applies to everyone, whatever their role.",
      askTwice: true,
    },
    {
      id: "rubac-spot",
      prompt: "The grades system can only be opened between 08:00 and 18:00, from the college network. Which kind of access control is this?",
      choices: [{ text: "Rule-based" }, { text: "Role-based" }, { text: "Discretionary" }, { text: "Two-factor" }],
      answer: 0,
      explanation: "Time and place are conditions, not jobs: that is a rule. Role-based would say which job may open it, e.g. 'Teachers may open the grades system'.",
    },
    {
      id: "rubac-night",
      prompt: "Rule: no access to grades outside 08:00–18:00. A teacher, who has the Teacher role, tries at 21:00. What happens?",
      choices: [
        { text: "Refused: the rule applies whatever the role" },
        { text: "Allowed: teachers can always see grades" },
        { text: "Allowed, but read only" },
        { text: "The teacher's role is removed" },
      ],
      answer: 0,
      explanation: "Systems often use both: the role says a teacher may see grades, and the rule says not at 21:00. A request must pass both checks, so it is refused.",
      askTwice: true,
    },
    {
      id: "which-rbac",
      prompt: "Which of these is role-based, not rule-based?",
      choices: [
        { text: "Only Finance staff can see salaries" },
        { text: "No logins from outside the UK" },
        { text: "Lock the account after 3 wrong passwords" },
        { text: "No access at weekends" },
      ],
      answer: 0,
      explanation: "'Finance staff' is a job, so that one is role-based. The others are conditions checked for everyone: a country, a count of failed tries and a day of the week.",
    },
    {
      id: "dac",
      prompt: "Sam shares his Google Doc with three classmates he picks. Who decides who can access it?",
      choices: [
        { text: "Sam, the owner" },
        { text: "The college's administrator" },
        { text: "A rule about time and place" },
        { text: "Sam's role in the college" },
      ],
      answer: 0,
      explanation: "When the owner chooses who gets in, it is discretionary access control (DAC). It is easy to use, but it depends on every owner sharing carefully.",
    },
    {
      id: "acl",
      prompt: "A list kept with a file says: 'Priya: read. Sam: read and write. Admin: delete.' What is it called?",
      choices: [{ text: "An access control list" }, { text: "An audit log" }, { text: "A primary key" }, { text: "A firewall" }],
      answer: 0,
      explanation: "An access control list (ACL) names who may do what with one resource. An audit log records what people actually did.",
    },
    {
      id: "audit",
      prompt: "A student's grade was changed at 23:10. How can the college find out who changed it?",
      choices: [
        { text: "Check the audit log" },
        { text: "Check the access control list" },
        { text: "Ask every teacher" },
        { text: "Restore last week's backup" },
      ],
      answer: 0,
      explanation: "An audit log records who did what and when: the user, the action and the time. It helps catch misuse, and people are more careful when they know actions are logged.",
    },
    {
      id: "separation",
      prompt: "Why should the person who requests a payment not also be the one who approves it?",
      choices: [
        { text: "So no one person can misuse the system alone" },
        { text: "So payments are made faster" },
        { text: "So fewer passwords are needed" },
        { text: "So the audit log is shorter" },
      ],
      answer: 0,
      explanation: "This is separation of duties: a risky task is split between two people, so fraud or a mistake needs two people to go unnoticed, not one.",
    },
    {
      id: "why-limit",
      prompt: "Why should only a few staff be able to see students' medical notes?",
      choices: [
        { text: "UK GDPR says personal data must be kept secure" },
        { text: "Medical notes take up too much storage" },
        { text: "It makes the database faster" },
        { text: "Students cannot have medical notes" },
      ],
      answer: 0,
      explanation: "Health data is special category data under UK GDPR, and personal data must be protected from unauthorised access. Giving it only to staff who need it is how a college shows it is doing that.",
    },
  ],
};

export const sections: CourseSection[] = [
  {
    title: "Core content area 6 · Data",
    sets: [erDiagrams, dataAccess],
  },
];
