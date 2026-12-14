/* SPDX-License-Identifier: MIT */
(() => {
 'use strict';
 const root=document.getElementById('physio-plan-player');if(!root)return;
 const get=id=>document.getElementById('physio-player-'+id),status=get('status'),title=get('title'),detail=get('detail'),clock=get('clock'),voice=get('voice');
 let player=null,timer=null,lastStatus='',lastStep=null,opener=null;
 const voiceStatus=get('voice-status'),progress=get('progress'),remaining=get('remaining');
 const cancelVoice=()=>{if('speechSynthesis' in window)window.speechSynthesis.cancel();};
 function speak(){
  if(!voice.checked||!('speechSynthesis' in window)||!('SpeechSynthesisUtterance' in window))return;
  const step=player?.current();if(!step)return;
  // Do not speak free-text notes or use an external TTS service.
  const selected=window.speechSynthesis.getVoices().find(v=>v.localService&&v.lang.toLowerCase().startsWith('pl'));
  if(!selected){voiceStatus.textContent='Brak lokalnego polskiego głosu.';return;}voiceStatus.textContent='';
  cancelVoice();const utterance=new SpeechSynthesisUtterance(step.title);utterance.voice=selected;utterance.lang=selected.lang;window.speechSynthesis.speak(utterance);
 }
 function stop(){if(timer!==null){clearInterval(timer);timer=null;}}
 function render(){
  const s=player?.current(),state=player?.state;
  if(s!==lastStep){title.textContent=s?.title??'Zakończono konspekt';
  detail.textContent=s?.kind==='exercise'?[s.section,'Seria '+s.set+' / '+s.sets,s.repetitions?'Powtórzenia: '+s.repetitions:'',s.instructions,s.precautions?'Ostrożność: '+s.precautions:'',s.notes].filter(Boolean).join('\n'):'';lastStep=s;}
  const sec=Math.ceil((player?.tick()??0)/1000);
  clock.textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
  if(player?.state!=='running')stop();
  get('start').disabled=!['ready','paused'].includes(player?.state);
  get('pause').disabled=player?.state!=='running';
  get('next').disabled=!s;get('previous').disabled=!player||player.index===0;get('restart').disabled=!s;
  if(player){const p=player.progress();progress.max=p.total;progress.value=p.completed;const seconds=Math.ceil(p.remainingTimedMs/1000);remaining.textContent='Pozostałe odliczanie: '+Math.floor(seconds/60)+' min '+seconds%60+' s; kroki bez czasu: '+p.manualRemaining;}
  const labels={ready:'Gotowe do rozpoczęcia',running:'Odliczanie',paused:'Pauza',manual:'Krok bez czasu — zakończ ręcznie',elapsed:'Czas minął — przejdź dalej ręcznie',finished:'Zakończono'};
  const message=(s?'Krok '+(player.index+1)+' z '+player.steps.length+' — ':'')+(labels[player?.state]??'');if(message!==lastStatus){status.textContent=message;lastStatus=message;}
 }
 window.PhysioPlayerUI={open(plan){const next=new PhysioPlanPlayer.Player(PhysioPlanPlayer.queue(plan),()=>performance.now());const active=document.activeElement;if(active&&!root.contains(active))opener=active;stop();cancelVoice();player=next;lastStep=null;lastStatus='';voiceStatus.textContent='';root.hidden=false;render();title.focus();}};
 get('start').addEventListener('click',()=>{if(!player)return;const ready=player.state==='ready';player.start();render();if(ready)speak();if(player.state==='running'&&timer===null)timer=setInterval(render,200);});
 get('pause').addEventListener('click',()=>{player?.pause();cancelVoice();render();});
 get('next').addEventListener('click',()=>{stop();cancelVoice();player?.next();render();});
 get('previous').addEventListener('click',()=>{stop();cancelVoice();player?.previous();render();});
 get('restart').addEventListener('click',()=>{stop();cancelVoice();player?.restart();render();});
 get('reset').addEventListener('click',()=>{stop();cancelVoice();player?.reset();render();});
 get('close').addEventListener('click',()=>{
  stop();cancelVoice();player=null;root.hidden=true;
  const target=opener;opener=null;
  if(target?.isConnected&&typeof target.focus==='function')target.focus();
 });
 voice.addEventListener('change',()=>{if(!voice.checked){cancelVoice();voiceStatus.textContent='';}});
 function pauseOnHide(){if(player?.state==='running'){player.pause();stop();render();}cancelVoice();}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseOnHide();});window.addEventListener('pagehide',pauseOnHide);
})();
