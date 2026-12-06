/* =============================================================================
   Field Notes — blog behaviour. Visual effects (field, reveals, spotlight)
   live in fx.js, the shared Voltage kit.
   Progressive enhancement only: search falls back to /search/, code blocks keep
   their plain markup, images stay readable without the lightbox.
   ============================================================================= */
(function () {
    "use strict";

    var root = document.documentElement;
    var motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    var lightQuery = window.matchMedia("(prefers-color-scheme: light)");
    var mobileQuery = window.matchMedia("(max-width: 860px)");
    var reducedMotion = motionQuery.matches;

    function listenMedia(query, handler) {
        if (typeof query.addEventListener === "function") query.addEventListener("change", handler);
        else if (typeof query.addListener === "function") query.addListener(handler);
    }

    function announce(message) {
        var live = document.getElementById("px-status");
        if (!live) {
            live = document.createElement("p");
            live.id = "px-status";
            live.className = "visually-hidden";
            live.setAttribute("role", "status");
            live.setAttribute("aria-live", "polite");
            document.body.appendChild(live);
        }
        live.textContent = "";
        window.setTimeout(function () { live.textContent = message; }, 40);
    }

    listenMedia(motionQuery, function (event) { reducedMotion = event.matches; });

    /* Cover terminal: type the commands, then let the listing appear. The
       markup is complete without this; it is decoration only. */
    var term = document.querySelector("[data-term]");
    if (term && !reducedMotion && "IntersectionObserver" in window) {
        var lines = Array.prototype.slice.call(term.querySelectorAll(".term-line"));
        var commands = Array.prototype.map.call(term.querySelectorAll("[data-type]"), function (el) {
            var text = el.textContent; el.textContent = ""; return { el: el, text: text };
        });
        term.classList.add("is-typing");
        var typeInto = function (item, done) {
            var i = 0;
            var tick = function () {
                i += 1;
                item.el.textContent = item.text.slice(0, i);
                if (i < item.text.length) window.setTimeout(tick, 38 + Math.random() * 50);
                else window.setTimeout(done, 260);
            };
            tick();
        };
        var stage = function (index) {
            if (lines[index]) lines[index].classList.add("is-on");
            if (index === 0) typeInto(commands[0], function () {
                term.classList.add("show-list");
                Array.prototype.forEach.call(term.querySelectorAll(".term-list li"), function (li, n) {
                    window.setTimeout(function () { li.style.opacity = "1"; var bar = li.querySelector(".term-meter i"); if (bar) bar.style.width = "var(--w)"; }, 90 * n);
                });
                window.setTimeout(function () { stage(1); }, 90 * term.querySelectorAll(".term-list li").length + 200);
            });
            else if (index === 1) typeInto(commands[1], function () {
                var out = term.querySelector(".term-out"); if (out) out.style.opacity = "1";
                window.setTimeout(function () { stage(2); }, 300);
            });
            else { term.classList.remove("is-typing"); }
        };
        var watch = new IntersectionObserver(function (entries) {
            if (!entries[0].isIntersecting) return;
            watch.disconnect();
            window.setTimeout(function () { stage(0); }, 700);
        }, { threshold: 0.4 });
        watch.observe(term);
    }

    var toastTimer = null;
    function toast(message) {
        var el = document.getElementById("px-toast");
        if (!el) {
            el = document.createElement("div");
            el.id = "px-toast";
            el.className = "toast";
            el.setAttribute("aria-hidden", "true");
            document.body.appendChild(el);
        }
        el.textContent = message;
        el.hidden = false;
        window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(function () { el.hidden = true; }, 2200);
    }

    /* ---------------------------------------------------------------------
       Theme.
       ------------------------------------------------------------------ */

    var themeToggle = document.getElementById("theme-toggle");
    var THEME_COLORS = { light: "#f2f0ea", dark: "#09090d" };
    var MODE_ORDER = ["light", "dark", "system"];
    var MODE_LABELS = {
        dark: "当前：深色；切换为跟随系统",
        light: "当前：浅色；切换为深色",
        system: "当前：跟随系统；切换为浅色"
    };
    var THEME_NAMES = { dark: "深色模式", light: "浅色模式", system: "跟随系统" };

    function currentMode() {
        return root.getAttribute("data-theme-mode") || "system";
    }

    function appliedTheme(mode) {
        return mode === "system" ? (lightQuery.matches ? "light" : "dark") : mode;
    }

    function persistMode(mode) {
        try { localStorage.setItem("theme", mode); } catch (e) {}
        try {
            var host = location.hostname;
            if (host === "dztang.net" || host.endsWith(".dztang.net")) {
                document.cookie = "dzt_theme=" + mode + "; Domain=.dztang.net; Path=/; Max-Age=31536000; SameSite=Lax";
            }
        } catch (e) {}
    }

    function syncGiscusTheme(theme) {
        var iframe = document.querySelector("iframe.giscus-frame");
        if (!iframe || !iframe.contentWindow) return;
        if (iframe.getAttribute("data-giscus-ready") !== "1") return;
        iframe.contentWindow.postMessage(
            { giscus: { setConfig: { theme: theme === "dark" ? "noborder_dark" : "noborder_light" } } },
            "https://giscus.app"
        );
    }

    function applyMode(mode, notify) {
        var theme = appliedTheme(mode);
        root.setAttribute("data-theme", theme);
        root.setAttribute("data-theme-mode", mode);

        var meta = document.getElementById("meta-theme-color");
        if (meta) meta.setAttribute("content", THEME_COLORS[theme]);
        if (themeToggle) {
            themeToggle.setAttribute("aria-label", MODE_LABELS[mode]);
            themeToggle.setAttribute("title", MODE_LABELS[mode]);
        }
        syncGiscusTheme(theme);
        if (notify) announce(THEME_NAMES[mode] + ".");
    }

    if (themeToggle) {
        themeToggle.addEventListener("click", function () {
            var next = MODE_ORDER[(MODE_ORDER.indexOf(currentMode()) + 1) % MODE_ORDER.length];
            persistMode(next);
            var apply = function () { applyMode(next, true); };
            if (window.DZFX) window.DZFX.themeSwap(apply, themeToggle); else apply();
        });
        applyMode(currentMode());
    }

    listenMedia(lightQuery, function () {
        if (currentMode() === "system") applyMode("system");
    });

    /* Some browsers miss prefers-color-scheme changes while the tab is hidden;
       re-check whenever the page regains attention. */
    function syncSystemTheme() {
        if (currentMode() === "system") applyMode("system");
    }
    window.addEventListener("focus", syncSystemTheme);
    document.addEventListener("visibilitychange", function () {
        if (!document.hidden) syncSystemTheme();
    });

    /* ---------------------------------------------------------------------
       Mobile navigation drawer.
       ------------------------------------------------------------------ */

    var header = document.getElementById("site-header");
    var burger = document.getElementById("nav-burger");
    var drawer = document.getElementById("nav-drawer");

    function setDrawer(open, options) {
        if (!header || !burger || !drawer) return;
        var visible = !!open && mobileQuery.matches;
        var opts = options || {};

        if (visible) {
            drawer.hidden = false;
            header.classList.add("is-open");
            burger.setAttribute("aria-expanded", "true");
            burger.setAttribute("aria-label", "收起导航");
            burger.querySelector("use").setAttribute("href", "#i-close");
            if (opts.focus) {
                var first = drawer.querySelector("a, button");
                if (first) first.focus();
            }
        } else {
            var wasOpen = header.classList.contains("is-open");
            header.classList.remove("is-open");
            burger.setAttribute("aria-expanded", "false");
            burger.setAttribute("aria-label", "展开导航");
            burger.querySelector("use").setAttribute("href", "#i-menu");
            drawer.hidden = true;
            if (opts.restoreFocus && wasOpen) burger.focus();
        }
    }

    if (burger && drawer && header) {
        root.classList.add("nav-ready");
        setDrawer(false);
        burger.addEventListener("click", function (event) {
            var open = burger.getAttribute("aria-expanded") !== "true";
            setDrawer(open, { focus: open && event.detail === 0 });
        });
        document.addEventListener("click", function (event) {
            if (header.classList.contains("is-open") && !header.contains(event.target)) setDrawer(false);
        });
        header.addEventListener("focusout", function (event) {
            if (!header.classList.contains("is-open")) return;
            if (event.relatedTarget && header.contains(event.relatedTarget)) return;
            setDrawer(false);
        });
        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape" && header.classList.contains("is-open")) {
                var inside = drawer.contains(document.activeElement);
                setDrawer(false, { restoreFocus: inside });
            }
        });
        listenMedia(mobileQuery, function () { setDrawer(false); });
    }

    /* ---------------------------------------------------------------------
       Search: a real link to /search/ that upgrades into a dialog.
       ------------------------------------------------------------------ */

    var searchLink = document.getElementById("nav-search-btn");
    var searchDialog = document.getElementById("search-dialog");
    var searchTarget = document.getElementById("navbar-search");
    var pagefindState = "idle";

    function focusSearchInput() {
        if (!searchDialog) return;
        var input = searchDialog.querySelector("input");
        if (input) {
            input.focus();
            if (typeof input.select === "function") input.select();
        }
    }

    function pagefindUnavailable() {
        if (!searchTarget) return;
        searchTarget.innerHTML = '<p class="search-unavailable" role="status">搜索索引暂时不可用。' +
            '<a href="/archive/">前往文章归档</a>.</p>';
    }

    function initPagefind() {
        if (pagefindState !== "idle") return;
        pagefindState = "loading";

        if (!document.querySelector('link[href="/pagefind/pagefind-ui.css"]')) {
            var css = document.createElement("link");
            css.rel = "stylesheet";
            css.href = "/pagefind/pagefind-ui.css";
            document.head.appendChild(css);
        }

        function mountSearch() {
            if (typeof PagefindUI !== "function") {
                pagefindState = "failed";
                pagefindUnavailable();
                return;
            }
            pagefindState = "ready";
            searchTarget.textContent = "";
            new PagefindUI({
                element: "#navbar-search",
                showSubResults: true,
                showImages: false,
                autofocus: true,
                translations: { placeholder: "输入关键词…" }
            });
            window.setTimeout(function () {
                var input = searchTarget && searchTarget.querySelector("input");
                if (input) input.setAttribute("aria-label", "搜索手记");
                focusSearchInput();
            }, 60);
        }
        if (typeof PagefindUI === "function") { mountSearch(); return; }
        var script = document.createElement("script");
        script.src = "/pagefind/pagefind-ui.js";
        script.onload = mountSearch;
        script.onerror = function () {
            pagefindState = "failed";
            pagefindUnavailable();
        };
        document.head.appendChild(script);
    }

    function openSearch(event) {
        if (!searchDialog || typeof searchDialog.showModal !== "function") return;
        /* Another modal (the lightbox) owns the screen; do not stack on top. */
        if (document.querySelector("dialog[open]") && !searchDialog.open) return;
        if (event) event.preventDefault();
        if (!searchDialog.open) searchDialog.showModal();
        initPagefind();
        focusSearchInput();
    }

    if (searchDialog) {
        Array.prototype.forEach.call(searchDialog.querySelectorAll("[data-dialog-close]"), function (button) {
            button.addEventListener("click", function () { searchDialog.close(); });
        });
        searchDialog.addEventListener("click", function (event) {
            if (event.target !== searchDialog) return;
            var rect = searchDialog.getBoundingClientRect();
            if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
                searchDialog.close();
            }
        });
    }

    if (searchLink) searchLink.addEventListener("click", openSearch);
    Array.prototype.forEach.call(document.querySelectorAll("[data-open-search]"), function (button) {
        button.addEventListener("click", function (event) {
            if (searchDialog && typeof searchDialog.showModal === "function") openSearch(event);
            else window.location.href = "/search/";
        });
    });

    document.addEventListener("keydown", function (event) {
        var target = event.target;
        var typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
        var slash = event.key === "/" && !typing && !event.metaKey && !event.ctrlKey && !event.altKey;
        var chord = event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey);
        if ((slash || chord) && !event.defaultPrevented && !event.repeat) {
            if (!searchDialog || !searchDialog.open) openSearch(event);
        }
    });

    /* ---------------------------------------------------------------------
       Reading progress.
       ------------------------------------------------------------------ */

    var progress = document.getElementById("reading-progress");
    if (progress) {
        var segments = progress.querySelectorAll(".progress__seg");
        var ticking = false;
        var updateProgress = function () {
            ticking = false;
            var max = document.documentElement.scrollHeight - window.innerHeight;
            var ratio = max > 0 ? Math.min(Math.max(window.scrollY / max, 0), 1) : 0;
            var lit = Math.round(ratio * segments.length);
            root.style.setProperty("--read", ratio.toFixed(4));
            for (var i = 0; i < segments.length; i++) {
                segments[i].classList.toggle("is-on", i < lit);
            }
        };
        var requestProgress = function () {
            if (!ticking) {
                ticking = true;
                window.requestAnimationFrame(updateProgress);
            }
        };
        window.addEventListener("scroll", requestProgress, { passive: true });
        window.addEventListener("resize", requestProgress);
        window.addEventListener("load", requestProgress);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(requestProgress);
        updateProgress();
    }

    /* ---------------------------------------------------------------------
       Table of contents: scroll spy that also handles the end of the page.
       ------------------------------------------------------------------ */

    var tocLinks = Array.prototype.slice.call(document.querySelectorAll(".toc__link"));
    var headings = Array.prototype.slice.call(document.querySelectorAll(".prose h2[id], .prose h3[id], .prose h4[id]"));
    if (tocLinks.length && headings.length) {
        var decodeId = function (href) {
            if (!href || href.charAt(0) !== "#") return "";
            try { return decodeURIComponent(href.slice(1)); } catch (e) { return href.slice(1); }
        };
        var setActiveHeading = function (id) {
            tocLinks.forEach(function (link) {
                var active = decodeId(link.getAttribute("href")) === id;
                link.classList.toggle("is-active", active);
                if (active) link.setAttribute("aria-current", "location");
                else link.removeAttribute("aria-current");
            });
        };
        var tocQueued = false;
        var syncToc = function () {
            tocQueued = false;
            var offset = (header ? header.offsetHeight : 72) + 72;
            var current = headings[0].id;
            for (var i = 0; i < headings.length; i++) {
                if (headings[i].getBoundingClientRect().top - offset <= 0) current = headings[i].id;
            }
            var atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
            if (atBottom) current = headings[headings.length - 1].id;
            setActiveHeading(current);
        };
        var requestToc = function () {
            if (tocQueued) return;
            tocQueued = true;
            window.requestAnimationFrame(syncToc);
        };
        window.addEventListener("scroll", requestToc, { passive: true });
        window.addEventListener("resize", requestToc);
        setActiveHeading(headings[0].id);
        syncToc();
    }

    /* ---------------------------------------------------------------------
       Prose: scrollable tables, code labels, copy buttons.
       ------------------------------------------------------------------ */

    Array.prototype.forEach.call(document.querySelectorAll(".prose table"), function (table, index) {
        if (table.parentElement && table.parentElement.classList.contains("table-scroll")) return;
        var wrapper = document.createElement("div");
        wrapper.className = "table-scroll";
        wrapper.setAttribute("role", "region");
        wrapper.setAttribute("aria-label", "可滚动的表格 " + (index + 1));
        wrapper.tabIndex = 0;
        table.parentNode.insertBefore(wrapper, table);
        wrapper.appendChild(table);
    });

    function legacyCopy(text) {
        var area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.top = "-1000px";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        var ok = false;
        try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
        area.remove();
        return ok;
    }

    function copyText(text, done) {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
            navigator.clipboard.writeText(text).then(
                function () { done(true); },
                function () { done(legacyCopy(text)); }
            );
            return;
        }
        done(legacyCopy(text));
    }

    var copyStatus = document.getElementById("copy-status");

    function announceCopy(message) {
        if (!copyStatus) return;
        copyStatus.textContent = "";
        window.setTimeout(function () { copyStatus.textContent = message; }, 40);
    }

    Array.prototype.forEach.call(document.querySelectorAll(".prose pre"), function (pre) {
        if (pre.parentElement && pre.parentElement.classList.contains("code-block")) return;

        var code = pre.querySelector("code");
        var source = pre.className + " " + (code ? code.className : "");
        var match = source.match(/language-([a-z0-9+#-]+)/i);
        var language = match ? match[1] : "";

        var wrapper = document.createElement("div");
        wrapper.className = "code-block";
        pre.parentNode.insertBefore(wrapper, pre);
        wrapper.appendChild(pre);

        if (language) {
            var label = document.createElement("span");
            label.className = "code-lang";
            label.textContent = language;
            wrapper.appendChild(label);
        }

        var button = document.createElement("button");
        button.className = "code-copy";
        button.type = "button";
        button.setAttribute("aria-label", "复制代码");
        var copyIcon = '<svg class="ico" aria-hidden="true" style="width:16px;height:16px"><use href="#i-copy"></use></svg>';
        var checkIcon = '<svg class="ico" aria-hidden="true" style="width:16px;height:16px"><use href="#i-check"></use></svg>';
        button.innerHTML = copyIcon;
        wrapper.appendChild(button);

        var resetTimer = null;
        function showState(state) {
            button.classList.toggle("is-copied", state === "copied");
            if (state === "copied") {
                button.setAttribute("aria-label", "代码已复制");
                button.innerHTML = checkIcon;
                announceCopy("代码已复制到剪贴板");
                toast("已复制" + (language ? " " + language + " " : "") + "代码");
            } else if (state === "failed") {
                button.setAttribute("aria-label", "复制失败，请手动选中代码并复制");
                announceCopy("复制失败，请手动选中代码并复制。");
                toast("复制失败，请手动选择代码");
            } else {
                button.setAttribute("aria-label", "Copy code");
                button.innerHTML = copyIcon;
            }
            window.clearTimeout(resetTimer);
            if (state !== "idle") {
                resetTimer = window.setTimeout(function () { showState("idle"); }, 1600);
            }
        }

        button.addEventListener("click", function () {
            var text = (code ? code.innerText : pre.innerText).replace(/\n$/, "");
            copyText(text, function (ok) { showState(ok ? "copied" : "failed"); });
        });

        var scrollHint = document.createElement("span");
        scrollHint.className = "code-scroll";
        scrollHint.setAttribute("aria-hidden", "true");
        scrollHint.textContent = "\u2192";
        wrapper.appendChild(scrollHint);

        var syncCodeScroll = function () {
            var scrollable = pre.scrollWidth > pre.clientWidth + 2;
            wrapper.classList.toggle("is-scrollable", scrollable);
            wrapper.classList.toggle("is-at-end", !scrollable || pre.scrollLeft + pre.clientWidth >= pre.scrollWidth - 4);
        };

        pre.addEventListener("scroll", syncCodeScroll, { passive: true });
        window.addEventListener("resize", syncCodeScroll);

        window.requestAnimationFrame(function () {
            syncCodeScroll();
            if (wrapper.classList.contains("is-scrollable")) {
                pre.tabIndex = 0;
                pre.setAttribute("role", "region");
                pre.setAttribute("aria-label", (language ? language + " code" : "Code") + " (scrolls horizontally)");
            }
        });
    });

    /* ---------------------------------------------------------------------
       Lightbox: keyboard, arrows, swipe, counter.
       ------------------------------------------------------------------ */

    var lightbox = document.getElementById("lightbox");
    var lightboxImg = document.getElementById("lightbox-img");
    var lightboxCaption = document.getElementById("lightbox-caption");
    var lightboxCounter = document.getElementById("lightbox-counter");
    var lightboxPrev = lightbox ? lightbox.querySelector("[data-lightbox-prev]") : null;
    var lightboxNext = lightbox ? lightbox.querySelector("[data-lightbox-next]") : null;

    if (lightbox && lightboxImg && typeof lightbox.showModal === "function") {
        var gallery = Array.prototype.slice.call(document.querySelectorAll(".prose img")).filter(function (img) {
            return img.getAttribute("src");
        });
        var lightboxIndex = -1;

        var paintLightbox = function (index) {
            if (index < 0 || index >= gallery.length) return;
            lightboxIndex = index;
            var img = gallery[index];
            lightboxImg.src = img.currentSrc || img.src;
            lightboxImg.alt = img.alt || "";
            var caption = img.getAttribute("alt") || "";
            if (lightboxCaption) {
                lightboxCaption.textContent = caption;
                lightboxCaption.hidden = caption === "";
            }
            if (lightboxCounter) lightboxCounter.textContent = (index + 1) + " / " + gallery.length;
            lightbox.setAttribute("aria-label", "图片预览 " + (index + 1) + " / " + gallery.length);
            if (lightboxPrev) lightboxPrev.disabled = index === 0;
            if (lightboxNext) lightboxNext.disabled = index === gallery.length - 1;
        };

        var openLightbox = function (index) {
            paintLightbox(index);
            if (!lightbox.open) lightbox.showModal();
        };

        var stepLightbox = function (delta) {
            var next = lightboxIndex + delta;
            if (next < 0 || next >= gallery.length) return;
            paintLightbox(next);
        };

        gallery.forEach(function (img, index) {
            img.tabIndex = 0;
            img.setAttribute("role", "button");
            img.setAttribute("aria-label", img.alt ? "查看图片：" + img.alt : "查看图片");
            img.addEventListener("click", function () { openLightbox(index); });
            img.addEventListener("keydown", function (event) {
                if (event.key === "Enter" || event.key === " " || event.key === "Spacebar") {
                    event.preventDefault();
                    openLightbox(index);
                }
            });
        });

        if (lightboxPrev) lightboxPrev.addEventListener("click", function () { stepLightbox(-1); });
        if (lightboxNext) lightboxNext.addEventListener("click", function () { stepLightbox(1); });

        lightbox.addEventListener("keydown", function (event) {
            if (event.key === "ArrowRight") { event.preventDefault(); stepLightbox(1); }
            else if (event.key === "ArrowLeft") { event.preventDefault(); stepLightbox(-1); }
        });

        Array.prototype.forEach.call(lightbox.querySelectorAll("[data-dialog-close]"), function (button) {
            button.addEventListener("click", function () { lightbox.close(); });
        });

        lightbox.addEventListener("click", function (event) {
            if (event.target !== lightbox) return;
            var rect = lightbox.getBoundingClientRect();
            if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
                lightbox.close();
            }
        });

        var touchStartX = null;
        var body = lightbox.querySelector(".dialog__body");
        if (body) {
            body.addEventListener("pointerdown", function (event) {
                if (event.pointerType === "mouse") return;
                touchStartX = event.clientX;
            });
            body.addEventListener("pointerup", function (event) {
                if (touchStartX === null) return;
                var delta = event.clientX - touchStartX;
                touchStartX = null;
                if (Math.abs(delta) < 48) return;
                stepLightbox(delta < 0 ? 1 : -1);
            });
        }

        lightbox.addEventListener("close", function () {
            lightboxImg.removeAttribute("src");
            lightboxIndex = -1;
        });
    }

    /* ---------------------------------------------------------------------
       Back to top.
       ------------------------------------------------------------------ */

    var backToTop = document.getElementById("back-to-top");
    if (backToTop) {
        var syncBackToTop = function () {
            backToTop.classList.toggle("is-visible", window.scrollY > 480);
            if (!progress) {
                var max = document.documentElement.scrollHeight - window.innerHeight;
                root.style.setProperty("--read", (max > 0 ? Math.min(Math.max(window.scrollY / max, 0), 1) : 0).toFixed(4));
            }
        };
        window.addEventListener("scroll", syncBackToTop, { passive: true });
        syncBackToTop();
        backToTop.addEventListener("click", function () {
            window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
            var main = document.getElementById("main-content");
            if (main) main.focus({ preventScroll: true });
        });
    }

    /* Filter tag index progressively. */
    var termFilter = document.querySelector("[data-term-filter]");
    if (termFilter) {
        var termToolbar = document.querySelector("[data-term-toolbar]");
        var termRows = Array.prototype.slice.call(document.querySelectorAll("[data-term-row]"));
        var termBands = Array.prototype.slice.call(document.querySelectorAll("[data-term-band]"));
        var termEmpty = document.querySelector("[data-term-empty]");
        var termCount = document.querySelector("[data-term-count]");

        var filterTerms = function () {
            var raw = termFilter.value.trim();
            var query = raw.toLowerCase();
            var shown = 0;
            termRows.forEach(function (row) {
                var haystack = (row.getAttribute("data-name") || "") + " " + (row.getAttribute("data-slug") || "");
                var match = !query || haystack.indexOf(query) !== -1;
                row.hidden = !match;
                if (match) shown += 1;
            });
            termBands.forEach(function (band) {
                band.hidden = !band.querySelector("[data-term-row]:not([hidden])");
            });
            if (termCount) {
                termCount.textContent = query
                    ? shown + " / " + termRows.length + " 个标签匹配"
                    : termRows.length + " 个标签";
            }
            if (termEmpty) termEmpty.hidden = shown !== 0;
        };

        if (termToolbar) termToolbar.hidden = false;
        termFilter.addEventListener("input", filterTerms);
        termFilter.addEventListener("search", filterTerms);
        filterTerms();
    }

    /* ---------------------------------------------------------------------
       Search page: quick tags fill the Pagefind box instead of navigating.
       ------------------------------------------------------------------ */

    Array.prototype.forEach.call(document.querySelectorAll("[data-search-query]"), function (link) {
        link.addEventListener("click", function (event) {
            var input = document.querySelector("#search .pagefind-ui__search-input");
            if (!input) return;
            event.preventDefault();
            input.value = link.getAttribute("data-search-query") || "";
            input.dispatchEvent(new Event("input", { bubbles: true }));
            input.focus({ preventScroll: true });
            if (input.scrollIntoView) {
                input.scrollIntoView({ block: "center", behavior: reducedMotion ? "auto" : "smooth" });
            }
        });
    });

    var giscusContainer = document.getElementById("giscus-container");
    if (giscusContainer && "MutationObserver" in window) {
        new MutationObserver(function () {
            var iframe = giscusContainer.querySelector("iframe.giscus-frame");
            if (iframe && !iframe.getAttribute("data-theme-bound")) {
                iframe.setAttribute("data-theme-bound", "1");
                iframe.addEventListener("load", function () {
                    iframe.setAttribute("data-giscus-ready", "1");
                    syncGiscusTheme(root.getAttribute("data-theme"));
                });
                if (iframe.getAttribute("data-giscus-ready") === "1") {
                    syncGiscusTheme(root.getAttribute("data-theme"));
                }
            }
        }).observe(giscusContainer, { childList: true, subtree: true });
    }

    /* ---------------------------------------------------------------------
       bfcache / resize housekeeping.
       ------------------------------------------------------------------ */

    window.addEventListener("pageshow", function (event) {
        if (!event.persisted) return;
        setDrawer(false);
        window.dispatchEvent(new Event("resize"));
    });
})();