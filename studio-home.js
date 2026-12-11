/* Approved Home redesign. Existing Bhavnote records and PDF stores remain unchanged. */
(function(){
"use strict";
const B=window.BN;
if(!B)return;
const $=B.$, esc=B.esc, reduced=matchMedia("(prefers-reduced-motion: reduce)");
const icon=(kind)=>B.icon(({clock:"i-clock",note:"i-note",play:"i-studio-play",pause:"i-studio-pause",next:"i-studio-next",bolt:"i-studio-bolt",check:"i-check",calendar:"i-cal",wallet:"i-wallet",plus:"i-plus"})[kind]||kind);
const day=()=>new Date(), iso=B.ymd;
function cleanJournal(src){
  const out=Object.create(null);
  if(!src||typeof src!=="object"||Array.isArray(src))return out;
  for(const [date,row] of Object.entries(src))if(/^\d{4}-\d{2}-\d{2}$/.test(date)&&typeof row?.text==="string"&&Number.isFinite(row.updatedAt))out[date]={text:row.text.slice(0,3000),updatedAt:row.updatedAt};
  return out;
}
B.cleanDailyJournal=cleanJournal;
function journal(){return B.db.settings.dailyJournal||(B.db.settings.dailyJournal=Object.create(null));}
const notify=B.toast;

const quotes=[
 "Aaj nahi kiya, toh wapas fail hone ke liye tayyar ho jao.",
 "Reels scroll karne se comeback nahi hota. Ek task khol aur shuru kar.",
 "Perfect edit baad mein. Pehle timeline pe pehla cut laga.",
 "Kal se shuru karunga? Ye line kitni baar bol chuka hai?",
 "Comeback ka proof plan nahi, aaj jo kaam finish karega woh hai.",
 "Mood ka wait karega toh raat ho jayegi. 20 minute kaam abhi kar.",
 "Excuse note karne se achha, apni next delivery ka pehla cut kar.",
 "Pura din gaya toh kya? Agle 20 minute abhi bhi tere hain.",
 "Jo kaam baar-baar postpone kar raha hai, aaj usi ko pehle khol.",
 "Ek bhi reel deliver nahi hui toh 10 naye ideas se kya fayda?",
 "Kal ke excuses aaj repeat mat kar. Ek pending kaam khatam kar.",
 "Agar roz wahi aadat rakhoge, toh result kaise alag hoga?"
];
/* Focus and a daily journal live on Home; data stays on this device. */
const focusChoices=[15,25,45], focusKey="bhavnote.focus.v1", focusData=loadFocusData();
let diaryDate=iso(day());
const diaryDrafts=new Map();
function loadFocusData(){
 const base={focus:{minutes:25,left:25*60000,end:null,phase:"ready"},sessions:[]};
 try{
   const saved=JSON.parse(localStorage.getItem(focusKey));
   if(!saved||typeof saved!=="object")return base;
   const f=saved.focus;
   if(f&&focusChoices.includes(f.minutes)&&["ready","running","paused","done"].includes(f.phase)&&Number.isFinite(f.left)&&f.left>=0&&f.left<=f.minutes*60000&&(f.phase!=="running"||Number.isFinite(f.end)))base.focus=f;
   if(Array.isArray(saved.sessions))base.sessions=saved.sessions.filter(x=>x&&Number.isFinite(x.completedAt)&&focusChoices.includes(x.minutes)).slice(0,200);
 }catch{}
 return base;
}
function saveFocusData(){try{localStorage.setItem(focusKey,JSON.stringify(focusData));return true;}catch{return false;}}
function remaining(f=focusData.focus){return f.phase==="running"?Math.max(0,f.end-Date.now()):f.left;}
function timerText(ms){const s=Math.ceil(ms/1000);return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");}
function settleFocus({toast=false}={}){
 const f=focusData.focus;
 if(f.phase!=="running"||remaining(f)>0)return false;
 focusData.sessions.unshift({completedAt:f.end,minutes:f.minutes});
 focusData.sessions.splice(200);
 focusData.focus={...f,left:0,end:null,phase:"done"};
 const ok=saveFocusData();
 if(toast)notify(ok?"Focus session complete. Take a short break.":"Session complete for this visit.");
 return true;
}
function focusCard(){
 settleFocus();
 const f=focusData.focus, busy=f.phase==="running"||f.phase==="paused", count=focusData.sessions.filter(s=>iso(new Date(s.completedAt))===iso(day())).length;
 const label={ready:"Start",running:"Pause",paused:"Resume",done:"Start again"}[f.phase];
 const context={ready:"Pick one job. Work on nothing else.",running:"One task at a time.",paused:"Paused. Pick up where you left off.",done:"Session complete. Take a short break."}[f.phase];
 return '<section class="panel focus-card" id="focusCard" aria-labelledby="focusTitle"><div class="panel-head"><h2 id="focusTitle">'+icon("clock")+' Focus Timer</h2>'+(count?'<span class="studio-date-tag">'+count+' today</span>':'')+'</div>'+
 '<div class="timer-row"><div id="focusClock" class="focus-clock" role="timer" aria-live="off">'+timerText(remaining(f))+'</div><div class="focus-presets" role="group" aria-label="Session length">'+focusChoices.map(m=>'<button type="button" class="studio-button mini'+(m===f.minutes?" active":"")+'" aria-pressed="'+(m===f.minutes)+'" data-focus-minutes="'+m+'"'+(busy?" disabled":"")+'>'+m+'m</button>').join("")+'</div></div>'+
 '<p id="focusStatus" class="quiet focus-status">'+context+'</p><div class="studio-row focus-actions"><button class="studio-button dark" type="button" id="focusToggle">'+icon(f.phase==="running"?"pause":"play")+' '+label+'</button><button class="studio-button soft" id="focusReset" type="button"'+(f.phase==="ready"?" disabled":"")+'>Reset</button></div></section>';
}
function diaryCard(){
 const record=journal()[diaryDate], text=diaryDrafts.get(diaryDate)??record?.text??"", today=iso(day());
 return '<section class="panel diary-card" id="diaryCard" aria-labelledby="diaryTitle"><div class="panel-head diary-heading"><h2 id="diaryTitle">'+icon("note")+' Aaj kya kiya?</h2><label class="diary-date"><span class="sr-only">Diary date</span><input id="diaryDate" type="date" max="'+today+'" value="'+esc(diaryDate)+'"></label></div>'+
 '<label for="diaryText" class="sr-only">Daily journal entry</label><textarea id="diaryText" rows="2" maxlength="3000" placeholder="Aaj kya complete kiya? Kahan atke? Kal ka pehla kaam kya hai?">'+esc(text)+'</textarea>'+
 '<div class="studio-row space diary-actions"><small id="diaryStatus" role="status" class="quiet">'+(record?"Saved on this device.":"Sirf tumhare liye.")+'</small><button id="saveDiary" type="button" class="studio-button dark">'+icon("check")+' Save log</button></div></section>';
}
function refreshFocusCard(focusSelector){const panel=$("#focusCard");if(!panel)return;panel.outerHTML=focusCard();if(focusSelector)$(focusSelector)?.focus();}
function tickFocus(){
 if(settleFocus({toast:B.ui.route==="dashboard"&&!document.hidden})){refreshFocusCard();return;}
 const clock=$("#focusClock");if(clock){const value=timerText(remaining());if(clock.textContent!==value)clock.textContent=value;}
}
function commandFocus(action,minutes){
 settleFocus();
 const f=focusData.focus;
 if(action==="preset"&&focusChoices.includes(minutes)&&f.phase!=="running"&&f.phase!=="paused")focusData.focus={minutes,left:minutes*60000,end:null,phase:"ready"};
 if(action==="reset")focusData.focus={minutes:f.minutes,left:f.minutes*60000,end:null,phase:"ready"};
 if(action==="toggle"){
   if(f.phase==="running")focusData.focus={...f,left:remaining(f),end:null,phase:"paused"};
   else{const left=f.phase==="paused"&&f.left>0?f.left:f.minutes*60000;focusData.focus={...f,left,end:Date.now()+left,phase:"running"};}
 }
 if(!saveFocusData())notify("Timer saved for this visit only.");
 refreshFocusCard(action==="preset"?'[data-focus-minutes="'+minutes+'"]':"#focusToggle");
}
function saveDiary(){
 const field=$("#diaryText"),text=field.value.trim(), msg=$("#diaryStatus");
 if(!text){msg.textContent="Pehle kuch likho.";field.focus();return;}
 journal()[diaryDate]={text,updatedAt:Date.now()};diaryDrafts.delete(diaryDate);
 msg.textContent=B.persist()?"Saved on this device.":"Saved for this visit only.";
}
const featuresView=$("#view");
featuresView.addEventListener("click",e=>{
 const b=e.target.closest("button");if(!b)return;
 if(b.id==="focusToggle")commandFocus("toggle");
 else if(b.id==="focusReset")commandFocus("reset");
 else if(b.dataset.focusMinutes)commandFocus("preset",Number(b.dataset.focusMinutes));
 else if(b.id==="saveDiary")saveDiary();
});
featuresView.addEventListener("change",e=>{
 if(e.target.id!=="diaryDate")return;
 const k=e.target.value;
 if(!/^\d{4}-\d{2}-\d{2}$/.test(k)||k>iso(day())){e.target.value=diaryDate;return;}
 diaryDate=k;$("#diaryCard").outerHTML=diaryCard();$("#diaryDate").focus();
});
featuresView.addEventListener("input",e=>{if(e.target.id==="diaryText"){diaryDrafts.set(diaryDate,e.target.value);const s=$("#diaryStatus");if(s.textContent!=="Not saved yet.")s.textContent="Not saved yet.";}});
featuresView.addEventListener("keydown",e=>{if(e.target.id==="diaryText"&&e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();saveDiary();}});
document.addEventListener("visibilitychange",()=>{if(!document.hidden)tickFocus();});
setInterval(()=>{if(!document.hidden&&(focusData.focus.phase==="running"||$("#focusClock")))tickFocus();},250);



let quoteDay="", quoteIndex=0, quoteTimer, rotation=!reduced.matches;
try{const q=localStorage.getItem("bhavnote.comeback.rotate");if(q!==null)rotation=(q==="on");}catch{}
function dailyIndex(now){const n=(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())-Date.UTC(2026,11,11))/86400000;return ((n%quotes.length)+quotes.length)%quotes.length;}
function currentQuoteDay(){
 const d=day(), date=iso(d);
 if(quoteDay!==date){quoteDay=date;quoteIndex=dailyIndex(d);return true;}
 return false;
}
function comeback(){
 currentQuoteDay();
 return '<section class="studio-hero" aria-label="Daily comeback motivation"><div><p class="studio-hero-label">'+icon("bolt")+' COMEBACK MODE</p><p class="studio-quote" id="studioQuote" lang="hi-Latn">'+esc(quotes[quoteIndex])+'</p></div><div class="studio-hero-foot"><span id="studioQuoteCount">'+(quoteIndex+1)+' / '+quotes.length+'</span><div class="studio-quote-controls"><button class="studio-button glassy" id="studioRotate" type="button" aria-label="'+(rotation?"Pause quote rotation":"Resume quote rotation")+'">'+icon(rotation?"pause":"play")+'</button><button class="studio-button glassy" id="studioNext" type="button" aria-label="Next quote">'+icon("next")+'</button></div></div></section>';
}
function changeQuote(next){
 const q=$("#studioQuote");if(!q)return;
 if(!currentQuoteDay()&&next)quoteIndex=(quoteIndex+1)%quotes.length;
 q.textContent=quotes[quoteIndex];$("#studioQuoteCount").textContent=(quoteIndex+1)+" / "+quotes.length;
 q.classList.remove("studio-quote-in");if(!reduced.matches)requestAnimationFrame(()=>q.classList.add("studio-quote-in"));
}
function startRotation(){clearInterval(quoteTimer);if(rotation)quoteTimer=setInterval(()=>{if(!document.hidden&&$("#studioQuote"))changeQuote(true);},10000);}
function nextPlan(today){
 const posts=B.db.items.filter(t=>t&&t.type==="post"&&t.date&&t.status!=="posted").sort((a,b)=>String(a.date).localeCompare(String(b.date)));
 const current=posts.filter(t=>t.date===today), next=posts.find(t=>t.date>today);
 const rows=current.slice(0,6).map(t=>'<button type="button" class="studio-plan-row" data-open="'+esc(t.id)+'"><span class="studio-tile">'+icon("calendar")+'</span><span>'+esc(t.title||"Untitled plan")+'</span><small>'+esc(B.cap(t.status||"idea"))+'</small></button>').join("");
 return '<div class="studio-plans"><section class="panel studio-plan"><div class="panel-head"><h2>Aaj ka plan</h2><span class="studio-date-tag">'+current.length+' planned</span></div>'+(rows||'<p class="quiet">Aaj Calendar mein kuch planned nahi hai.</p>')+'<button type="button" class="studio-button soft" data-studio-event>'+icon("plus")+' Plan an event</button></section>'+
 '<section class="panel studio-plan"><div class="panel-head"><h2>Up next</h2>'+(next?'<time class="studio-date-tag" datetime="'+esc(next.date)+'">'+esc(B.fmtDate(next.date))+'</time>':'')+'</div>'+(next?'<button type="button" class="studio-plan-row" data-open="'+esc(next.id)+'"><span class="studio-tile">'+icon("calendar")+'</span><span>'+esc(next.title||"Untitled plan")+'</span></button>':'<p class="quiet">Calendar mein abhi koi upcoming plan nahi.</p>')+'<a class="studio-button soft" href="#/calendar">'+icon("calendar")+' Open Calendar</a></section></div>';
}
function renderHome(){
 const d=day(),date=iso(d), name=String(B.db.settings.displayName||"").trim();
 const greeting=name?"Hey, "+esc(name)+".":"Hey there.";
 return '<div class="studio-homeline"><h1>'+greeting+'</h1><time datetime="'+date+'">'+esc(new Intl.DateTimeFormat("en-IN",{weekday:"short",day:"numeric",month:"short"}).format(d))+'</time></div>'+comeback()+
 '<div class="daily-tools">'+focusCard()+diaryCard()+'</div>'+
 '<div class="studio-jumps" aria-label="Quick actions"><button class="studio-jump" type="button" data-new="note"><span class="studio-tile">'+icon("note")+'</span><span>New note</span></button><button class="studio-jump" type="button" data-new="expense"><span class="studio-tile">'+icon("wallet")+'</span><span>Add expense</span></button><button class="studio-jump" type="button" data-studio-event><span class="studio-tile">'+icon("calendar")+'</span><span>Plan an event</span></button></div>'+nextPlan(date)+'<p class="studio-footer">Saved on this device only.</p>';
}
const studioView=$("#view");
studioView.addEventListener("click",e=>{
 const b=e.target.closest("button");if(!b)return;
 if(b.id==="studioNext"){changeQuote(true);startRotation();}
 if(b.id==="studioRotate"){rotation=!rotation;try{localStorage.setItem("bhavnote.comeback.rotate",rotation?"on":"off");}catch{}
   b.innerHTML=icon(rotation?"pause":"play");b.setAttribute("aria-label",rotation?"Pause quote rotation":"Resume quote rotation");startRotation();}
 if(b.hasAttribute("data-studio-event"))B.openEditor("post",null,{date:iso(day()),platform:"reel",status:"idea"});
});
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&currentQuoteDay())changeQuote(false);});
B.VIEWS.dashboard={render:renderHome,after:startRotation};
window.addEventListener("hashchange",()=>{if(B.ui.route!=="dashboard")clearInterval(quoteTimer);});
})();

