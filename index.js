// Companion for st-chatu8. Only work with its interface, never with chat data.
(() => {
    'use strict';
    const root = document.documentElement;
    const ios = /iPhone|iPod|iPad/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (!ios && !navigator.maxTouchPoints && !matchMedia('(pointer: coarse)').matches) return;
    if (root.hasAttribute('data-ctt')) return;

    const viewport = window.visualViewport;
    const layers = '#ch-settings-modal, .st-chatu8-edit-dialog, .st-chatu8-confirm-box, ' +
        '.st-chatu8-popup-bubble, .st-chatu8-workflow-viz-dialog, ' +
        '.st-chatu8-entry-edit-modal, #st-chatu8-ai-dialog';
    let panel, nav, fab, picker, frame, settle;
    const set = (element, name, value) => {
        if (element.style.getPropertyValue(name) !== value) element.style.setProperty(name, value);
    };

    // Use the original links so switching tabs still runs the extension's own handlers.
    function refreshMenu() {
        if (!picker || !nav) return;
        const options = [new Option('全部栏目', '')];
        options[0].disabled = true;
        for (const link of nav.querySelectorAll('a[data-tab]')) {
            if (link.hidden || getComputedStyle(link).display === 'none') continue;
            const option = new Option(link.innerText.trim(), link.dataset.tab);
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
        if (!fab) return;
        // Keep the saved position intact. The original drag uses transform until release.
        set(fab, '--ctt-left', fab.style.left || '20px');
        set(fab, '--ctt-top', fab.style.top || '65vh');
        set(fab, '--ctt-fw', fab.offsetWidth + 'px');
        set(fab, '--ctt-fh', fab.offsetHeight + 'px');
    }

    function layout() {
        frame = 0;
        if (viewport?.scale > 1.02) return; // Leave pinch zoom to WebKit.
        const width = viewport?.width || innerWidth;
        const height = viewport?.height || innerHeight;
        const x = viewport?.offsetLeft || 0, y = viewport?.offsetTop || 0;
        for (const [key, value] of Object.entries({ width, height, x, y }))
            set(root, '--ctt-' + key, value + 'px');
        // A keyboard can make a portrait screen wider than its visible height.
        root.dataset.ctt = width >= 540 && (innerWidth > innerHeight || width >= 760) ? 'side' : 'top';
        root.toggleAttribute('data-ctt-short', height < 285);
        positionFab();
        alignTab();
        revealInput();
    }
    function schedule() {
        if (!frame) frame = requestAnimationFrame(layout);
    }
    function resize() {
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
        const nextPanel = document.getElementById('ch-settings-modal');
        if (nextPanel !== panel) {
            menuChanges.disconnect();
            panel = nextPanel;
            nav = panel?.querySelector('.st-chatu8-nav');
            const close = panel?.querySelector('#ch-settings-modal-close');
            if (nav && close) {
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
                close.setAttribute('aria-label', '关闭智绘姬设置');
                menuChanges.observe(nav, { childList: true, subtree: true, attributes: true,
                    attributeFilter: ['class', 'style', 'hidden'] });
                menuChanges.observe(panel, { attributes: true, attributeFilter: ['style', 'class'] });
                refreshMenu();
            }
            schedule();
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
        layout();
        attach();
        // Both roots are inserted directly under body, sometimes after extension loading.
        new MutationObserver(attach).observe(document.body, { childList: true });
        for (const event of ['resize', 'orientationchange', 'pageshow'])
            window.addEventListener(event, resize, { passive: true });
        viewport?.addEventListener('resize', resize, { passive: true });
        viewport?.addEventListener('scroll', schedule, { passive: true });
        document.addEventListener('focusin', e => {
            if (e.target.closest(layers)) resize();
        });
    }
    if (document.body) start();
    else document.addEventListener('DOMContentLoaded', start, { once: true });
})();
