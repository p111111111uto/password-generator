import { useEffect, useState } from "react";
import Password from "./Password.jsx";
import { loadGenerator } from "./python.js";

const MAX_COUNT = 50;
const SLOW_LOAD_MS = 10_000;

const TYPES = [
  { name: "uppercase", label: "Uppercase" },
  { name: "lowercase", label: "Lowercase" },
  { name: "numbers", label: "Numbers" },
  { name: "symbols", label: "Symbols" },
];

const STYLES = [
  { value: "random", label: "Random" },
  { value: "readable", label: "Easy to read" },
];

const DEFAULTS = {
  style: "random",
  count: 1,
  length: 16,
  words: 5,
  uppercase: true,
  lowercase: true,
  numbers: true,
  symbols: true,
  avoid_lookalikes: true,
};

const clampCount = (text) => Math.min(Math.max(Math.round(Number(text)) || 1, 1), MAX_COUNT);

export default function App() {
  const [generate, setGenerate] = useState(null);
  const [failed, setFailed] = useState(false);
  const [slow, setSlow] = useState(false);
  const [options, setOptions] = useState(DEFAULTS);
  const [countText, setCountText] = useState("1");
  const [round, setRound] = useState(0);
  const [result, setResult] = useState(null);

  useEffect(() => {
    loadGenerator().then(
      (fn) => setGenerate(() => fn),
      (error) => {
        console.error(error);
        setFailed(true);
      }
    );

    // Pyodide doesn't report every failed download, so don't say "Loading…" forever.
    const timer = setTimeout(() => setSlow(true), SLOW_LOAD_MS);
    return () => clearTimeout(timer);
  }, []);

  // New passwords whenever an option changes or Regenerate is pressed.
  useEffect(() => {
    if (generate) setResult(generate(options));
  }, [generate, options, round]);

  const set = (changes) => setOptions((current) => ({ ...current, ...changes }));

  const readable = options.style === "readable";
  const size = readable
    ? { name: "words", min: 2, max: 10, unit: "words" }
    : { name: "length", min: 4, max: 64, unit: "characters" };

  return (
    <main>
      <h1>Password Generator</h1>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          setRound(round + 1);
        }}
      >
        <fieldset className="styles">
          <legend className="visually-hidden">Password style</legend>
          {STYLES.map(({ value, label }) => (
            <label key={value}>
              <input
                type="radio"
                name="style"
                value={value}
                checked={options.style === value}
                onChange={() => set({ style: value })}
              />
              {label}
            </label>
          ))}
        </fieldset>

        <div className="size">
          <label htmlFor="size">Length</label>
          <output htmlFor="size">
            {options[size.name]} {size.unit}
          </output>
          <input
            type="range"
            id="size"
            min={size.min}
            max={size.max}
            value={options[size.name]}
            aria-valuetext={`${options[size.name]} ${size.unit}`}
            onChange={(event) => set({ [size.name]: Number(event.target.value) })}
          />
        </div>

        <fieldset className="types">
          <legend className="visually-hidden">Characters to include</legend>
          {TYPES.map(({ name, label }) => (
            <label key={name}>
              <input
                type="checkbox"
                name={name}
                checked={options[name]}
                onChange={(event) => set({ [name]: event.target.checked })}
              />
              {label}
            </label>
          ))}
        </fieldset>

        <div className="extras">
          <label title="Leaves out 1 l I | 0 O and ` ' &quot; , . ; :">
            <input
              type="checkbox"
              name="avoid_lookalikes"
              checked={options.avoid_lookalikes}
              onChange={(event) => set({ avoid_lookalikes: event.target.checked })}
            />
            Avoid look-alikes
          </label>
          <label>
            How many
            <input
              type="number"
              name="count"
              min="1"
              max={MAX_COUNT}
              value={countText}
              onChange={(event) => {
                setCountText(event.target.value);
                set({ count: clampCount(event.target.value) });
              }}
              onBlur={() => setCountText(String(options.count))}
            />
          </label>
        </div>

        <button type="submit" className="primary" disabled={!generate}>
          Regenerate
        </button>
      </form>

      {failed && <p role="alert">Couldn't load the generator. Check your connection and reload the page.</p>}
      {!failed && !result && (
        <p className="loading" role="status">
          {slow ? "Still loading. If this doesn't finish, check your connection and reload the page." : "Loading…"}
        </p>
      )}
      {result?.error && <p role="alert">{result.error}</p>}
      {result?.passwords && (
        <section aria-label="Generated passwords">
          <p className="strength" data-level={result.strength.toLowerCase()}>
            <span className="meter" aria-hidden="true" />
            {result.strength}
          </p>
          <ul className="passwords">
            {result.passwords.map(({ text, lookalikes }, index) => (
              <Password key={`${index} ${text}`} text={text} lookalikes={lookalikes} />
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
