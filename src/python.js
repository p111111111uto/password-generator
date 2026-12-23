import { loadPyodide } from "pyodide";
import generatorSource from "../python/generator.py?raw";
import words from "../python/words.txt?raw";

async function start() {
  const python = await loadPyodide({ indexURL: new URL("pyodide/", document.baseURI).href });
  python.FS.writeFile("words.txt", words);
  python.FS.writeFile("generator.py", generatorSource);
  const generator = python.pyimport("generator");

  // Returns { passwords, bits, strength }, or { error } if the options can't work.
  return (options) => {
    try {
      const result = generator.generate.callKwargs(options);
      const value = result.toJs({ dict_converter: Object.fromEntries });
      result.destroy();
      return value;
    } catch (error) {
      if (error.type !== "ValueError") throw error;
      return { error: error.message.trim().split("ValueError: ").pop() };
    }
  };
}

let started;

// Start Python once, however many times this is called.
export const loadGenerator = () => (started ??= start());
