(() => {
 'use strict';
 function destination(link, picks, modes) {
  const url = new URL(link.dataset.base, location.href);
  if (url.origin !== location.origin) return null;
  const params = url.searchParams;
  for (const key of [...params.keys()]) {
   if (/^(muscle|structure|selectedMuscles|extraStructures|offset)(\[|$)/.test(key)) params.delete(key);
  }
  for (const key of ['sex','view']) params.set(key,link.dataset[key]);
  for (const mode of modes) params.set(mode.name,mode.value);
  const seen = new Set();
  for (const pick of picks) {
   const key = pick.dataset.exerciseKey;
   const id = key + ':' + pick.value;
   if (!pick.checked || seen.has(id)) continue;
   seen.add(id);
   params.append(key+'[]',pick.value);
  }
  return seen.size ? url.href : null;
 }
 if (typeof module !== 'undefined' && module.exports) {
  module.exports = destination;
  return;
 }
 function init() {
  const box = document.getElementById('exercise-selection');
  if (!box) return;
  const picks = Array.from(document.querySelectorAll('[data-exercise-key]'));
  if (!picks.length) return;
  const link = box.querySelector('[data-base]');
  const modes = box.querySelectorAll('select');
  const list = box.querySelector('ul');
  const clear = box.querySelector('button');
  function render() {
   const href = destination(link,picks,modes);
   link.hidden = !href;
   clear.disabled = !href;
   if (href) link.href = href;
   else link.removeAttribute('href');
   list.replaceChildren();
   const selected = new Map();
   for (const pick of picks) {
    if (pick.checked) selected.set(pick.dataset.exerciseKey+':'+pick.value,pick);
   }
   for (const pick of selected.values()) {
    const item = document.createElement('li');
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Usuń · '+pick.parentElement.querySelector('span').textContent;
    remove.addEventListener('click',()=>{
     pick.checked = false;
     pick.dispatchEvent(new Event('change'));
     box.querySelector('select').focus();
    });
    item.append(remove);
    list.append(item);
   }
   box.querySelector('p[role]').textContent = 'Wybrano pozycji: '+selected.size;
  }
  for (const pick of picks) {
   pick.parentElement.hidden = false;
   const back = document.createElement('a');
   back.href = '#exercise-selection';
   back.textContent = ' Przejdź do wyboru';
   pick.parentElement.after(back);
   pick.addEventListener('change',()=>{
    for (const other of picks) {
     if (pick.dataset.exerciseKey === other.dataset.exerciseKey && pick.value === other.value)
      other.checked = pick.checked;
    }
    render();
   });
  }
  clear.addEventListener('click',()=>{
   for (const pick of picks) pick.checked = false;
   render();
  });
  box.addEventListener('change',render);
  window.addEventListener('pageshow',render);
  box.hidden = false;
  render();
 }
 if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init);
 else init();
})();
