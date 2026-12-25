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

    function applyMode() {
        enabled = mode === 'on' || (mode !== 'off' && touch);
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
