// ==UserScript==
// @name         X 首頁顯示列表按鈕 v2.0.0
// @namespace    https://example.com/tampermonkey
// @version      2.0.0
// @description  在 X 左側主選單中加入「列表」按鈕，支援高亮、SPA 導頁與響應式版型
// @author       OpenAI
// @match        https://x.com/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=twitter.com
// @grant        none
// @license      MIT
// ==/UserScript==

(() => {
    'use strict';

    const LIST_TEXT = '列表';
    const INJECTED_ATTR = 'data-tm-lists-link';

    // X 原生 icon-lists 的路徑；拿掉內框就是選取中的實心版
    const ICON_FILLED = 'M8 12v2h8v-2zm0-2h8V8H8zM8 2q-1.02-.01-1.72.04a4 4 0 0 0-1.37.34 3.5 3.5 0 0 0-1.53 1.53c-.22.43-.3.89-.34 1.37Q2.99 5.98 3 7v10q-.01 1.02.04 1.72c.04.48.12.94.34 1.37.34.66.87 1.2 1.53 1.53.43.22.89.3 1.37.34q.7.05 1.72.04h8q1.03.01 1.73-.04c.47-.04.93-.12 1.36-.34a3.5 3.5 0 0 0 1.53-1.53c.22-.43.3-.89.34-1.37q.05-.7.04-1.72V7q.01-1.03-.04-1.72a4 4 0 0 0-.34-1.37 3.5 3.5 0 0 0-1.53-1.53c-.43-.22-.89-.3-1.36-.34Q17.03 1.99 16 2z';
    const ICON_OUTLINE = `${ICON_FILLED}m8 2c.72 0 1.2 0 1.56.03s.52.08.62.13q.43.23.66.66c.05.1.1.26.13.62.03.37.03.84.03 1.56v10c0 .72 0 1.2-.03 1.56s-.08.52-.13.62a1.5 1.5 0 0 1-.66.66c-.1.05-.26.1-.62.13S16.72 20 16 20H8c-.71 0-1.2 0-1.56-.03a2 2 0 0 1-.62-.13 1.5 1.5 0 0 1-.65-.66c-.06-.1-.1-.27-.14-.62C5 18.2 5 17.72 5 17V7c0-.72 0-1.2.03-1.56.03-.35.08-.52.14-.62q.22-.43.65-.66c.1-.05.27-.1.62-.13C6.81 4 7.3 4 8 4z`;

    const isListsPage = (href) => ['/i/lists', href]
        .some(base => location.pathname === base || location.pathname.startsWith(`${base}/`));

    const buildListsLink = (profileLink) => {
        const link = profileLink.cloneNode(true);
        ['id', 'data-testid', 'data-status', 'data-base-ui-tooltip-trigger'].forEach(name => link.removeAttribute(name));
        link.classList.remove('active');
        link.setAttribute(INJECTED_ATTR, 'true');
        link.setAttribute('aria-label', LIST_TEXT);
        link.title = LIST_TEXT;

        // 原生項目疊了空心、實心兩個 svg，只留一個並自行切換路徑
        const [svg, ...otherSvgs] = link.querySelectorAll('svg');
        otherSvgs.forEach(el => el.parentElement.remove());
        svg.parentElement.classList.remove('opacity-0');
        svg.dataset.icon = 'icon-lists';
        svg.innerHTML = '<path fill-rule="evenodd" clip-rule="evenodd"></path>';

        const label = link.querySelector('[data-label]');
        label.dataset.label = LIST_TEXT;
        label.textContent = LIST_TEXT;

        link.addEventListener('click', (event) => {
            // 保留 Ctrl / Shift 等開新分頁的瀏覽器行為
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();

            // X 的路由會攔截 history.pushState，直接呼叫即可換頁而不重載
            const href = link.getAttribute('href');
            if (location.pathname !== href) history.pushState({}, '', href);
        });

        return link;
    };

    const syncListsButton = () => {
        // 只有桌面側欄的項目有 data-label；手機版抽屜已內建「列表」，不需插入
        const profileLink = document.querySelector('nav a:has([data-label]) svg[data-icon="icon-person"]')?.closest('a');
        if (!profileLink) return;

        let link = document.querySelector(`a[${INJECTED_ATTR}]`);
        if (!link) {
            link = buildListsLink(profileLink);
            profileLink.before(link);
        }

        const href = `${profileLink.getAttribute('href')}/lists`;
        const active = isListsPage(href);

        link.setAttribute('href', href);
        if (active) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
        link.querySelector('path').setAttribute('d', active ? ICON_FILLED : ICON_OUTLINE);
        link.querySelector('[data-label]').style.fontWeight = active ? '700' : '500';
    };

    let syncScheduled = false;
    const scheduleSync = () => {
        if (syncScheduled) return;
        syncScheduled = true;
        requestAnimationFrame(() => {
            syncScheduled = false;
            try {
                syncListsButton();
            } catch (error) {
                console.warn('[X Lists Button] 同步列表按鈕失敗：', error);
            }
        });
    };

    // SPA 換頁與側欄重繪都會變動 DOM，監聽這裡就夠了
    new MutationObserver(scheduleSync).observe(document.body, { childList: true, subtree: true });
    scheduleSync();
})();
