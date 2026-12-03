# blog.dztang.net

Daoze Tang’s technical journal: Chinese-language posts, a searchable archive, and a tools directory. Built with Eleventy, Pagefind and giscus; deployed through GitHub Pages.

## Develop

```bash
npm install
npm run serve     # dev server with live reload (search index not built)
npm run build     # production build into _site/ + Pagefind index
npm run new-post -- my-post-slug
npm run theme:check   # validate the shared botanical plates (also runs before build)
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

## Field Press

The homepage and journal are companion editions of a botanical fieldbook. Both carry their own local copies of the illustrated fern, cosmos and sprig in `src/assets/field/`; neither site needs the other repository to run. `npm run theme:check` verifies these assets and checks consistency when both repositories are present. To copy the other site’s plates into this one, run `npm run theme:sync` in the receiving repository. Each site owns its own layouts and styling in `src/` so that a reading page can behave differently from a portfolio.

See `DESIGN.md` for visual conventions.

© Daoze Tang · MIT License
