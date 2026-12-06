# blog.dztang.net

Daoze Tang’s technical journal: Chinese-language posts, a searchable archive, and a tools directory. Built with Eleventy, Pagefind and giscus; deployed through GitHub Pages.

## Develop

```bash
npm install
npm run serve     # dev server with live reload (search index not built)
npm run build     # production build into _site/ + Pagefind index
npm run new-post -- my-post-slug
npm run kit:check     # validate the shared Voltage design kit (also runs before build)
```

Fenced code blocks need a Prism language tag to be highlighted, e.g. ``` `bash` ``, ``` `python` ``, ``` `yaml` ``, ``` `ini` `` for systemd/screenrc/registry files, ``` `batch` ``, ``` `powershell` ``, ``` `latex` ``. Use ``` `text` `` for command output, error messages, URLs and other non-code samples so they stay deliberately unhighlighted instead of appearing broken.

## Edit

| What | Where |
| --- | --- |
| Posts | `src/content/posts/*.md` |
| Post images | `src/content/posts/images/<post-slug>/` |
| Site metadata, GTM noscript iframe, giscus | `src/data/site.yml` |
| Navbar links | `src/data/navigation.yml` |
| Old-URL redirects | `src/data/redirects.yml` |
| Tools on /tools/ | `src/data/tools.yml` |
| Pagefind options and search copy | `src/search.liquid` (search page), `src/partials/masthead.liquid` and `src/scripts/site.js` (search dialog) |

Pass an English kebab-case slug to `new-post`. It creates a draft at `src/content/posts/<slug>.md`; edit the `title` for display and set `draft: false` to publish at `/posts/<slug>/`. Other front matter: `published`, `pinned`, `description`, `tags`, `category` (single), and optional `updated`.

## Voltage kit

The homepage and the journal share one design kit: tokens, base and component styles, the effects script (`fx.js`, including the WebGL thermal field), the icon sprite, the `dz` mark and the Latin fonts. Each repository carries its own copy, so neither needs the other to build. `npm run kit:check` validates the kit and, when both repositories sit side by side, confirms the copies are identical; `npm run kit:sync` copies the other site's kit into this one. Layouts and site-specific styles stay in each repository.

Chinese titles use DZ Display, a subset of Smiley Sans (得意黑, SIL OFL 1.1) rebuilt automatically after each Eleventy build from `fonts/SmileySans-Oblique.woff2`; see `DESIGN.md`.

See `DESIGN.md` for visual conventions.

© Daoze Tang · MIT License