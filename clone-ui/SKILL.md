---
name: clone-ui
description: Extract the design system of a web page into three files that an LLM agent can read before it builds a page - DESIGN.md (the rules), tokens.css (the values), and index.html (a 1:1 pixel-exact copy of the page). Use this skill when the user gives a URL and asks to clone, copy, capture, extract, or reverse-engineer the UI, the look, the style, or the design system of a site, or says "make a design system from this page", "I want my app to look like this site", "get the colors and fonts from this page", "write a DESIGN.md for this site", or "rebuild this page". The skill measures the real page (colors, type, spacing, layout, components, hover states, breakpoints) at desktop, tablet, and mobile sizes.
compatibility: Needs Node.js 18 or later and the playwright-core npm package with Google Chrome (or the playwright package).
---

# Clone UI

Turn a reference web page into a design system that a different agent can read and build from.

The skill has exactly three outputs:

- `DESIGN.md`: the design system in plain language and tables
- `tokens.css`: the same values as CSS custom properties
- `index.html`: a 1:1 pixel-exact copy of the source page

The three files have different jobs. `DESIGN.md` gives the rules. `tokens.css` gives the values. `index.html` is the ground truth: it shows in a browser exactly how the rules and the values look on a real page.

All other files are working files. They stay in one folder, `.clone-ui/`, and they are removed when the user approves the outputs.

Two ideas drive the work:

- **Measure, do not guess.** Each value in the outputs comes from the capture. A value from memory makes the design system "inspired by" the page and not a match.
- **Write for a reader that has never seen the page.** The agent that reads `DESIGN.md` has no screenshots and no capture data. If a rule is not in the file, that agent does not know it.

Paths in this file are relative to the folder that contains this file.

## What to keep and what to leave out

The rules in this section are for `DESIGN.md` and `tokens.css`. They are not for `index.html`, which keeps all content of the source page, the logo included.

Keep the design: colors, type, spacing, layout, component shapes, states, motion, and responsive behavior.

Leave out the identity and the content: brand names, logos, product copy, customer names, and class names from the source page. Describe images by their role and size ("product screenshot, 16:9, 20px radius"), not by their content. The source URL appears one time, in the last section of `DESIGN.md`, as a record of origin.

Fonts: name the font family the page uses. If the family is not free to use, also name the nearest free family and mark it as a replacement.

## Step 1: Confirm the inputs

1. **Reference**: the URL of the page.
2. **Output folder**: the project root, unless the user gives a different folder. If the folder does not exist, create it.

If `DESIGN.md`, `tokens.css`, or `index.html` is already in the output folder, ask the user before you replace it.

## Step 2: Capture the page

Run the script from the output folder:

```bash
node <skill-folder>/scripts/capture.mjs <url>
```

If the script reports that Playwright is missing, run the install command that the script prints. The command installs the package inside `.clone-ui/`, so that the cleanup step removes it. Then run the script again.

The script writes these files into `.clone-ui/`:

| File | Use |
|---|---|
| `digest.md` | A short summary of all measured values for the three screen sizes. Read the full file. |
| `desktop-1440x900/slice-NN.png` and the tablet and mobile folders | One screenshot for each screen of scroll |
| `hover.json` | Style changes on hover |
| `snapshot.html` | A copy of the page with its real markup, style rules, and fonts, without scripts. Step 6 uses it. |
| `changing-parts.json` | The elements that a script changed during the capture, such as a rotating headline |
| `<size>/extract.json` | The full data. Open it only when the digest does not have a value. It is large. |

Options: `--max-slices 30` for long pages, `--wait 3000` for slow pages, `--viewports 1440x900,390x844` for different sizes.

If the page is behind a login, or the script cannot open it, stop and tell the user. Do not write a design system from memory of the site.

In this file, **the capture** means all files in `.clone-ui/`. The style rules inside `snapshot.html` are part of the capture. Use them for values that the digest does not have, such as the parts of a component, a focus style, or a layout at a width between the three screen sizes. If you write a script to measure more values, put it in `.clone-ui/`, so that the cleanup removes it.

## Step 3: Study the capture

1. Read `digest.md` completely.
2. Look at every desktop slice, at four or more mobile slices that show different sections, and at two or more tablet slices. A tablet layout can differ from both the desktop and the mobile layout.

The digest gives the values. The screenshots give the purpose of each value: which color is the page background, which gradient is on which type of card, and which type style is a section heading. Do both. The digest alone produces a list of numbers with no roles.

## Step 4: Write `tokens.css`

One `:root` block of CSS custom properties with the desktop values, then media queries for the values that change on smaller screens. Use the breakpoints of the source page, also when the source page builds its styles from mobile up: write one `max-width` query for each breakpoint where a value changes.

- Give each token a **role name**, not a value name: `--color-bg`, `--color-text-muted`, `--color-accent`, `--radius-card`. A role name tells the next agent when to use the token.
- Keep the measured values exactly. Colors can stay in the format the browser reports (`rgb()`, `oklab()`); they are valid CSS.
- Groups, in this order: color, gradient, font family, type scale, spacing, layout, radius, shadow, motion, breakpoints (as comments, because custom properties do not work in media queries).
- For type, write one group of tokens for each style: size, line height, weight, and letter spacing.
- Reduce the measured values to a system. If the page uses 12, 16, 20, 24, 30, 38, 40, and 60 pixels of spacing, the scale is those values with step names. Leave out a value that occurs one time in a one-off element.
- A very large radius (`9999px`, `3.35544e+07px`) is a pill. Write `9999px`.
- Add a short comment to a token only when its role is not clear from its name.

## Step 5: Write `DESIGN.md`

Use this structure. Keep the file under 300 lines so that an agent can read all of it; move nothing to other files.

```markdown
# Design system

## 1. Overview
Three to five sentences: the general look (dark or light, dense or open, flat or layered), the personality, and the three or four properties that most make the page look the way it does.

## 2. Color
Table: token | value | use. Include the rule for accent use (where, and how much).
Gradients: token | value | use.

## 3. Typography
Font families and where each is used.
Table: style | token prefix | desktop size/line height/weight | mobile size/line height | use. Add a tablet column when a size changes at tablet width.

## 4. Layout and spacing
Page width, side padding, section vertical padding, grid columns and gaps, the spacing scale.
State each value for desktop and for mobile, and for tablet where the tablet layout differs from both.

## 5. Shape, borders, and elevation
Radius for each element type, border style, shadows or glow effects.

## 6. Components
One subsection for each component (button, navigation bar, card, tag, input, accordion, and others that the page has).
For each: structure, sizes, tokens, variants, and the hover, focus, and active states.

## 7. Section patterns
The repeated page sections as recipes: for example hero, feature grid, logo row, testimonial wall, FAQ, closing call to action, footer.
For each: the parts in order, the layout, the spacing between parts, and the change on mobile.

## 8. Motion
Durations, easing, what moves, and the rule for reduced motion.

## 9. Responsive rules
The breakpoints and what changes at each one.

## 10. Rules
Five to ten short "do" and "do not" rules that keep a new page consistent with this system.

## 11. Source and gaps
The source URL and the capture date. A list of what the capture did not show (for example open menus, form errors, dark or light mode), so that the reader knows these parts are not specified.
```

Writing rules for the file:

- Refer to tokens by name and also give the value: `--color-accent` (`rgb(255, 76, 226)`). The reader can then work with or without `tokens.css`.
- Write exact numbers. "Large padding" is of no use to the reader; "padding 40px, 16px on mobile" is.
- Describe each component fully enough that an agent can build it without the page.
- Give each interactive component a focus state. Use the page's own `:focus` and `:focus-visible` rules from `snapshot.html` when it has them. Where the page has none, add a focus state and mark it as an addition.
- State facts about the design. Do not explain how the capture was done.
- In section 11, state that `index.html` is an exact copy of the source page, and that its text, logo, and images belong to the owner of the source page.

## Step 6: Build `index.html`

`index.html` is a 1:1 copy of the source page. Do not write the page by hand, and do not change its text, logo, or images: a page that is written again or changed is never an exact copy.

The capture script already made the copy: `.clone-ui/snapshot.html`. It contains the real markup, the real style rules, and the fonts of the source page. It has no scripts. Images and videos load from the source site.

1. Copy `.clone-ui/snapshot.html` to `index.html` in the output folder.
2. **Restore the parts that a script moves.** Read `.clone-ui/changing-parts.json`. It lists the elements that changed during the capture, with the states that it saw: for example a headline that rotates through a list of names. For each part, add a small script at the end of `index.html` that makes the same changes with the same timing. Use the states in the file; do not invent the motion.
3. **Restore the basic interactions** whose controls the screenshots show: for example menus, a question list, tabs, or a switch. The snapshot usually contains the hidden content, such as a closed menu panel or a second set of prices. Show and hide that content with a small script. Keep each script short, and write one comment that says what it does. If an interaction needs data that the snapshot does not have (for example a price calculator), leave it as it is, and tell the user in Step 8.
4. **Restore layouts that a script makes.** If the comparison in the next step shows the same content in a different order or in a different number of columns at one screen size, a script made that layout on the source page. Read the order from the source screenshots, and add a script that makes the same order at each screen size.

Then compare the copy with the source:

```bash
node <skill-folder>/scripts/capture.mjs "file://$PWD/index.html" --out .clone-ui/check --no-hover --no-snapshot --max-slices 30
node <skill-folder>/scripts/compare.mjs
```

The second script reports the page heights at each screen size and the share of different pixels in each band of the page. A band is one screen high. The page heights must be equal. For each band in its list, the script gives the area of the difference and writes three cut-out images: the source, the copy, and the difference in red. Look at the three images. A difference is acceptable only when it is a part that moves (a video, a carousel, a rotating headline) at a different moment. Correct all other differences and run the two commands again.

Tell the user about each interaction that the copy does not have, such as menus that open.

## Step 7: Check the outputs

Before you show the outputs to the user, check these points and correct each failure:

1. Each value in `tokens.css` is in the capture.
2. Each token in `tokens.css` is named in `DESIGN.md`, and each token named in `DESIGN.md` is in `tokens.css`.
3. Each interactive component has hover and focus states.
4. Each section of the template has mobile values, and tablet values, where the capture shows a difference.
5. `DESIGN.md` and `tokens.css` have no brand name, product copy, or class name from the source page. The source URL in section 11 is the only exception.
6. A reader with only `DESIGN.md` and `tokens.css` can build a hero, a card grid, and a footer in this style. If a necessary value is missing, add it.
7. `index.html` has the same page height as the source at each screen size, and each remaining difference is a part that moves.
8. `index.html` has all content of the source page unchanged: text, logo, images, and icons.

## Step 8: Get approval, then clean up

Send the user one message with these parts:

1. Where the three files are.
2. A summary of the design in five lines or fewer.
3. An instruction to open `index.html` in a browser.
4. The interactions that `index.html` does not have.
5. A note that the text, logo, and images in `index.html` belong to the owner of the source page, and that the user must replace them before a page is published.
6. A request to approve the outputs or to ask for changes.

Keep `.clone-ui/` during this time, because a change can need the capture.

When the user approves, ask one question: delete the working files, or archive them. Then do it:

- **Delete** (the usual answer): remove the `.clone-ui/` folder.
- **Archive**: make `clone-ui-capture.zip` in the output folder from `.clone-ui/` without `node_modules`, then remove the `.clone-ui/` folder.

Remove also every other file that the work made, such as temporary scripts. After the cleanup, the output folder contains only `DESIGN.md`, `tokens.css`, `index.html`, and the archive if the user asked for it. Tell the user what was removed.

Do not clean up before the user approves.
