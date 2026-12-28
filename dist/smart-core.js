/* Smart planner logic. Rest passes protect continuity, never XP or quest totals. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.SmartCore=api;})(globalThis,()=>{
"use strict";
const dt=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+"T12:00:00Z"))&&new Date(s+"T12:00:00Z").toISOString().slice(0,10)===s;
const plus=(s,n)=>new Date(Date.parse(s+"T12:00:00Z")+n*86400000).toISOString().slice(0,10);
const txt=(s,n)=>typeof s==="string"?s.trim().slice(0,n):"";
const validId=s=>typeof s==="string"&&s.length>0&&s.length<=100;
const goodNum=n=>typeof n==="number"&&Number.isFinite(n)&&n>0&&n<=1e9;
const types=["manual","focus","workouts","quest"];
function fresh(){return {passes:[],workoutLinks:{},autoLogs:{},goals:[],reviews:{}}}
function goalOK(g){return g&&validId(g.id)&&txt(g.title,100)&&g.title.length<=100&&types.includes(g.metric)&&txt(g.unit,20)&&goodNum(g.target)&&dt(g.start)&&(!g.deadline||dt(g.deadline)&&g.deadline>=g.start)&&(g.metric!=="quest"||validId(g.questId))&&Array.isArray(g.entries)}
function normalize(input){
 const f=fresh();if(!input||typeof input!=="object")return f;
 if(Array.isArray(input.passes))f.passes=[...new Set(input.passes.filter(dt))].slice(0,10000);
 for(const k of ["push","legs","pull","full","cardio"])if(validId(input.workoutLinks?.[k]))f.workoutLinks[k]=input.workoutLinks[k];
 for(const [event,log] of Object.entries(input.autoLogs||{}).slice(0,10000))if(/^workout-\d{4}-\d{2}-\d{2}$/.test(event)&&log&&validId(log.questId)&&dt(log.date)&&Number.isInteger(log.xp)&&log.xp>=5&&log.xp<=100)f.autoLogs[event]={questId:log.questId,date:log.date,xp:log.xp};
 const ids=new Set();if(Array.isArray(input.goals))f.goals=input.goals.filter(g=>goalOK(g)&&!ids.has(g.id)&&ids.add(g.id)).slice(0,100).map(g=>{
   const entries=[],entryIds=new Set();for(const r of g.entries.slice(0,10000))if(r&&validId(r.id)&&dt(r.date)&&goodNum(r.amount)&&!entryIds.has(r.id)){entryIds.add(r.id);entries.push({id:r.id,date:r.date,amount:r.amount})}
   return {id:g.id,title:txt(g.title,100),metric:g.metric,unit:txt(g.unit,20),target:g.target,start:g.start,deadline:g.deadline||"",questId:g.metric==="quest"?g.questId:null,entries};
 });
 for(const [week,r] of Object.entries(input.reviews||{}).slice(0,1000))if(dt(week)&&r&&typeof r==="object")f.reviews[week]={wins:txt(r.wins,1000),friction:txt(r.friction,1000),priorities:txt(r.priorities,1000),completed:r.completed===true,step:Number.isInteger(r.step)&&r.step>=0&&r.step<=2?r.step:0};
 return f;
}
function restStats(logs,passes,today){
 const active=new Set(logs.filter(l=>dt(l.date)&&l.date<=today).map(l=>l.date)),raw=new Set(passes.filter(d=>dt(d)&&d<today)),events=[...new Set([...active,...raw])].sort();
 let balance=0,earned=0,actual=0,effective=0,longest=0,last="",lastActual="";const used=[];
 for(const d of events){
   if(active.has(d)){
     actual=lastActual&&plus(lastActual,1)===d?actual+1:1;lastActual=d;
     effective=last&&plus(last,1)===d?effective+1:1;last=d;longest=Math.max(longest,effective);
     if(actual%7===0){earned++;balance++}
   }else if(raw.has(d)&&balance>0&&last&&plus(last,1)===d){
     balance--;used.push(d);effective++;last=d;actual=0;lastActual="";longest=Math.max(longest,effective);
   }
 }
 const streak=last&&(last===today||last===plus(today,-1))?effective:0;
 return {balance,earned,used,streak,longest};
}
function canUsePass(logs,passes,date,today){if(!dt(date)||date>=today||passes.includes(date)||logs.some(l=>l.date===date))return false;const before=restStats(logs,passes,today),after=restStats(logs,[...passes,date],today);return after.used.includes(date)&&before.used.every(d=>after.used.includes(d))}
function overdue(quests,logs,today){return quests.filter(q=>q.frequency==="once"&&dt(q.date)&&q.date<today&&!logs.some(l=>l.questId===q.id)).sort((a,b)=>a.date.localeCompare(b.date))}
function goalProgress(g,state,today){const inRange=d=>dt(d)&&d>=g.start&&d<=today;
 if(g.metric==="focus")return state.life.focus.sessions.filter(s=>inRange(s.date)).reduce((n,s)=>n+s.minutes,0)/60;
 if(g.metric==="workouts")return Object.entries(state.life.training).filter(([d,r])=>inRange(d)&&r.finished).length;
 if(g.metric==="quest")return state.logs.filter(l=>inRange(l.date)&&l.questId===g.questId).length;
 return g.entries.filter(r=>inRange(r.date)).reduce((n,r)=>n+r.amount,0);
}
return {fresh,normalize,goalOK,goodNum,restStats,canUsePass,overdue,goalProgress,types,plus,dt};
});
