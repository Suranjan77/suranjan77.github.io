/**
 * Lessons drawn by the field: their pages use LessonHud, and their scenes
 * render with HudSceneLayout. Server-safe (no "use client"), so the lesson
 * page can choose its layout at build time.
 */
const hudLessons: ReadonlySet<string> = new Set(["matrices-as-transformations"]);

export const isHudLesson = (slug: string): boolean => hudLessons.has(slug);
