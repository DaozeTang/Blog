# Field Press · 技术手记

The journal is the reading companion to the academic homepage. Give the cover room for illustration; give articles room for the text.

## Visual language

A forest-green cover carries the cream Chinese masthead and italic English title. The cosmos sits on a rotated, taped sheet. Article pages switch to warm paper, a quiet contents rail, and dark code blocks.

| Role | Colour |
| --- | --- |
| Paper | `#f5f1e4` |
| Forest ink | `#173d32` |
| Straw | `#f3df89` |
| Rust | `#91472c` |

Use serif type for editorial hierarchy, sans for navigation and running text, and monospace for code. Dark mode changes the reading surface, not the meaning of an accent.

## Interaction

The cover plate flips to links from the site’s category collection. Readers can search with `/`, filter the tag index, navigate a post by its headings, and open images as a keyboard-accessible gallery.

Both sites keep primary links usable without JavaScript. Reduced-motion mode bypasses decorative animation; keyboard focus must remain visible.

## Artwork and maintenance

Original SVG plates and sprig are local to `src/assets/field/`. The fern and cosmos are illustrations, not research figures. The favicon and touch icon derive from the sprig; the social card uses the site palette, title and botanical plate.

Use `npm run theme:check` to validate the shared vector assets. Site-specific styles remain independent.
