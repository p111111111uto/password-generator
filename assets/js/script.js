const form = document.querySelector("#options");
const results = document.querySelector("#results");
const list = document.querySelector("#passwords");
const rowTemplate = document.querySelector("#password-row");
const errorText = document.querySelector("#error");
const announcer = document.querySelector("#status");

// namedItem, because form.elements.length is the number of controls, not our slider.
const field = (name) => form.elements.namedItem(name);

function readOptions() {
  const { min, max } = field("count");
  const count = Math.round(Number(field("count").value)) || 1;
  return {
    style: field("style").value,
    count: Math.min(Math.max(count, Number(min)), Number(max)),
    length: Number(field("length").value),
    words: Number(field("words").value),
    uppercase: field("uppercase").checked,
    lowercase: field("lowercase").checked,
    numbers: field("numbers").checked,
    symbols: field("symbols").checked,
    avoidLookalikes: field("avoidLookalikes").checked,
  };
}

function showPassword(password) {
  const row = rowTemplate.content.cloneNode(true);
  const output = row.querySelector(".password");
  const key = row.querySelector(".key");
  const { SPELLED_OUT } = PasswordGenerator;

  for (const char of password) {
    if (char in SPELLED_OUT) {
      const mark = document.createElement("mark");
      mark.textContent = char;
      output.append(mark);
    } else {
      output.append(char);
    }
  }

  for (const char of new Set(password)) {
    if (!(char in SPELLED_OUT)) continue;
    const item = document.createElement("li");
    const mark = document.createElement("mark");
    mark.textContent = char;
    item.append(mark, ` = ${SPELLED_OUT[char]}`);
    key.append(item);
  }
  key.hidden = !key.children.length;

  const button = row.querySelector(".copy");
  button.addEventListener("click", () => copy(password, output, button));
  list.append(row);
}

async function copy(password, output, button) {
  try {
    await navigator.clipboard.writeText(password);
    button.textContent = "Copied";
    announcer.textContent = "Password copied.";
  } catch {
    // Clipboard blocked by the browser: select the text so it can be copied by hand.
    getSelection().selectAllChildren(output);
    button.textContent = "Press Ctrl/⌘+C";
    announcer.textContent = "Couldn't copy automatically. The password is selected.";
  }
  clearTimeout(button.resetTimer);
  button.resetTimer = setTimeout(() => {
    button.textContent = "Copy";
    announcer.textContent = "";
  }, 2000);
}

function update() {
  const options = readOptions();
  const readable = options.style === "readable";

  document.querySelector("#length-row").hidden = readable;
  document.querySelector("#words-row").hidden = !readable;
  document.querySelector("#length-value").textContent = `${options.length} characters`;
  document.querySelector("#words-value").textContent = `${options.words} words`;

  list.replaceChildren();
  errorText.textContent = "";
  try {
    const { passwords, bits, strength } = PasswordGenerator.generate(options);
    passwords.forEach(showPassword);
    document.querySelector("#strength").dataset.level = strength.toLowerCase();
    document.querySelector("#strength-label").textContent = strength;
    document.querySelector("#strength-bits").textContent = `${Math.floor(bits)} bits of randomness`;
    results.hidden = false;
  } catch (error) {
    errorText.textContent = error.message;
    results.hidden = true;
  }
}

form.addEventListener("input", update);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  update();
});
// Show the limit that was actually applied once the person leaves the box.
field("count").addEventListener("change", () => {
  field("count").value = readOptions().count;
});

update();
