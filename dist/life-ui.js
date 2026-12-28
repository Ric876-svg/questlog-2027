/* Lifecycle views; all edits use the existing planner's save/backup path. */
const lifeViews=["day","week","year","calendar","workouts","focus","awards","goals"];
const lifeViewTitles={calendar:"Time-block calendar",workouts:"Training grounds",focus:"Focus chamber",awards:"Achievements",goals:"Mission targets"};
const lifeNames={energy:"Energy",mood:"Mood",health:"Health",willpower:"Willpower"};
const dayNames=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const lifeButton=(title,action,attrs="",kind="ghost")=>'<button type="button" class="button '+kind+' mini" data-life="'+action+'" '+attrs+'>'+title+'</button>';
const lifeOptions=(items,current)=>items.map(([v,n])=>'<option value="'+safe(v)+'" '+(v===current?"selected":"")+'>'+safe(n)+'</option>').join("");
function lifeSave(message){save();render();if(message)notify(message)}
function lifeView(v,date){view=v;if(date)selected=date;render();$('[data-view="'+v+'"]').focus({preventScroll:true})}
function lifeProgress(n,label){return '<div class="progress-track" role="progressbar" aria-label="'+safe(label)+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+n+'"><span style="--progress:'+n/100+'"></span></div>'}
function showCheckin(){
 const date=view==="goals"?today():selected,s=state.life.checkins[date],el=$("#daily-status");
 if(!el)return;
 el.innerHTML='<div class="panel-top"><div><p class="eyebrow">DAILY CHECK-IN</p><h2>Character status</h2></div>'+lifeButton(s?"Edit":"Check in","checkin",' '+(date>today()?"disabled":""),"primary")+'</div><p class="micro">'+safe(fmt(date,{weekday:"short",month:"short",day:"numeric"}))+' · '+(s?"Your self-reported status":"Not logged yet")+'</p><div class="status-meters">'+L.statusKeys.map(k=>'<div class="status-meter"><span>'+lifeNames[k]+'</span><strong>'+ (s?s[k]+' / 5':"—")+'</strong>'+lifeProgress(s?s[k]*20:0,lifeNames[k]+" self-rating")+'</div>').join("")+'</div><p class="micro">Personal ratings, not medical measurements.</p>';
}
function showPlanner(){
 const blocks=L.blocksFor(state.life,selected),mins=blocks.reduce((n,b)=>n+b.end-b.start,0),dates=C.weekDates(selected),week=state.life.blocks.filter(b=>dates.includes(b.date));
 const weekly=week.reduce((n,b)=>n+b.end-b.start,0);
 $("#view-content").innerHTML=metrics([["TIME BLOCKS",blocks.length],["PLANNED",Math.floor(mins/60)+"h "+mins%60+"m",true],["WEEK TOTAL",(weekly/60).toFixed(1)+"h"]])+
 '<div class="quest-head"><h3>Daily timeline</h3>'+lifeButton("+ Time block","block-add","","primary")+'</div><p class="micro">Plan your day without awarding XP until you actually complete a quest.</p><div class="timeline">'+(blocks.length?blocks.map(b=>{
  const q=state.quests.find(q=>q.id===b.questId);
  const done=q&&C.logOf(state,q.id,selected);
  const can=q&&C.canComplete(state,q,selected);
  return '<article class="time-block"><div class="time-mark"><span>'+L.formatTime(b.start)+'</span><small>'+L.formatTime(b.end)+'</small></div><div class="block-card"><div><h3>'+safe(b.title)+'</h3><p class="micro">'+(b.end-b.start)+' min'+(q?" · "+safe(q.category):" · Personal block")+'</p></div><div class="life-actions">'+(q?'<button type="button" class="button ghost mini" data-action="toggle" data-id="'+safe(q.id)+'" data-date="'+selected+'" '+(can?"":"disabled")+'>'+(done?"Undo quest":"Complete quest")+'</button>':"")+lifeButton("Edit","block-edit",'data-id="'+safe(b.id)+'"')+lifeButton("Remove","block-remove",'data-id="'+safe(b.id)+'"')+'</div></div></article>';
 }).join(""):'<div class="empty">Give your day a plan. Add a study session, workout or personal block.</div>')+'</div><div class="quest-head"><h3>This week</h3></div><div class="planner-week">'+dates.map(d=>{const rows=L.blocksFor(state.life,d);return '<button type="button" data-action="date" data-date="'+d+'" class="week-summary '+(d===selected?"active":"")+'" aria-pressed="'+(d===selected)+'"><strong>'+fmt(d,{weekday:"short"})+' '+fmt(d,{day:"numeric"})+'</strong><span>'+rows.length+' block'+(rows.length===1?"":"s")+'</span><small>'+rows.slice(0,2).map(b=>safe(b.title)).join(" · ")+'</small></button>'}).join("")+'</div>';
}
function workoutSummary(r){const p=L.workouts[r.type];return r.finished?"Completed":p.exercises.length?r.checked.length+" / "+p.exercises.length+" exercises":"Recovery";}
function showWorkouts(){
 const r=L.trainingFor(state.life,selected),p=L.workouts[r.type],dates=C.weekDates(selected),done=dates.filter(d=>state.life.training[d]?.finished).length,planned=dates.filter(d=>L.workouts[L.trainingFor(state.life,d).type].exercises.length).length,future=selected>today();
 $("#view-content").innerHTML=metrics([["THIS WEEK",done+"/"+planned],["SESSION",p.name,true],["EXERCISES",r.checked.length+"/"+p.exercises.length]])+
 '<div class="workout-hero"><div><p class="eyebrow">TRAINING PLAN</p><h3>'+safe(p.name)+'</h3><p>'+safe(p.subtitle)+'</p><span class="tag">'+safe(workoutSummary(r))+'</span></div><div class="life-actions">'+lifeButton("Change day","workout-type")+lifeButton("Edit split","split")+'</div></div>'+workoutLinkMarkup(r.type)+
 '<div class="workout-week">'+dates.map(d=>{const item=L.trainingFor(state.life,d);return '<button type="button" class="week-summary '+(d===selected?"active":"")+'" data-action="date" data-date="'+d+'" aria-pressed="'+(d===selected)+'"><strong>'+fmt(d,{weekday:"short"})+" "+fmt(d,{day:"numeric"})+'</strong><span>'+safe(L.workouts[item.type].name)+'</span><small>'+safe(workoutSummary(item))+'</small></button>'}).join("")+'</div><div class="quest-head"><h3>Exercise log</h3><span class="micro">'+(future?"Available on this date":"Mark each exercise as you finish")+'</span></div>'+
 (p.exercises.length?'<div class="exercise-list">'+p.exercises.map(([name,sets,reps],i)=>'<article class="exercise-row"><button type="button" class="check" aria-label="'+safe((r.checked.includes(i)?"Undo ":"Complete ")+name)+'" aria-pressed="'+r.checked.includes(i)+'" data-life="exercise" data-i="'+i+'" '+(future?"disabled":"")+'>'+(r.checked.includes(i)?"&#10003;":"")+'</button><div><b>'+safe(name)+'</b><p class="micro">'+sets+' set'+(sets===1?"":"s")+' · '+safe(reps)+'</p></div><button type="button" class="button ghost mini load-button" data-life="weight" data-i="'+i+'" '+(future?"disabled":"")+' aria-label="'+safe("Log load for "+name)+'">'+safe(r.weights[i]||"Log load")+'</button></article>').join("")+'</div><div class="life-actions finish-row">'+lifeButton(r.finished?"Undo finish":"Finish workout","finish",' '+(future||r.checked.length!==p.exercises.length?"disabled":""),"primary")+'</div>':'<div class="empty">Recovery day. Take it easy and let your body recover.</div>')+
 '<p class="micro workout-note">Sample routine, adjustable to your equipment and ability. Warm up first, keep form controlled, and stop if an exercise causes pain. Workout logging is separate from quest XP.</p>';
}
function showFocus(){
 const a=state.life.focus.active,sessions=state.life.focus.sessions,dates=C.weekDates(today()),week=sessions.filter(s=>dates.includes(s.date)),mins=week.reduce((n,s)=>n+s.minutes,0);
 $("#view-content").innerHTML=metrics([["FOCUS SESSIONS",week.length],["THIS WEEK",mins+"m",true],["FOCUS XP","+"+week.reduce((n,s)=>n+s.xp,0)]])+'<div class="focus-stage"><div class="focus-orbit" role="img" aria-label="Focus progress"><svg viewBox="0 0 220 220" aria-hidden="true"><circle class="orbit-track" cx="110" cy="110" r="96"/><circle class="orbit-fill" id="focus-ring" cx="110" cy="110" r="96" pathLength="100"/></svg><div class="focus-clock"><span id="focus-status">'+(a?"FOCUS SESSION":"READY TO BEGIN")+'</span><strong id="focus-time">25:00</strong><span id="focus-reward">'+(a?safe(smartFocusLabel(a.minutes,a.questId)):"+15 XP")+'</span></div></div><div class="focus-controls">'+(a?'<h3>'+safe(a.title)+'</h3><p class="micro" id="focus-description">Stay with the task. Your progress is saved if you leave this tab.</p><div class="life-actions">'+lifeButton(a.endsAt===null?"Resume":"Pause","pause",'id="focus-pause"')+lifeButton("Finish session","focus-finish",'id="focus-finish" disabled',"primary")+lifeButton("Cancel","focus-cancel")+'</div>':'<form id="focus-form"><label>What are you focusing on?<input id="focus-title" maxlength="100" required value="Study session"></label><label>Session length<select id="focus-length">'+lifeOptions(L.durations.map(n=>[String(n),n+" minutes"]),"25")+'</select></label><label>Link a study or focus quest (optional)<select id="focus-link">'+smartSelectQuests(["Study","Focus"])+'</select></label><p class="micro">Linked sessions award the quest’s XP once, instead of a second reward.</p><button type="submit" class="button primary">Start focus session</button></form>')+'</div></div><div class="quest-head"><h3>Recent focus sessions</h3></div>'+
 (sessions.length?[...sessions].reverse().slice(0,6).map(s=>'<div class="journal-row"><div><b>'+safe(s.title)+'</b><span>'+safe(fmt(s.date,{month:"short",day:"numeric"}))+' · '+s.minutes+' min</span></div><span class="xp-chip">+'+s.xp+' XP</span></div>').join(""):'<div class="empty">Finish your first timed session to earn XP.</div>');
 updateFocusClock();
}
function updateFocusClock(){
 const el=$("#focus-time");if(!el)return;
 const a=state.life.focus.active,ms=a?L.remaining(a):Number($("#focus-length")?.value||25)*60000,secs=Math.ceil(ms/1000),min=Math.floor(secs/60);
 const display=String(min).padStart(2,"0")+":"+String(secs%60).padStart(2,"0");
 if(el.textContent!==display)el.textContent=display;
 const progress=a?1-ms/(a.minutes*60000):0;$("#focus-ring")?.style.setProperty("--focus-progress",String(progress*100));
 if(!a){$("#focus-reward").textContent=smartFocusLabel(Number($("#focus-length")?.value||25),$("#focus-link")?.value);return}
 $("#focus-status").textContent=ms===0?"SESSION COMPLETE":a.endsAt===null?"PAUSED":"FOCUS SESSION";
 $("#focus-pause").disabled=ms===0;$("#focus-finish").disabled=ms>0;
}
function longestRecordedStreak(){const dates=[...new Set(state.logs.map(l=>l.date))].sort();let n=0,best=0,prior="";for(const date of dates){n=prior&&C.addDays(prior,1)===date?n+1:1;best=Math.max(best,n);prior=date}return best}
function showAwards(){
 const dates=C.weekDates(selected),logs=state.logs.filter(l=>dates.includes(l.date)),active=new Set(logs.map(l=>l.date)).size,stats=C.weekStats(state,selected),targets=stats.reduce((n,s)=>n+s.target,0),done=stats.reduce((n,s)=>n+s.done,0),focus=state.life.focus.sessions,focusWeek=focus.filter(s=>dates.includes(s.date)),train=Object.entries(state.life.training).filter(([d,r])=>r.finished),checkins=Object.keys(state.life.checkins),qCount=state.logs.filter(l=>!l.questId.startsWith("focus-session-")).length;
 const badges=[["✦","First steps","Complete your first quest",qCount,1],["◇","Momentum","Complete 10 quests",qCount,10],["↑","Level up","Reach level 2",C.level(state).level,2],["⚡","On a streak","Record 3 consecutive active days",longestRecordedStreak(),3],["◆","Iron will","Finish 3 workouts",train.length,3],["◉","Deep work","Finish 3 focus sessions",focus.length,3],["✶","Self-awareness","Check in on 7 days",checkins.length,7],["★","Campaign veteran","Earn 1,000 XP",C.totalXP(state),1000]];
 const earned=badges.filter(b=>b[3]>=b[4]).length;
 $("#view-content").innerHTML=metrics([["BADGES",earned+"/"+badges.length],["TOTAL XP",C.totalXP(state),true],["LEVEL",C.level(state).level]])+'<div class="quest-head"><h3>Achievement collection</h3><span class="micro">Based on your recorded activity</span></div><div class="badge-grid">'+badges.map(([icon,name,desc,n,goal])=>'<article class="achievement '+(n>=goal?"unlocked":"")+'"><div class="badge-icon" aria-hidden="true">'+icon+'</div><div><b>'+name+'</b><p class="micro">'+desc+'</p><p class="badge-progress">'+(n>=goal?"UNLOCKED":Math.min(n,goal)+" / "+goal)+'</p>'+lifeProgress(Math.min(100,Math.round(n/goal*100)),name)+'</div></article>').join("")+'</div><div class="quest-head"><h3>Weekly performance recap</h3></div>'+metrics([["QUEST TARGETS",done+"/"+targets],["ACTIVE DAYS",active+"/7"],["WEEK XP","+"+logs.reduce((n,l)=>n+l.xp,0),true]])+'<div class="recap-rows">'+stats.map(s=>'<div class="recap-row"><span>'+s.category+'</span><strong>'+s.done+' / '+s.target+'</strong>'+lifeProgress(s.pct,s.category+" weekly performance")+'</div>').join("")+'</div><div class="recap-extra"><div><strong>'+train.filter(([d])=>dates.includes(d)).length+'</strong><span>Workouts</span></div><div><strong>'+focusWeek.reduce((n,s)=>n+s.minutes,0)+'m</strong><span>Focused time</span></div><div><strong>'+checkins.filter(d=>dates.includes(d)).length+'/7</strong><span>Check-ins</span></div></div>'+reviewMarkup();
}
function showLifeView(){if(view==="calendar")showPlanner();else if(view==="workouts")showWorkouts();else if(view==="focus")showFocus();else if(view==="awards")showAwards();else if(view==="goals")showMeasurableGoals()}
function lifeDialog(title,body,onSubmit,button="Save"){
 const d=$("#life-dialog");$("#life-dialog-title").textContent=title;$("#life-fields").innerHTML=body;$("#life-submit").textContent=button;$("#life-error").textContent="";
 $("#life-form").onsubmit=e=>{e.preventDefault();try{const msg=onSubmit(new FormData(e.target));if(msg){$("#life-error").textContent=msg;return}d.close()}catch{$("#life-error").textContent="Check the entered values."}};
 d.showModal();d.querySelector("input,select")?.focus();
}
function blockDialog(id){
 const b=state.life.blocks.find(x=>x.id===id),date=selected;
 lifeDialog(b?"Edit time block":"Schedule a time block",'<label>Link an existing quest (optional)<select name="q" id="block-quest">'+lifeOptions([["","Personal block"],...state.quests.map(q=>[q.id,q.name])],b?.questId||"")+'</select></label><label>Block title<input required name="title" id="block-title" maxlength="100" value="'+safe(b?.title||"")+'" placeholder="e.g. Learning session"></label><div class="form-grid"><label>Starts<input required type="time" name="start" value="'+L.timeValue(b?.start??9*60)+'"></label><label>Ends<input required type="time" name="end" value="'+L.timeValue(b?.end??9*60+30)+'"></label></div><p class="micro">Scheduled for '+safe(dateName(date))+'.</p>',f=>{
 const block={id:b?.id||uid(),date,title:String(f.get("title")).trim(),questId:f.get("q")||null,start:L.parseTime(f.get("start")),end:L.parseTime(f.get("end"))|| (f.get("end")==="00:00"?1440:NaN)};
 if(!L.blockOK(block))return "Enter a title and an end time after the start time.";
 if(L.conflicts(state.life.blocks,block))return "This overlaps another time block. Choose a different time.";
 state.life.blocks=state.life.blocks.filter(x=>x.id!==block.id);state.life.blocks.push(block);lifeSave("Time block saved.");
 });
 $("#block-quest").onchange=e=>{const q=state.quests.find(q=>q.id===e.target.value);if(q)$("#block-title").value=q.name};
}
function checkinDialog(){
 const date=view==="goals"?today():selected,old=state.life.checkins[date];if(date>today())return;
 lifeDialog("Daily check-in",'<p class="micro">Rate how you feel right now, from low (1) to high (5).</p>'+L.statusKeys.map(k=>'<label>'+lifeNames[k]+'<select name="'+k+'">'+lifeOptions([["","Choose a rating"],...Array.from({length:5},(_,i)=>[String(i+1),String(i+1)+(i===0?" — Low":i===4?" — High":"")])],String(old?.[k]||""))+'</select></label>').join(""),f=>{
 const s=Object.fromEntries(L.statusKeys.map(k=>[k,Number(f.get(k))]));if(!L.statusKeys.every(k=>Number.isInteger(s[k])&&s[k]>=1&&s[k]<=5))return "Choose a rating for all four meters.";
 state.life.checkins[date]=s;lifeSave("Check-in saved.");
 });
}
function workoutTypeDialog(){
 const date=selected,r=L.trainingFor(state.life,date);
 lifeDialog("Choose this day's workout",'<label>Workout type<select name="type">'+lifeOptions(Object.entries(L.workouts).map(([k,v])=>[k,v.name+" · "+v.subtitle]),r.type)+'</select></label><p class="micro">Changing the session replaces this day’s exercise log and any automatically linked quest completion. Other days and the weekly split are unchanged.</p>',f=>{
 const type=f.get("type");if(type!==r.type){reopenLinkedWorkout(date);state.life.training[date]={type,checked:[],weights:{},finished:false};lifeSave("Workout updated.")}});
}
function splitDialog(){
 lifeDialog("Edit weekly split",dayNames.map((d,i)=>'<label>'+d+'<select name="d'+i+'">'+lifeOptions(Object.entries(L.workouts).map(([k,v])=>[k,v.name]),state.life.split[i])+'</select></label>').join("")+'<p class="micro">Changes apply to days without a saved workout log.</p>',f=>{
 state.life.split=dayNames.map((_,i)=>String(f.get("d"+i)));lifeSave("Weekly split saved.");
 });
}
function initLife(){
 document.body.insertAdjacentHTML("beforeend",'<dialog id="life-dialog" aria-labelledby="life-dialog-title"><form id="life-form"><div class="dialog-head"><h2 id="life-dialog-title">Edit</h2><button type="button" class="icon-button" data-life="close-life" aria-label="Close">×</button></div><div id="life-fields"></div><p class="micro" role="alert" id="life-error"></p><div class="dialog-actions">'+lifeButton("Cancel","close-life")+'<button class="button primary" id="life-submit" type="submit">Save</button></div></form></dialog>');
 document.addEventListener("click",e=>{
 const b=e.target.closest("[data-life]");if(!b||b.disabled)return;const a=b.dataset.life,r=L.trainingFor(state.life,selected),p=L.workouts[r.type];
 if(a==="close-life")$("#life-dialog").close();
 else if(a==="checkin")checkinDialog();
 else if(a==="block-add"||a==="block-edit")blockDialog(b.dataset.id);
 else if(a==="block-remove"){const id=b.dataset.id;lifeDialog("Remove time block?","<p>This removes only the scheduled block, not the linked quest or earned XP.</p>",()=>{state.life.blocks=state.life.blocks.filter(x=>x.id!==id);lifeSave("Time block removed.")},"Remove")}
 else if(a==="workout-type")workoutTypeDialog();
 else if(a==="split")splitDialog();
 else if(a==="exercise"&&selected<=today()){
 const i=Number(b.dataset.i);if(!p.exercises[i])return;if(r.finished)reopenLinkedWorkout(selected);r.checked=r.checked.includes(i)?r.checked.filter(x=>x!==i):[...r.checked,i];r.finished=false;state.life.training[selected]=r;lifeSave();$('[data-life="exercise"][data-i="'+i+'"]')?.focus({preventScroll:true});
 }else if(a==="weight"&&selected<=today()){
 const date=selected,i=Number(b.dataset.i);if(!p.exercises[i])return;
 lifeDialog("Log exercise load",'<p>'+safe(p.exercises[i][0])+'</p><label>Weight / notes<input name="weight" maxlength="24" value="'+safe(r.weights[i]||"")+'" placeholder="e.g. 10 kg or bodyweight"></label>',f=>{r.weights[i]=String(f.get("weight")).trim();state.life.training[date]=r;lifeSave("Load saved.")});
 }else if(a==="finish"&&selected<=today()&&p.exercises.length&&r.checked.length===p.exercises.length){smartWorkoutFinish(r,selected);
 }else if(a==="pause"){
 const a=state.life.focus.active;if(!a||L.remaining(a)<=0)return;
 if(a.endsAt===null)a.endsAt=Date.now()+a.remaining;else{a.remaining=L.remaining(a);a.endsAt=null}lifeSave();
 }else if(a==="focus-finish"){
 smartFocusFinish();
 }else if(a==="focus-cancel")lifeDialog("Cancel focus session?","<p>Unfinished sessions don't earn XP.</p>",()=>{state.life.focus.active=null;lifeSave("Session cancelled.")},"Cancel session");
 });
 document.addEventListener("submit",e=>{
 if(e.target.id!=="focus-form")return;e.preventDefault();if(state.life.focus.active)return;
 const title=$("#focus-title").value.trim(),minutes=Number($("#focus-length").value);if(!title||!L.durations.includes(minutes))return;
 const now=Date.now();state.life.focus.active={id:uid(),title,minutes,startedAt:now,remaining:minutes*60000,endsAt:now+minutes*60000,questId:$("#focus-link")?.value||null};lifeSave("Focus session started.");
 });
 document.addEventListener("change",e=>{if(e.target.id==="focus-length")updateFocusClock()});
 setInterval(updateFocusClock,250);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)updateFocusClock()});
}
