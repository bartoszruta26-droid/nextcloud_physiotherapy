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
})();
