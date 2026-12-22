(() => {
 'use strict';
 function slot(value, minutes) {
  const start = new Date(value);
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value) || !Number.isFinite(+start)
   || new Date(+start - start.getTimezoneOffset()*60000).toISOString().slice(0,16) !== value
   || !Number.isInteger(minutes) || minutes < 5 || minutes > 480) {
   throw Error('Sprawdź lokalny termin i czas trwania (5–480 minut).');
  }
  return {start, end:new Date(+start + minutes*60000)};
 }
 function utc(date) {
  return date.toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
 }
 function event({start,end}, uid, remind) {
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Patients//Calendar//PL',
   'BEGIN:VEVENT','UID:'+uid,'DTSTAMP:'+utc(new Date()),'DTSTART:'+utc(start),
   'DTEND:'+utc(end),'SUMMARY:Rezerwacja','CLASS:PRIVATE','TRANSP:OPAQUE',
   ...(remind ? ['BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Rezerwacja','TRIGGER:-PT15M','END:VALARM'] : []),
   'END:VEVENT','END:VCALENDAR',''].join('\r\n');
 }
 const dav = 'DAV:', cal = 'urn:ietf:params:xml:ns:caldav';
 function home() {
  const uid = OC.getCurrentUser().uid;
  if (!uid || ['.','..'].includes(uid)) throw Error('Brak konta.');
  const url = new URL(OC.generateRemoteUrl('dav'),location.href);
  if (url.origin !== location.origin) throw Error('Nieprawidłowy adres DAV.');
  return url.href.replace(/\/?$/, '/')+'calendars/'+encodeURIComponent(uid)+'/';
 }
 async function query(url, method, xml, signal) {
  const response = await fetch(url,{method,signal,mode:'same-origin',redirect:'error',
   headers:{Depth:'1',requesttoken:OC.requestToken,'Content-Type':'application/xml'},body:xml});
  if (response.status !== 207) throw Error('Nie udało się odczytać kalendarza.');
  const doc = new DOMParser().parseFromString(await response.text(),'application/xml');
  if (doc.documentElement.namespaceURI !== dav || doc.documentElement.localName !== 'multistatus')
   throw Error('Niepoprawna odpowiedź DAV.');
  return Array.from(doc.getElementsByTagNameNS(dav,'response'));
 }
 async function calendars(signal) {
  const base = home();
  const rows = await query(base,'PROPFIND','<d:propfind xmlns:d="DAV:" xmlns:c="'+cal+'"><d:prop>'
   +'<d:displayname/><d:resourcetype/><d:current-user-privilege-set/><c:supported-calendar-component-set/>'
   +'</d:prop></d:propfind>',signal);
  const items = [];
  for (const row of rows) {
   const tags = (ns,key)=>Array.from(row.getElementsByTagNameNS(ns,key));
   const href = tags(dav,'href')[0]?.textContent;
   if (!href || !tags(cal,'calendar').length || !tags(cal,'comp').some(c=>c.getAttribute('name')==='VEVENT')
    || !['bind','write','all'].some(key=>tags(dav,key).length)) continue;
   const url = new URL(href,base).href;
   if (!url.startsWith(base) || !/^[^/?#]+\/$/.test(url.slice(base.length))) continue;
   items.push({url,name:tags(dav,'displayname')[0]?.textContent || url.slice(base.length)});
  }
  return items;
 }
 async function check(url, range, signal) {
  const rows = await query(url,'REPORT','<c:calendar-query xmlns:d="DAV:" xmlns:c="'+cal+'">'
   +'<d:prop><d:getetag/></d:prop><c:filter><c:comp-filter name="VCALENDAR">'
   +'<c:comp-filter name="VEVENT"><c:time-range start="'+utc(range.start)+'" end="'+utc(range.end)+'"/>'
   +'</c:comp-filter></c:comp-filter></c:filter></c:calendar-query>',signal);
  if (rows.length) throw Error('Kalendarz zawiera wydarzenie w tym terminie. Wybierz inny termin.');
 }
 async function reserve(url,range,remind,signal) {
  await check(url,range,signal);
  const uid = crypto.randomUUID();
  const response = await fetch(url+uid+'.ics',{method:'PUT',signal,redirect:'error',mode:'same-origin',
   headers:{requesttoken:OC.requestToken,'Content-Type':'text/calendar; charset=utf-8','If-None-Match':'*'},
   body:event(range,uid,remind)});
  if (![201,204].includes(response.status)) throw Error('Sprawdź zapis w Kalendarzu przed ponowieniem.');
 }
 const panel = document.getElementById('visit-calendar');
 if (!panel) return;
 const form = panel.querySelector('form');
 const fields = form.querySelector('fieldset');
 const status = form.querySelector('[role=status]');
 const input = form.elements;
 let pending, items = [];
 function reset(enabled=false) {
  pending?.abort();
  pending = null;
  fields.disabled = false;
  panel.open = false;
  panel.hidden = !enabled;
  items = [];
  form.reset();
  input.calendar.replaceChildren();
  status.textContent = '';
 }
 async function run(action) {
  if (pending || panel.hidden) return;
  const controller = new AbortController();
  pending = controller;
  fields.disabled = true;
  status.textContent = 'Łączenie z Kalendarzem…';
  try {
   const finish = await action(controller.signal);
   if (pending === controller) finish();
  } catch (error) {
   if (pending === controller) status.textContent = error instanceof TypeError
    ? 'Nie udało się potwierdzić operacji. Sprawdź Kalendarz przed ponowieniem.' : error.message;
  } finally {
   if (pending === controller) {
    pending = null;
    fields.disabled = false;
   }
  }
 }
 fields.querySelector('button').addEventListener('click',()=>run(async signal=>{
  items = [];
  input.calendar.replaceChildren();
  const found = await calendars(signal);
  return ()=>{
   items = found;
   input.calendar.add(new Option('Wybierz kalendarz',''));
   found.forEach(({name},i)=>input.calendar.add(new Option(name,String(i))));
   status.textContent = found.length ? 'Wybierz kalendarz i termin.' : 'Brak dostępnych kalendarzy do zapisu.';
  };
 }));
 form.addEventListener('submit',e=>{
  e.preventDefault();
  run(async signal=>{
   const target = items[input.calendar.value];
   if (!target) throw Error('Pobierz i wybierz kalendarz.');
   const range = slot(input.start.value,Number(input.minutes.value));
   await reserve(target.url,range,input.remind.checked,signal);
   return ()=>{
    status.textContent = 'Zapisano w '+target.name+' — '+range.start.toLocaleString('pl-PL');
    input.start.value = '';
   };
  });
 });
 globalThis.PatientCalendar = {reset};
})();
