// ==UserScript==
// @name         X 首頁顯示列表按鈕 v1.4.1
// @namespace    https://example.com/tampermonkey
// @version      1.4.1
// @description  在 X 左側主選單中加入「列表」按鈕，支援高亮、原生導頁、響應式版型同步，並修正 lists 頁面誤觸發建立新列表
// @author       OpenAI
// @match        https://x.com/*
// @grant        none
// @license      MIT
// ==/UserScript==

(() => {
    'use strict';

    const LOG_PREFIX = '[X Lists Button]';
    const LIST_TEXT = '列表';
    const INJECTED_ATTR = 'data-tm-lists-link';
    const ACTIVE_ATTR = 'data-tm-lists-active';
    const BOUND_ATTR = 'data-tm-lists-bound';
    const MODE_ATTR = 'data-tm-lists-mode';

    const LIST_ICON_PATH = 'M3 4.5C3 3.12 4.12 2 5.5 2h13C19.88 2 21 3.12 21 4.5v15c0 1.38-1.12 2.5-2.5 2.5h-13C4.12 22 3 20.88 3 19.5v-15zM5.5 4c-.28 0-.5.22-.5.5v15c0 .28.22.5.5.5h13c.28 0 .5-.22.5-.5v-15c0-.28-.22-.5-.5-.5h-13zM16 10H8V8h8v2zm-8 2h8v2H8v-2z';

    let syncScheduled = false;
    let lastKnownMode = null;

    const log = (...args) => console.log(LOG_PREFIX, ...args);
    const warn = (...args) => console.warn(LOG_PREFIX, ...args);
    const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

    const waitForElement = async (selector, { timeout = 15000, root = document } = {}) => {
        const start = Date.now();
        while (Date.now() - start < timeout) {
            const el = root.querySelector(selector);
            if (el) return el;
            await sleep(250);
        }
        return null;
    };

    const waitForElementByPredicate = (predicate, timeout = 3000) => new Promise((resolve) => {
        const start = Date.now();

        const tick = () => {
            try {
                const elements = [...document.querySelectorAll('a, button, div[role="menuitem"], [role="menuitem"]')];
                const found = elements.find(predicate);

                if (found) {
                    resolve(found);
                    return;
                }

                if (Date.now() - start >= timeout) {
                    resolve(null);
                    return;
                }

                requestAnimationFrame(tick);
            } catch (error) {
                warn('waitForElementByPredicate 發生錯誤：', error);
                resolve(null);
            }
        };

        tick();
    });

    const getCurrentUsername = () => {
        try {
            const profileLink = document.querySelector('a[data-testid="AppTabBar_Profile_Link"]');
            const href = profileLink?.getAttribute('href');
            if (href && /^\/[^/]+$/.test(href)) {
                return href.slice(1);
            }
        } catch (error) {
            warn('取得 username 失敗：', error);
        }
        return null;
    };

    const getListHref = (username) => username ? `/${username}/lists` : '/i/lists';

    const getListPaths = (username) => {
        const paths = ['/i/lists'];
        if (username) paths.push(`/${username}/lists`);
        return paths;
    };

    const isListsPage = (username) => {
        const path = window.location.pathname;
        return getListPaths(username).some(base => path === base || path.startsWith(`${base}/`));
    };

    const isExactListsHref = (href, username) => {
        if (!href) return false;

        const allowed = ['/i/lists'];
        if (username) {
            allowed.push(`/${username}/lists`);
        }

        return allowed.includes(href);
    };

    const getMainNav = () => document.querySelector('nav[aria-label="主要"]');

    const getTemplateLink = (nav) => {
        if (!nav) return null;

        const selectors = [
            'a[data-testid="AppTabBar_Bookmarks_Link"]',
            'a[data-testid="AppTabBar_Explore_Link"]',
            'a[data-testid="AppTabBar_Notifications_Link"]',
            'a[data-testid="AppTabBar_DirectMessage_Link"]',
            'a[data-testid="AppTabBar_Profile_Link"]',
            'a[href="/i/bookmarks"]',
            'a[href="/explore"]',
            'a[href="/notifications"]',
            'a[href="/i/chat"]'
        ];

        for (const selector of selectors) {
            const link = nav.querySelector(selector);
            if (link) return link;
        }

        return null;
    };

    const detectNavMode = (templateLink) => {
        if (!templateLink) return 'unknown';

        const textContainer = templateLink.querySelector('div[dir="ltr"]');
        const hasMeaningfulText = [...templateLink.querySelectorAll('span')]
            .some(span => {
                const text = span.textContent?.trim();
                return !!text && text !== ' ';
            });

        if (textContainer && hasMeaningfulText) return 'full';
        return 'icon';
    };

    const replaceIconByTemplateSvg = (link) => {
        const svg = link.querySelector('svg');
        const path = svg?.querySelector('path');

        if (!svg || !path) return;
        path.setAttribute('d', LIST_ICON_PATH);
    };

    const replaceFirstMeaningfulText = (root, text) => {
        const spans = root.querySelectorAll('span');
        for (const span of spans) {
            const value = span.textContent?.trim();
            if (value && value !== ' ') {
                span.textContent = text;
                return true;
            }
        }
        return false;
    };

    const normalizeFullModeTextAlignment = (link) => {
        const textContainer = link.querySelector('div[dir="ltr"]');
        if (!textContainer) return;

        textContainer.style.display = 'flex';
        textContainer.style.alignItems = 'center';
        textContainer.style.justifyContent = 'flex-start';
        textContainer.style.textAlign = 'left';
    };

    const cleanupForIconMode = (link) => {
        const textContainers = [...link.querySelectorAll('div[dir="ltr"]')];
        textContainers.forEach(el => el.remove());

        link.setAttribute('aria-label', LIST_TEXT);
        link.setAttribute('title', LIST_TEXT);
    };

    const cleanupForFullMode = (link) => {
        replaceFirstMeaningfulText(link, LIST_TEXT);
        normalizeFullModeTextAlignment(link);
        link.setAttribute('aria-label', LIST_TEXT);
        link.removeAttribute('title');
    };

    const setActiveStyle = (link, active) => {
        const svg = link.querySelector('svg');
        const textContainer = link.querySelector('div[dir="ltr"]');
        const mainTextSpan = [...link.querySelectorAll('span')].find(span => {
            const txt = span.textContent?.trim();
            return txt && txt !== ' ';
        });

        link.setAttribute(ACTIVE_ATTR, active ? 'true' : 'false');

        if (active) {
            link.setAttribute('aria-current', 'page');
        } else {
            link.removeAttribute('aria-current');
        }

        if (svg) {
            svg.style.color = active ? 'rgb(239, 243, 244)' : '';
        }

        if (textContainer) {
            textContainer.style.color = active ? 'rgb(239, 243, 244)' : 'rgb(231, 233, 234)';
            textContainer.style.fontWeight = active ? '700' : '';
        }

        if (mainTextSpan) {
            mainTextSpan.style.fontWeight = active ? '700' : '';
        }
    };

    const spaNavigate = (url) => {
        try {
            if (!url) return;
            if (location.pathname === url) return;

            history.pushState({}, '', url);
            window.dispatchEvent(new PopStateEvent('popstate'));
        } catch (error) {
            warn('SPA 導頁失敗：', error);
            location.assign(url);
        }
    };

    const isLikelyNativeListsItem = (el) => {
        try {
            const username = getCurrentUsername();
            const href = el.getAttribute?.('href') || '';
            const text = el.textContent?.trim() || '';
            const ariaLabel = el.getAttribute?.('aria-label') || '';

            if (isExactListsHref(href, username)) {
                return true;
            }

            if (text === LIST_TEXT) {
                return true;
            }

            if (ariaLabel === LIST_TEXT) {
                return true;
            }

            return false;
        } catch (error) {
            warn('判斷原生列表項目失敗：', error);
            return false;
        }
    };

    const openNativeLists = async (fallbackUrl) => {
        try {
            const username = getCurrentUsername();

            if (isListsPage(username)) {
                return;
            }

            const moreButton = document.querySelector('button[data-testid="AppTabBar_More_Menu"]');

            if (!moreButton) {
                spaNavigate(fallbackUrl);
                return;
            }

            moreButton.click();

            const nativeListsItem = await waitForElementByPredicate((el) => {
                if (!isLikelyNativeListsItem(el)) return false;
                if (el.closest(`a[${INJECTED_ATTR}="true"]`)) return false;
                return true;
            }, 2500);

            if (nativeListsItem) {
                nativeListsItem.click();
                return;
            }

            spaNavigate(fallbackUrl);
        } catch (error) {
            warn('開啟原生列表失敗，改用 fallback：', error);
            spaNavigate(fallbackUrl);
        }
    };

    const bindListsClickBehavior = (link) => {
        if (!link || link.getAttribute(BOUND_ATTR) === 'true') return;

        link.setAttribute(BOUND_ATTR, 'true');

        link.addEventListener('click', async (event) => {
            try {
                event.preventDefault();
                event.stopPropagation();

                const href = link.getAttribute('href') || '/i/lists';
                await openNativeLists(href);
            } catch (error) {
                warn('列表按鈕 click 處理失敗：', error);
                const href = link.getAttribute('href');
                if (href) spaNavigate(href);
            }
        }, true);
    };

    const getInjectedLink = (nav) => nav?.querySelector(`a[${INJECTED_ATTR}="true"]`) || null;

    const removeInjectedLink = () => {
        document.querySelectorAll(`a[${INJECTED_ATTR}="true"]`).forEach(el => el.remove());
    };

    const buildListsLink = (templateLink, username, mode) => {
        const clonedLink = templateLink.cloneNode(true);
        const href = getListHref(username);

        clonedLink.setAttribute('href', href);
        clonedLink.setAttribute(INJECTED_ATTR, 'true');
        clonedLink.setAttribute(MODE_ATTR, mode);
        clonedLink.removeAttribute('data-testid');
        clonedLink.removeAttribute('aria-current');

        replaceIconByTemplateSvg(clonedLink);

        if (mode === 'icon') {
            cleanupForIconMode(clonedLink);
        } else {
            cleanupForFullMode(clonedLink);
        }

        bindListsClickBehavior(clonedLink);
        return clonedLink;
    };

    const insertListsButton = async () => {
        try {
            const nav = await waitForElement('nav[aria-label="主要"]');
            if (!nav) return;

            const username = getCurrentUsername();
            const templateLink = getTemplateLink(nav);

            if (!templateLink) {
                warn('找不到可複製的單一選單項目');
                return;
            }

            const currentMode = detectNavMode(templateLink);
            const existing = getInjectedLink(nav);
            const existingMode = existing?.getAttribute(MODE_ATTR) || null;

            if (existing && existingMode === currentMode) {
                const expectedHref = getListHref(username);
                if (existing.getAttribute('href') !== expectedHref) {
                    existing.setAttribute('href', expectedHref);
                }
                return;
            }

            if (existing) {
                existing.remove();
            }

            const listsLink = buildListsLink(templateLink, username, currentMode);

            const profileLink = nav.querySelector('a[data-testid="AppTabBar_Profile_Link"]');
            const moreButton = nav.querySelector('button[data-testid="AppTabBar_More_Menu"]');

            if (profileLink) {
                nav.insertBefore(listsLink, profileLink);
            } else if (moreButton) {
                nav.insertBefore(listsLink, moreButton);
            } else {
                nav.appendChild(listsLink);
            }

            lastKnownMode = currentMode;
            log(`已插入列表按鈕，模式：${currentMode}`);
        } catch (error) {
            warn('插入列表按鈕失敗：', error);
        }
    };

    const updateListsButtonState = () => {
        try {
            const username = getCurrentUsername();
            const active = isListsPage(username);
            const links = document.querySelectorAll(`a[${INJECTED_ATTR}="true"]`);

            links.forEach(link => {
                const expectedHref = getListHref(username);
                if (link.getAttribute('href') !== expectedHref) {
                    link.setAttribute('href', expectedHref);
                }
                setActiveStyle(link, active);
                bindListsClickBehavior(link);
            });
        } catch (error) {
            warn('更新列表按鈕狀態失敗：', error);
        }
    };

    const syncListsButton = async () => {
        try {
            await insertListsButton();
            updateListsButtonState();
        } catch (error) {
            warn('同步列表按鈕失敗：', error);
        }
    };

    const scheduleSync = () => {
        if (syncScheduled) return;
        syncScheduled = true;

        requestAnimationFrame(async () => {
            syncScheduled = false;
            await syncListsButton();
        });
    };

    const installUrlObserver = () => {
        let lastUrl = location.href;

        const check = () => {
            if (location.href !== lastUrl) {
                lastUrl = location.href;
                scheduleSync();
            }
        };

        const originalPushState = history.pushState;
        history.pushState = function (...args) {
            const result = originalPushState.apply(this, args);
            check();
            return result;
        };

        const originalReplaceState = history.replaceState;
        history.replaceState = function (...args) {
            const result = originalReplaceState.apply(this, args);
            check();
            return result;
        };

        window.addEventListener('popstate', check);
        setInterval(check, 1000);
    };

    const installMutationObserver = () => {
        const observer = new MutationObserver(() => {
            scheduleSync();
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    };

    const installResizeObserver = () => {
        let resizeTimer = null;

        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                const nav = getMainNav();
                const templateLink = getTemplateLink(nav);
                const mode = detectNavMode(templateLink);

                if (mode !== lastKnownMode) {
                    removeInjectedLink();
                    lastKnownMode = mode;
                }

                scheduleSync();
            }, 120);
        });
    };

    const init = async () => {
        try {
            await syncListsButton();
            installUrlObserver();
            installMutationObserver();
            installResizeObserver();
        } catch (error) {
            warn('初始化失敗：', error);
        }
    };

    init();
})();
