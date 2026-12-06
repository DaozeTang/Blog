# Voltage · 技术手记

The journal is the loud cover and quiet reading room of the same building as dztang.net: the cover and listings are vivid, the article pages step back so the text and code lead.

## Visual language

The cover sets 技术手记 in **DZ Display** (a renamed subset of Smiley Sans / 得意黑) above a gradient FIELD NOTES, over the live thermal field shared with the homepage. A glass terminal types `ls --by-subject` and lists the categories as coloured meters, then tails the newest post.

Every category owns an accent (volt, pink, cyan, teal, orange, blue — by size), and that colour follows a post everywhere: its chip in the feed, the date tile on hover, the subject card, the heading markers, list bullets, link underlines, contents rail and code-block labels inside the article.

| Role | Colour |
| --- | --- |
| Ink (dark ground) | `#09090d` |
| Paper (light ground) | `#f2f0ea` |
| Volt (primary accent) | `#d6ff3d` |
| Hot pink | `#ff3d8a` |
| Teal (filled accents) | `#28786c` |
| Deep teal (light-theme text and links) | `#216e62` |
| Cyan | `#33e1ff` |
| Orange | `#ff7a2e` |

Titles use DZ Display; Latin display text uses Unbounded; running text uses Geist with the system Chinese sans; code uses Geist Mono on a dark panel in both themes, with a matching syntax palette.

## Interaction

Readers can search with `/` or ⌘K, filter the tag index, follow the contents rail, open images as a keyboard-accessible gallery and copy code. The reading progress runs as a segmented gradient bar and as a ring around the back-to-top button. The theme switch wipes the page in a circle from the toggle.

Primary links work without JavaScript; reduced motion keeps the field still and skips the terminal typing and reveal animations; keyboard focus stays visible.

## Display font

`fonts/SmileySans-Oblique.woff2` is the source (SIL OFL 1.1, see `fonts/SmileySans-LICENSE.txt`). After each Eleventy build, `scripts/display-font.js` subsets it to the characters that appear in templates, data and post titles/categories/tags and writes `_site/assets/fonts/display.woff2` (about 60 KB). Because Smiley and 得意黑 are Reserved Font Names, the subset is renamed **DZ Display** while keeping the copyright and licence notices. New posts need no extra step.

## Shared kit

Both repositories carry identical copies of the Voltage kit: `src/styles/kit/`, `src/scripts/fx.js`, `src/partials/kit-sprite.liquid`, `src/assets/kit/mark.svg` and the Latin WOFF2 fonts. `npm run kit:check` (also run by `build`) validates them and confirms both copies match when the sibling repository is present; `npm run kit:sync` copies the sibling's kit in. Blog-only styles live in `src/styles/_journal.scss` and `_reading.scss`.
