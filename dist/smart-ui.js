/* Smart habits, recovery and measurable mission controls. */
const smartButton=(title,action,attrs="",kind="ghost")=>'<button type="button" class="button '+kind+' mini" data-smart="'+action+'" '+attrs+'>'+title+'</button>';
const smartNum=n=>new Intl.NumberFormat("en-US",{maximumFractionDigits:2}).format(n);
function smartSelectQuests(categories,current=""){return lifeOptions([["","No linked quest"],...state.quests.filter(q=>categories.includes(q.category)).map(q=>[q.id,q.name])],current)}
function linkedQuest(id,date,event){
 if(!id)return {xp:0,message:"No linked quest"};
 const q=state.quests.find(q=>q.id===id);
 if(!q||!C.canComplete(state,q,date)||C.logOf(state,id,date))return {xp:0,message:"Linked quest already complete or unavailable."};
 const result=C.toggle(state,id,date);if(!result.ok||result.removed)return {xp:0,message:"Linked quest unavailable."};
 if(event)state.smart.autoLogs[event]={questId:id,date,xp:result.xp};
 return {xp:result.xp,message:q.name+" completed · +"+result.xp+" XP"};
}
function forgetAutoOwnership(id,date){for(const [key,r] of Object.entries(state.smart.autoLogs))if(r.questId===id&&r.date===date)delete state.smart.autoLogs[key]}
function reopenLinkedWorkout(date){
 const key="workout-"+date,log=state.smart.autoLogs[key];if(!log)return;
 const row=C.logOf(state,log.questId,log.date);
 if(row&&row.xp===log.xp)state.logs=state.logs.filter(x=>x!==row);delete state.smart.autoLogs[key];
}
function smartWorkoutFinish(r,date){
 r.finished=!r.finished;state.life.training[date]=r;
 if(!r.finished){reopenLinkedWorkout(date);lifeSave("Workout reopened.");return}
 const id=state.smart.workoutLinks[r.type],q=id?linkedQuest(id,date,"workout-"+date):null;
 lifeSave(q?.xp?"Workout completed · "+q.message:"Workout completed."+(q?" "+q.message:""));
}
function smartFocusFinish(){
 const active=state.life.focus.active;if(!active)return;
 const session=L.completeFocus(state.life,Date.now(),today());if(!session)return;
 if(active.questId){
   const result=linkedQuest(active.questId,session.date);session.questId=active.questId;session.xp=result.xp;
   lifeSave("Focus session complete. "+result.message);return;
 }
 const id="focus-session-"+session.id;
 if(!state.logs.some(l=>l.questId===id))state.logs.push({questId:id,date:session.date,name:("Focus: "+session.title).slice(0,100),category:"Focus",xp:session.xp});
 lifeSave("Session complete · +"+session.xp+" XP");
}
function smartFocusLabel(minutes,questId){
 if(questId){const q=state.quests.find(q=>q.id===questId);return q&&C.canComplete(state,q,today())&&!C.logOf(state,q.id,today())?"+"+q.xp+" quest XP":"Linked quest · no extra XP"}
 return "+"+L.reward(minutes)+" XP";
}
function workoutLinkMarkup(type){
 const id=state.smart.workoutLinks[type],q=state.quests.find(q=>q.id===id);
 return type==="rest"?"":'<div class="linked-habit"><span><b>Smart habit</b><small>'+safe(q?"Finish to complete "+q.name:"Choose a quest to credit when you finish.")+'</small></span>'+smartButton(q?"Change link":"Link quest","workout-link")+'</div>';
}
function workoutLinkDialog(){
 const r=L.trainingFor(state.life,selected);if(r.type==="rest")return;
 lifeDialog("Link this workout type",'<p class="micro">Future completed '+safe(L.workouts[r.type].name)+' workouts can complete one linked health quest. Existing entries and XP are unchanged.</p><label>Health quest<select name="link">'+smartSelectQuests(["Health"],state.smart.workoutLinks[r.type]||"")+'</select></label>',f=>{
 const id=f.get("link");if(id)state.smart.workoutLinks[r.type]=String(id);else delete state.smart.workoutLinks[r.type];lifeSave("Smart habit link saved.");
 });
}
function showRestPass(){
 const el=$("#rest-pass-info");if(!el)return;
 const s=S.restStats(state.logs,state.smart.passes,today()),date=selected<today()?selected:C.addDays(today(),-1),applied=state.smart.passes.includes(date),allowed=S.canUsePass(state.logs,state.smart.passes,date,today());
 el.innerHTML='<div class="rest-ticket"><div><p class="eyebrow">RECOVERY PASS</p><strong>'+s.balance+' available</strong><p class="micro">Earn 1 every 7 consecutive recorded days. Used passes protect streaks, never award XP.</p></div><span class="rest-symbol" aria-hidden="true">☾</span></div>'+(applied?'<p class="micro">'+(s.used.includes(date)?"Protected":"Pass inactive")+' · '+safe(fmt(date,{month:"short",day:"numeric"}))+'</p>'+smartButton("Undo pass","undo-pass",'data-date="'+date+'"'):allowed?smartButton("Protect "+safe(fmt(date,{month:"short",day:"numeric"})),"use-pass",'data-date="'+date+'"',"primary"):'<p class="micro">Select a missed day to use a pass, when eligible.</p>');
}
function smartDayMarkup(){
 const late=S.overdue(state.quests,state.logs,today());
 return (selected===today()&&C.dateObj(today()).getDay()===0?reviewMarkup():"")+(late.length?'<div class="overdue-box"><div class="quest-head"><div><p class="eyebrow">NEEDS ATTENTION</p><h3>'+late.length+' overdue quest'+(late.length===1?"":"s")+'</h3></div>'+smartButton("Move all to today","move-all","","primary")+'</div>'+late.slice(0,20).map(q=>'<div class="overdue-row"><div><b>'+safe(q.name)+'</b><p class="micro">Was due '+safe(fmt(q.date,{month:"short",day:"numeric",year:"numeric"}))+'</p></div>'+smartButton("Move to today","move-late",'data-id="'+safe(q.id)+'"')+'</div>').join("")+'<p class="micro">No XP is awarded for rescheduling. Existing calendar blocks remain where you set them.</p></div>':"");
}
function showMeasurableGoals(){
 const gs=state.smart.goals,complete=gs.filter(g=>S.goalProgress(g,state,today())>=g.target).length;
 $("#view-content").innerHTML=metrics([["TRACKED GOALS",gs.length],["COMPLETED",complete,true],["IN PROGRESS",gs.length-complete]])+'<div class="quest-head"><div><p class="eyebrow">2027 MISSIONS</p><h3>Measurable goals</h3></div>'+smartButton("+ New goal","goal-add","","primary")+'</div><p class="micro">Link goals to recorded activity or log your own real progress. No automatic access to bank or Strava data.</p><div class="measure-grid">'+(gs.length?gs.map(g=>{
 const amount=S.goalProgress(g,state,today()),pct=Math.min(100,Math.round(100*amount/g.target)),status=amount>=g.target?"Goal reached":g.deadline&&g.deadline<today()?"Past target date":g.metric==="manual"?"Manual progress":"Automatic progress",q=state.quests.find(q=>q.id===g.questId);
 return '<article class="measure-card"><div class="measure-card-head"><div><p class="eyebrow">'+safe(status)+'</p><h3>'+safe(g.title)+'</h3></div><span class="measure-pct">'+pct+'%</span></div><div class="measure-value"><strong>'+smartNum(amount)+'</strong><span> / '+smartNum(g.target)+' '+safe(g.unit)+'</span></div>'+lifeProgress(pct,g.title)+'<p class="micro">From '+safe(fmt(g.start,{month:"short",day:"numeric",year:"numeric"}))+(g.deadline?" · Aim for "+safe(fmt(g.deadline,{month:"short",day:"numeric",year:"numeric"})):"")+(g.metric==="quest"?" · "+safe(q?.name||"Deleted quest"):"")+'</p><div class="life-actions">'+(g.metric==="manual"?smartButton("+ Log progress","goal-progress",'data-id="'+safe(g.id)+'" '+(g.start>today()?"disabled":""),"primary")+smartButton("Entries","goal-entries",'data-id="'+safe(g.id)+'"'):"")+smartButton("Edit","goal-edit",'data-id="'+safe(g.id)+'"')+smartButton("Remove","goal-remove",'data-id="'+safe(g.id)+'"')+'</div></article>';
 }).join(""):'<div class="empty">Build a goal like 100 km run, 50 study hours, or J$100,000 saved. Progress starts at zero until you log or complete activity.</div>')+'</div>';
}
function goalDialog(id){
 const g=state.smart.goals.find(x=>x.id===id),type=g?.metric||"manual";
 lifeDialog(g?"Edit goal":"New measurable goal",'<label>Goal name<input name="title" required maxlength="100" value="'+safe(g?.title||"")+'" placeholder="e.g. Save J$100,000"></label><label>Track progress using<select name="metric" id="measure-metric" '+(g?"disabled":"")+'>'+lifeOptions([["manual","Manual progress"],["focus","Completed focus hours"],["workouts","Completed workouts"],["quest","Completions of a quest"]],type)+'</select></label><label id="measure-quest-row">Linked quest<select name="quest" id="measure-quest">'+smartSelectQuests(C.categories,g?.questId||"")+'</select></label><div class="form-grid"><label>Target<input name="target" type="number" min="0.01" max="1000000000" step="any" required value="'+safe(g?.target||"")+'"></label><label>Unit<input name="unit" id="measure-unit" maxlength="20" required value="'+safe(g?.unit||"km")+'"></label></div><div class="form-grid"><label>Start date<input name="start" type="date" value="'+safe(g?.start||today())+'" required></label><label>Target date (optional)<input name="deadline" type="date" value="'+safe(g?.deadline||"")+'"></label></div>',f=>{
 const metric=g?.metric||f.get("metric"),unit=metric==="manual"?String(f.get("unit")).trim():({focus:"hours",workouts:"workouts",quest:"times"})[metric],questId=metric==="quest"?String(f.get("quest")||g?.questId||""):null;
 const next={id:g?.id||uid(),title:String(f.get("title")).trim(),metric,unit,target:Number(f.get("target")),start:String(f.get("start")),deadline:String(f.get("deadline")||""),questId,entries:g?.entries||[]};
 if(!S.goalOK(next))return "Enter a valid target, start date, unit and linked quest if needed.";
 if(next.entries.some(r=>r.date<next.start))return "The start date cannot be after an existing progress entry.";
 if(g)state.smart.goals=state.smart.goals.map(x=>x.id===g.id?next:x);else state.smart.goals.push(next);lifeSave("Goal saved.");
 });
 function update(){const metric=$("#measure-metric").value;$("#measure-quest-row").hidden=metric!=="quest";$("#measure-quest").required=metric==="quest";const u=$("#measure-unit");u.readOnly=metric!=="manual";if(metric!=="manual")u.value=({focus:"hours",workouts:"workouts",quest:"times"})[metric];}
 $("#measure-metric").addEventListener("change",update);update();
}
function goalProgressDialog(id){
 const g=state.smart.goals.find(x=>x.id===id);if(!g||g.metric!=="manual")return;
 lifeDialog("Log real progress",'<p>'+safe(g.title)+'</p><label>Amount in '+safe(g.unit)+'<input name="amount" type="number" min="0.01" max="1000000000" step="any" required placeholder="0"></label><label>Date<input type="date" name="date" min="'+g.start+'" max="'+today()+'" value="'+today()+'" required></label>',f=>{
 const amount=Number(f.get("amount")),date=String(f.get("date"));if(!S.goodNum(amount)||!S.dt(date)||date<g.start||date>today())return "Enter a positive amount for an eligible date.";
 g.entries.push({id:uid(),amount,date});lifeSave("Progress logged.");
 });
}
function goalEntriesDialog(id){
 const g=state.smart.goals.find(x=>x.id===id);if(!g)return;
 lifeDialog("Progress entries",g.entries.length?'<p class="micro">'+safe(g.title)+' · Remove an incorrect entry, not the entire goal.</p>'+[...g.entries].reverse().map(r=>'<div class="overdue-row"><span>'+smartNum(r.amount)+' '+safe(g.unit)+' · '+safe(r.date)+'</span>'+smartButton("Remove","entry-remove",'data-goal="'+safe(id)+'" data-entry="'+safe(r.id)+'"')+'</div>').join(""):"<p>No progress entries yet.</p>",()=>{},"Done");
}
function reviewMarkup(){
 const week=C.weekDates(selected)[0],review=state.smart.reviews[week],future=week>today();
 return '<section class="review-card"><div><p class="eyebrow">SUNDAY RESET</p><h3>'+ (review?.completed?"Weekly review saved":"Reflect, reset, plan")+'</h3><p class="micro">Look back at the actual week, decide what to improve, and set priorities for the next one.</p>'+(review?.completed?'<p class="micro"><b>Next priorities:</b> '+safe(review.priorities)+'</p>':"")+'</div>'+smartButton(review?.completed?"View / edit review":review?"Resume review":"Start guided review","review",' '+(future?"disabled":""),"primary")+'</section>';
}
let reviewWeek="",reviewStep=0;
function showReviewStep(){
 const review=state.smart.reviews[reviewWeek]||{wins:"",friction:"",priorities:"",step:0,completed:false},dates=C.weekDates(reviewWeek),logs=state.logs.filter(l=>dates.includes(l.date)),stats=C.weekStats(state,reviewWeek),focus=state.life.focus.sessions.filter(s=>dates.includes(s.date)),training=dates.filter(d=>state.life.training[d]?.finished).length;
 $("#review-step-title").textContent=["Look back","Reflect","Plan next week"][reviewStep];
 $("#review-steps").innerHTML=["Review","Reflect","Plan"].map((x,i)=>'<span class="'+(i===reviewStep?"active":"")+'">'+(i+1)+" · "+x+'</span>').join("");
 $("#review-body").innerHTML=reviewStep===0?'<p class="micro">'+safe(fmt(dates[0],{month:"short",day:"numeric"}))+' – '+safe(fmt(dates[6],{month:"short",day:"numeric",year:"numeric"}))+'</p>'+metrics([["XP EARNED",logs.reduce((n,l)=>n+l.xp,0),true],["ACTIVE DAYS",new Set(logs.map(l=>l.date)).size+"/7"],["WORKOUTS",training]])+'<div class="review-data"><p><b>'+focus.reduce((n,s)=>n+s.minutes,0)+'m</b> focused time</p><p><b>'+stats.reduce((n,s)=>n+s.done,0)+' / '+stats.reduce((n,s)=>n+s.target,0)+'</b> quest target actions</p><p><b>'+S.overdue(state.quests,state.logs,today()).length+'</b> overdue one-time quests</p></div><p class="micro">Rest passes only protect continuity; these are your actual completions.</p>':reviewStep===1?'<label>What went well?<textarea name="wins" maxlength="1000" rows="4" placeholder="Small wins count.">'+safe(review.wins)+'</textarea></label><label>What got in the way?<textarea name="friction" maxlength="1000" rows="4" placeholder="What can you adjust?">'+safe(review.friction)+'</textarea></label>':'<p class="micro">Next week begins '+safe(fmt(C.addDays(reviewWeek,7),{month:"long",day:"numeric"}))+'.</p><label>Top priorities for next week<textarea name="priorities" maxlength="1000" rows="5" required placeholder="e.g. 3 training sessions and four study blocks">'+safe(review.priorities)+'</textarea></label><p class="micro">Priorities are saved as your reflection, not automatically marked complete.</p>';
 $("#review-back").hidden=reviewStep===0;$("#review-next").textContent=reviewStep===2?"Finish review":"Continue";
}
function storeReviewStep(){
 const d=state.smart.reviews[reviewWeek]||{wins:"",friction:"",priorities:"",completed:false,step:reviewStep};
 const f=new FormData($("#review-form"));for(const k of ["wins","friction","priorities"])if(f.has(k))d[k]=String(f.get(k)).trim().slice(0,1000);
 d.step=reviewStep;state.smart.reviews[reviewWeek]=d;return d;
}
function openReview(){
 reviewWeek=C.weekDates(selected)[0];if(reviewWeek>today())return;
 const old=state.smart.reviews[reviewWeek];reviewStep=old?.completed?0:old?.step||0;showReviewStep();$("#smart-review-dialog").showModal();
}
function initSmart(){
 document.body.insertAdjacentHTML("beforeend",'<dialog id="smart-review-dialog" aria-labelledby="review-title"><form id="review-form"><div class="dialog-head"><div><p class="eyebrow">SUNDAY RESET</p><h2 id="review-title">Your weekly review</h2></div><button type="button" class="icon-button" data-smart="review-close" aria-label="Save draft and close">×</button></div><div class="review-steps" id="review-steps"></div><h3 id="review-step-title"></h3><div id="review-body"></div><div class="dialog-actions"><button type="button" class="button ghost" data-smart="review-back" id="review-back">Back</button><button type="submit" class="button primary" id="review-next">Continue</button></div></form></dialog>');
 $("#review-form").addEventListener("submit",e=>{e.preventDefault();const d=storeReviewStep();if(reviewStep<2){reviewStep++;d.step=reviewStep;save();showReviewStep();}else{d.completed=true;d.step=2;lifeSave("Weekly review saved.");$("#smart-review-dialog").close()}});
 $("#smart-review-dialog").addEventListener("cancel",()=>{storeReviewStep();save();render()});
 document.addEventListener("click",e=>{
 const b=e.target.closest("[data-smart]");if(!b||b.disabled)return;const a=b.dataset.smart,id=b.dataset.id;
 if(a==="workout-link")workoutLinkDialog();
 else if(a==="use-pass"){const date=b.dataset.date;if(S.canUsePass(state.logs,state.smart.passes,date,today())){state.smart.passes.push(date);lifeSave("Rest pass used. Streak protected; no XP added.")}}
 else if(a==="undo-pass"){state.smart.passes=state.smart.passes.filter(d=>d!==b.dataset.date);lifeSave("Pass returned if still earned.")}
 else if(a==="move-late"||a==="move-all"){const late=S.overdue(state.quests,state.logs,today()).filter(q=>a==="move-all"||q.id===id);for(const q of late)q.date=today();selected=today();view="day";lifeSave(late.length+" quest"+(late.length===1?"":"s")+" moved to today.")}
 else if(a==="goal-add"||a==="goal-edit")goalDialog(id);
 else if(a==="goal-progress")goalProgressDialog(id);
 else if(a==="goal-entries")goalEntriesDialog(id);
 else if(a==="entry-remove"){const g=state.smart.goals.find(x=>x.id===b.dataset.goal);if(!g)return;g.entries=g.entries.filter(r=>r.id!==b.dataset.entry);$("#life-dialog").close();lifeSave("Progress entry removed.");}
 else if(a==="goal-remove"){const g=state.smart.goals.find(x=>x.id===id);if(g)lifeDialog("Remove this goal?","<p>"+safe(g.title)+" and its manual progress entries will be removed. Quests, workouts and focus history stay intact.</p>",()=>{state.smart.goals=state.smart.goals.filter(x=>x.id!==id);lifeSave("Goal removed.")},"Remove goal")}
 else if(a==="review")openReview();
 else if(a==="review-back"){const d=storeReviewStep();reviewStep=Math.max(0,reviewStep-1);d.step=reviewStep;save();showReviewStep()}
 else if(a==="review-close"){storeReviewStep();save();$("#smart-review-dialog").close();render()}
 });
 document.addEventListener("change",e=>{if(e.target.id==="focus-link")updateFocusClock()});
}
