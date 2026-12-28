/* Questlog business logic. Dates are calendar days in the device's local timezone. */
(function(root, factory) {
  const core = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = core;
  else root.QuestCore = core;
})(typeof globalThis === "object" ? globalThis : this, () => {
  "use strict";
  const categories = ["Health", "Study", "Money", "Focus", "Personal"];
  const defaults = {
    Health: "Build strength and endurance consistently.",
    Study: "Study consistently and work toward your next milestone.",
    Money: "Track spending, grow savings and reduce debt.",
    Focus: "Read daily and protect focused work time.",
    Personal: "Build a reliable routine and prepare for the week."
  };
  const start = () => [
    {id:"run",name:"Morning run",category:"Health",frequency:"weekly",target:3,xp:20},
    {id:"push",name:"Strength / push-up session",category:"Health",frequency:"weekly",target:3,xp:20},
    {id:"cisco",name:"Study block",category:"Study",frequency:"weekly",target:4,xp:25},
    {id:"tracking",name:"Record today's spending",category:"Money",frequency:"daily",target:7,xp:10},
    {id:"savings",name:"Savings and budget check",category:"Money",frequency:"weekly",target:1,xp:15},
    {id:"debt",name:"Review debt payoff plan",category:"Money",frequency:"weekly",target:1,xp:15},
    {id:"read",name:"Read 20–30 minutes",category:"Focus",frequency:"daily",target:7,xp:15},
    {id:"reset",name:"Weekly planning reset",category:"Personal",frequency:"weekly",target:1,xp:15}
  ];
  function dateKey(d = new Date()) { return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-"); }
  function dateObj(key) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
    if (!m) return new Date(NaN);
    const d = new Date(+m[1],+m[2]-1,+m[3],12);
    return dateKey(d) === key ? d : new Date(NaN);
  }
  const validDate = s => typeof s === "string" && Number.isFinite(dateObj(s).getTime());
  function addDays(key,n) { const d=dateObj(key);d.setDate(d.getDate()+n);return dateKey(d); }
  function weekDates(key) { const d=dateObj(key),first=addDays(key,-((d.getDay()+6)%7));return Array.from({length:7},(_,i)=>addDays(first,i)); }
  function fresh() {return {version:1,name:"Player",quests:start(),logs:[],goals:{...defaults}}}
  function validQuest(q) {
    return q && typeof q.id==="string" && q.id.length>0 && q.id.length<=100 && typeof q.name==="string" && q.name.trim().length>0 && q.name.length<=100 &&
      categories.includes(q.category) && ["daily","weekly","once"].includes(q.frequency) && Number.isInteger(q.xp) && q.xp>=5 && q.xp<=100 &&
      (q.frequency==="weekly" ? Number.isInteger(q.target)&&q.target>=1&&q.target<=7:q.frequency==="once"?validDate(q.date):true);
  }
  function validLog(l) {return l && typeof l.questId==="string"&&l.questId.length>0&&l.questId.length<=100&&validDate(l.date)&&typeof l.name==="string"&&l.name.length<=100&&categories.includes(l.category)&&Number.isInteger(l.xp)&&l.xp>=5&&l.xp<=100}
  function normalize(input) {
    if (!input || input.version!==1 || !Array.isArray(input.quests) || !Array.isArray(input.logs)) return fresh();
    const s=fresh(); s.name=typeof input.name==="string"&&input.name.trim()?input.name.trim().slice(0,40):s.name;
    const ids=new Set();s.quests=input.quests.filter(q=>validQuest(q)&&!ids.has(q.id)&&ids.add(q.id)).slice(0,300);
    const logs=new Set();s.logs=input.logs.filter(l=>validLog(l)&&!logs.has(l.questId+"|"+l.date)&&logs.add(l.questId+"|"+l.date)).slice(0,100000);
    for(const c of categories) if(typeof input.goals?.[c]==="string"&&input.goals[c].trim())s.goals[c]=input.goals[c].trim().slice(0,180);
    return s;
  }
  const logOf=(s,id,date)=>s.logs.find(l=>l.questId===id&&l.date===date);
  const weekCount=(s,id,date)=>{const set=new Set(weekDates(date));return s.logs.filter(l=>l.questId===id&&set.has(l.date)).length};
  const due=(q,date)=>q.frequency!=="once"||q.date===date;
  const canComplete=(s,q,date,today=dateKey())=>due(q,date)&&date<=today&&!!validDate(date)&&(!!logOf(s,q.id,date)||q.frequency!=="weekly"||weekCount(s,q.id,date)<q.target);
  function toggle(s,id,date,today=dateKey()) {
    const q=s.quests.find(q=>q.id===id),existing=logOf(s,id,date);
    if(existing){s.logs=s.logs.filter(l=>l!==existing);return {ok:true,removed:true,xp:existing.xp}}
    if(!q||!canComplete(s,q,date,today))return {ok:false,message:date>today?"Future quests unlock on their scheduled day.":"Weekly target already reached or quest not scheduled."}
    s.logs.push({questId:id,date,name:q.name,category:q.category,xp:q.xp});return {ok:true,removed:false,xp:q.xp};
  }
  const totalXP=s=>s.logs.reduce((n,l)=>n+l.xp,0);
  function level(s){const xp=totalXP(s);return {xp,level:Math.floor(xp/100)+1,progress:xp%100,next:100-xp%100}}
  function streak(s,today=dateKey()){const days=new Set(s.logs.map(l=>l.date));let date=days.has(today)?today:addDays(today,-1),n=0;while(days.has(date)){n++;date=addDays(date,-1)}return n}
  function weekStats(s,date){
    const days=weekDates(date),set=new Set(days);return categories.map(category=>{
      let done=0,target=0;for(const q of s.quests.filter(q=>q.category===category)){
        const count=s.logs.filter(l=>l.questId===q.id&&set.has(l.date)).length;
        const t=q.frequency==="daily"?7:q.frequency==="weekly"?q.target:days.includes(q.date)?1:0;
        done+=Math.min(t,count);target+=t;
      }
      return {category,done,target,pct:target?Math.round(100*done/target):0};
    });
  }
  return {categories,defaults,fresh,normalize,validQuest,validDate,dateKey,dateObj,addDays,weekDates,logOf,weekCount,due,canComplete,toggle,totalXP,level,streak,weekStats};
});
