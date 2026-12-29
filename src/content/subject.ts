/** Older links ask for computing, which is now three subjects. Kept apart from the library, so that the browser does not load every lesson. */
export const inSubject = (subject: { id: string }, wanted: string) =>
  !wanted || subject.id === wanted || (wanted === "computing" && ["dsa", "hpc", "software"].includes(subject.id));
