# Design system

Read this file before you build a page. The values are also in `tokens.css` as CSS custom properties. Import `tokens.css` and use the token names.

## 1. Overview

A dark marketing-page system. The page background is near-black, the text is white, and the color comes from large cards with saturated violet, magenta, and blue gradients. Headings are heavy, tight, and centered. Buttons and tags are full pills, and cards have large corner radii (20px to 32px). The system is flat: it has no drop shadows, and depth comes from gradients, 1px translucent borders, and one blurred glow behind hero media.

The four properties that most define the look:

1. A near-black page with gradient cards as the only large color areas.
2. White pill buttons that become hot pink on hover.
3. Heavy display headings (weight 700 to 800) with body text in a different, lighter sans-serif.
4. Cards that sit close together (12px gap) in grids with unequal widths.

## 2. Color

| Token | Value | Use |
|---|---|---|
| `--color-bg` | `rgb(14, 14, 14)` | Page background, header background |
| `--color-surface` | `rgba(26, 25, 25, 0.6)` | Neutral cards (testimonial, FAQ item) |
| `--color-surface-raised` | `rgb(26, 25, 25)` | Closing block above the footer |
| `--color-surface-inset` | `rgba(13, 13, 13, 0.5)` | Media frames |
| `--color-tile` | `rgb(25, 11, 48)` | Icon tiles |
| `--color-tile-muted` | `rgb(20, 12, 31)` | Empty tiles at the ends of a tile row |
| `--color-text` | `rgb(255, 255, 255)` | Headings, body text, navigation |
| `--color-text-soft` | `rgba(255, 255, 255, 0.9)` | Body text on gradient cards |
| `--color-text-dim` | `rgba(255, 255, 255, 0.8)` | Secondary lead text |
| `--color-text-muted` | `rgb(209, 209, 209)` | Lead paragraphs on the page background, legal text |
| `--color-text-inverse` | `rgb(14, 14, 14)` | Text on white buttons |
| `--color-button` | `rgb(255, 255, 255)` | Primary button background |
| `--color-accent` | `rgb(255, 76, 226)` | Hover states only |
| `--color-accent-bright` | `rgb(252, 105, 255)` | Switch track, hand-drawn decorative marks |
| `--color-brand` | `rgb(130, 23, 195)` | Solid call-to-action band |
| `--color-border` | `rgba(255, 255, 255, 0.1)` | Card borders, divider lines |
| `--color-border-tile` | `rgba(180, 145, 255, 0.15)` | Icon tile borders |
| `--color-tag-bg` | `rgba(255, 255, 255, 0.15)` | Tag background on gradient cards |

Accent rule: `--color-accent` does not appear at rest. It appears only when the pointer is on a button or a link.

### Gradients

Large feature cards use one gradient each. Adjacent cards use different gradients.

| Token | Value |
|---|---|
| `--gradient-violet` | `linear-gradient(52deg, rgb(123, 8, 213) 9.85%, rgb(57, 0, 83) 106.98%)` |
| `--gradient-magenta` | `linear-gradient(199deg, rgb(182, 17, 176) -9.68%, rgb(74, 0, 71) 109.7%)` |
| `--gradient-blue` | `linear-gradient(327deg, rgb(22, 76, 217) 4.25%, rgb(0, 37, 132) 74.87%)` |
| `--gradient-indigo` | `linear-gradient(138deg, rgb(76, 39, 225) 9.56%, rgb(47, 0, 123) 76.16%)` |
| `--gradient-magenta-diagonal` | `linear-gradient(to right bottom, rgb(74, 0, 71), rgb(182, 17, 176))` |
| `--gradient-purple-diagonal` | `linear-gradient(to right bottom, rgb(144, 51, 237), rgb(60, 0, 120))` |
| `--gradient-navy-diagonal` | `linear-gradient(to right bottom, rgb(0, 37, 132), rgb(36, 0, 94))` |
| `--gradient-indigo-diagonal` | `linear-gradient(to right bottom, rgb(76, 39, 225), rgb(47, 0, 123))` |
| `--gradient-deep-violet` | `linear-gradient(238deg, rgb(86, 8, 213), rgb(36, 0, 94))` |

Other gradients:

- `--gradient-stat-1` to `--gradient-stat-6`: small statistic cards. Each goes `to left` from a bright violet or blue to a dark one. Values are in `tokens.css`.
- `--gradient-glow`: `linear-gradient(to right, rgb(130, 23, 195), rgb(76, 39, 225), rgb(182, 17, 176))`. A blurred layer behind a media frame.
- `--gradient-fade-left`, `--gradient-fade-right`: 128px fades from `--color-bg` to transparent at the two ends of a scrolling or overflowing row.

## 3. Typography

- `--font-display`: Plus Jakarta Sans. All headings and large numbers.
- `--font-body`: DM Sans. All other text, buttons, and navigation.

The two families are free Google Fonts. Letter spacing is normal for all styles. Headings are white and centered unless a pattern says otherwise.

| Style | Token prefix | Desktop size / line / weight | Mobile size / line | Use |
|---|---|---|---|---|
| Page title | `--type-h1` | 70px / 77px / 800 | 40px / 44px | One per page, in the hero |
| Closing title | `--type-cta` | 60px / 66px / 700 | 40px / 44px | Call-to-action band, closing block |
| Section title | `--type-h2` | 48px / 52.8px / 700 | 30px / 33px | Each section heading |
| Card title | `--type-card-title` | 38px / 41.8px / 600 | 22px / 24.2px | Gradient card heading |
| Subhead | `--type-subhead` | 34px / 37.4px / 700 | 22px / 24.2px | Small section heading, large statistic number |
| Column title | `--type-h3` | 30px / 38px / 700 | 22px / 28px | Heading of a three-column item |
| Item title | `--type-item-title` | 24px / 26.4px / 700 | 20px / 22px | FAQ question |
| Lead | `--type-lead` | 22px / 28.64px / 400 | 18px / 23.44px | Paragraph below a title |
| Card body | `--type-card-body` | 22px / 33px / 400 | 18px / 27px | Paragraph in a gradient card |
| Large button | `--type-button-lg` | 19px / 24.74px / 500 | 16px / 20.83px | Hero and closing buttons |
| Body | `--type-body` | 18px / 23.4px / 400 | same | Footer links, labels |
| Quote | `--type-quote` | 18px / 22.23px / 400 | same | Testimonial text |
| Name | `--type-name` | 18px / 20px / 700 | same | Person name |
| Tag | `--type-tag` | 18px / 23.44px / 500, uppercase | 14px / 18.23px | Tag pill |
| UI | `--type-ui` | 16px / 20.83px / 400 | same | Navigation links |
| Button | `--type-button` | 16px / 24.74px / 500 | same | Header buttons |
| Small | `--type-small` | 14px / 18.23px / 400 | same | Legal line |
| Caption | `--type-caption` | 12px / 13px / 400 | same | Handle below a name |

## 4. Layout and spacing

- Page: maximum width `--page-max` (1440px), centered.
- Section: maximum width 1360px, side padding `--page-gutter` (20px). The content is thus `--content-max` (1320px) wide on desktop, with 60px between the content and the viewport edge at 1440px.
- Section vertical padding: `--section-padding-y` (90px; 50px on mobile). A section that needs emphasis uses `--space-11` (120px; 64px on mobile).
- Sections are flex columns with centered items.
- Heading to content: `--space-9` (60px; 40px on mobile). Title to lead paragraph: 12px to 16px.
- Gap between cards in a grid: `--space-3` (12px; 8px to 12px on mobile). Gap in a text-only column grid: `--space-8` (40px).
- Text widths: lead paragraph `--text-max-lead` (771px, or 600px to 700px in a narrow section); section title `--text-max-heading` (768px). Use `text-wrap: balance` on lead paragraphs.

Spacing scale: `--space-1` 6px, `--space-2` 8px, `--space-3` 12px, `--space-4` 16px, `--space-5` 20px, `--space-6` 24px, `--space-7` 30px, `--space-8` 40px, `--space-9` 60px, `--space-10` 90px, `--space-11` 120px.

## 5. Shape, borders, and elevation

| Element | Radius |
|---|---|
| Buttons, tags, switch | `--radius-pill` (9999px) |
| Gradient cards, large media panels | `--radius-panel` (32px; 24px on mobile) |
| Icon tiles | `--radius-tile` (30px) |
| Neutral cards, statistic cards, video frame, call-to-action band | `--radius-card` (20px) |
| Media inside a gradient card | `--radius-media` (16px) to 30px |
| App icons | `--radius-app-icon` (27%) |

- Borders: 1px solid `--color-border` on neutral cards and on some gradient cards. Icon tiles use `--color-border-tile`.
- Shadows: none. The one exception is `--shadow-icon-ring`, an inset 1px ring on app icons.
- Glow: a media frame can have a copy of its shape behind it, 4px larger on each side, radius `--radius-glow` (24px), filled with `--gradient-glow` and blurred.

## 6. Components

### Primary button
A link or button with an icon after the label. Background `--color-button`, text `--color-text-inverse`, radius pill, inline flex, centered, gap 6px, text does not wrap. The icon is a double chevron that points right, 20px.

| Size | Type | Padding | Height |
|---|---|---|---|
| Regular (header) | `--type-button` | 12px 16px 12px 24px | 49px |
| Large (hero, closing) | `--type-button-lg` | 16px 24px 16px 32px | 57px (45px on mobile, with regular padding) |

Hover: background `--color-accent`, text white. Transition: all, `--duration-fast`, `--ease-standard`.
Focus (addition): 2px outline `--color-accent-bright`, 3px offset.

### Secondary button
Transparent background, 1px solid white border, white text, radius pill, padding 12px 24px, weight 500, height 49px. Hover: border color `--color-accent`. Same focus style.

### Header
Fixed to the top, full width, background `--color-bg`, z-index `--z-header`, height `--header-height` (81px; 60px below 1024px). Inner row: maximum width 1440px, padding `--header-padding` (18px 60px; 16px 20px below 1024px), flex row, space between, centered, gap 24px.

- Left: logo, about 32px high.
- Center: navigation links in a row, gap 50px, `--type-ui`. A link with a menu has a 16px down chevron after the label. Hover: text `--color-accent`.
- Right: secondary button and primary button, gap 8px.
- Below 1024px: hide the navigation and the buttons. Show a 24px menu icon button on the right.

The first section starts 147px from the top of the page (106px on mobile) to clear the header.

### Gradient card
The main content block. Background: one large-card gradient. Radius `--radius-panel`. Padding `--card-padding` (40px; 20px on mobile). Optional 1px `--color-border`. Flex column with gap `--card-gap` (40px; 20px on mobile).

- Text block: optional tag, card title (with an optional 42px icon before it, gap 12px), card body text in `--color-text-soft`.
- Media block: a dark frame (near-black) with radius 16px to 30px that fills the remaining space. It holds a product screenshot.
- Order: alternate cards put the text first, then the media first (`column`, then `column-reverse`). On mobile, the media is always above the text.
- A full-width card is a row: text block on the left (about 330px to 480px wide), media on the right, centered vertically.
- Desktop heights in a two-column grid: 644px to 717px. Full-width cards: 430px to 680px.

### Tag
Inline pill above a card title. Background `--color-tag-bg`, padding 6px 16px, radius pill, `--type-tag`, uppercase, white. The card title follows 22px below.

### Neutral card
Background `--color-surface`, 1px `--color-border`, radius `--radius-card`, padding `--space-7` (30px). Used for testimonials and FAQ items.

### Testimonial card
A neutral card. Quote text in `--type-quote`, with line breaks kept. Then a 1px `--color-border` line, then a row: 40px round avatar, name (`--type-name`) above handle (`--type-caption`), and a 24px source icon at the right end.

### FAQ item
A neutral card with one row: the question in `--type-item-title` on the left, a 16px down chevron on the right. The answer opens below the question. Items stack with a 12px gap. When open, the chevron turns 180 degrees. Use a native disclosure element so that the keyboard works.

### Statistic card
270px by 149px (160px wide on mobile), radius `--radius-card`, one `--gradient-stat-*` background, padding about 24px (12px on mobile). Content: the number in `--type-subhead`, a label in `--type-body`, then a row with a 20px icon and a name in 16px text. On mobile the text sizes are 20px, 12px, and 8px.

### Icon tile
154px square, background `--color-tile`, 1px `--color-border-tile`, radius `--radius-tile`. A 68px app icon with radius `--radius-app-icon` sits in the center. The first and last tile of a row are empty and use `--color-tile-muted`.

### App icon (small)
32px square (24px on mobile), radius `--radius-app-icon`, with `--shadow-icon-ring`. Used in grids of 15 columns (10 on mobile) with an 8px gap.

### Switch
Two text labels (16px) with a switch between them, gap 8px. Track: 36px by 20px, background `--color-accent-bright`, padding 2px, radius pill. Knob: 16px white circle that moves with `--duration-fast`.

### Floating support button
Fixed at bottom 20px, right 20px, z-index `--z-floating`. White pill, height 58px, padding 13px 16px, icon and label in 16px weight 500 `--color-text-inverse`. On mobile, show the icon only (64px wide).

### Hand-drawn marks
Thin stroke line drawings decorate headings: an ellipse around one word, a double underline below a phrase, a looped arrow that points to a button. Stroke 2px to 3px, in white, `--color-accent-bright`, or a light blue. Use one mark for each heading at most. Hide the large marks below 1024px.

## 7. Section patterns

**Hero.** Centered column. A small row of award badges, then the page title on two lines (an inline 65px icon can sit in the text), then the lead (44px below, muted color, three lines), then a large primary button (30px below), then a small app icon grid (30px below). Decorative line drawings sit at the left and right edges on desktop.

**Showcase panel.** A full-width panel, 1320px by 700px (350px by 356px on mobile), radius `--radius-panel`, with a multi-color mesh background of blue, violet, and pink. It holds a subhead and one centered product screenshot. A switch above the panel changes its content.

**Statistic rows.** A subhead, then two rows of statistic cards 60px below. The rows scroll horizontally without end, in opposite directions, with a 12px gap between cards and rows. The rows go to the edges of the viewport, with fades at the two ends.

**Three columns.** Section title, then a grid of three equal columns (gap 40px), 59px below. Each column is centered: a 70px line icon in an accent color, a column title, and a paragraph (about 20px text, 28px line height). One column on mobile.

**Video.** Section title and lead (maximum 600px). Then a 16:9 frame, maximum 1280px wide, radius `--radius-card`, 1px border, with the glow behind it and a play button in the center.

**Card grid, equal.** Section title, then a two-column grid of gradient cards (gap 12px), 60px below. The last card spans the two columns as a row card. One column on mobile.

**Card grid, unequal.** Section title with an underline mark. Rows of gradient cards with a 12px gap in this order: wide (778px) and narrow (530px); full width (1320px); narrow and wide; full width. Below 1360px, all cards stack in one column.

**Icon tile wall.** Section title, lead, then three rows of icon tiles (9, 8, and 9 tiles) with a 12px gap, centered, so that the middle row is offset by half a tile. Fades cover the two ends.

**Call-to-action band.** A full-width block with a solid `--color-brand` background, radius `--radius-card`, padding 60px (40px 20px on mobile). Left: closing title and one line of 22px text. Right: a large primary button with a looped arrow mark. A column on mobile.

**Testimonial wall.** Section title with a small heart mark beside it. Three columns of testimonial cards (gap 12px) with different card heights, as a masonry layout. One column on mobile.

**FAQ.** A row with a 60px gap. Left: the section title, left-aligned, 344px wide, with a scribble mark below. Right: the list of FAQ items. Below 1024px, the title goes above the list and is centered.

**Closing block.** Background `--color-surface-raised`, top corners radius 32px (20px on mobile), padding 140px 48px 0 (80px 20px 0 on mobile). Centered: closing title, lead (maximum 538px), large primary button. Below, a very large wordmark in a bright pink-violet fills the width and is cut off by the bottom edge.

**Footer.** Padding 64px 80px 32px (60px 20px 40px on mobile). A row: on the left, the logo, one line of text, and a row of 22px social icons; on the right, four link columns (maximum 820px together, gap 60px). Column titles are 18px weight 700. Links are `--type-body` with a 12px gap; a link can have a 20px icon before it. Then a 1px `--color-border` line and a legal row in `--type-small`. Link hover: `--color-accent`. All columns stack on mobile.

## 8. Motion

- Standard transition: all properties, `--duration-fast` (0.15s), `--ease-standard`. Use it for all hover and focus changes.
- Emphasis transition: `--duration-slow` (0.6s), `--ease-emphasis`, for text that changes width or slides.
- Marquee: linear, endless, about `--duration-marquee` (40s) for one loop.
- Small lift on hover: some icon buttons move up 2px.
- Reduced motion: stop the marquee and remove transitions when the user asks for reduced motion.

## 9. Responsive rules

| Breakpoint | Change |
|---|---|
| Below 1360px | Unequal card rows stack in one column. |
| Below 1024px | Compact header with a menu button. Three-column grids become one column. The FAQ becomes a column. Large decorative marks are hidden. |
| Below 640px | Mobile type scale. Section padding 50px. Card padding and gaps 20px. Card radius 24px. Two-column card grids become one column. Icon grids use 24px icons. Media goes above text in each card. |

The side padding is 20px at all sizes.

## 10. Rules

Do:

- Keep the page background near-black, and put color only in gradient cards, the call-to-action band, and small accents.
- Give adjacent cards different gradients.
- Use pill shapes for each button and tag.
- Center section titles and keep them to two lines.
- Keep cards close together (12px) and sections far apart (90px padding each).
- Give each interactive element a visible focus outline.

Do not:

- Do not add drop shadows.
- Do not use `--color-accent` at rest.
- Do not use the display font for paragraphs or the body font for headings.
- Do not use a gradient as a page background or on text.
- Do not use small radii (below 16px) on cards.

## 11. Source and gaps

Measured from `https://postiz.com/` on 2026-12-12 at 1440px, 768px, and 390px widths.

`index.html` is an exact copy of the source page. It uses the markup and the style rules of the source page, not `tokens.css`. Its text, logo, and images belong to the owner of the source page; replace them before you publish a page.

The capture did not show these parts, so this file does not specify them:

- Open navigation menus and the open mobile menu
- Form fields, validation states, and error messages
- Active (pressed) and disabled states
- Pages other than the home page
- A light color mode

The focus styles in this file are additions. The source page did not show focus styles in the capture.
