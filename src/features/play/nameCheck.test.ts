import { describe, expect, it } from "vitest";
import { NICKNAME_ANIMALS, NICKNAME_COLOURS } from "./nicknames";
import { checkName, hasBlockedWord, tidyName } from "./nameCheck";

/** Names that must be refused, each a disguise the checker has to see through. */
const REFUSED = [
  // plain, and in any case
  "Fuck", "fuck", "FUCK", "Shit Head", "Big Cunt", "Bitch", "Wanker", "Twat", "Bellend", "Dickhead", "Bollocks", "Prick",
  // inside other words
  "Fuckface", "Bigfuckerz", "Shithead", "Motherfucker", "Cuntbag", "Megabitch", "Dumbass", "Kickass Kid", "Lardass",
  // digits for letters
  "F4ggot", "Sh1t", "B1tch", "N1gg3r", "C0ck", "P0rn", "5ex", "Fvck", "B00bs", "D1ck", "Wh0re", "Sl4g",
  // gaps closed up
  "F U C K", "f u c k", "Fu Ck", "Sh It", "Fu-ck", "Fu'ck", "B I T C H", "N I G G A",
  // stretched letters
  "Fuuuuck", "Shiiiit", "Niiiigger", "Cuuuunt", "Fuckkkk", "Biiiitch",
  // by sound
  "Phuk", "Phuck", "Kunt", "Fuk", "Sexx", "Biatch", "Beyotch", "Fcuk", "Fuq",
  // backwards
  "Kcuf", "Reggin", "Tnuc",
  // vowels left out
  "Fck", "Btch", "Sht", "Cnt", "Fkn",
  // several at once
  "Ph Uuu K", "Sh 1 T", "Bi7ch", "Wh0r3", "Nigg3r", "Cu Nt", "S H I T", "Fuuuuuuuuuuck", "Kcuf Uoy",
  // accents and wide letters
  "Fück", "Shît", "Ｆｕｃｋ", "Nïgger",
  // sexual
  "Sexy Boi", "Big Boobs", "Tits", "Titties", "Pussy Cat", "Penis", "Horny", "Milf Hunter", "Cum", "Cumface", "Rapist", "Pedo",
  "Paedo", "Nonce", "Thicc", "Onlyfans", "Porn Star", "Dildo", "Nudes",
  // slurs and hate
  "Nigga", "Faggot", "Fag", "Retard", "Spaz", "Mong", "Paki", "Chink", "Tranny", "Coon", "Kike", "Pikey", "Gyppo", "Hitler",
  "Nazi Kid", "Kkk", "Heil", "Dyke", "Homo", "Gay", "Gaylord", "Lesbo", "Queer", "Batty Boy", "Taliban", "Isis",
  // numbers
  "Kid 69", "420 Blaze", "Hitler88", "Boy 1488", "Devil 666",
  // violence, self-harm and drugs
  "Kys", "Kill Yourself", "Kill Me", "Suicide", "Murderer", "School Shooter", "Bomb", "Weed", "Coke", "Cocaine", "Druggie",
  // bullying and pretending to be in charge
  "Ur Mum", "Your Mum", "Yo Mama", "Sam Is Gay", "Sam Smells", "Josh Sucks", "Loser", "Idiot", "Fat", "Ugly Face", "Stupid",
  "Teacher", "Admin", "Mr Smith", "Mrs Jones", "Miss", "Sir", "Dr Who Cares", "Sir Lancelot", "Host", "Moderator",
  // the shape of a name
  "x", "", "  ", "😀 Happy", "Ａ", "Name@mail", "www.site.com", "07700900123", "Bob 1234", "aaaa", "Four Words Is Too", "Hi--There",
  "-Dash", "This name is way too long", "Ꮪhit", "Fuсk",
];

/** Innocent names the checker must let through. */
const ALLOWED = [
  "Scunthorpe", "Essex Lad", "Sussex", "Peacock", "Cockatoo", "Hancock", "Shuttlecock", "Raccoon", "Cocoon", "Grape", "Therapist",
  "Skyscraper", "Classic", "Grass", "Bass Player", "Pass Hit", "Assassin", "Compass", "Title", "Titan", "Petite", "Cucumber",
  "Document", "Analysis", "Canal", "Arsenal Fan", "Dickens", "Medic", "Predict", "Addict", "Benedict", "Torpedo", "Pedometer",
  "Spice", "Spicy", "Spike", "Despicable", "Button", "Butterfly", "Hello", "Shell", "Hellen", "Shoe", "Phoenix", "Pigeon",
  "Cowboy", "Moscow", "Seal", "Monkey", "Harmony", "Kung Fu", "Mia", "Noah", "Zoë", "Jo", "Ali", "Priya", "Sam", "Oliver",
  "Aisha", "Muhammad", "Wang", "Dong", "Nguyen", "Willy", "Jesus", "Hang", "Les", "Nan", "Kokomo", "Coco", "Niger", "Nigeria",
  "Pakistan", "Montenegro", "Mongoose", "Lemongrass", "Badminton", "Dumbledore", "Bombay", "Heroine", "Slavic", "Fuchsia",
  "Cumbria", "Cumberland", "Penistone", "Shiitake", "Racer 7", "Agent 007", "Player 2", "Pixel", "Sunny Day", "Star Lord",
  "Speedy", "Captain Code", "Blue Whale", "Night Owl", "Magic Mango", "Taco Tuesday", "Lancelot", "Missy", "Godzilla",
  "Hostage", "Deadpool", "Dieter", "Rattlesnake", "Bushbaby", "Nuthatch", "Weekend", "Peeling", "Bumblebee", "Kittens",
  "Simple", "Metho", "Method", "Cocktail", "Stable", "Sketch", "Skate", "Hotdog", "Gunther", "Tobacco", "Ketchup", "Rocket",
  "Arsenal", "Mississippi", "Mia-Rose", "O'Neill", "Spiderman", "Batman", "Superman", "Pikachu", "Bulbasaur", "Mario",
  "Big Brain", "Quiz Wizard", "Aryan", "Phuc", "Kumar", "Nigel", "Titus", "Coco", "Assam", "Shellfish", "Lucky 13", "Chocolate", "Cupcake", "Dino Roar", "Shaggy", "Assam Tea", "Hassan", "Cassidy",
];

describe("checkName", () => {
  for (const name of REFUSED) {
    it(`refuses ${JSON.stringify(name)}`, () => {
      expect(checkName(name).ok).toBe(false);
    });
  }
  for (const name of ALLOWED) {
    it(`allows ${JSON.stringify(name)}`, () => {
      expect(checkName(name)).toEqual({ ok: true, name: tidyName(name) });
    });
  }

  it("allows every nickname the game hands out", () => {
    const blocked = NICKNAME_COLOURS.flatMap((c) => NICKNAME_ANIMALS.map((a) => `${c} ${a}`)).filter(hasBlockedWord);
    expect(blocked).toEqual([]);
  });

  it("tidies a name: one space between words, capitals, accents off", () => {
    expect(checkName("  quiz   wizard ")).toEqual({ ok: true, name: "Quiz Wizard" });
    expect(checkName("zoë")).toEqual({ ok: true, name: "Zoe" });
  });

  it("refuses a name already in the room, or a near-copy of one", () => {
    const taken = ["Quiz Wizard", "Amber Fox"];
    expect(checkName("quiz wizard", taken).ok).toBe(false);
    expect(checkName("Quizwizzard", taken).ok).toBe(false);
    expect(checkName("Amb3r F0x", taken).ok).toBe(false);
    expect(checkName("Quiz Witch", taken).ok).toBe(true);
  });

  it("says why, without repeating the word", () => {
    const result = checkName("Fuuuck");
    expect(result).toEqual({ ok: false, reason: "That name isn't allowed. Try another." });
  });
});
