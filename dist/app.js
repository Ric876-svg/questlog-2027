"use strict";
const C=QuestCore,L=QuestLife,S=SmartCore;
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const KEY="questlog2027-v1";
let storageOK=true, state;
function normalizeFull(parsed){const base=C.normalize(parsed);base.life=L.normalize(parsed?.life);base.smart=S.normalize(parsed?.smart);base.avatar=avatarValid(parsed?.avatar)?parsed.avatar:"ronin";base.avatarMotion=parsed?.avatarMotion!==false;return base}
try{const raw=localStorage.getItem(KEY);state=normalizeFull(raw?JSON.parse(raw):C.fresh())}catch{state=normalizeFull(C.fresh());storageOK=false}
let selected=C.dateKey(),view="day",removeId=null,toastTimer;
const labels={Health:"Health",Study:"Study",Money:"Money",Focus:"Focus",Personal:"Personal"};
const escapeHtml=value=>String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const safe=escapeHtml;
const fmt=(key,options)=>new Intl.DateTimeFormat("en-US",options).format(C.dateObj(key));
const today=()=>C.dateKey();
const dateName=key=>fmt(key,{weekday:"long",month:"long",day:"numeric",year:"numeric"});
const uid=()=>globalThis.crypto?.randomUUID?.()||("q-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,10));
let dataRevision=0;
function save(){dataRevision++;try{localStorage.setItem(KEY,JSON.stringify(state));storageOK=true}catch{storageOK=false;notify("Storage is unavailable. Export a backup before leaving.")}}
function notify(message){const t=$("#toast");t.textContent=message;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{t.hidden=true},3500)}
function metrics(rows){return '<div class="overview">'+rows.map(r=>'<div class="metric"><span>'+safe(r[0])+'</span><b class="'+(r[2]?"accent":"")+'">'+safe(r[1])+'</b></div>').join("")+'</div>'}
function showProfile(){
  renderAvatar();
  const l=C.level(state);$("#profile-title").textContent=state.name;$("#level-badge").textContent="LVL "+String(l.level).padStart(2,"0");$("#xp-total").textContent=l.progress+" / 100 XP";$("#xp-fill").style.setProperty("--progress",String(l.progress/100));$(".xp-track").setAttribute("aria-valuenow",l.progress);$("#xp-next").textContent=l.next+" XP to level "+(l.level+1)+" · "+l.xp+" total XP";$("#streak").innerHTML=S.restStats(state.logs,state.smart.passes,today()).streak+' <small>days</small>';$("#done-all").textContent=state.logs.filter(l=>!l.questId.startsWith("focus-session-")).length;
  const stats=C.weekStats(state,selected),center=[135,102],radius=70;
  function point(i,p){const a=-Math.PI/2+i*2*Math.PI/5;return [center[0]+Math.cos(a)*radius*p,center[1]+Math.sin(a)*radius*p]}
  const poly=p=>stats.map((_,i)=>point(i,p).map(n=>n.toFixed(2)).join(",")).join(" ");
  const axis=stats.map((s,i)=>{const p=point(i,1),label=point(i,1.22);return '<line x1="135" y1="102" x2="'+p[0]+'" y2="'+p[1]+'" stroke="var(--line)" stroke-width="1"/><text x="'+label[0]+'" y="'+(label[1]+3)+'" fill="var(--muted)" font-size="11" text-anchor="middle" font-weight="650">'+s.category+'</text>'}).join("");
  const shape=stats.map((s,i)=>point(i,s.pct/100).map(n=>n.toFixed(2)).join(",")).join(" ");
  $("#radar").innerHTML='<svg viewBox="0 0 270 206" role="img" aria-label="Weekly quest completion by category. '+safe(stats.map(s=>s.category+" "+s.pct+" percent").join(", "))+'"><polygon points="'+poly(1)+'" fill="var(--surface)" stroke="var(--line)"/>'+[.25,.5,.75].map(p=>'<polygon points="'+poly(p)+'" fill="none" stroke="var(--line)" stroke-width="1"/>').join("")+axis+'<polygon points="'+shape+'" fill="var(--bright-surface)" stroke="var(--accent)" stroke-width="2.5"/>'+stats.map((s,i)=>{const p=point(i,s.pct/100);return '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="3" fill="var(--accent2)"/>'}).join("")+'</svg>';
  $("#stat-bars").innerHTML=stats.map(s=>'<div class="stat-row"><b>'+s.category+'</b><span>'+s.done+' / '+s.target+'</span><div class="progress-track" role="progressbar" aria-label="'+s.category+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+s.pct+'"><span style="--progress:'+(s.pct/100)+'"></span></div></div>').join("");
}
function showCalendar(){
  const tabIndex=lifeViews.indexOf(view);$(".tabs").style.setProperty("--tab-index",String(tabIndex));$(".tabs").style.setProperty("--tab-col",String(tabIndex%4));$(".tabs").style.setProperty("--tab-row",String(Math.floor(tabIndex/4)));document.body.dataset.plannerView=view;const extra=!!lifeViewTitles[view];$(".goals").hidden=extra;$(".log").hidden=extra;$(".datebar").hidden=["focus","goals"].includes(view);
  $$(".tabs button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.view===view)));
  const dates=C.weekDates(selected);
  $("#context-label").textContent=view.toUpperCase()+" VIEW";
  $("#command-title").textContent=view==="day"?(selected===today()?"Today's quests":"Daily quests"):view==="week"?"Weekly tracker":lifeViewTitles[view]||"Year in review";
  $("#date-title").textContent=["day","calendar","workouts"].includes(view)?dateName(selected):["week","awards"].includes(view)?fmt(dates[0],{month:"short",day:"numeric"})+" – "+fmt(dates[6],{month:"short",day:"numeric",year:"numeric"}):selected.slice(0,4)+" campaign";
  $("#week-strip").hidden=["year","focus","awards","workouts","goals"].includes(view);
  $("#week-strip").innerHTML=dates.map(date=>{
    const count=state.logs.filter(l=>l.date===date).length;
    return '<button type="button" class="day-tile'+(date===selected?' active':'')+(date===today()?' today':'')+(count?' complete':'')+'" data-action="date" data-date="'+date+'" aria-label="'+safe(dateName(date)+", "+count+" completed quests")+'" aria-pressed="'+(date===selected)+'"><span class="weekday">'+fmt(date,{weekday:"short"})+'</span><span class="date-num">'+fmt(date,{day:"numeric"})+'</span><span class="day-dot" aria-hidden="true"></span></button>';
  }).join("");
}
function questCard(q){
  const done=!!C.logOf(state,q.id,selected),count=C.weekCount(state,q.id,selected),limit=q.frequency==="weekly"&&count>=q.target&&!done,disabled=!C.canComplete(state,q,selected);
  const frequency=q.frequency==="daily"?"Daily":q.frequency==="once"?"One-time":count+"/"+q.target+" this week";
  const hint=selected>today()?"Not available yet":limit?"Target reached":"";
  return '<article class="quest'+(done?" done":"")+'"><button type="button" class="check" data-action="toggle" data-id="'+safe(q.id)+'" data-date="'+selected+'" aria-label="'+safe((done?"Undo ":"Complete ")+q.name)+'" aria-pressed="'+done+'" '+(disabled?"disabled":"")+'>'+ (done?"✓":limit?"–":"")+'</button><div><p class="quest-title">'+safe(q.name)+'</p><div class="quest-meta"><span class="category">'+safe(q.category)+'</span><span>'+frequency+'</span>'+(hint?'<span>'+hint+'</span>':'')+'</div></div><div class="quest-actions"><span class="xp-chip">+'+q.xp+' XP</span><button type="button" data-action="edit" data-id="'+safe(q.id)+'" aria-label="'+safe("Edit "+q.name)+'">Edit</button><button type="button" data-action="remove" data-id="'+safe(q.id)+'" aria-label="'+safe("Remove "+q.name)+'">Remove</button></div></article>';
}
function showDay(){
  const quests=state.quests.filter(q=>C.due(q,selected));
  const completed=quests.filter(q=>C.logOf(state,q.id,selected)).length;
  const logs=state.logs.filter(l=>l.date===selected);
  const pending=quests.filter(q=>!C.logOf(state,q.id,selected)&&C.canComplete(state,q,selected)).length;
  $("#view-content").innerHTML=metrics([["COMPLETED",completed+"/"+quests.length],["XP EARNED","+"+logs.reduce((n,l)=>n+l.xp,0),true],["AVAILABLE",pending]])+'<div class="quick-life"><button type="button" data-view="calendar" class="button ghost mini">Plan day</button><button type="button" data-view="workouts" class="button ghost mini">Training</button><button type="button" data-view="focus" class="button ghost mini">Focus timer</button><button type="button" data-life="checkin" class="button ghost mini">Check in</button></div>'+smartDayMarkup()+'<div class="quest-head"><h3>Quest log</h3><button type="button" class="button ghost mini" data-action="add">+ Add quest</button></div><div class="quest-list">'+(quests.length?quests.map(questCard).join(""):'<div class="empty">No quests scheduled. Add a quest to begin.</div>')+'</div>';
}
function showWeek(){
  const dates=C.weekDates(selected),set=new Set(dates),logs=state.logs.filter(l=>set.has(l.date)),quests=state.quests.filter(q=>q.frequency!=="once"||set.has(q.date)),stats=C.weekStats(state,selected);
  const done=stats.reduce((n,s)=>n+s.done,0),targets=stats.reduce((n,s)=>n+s.target,0);
  $("#view-content").innerHTML=metrics([["TARGETS",done+"/"+targets],["XP EARNED","+"+logs.reduce((n,l)=>n+l.xp,0),true],["ACTIVE DAYS",new Set(logs.map(l=>l.date)).size+"/7"]])+'<div class="quest-head"><h3>Weekly habit grid</h3><span class="micro">Tap a day to log it</span></div>'+(quests.length?quests.map(q=>{
    const target=q.frequency==="daily"?7:q.frequency==="weekly"?q.target:1;const completed=C.weekCount(state,q.id,selected);
    return '<div class="week-row"><div class="week-row-head"><b>'+safe(q.name)+'</b><span>'+completed+' / '+target+'</span></div><div class="completion-grid">'+dates.map(d=>{
      const isDone=!!C.logOf(state,q.id,d),enabled=C.canComplete(state,q,d);
      return '<button class="tick" type="button" data-action="toggle" data-id="'+safe(q.id)+'" data-date="'+d+'" aria-pressed="'+isDone+'" aria-label="'+safe(q.name+" "+dateName(d)+(isDone?", completed":""))+'" '+(enabled?"":"disabled")+'>'+ (isDone?"✓":fmt(d,{weekday:"short"}).slice(0,2))+'</button>';
    }).join("")+'</div></div>';
  }).join(""):'<div class="empty">No quests for this week.</div>');
}
function showYear(){
  const year=+selected.slice(0,4),logs=state.logs.filter(l=>+l.date.slice(0,4)===year),xp=logs.reduce((n,l)=>n+l.xp,0);
  $("#view-content").innerHTML=metrics([["QUESTS DONE",logs.length],["XP EARNED","+"+xp,true],["ACTIVE DAYS",new Set(logs.map(l=>l.date)).size]])+'<div class="quest-head"><h3>Monthly campaign</h3><span class="micro">Choose a month</span></div><div class="year-grid">'+Array.from({length:12},(_,i)=>{
    const key=String(year)+"-"+String(i+1).padStart(2,"0")+"-01",monthLogs=logs.filter(l=>l.date.slice(0,7)===key.slice(0,7));
    return '<button type="button" class="month-card" data-action="month" data-date="'+key+'"><b>'+fmt(key,{month:"short"})+'</b><strong>'+monthLogs.length+'</strong><span>'+monthLogs.reduce((n,l)=>n+l.xp,0)+' XP</span></button>';
  }).join("")+'</div>';
}
function showGoals(){
  const stats=C.weekStats(state,selected);
  $("#goal-grid").innerHTML=stats.map(s=>'<div class="goal-card"><b>'+s.category.toUpperCase()+'</b><p>'+safe(state.goals[s.category])+'</p><div class="progress-track" role="progressbar" aria-label="'+s.category+' weekly progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+s.pct+'"><span style="--progress:'+(s.pct/100)+'"></span></div><span class="micro">'+s.done+' of '+s.target+' weekly target actions</span></div>').join("");
}
function showHistory(){
  const latest=[...state.logs].reverse().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,8);
  $("#history").innerHTML=latest.length?latest.map(l=>'<div class="journal-row"><div><b>'+safe(l.name)+'</b><span>'+safe(l.category)+' · '+fmt(l.date,{month:"short",day:"numeric",year:"numeric"})+'</span></div><span class="xp-chip">+'+l.xp+' XP</span></div>').join(""):'<div class="empty">Your journal is empty. Complete your first quest to earn XP.</div>';
}
let lastRender=null;
const motionOK=()=>!matchMedia("(prefers-reduced-motion: reduce)").matches;
const runningAnimations=new WeakMap();
function animateElement(el,frames,options){
  if(!el||!motionOK()||typeof el.animate!=="function")return;
  runningAnimations.get(el)?.cancel();
  const animation=el.animate(frames,{duration:180,easing:"cubic-bezier(.2,.78,.2,1)",...options});
  runningAnimations.set(el,animation);
}
function render(){
  // Never rebuild unchanged panels. A tab change only changes the selected view;
  // the weekly profile and goals update only when their dates or data change.
  const week=C.weekDates(selected)[0];
  const changed=!lastRender||lastRender.revision!==dataRevision;
  const navChange=!!lastRender&&(lastRender.view!==view||lastRender.date!==selected);
  const weekly=changed||!lastRender||lastRender.week!==week;
  if(lastRender&&!changed&&!navChange)return;
  const direction=lastRender&&lastRender.date>selected?-1:1;
  const previous=weekly?new Map($$(".progress-track").map(el=>[el.getAttribute("aria-label"),el.firstElementChild.style.getPropertyValue("--progress")])):null;
  if(changed)showGreeting();
  if(weekly){showProfile();showGoals();}
  showCalendar();
  if(view==="day")showDay();else if(view==="week")showWeek();else if(view==="year")showYear();else showLifeView();
  if(changed||navChange||!lastRender){showCheckin();showRestPass();}
  if(changed)showHistory();
  if(previous){
    for(const track of $$(".progress-track")){
      const el=track.firstElementChild,from=previous.get(track.getAttribute("aria-label")),to=el.style.getPropertyValue("--progress");
      if(from!==undefined&&from!==to)animateElement(el,[{transform:"scaleX("+(from||0)+")"},{transform:"scaleX("+(to||0)+")"}],{duration:220});
    }
  }
  if(navChange){
    // Animate only the overview and the first visible portion of the view.
    // Creating a composited layer for the entire multi-screen habit grid is expensive.
    const frames=[{opacity:.73,transform:"translate3d("+(direction*4)+"px,0,0)"},{opacity:1,transform:"translate3d(0,0,0)"}];
    animateElement($("#view-content .overview"),frames,{duration:165});
    animateElement($("#view-content .quest-head"),frames,{duration:165});
    const first=$("#view-content .quest, #view-content .week-row, #view-content .month-card");
    animateElement(first,frames,{duration:165});
  }
  lastRender={view,date:selected,week,revision:dataRevision};
}
function focusEquivalent(el){
  if(!el?.dataset)return;
  const a=el.dataset;
  const next=$$("button[data-action]").find(b=>b.dataset.action===a.action&&(!a.id||b.dataset.id===a.id)&&(!a.date||b.dataset.date===a.date)&&!b.disabled);
  next?.focus({preventScroll:true});
}
function openQuest(id){
  const q=state.quests.find(x=>x.id===id);
  $("#dialog-title").textContent=q?"Edit quest":"New quest";
  $("#quest-id").value=q?.id||"";$("#quest-name").value=q?.name||"";
  $("#quest-category").value=q?.category||"Personal";$("#quest-frequency").value=q?.frequency||"daily";$("#quest-xp").value=q?.xp||15;
  $("#quest-target").value=q?.target&&q.target<=7?q.target:3;$("#quest-date").value=q?.date||selected;frequencyFields();
  $("#quest-dialog").showModal();$("#quest-name").focus();
}
function frequencyFields(){const f=$("#quest-frequency").value;$("#weekly-field").hidden=f!=="weekly";$("#quest-target").required=f==="weekly";$("#once-field").hidden=f!=="once";$("#quest-date").required=f==="once"}
$("#quest-category").innerHTML=C.categories.map(c=>'<option>'+c+'</option>').join("");
$("#quest-frequency").addEventListener("change",frequencyFields);
$("#quest-form").addEventListener("submit",e=>{
  e.preventDefault();const id=$("#quest-id").value||uid(),frequency=$("#quest-frequency").value;
  const q={id,name:$("#quest-name").value.trim(),category:$("#quest-category").value,frequency,xp:$("#quest-xp").valueAsNumber,target:frequency==="daily"?7:frequency==="weekly"?$("#quest-target").valueAsNumber:1,date:$("#quest-date").value};
  if(!C.validQuest(q)){notify("Check the quest name, date and target.");return}
  const i=state.quests.findIndex(q=>q.id===id);if(i===-1)state.quests.push(q);else state.quests[i]=q;
  save();$("#quest-dialog").close();if(q.frequency==="once"){selected=q.date;view="day"}render();notify(i===-1?"Quest added.":"Quest updated.");
});
$("#goals-form").addEventListener("submit",e=>{e.preventDefault();$$("[data-goal]").forEach(input=>{state.goals[input.dataset.goal]=input.value.trim()||C.defaults[input.dataset.goal]});save();$("#goals-dialog").close();render();notify("2027 goals updated.")});
$("#profile-form").addEventListener("submit",e=>{e.preventDefault();const name=$("#player-name").value.trim();if(!name)return;state.name=name;save();$("#profile-dialog").close();render();notify("Player profile updated.")});
$("#restore-form").addEventListener("submit",async e=>{
  e.preventDefault();const file=$("#restore-file").files[0],error=$("#restore-error");
  error.textContent="";
  if(!file||file.size>8*1024*1024){error.textContent="Choose a Questlog JSON backup smaller than 8 MB.";return}
  try {
    const parsed=JSON.parse(await file.text());
    if(parsed?.version!==1||!Array.isArray(parsed.quests)||!Array.isArray(parsed.logs)||!parsed.goals||typeof parsed.name!=="string")throw Error("format");
    const candidate=normalizeFull(parsed);
    if(candidate.quests.length!==parsed.quests.length||candidate.logs.length!==parsed.logs.length)throw Error("format");
    if(parsed.life!==undefined){const p=parsed.life,l=candidate.life;if(!p||!Array.isArray(p.blocks)||!Array.isArray(p.split)||!p.training||!p.checkins||!Array.isArray(p.focus?.sessions)||p.blocks.length!==l.blocks.length||p.focus.sessions.length!==l.focus.sessions.length||Object.keys(p.training).length!==Object.keys(l.training).length||Object.keys(p.checkins).length!==Object.keys(l.checkins).length||JSON.stringify(p.split)!==JSON.stringify(l.split)||!!p.focus.active!==!!l.focus.active)throw Error("life format");}
    if(parsed.smart!==undefined){const p=parsed.smart,s=candidate.smart;if(!p||!Array.isArray(p.passes)||!Array.isArray(p.goals)||!p.workoutLinks||!p.autoLogs||!p.reviews||p.passes.length!==s.passes.length||p.goals.length!==s.goals.length||p.goals.some((g,i)=>!Array.isArray(g.entries)||g.entries.length!==s.goals[i].entries.length)||Object.keys(p.reviews).length!==Object.keys(s.reviews).length)throw Error("smart format");}
    state=candidate;save();$("#restore-dialog").close();$("#restore-form").reset();render();notify("Backup restored on this device.");
  }catch{error.textContent="This file is not a valid Questlog backup. No data was changed."}
});
function exportBackup(){
  const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="questlog-backup-"+today()+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notify("Backup exported.");
}
document.addEventListener("click",e=>{
  const btn=e.target.closest("button");if(!btn)return;
  if(btn.dataset.view){view=btn.dataset.view;if(view==="year"&&selected.slice(0,4)!=="2027")selected="2027-01-01";render();$('[data-view="'+view+'"]').focus({preventScroll:true});return}
  const a=btn.dataset.action;
  if(a==="prev"||a==="next"){const step=a==="prev"?-1:1;if(view==="year"){selected=String(+selected.slice(0,4)+step)+"-01-01"}else selected=C.addDays(selected,step*(["week","awards"].includes(view)?7:1));render();focusEquivalent(btn)}
  else if(a==="today"){selected=today();if(!lifeViewTitles[view])view="day";render();focusEquivalent(btn)}
  else if(a==="date"||a==="month"){selected=btn.dataset.date;if(a==="month")view="week";else if(view==="week")view="day";render();focusEquivalent(btn)}
  else if(a==="toggle"){const l0=C.level(state).level,result=C.toggle(state,btn.dataset.id,btn.dataset.date);if(!result.ok){notify(result.message);return}forgetAutoOwnership(btn.dataset.id,btn.dataset.date);save();render();focusEquivalent(btn);const active=document.activeElement;animateElement(active?.closest(".quest")||active,[{transform:"scale(.985)",opacity:.8},{transform:"scale(1)",opacity:1}],{duration:150});const l1=C.level(state).level;notify(result.removed?"Quest unchecked. XP adjusted.":l1>l0?"LEVEL UP! You reached level "+l1+".":"Quest complete · +"+result.xp+" XP")}
  else if(a==="add"||a==="edit")openQuest(btn.dataset.id);
  else if(a==="close-dialog")$("#quest-dialog").close();
  else if(a==="remove"){removeId=btn.dataset.id;$("#remove-dialog").showModal()}
  else if(a==="close-remove")$("#remove-dialog").close();
  else if(a==="confirm-remove"){state.quests=state.quests.filter(q=>q.id!==removeId);save();$("#remove-dialog").close();render();notify("Quest removed. Earned XP kept.")}
  else if(a==="goals"){$("#goals-fields").innerHTML=C.categories.map(c=>'<label>'+c+'<input required maxlength="180" data-goal="'+c+'" value="'+safe(state.goals[c])+'"></label>').join("");$("#goals-dialog").showModal()}
  else if(a==="close-goals")$("#goals-dialog").close();
  else if(a==="profile"){$("#player-name").value=state.name;$("#profile-dialog").showModal()}
  else if(a==="close-profile")$("#profile-dialog").close();
  else if(a==="export")exportBackup();
  else if(a==="restore"){$("#restore-form").reset();$("#restore-error").textContent="";$("#restore-dialog").showModal()}
  else if(a==="close-restore")$("#restore-dialog").close();
});

/* Real-time greeting uses the local device date and today's actual quest completions. */
function showGreeting(now=new Date()){
  const panel=$("#greeting-panel");if(!panel)return;
  const hour=now.getHours(),phase=hour>=5&&hour<12?"morning":hour>=12&&hour<17?"afternoon":hour>=17&&hour<22?"evening":"night";
  const greetings={morning:"Good morning",afternoon:"Good afternoon",evening:"Good evening",night:"Good night"};
  panel.dataset.phase=phase;
  $("#greeting-title").textContent=greetings[phase]+", "+state.name+".";
  $("#greeting-date").textContent=new Intl.DateTimeFormat("en-US",{weekday:"long",month:"long",day:"numeric",year:"numeric"}).format(now);
  const percent=Math.floor((hour*60+now.getMinutes())/1440*100);
  const date=C.dateKey(now),quests=state.quests.filter(q=>C.due(q,date)),done=quests.filter(q=>C.logOf(state,q.id,date)).length,completion=quests.length?Math.round(done/quests.length*100):0;
  $("#greeting-copy").textContent=phase==="night"?"Rest well. Tomorrow is a new chance to level up.":"Every small win builds your next chapter.";
  $("#greeting-day-percent").textContent=percent+"%";$("#greeting-quest-total").textContent=done+" / "+quests.length;
  const dayTrack=$("#greeting-day-track"),questTrack=$("#greeting-quest-track");
  dayTrack.setAttribute("aria-valuenow",String(percent));dayTrack.firstElementChild.style.setProperty("--progress",String(percent/100));
  questTrack.setAttribute("aria-valuenow",String(completion));questTrack.firstElementChild.style.setProperty("--progress",String(completion/100));
}
setInterval(()=>showGreeting(),60000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)showGreeting()});

initLife();
initSmart();
initAvatar();
render();
if(!storageOK){$(".local-tag").textContent="Storage unavailable";notify("Local storage unavailable; use Backup to retain your progress.")}
