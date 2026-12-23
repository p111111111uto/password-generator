import { useEffect, useRef, useState } from "react";

export default function Password({ text, lookalikes }) {
  const textRef = useRef(null);
  const [copyLabel, setCopyLabel] = useState("Copy");

  useEffect(() => {
    if (copyLabel === "Copy") return;
    const timer = setTimeout(() => setCopyLabel("Copy"), 2000);
    return () => clearTimeout(timer);
  }, [copyLabel]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopyLabel("Copied");
    } catch {
      // Clipboard blocked by the browser: select the text so it can be copied by hand.
      getSelection().selectAllChildren(textRef.current);
      setCopyLabel("Press Ctrl/⌘+C");
    }
  }

  const marked = new Set(lookalikes.map(({ char }) => char));

  return (
    <li>
      <div className="password-line">
        <span className="password" translate="no" ref={textRef}>
          {[...text].map((char, index) => (marked.has(char) ? <mark key={index}>{char}</mark> : char))}
        </span>
        <button type="button" onClick={copy}>
          <span aria-live="polite">{copyLabel}</span>
        </button>
      </div>
      {lookalikes.length > 0 && (
        <ul className="spelled-out" aria-label="Easily mistaken characters">
          {lookalikes.map(({ char, name }) => (
            <li key={char}>
              <mark>{char}</mark> = {name}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
