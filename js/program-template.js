/* SPDX-License-Identifier: MIT */
(() => {
 'use strict';
 const form = document.getElementById('physio-template');
 if (!form) return;
 const {title, exercise} = form.elements;
 const source = document.getElementById('physio-plan-exercise');
 const list = form.querySelector('[data-days]');
 const addDay = form.querySelector('[data-add-day]');
 const status = form.querySelector('[role=status]');
 const days = [[]];
 let revision = 0;

 // Plans already filters the catalogue to editable exercises. Keep selection independent.
 function syncOptions() {
  const selected = exercise.value;
  exercise.replaceChildren(...Array.from(source.options, option => option.cloneNode(true)));
  if (Array.from(exercise.options).some(option => option.value === selected)) exercise.value = selected;
 }
 new MutationObserver(syncOptions).observe(source, {childList:true});
 syncOptions();

 function changed() {
  revision++;
  status.textContent = '';
 }
 title.addEventListener('input', changed);
 function append(parent, tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
 }
 function action(parent, label, callback, disabled) {
  const button = append(parent, 'button', label);
  button.type = 'button';
  button.disabled = !!disabled;
  button.addEventListener('click', callback);
 }
 function render() {
  changed();
  list.replaceChildren();
  addDay.disabled = days.length >= 90;
  days.forEach((day, index) => {
   const group = append(list, 'fieldset', '');
   append(group, 'legend', 'Dzień ' + (index + 1));
   if (!day.length) append(group, 'p', 'Dzień odpoczynku');
   const items = append(group, 'ol', '');
   day.forEach((item, position) => {
    const row = append(items, 'li', item.name + ' ');
    action(row, 'Usuń ćwiczenie', () => {
     day.splice(position, 1);
     render();
    });
    function move(delta) {
     const next = position + delta;
     if (next < 0 || next >= day.length) return;
     [day[position], day[next]] = [day[next], day[position]];
     render();
     const controls = list.children[index].children[1].children[next].children;
     const target = controls[delta < 0 ? 1 : 2];
     (target.disabled ? controls[delta < 0 ? 2 : 1] : target).focus?.();
     status.textContent = 'Dzień ' + (index + 1) + ', pozycja ' + (next + 1) + ' z ' + day.length + '.';
    }
    action(row, 'W górę', () => move(-1), position === 0);
    action(row, 'W dół', () => move(1), position === day.length - 1);
   });
   action(group, 'Dodaj wybrane ćwiczenie', () => {
    const option = exercise.selectedOptions[0];
    if (!option?.value) {
     status.textContent = 'Wybierz ćwiczenie z własnego katalogu.';
     return;
    }
    day.push({id:option.value, name:option.textContent});
    render();
   }, day.length >= 100);
   action(group, 'Usuń dzień', () => {
    days.splice(index, 1);
    render();
   }, days.length === 1);
  });
 }
 addDay.addEventListener('click', () => {
  days.push([]);
  render();
 });
 render();

 form.addEventListener('submit', async event => {
  event.preventDefault();
  const ticket = ++revision;
  const draft = {title:title.value.trim(), days:days.map(day => day.map(item => item.id))};
  if (!draft.title || new TextEncoder().encode(draft.title).length > 240) {
   status.textContent = 'Podaj nazwę programu do 240 bajtów UTF-8.';
   return;
  }
  status.textContent = 'Sprawdzanie…';
  try {
   const response = await fetch(OC.generateUrl('/apps/nextcloud_physiotherapy/api/v1/program-templates/validate'), {
    method:'POST', credentials:'same-origin',
    headers:{'Content-Type':'application/json', Accept:'application/json', requesttoken:OC.requestToken},
    body:JSON.stringify(draft)
   });
   if (!response.ok) {
    if (ticket === revision) status.textContent = response.status === 404
     ? 'Ćwiczenie jest niedostępne. Sprawdź własny katalog.'
     : 'Nie udało się sprawdzić szkicu. Sprawdź dane i spróbuj ponownie.';
    return;
   }
   const result = await response.json();
   if (result.title !== draft.title || JSON.stringify(result.days) !== JSON.stringify(draft.days)) throw Error();
   if (ticket === revision) status.textContent = 'Szkic poprawny. Liczba dni: ' + days.length + '. Szkicu nie zapisano.';
  } catch {
   if (ticket === revision) status.textContent = 'Nie udało się potwierdzić poprawności szkicu. Spróbuj ponownie.';
  }
 });
})();
