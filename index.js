// Companion for st-chatu8. Only work with its interface, never with chat data.
(() => {
    'use strict';
    const root = document.documentElement;
    const ios = /iPhone|iPod|iPad/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (root.hasAttribute('data-ctt-ready')) return;
    root.setAttribute('data-ctt-ready', '');
    const touch = ios || navigator.maxTouchPoints > 0 || matchMedia('(pointer: coarse)').matches;
    const key = 'chatu8-tt-ios.mode.v1';
    let mode = 'auto';
    try { mode = localStorage.getItem(key) || mode; } catch {}
    let enabled, status;
    // Local appearance is independent of the user's original palette.
    const skinKey = 'chatu8-tt-ios.appearance.v1';
    const skins = { motion: '月映千山 · 动效', still: '月映千山 · 静态', original: '跟随原版' };
    let skin = 'motion';
    try {
        const saved = localStorage.getItem(skinKey);
        if (Object.keys(skins).includes(saved)) skin = saved;
    } catch {}

    function setSkin(value) {
        skin = value;
        try { localStorage.setItem(skinKey, skin); } catch {}
        applySkin();
        resize();
    }

    function applySkin() {
        if (enabled && skin !== 'original') root.dataset.cttSkin = skin;
        else root.removeAttribute('data-ctt-skin');
        document.querySelectorAll('select.ctt-appearance').forEach(el => { el.value = skin; });
    }

    function appearancePicker(parent) {
        const label = document.createElement('label');
        label.className = 'ctt-skin-field';
        label.textContent = '智绘姬外观';
        const select = document.createElement('select');
        select.className = 'ctt-appearance';
        for (const [value, text] of Object.entries(skins)) select.add(new Option(text, value));
        select.value = skin;
        select.addEventListener('change', () => setSkin(select.value));
        label.append(select);
        parent.prepend(label);
    }

    // Hand-drawn line symbols, kept out of the native menu's accessible names.
    const glyphs = {
        main: 'M3 6h8m4 0h6M3 12h2m4 0h12M3 18h11m4 0h3M11 4h4v4h-4zM5 10h4v4H5zM14 16h4v4h-4z',
        sd: 'M4 4h16v16H4zM4 17l5-6 4 4 3-3 4 5M15 8h.2',
        novelai: 'M3 21l5-10 10-8 3 3-8 10zM3 21l8-8M8 11l5 5',
        comfyui: 'M3 3h6v6H3zM15 15h6v6h-6zM9 6h9v9M6 15v6m-3-3h6',
        comfyui_video: 'M3 6h12v12H3zM15 10l6-4v12l-6-4z',
        runninghub: 'M7 18H6a4 4 0 0 1 0-8 6 6 0 0 1 12-1 4.5 4.5 0 0 1 0 9h-1M12 21V11m-4 4 4-4 4 4',
        runninghub_video: 'M3 4h18v16H3zM10 9l5 3-5 3zM6 4v16M18 4v16',
        video_assets: 'M3 6h7l2 2h9v12H3zM10 11l5 2.5-5 2.5z',
        video_asset_gen: 'M2 6h10v3M2 6v14h15v-6M17 2l1.5 4L22 7.5 18.5 9 17 13l-1.5-4L12 7.5 15.5 6zM6 11l4 2.5L6 16z',
        banana: 'M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5zM19 2v4m-2-2h4',
        llm: 'M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-5 3v-3a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM7 9h10M7 13h6',
        vocabulary: 'M4 5q4-2 8 1 4-3 8-1v14q-4-2-8 1-4-3-8-1zM12 6v14',
        knowledgeBase: 'M4 4v16M8 4v16M12 4v16M15 5l5 14',
        character: 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0zM4 20a8 6 0 0 1 16 0',
        theme: 'M12 3a9 9 0 1 0 0 18c4 0 0-5 4-6 8 0 6-12-4-12zM7 12h.3M9 8h.3M14 7h.3M17 10h.3',
        fab: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0zM8 12a4 4 0 0 1 4-4',
        'image-cache': 'M3 8v13h13M7 3h14v14H7zM7 14l5-5 3 3 2-2 4 4',
        regex: 'M7 5H4v14h3M17 5h3v14h-3M12 8v8m-3-6 6 4m-6 0 6-4',
        about: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0zM12 11v5M12 7.5v.5',
        log: 'M5 3h11l3 3v15H5zM9 9h6M9 13h6M9 17h4',
        send_data: 'M3 10l18-7-7 18-3-8zM11 13L21 3'
    };

    function decoratePanel() {
        const header = panel?.querySelector('.st-chatu8-modal-header');
        if (!header) return;
        if (!header.querySelector('.ctt-landscape')) header.insertAdjacentHTML('afterbegin', landscape());
        for (const link of nav.querySelectorAll('a[data-tab]')) {
            const d = glyphs[link.dataset.tab];
            if (!d || link.querySelector('.ctt-symbol')) continue;
            link.insertAdjacentHTML('afterbegin', '<svg class="ctt-symbol" aria-hidden="true" viewBox="0 0 24 24"><path d="' + d + '"/></svg>');
        }
    }

    function installThemePicker() {
        const tab = panel?.querySelector('#ch-tab-theme');
        if (tab && !tab.querySelector('.ctt-skin-field')) appearancePicker(tab);
    }
    const contentChanges = new MutationObserver(installThemePicker);

    // A small, deterministic panorama. Only its fog, reflections and stars move.
    function landscape() {
        let seed = 178;
        const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
        function ridge(points, fill, rough, trees) {
            let line = '', pines = '';
            for (let i = 1; i < points.length; i++) {
                const [x, y] = points[i-1], [end, y2] = points[i];
                for (let k = x; k < end; k += 2) {
                    const h = (y + (y2 - y) * (k-x) / (end-x) + rough * (rand()-.5 + Math.sin(k*.26)*.45)).toFixed(1);
                    line += (line ? 'L' : 'M') + k + ' ' + h;
                    if (trees && rand() < .28) {
                        const size = (.25 + rand() * trees).toFixed(2);
                        pines += '<use href="#ctt-fir" transform="translate(' + k + ' ' + h + ') scale(' + size + ')"/>';
                    }
                }
            }
            return '<g fill="' + fill + '"><path d="' + line + 'V115H0Z"/>' + pines + '</g>';
        }
        const stars = Array.from({length:82}, () => {
            const x = Math.floor(rand()*1080), y = Math.floor(rand()*63);
            return '<circle cx="'+x+'" cy="'+y+'" r="'+(.3+rand()*.78).toFixed(2)+'" opacity="'+(.28+rand()*.72).toFixed(2)+'"/>';
        }).join('');
        const ripples = Array.from({length:45}, () =>
            'M'+Math.round(535+(rand()-.5)*rand()*160)+' '+Math.round(80+rand()*34)+'h'+Math.ceil(2+rand()*15)).join('');
        return `<svg class="ctt-landscape" viewBox="0 0 1080 112" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <defs>
            <radialGradient id="ctt-sky" cx=".505" cy=".67" r=".58" gradientTransform="translate(0 -1.34) scale(1 3)">
              <stop stop-color="#b3d5c7"/><stop offset=".19" stop-color="#72b6b6"/><stop offset=".53" stop-color="#265877"/><stop offset="1" stop-color="#0b1c32"/>
            </radialGradient>
            <linearGradient id="ctt-mist" x2="0" y2="1"><stop stop-color="#39728c"/><stop offset="1" stop-color="#92c7c1"/></linearGradient>
            <linearGradient id="ctt-water" x2="0" y2="1"><stop stop-color="#7fb4b7"/><stop offset=".25" stop-color="#3e8291"/><stop offset="1" stop-color="#20465d"/></linearGradient>
            <radialGradient id="ctt-glow"><stop stop-color="#ffedaf" stop-opacity=".85"/><stop offset="1" stop-color="#fff5c6" stop-opacity="0"/></radialGradient>
            <path id="ctt-fir" d="M0-19l-2 7 1.4-.4-3 5L-2-8l-3 5 2-1-3 5L0 0l6 2-3-6 2 1-4-6 2 1-2.5-5 1.5 1Z"/>
          </defs>
          <path fill="url(#ctt-sky)" d="M0 0h1080v112H0z"/>
          <g fill="#fff4d7" class="ctt-stars">${stars}
            <path d="M416 16l1 4 4 1-4 1-1 4-1-4-4-1 4-1zM630 7l.9 3 3 1-3 1-.9 3-1-3-3-1 3-1z"/>
          </g>
          <path class="ctt-shooting-star" d="M611 3l-49 19 1 1z" opacity="0" fill="#fffbdb"/>
          <circle cx="546" cy="42" r="60" fill="url(#ctt-glow)"/>
          <circle cx="546" cy="42" r="22" fill="#fff4cf"/>
          <circle cx="546" cy="42" r="28" fill="none" stroke="#fff1c0" stroke-width=".65" opacity=".6"/>
          <path d="M470 46q53-4 96 0l32 1-80 1zM550 35l30-2 25 2z" fill="#fffae8" opacity=".46" class="ctt-drift"/>
          ${ridge([[0,12],[236,9],[287,30],[341,6],[380,39],[426,28],[465,48],[481,44],[534,72],[576,55],[594,56],[660,19],[680,31],[711,21],[760,34],[804,9],[870,32],[1082,12]],'url(#ctt-mist)',3,0)}
          ${ridge([[0,32],[269,53],[318,26],[349,44],[372,43],[417,66],[447,58],[498,78],[599,78],[652,46],[678,51],[744,16],[831,48],[940,6],[1082,31]],'#336783',4,0)}
          <path d="M180 63Q305 18 459 70T776 45L910 76 280 95Z" fill="#b2dedd" opacity=".23" class="ctt-drift"/>
          ${ridge([[0,58],[270,12],[342,61],[391,53],[445,77],[506,84],[615,81],[675,65],[711,65],[768,40],[822,48],[900,20],[1082,48]],'#19445b',3,.32)}
          <path fill="url(#ctt-water)" d="M0 79h1080v33H0z"/>
          <path d="M255 84h234m82-2h155M328 91h170m115 7h101M363 104h135m95 2h65" stroke="#a4cccb" opacity=".42"/>
          <path class="ctt-glints" d="${ripples}" stroke="#ffebac" stroke-linecap="round" opacity=".76"/>
          ${ridge([[0,60],[241,26],[297,59],[332,70],[381,82],[448,95],[520,119],[613,121],[683,94],[734,83],[783,64],[808,68],[870,32],[1082,62]],'#102e43',3,.68)}
          ${ridge([[0,38],[188,47],[266,83],[319,95],[429,119],[663,121],[742,97],[858,67],[959,22],[1082,42]],'#091d30',3,1.1)}
          <g fill="#0e2c3c" class="ctt-boat">
            <path d="M576 92q19 3 38-1l-6 5h-26zM584 92q5-14 16 0zM603 92v-9h1v9z"/>
            <path d="M604 87l9 12" stroke="#12283b"/>
            <circle cx="598" cy="89" r="9" fill="url(#ctt-glow)"/><circle cx="598" cy="89" r="1.7" fill="#ffda87"/>
          </g>
          <path class="ctt-boat" d="M595 99h6m-4 3h6m-9 3h4" stroke="#ffda87" opacity=".66"/>
          <path fill="none" stroke="#112f44" stroke-width="1.35" stroke-linecap="round" d="M463 29q6 0 8 4 2-6 8-7m6 13q4-1 6 2 1-4 5-5m-38 4q4-1 6 2 1-4 5-5"/>
        </svg>`;
    }

    function applyMode() {
        enabled = mode === 'on' || (mode !== 'off' && touch);
        applySkin();
        if (enabled) { refreshMenu(); resize(); }
        else {
            root.removeAttribute('data-ctt');
            root.removeAttribute('data-ctt-short');
            for (const name of ['width','height','x','y','bar']) root.style.removeProperty('--ctt-' + name);
        }
        if (status) status.textContent = !panel ? '等待智绘姬加载，请确认已启用原插件' :
            (enabled ? '适配已开启' : '使用原布局');
    }

    function installControls() {
        const host = document.getElementById('extensions_settings2') || document.getElementById('extensions_settings');
        if (host && !document.getElementById('ctt-controls')) {
            const block = document.createElement('div');
            block.id = 'ctt-controls';
            block.innerHTML = '<label for="ctt-mode">智绘姬 · TT 横竖屏适配</label>' +
                '<select id="ctt-mode"><option value="auto">自动识别触屏设备</option>' +
                '<option value="on">强制开启</option><option value="off">关闭适配</option></select><small></small>';
            const select = block.querySelector('select');
            status = block.querySelector('small');
            select.value = mode;
            select.addEventListener('change', () => {
                mode = select.value;
                try { localStorage.setItem(key,mode); } catch {}
                applyMode();
            });
            appearancePicker(block);
            host.append(block);
            applyMode();
        }
    }


    const viewport = window.visualViewport;
    const layers = '#ch-settings-modal, .st-chatu8-edit-dialog, .st-chatu8-confirm-box, ' +
        '.st-chatu8-popup-bubble, .st-chatu8-workflow-viz-dialog, ' +
        '.st-chatu8-entry-edit-modal, #st-chatu8-ai-dialog, .st-chatu8-position-modal-dialog, .st-chatu8-content-modal-dialog';
    let panel, nav, fab, picker, frame, settle;
    const set = (element, name, value) => {
        if (element.style.getPropertyValue(name) !== value) element.style.setProperty(name, value);
    };

    // Use the original links so switching tabs still runs the extension's own handlers.
    function refreshMenu() {
        if (!enabled || !picker || !nav) return;
        const options = [new Option('全部栏目', '')];
        options[0].disabled = true;
        for (const link of nav.querySelectorAll('a[data-tab]')) {
            if (link.hidden || getComputedStyle(link).display === 'none') continue;
            const option = new Option(link.textContent.trim(), link.dataset.tab);
            option.selected = link.classList.contains('active');
            options.push(option);
        }
        picker.replaceChildren(...options);
    }

    function alignTab() {
        const active = nav?.querySelector('.active');
        if (!active || !nav.clientWidth) return;
        const area = nav.getBoundingClientRect();
        const item = active.getBoundingClientRect();
        if (item.left < area.left || item.right > area.right)
            nav.scrollLeft += item.left - area.left + (item.width - area.width) / 2;
        if (item.top < area.top || item.bottom > area.bottom)
            nav.scrollTop += item.top - area.top + (item.height - area.height) / 2;
    }

    // Scroll only the plugin's own containers. Scrolling the document moves the chat.
    function revealInput() {
        const input = document.activeElement;
        if (!input?.matches('input, textarea, [contenteditable="true"]')) return;
        const boundary = input.closest(layers);
        if (!boundary) return;
        for (let box = input.parentElement; box; box = box.parentElement) {
            if (box.scrollHeight > box.clientHeight && /auto|scroll/.test(getComputedStyle(box).overflowY)) {
                const rect = input.getBoundingClientRect();
                const bounds = box.getBoundingClientRect();
                if (rect.height > bounds.height - 16 || rect.top < bounds.top + 8)
                    box.scrollTop += rect.top - bounds.top - 8;
                else if (rect.bottom > bounds.bottom - 8)
                    box.scrollTop += rect.bottom - bounds.bottom + 8;
            }
            if (box === boundary) break;
        }
    }

    function positionFab() {
        if (!enabled || !fab) return;
        // Keep the saved position intact. The original drag uses transform until release.
        set(fab, '--ctt-left', fab.style.left || '20px');
        set(fab, '--ctt-top', fab.style.top || '65vh');
        set(fab, '--ctt-fw', fab.offsetWidth + 'px');
        set(fab, '--ctt-fh', fab.offsetHeight + 'px');
    }

    // TT's toolbar can sit below the iOS status area or overlap it. Measure
    // the lower edge relative to the visible viewport, not the sum of heights.
    const barIds = ['top-bar', 'top-settings-holder', 'ai-config-button'];
    const barSize = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null;
    const barChanges = new MutationObserver(resize);
    let bars = [];
    function watchBars() {
        const next = barIds.map(id => document.getElementById(id)).filter(Boolean);
        if (next.length === bars.length && next.every((el, i) => el === bars[i])) return;
        barSize?.disconnect();
        barChanges.disconnect();
        bars = next;
        for (const el of bars) {
            barSize?.observe(el);
            barChanges.observe(el, { attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
        }
        schedule();
    }

    function toolbarInset(x, y, width) {
        let bottom = 0;
        for (const el of bars) {
            const rect = el.getBoundingClientRect();
            // A full-height wrapper or an expanded drawer is not the toolbar.
            if (!rect.width || !rect.height || rect.right <= x || rect.left >= x + width ||
                rect.bottom <= y || rect.bottom - y > Math.min(180, innerHeight * 0.45)) continue;
            const style = getComputedStyle(el);
            if (style.visibility !== 'visible' || style.opacity === '0') continue;
            bottom = Math.max(bottom, rect.bottom - y);
        }
        if (bottom) return Math.ceil(bottom) + 6 + 'px';
        // Some TT themes replace the standard toolbar nodes.
        if (!bars.length) return 'max(0px, calc(var(--topBarBlockSize, 48px) + 6px - var(--ctt-y)))';
        return '0px';
    }

    function layout() {
        frame = 0;
        if (!enabled || viewport?.scale > 1.02) return; // Leave pinch zoom to WebKit.
        const width = viewport?.width || innerWidth;
        const height = viewport?.height || innerHeight;
        const x = viewport?.offsetLeft || 0, y = viewport?.offsetTop || 0;
        watchBars();
        set(root, '--ctt-bar', toolbarInset(x, y, width));
        for (const [key, value] of Object.entries({ width, height, x, y }))
            set(root, '--ctt-' + key, value + 'px');
        // A keyboard can make a portrait screen wider than its visible height.
        root.dataset.ctt = width >= 540 && innerWidth > innerHeight ? 'side' : 'top';
        root.toggleAttribute('data-ctt-short', height < 285 || (height < 415 && root.dataset.ctt === 'top'));
        positionFab();
        alignTab();
        revealInput();
    }
    function schedule() {
        if (enabled && !frame) frame = requestAnimationFrame(layout);
    }
    function resize() {
        if (!enabled) return;
        schedule();
        clearTimeout(settle);
        settle = setTimeout(schedule, 320);
    }
    const menuChanges = new MutationObserver(() => {
        refreshMenu();
        schedule();
    });
    const fabChanges = new MutationObserver(positionFab);
    const fabSize = typeof ResizeObserver === 'function' ? new ResizeObserver(positionFab) : null;

    function attach() {
        installControls();
        watchBars();
        const nextPanel = document.getElementById('ch-settings-modal');
        if (nextPanel !== panel) {
            menuChanges.disconnect();
            contentChanges.disconnect();
            panel = nextPanel;
            picker = null;
            nav = panel?.querySelector('.st-chatu8-nav');
            const close = panel?.querySelector('#ch-settings-modal-close');
            if (nav && close) {
                panel.querySelector('.ctt-menu')?.remove();
                const label = document.createElement('label');
                label.className = 'ctt-menu';
                label.textContent = '全部栏目 ▾';
                picker = document.createElement('select');
                picker.setAttribute('aria-label', '切换智绘姬栏目');
                picker.addEventListener('change', () => {
                    const link = Array.from(nav.querySelectorAll('a[data-tab]'))
                        .find(a => a.dataset.tab === picker.value);
                    link?.click();
                    picker.blur();
                });
                label.append(picker);
                close.before(label);
                decoratePanel();
                installThemePicker();
                const tabs = panel.querySelector('.st-chatu8-content');
                if (tabs) contentChanges.observe(tabs, { childList: true });
                nav.addEventListener('click', event => {
                    if (!enabled || !event.target.closest('a[data-tab]')) return;
                    const content = panel.querySelector('.st-chatu8-content');
                    if (content) content.scrollTop = 0;
                });
                close.setAttribute('aria-label', '关闭智绘姬设置');
                menuChanges.observe(nav, { childList: true, subtree: true, attributes: true,
                    attributeFilter: ['class', 'style', 'hidden'] });
                menuChanges.observe(panel, { attributes: true, attributeFilter: ['style', 'class'] });
                refreshMenu();
            }
            applyMode();
        }
        const nextFab = document.getElementById('st-chatu8-fab');
        if (nextFab !== fab) {
            fabChanges.disconnect();
            fabSize?.disconnect();
            fab = nextFab;
            if (fab) {
                positionFab();
                fabChanges.observe(fab, { attributes: true, attributeFilter: ['style'] });
                fabSize?.observe(fab);
            }
        }
    }
    function start() {
        applyMode();
        attach();
        // A deliberate selection of a stock palette should always show it.
        document.addEventListener('click', e => {
            if (enabled && e.target.closest?.('#ch-settings-modal #ch-toggle-theme')) setSkin('original');
        }, true);
        document.addEventListener('change', e => {
            if (enabled && e.isTrusted && e.target.matches?.('#ch-settings-modal #theme_id')) setSkin('original');
        }, true);
        // Both roots are inserted directly under body, sometimes after extension loading.
        new MutationObserver(attach).observe(document.body, { childList: true });
        for (const event of ['resize', 'orientationchange', 'pageshow'])
            window.addEventListener(event, resize, { passive: true });
        viewport?.addEventListener('resize', resize, { passive: true });
        viewport?.addEventListener('scroll', schedule, { passive: true });
        document.addEventListener('transitionend', e => {
            if (bars.includes(e.target)) schedule();
        });
        document.addEventListener('focusin', e => {
            if (e.target.closest?.(layers)) resize();
        });
    }
    if (document.body) start();
    else document.addEventListener('DOMContentLoaded', start, { once: true });
})();
