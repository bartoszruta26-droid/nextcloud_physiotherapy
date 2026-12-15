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
    const api = {create, select, scroll};
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.PhysioViewportWorkspaceDraft = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
