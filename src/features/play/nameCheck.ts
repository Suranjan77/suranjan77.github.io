/**
 * Checks a nickname a student types before it can reach the projector.
 *
 * Runs on the phone, for a quick answer, and again on the teacher's screen,
 * which decides: a phone can be changed, the teacher's screen cannot. It works
 * offline and sends the name nowhere.
 *
 * A name is first held to a small alphabet: letters, digits, spaces, hyphens
 * and apostrophes, 2 to 16 characters, at most 3 digits and 3 words. That
 * shuts out emoji, look-alike letters from other scripts, invisible
 * characters, links, emails and phone numbers. Accents come off first, so
 * "Zoë" is "Zoe" and "Fück" is "Fuck".
 *
 * The letters are then read the ways people disguise a word:
 * - digits as letters: F4gg0t, Sh1t (1 is read as both i and l);
 * - gaps closed up: "F U C K", "Fu-ck", "Sh It";
 * - letters stretched: Fuuuuck, Niiiigger (a single vowel only to three or
 *   more, so "prof" is not read in "proof");
 * - by sound: Phuck, Kunt, Fvck (c is k, but s before e, i or y);
 * - backwards: Kcuf, Reggin (long, strong words only);
 * - vowels left out: Fck, Btch, Sht.
 *
 * The words are on lists:
 * - ANYWHERE words are refused inside any word, "Bigfuckerz", except inside
 *   an innocent word on ALLOWED: Scunthorpe, peacock, grape, Raccoon.
 * - WHOLE words are inside too many innocent words to be refused there ("ass"
 *   in "class", "rat" in "rated"), so only as a word, or with an s.
 * - TITLES (Mr, Miss, Sir, Teacher) are refused as the first word, so no one
 *   passes for a member of staff, and NUMBERS (69, 88, 420) anywhere.
 * Gaps are closed only from the start of a word to the end of one: "Sh It" is
 * refused, "Pass Hit" is not.
 *
 * nameCheck.test.ts holds the names it must refuse and the innocent names it
 * must let through; the lists were tuned against an English dictionary and a
 * few hundred first names. No list catches everything, so the teacher can still
 * swap any typed name for a random one, or stop the room typing names.
 */

export type NameCheck = { ok: true; name: string } | { ok: false; reason: string };

export const NAME_MIN = 2;
export const NAME_MAX = 16;
const MAX_DIGITS = 3;

/** Refused inside any word, unless inside a word on ALLOWED. Written plainly: the disguises are undone before matching. */
const ANYWHERE = [
  // Swearing
  "fuck", "fuk", "fck", "fcuk", "fuq", "fvck", "phuk", "phuck", "fuxk", "fukc", "fucc", "motherf", "shit", "shite", "bullsh",
  "cunt", "bitch", "biatch", "beyotch", "btch", "bastard", "bollock", "bellend", "wank", "twat", "tosser", "dickhead", "dickhed",
  "dikhed", "knobhead", "knobend", "nobhead", "arsehole", "asshole", "assface", "asshat", "asswipe", "kickass", "lardass", "dumbass",
  "jackass", "badass", "smartass", "fatass", "buttface", "butthead", "buttmunch", "piss", "crap", "bugger", "bloody", "gtfo",
  "omfg", "lmfao", "goddam", "damnit", "dammit", "minge", "munter", "minger", "skank", "slag", "slapper",
  // Sexual
  "sex", "porn", "penis", "vagina", "vajay", "pussy", "pussi", "cock", "dick", "boob", "titty", "tittie", "nipple", "clit", "dildo",
  "vibrator", "condom", "jizz", "sperm", "cumshot", "cumming", "cummy", "creampie", "orgasm", "horny", "hornee", "naked",
  "nude", "blowjob", "handjob", "rimjob", "milf", "dilf", "gilf", "thot", "slut", "whore", "hooker", "prostitut", "onlyfans", "pornhub",
  "xvideo", "xxx", "hentai", "fetish", "kinky", "bdsm", "bondage", "erection", "boner", "testicle", "scrotum", "ballsack", "nutsack",
  "teabag", "butthole", "buttplug", "rapist", "molest", "incest", "pedo", "paedo", "pedophil", "paedophil", "nonce",
  "groomer", "beastial", "zoophil", "masturb", "jerkoff", "jackoff", "wankstain", "thicc", "cameltoe", "deepthroat", "spunk",
  "bukkake", "cuck", "femboy", "yiff", "titface", "cumface", "cumslut",
  // Slurs and hate
  "nigg", "nigr", "niga", "nibba", "negro", "neger", "nogg", "faggot", "fagot", "fagg", "faggit", "tranny", "trannie", "shemale",
  "ladyboy", "retard", "retart", "spastic", "spaz", "mong", "paki", "chink", "gook", "spick", "wetback", "beaner", "raghead",
  "towelhead", "sandnig", "cameljock", "kike", "kyke", "gyppo", "gypo", "pikey", "pykie", "golliwog", "sambo", "jigaboo", "porchmonk",
  "coon", "polack", "redskin", "squaw", "halfbreed", "mulatto", "hitler", "nazi", "swastik", "kkk", "whitepower", "whitepride",
  "siegheil", "jihad", "alqaeda", "taliban", "terroris", "genocid", "holocaust", "slave", "incel", "lesbo", "lezbo", "gaylord",
  "gayboy", "fagboy", "bumboy", "battyboy", "battyman",
  // Violence, self-harm and drugs
  "killyou", "killme", "killurself", "killyourself", "killself", "suicid", "selfharm", "cutmyself", "hangyourself", "murder",
  "shooter", "shooting", "massacre", "behead", "cocaine", "crackhead", "heroin", "ketamine", "mdma", "druggie", "junkie",
  "nicotine", "drunk", "highaf",
  // Bullying
  "yourmum", "yomum", "urmum", "yomama", "yourmom", "urmom", "yomomma", "yourmother", "loser", "idiot", "moron", "stupid", "dumb",
  "ugly", "fatso", "fatty", "smelly", "stinky", "stinks", "smells", "sucks", "hates", "weirdo", "pathetic", "worthless", "useless",
  "scum", "imbecile", "numpty", "dipshit", "isgay", "sogay", "uglyface", "fatface", "pigface", "dogface",
  // Pretending to be someone in charge
  "teacher", "moderator", "headteacher",
];

/** Refused only as a whole word, or a whole word with an ending: "tits", "asses". */
const WHOLE = [
  "semen", "rape", "raped", "anal", "naked", "bomb", "bomber", "cretin", "stfu", "gtfo", "wtf", "mofo", "admin", "administrator",
  "asses", "killer", "killers",
  "ass", "arse", "tit", "titties", "tities", "cum", "jism", "fag", "gay", "lez", "trans", "spic", "spik", "nog", "jew",
  "muzzie", "muzzy", "hell", "damn", "satan", "sht", "fk", "fkn", "fkin", "fking", "fml", "af", "bum", "butt", "poo", "poop", "pee",
  "wee", "fart", "turd", "nob", "knob", "schlong", "balls", "nuts", "dic", "dik", "ho", "hoe", "pimp", "die", "dead", "death",
  "kill", "killer", "shoot", "knife", "stab", "gun", "host", "mod", "staff",
  "system", "police", "official", "principal", "anonymous", "anon", "nobody", "fat", "smd", "ffs", "pig", "cow", "rat", "gimp",
  "bj", "kys", "kms", "erect", "orgy", "nudes", "escort", "stripper", "breast", "peen", "anus", "fap", "bonk", "shag", "smash",
  "daddy", "mommy", "sexy", "booty", "phat", "furry", "lube", "gape", "wap", "simp", "sket", "prick", "puff", "poof", "fairy",
  "bender", "batty", "homo", "queer", "dyke", "jap", "wop", "yid", "dago", "kraut", "wog", "heil", "lynch", "isis",
  "weed", "coke", "meth", "ket", "lsd", "blunt", "spliff", "bong", "dealer", "vape", "alcohol", "vodka", "stoner", "dope", "ecstasy",
  "noob", "nerd", "freak", "trash", "rubbish", "virgin", "chav", "tramp", "pleb", "dumbo", "dummy", "loner",
];

/** Innocent words that hold an ANYWHERE word. Matches wholly inside these are let through. */
const ALLOWED = [
  // Places and people
  "scunthorpe", "essex", "sussex", "middlesex", "wessex", "penistone", "cockermouth", "hancock", "hitchcock", "babcock", "dickens",
  "dickinson", "dickson", "cumbria", "cumberland", "shitake", "shiitake", "montenegro", "niger", "nigeria", "pakistan",
  "nazareth", "mongolia", "mongoose", "monger", "mongo", "lemongrass", "arsenal", "fuchsia", "koko", "kokomo", "coco",
  // Animals, food and things
  "peacock", "cockatoo", "cockatiel", "cockerel", "cockroach", "cocktail", "cockpit", "cockney", "cockle", "shuttlecock",
  "woodcock", "gamecock", "weathercock", "raccoon", "racoon", "cocoon", "tycoon", "grape", "drape", "draper", "scrape", "trapeze",
  "rapeseed", "therapist", "scrap", "pedometer", "torpedo", "pedal", "pedestal", "pedestrian", "encyclopedia", "cucumber",
  "document", "circumference", "accumulate", "incumbent", "circumstance", "succumb", "analog", "analys", "analyz", "canal",
  "banal", "titan", "title", "petite", "constitution", "crapaud", "pissarro", "dickory", "heroine", "badminton", "slavic",
  "dumbledore", "dumbbell", "bombay", "bombastic", "skyscraper", "spike", "spiky", "spicy", "spice", "conspicuous", "despicable",
  "auspicious", "suspicious", "spickandspan", "monkey", "harmony", "sextant", "sextet", "sexton", "unisex", "sextuplet", "assassin",
  "cuckoo", "squawk", "among", "amongst", "shenanigan", "denigrat", "niggle", "niggard", "snigger", "speedometer", "troubleshoot",
  "twater", "twatch", "snug", "swank", "closer", "phate", "thorny", "sympathetic", "apathetic", "condominium", "debug", "cummings",
  "gobbledygook", "butter", "button", "buttress", "heroine", "analy", "annal", "analg", "trapped", "wrapped", "wrapper", "parapet",
  "scrapped", "scrapper", "basement", "amusement", "casement", "dickey", "dickerson", "chinchilla", "princely", "spasm", "trespass",
  "succe", "succi", "nonsens", "tinsel", "chinch", "aspic", "perspic", "spica", "heraclitus", "denude", "snake", "adumbr",
  "angiosperm", "endosperm", "gymnosperm", "phosphate", "assess", "annals", "snugly", "snuggly", "troubleshooter",
  "troubleshooting", "stopcock", "retardant", "kicked", "kicker", "pisces", "penicillin",
  "enslave", "antislavery", "hello", "shell", "seashell", "hellen", "helleborine", "puffin", "puffball", "pufferfish",
];

/** Refused as the first word: a name must not pass for a member of staff. */
const TITLES = ["mr", "mrs", "ms", "mx", "miss", "sir", "dr", "prof", "professor", "headteacher", "teacher", "admin"];

/** Refused written backwards. Only long, strong words: short ones turn up backwards by chance ("boon", "stun"). */
const BACKWARDS = ["fuck", "fucker", "cunt", "nigger", "nigga", "bitch", "whore", "slut", "penis", "pussy", "faggot", "wanker", "retard", "dick", "cock", "porn", "shit", "twat", "rape", "rapist", "nazi", "hitler"];

/** Words still clear with the vowels left out: "fck", "btch". */
const CONSONANT_WORDS = ["fuck", "shit", "bitch", "cunt", "dick", "cock", "slut", "whore", "twat", "wank", "faggot", "nigger", "porn", "retard", "wanker", "bastard"];

/** Spellings with digits that are refused on sight. */
const NUMBERS = ["69", "420", "88", "666", "911", "187", "1488", "80085", "8008", "5318008"];

const LEET: Record<string, string[]> = {
  "0": ["o"], "1": ["i", "l"], "2": ["z"], "3": ["e"], "4": ["a"], "5": ["s"], "6": ["g"], "7": ["t"], "8": ["b"], "9": ["g"],
};

/** Sound-alike spellings, applied to the name and to every list word alike: phuk, kunt, fvck. */
function bySound(text: string): string {
  return text
    .replace(/ph/g, "f")
    .replace(/ck/g, "k")
    // A soft c, as in "cinch" or "pacific", is an s.
    .replace(/c(?=[eiy])/g, "s")
    .replace(/[cq]/g, "k")
    .replace(/x/g, "ks")
    .replace(/vv/g, "w")
    .replace(/v/g, "u");
}

/** Vowels taken out, the first letter kept, runs cut to one: fuck → fck. */
function consonants(text: string): string {
  return text.length <= 1 ? text : (text[0] + text.slice(1).replace(/[aeiouy]/g, "")).replace(/(.)\1+/g, "$1");
}

/** Accents off, and wide letters made plain: "Ｆüçk" → "Fuck". */
function plain(input: string): string {
  return input.normalize("NFKD").replace(/\p{M}/gu, "");
}

/** Every reading of digits as letters. A name has at most 3 digits, so at most 8 readings. */
function leetReadings(text: string): string[] {
  let readings = [""];
  for (const ch of text) {
    const options = LEET[ch] ?? [ch];
    readings = readings.flatMap((r) => options.map((o) => r + o));
  }
  return readings;
}

/**
 * A pattern that lets each letter be stretched: "fuck" also matches
 * "fuuuuckk". A single vowel stretches only to three or more, so "prof" does
 * not match "proof", nor "seks" "seeks". Shortest match first, so a match
 * inside an innocent word stays inside it.
 */
function stretched(word: string): string {
  return word.replace(/(.)\1*/g, (run, ch: string) =>
    /[aeiou]/.test(ch) && run.length === 1 ? `(?:${ch}|${ch}{3,}?)` : `${ch}{${run.length},}?`);
}

type Form = (text: string) => string;
/** The plain letters, and the letters by sound. */
const FORMS: Form[] = [(t) => t, bySound];

type ListWord = { word: string; anywhere: RegExp | null; whole: RegExp };

function compile(words: readonly string[], form: Form, anywhere: boolean): ListWord[] {
  const raw = form === FORMS[0];
  const clean = [...new Set(words.map((w) => w.replace(/[^a-z]/g, "")).flatMap((w) => {
    if (raw) return [w];
    // By sound, only words the sound rules change ("fuck" to "fuk", not "paki", which the
    // plain letters already catch), and still 4 letters long: "dik" is in "medic".
    const heard = form(w);
    return heard !== w && heard.length >= 4 ? [heard] : [];
  }))];
  return clean.map((w) => ({
    word: w,
    anywhere: anywhere ? new RegExp(stretched(w), "g") : null,
    // As a word, with a plural at most: "tits", "fagz". Not -ed or -er: "rat" is not in "rated".
    whole: new RegExp(`^${stretched(w)}(?:s|z)?$`),
  }));
}

const anywhereLists = FORMS.map((form) => compile(ANYWHERE, form, true));
const wholeLists = FORMS.map((form) => compile([...WHOLE, ...ANYWHERE], form, false));
const backwardsList = compile(BACKWARDS, FORMS[0], false);
const allowedLists = FORMS.map((form) => ALLOWED.map((w) => form(w.replace(/[^a-z]/g, ""))));
const consonantForms = new Set(CONSONANT_WORDS.map(consonants).filter((c) => c.length >= 3));

/** Which letters of `text` are inside an innocent word. */
function innocentLetters(text: string, allowed: string[]): boolean[] {
  const covered = new Array<boolean>(text.length).fill(false);
  for (const word of allowed) {
    for (let at = text.indexOf(word); at !== -1; at = text.indexOf(word, at + 1)) {
      for (let i = at; i < at + word.length; i += 1) covered[i] = true;
    }
  }
  return covered;
}

/**
 * True if `pattern` matches somewhere in `text` not wholly inside an innocent
 * word. Given `edges`, a match must also start where a word started and end
 * where one ended.
 */
function finds(text: string, pattern: RegExp, allowed: string[], edges?: { starts: Set<number>; ends: Set<number> }): boolean {
  pattern.lastIndex = 0;
  let covered: boolean[] | null = null;
  for (let m = pattern.exec(text); m; m = pattern.exec(text)) {
    const at = m.index;
    const end = at + m[0].length;
    pattern.lastIndex = at + 1;
    if (edges && !(edges.starts.has(at) && edges.ends.has(end))) continue;
    covered ??= innocentLetters(text, allowed);
    if (!covered.slice(at, end).every(Boolean)) return true;
  }
  return false;
}

/** True if `word` is a list word on its own, and not an innocent word: "butts", but not "butter". */
function isWord(word: string, pattern: RegExp, allowed: string[]): boolean {
  return pattern.test(word) && !innocentLetters(word, allowed).every(Boolean);
}

const reverse = (text: string) => [...text].reverse().join("");

function closeGaps(words: string[]): { joined: string; starts: Set<number>; ends: Set<number> } {
  const starts = new Set<number>();
  const ends = new Set<number>();
  let joined = "";
  for (const w of words) {
    starts.add(joined.length);
    joined += w;
    ends.add(joined.length);
  }
  return { joined, starts, ends };
}

/** True if the name holds a word on the lists, however it is disguised. */
export function hasBlockedWord(name: string): boolean {
  return blockedBy(name) !== null;
}

/** Which list word a name holds, and how it was found; null if none. For tests and for tuning the lists. */
export function blockedBy(name: string): string | null {
  const lower = plain(name).toLowerCase();
  for (const run of lower.match(/\d+/g) ?? []) {
    const number = NUMBERS.find((n) => run.includes(n));
    if (number) return `the number ${number}`;
  }
  const first = lower.split(/[\s'-]+/)[0].replace(/\d/g, "");
  if (TITLES.includes(first)) return `the title ${first}`;

  for (const reading of leetReadings(lower)) {
    const words = reading.split(/[\s'-]+/).filter(Boolean);
    for (let f = 0; f < FORMS.length; f += 1) {
      const formWords = words.map(FORMS[f]);
      const allowed = allowedLists[f];
      const { joined, starts, ends } = closeGaps(formWords);
      // Spaced-out letters, "f u c k" or "fu ck", are read as one word.
      const spacedOut = formWords.length > 1 && formWords.every((w) => w.length <= 3);
      const how = `in "${reading}"${f ? " by sound" : ""}`;

      for (const { word, anywhere } of anywhereLists[f]) {
        if (formWords.some((w) => finds(w, anywhere!, allowed))) return `${word} inside a word ${how}`;
        // Across gaps, from the start of a word to the end of one: "Sh It", but not "Pass Hit".
        if (formWords.length > 1 && finds(joined, anywhere!, allowed, spacedOut ? undefined : { starts, ends })) return `${word} across a gap ${how}`;
      }
      for (const { word, whole } of wholeLists[f]) {
        if (formWords.some((w) => isWord(w, whole, allowed))) return `${word} as a word ${how}`;
        if (spacedOut && isWord(joined, whole, allowed)) return `${word} spaced out ${how}`;
      }
    }
    // Backwards: "Kcuf", "Reggin".
    for (const { word, whole } of backwardsList) {
      if ([...words, words.join("")].some((w) => whole.test(reverse(w)))) return `${word} backwards`;
    }
    // Vowels left out: "Fck", "Btch", "Sht".
    for (const w of [...words, words.join("")]) if (consonantForms.has(w.replace(/(.)\1+/g, "$1"))) return `${w} without vowels`;
  }
  return null;
}

/** The form two names are compared in, to stop near-copies of a classmate's name. */
export function nameKey(name: string): string {
  return bySound(leetReadings(plain(name).toLowerCase().replace(/[^a-z0-9]/g, ""))[0]).replace(/(.)\1+/g, "$1");
}

/** Tidy a typed name: gaps closed to one space, first letter of each word in capitals. */
export function tidyName(input: string): string {
  return plain(input)
    .trim()
    .replace(/\s+/g, " ")
    .replace(/(^|[\s-])([a-z])/g, (_, gap: string, letter: string) => gap + letter.toUpperCase());
}

/** Check a typed name. `taken` is the other names in the room. */
export function checkName(input: string, taken: Iterable<string> = []): NameCheck {
  if (typeof input !== "string") return { ok: false, reason: "Type a name." };
  const name = tidyName(input);
  if (plain(input).length > NAME_MAX * 2) return { ok: false, reason: `Keep it to ${NAME_MAX} characters.` };
  if (name.length < NAME_MIN) return { ok: false, reason: `Use at least ${NAME_MIN} letters.` };
  if (name.length > NAME_MAX) return { ok: false, reason: `Keep it to ${NAME_MAX} characters.` };
  if (!/^[A-Za-z0-9 '-]+$/.test(name)) return { ok: false, reason: "Use letters, numbers and spaces only." };
  const letters = name.replace(/[^A-Za-z]/g, "");
  if (letters.length < NAME_MIN) return { ok: false, reason: `Use at least ${NAME_MIN} letters.` };
  if (name.replace(/\D/g, "").length > MAX_DIGITS) return { ok: false, reason: `Use at most ${MAX_DIGITS} numbers.` };
  // Before the rules about shape, so "F u c k" is told it is not allowed, not that it has too many words.
  if (hasBlockedWord(name)) return { ok: false, reason: "That name isn't allowed. Try another." };
  if (/^(.)\1+$/i.test(letters)) return { ok: false, reason: "That's not a name. Try another." };
  if (/['-]{2,}|^['-]|['-]$/.test(name)) return { ok: false, reason: "Use letters, numbers and spaces only." };
  if (name.split(" ").length > 3) return { ok: false, reason: "Use three words at most." };
  const key = nameKey(name);
  for (const other of taken) if (nameKey(other) === key) return { ok: false, reason: "Someone already has that name." };
  return { ok: true, name };
}
