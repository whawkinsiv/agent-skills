# clone-ui

An agent skill that turns a web page into a design system that an AI agent can build from.

Give your agent a URL. The skill measures the real page at desktop, tablet, and mobile sizes, and writes three files:

| File | What it is |
|---|---|
| `DESIGN.md` | The design system in plain language and tables: color, type, layout and spacing, shapes, components, section patterns, motion, responsive rules, and do and do-not rules |
| `tokens.css` | The same values as CSS custom properties with role names, such as `--color-accent` and `--radius-card` |
| `index.html` | A 1:1 pixel-exact copy of the page. It shows how the rules look on a real page. |

`DESIGN.md` and `tokens.css` contain no brand names, product copy, or class names of the source page. Each value in them comes from a measurement, not from memory.

The skill works in Claude Code and in tools that read `AGENTS.md`, such as Codex and Cursor.

## How it works

1. A script opens the page in a headless browser at three screen sizes. It saves screenshots, measured styles, hover states, and a copy of the page with its real markup, style rules, and fonts.
2. The agent studies the measurements and the screenshots, then writes `tokens.css` and `DESIGN.md`.
3. The agent makes `index.html` from the page copy, and restores the parts that move, such as a rotating headline.
4. A second script compares screenshots of `index.html` with screenshots of the source, pixel by pixel. The agent corrects the differences until the page heights are equal.
5. The agent shows you the three files and asks for your approval. After you approve, it deletes or archives its working files.

## Requirements

- Node.js 18 or later
- Google Chrome. The first time a script runs, it tells the agent how to install its one package, `playwright-core`, in the working folder.

## Install

With the skills command, for most agents:

```bash
npx skills add whawkinsiv/agent-skills --skill clone-ui
```

For Claude Code, by hand:

```bash
git clone https://github.com/whawkinsiv/agent-skills

# For all projects
cp -r agent-skills/clone-ui ~/.claude/skills/clone-ui

# For one project
cp -r agent-skills/clone-ui <project>/.claude/skills/clone-ui
```

For tools that read `AGENTS.md`:

1. Copy the skill into the project:
   ```bash
   git clone https://github.com/whawkinsiv/agent-skills
   mkdir -p <project>/.agents/skills
   cp -r agent-skills/clone-ui <project>/.agents/skills/clone-ui
   ```
2. Add this block to the `AGENTS.md` file of the project:
   ```markdown
   ## Skill: clone-ui

   When the user asks to clone, copy, or extract the UI or the design system of a web page,
   read `.agents/skills/clone-ui/SKILL.md` first and follow its steps in order.
   The only outputs are `DESIGN.md`, `tokens.css`, and `index.html`.
   ```

## Use

Ask your agent in plain words, for example:

- "Extract the design system from https://example.com."
- "I want my app to look like this site: https://example.com. Write a DESIGN.md for it."
- "Clone the UI of https://example.com into the folder ./design."

The skill writes the files in the project root, unless you name a different folder. A capture takes a few minutes. Most of the time goes into screenshots and the pixel comparison.

To build with the result, tell your build agent: "Read DESIGN.md and tokens.css before you build a page. Use index.html as the visual reference."

## Example

`examples/postiz/` has the `DESIGN.md` and `tokens.css` that the skill wrote for https://postiz.com on 2026-12-12. The example does not include `index.html`, because the content of that copy belongs to Postiz.

## Limits

- The skill cannot capture a page behind a login.
- `DESIGN.md` describes only what the capture shows. Open menus, form errors, other pages, and a second color mode are listed as gaps in its last section.
- `index.html` has no scripts of the source page. The agent restores moving parts and simple interactions, such as menus, question lists, and switches. An interaction that needs data from a removed script, such as a price calculator, does not work.
- `index.html` loads its images and videos from the source site. It needs an internet connection, and it changes when the source site changes.

## Content and ownership

`index.html` contains the text, logo, images, and style rules of the source page. They belong to the owner of that page. Use the copy as a private reference, and do not publish it. Before you use a font from `DESIGN.md` in your own product, check its license. `DESIGN.md` names a free replacement for each font that is not free.

## Files

| Path | Purpose |
|---|---|
| `SKILL.md` | The instructions for the agent |
| `scripts/capture.mjs` | Saves screenshots, design data, hover states, and the page copy for each screen size |
| `scripts/extract.js` | Reads the design data inside the page. `capture.mjs` uses it. |
| `scripts/compare.mjs` | Compares screenshots of `index.html` with screenshots of the source, pixel by pixel |
| `examples/postiz/` | An example `DESIGN.md` and `tokens.css` |

## License

MIT. See [LICENSE](../LICENSE).
