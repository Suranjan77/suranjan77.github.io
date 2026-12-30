import { styleForLevel, type Course, type CourseSection, type QuestionSet, type QuizStyle } from "../types";

/**
 * Every course on the teacher's screen, lowest level first. A course's sets
 * are a separate file, loaded only when a teacher opens that course, so
 * adding a course does not make the teacher's page any heavier.
 */
export const courses: readonly Course[] = [
  {
    id: "l1-a4",
    level: 1,
    qualification: "BTEC Level 1 Introductory Diploma in IT",
    unit: "Unit A4 · Researching a topic",
    scope: "Task 2 in Google Slides, and a final check of both tasks before hand-in",
    load: () => import("./l1-a4").then((m) => m.sections),
  },
  {
    id: "btec-l1-it6",
    level: 1,
    qualification: "BTEC Level 1 Introductory Diploma in IT",
    unit: "Unit IT6 · Using digital communication technologies",
    scope: "Seven topics: digital tools, emails, social media, online meetings and staying safe",
    load: () => import("./btec-l1-it6").then((m) => m.sections),
  },
  {
    id: "l2-u9",
    level: 2,
    qualification: "Level 2 IT",
    unit: "Unit 9 · Spreadsheet development",
    scope: "Assignment 2: build, test and review a Google Sheet",
    load: () => import("./l2-u9").then((m) => m.sections),
  },
  {
    id: "y11-da",
    level: 2,
    qualification: "Year 11 taster day",
    unit: "Taster day · Data analytics",
    scope: "Year 11: a quiz to open the session and one to close it",
    load: () => import("./y11-da").then((m) => m.sections),
  },
  {
    id: "aaq-u3",
    level: 3,
    qualification: "BTEC AAQ IT (Extended Certificate)",
    unit: "Unit 3 · Website development",
    scope: "All 20 weekly topics",
    load: () => import("./aaq-u3").then((m) => m.sections),
  },
  {
    id: "l3-dsd",
    level: 3,
    qualification: "T Level Digital Production, Design and Development",
    unit: "Core · Data",
    scope: "The exam sessions on data, with their questions in order; entity–relationship diagrams; controlling access to data",
    load: () =>
      Promise.all([import("./l3-dsd"), import("./l3-dsd-sessions")]).then(([m, s]) => [
        { title: "Exam sessions", sets: s.sessionSets },
        ...m.sections,
      ]),
  },
  {
    id: "city2117",
    level: 5,
    qualification: "University of Plymouth, at City College Plymouth",
    unit: "CITY2117 · Data structures and algorithms",
    scope: "Four questions for each of the ten sessions",
    load: () => import("./city2117").then((m) => [{ title: "Topics 1 to 10", sets: m.sessionSets }]),
  },
  {
    id: "city2160",
    level: 5,
    qualification: "University of Plymouth, at City College Plymouth",
    unit: "CITY2160 · Advanced software engineering",
    scope: "Four questions for each of the ten sessions",
    load: () => import("./city2160").then((m) => [{ title: "Topics 1 to 10", sets: m.sessionSets }]),
  },
  {
    id: "city2161",
    level: 5,
    qualification: "University of Plymouth, at City College Plymouth",
    unit: "CITY2161 · Data modelling and machine learning for cyber security",
    scope: "Four questions for each of the machine learning sessions, 4 to 10, and a knowledge check of them all",
    load: () =>
      Promise.all([import("./city2161"), import("./city2161-sessions")]).then(([m, s]) => [
        { title: "Topics 4 to 10", sets: s.sessionSets },
        ...m.sections,
      ]),
  },
  {
    id: "city3112",
    level: 6,
    qualification: "University of Plymouth, at City College Plymouth",
    unit: "CITY3112 · High-performance computing",
    scope: "Four questions for each of the nine sessions",
    load: () => import("./city3112").then((m) => [{ title: "Topics 1 to 9", sets: m.sessionSets }]),
  },
];

const loaded = new Map<string, CourseSection[]>();
const loading = new Map<string, Promise<CourseSection[]>>();

export function findCourse(id: string): Course | undefined {
  return courses.find((course) => course.id === id);
}

/** The course a set belongs to, from the start of its id. */
export function courseOfSet(setId: string): Course | undefined {
  return courses.find((course) => setId.startsWith(`${course.id}-`));
}

/** How a set is played: as a session set if it is marked one, otherwise from its course's level. */
export function styleOfSet(setId: string): QuizStyle {
  if (findSet(setId)?.session) return "session";
  return styleForLevel(courseOfSet(setId)?.level ?? 1);
}

/** A course's sections, already loaded, or undefined. */
export function loadedSections(course: Course): CourseSection[] | undefined {
  return loaded.get(course.id);
}

export function loadCourse(course: Course): Promise<CourseSection[]> {
  const done = loaded.get(course.id);
  if (done) return Promise.resolve(done);
  let pending = loading.get(course.id);
  if (!pending) {
    pending = course.load().then(
      (sections) => {
        loaded.set(course.id, sections);
        loading.delete(course.id);
        return sections;
      },
      (error: unknown) => {
        // A failed download can be tried again.
        loading.delete(course.id);
        throw error;
      },
    );
    loading.set(course.id, pending);
  }
  return pending;
}

/** A set from a course that has already been loaded. */
export function findSet(id: string): QuestionSet | undefined {
  const course = courseOfSet(id);
  const sections = course && loaded.get(course.id);
  return sections?.flatMap((section) => section.sets).find((set) => set.id === id);
}

/** A set, loading its course first if need be. */
export async function loadSet(id: string): Promise<QuestionSet | undefined> {
  const course = courseOfSet(id);
  if (!course) return undefined;
  await loadCourse(course);
  return findSet(id);
}
