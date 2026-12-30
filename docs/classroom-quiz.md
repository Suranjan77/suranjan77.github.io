# Classroom quiz

Status: v1 built
Updated: 2026-12-30

A live quiz for Level 1 to Level 6: classroom courses (Level 3 and below)
and higher education (Levels 4 to 6, see "The plain style"). A teacher starts a session on the projector,
students join on their phones with a code or QR code, and the room answers
together. The answer screen is where teaching starts: it shows how the room
split, the correct answer and its reason. The results screen shows the top five on a podium and lists the questions the
room found hardest, with how the room did the first time and the second.

## Routes

| Route | Who | What |
| --- | --- | --- |
| `/play/host` | Teacher, on the projector | Choose a course and a question set, enter the teacher passcode, start a session, run the questions, end the session. |
| `/play?c=123456` | Students, on phones | Join with the code, get a nickname, answer. |
| `/play/privacy` | Students and staff | What is kept, where, and for how long, written for students. |

The quiz routes are not indexed by search engines (`/play/privacy` is indexed),
and `/play` and `/play/host` render without the site's header and footer.

## Thopa

Thopa, the site's ink pet, keeps the room company on the projector and on phones. He stands only on bare background, keeps still while students choose and reacts only to the room as a whole. See [Thopa in the quiz](PIP.md#in-the-classroom-quiz).

## Teacher passcode

Anyone can load `/play/host`, because the site is public files, but only the
relay can open a room, and it opens one only for the teacher passcode (the
`TEACHER_KEY` secret on Cloudflare; see `relay/README.md`). Without it, the
page cannot start a session. The passcode travels in the body of an HTTPS
request, never in a URL. Once a room is open, the teacher's screen uses a
per-room token for reconnects, so the passcode is not sent again.

The teacher's screen keeps the passcode for the current tab only, so a
second session can start without retyping it. "Remember on this device" puts
it in localStorage instead, and is meant for a teacher's own laptop, not a
shared classroom computer. A wrong passcode is never saved.

The teacher's screen also remembers, in localStorage, the id of the last set
it started (`classroom-quiz-last-set`), so next lesson it opens on that course
with that set chosen and marked "Last used". It is a set id, nothing about
the students.

Known limit: the question sets, answers included, are part of the site's
public JavaScript. A determined student could find this week's answers in the
page source. Keeping them secret would mean serving sets from the relay behind
the passcode; v1 does not.

## Scope of v1

- Teacher-started sessions, behind a teacher passcode; join by six-digit code or QR code.
- The lobby fits on one screen from 1024px wide, with no scrolling. The left
  column holds the join panel (address, code and a QR code that takes the
  height left over) and the joined students, whose list scrolls inside itself
  for a large class. The right column shows the "Mount Delulu" Dunning–Kruger
  poster (`MountDeluluPoster.tsx`), built in HTML and SVG so it stays sharp
  and can be read by a screen reader; it is laid out at a fixed width and
  scaled to fit. On a phone the lobby scrolls as one column.
- Nicknames are generated from a colour and an animal. In the lobby a student
  can ask for a different random one (three times), pick a colour and an
  animal from the lists, or type their own (five picked or typed names in
  all). A typed name goes through `nameCheck.ts` on the phone, for a quick
  answer, and again on the teacher's screen, which decides. It allows letters,
  digits, spaces, hyphens and apostrophes only, 2 to 16 characters, and sees
  through accents, digits for letters, spaced-out or stretched letters,
  sound-alike spellings, words written backwards and vowels left out. It
  refuses swearing, sexual words, slurs, violence, drugs, bullying ("Sam
  Smells", "Ur Mum"), staff titles ("Mr", "Miss", "Teacher") and near-copies of
  a classmate's name, and lets through innocent words that hold a rude one
  (Scunthorpe, peacock, Raccoon). `nameCheck.test.ts` lists what it must refuse
  and what it must allow; the lists were tuned against an English dictionary
  and a few hundred first names. After five refused names a student can only
  pick from the lists. On the teacher's lobby a typed name is marked
  **Typed · swap**: swapping gives a random name and stops that student typing
  again, and unticking **Students can type their own names** swaps every typed
  name. Every
  nickname has a drawn avatar: the animal on a background of the colour
  ("Coral Otter" is an otter on coral). The 24 animals are drawn in
  `avatars.tsx`, in one style, as flat shapes; every animal in
  `nicknames.ts` must have a drawing.
- One set per weekly lesson (or per assignment task), of 12 to 16 questions.
  A game asks every question once, in a random order, and asks again only the
  questions that take working out (`askTwice` on the question: comparing
  pictures, applying a rule, reading a formula or a script), never more than
  twice. Each set marks 3 to 6 of them, usually 4 or 5. The repeat comes at
  least three rounds after the first, and its choices are reshuffled so the
  answer is under a different letter: retrieving a hard idea again after a gap
  is what makes it stick, while asking the easy ones again only made the game
  repetitive. Repeats are marked "Seen before" on the projector. A game is 18
  to 21 rounds, about 15–20 minutes; the set list shows each set's question
  count, how many are asked twice and its estimate, and the question preview
  marks the ones asked twice. The teacher can skip to the results at any
  reveal. The one exception is a taster day's opening quiz (`SET_SHAPES` in
  `sets.test.ts`): it is also the icebreaker, so it has up to 24 quick
  questions and asks none twice, because nothing has been taught yet.
- Multiple-choice questions with two to four choices: text choices, a picture
  as the question, or pictures as the choices. Pictures appear on the
  projector only; phones show A–D.
- Time per question: 20 seconds unless the set or the question says otherwise.
  Level 1 and Level 2 sets give 30. A question with a picture, beside it or as
  its choices, gets 15 seconds more, because the room has to look before it can
  answer (`questionSeconds` in `types.ts`).
- The answer is revealed the moment the last student answers. "Every student"
  means every phone that has shown the question: each phone tells the
  teacher's screen when it shows one (`seen`). A phone that locked or lost its
  connection without the relay noticing never does, so after the first five
  seconds of a round the room stops waiting for it
  (`awaited` and `SEEN_GRACE_MS` in `game.ts`). If no phone has said so at
  all, the room waits for every connected phone, as before. The projector
  shows the avatars of those who have answered as they come in.
- Scoring. A right answer earns 500–1000 points, more for a faster one. On
  top of that, no rule ever takes points away from anyone, so leading is never
  punished, but everyone has a way back to the top (`awardFor`, `awardStars`
  in `game.ts`; the constants are at the top of the file):
  - Catch-up: a right answer is worth up to 80% more, in proportion to how far
    behind the leader the student is. The leader gets the plain points.
  - Streak: each right answer in a row after the first adds 50, up to 200.
  - Learned it: a question answered right on its repeat, after being missed
    the first time, earns 300 more.
  - Stars: after every other reveal from round 3, about one in four students
    outside the top five (at most four) gets a star that doubles their next
    right answer. Lower places are likelier to get one, but every place outside
    the top five can. Only the students who get one are told who they are; the
    projector says how many went out.
  - Final stretch: the last three rounds count double (fewer in a very short
    game). A star in the final stretch makes a right answer count four times.
  The phone shows what an answer earned, part by part.

  Lightning (taking points from one of the top three at random) was removed:
  it helped second and third catch the leader, not the students at the
  bottom, and it took away from the students who were doing well. A test in
  `game.test.ts` plays 300 whole games between simulated students who get 45%
  to 85% right, and checks that the weakest two fifths of the room reach the
  top five in a fair share of games while the strongest still win most of
  them. In a longer run of a simulation like it, in a room of 25, a student in
  the weakest fifth reached the top five in almost no game on speed points
  alone; with these rules, about 1 game in 50 (1 in 8 in a room of 12), and
  the strongest fifth still won over two games in three.
- The room sees the top five, with how many places each moved, and "On the
  rise": up to three students outside the top five who climbed two or more
  places that round, with how far they climbed but not where they are. Each
  student sees only their own score, and, outside the top five, about how many
  points they are from it.
- Ending the session deletes everything (see Privacy).

## The plain style (Levels 4 to 6)

A course at Level 4, 5 or 6 plays in the plain style (`QuizStyle` and
`styleForLevel` in `types.ts`; a game keeps its `style`). It is a straight
live quiz, in the manner of Mentimeter's quiz: the same joining, nicknames,
questions, timer and answer screen, but nothing else on top.

- Every question is asked once. `askTwice` is ignored, and `sets.test.ts`
  checks that no Level 4–6 set marks any.
- A right answer earns 500–1000 points, more for a faster one, and nothing
  else: no catch-up, streaks, "Learned it", stars or final stretch
  (`awardFor` with `plain`).
- The projector shows the leaderboard (the top five, with how many places
  each moved) at each reveal, and as a list at the end: no "On the rise",
  streak flames, podium or confetti. The results still list the questions
  the room found hardest.
- Phones show the answer, the points and the student's own score and place,
  without a breakdown, streaks or stars.

Everything else (privacy, the passcode, staying connected) is the same.
Levels 4 to 6 appear in the teacher's level filter once a course at that
level is added to `courses`.

## The session style (a question before each task)

A set marked `session: true` is not a game to play in one go. Its questions
are spread through a taught lesson: teach a short part, ask one question, set
a task on the same idea, and come back for the next. It can belong to a
course at any level, and it always plays in this style (`styleOfSet`).

- The questions come in the order they were written, each once, because each
  belongs to the part just taught. The choices are still shuffled.
- There are no points, places, streaks or stars: the question is there to
  show the teacher and the room what is understood before the task starts.
- The answer screen says how many chose the right answer, shows the split and
  the reason, and then waits. A task may take half an hour. **Next question**
  brings every phone back; a phone that slept rejoins by itself. The room
  stays open for up to four hours, as long as the teacher's tab stays open.
- A question gets 45 seconds, because phones have been face down.
- The results list every question, hardest first, to decide what to go over.

Session sets are not written here. They come from academic-materials, where
each topic's `quiz.json` makes both the vote slides in its deck and the set on
this site:

```
npm run quiz:export -- <module> <course id> <this repo>/src/features/play/sets/<course id>.ts
```

The file it writes is generated: change a question in `quiz.json` and export
again. The same questions are on the slides, so the lesson also runs with a
show of hands if the phones do not work.

Not in v1: solo practice, more game modes, drag-and-drop or tap-the-spot
questions, saved results or exports, accounts.

## Privacy design

Students may be under 18. The design keeps no personal data beyond the live
session:

- Nicknames, not names: a nickname comes from fixed word lists unless the
  student types one. A phone can send five kinds of message (`reroll`, `pick`,
  `name`, `seen`, `answer`); only `name` carries text, at most 64 characters,
  and the teacher's screen checks it with `nameCheck.ts` whatever the phone
  did. A refused name is not kept. The phone asks for a nickname, not a real
  name, but cannot stop a student typing their first name; the teacher can
  swap it, or turn typing off.
- The game state (nicknames, answers, scores) lives only in the teacher's
  browser tab (sessionStorage, so a reload does not lose it). The browser
  discards it when the tab closes, and **End session** deletes it immediately.
- The relay (`relay/`) forwards messages and stores only the room's code, a
  hash of the teacher's reconnect token and its start time. End deletes that
  and closes every connection. An abandoned room deletes itself after 15
  minutes; no room lasts more than four hours. Rooms are kept in the EU. The
  relay keeps no logs.
- Phones keep a random player ID and the room code in sessionStorage, so a
  locked screen or reload rejoins as the same player. Both are removed when
  the session ends.
- IP addresses unavoidably reach GitHub Pages and Cloudflare while connected;
  `/play/privacy` says so.

If the College uses this with students, its Data Protection Officer should see
this page and `/play/privacy` first.

## Staying connected

Phones on school Wi-Fi drop and sleep. Every screen pings the relay every 15
seconds and starts a fresh connection when no answer comes within 8 seconds, or
within 4 seconds of a phone waking up: browsers can keep a dead connection
looking open for minutes. A connection that has not opened in 10 seconds is
tried again, and coming back online retries at once. A phone that is connected
but has had nothing from the teacher's screen for 6 seconds joins again. A
phone that has gone quiet in the middle of a round does not hold the room up:
see `seen` above. If the
page's JavaScript has not started after 8 seconds, a "Reload the page" link
appears.

## The look

The quiz screens have their own look, softer than the rest of the site: a
dotted paper background, rounded cards, bold answer colours and the animal
avatars. The styles are in `src/app/(quiz)/quiz.css` (frozen; the quiz has its own root layout) (`quiz-root`,
`quiz-card`, `quiz-button` and the `quiz-*` animations); the site's own radius
tokens are 2px, so the quiz uses explicit radii. The four answer colours are
dark enough for white text at 4.5:1, and each answer also has its letter and
shape. The small marks (the star, the streak flame, the answer shapes, the
countdown ring) are drawn in `ui.tsx`, not taken from an icon set. Animations
are switched off for anyone who asks for reduced motion.

## Question sets

### Courses and the teacher's set list

Sets are grouped three ways, so the list stays easy to use as it grows:

- **Level**: the teacher can filter the course list to one level.
- **Course**: one course unit, e.g. "Level 2 · Unit 9 · Spreadsheet
  development". Opening a course shows its sets.
- **Section**: inside a course, sets are grouped by learning aim or assignment
  task, in teaching order. A search box (for courses with more than six sets)
  filters by set title, spec reference or section.

The chosen set stays in a panel beside the list, with the passcode and the
Start button, while the teacher looks around other courses.

Every set can be previewed before choosing it: "Preview questions" opens all
its questions with their pictures, choices and time. The answers and their
explanations stay hidden until the teacher presses "Show answers", because
the setup screen may already be on the projector. The preview lists choices
in the order they were written; in the game they are shuffled.

The courses are listed in `src/features/play/sets/index.ts` (`courses`), lowest
level first. Each course's sets are a separate file, `sets/<course>.ts`,
exporting `sections`. A course's file is downloaded only when a teacher opens
that course, so the teacher's page does not grow as courses are added; its
JavaScript budget is back to 225 KiB. Every set id starts with its course id and
a hyphen: that is how a reloaded session finds, and loads, its course.

To add a course: write `sets/<course>.ts` with its sets and `sections`, draw its
figures in `scripts/play-figures/<course>.html`, render them, and add an entry
to `courses`. `sets.test.ts` picks it up from there.

### The courses

| Level | Course | Sets | Source |
| --- | --- | --- | --- |
| 1 | BTEC Level 1 Introductory Diploma in IT, Unit A4 Researching a topic | 5 sets of 14 for Task 2, and a final check of 14 and 16 | The "Digital Life: Staying safe online" assignment brief and the Staying Safe Online project handbook |
| 1 | BTEC Level 1 Introductory Diploma in IT, Unit IT6 Using digital communication technologies | 7 sets of 12 | The unit specification (Issue 4, March 2021) |
| 2 | Level 2 IT, Unit 9 Spreadsheet development | 8 sets of 15, Tasks 1–5 | The Assignment 2 guide |
| 2 | Year 11 taster day, Data analytics | 2 sets: 24 to open, 16 to close | Written for the taster day |
| 3 | BTEC AAQ IT, Unit 3 Website development | 20 sets of 16 | The unit's lecture notes and decks |
| 3 | T Level Digital Production, Design and Development, core: data | 14 session sets, one for each exam session with a quiz, and 2 sets of 16 | The sessions, generated from academic-materials; the entity–relationship diagrams deck; access control written for the course |
| 5 | CITY2117 Data structures and algorithms | 10 session sets of 4, one for each topic | Generated from academic-materials (`npm run quiz:export`) |
| 5 | CITY2160 Advanced software engineering | 10 session sets of 4, one for each topic | Generated from academic-materials |
| 5 | CITY2161 Data modelling and machine learning for cyber security | 7 session sets of 4, Topics 4–10, and 1 knowledge check of 30 | The sets are generated from academic-materials; the check is from the module's Lecture Companions |
| 6 | CITY3112 High-performance computing | 9 session sets of 4, one for each topic | Generated from academic-materials |

**Unit A4 (Level 1)** covers Task 2, the presentation that summarises
research findings (B.P3, B.M3, B.D3): planning for the audience of new
students and families, summarising, referencing sources, clear slide design
and building it in Google Slides, ending with File › Download › Microsoft
PowerPoint (.pptx) because the brief asks for a PowerPoint file. Its examples
are from the brief's own topics (scam texts, passwords, phone security), so the
quiz also revisits staying safe online. The questions are written for Level 1:
short sentences, everyday words, and two or three choices for most questions.

Its final check, "Before you hand in", follows the Staying Safe Online project
handbook's to-do list and final checklist, one set per task. "Your research
log (Task 1)" checks the log's four columns (Date, URL, Source details,
Comments/notes), how each source was found, given (G: NIST, OWASP) and own (O)
sources, staying on topic and notes in simple, own words (A.P1 to A.D2). "Your
PowerPoint and handing in (Task 2)" checks the 6 to 8 slide plan, the agreed
title, readable slides, a source under every fact, the five-part reference,
the file name and handing in both files (B.P3 to B.D3). Each question shows a
piece of Sam's work with one thing to spot, and each explanation ends with
what to check in your own work, so it is a last check before hand-in and
revision for anyone behind.

**Unit IT6 (Level 1)** has a set for each of seven topics, written from the
unit specification (Issue 4, March 2021): types of digital communication;
features and choosing a tool; writing emails; social media posts that promote;
online meetings; security threats and protection; personal information, health
and safety. Each has 12 questions (16 rounds), in short, plain sentences for
Level 1 learners, with pictures of everyday screens: an inbox, a chat, posts, a
video call, a phishing email. The specification's own examples (Skype, Google+,
Hangouts, Windows Live) no longer exist, so the questions name current free
tools.

**Unit 9 (Level 2)** follows the guide's five tasks: the data model,
formulas and formatting (2C.P4); validation, navigation, conditional formatting
and charts (2C.M3); Apps Script, named ranges, pivot tables and protection
(2C.D3); testing (2C.P5); and feedback and the review (2C.M4, 2D.P6, 2D.M5,
2D.D4). Menu paths are Google Sheets' as the guide gives them. Formula
questions are worked on a small sheet on the projector.

**The data analytics taster (Year 11)** is for a one-off visit, to make data
analytics look like something worth doing next. The opening quiz, "Data is
everywhere", is the icebreaker: 24 quick questions about data in things Year
11s already care about (music stats, games, football's xG, canteen pizza,
streaming recommendations), a little history (Florence Nightingale, John
Snow's cholera map, Moneyball) and a first look at the ideas of the day, each
explanation teaching one. The closing quiz, "Think like a data analyst",
asks about the same ideas with new examples (averages, choosing a chart,
misleading axes, correlation, cleaning data, a spreadsheet formula, privacy)
and ends on the routes into data jobs after Year 11. Its data is invented,
apart from the retold cholera map. It is listed under Level 2, Year 11's level.

**Unit 3 (Level 3)** has a set for each of its 20 weekly topics, written from
that unit's lecture notes and decks in academic-materials
(`modules/l3-aaq-u3-website-development`).

**T Level DSD core (Level 3)** has two sets. The first, "Entity–relationship diagrams",
for core content area 6.10 (data models), written from the deck in
academic-materials (`decks/l3-dsd-core/er-diagrams`) and in its terms:
crow's-foot notation with maximum only (a bar is one, a crow's foot is many),
the music app's ARTIST and TRACK, and the PLAYLIST–ENTRY–TRACK link entity. It
checks one fact in one place, drawing and reading a line's two ends, primary
and foreign keys, which rows the database refuses (the deck's Predict rows,
with the answers its recorded runs gave), where the foreign key goes, deleting
a row that others point at, and resolving a many-to-many line with a link
entity. Its diagrams use the deck's colours: blue for ARTIST, teal for TRACK,
violet for PLAYLIST and gold for a link entity, with a foreign key in the
colour of the key it copies.

The second, "Controlling access to data", has no deck behind it and is written
around a college records system. It checks authentication against
authorisation, read and write permissions, least privilege, role-based access
control (permissions given to roles, swapping roles when someone changes job),
rule-based access control (time and place rules that apply whatever the role,
and telling the two apart), discretionary access, access control lists, audit
logs, separation of duties and why UK GDPR asks for it. It has no pictures.

**CITY2161 (Level 5)** has a session set for each topic, and one longer set, "Machine learning · knowledge check": 30
questions across the module's machine learning topics, written from the
Lecture Companions in academic-materials
(`modules/data-modelling-and-machine-learning`) and in their terms and
examples: paradigms and decision trees on phishing websites (Topic 4),
logistic regression, scaling, boosting and thresholds on spambase (5),
precision, recall, average precision, cross-validation and calibration on
card fraud (6), one-hot encoding and anomaly detection on KDD Cup 1999 (7),
neurons, ReLU and early stopping on phishing hosts (8), never-seen attack
families and the alert budget (9), and shortcut learning, baselines and
evasion (10). Three questions are worked from a picture (a decision tree, a
confusion matrix, loss curves). It plays in the plain style, about 26
minutes; questions take 30 seconds, 40 for the four with arithmetic.

### Writing questions and pictures

Show it, then ask. Level 1 and Level 2 questions assume the student may not
have met the idea or the tool yet, so each one shows what it asks about: the
brief, the research log, the slide, the Google Slides or Google Sheets menu or
panel, the data a formula works on. The answer can be worked out from the
picture, and the explanation teaches the rule. A question that names cells,
ranges or data always shows that data on the projector. Numbered parts in a
picture are offered as "Part 1", "Part 2", so a choice never reads "A: 3".

Each question carries an explanation that gives the reason, not just the
fact. Explanations never name a letter, because the letters are shuffled and
change between a repeated question's two rounds. Every set has rendered pictures: page and slide
mock-ups, Google Slides and Google Sheets screens, spreadsheets, wireframes,
planning documents, code to read and measured diagrams. At Level 1 and Level 2
almost every question has one.

A picture is shown in one question of a set only: seeing the same picture
again, for a different question, reads as a repeat. The one exception is a
worked example on purpose, the orders sheet that the Level 2 formulas set
works every formula on (`WORKED_EXAMPLES` in `sets.test.ts`). To ask two
things about one document, draw a second extract or a close-up.

Pictures are real rendered pages, authored in `scripts/play-figures/<course>.html`
in the style of the course's own materials. They are drawn large (text at 15px
or more, most at 17px) and mostly landscape, because the projector shows a
question's picture in three fifths of the width, scaled to fit under the
heading. Run `npm run play:figures`
(`CHROMIUM_PATH=…` to choose a browser) to render each `<figure data-name>` to
`public/play/<course>/<name>.png` and update `sets/figure-sizes.json`;
`npm run play:figures -- l2-u9` renders only the courses named. No picture
carries a caption or pass/fail label that gives the answer away. Figures are
drawn for low vision as well as a projector: text greys are at least 4.5:1
against their background (most 7:1 or more), and borders, lines and shapes
that carry meaning at least 3:1. The only exceptions are the deliberately
failing choices in the contrast questions (Unit 3's buttons, Unit A4's
slides) and the deliberately hard-to-read slide over a busy picture. Tools
named in questions must be free to use, no paid apps or trials, unless the
qualification requires them.

`sets/sets.test.ts` checks every course and set: each course loads, its
sections have sets, every set id names its course, 12 to 16 questions with 3
to 6 asked twice and no more than 22 rounds (at Levels 4 to 6, 12 to 30
questions and none asked twice; for a session set, 4 to 8 questions and none
asked twice), no picture in two questions of a
set, two to four choices of one kind, a valid answer, an explanation, alt text on every
picture, and that each picture file exists. It also measures the contrast
questions' colours from the figure source, so a question cannot drift from
its picture.

## Tests

- `npm test`: game rules (`game.test.ts`) and question sets (`sets.test.ts`).
- `npm run e2e:play`: a teacher and two phones play a full session through the
  relay in Cloudflare's local runtime, including reloads, removal and ending,
  and the teacher finds sets by level, course and search. Another test checks
  that the answer is shown the moment the last student answers, and that a
  phone that has gone quiet does not hold the room until the clock runs out.
  One more plays a session set through, with a phone that drops out during a
  task. Needs `npm --prefix relay ci` and `npm run build` first.
- `npm --prefix relay test`: the relay on its own (rooms, reconnects, expiry,
  limits, origin checks).

The deploy workflow runs lint, the unit tests, the build and the JavaScript
budgets. No browser tests run there; run `npm run e2e:play` locally before
changing the quiz.
