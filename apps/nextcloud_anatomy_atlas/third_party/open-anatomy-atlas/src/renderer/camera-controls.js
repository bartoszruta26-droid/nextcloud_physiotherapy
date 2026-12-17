/* SPDX-License-Identifier: MIT */
function bindAtlasCamera(canvas, renderer, pick, dismissHover) {
  const points = new Map();
  const dragging = value => canvas.classList.toggle('dragging', value);
  const position = e => ({ x: e.clientX, y: e.clientY });
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  let tap = false;
  let pan = false;

  canvas.addEventListener('pointerdown', e => {
    canvas.focus({preventScroll:true});
    dismissHover();
    canvas.setPointerCapture(e.pointerId);
    points.set(e.pointerId, position(e));
    tap = points.size === 1 && e.button === 0;
    pan = points.size === 1 && (e.button !== 0 || e.shiftKey);
    dragging(points.size > 1);
  });

  canvas.addEventListener('pointermove', e => {
    const old = points.get(e.pointerId);
    if (!old) return;
    const next = position(e);
    const dx = next.x - old.x, dy = next.y - old.y;
    if (tap && distance(old, next) < 3) return;
    tap = false;
    dragging(true);
    points.set(e.pointerId, next);
    if (points.size === 1) {
      if (pan) renderer.pan(dx, dy);
      else renderer.orbit(dx, dy);
    } else if (points.size === 2) {
      // Only one pointer changed, so the midpoint moved by half its delta.
      const other = [...points.values()].find(p => p !== next);
      const before = distance(old, other), after = distance(next, other);
      if (dx || dy) renderer.pan(dx / 2, dy / 2);
      if (before >= 4 && after >= 4 && before !== after) renderer.zoom(before / after);
    }
  });

  function finish(e) {
    const old = points.get(e.pointerId);
    if (!old) return;
    const select = e.type === 'pointerup' && tap && distance(old, position(e)) < 3;
    points.delete(e.pointerId);
    tap = false;
    dragging(points.size > 0);
    if (select) pick(e);
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, finish);
  }
  function reset() {
    points.clear();
    tap = false;
    dragging(false);
    dismissHover();
  }
  canvas.addEventListener('blur', reset);
  const arrows = new Map([['ArrowLeft',[-16,0]], ['ArrowRight',[16,0]],
    ['ArrowUp',[0,-16]], ['ArrowDown',[0,16]]]);
  canvas.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || e.isComposing) return;
    const delta = arrows.get(e.key);
    if (delta) {
      if (e.shiftKey) renderer.pan(...delta);
      else renderer.orbit(...delta);
    } else if (e.key === '+' || e.key === '=') renderer.zoom(1 / 1.2);
    else if (e.key === '-') renderer.zoom(1.2);
    else return;
    e.preventDefault();
    dismissHover();
  });
  return {active: () => points.size > 0, reset};
}
if (typeof module !== 'undefined' && module.exports) module.exports = bindAtlasCamera;
