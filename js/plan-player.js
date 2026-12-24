/* SPDX-License-Identifier: MIT */
(() => {
 'use strict';
 const root=document.getElementById('physio-plan-player');if(!root)return;
 const get=id=>document.getElementById('physio-player-'+id),status=get('status'),title=get('title'),detail=get('detail'),clock=get('clock'),voice=get('voice');
 let player=null,timer=null,lastStatus='',lastStep=null,opener=null,lastState=null,voiceTicket=0,voiceAvailable=false,utteranceActive=false;
 let speechPageSuspended=false;
 let hiddenPauseOwner=null;
 const voiceStatus=get('voice-status'),progress=get('progress'),remaining=get('remaining'),upcoming=get('upcoming');
 const repeat=get('repeat-voice');
 const instructionButton=get('read-instruction'),stopVoiceButton=get('stop-voice'),rate=get('voice-rate');
 function instructionText(){return PhysioPlanPlayer.spokenInstruction?.(player?.current())??'';}
 function refreshSpeechControls(){
  const enabled=!!player&&!root.hidden&&voice.checked&&voiceAvailable;
  const canSpeak=enabled&&!document.hidden&&!speechPageSuspended;
  if(repeat)repeat.disabled=!canSpeak||!player?.current();
  if(instructionButton)instructionButton.disabled=!canSpeak||!instructionText();
  if(stopVoiceButton)stopVoiceButton.disabled=!voice.checked||!player||root.hidden;
  if(rate)rate.disabled=!enabled;
 }
 function cancelVoice(){
  voiceTicket++;
  const active=utteranceActive;utteranceActive=false;
  try{window.speechSynthesis?.cancel();if(active)voiceStatus.textContent='Odczyt zatrzymany.';return true;}
  catch(e){voiceStatus.textContent='Nie można zatrzymać poprzedniego głosu.';return false;}
 }
 function localVoice(){
  if(!window.speechSynthesis||typeof window.SpeechSynthesisUtterance!=='function')return null;
  return window.speechSynthesis.getVoices().find(v=>v.localService===true&&typeof v.lang==='string'&&/^pl(?:-|$)/i.test(v.lang))??null;
 }
 function updateVoiceStatus(){
  voiceAvailable=false;
  if(!voice.checked){voiceStatus.textContent='';refreshSpeechControls();return;}
  try{
   voiceAvailable=!!localVoice();
   if(!utteranceActive)voiceStatus.textContent=voiceAvailable?'Dostępny lokalny polski głos.':'Brak lokalnego polskiego głosu.';
  }catch(e){voiceStatus.textContent='Nie można odczytać dostępnych głosów.';}
  refreshSpeechControls();
 }
 function speak(mode='title'){
  if(!voice.checked||!player||root.hidden||document.hidden||speechPageSuspended)return;
  const step=player.current();if(!step)return;
  // Only the name is automatic. Explicit instruction reading omits notes.
  const text=mode==='instruction'?instructionText():step.title;
  if(!text)return;
  try{
   const selected=localVoice();if(!selected){updateVoiceStatus();return;}
   if(!cancelVoice())return;
   const ticket=voiceTicket,utterance=new window.SpeechSynthesisUtterance(text);
   utterance.voice=selected;utterance.lang=selected.lang;
   const speed=Number(rate?.value);
   utterance.rate=[0.75,1,1.25].includes(speed)?speed:1;
   const settle=message=>{
    if(ticket!==voiceTicket||root.hidden||!voice.checked)return;
    voiceTicket++;utteranceActive=false;voiceStatus.textContent=message;
   };
   utterance.onend=()=>settle('Zakończono odczyt.');
   utterance.onerror=()=>settle('Nie można odtworzyć lokalnego głosu.');
   utteranceActive=true;voiceStatus.textContent='Odczytywanie…';
   window.speechSynthesis.speak(utterance);
  }catch(e){voiceTicket++;utteranceActive=false;voiceStatus.textContent='Nie można odtworzyć lokalnego głosu.';}
 }
 const choice=get('exercise');
 function populateExercises(){
  if(!choice?.replaceChildren)return;
  choice.replaceChildren();
  player.exerciseStarts.forEach((start,i)=>{
   const step=player.steps[start],option=document.createElement('option');
   option.textContent=(i+1)+'. '+step.title+' — serie: '+step.sets;
   option.value=String(i);
   choice.appendChild(option);
  });
 }
 function syncExercises(){
  if(!choice?.replaceChildren)return;
  const index=player.exerciseIndex(),count=player.exerciseStarts.length;
  choice.selectedIndex=index;
  get('jump').disabled=index<0;
  get('back-item').disabled=index===0||count===0;
  get('forward-item').disabled=index<0||index>=count-1;
 }
 function jump(index){
  if(!player||root.hidden||!player.selectExercise(index))return;
  stop();cancelVoice();render();syncExercises();title.focus();
 }
 choice?.addEventListener('change',()=>{get('jump').disabled=choice.selectedIndex<0;});
 get('jump')?.addEventListener('click',()=>jump(choice.selectedIndex));
 get('back-item')?.addEventListener('click',()=>{
  if(player)jump(player.state==='finished'?player.exerciseStarts.length-1:player.exerciseIndex()-1);
 });
 get('forward-item')?.addEventListener('click',()=>{
  if(player?.current())jump(player.exerciseIndex()+1);
 });
 function stop(){if(timer!==null){clearInterval(timer);timer=null;}}
 function render(){
  if(!player)return;
  const s=player.current(),p=player.progress();
  if(s!==lastStep){syncExercises();title.textContent=s?.title??'Zakończono konspekt';
  detail.textContent=s?.kind==='exercise'?[s.section,'Seria '+s.set+' / '+s.sets,s.repetitions?'Powtórzenia: '+s.repetitions:'',s.instructions,s.precautions?'Ostrożność: '+s.precautions:'',s.equipment?'Sprzęt: '+s.equipment:'',s.notes].filter(Boolean).join('\n'):'';lastStep=s;
   const next=player?.upcoming();
   refreshSpeechControls();
   if(upcoming)upcoming.textContent=next?'Następny krok: '+next.title+(next.kind==='exercise'?' — seria '+next.set+' / '+next.sets:''):(s?'To ostatni krok.':'');
  }
  const sec=Math.ceil((player?.remaining??0)/1000);
  const displayed=s&&s.seconds===0?'Bez odliczania':Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
  if(clock.textContent!==displayed)clock.textContent=displayed;
  const state=player?.state;
  const elapsed=lastState==='running'&&state==='elapsed';
  const pauseFocused=elapsed&&document.activeElement===get('pause');
  if(state!=='running')stop();
  if(elapsed&&voice.checked)cancelVoice();
  get('start').disabled=!['ready','paused'].includes(player?.state);
  get('pause').disabled=player?.state!=='running';
  get('next').disabled=!s;get('previous').disabled=!player||player.index===0;get('restart').disabled=!s;
  if(p){progress.max=p.total;progress.value=p.completed;const seconds=Math.ceil(p.remainingTimedMs/1000);remaining.textContent='Pozostałe odliczanie: '+Math.floor(seconds/60)+' min '+seconds%60+' s; kroki bez czasu: '+p.manualRemaining;}
  const labels={ready:'Gotowe do rozpoczęcia',running:'Odliczanie',paused:'Pauza',manual:'Krok bez czasu — zakończ ręcznie',elapsed:'Czas minął — przejdź dalej ręcznie',finished:'Zakończono'};
  const message=(s?'Krok '+(player.index+1)+' z '+player.steps.length+' — ':'')+(labels[player?.state]??'');if(message!==lastStatus){status.textContent=message;lastStatus=message;}
  lastState=state;if(pauseFocused&&!document.hidden)get('next').focus();
 }
 window.PhysioPlayerUI={open(plan){const next=new PhysioPlanPlayer.Player(PhysioPlanPlayer.queue(plan),()=>performance.now());const active=document.activeElement;if(active&&!root.contains(active))opener=active;stop();cancelVoice();player=next;populateExercises();lastStep=null;lastState=null;lastStatus='';voiceStatus.textContent='';root.hidden=false;render();updateVoiceStatus();title.focus();}};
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
 get('reset').addEventListener('click',()=>{stop();cancelVoice();player?.reset();render();if(player)syncExercises();});
 get('close').addEventListener('click',()=>{
  stop();cancelVoice();player=null;lastStep=null;lastState=null;lastStatus='';root.hidden=true;choice?.replaceChildren?.();
  title.textContent='';detail.textContent='';clock.textContent='';status.textContent='';remaining.textContent='';voiceStatus.textContent='';if(upcoming)upcoming.textContent='';progress.max=1;progress.value=0;refreshSpeechControls();
  const target=opener;opener=null;
  if(target?.isConnected&&!target.disabled&&typeof target.focus==='function')target.focus();
  else document.getElementById('physio-plans-title')?.focus();
 });
 repeat?.addEventListener('click',()=>speak());
 instructionButton?.addEventListener('click',()=>speak('instruction'));
 stopVoiceButton?.addEventListener('click',()=>{if(player&&!root.hidden&&voice.checked)cancelVoice();});
 voice.addEventListener('change',()=>{if(!voice.checked)cancelVoice();updateVoiceStatus();});
 window.speechSynthesis?.addEventListener?.('voiceschanged',()=>{if(!root.hidden&&!speechPageSuspended&&!document.hidden)updateVoiceStatus();});
 function pauseOnHide(){
  speechPageSuspended=true;
  if(player?.state==='running'){
   hiddenPauseOwner=document.activeElement===get('pause')?player:null;
   player.pause();stop();render();
  }
  cancelVoice();refreshSpeechControls();
 }
 function restoreSpeechAfterHide(){
  if(document.hidden)return;
  speechPageSuspended=false;
  const pausedPlayer=hiddenPauseOwner;hiddenPauseOwner=null;
  if(root.hidden)return;
  updateVoiceStatus();
  const active=document.activeElement;
  if(!pausedPlayer||player!==pausedPlayer||(active&&active!==document.body&&active!==get('pause')))return;
  const target=player.state==='paused'?get('start'):player.state==='elapsed'?get('next'):null;
  if(target&&!target.disabled)target.focus();
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseOnHide();else restoreSpeechAfterHide();});window.addEventListener('pagehide',pauseOnHide);
 window.addEventListener('pageshow',event=>{if(event?.persisted&&!document.hidden)restoreSpeechAfterHide();});
})();
