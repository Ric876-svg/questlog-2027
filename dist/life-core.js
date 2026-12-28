/* Questlog life modules: validated local data and deterministic helpers. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.QuestLife=api;})(globalThis,()=>{
"use strict";
const workouts={
  push:{name:"Push",subtitle:"Chest · shoulders · triceps",exercises:[["Bench press or push-ups",3,"8–12"],["Incline dumbbell press",3,"8–12"],["Shoulder press",2,"8–12"],["Lateral raises",2,"12–15"],["Triceps extensions",2,"10–15"]]},
  legs:{name:"Legs",subtitle:"Quads · hamstrings · glutes",exercises:[["Goblet squat",3,"8–12"],["Romanian deadlift",3,"8–12"],["Reverse lunges",2,"8–10 / side"],["Calf raises",2,"12–15"],["Dead bug",2,"8–10 / side"]]},
  pull:{name:"Pull",subtitle:"Back · biceps",exercises:[["Lat pulldown or assisted pull-up",3,"8–12"],["Seated cable or dumbbell row",3,"8–12"],["Rear delt fly",2,"12–15"],["Dumbbell curls",2,"10–12"],["Farmer carry",2,"30 sec"]]},
  full:{name:"Full body",subtitle:"Strength · stability",exercises:[["Goblet squat",2,"8–12"],["Push-ups or chest press",2,"8–12"],["Dumbbell row",2,"8–12"],["Hip hinge",2,"8–12"],["Plank",2,"20–40 sec"]]},
  cardio:{name:"Cardio & mobility",subtitle:"Easy endurance · recovery",exercises:[["Easy walk or run",1,"15–30 min"],["Hip and ankle mobility",1,"5 min"],["Gentle upper-body mobility",1,"5 min"]]},
  rest:{name:"Rest",subtitle:"Recover · recharge",exercises:[]}
};
const splitDefault=["push","legs","rest","pull","full","cardio","rest"];
const statusKeys=["energy","mood","health","willpower"];
const durations=[15,25,45,50];
const dateOK=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s+"T12:00:00Z"))&&new Date(s+"T12:00:00Z").toISOString().slice(0,10)===s;
const text=(s,n=100)=>typeof s==="string"?s.trim().slice(0,n):"";
const idOK=s=>typeof s==="string"&&/^[\w-]{1,100}$/.test(s);
const int=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const typeOK=t=>Object.hasOwn(workouts,t);
function fresh(){return {blocks:[],split:[...splitDefault],training:{},checkins:{},focus:{active:null,sessions:[]}}}
function blockOK(b){return b&&idOK(b.id)&&dateOK(b.date)&&text(b.title)&&b.title.length<=100&&int(b.start,0,1439)&&int(b.end,1,1440)&&b.end>b.start&&(b.questId===null||typeof b.questId==="string"&&b.questId.length<=100)}
function timerOK(a){return a&&idOK(a.id)&&text(a.title)&&a.title.length<=100&&durations.includes(a.minutes)&&Number.isFinite(a.startedAt)&&a.startedAt>=0&&int(a.remaining,0,a.minutes*60000)&&(a.endsAt===null||Number.isFinite(a.endsAt)&&a.endsAt>=a.startedAt&&a.endsAt-a.startedAt<365*86400000)}
function sessionOK(s){return s&&idOK(s.id)&&dateOK(s.date)&&text(s.title)&&s.title.length<=100&&durations.includes(s.minutes)&&(typeof s.questId==="string"&&s.questId.length>0&&s.questId.length<=100?int(s.xp,0,100):s.xp===reward(s.minutes))}
function normalize(input){
 const f=fresh();if(!input||typeof input!=="object")return f;
 if(Array.isArray(input.split)&&input.split.length===7&&input.split.every(typeOK))f.split=[...input.split];
 const seen=new Set();if(Array.isArray(input.blocks))f.blocks=input.blocks.filter(b=>blockOK(b)&&!seen.has(b.id)&&seen.add(b.id)).slice(0,10000).map(b=>({id:b.id,date:b.date,title:text(b.title),start:b.start,end:b.end,questId:b.questId}));
 for(const [date,r] of Object.entries(input.training||{}).slice(0,10000)){
  if(!dateOK(date)||!r||!typeOK(r.type))continue;const n=workouts[r.type].exercises.length;
  const checked=Array.isArray(r.checked)?[...new Set(r.checked.filter(i=>int(i,0,n-1)))]:[];
  const weights={};for(const [i,v] of Object.entries(r.weights||{})){if(int(+i,0,n-1)&&typeof v==="string"&&v.length<=24)weights[i]=text(v,24)}
  f.training[date]={type:r.type,checked,weights,finished:r.finished===true&&n>0&&checked.length===n};
 }
 for(const [date,s] of Object.entries(input.checkins||{}).slice(0,10000))if(dateOK(date)&&s&&statusKeys.every(k=>int(s[k],1,5)))f.checkins[date]=Object.fromEntries(statusKeys.map(k=>[k,s[k]]));
 if(timerOK(input.focus?.active))f.focus.active={...input.focus.active,title:text(input.focus.active.title)};
 const ids=new Set();if(Array.isArray(input.focus?.sessions))f.focus.sessions=input.focus.sessions.filter(s=>sessionOK(s)&&!ids.has(s.id)&&ids.add(s.id)).slice(0,10000).map(s=>({id:s.id,date:s.date,title:text(s.title),minutes:s.minutes,xp:s.xp,...(typeof s.questId==="string"&&s.questId.length>0&&s.questId.length<=100?{questId:s.questId}:{})}));
 if(f.focus.active&&ids.has(f.focus.active.id))f.focus.active=null;
 return f;
}
function splitIndex(date){return (new Date(date+"T12:00:00").getDay()+6)%7}
function trainingFor(life,date){return life.training[date]||{type:life.split[splitIndex(date)],checked:[],weights:{},finished:false}}
function conflicts(blocks,b){return blocks.some(x=>x.id!==b.id&&x.date===b.date&&b.start<x.end&&b.end>x.start)}
function blocksFor(life,date){return life.blocks.filter(x=>x.date===date).sort((a,b)=>a.start-b.start)}
function formatTime(min){const h=Math.floor(min/60)%24,m=min%60;return (h%12||12)+":"+String(m).padStart(2,"0")+" "+(h<12?"AM":"PM")}
function timeValue(min){return String(Math.floor(min/60)%24).padStart(2,"0")+":"+String(min%60).padStart(2,"0")}
function parseTime(s){const m=/^(\d{2}):(\d{2})$/.exec(s);return m&&+m[1]<24&&+m[2]<60?+m[1]*60 + +m[2]:NaN}
function remaining(a,now=Date.now()){return a?Math.max(0,Math.min(a.minutes*60000,a.endsAt===null?a.remaining:a.endsAt-now)):0}
function reward(minutes){return ({15:10,25:15,45:25,50:30})[minutes]}
function completeFocus(life,now,date){const a=life.focus.active;if(!a||remaining(a,now)>0||!dateOK(date)||life.focus.sessions.some(s=>s.id===a.id))return null;const s={id:a.id,title:a.title,date,minutes:a.minutes,xp:reward(a.minutes)};life.focus.sessions.push(s);life.focus.active=null;return s}
return {workouts,splitDefault,statusKeys,durations,fresh,normalize,blockOK,trainingFor,conflicts,blocksFor,formatTime,timeValue,parseTime,remaining,reward,completeFocus};
});
