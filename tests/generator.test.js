// Run with: node --test tests/generator.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const { generate, strength, LOOKALIKES } = require("../assets/js/generator.js");

const defaults = {
  style: "random",
  count: 1,
  length: 16,
  words: 5,
  uppercase: true,
  lowercase: true,
  numbers: true,
  symbols: true,
  avoidLookalikes: true,
};
const make = (options) => generate({ ...defaults, ...options });
const hasLookalike = (password) => [...password].some((char) => LOOKALIKES.includes(char));

test("makes the requested number of passwords at the requested length", () => {
  for (const length of [4, 16, 64]) {
    const { passwords } = make({ count: 50, length });
    assert.equal(passwords.length, 50);
    assert.ok(passwords.every((password) => password.length === length));
    assert.equal(new Set(passwords).size, 50);
  }
});

test("look-alikes never appear while they are being avoided", () => {
  for (const style of ["random", "readable"]) {
    for (const lowercase of [true, false]) {
      const { passwords } = make({ style, lowercase, count: 2000 });
      assert.ok(!passwords.some(hasLookalike));
    }
    assert.ok(make({ style, count: 2000, avoidLookalikes: false }).passwords.some(hasLookalike));
  }
});

test("random passwords use every chosen character type and no others", () => {
  const types = { uppercase: /[A-Z]/, lowercase: /[a-z]/, numbers: /[0-9]/, symbols: /[^A-Za-z0-9]/ };
  const names = Object.keys(types);
  for (let mask = 1; mask < 16; mask++) {
    const chosen = Object.fromEntries(names.map((name, i) => [name, Boolean(mask & (1 << i))]));
    for (const password of make({ ...chosen, count: 200, length: 4 }).passwords) {
      for (const name of names) assert.equal(types[name].test(password), chosen[name], password);
    }
  }
});

test("readable passwords follow the chosen character types", () => {
  const check = (options, pattern) => {
    for (const password of make({ style: "readable", words: 2, count: 200, ...options }).passwords) {
      assert.match(password, pattern);
    }
  };
  check({}, /^[A-Z][a-z]+\d-[A-Z][a-z]+\d$/);
  check({ uppercase: false }, /^[a-z]+\d-[a-z]+\d$/);
  check({ lowercase: false }, /^[A-Z]+\d-[A-Z]+\d$/);
  check({ numbers: false }, /^[A-Z][a-z]+-[A-Z][a-z]+$/);
  check({ symbols: false }, /^[A-Z][a-z]+\d[A-Z][a-z]+\d$/);
});

test("impossible choices are explained", () => {
  const none = { uppercase: false, lowercase: false, numbers: false, symbols: false };
  assert.throws(() => make(none), /at least one/);
  assert.throws(() => make({ ...none, style: "readable", numbers: true }), /uppercase or lowercase/);
});

test("entropy is exact and strength follows it", () => {
  const digits = { uppercase: false, lowercase: false, symbols: false, avoidLookalikes: false };
  assert.ok(Math.abs(make({ ...digits, length: 6 }).bits - Math.log2(1e6)) < 1e-9);
  // Four characters covering digits and lowercase: 36^4 - 26^4 - 10^4 possibilities.
  const mixed = make({ ...digits, lowercase: true, length: 4 }).bits;
  assert.ok(Math.abs(mixed - Math.log2(36 ** 4 - 26 ** 4 - 10 ** 4)) < 1e-9);

  assert.deepEqual([49.9, 50, 69.9, 70].map(strength), ["Weak", "Average", "Average", "Strong"]);
  assert.equal(make({ length: 8 }).strength, "Weak");
  assert.equal(make().strength, "Strong");
  assert.equal(make({ style: "readable", words: 2 }).strength, "Weak");
  assert.equal(make({ style: "readable" }).strength, "Strong");
});

test("characters are drawn evenly", () => {
  const { passwords } = make({
    uppercase: false, lowercase: false, symbols: false, avoidLookalikes: false, length: 64, count: 2000,
  });
  const counts = Array(10).fill(0);
  for (const digit of passwords.join("")) counts[digit]++;
  // 12,800 expected each; 5% is about six standard deviations.
  assert.ok(counts.every((n) => Math.abs(n - 12800) < 640), String(counts));
});
