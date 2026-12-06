const fs = require("node:fs");
const path = require("node:path");
const sass = require("sass");
const yaml = require("js-yaml");
const markdownIt = require("markdown-it");
const markdownItAnchor = require("markdown-it-anchor");
const GithubSlugger = require("github-slugger");
const syntaxHighlight = require("@11ty/eleventy-plugin-syntaxhighlight");
const { writeDisplayFont } = require("./scripts/display-font");

const ghSlug = (value) => new GithubSlugger().slug(String(value));

const siteData = yaml.load(
    fs.readFileSync(path.join(__dirname, "src", "data", "site.yml"), "utf8")
);
const POSTS_PER_PAGE = Math.max(1, Number(siteData.posts_per_page) || 10);

const CJK_RE = /[㐀-䶿一-鿿豈-﫿]/g;

// The post title is the page <h1>, so every content heading is normalised
// to start at <h2>. This also removes heading-order gaps when an author uses
// "#" or "###" as their first level.
const demoteHeadings = (md) => {
    md.core.ruler.push("demote_post_headings", (state) => {
        const tokens = state.tokens;
        let min = 7;
        for (const token of tokens) {
            if (token.type === "heading_open") {
                min = Math.min(min, Number(token.tag.slice(1)));
            }
        }
        if (min === 7) return;
        const shift = 2 - min;
        for (let i = 0; i < tokens.length; i++) {
            const token = tokens[i];
            if (token.type !== "heading_open") continue;
            const level = Math.max(2, Math.min(6, Number(token.tag.slice(1)) + shift));
            token.tag = `h${level}`;
            const close = tokens[i + 2];
            if (close && close.type === "heading_close") close.tag = token.tag;
        }
    });
};

module.exports = function (eleventyConfig) {
    eleventyConfig.addPlugin(syntaxHighlight);

    eleventyConfig.addDataExtension("yml,yaml", (contents) => yaml.load(contents));

    const md = markdownIt({ html: true, linkify: true });

    md.use(markdownItAnchor, {
        slugify: ghSlug,
        level: [1, 2, 3, 4],
        permalink: markdownItAnchor.permalink.ariaHidden({
            placement: "after",
            class: "heading-anchor",
            symbol: "#",
            // aria-hidden links must not stay in the tab order.
            renderAttrs: () => ({ tabindex: "-1" }),
        }),
    });

    demoteHeadings(md);

    const defaultImageRule =
        md.renderer.rules.image ||
        function (tokens, idx, options, env, self) {
            return self.renderToken(tokens, idx, options);
        };
    md.renderer.rules.image = (tokens, idx, options, env, self) => {
        const token = tokens[idx];
        const src = token.attrGet("src") || "";
        if (/^(?:\.\/)?images\//.test(src)) {
            token.attrSet("src", `/posts/${src.replace(/^\.\//, "")}`);
        }
        token.attrSet("loading", "lazy");
        token.attrSet("decoding", "async");
        return defaultImageRule(tokens, idx, options, env, self);
    };

    eleventyConfig.setLibrary("md", md);

    const POSTS_GLOB = "src/content/posts/**/*.md";
    const isLive = (item) => !item.data.draft;
    const postDate = (item) => item.data.published || item.date;
    const byDateDesc = (a, b) => postDate(b) - postDate(a);

    const livePosts = (api) => api.getFilteredByGlob(POSTS_GLOB).filter(isLive);

    eleventyConfig.addCollection("posts", (api) => livePosts(api).sort(byDateDesc));

    eleventyConfig.addCollection("postsPinnedFirst", (api) =>
        livePosts(api).sort(
            (a, b) =>
                (b.data.pinned === true) - (a.data.pinned === true) || byDateDesc(a, b)
        )
    );

    eleventyConfig.addCollection("postsByYear", (api) => {
        const groups = new Map();
        for (const item of livePosts(api).sort(byDateDesc)) {
            const year = String(postDate(item).getFullYear());
            if (!groups.has(year)) groups.set(year, []);
            groups.get(year).push(item);
        }
        return [...groups.entries()].map(([year, items]) => ({ year, items }));
    });

    const collectTerms = (items, key) => {
        const map = new Map();
        for (const item of items) {
            const raw = item.data[key];
            const values = (Array.isArray(raw) ? raw : [raw]).filter(
                (v) => typeof v === "string" && v.trim() !== ""
            );
            for (const name of values) {
                const slug = ghSlug(name);
                if (!map.has(slug)) map.set(slug, { name, slug, items: [] });
                map.get(slug).items.push(item);
            }
        }
        return [...map.values()].sort(
            (a, b) =>
                b.items.length - a.items.length ||
                a.name.localeCompare(b.name, "zh-Hans-CN")
        );
    };

    // Each category keeps one accent tone, assigned by rank so the largest
    // subjects get the strongest colours. Tags stay neutral.
    const TONES = ["volt", "pink", "cyan", "violet", "orange", "blue"];
    const categoryTones = new Map();
    eleventyConfig.addCollection("categories", (api) => {
        const terms = collectTerms(livePosts(api).sort(byDateDesc), "category");
        terms.forEach((term, index) => categoryTones.set(term.slug, TONES[index % TONES.length]));
        return terms;
    });
    eleventyConfig.addFilter("tone", (name) => categoryTones.get(ghSlug(name)) || "volt");

    eleventyConfig.addCollection("tagList", (api) =>
        collectTerms(livePosts(api).sort(byDateDesc), "tags")
    );

    eleventyConfig.addFilter("ghSlug", ghSlug);

    eleventyConfig.addCollection("sitePages", (api) => {
        const posts = livePosts(api).sort(byDateDesc);
        const seen = new Set();
        const pages = [];
        const add = (url, lastmod) => {
            if (!url || seen.has(url)) return;
            seen.add(url);
            pages.push({ url, lastmod });
        };

        const feedPages = Math.max(1, Math.ceil(posts.length / POSTS_PER_PAGE));
        for (let i = 0; i < feedPages; i++) {
            add(i === 0 ? "/" : `/${i + 1}/`, posts.length ? postDate(posts[0]) : undefined);
        }

        for (const term of collectTerms(posts, "category")) add(`/categories/${term.slug}/`);
        for (const term of collectTerms(posts, "tags")) add(`/tags/${term.slug}/`);
        for (const post of posts) add(post.url, postDate(post));

        add("/search/");

        for (const item of api.getAll()) {
            if (typeof item.outputPath !== "string" || !item.outputPath.endsWith(".html")) continue;
            if (item.data.noindex || item.data.draft || item.url === "/404.html") continue;
            add(item.url, item.data.published);
        }

        return pages.sort((a, b) => (a.url < b.url ? -1 : a.url > b.url ? 1 : 0));
    });

    const toDate = (value) => (value instanceof Date ? value : new Date(value));
    const pad2 = (n) => String(n).padStart(2, "0");

    eleventyConfig.addFilter("readableDate", (value) => {
        const d = toDate(value);
        return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
    });

    eleventyConfig.addFilter("monthDay", (value) => {
        const d = toDate(value);
        return `${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
    });

    eleventyConfig.addFilter("rfc822", (value) => toDate(value).toUTCString());

    eleventyConfig.addFilter("isoDate", (value) => toDate(value).toISOString());

    eleventyConfig.addFilter("encodeUri", (value) => encodeURI(String(value)));

    eleventyConfig.addFilter("xmlEscape", (value) =>
        String(value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
    );

    eleventyConfig.addFilter("cdata", (value) =>
        `<![CDATA[${String(value).replace(/]]>/g, "]]]]><![CDATA[>")}]]>`
    );

    eleventyConfig.addFilter("absoluteHtml", (html, base) =>
        String(html).replace(
            /(src|href)="\/(?!\/)/g,
            `$1="${String(base).replace(/\/$/, "")}/`
        )
    );

    // Counts CJK glyphs at 300/min and latin words at 200/min.
    const countText = (content) => {
        const text = String(content)
            .replace(/<[^>]*>/g, " ")
            .replace(/&[a-z#0-9]+;/gi, " ");
        const cjk = (text.match(CJK_RE) || []).length;
        return { cjk, words: (text.replace(CJK_RE, " ").match(/[A-Za-z0-9_'-]+/g) || []).length };
    };

    eleventyConfig.addFilter("readingTime", (content) => {
        const { cjk, words } = countText(content);
        return `${Math.max(1, Math.round(cjk / 300 + words / 200))} min read`;
    });

    eleventyConfig.addFilter("tocList", (content) => {
        const headings = [];
        const re = /<h([1234])[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/g;
        let m;
        while ((m = re.exec(String(content))) !== null) {
            const text = m[3]
                .replace(/<a[^>]*class="heading-anchor"[\s\S]*?<\/a>/g, "")
                .replace(/<[^>]*>/g, "")
                .trim();
            if (text) headings.push({ level: Number(m[1]), id: m[2], text });
        }
        if (headings.length === 0) return "";
        const minLevel = Math.min(...headings.map((h) => h.level));
        return headings
            .map((h) => {
                const depth = h.level - minLevel + 1;
                const indentClass = depth > 1 ? ` class="toc__item--${depth}"` : "";
                return `<li${indentClass}><a class="toc__link" href="#${encodeURI(h.id)}">${h.text}</a></li>`;
            })
            .join("\n");
    });

    eleventyConfig.addFilter("wordCount", (content) => {
        const { cjk, words } = countText(content);
        return (cjk + words).toLocaleString("en-US");
    });

    eleventyConfig.ignores.add("src/styles/**/_*.scss");
    eleventyConfig.addTemplateFormats("scss");
    eleventyConfig.addExtension("scss", {
        outputFileExtension: "css",
        useLayouts: false,
        compile(inputContent, inputPath) {
            const parsed = path.parse(inputPath);
            if (parsed.name.startsWith("_")) return;

            const result = sass.compileString(inputContent, {
                loadPaths: [parsed.dir, "src/styles"],
                style: "compressed",
                sourceMap: false,
            });

            this.addDependencies(inputPath, result.loadedUrls);
            return () => result.css;
        },
    });

    eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
    eleventyConfig.addPassthroughCopy({ "src/content/posts/images": "posts/images" });
    eleventyConfig.addPassthroughCopy({ "src/scripts": "scripts" });

    // Chinese display face, subset to the characters titles can use.
    eleventyConfig.on("eleventy.after", async ({ dir }) => {
        await writeDisplayFont(dir.output);
    });

    eleventyConfig.setServerOptions({ showAllHosts: true });

    return {
        dir: {
            input: "src",
            includes: "partials",
            layouts: "layouts",
            data: "data",
            output: "_site",
        },
        templateFormats: ["liquid", "md", "html"],
        markdownTemplateEngine: "liquid",
        htmlTemplateEngine: "liquid",
    };
};
