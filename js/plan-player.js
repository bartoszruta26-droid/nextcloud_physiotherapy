/* SPDX-License-Identifier: MIT */
(() => {
 'use strict';
 const root=document.getElementById('physio-plan-player');if(!root)return;
 const get=id=>document.getElementById('physio-player-'+id),status=get('status'),title=get('title'),detail=get('detail'),clock=get('clock'),voice=get('voice');
 let player=null,timer=null,lastStatus='',lastStep=null,opener=null,lastState=null;
 const voiceStatus=get('voice-status'),progress=get('progress'),remaining=get('remaining'),upcoming=get('upcoming');
 const cancelVoice=()=>{try{window.speechSynthesis?.cancel();return true;}catch(e){return false;/* Timer controls remain independent of speech. */}};
 function localVoice(){
  if(!window.speechSynthesis||typeof window.SpeechSynthesisUtterance!=='function')return null;
  return window.speechSynthesis.getVoices().find(v=>v.localService===true&&typeof v.lang==='string'&&/^pl(?:-|$)/i.test(v.lang))??null;
 }
 function updateVoiceStatus(){
  if(!voice.checked){voiceStatus.textContent='';return;}
  try{voiceStatus.textContent=localVoice()?'Dostępny lokalny polski głos.':'Brak lokalnego polskiego głosu.';}
  catch(e){voiceStatus.textContent='Nie można odczytać dostępnych głosów.';}
 }
 function speak(){
  if(!voice.checked)return;
  const step=player?.current();if(!step)return;
  // Do not speak free-text notes or use an external TTS service.
  try{
   const selected=localVoice();if(!selected){updateVoiceStatus();return;}
   if(!cancelVoice()){voiceStatus.textContent='Nie można zatrzymać poprzedniego głosu.';return;}const utterance=new window.SpeechSynthesisUtterance(step.title);utterance.voice=selected;utterance.lang=selected.lang;
   window.speechSynthesis.speak(utterance);voiceStatus.textContent='';
  }catch(e){voiceStatus.textContent='Nie można odtworzyć lokalnego głosu.';}
 }
 function stop(){if(timer!==null){clearInterval(timer);timer=null;}}
 function render(){
  if(!player)return;
  const s=player.current(),p=player.progress();
  if(s!==lastStep){title.textContent=s?.title??'Zakończono konspekt';
  detail.textContent=s?.kind==='exercise'?[s.section,'Seria '+s.set+' / '+s.sets,s.repetitions?'Powtórzenia: '+s.repetitions:'',s.instructions,s.precautions?'Ostrożność: '+s.precautions:'',s.equipment?'Sprzęt: '+s.equipment:'',s.notes].filter(Boolean).join('\n'):'';lastStep=s;
   const next=player?.upcoming();
   if(upcoming)upcoming.textContent=next?'Następny krok: '+next.title+(next.kind==='exercise'?' — seria '+next.set+' / '+next.sets:''):(s?'To ostatni krok.':'');
  }
  const sec=Math.ceil((player?.remaining??0)/1000);
  const displayed=s&&s.seconds===0?'Bez odliczania':Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
  if(clock.textContent!==displayed)clock.textContent=displayed;
  const state=player?.state;
  const elapsed=lastState==='running'&&state==='elapsed';
  const pauseFocused=elapsed&&document.activeElement===get('pause');
  if(state!=='running')stop();
  if(elapsed)cancelVoice();
  get('start').disabled=!['ready','paused'].includes(player?.state);
  get('pause').disabled=player?.state!=='running';
  get('next').disabled=!s;get('previous').disabled=!player||player.index===0;get('restart').disabled=!s;
  if(p){progress.max=p.total;progress.value=p.completed;const seconds=Math.ceil(p.remainingTimedMs/1000);remaining.textContent='Pozostałe odliczanie: '+Math.floor(seconds/60)+' min '+seconds%60+' s; kroki bez czasu: '+p.manualRemaining;}
  const labels={ready:'Gotowe do rozpoczęcia',running:'Odliczanie',paused:'Pauza',manual:'Krok bez czasu — zakończ ręcznie',elapsed:'Czas minął — przejdź dalej ręcznie',finished:'Zakończono'};
  const message=(s?'Krok '+(player.index+1)+' z '+player.steps.length+' — ':'')+(labels[player?.state]??'');if(message!==lastStatus){status.textContent=message;lastStatus=message;}
  lastState=state;if(pauseFocused&&!document.hidden)get('next').focus();
 }
 window.PhysioPlayerUI={open(plan){const next=new PhysioPlanPlayer.Player(PhysioPlanPlayer.queue(plan),()=>performance.now());const active=document.activeElement;if(active&&!root.contains(active))opener=active;stop();cancelVoice();player=next;lastStep=null;lastState=null;lastStatus='';voiceStatus.textContent='';root.hidden=false;render();updateVoiceStatus();title.focus();}};
 function moveFocusAfterAction(wasFocused,from,to){
  const target=get(to);
  if(wasFocused&&get(from).disabled&&!target.disabled)target.focus();
 }
 get('start').addEventListener('click',()=>{
  if(!player)return;
  const wasFocused=document.activeElement===get('start'),ready=player.state==='ready';
  player.start();render();
  if(ready&&['running','manual'].includes(player.state))speak();
  if(player.state==='running'&&timer===null)timer=setInterval(render,200);
  moveFocusAfterAction(wasFocused,'start',player.state==='running'?'pause':'next');
 });
 get('pause').addEventListener('click',()=>{
  const wasFocused=document.activeElement===get('pause');
  player?.pause();cancelVoice();render();
  moveFocusAfterAction(wasFocused,'pause',player?.state==='paused'?'start':'next');
 });
 get('next').addEventListener('click',()=>{
  const wasFocused=document.activeElement===get('next');
  stop();cancelVoice();player?.next();render();
  if(wasFocused&&get('next').disabled)title.focus();
 });
 get('previous').addEventListener('click',()=>{
  if(!player||player.index===0)return;
  const wasFocused=document.activeElement===get('previous');
  stop();cancelVoice();player?.previous();render();
  if(wasFocused&&get('previous').disabled)title.focus();
 });
 get('restart').addEventListener('click',()=>{if(!player?.current())return;stop();cancelVoice();player?.restart();render();});
 get('reset').addEventListener('click',()=>{stop();cancelVoice();player?.reset();render();});
 get('close').addEventListener('click',()=>{
  stop();cancelVoice();player=null;lastStep=null;lastState=null;lastStatus='';root.hidden=true;
  title.textContent='';detail.textContent='';clock.textContent='';status.textContent='';remaining.textContent='';voiceStatus.textContent='';if(upcoming)upcoming.textContent='';progress.max=1;progress.value=0;
  const target=opener;opener=null;
  if(target?.isConnected&&typeof target.focus==='function')target.focus();
 });
 voice.addEventListener('change',()=>{if(!voice.checked)cancelVoice();updateVoiceStatus();});
 window.speechSynthesis?.addEventListener?.('voiceschanged',()=>{if(!root.hidden)updateVoiceStatus();});
 function pauseOnHide(){if(player?.state==='running'){player.pause();stop();render();}cancelVoice();}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseOnHide();});window.addEventListener('pagehide',pauseOnHide);
})();
