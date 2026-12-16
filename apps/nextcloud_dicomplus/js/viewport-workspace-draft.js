/* Pure workspace state; no image rendering or geometry validation. */
(function (root) {
    'use strict';
    function create(layout = 1) {
        if (![1, 2, 4].includes(layout)) throw new RangeError('Invalid layout');
        return {layout, active: 0, views: Array.from({length: layout}, () => ({series: null, slice: 0}))};
    }
    function select(state, index) {
        if (!Number.isInteger(index) || index < 0 || index >= state.views.length) throw new RangeError('Invalid viewport');
        return {...state, active: index};
    }
    function scroll(state, slice, count) {
        if (!Number.isInteger(slice) || !Number.isInteger(count) || count < 1 || slice < 0 || slice >= count) throw new RangeError('Invalid slice');
        return {...state, views: state.views.map((view, index) => index === state.active ? {...view, slice} : view)};
    }
    // Index synchronization is limited to the exact same ordered series.
    function assign(state, index, series, count) {
        select(state, index);
        if (typeof series !== 'string' || !series.trim() || !Number.isSafeInteger(count) || count < 1) throw new RangeError('Invalid series');
        return {...state, views: state.views.map((v,i) => i === index ? {series, count, slice: 0} : v)};
    }
    function syncScroll(state, slice) {
        const source = state.views[state.active];
        if (!source.series) throw new RangeError('No assigned series');
        const next = scroll(state, slice, source.count);
        return {...next, views: next.views.map(v => v.series === source.series && v.count === source.count ? {...v, slice} : v)};
    }
    const api = {create, select, scroll, assign, syncScroll};
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.PhysioViewportWorkspaceDraft = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
