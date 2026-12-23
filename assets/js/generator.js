// Password generation and strength maths. No page access in here, so it can be
// tested with Node (see tests/generator.test.js).
const PasswordGenerator = (() => {
  const wordList = typeof WORDS !== "undefined" ? WORDS : require("./wordlist.js");

  const CHARACTERS = {
    uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    lowercase: "abcdefghijklmnopqrstuvwxyz",
    numbers: "0123456789",
    symbols: "!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~",
  };

  // Never generated while "avoid look-alikes" is on.
  const LOOKALIKES = "0O1lI|`'\",.;:";

  // Highlighted and spelled out whenever they appear in a password.
  const SPELLED_OUT = {
    0: "zero",
    O: "capital o",
    1: "one",
    l: "lowercase L",
    I: "capital i",
    "|": "vertical bar",
    2: "two",
    Z: "capital z",
    5: "five",
    S: "capital s",
    6: "six",
    G: "capital g",
    8: "eight",
    B: "capital b",
    "`": "backtick",
    "'": "apostrophe",
    '"': "double quote",
    ",": "comma",
    ".": "period",
    ";": "semicolon",
    ":": "colon",
  };

  const isClear = (text) => ![...text].some((char) => LOOKALIKES.includes(char));

  // Uniform random integer from 0 to max - 1. Values past the last full multiple
  // of max are redrawn, because a plain "% max" would favour low numbers.
  function randomInt(max) {
    const limit = Math.floor(2 ** 32 / max) * max;
    const buffer = new Uint32Array(1);
    do {
      crypto.getRandomValues(buffer);
    } while (buffer[0] >= limit);
    return buffer[0] % max;
  }

  const pick = (items) => items[randomInt(items.length)];

  function characterSets(options) {
    return Object.keys(CHARACTERS)
      .filter((type) => options[type])
      .map((type) =>
        [...CHARACTERS[type]].filter((char) => !options.avoidLookalikes || isClear(char))
      );
  }

  function randomPlan(options) {
    const sets = characterSets(options);
    if (!sets.length) throw new Error("Choose at least one character type.");
    const pool = sets.flat();

    // Bits of entropy, discounting the passwords that are rejected below for
    // missing a chosen character type (inclusion-exclusion over the sets).
    let accepted = 0;
    for (let mask = 0; mask < 2 ** sets.length; mask++) {
      const left = sets.filter((_, i) => mask & (1 << i));
      const size = pool.length - left.flat().length;
      accepted += (-1) ** left.length * (size / pool.length) ** options.length;
    }

    return {
      bits: options.length * Math.log2(pool.length) + Math.log2(accepted),
      create() {
        let password;
        do {
          password = Array.from({ length: options.length }, () => pick(pool));
        } while (!sets.every((set) => password.some((char) => set.includes(char))));
        return password.join("");
      },
    };
  }

  function readablePlan(options) {
    if (!options.uppercase && !options.lowercase) {
      throw new Error("Readable passwords are made of words, so turn on uppercase or lowercase.");
    }

    let words = wordList;
    if (options.uppercase) {
      words = words.map((word) =>
        options.lowercase ? word[0].toUpperCase() + word.slice(1) : word.toUpperCase()
      );
    }
    if (options.avoidLookalikes) words = words.filter(isClear);

    const digits = options.numbers
      ? characterSets({ numbers: true, avoidLookalikes: options.avoidLookalikes })[0]
      : [""];

    return {
      bits: options.words * (Math.log2(words.length) + Math.log2(digits.length)),
      create: () =>
        Array.from({ length: options.words }, () => pick(words) + pick(digits)).join(
          options.symbols ? "-" : ""
        ),
    };
  }

  function strength(bits) {
    if (bits < 50) return "Weak";
    if (bits < 70) return "Average";
    return "Strong";
  }

  // options: { style: "random" | "readable", count, length, words,
  //            uppercase, lowercase, numbers, symbols, avoidLookalikes }
  function generate(options) {
    const plan = options.style === "readable" ? readablePlan(options) : randomPlan(options);
    return {
      passwords: Array.from({ length: options.count }, plan.create),
      bits: plan.bits,
      strength: strength(plan.bits),
    };
  }

  return { generate, strength, LOOKALIKES, SPELLED_OUT };
})();

if (typeof module !== "undefined") module.exports = PasswordGenerator;
