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
})();
