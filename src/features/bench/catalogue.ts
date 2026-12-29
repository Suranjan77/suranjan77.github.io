/**
 * The programming sessions: public titles, purposes, and their steps. `chapters` groups the steps into the few
 * stages that the menu shows. The curriculum reads titles, purposes and steps from here.
 */
export const catalogue = {
  TopicOne: {
    slug: "counting-work", title: "Counting the work in a search",
    description: "Counting comparisons shows how much extra work it takes to find duplicates as a shop’s catalogue grows.",
    chapters: [["Compare every pair", 3], ["Double the cards", 1], ["Sort into trays", 2], ["Choose a method", 2]],
    parts: [
      ["pairs", "Compare by hand"],
      ["pairs-code", "Write the loops"],
      ["break", "Find a missed pair"],
      ["boxes", "Double the cards"],
      ["trays", "Fill the trays by hand"],
      ["trays-code", "Write the tray code"],
      ["word", "List or set"],
      ["choose", "Pick one for a busy till"],
    ],
  },
  TopicTwo: {
    slug: "arrays", title: "Arrays and dynamic arrays",
    description: "A fitness watch needs to find a reading by time and make room for new ones without losing earlier readings.",
    chapters: [["Find a reading", 2], ["Make more room", 2], ["Share one list", 1], ["Copy less", 3]],
    parts: [
      ["strip", "Pick a slot"],
      ["jump", "From minute to index"],
      ["block", "Move to a bigger block"],
      ["lost", "Find the lost letter"],
      ["names", "Two names, one list"],
      ["draw", "Sketch the copying"],
      ["rule", "Choose the rule"],
      ["choose", "Plan a longer hike"],
    ],
  },
  ThreadSession: {
    slug: "shared-memory", title: "Counting together in shared memory",
    description: "Workers updating the same total can overwrite each other’s changes. Coordinating their steps keeps every vote or ticket in the count.",
    chapters: [["Add up together", 2], ["Lose a count", 3], ["Avoid the queue", 2], ["Choose a method", 1]],
    parts: [
      ["sum", "Add in pairs"],
      ["sum-code", "Make workers wait"],
      ["race", "Lose one by hand"],
      ["count-code", "Fix the counter"],
      ["seat", "Sell one seat twice"],
      ["votes", "Count privately first"],
      ["order", "Put the steps in order"],
      ["choose", "Count errors in a huge log"],
    ],
  },
} as const;
