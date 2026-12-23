# Password Generator

A simple password generator that runs entirely in your browser. Passwords are never sent or saved anywhere.

**[Try it here](https://p111111111uto.github.io/password-generator/)**, or download the project and open `index.html`. There is nothing to install.

![The password generator showing three easy-to-read passwords](./assets/images/screenshot.png)

## Features

- **Two styles:** random (`dL_-yPSR-)wZDL4E`) or easy to read (`Tricky8-Ensnare2-Tabby7-Bath2-Duration3`)
- **Length:** 4 to 64 characters, or 2 to 10 words
- **Character types:** uppercase, lowercase, numbers and symbols
- **How many:** 1 to 50 at a time
- **No look-alikes:** leaves out ``1 l I | 0 O`` and ``` ` ' " , . ; : ``` unless you turn that off
- **Legible display:** easily mistaken characters are highlighted and spelled out, such as `5 = five`, `S = capital s`
- **Strength rating**, copy and regenerate

In the easy-to-read style, "numbers" adds a digit to each word and "symbols" puts a hyphen between words.

## How strength is rated

The rating measures how many different passwords your settings could produce, in bits. Each extra bit doubles the number of guesses needed.

| Rating | Bits | Random, all types | Easy to read, all types |
| --- | --- | --- | --- |
| Weak | under 50 | up to 8 characters | up to 3 words |
| Average | 50 to 69 | 9 to 11 characters | 4 words |
| Strong | 70 or more | 12 or more characters | 5 or more words |

The table assumes look-alikes are left out, which is the default. The cut-offs are this project's own choice; there is no official standard for them. Readable passwords need to be longer because anyone guessing can try whole words from the list.

## Tests

With Node.js installed:

```
node --test tests/generator.test.js
```

## Credits

- Passwords are shown in [Atkinson Hyperlegible Mono](https://github.com/googlefonts/atkinson-hyperlegible-next-mono), under the [SIL Open Font License](./assets/fonts/LICENSE.txt). It was chosen over JetBrains Mono and B612 Mono after comparing how much look-alike pairs overlap in each; its slashed zero was the most distinct from a capital O.
- Words come from the [EFF Large Wordlist](https://www.eff.org/dice) by the Electronic Frontier Foundation, under [CC BY 3.0 US](https://creativecommons.org/licenses/by/3.0/us/), with its four hyphenated entries removed.
