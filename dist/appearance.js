
/* Appearance preferences are separate from the planner's data. */
(() => {
  const root = document.documentElement;
  const key = "questlog2027-appearance-v1";
  const palettes = [
    ["midnight","Midnight Violet","#b178ff"],["obsidian","Obsidian (Black Ice)","#6ee7f9"],["cyan","Electric Cyan","#21d9f7"],["crimson","Crimson Ember","#ff526f"],
    ["emerald","Emerald Pulse","#29e3a6"],["gold","Solar Gold","#ffca48"],
    ["violet","Royal Violet","#b66dff"]
  ];
  let mode = "dark", palette = "midnight", running = false, activeTransition = null, transitionGeneration = 0;
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "{}");
    if (saved.mode === "light" || saved.mode === "dark") mode = saved.mode;
    if (saved.midnightApplied && palettes.some(p => p[0] === saved.palette)) palette = saved.palette;
  } catch {}
  function apply(){
    root.dataset.mode = mode; root.dataset.palette = palette;
    try {localStorage.setItem(key, JSON.stringify({mode,palette,midnightApplied:true}));} catch {}
    const button = document.querySelector("#theme-toggle");
    if (button) {
      button.setAttribute("aria-label",mode === "dark" ? "Switch to light mode" : "Switch to dark mode");
      button.setAttribute("title",mode === "dark" ? "Switch to light mode" : "Switch to dark mode");
      button.setAttribute("aria-pressed",String(mode === "dark"));
    }
    document.querySelectorAll("[data-colorway]").forEach(el=>{
      const active=el.dataset.colorway===palette;
      el.setAttribute("aria-pressed",String(active));
      const mark=el.querySelector(".selection-mark"); if(mark)mark.textContent=active?"✓":"";
    });
    const meta=document.querySelector('meta[name="theme-color"]');
    if(meta) meta.content=getComputedStyle(root).getPropertyValue("--bg").trim() || (mode==="dark"?"#13121d":"#ffffff");
  }
  apply();
  function setOrigin(button){
    const r=button.getBoundingClientRect(), x=r.left+r.width/2, y=r.top+r.height/2;
    const radius=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))+4;
    root.style.setProperty("--theme-x",x+"px");root.style.setProperty("--theme-y",y+"px");root.style.setProperty("--theme-radius",radius+"px");
  }
  function reveal(button,update){
    if(running){activeTransition?.skipTransition();root.classList.remove("theme-reveal");running=false;} const generation=++transitionGeneration;setOrigin(button);
    if(matchMedia("(prefers-reduced-motion: reduce)").matches){update();apply();return}
    if(typeof document.startViewTransition==="function"){
      running=true;root.classList.add("theme-reveal");
      try{
        const t=document.startViewTransition(()=>{update();apply()});
        activeTransition=t;
        const cleanup=()=>{if(generation===transitionGeneration){root.classList.remove("theme-reveal");running=false;activeTransition=null;}};
        t.finished.catch(()=>{}).finally(cleanup);
        // Do not leave the control blocked if a browser suspends the transition.
        setTimeout(()=>{if(generation===transitionGeneration&&running){t.skipTransition();cleanup()}},750);
        return;
      }catch{root.classList.remove("theme-reveal");running=false;}
    }
    update();apply();
    const pulse=document.createElement("div");pulse.className="theme-fallback-pulse";pulse.setAttribute("aria-hidden","true");document.body.append(pulse);
    pulse.addEventListener("animationend",()=>pulse.remove(),{once:true});setTimeout(()=>pulse.remove(),420);
  }
  document.addEventListener("DOMContentLoaded",()=>{
    const button=document.querySelector("#theme-toggle");
    const dialog=document.querySelector("#appearance-dialog");
    const list=document.querySelector("#colorway-options");
    if(!button||!dialog||!list)return;
    for(const [id,label,color] of palettes){
      const el=document.createElement("button");el.type="button";el.className="colorway-option";el.dataset.colorway=id;
      const dot=document.createElement("span");dot.className="colorway-dot";dot.style.background=color;dot.setAttribute("aria-hidden","true");
      const title=document.createElement("span");title.textContent=label;const check=document.createElement("span");check.className="selection-mark";check.setAttribute("aria-hidden","true");
      el.append(dot,title,check);list.append(el);
      el.addEventListener("click",()=>{palette=id;apply()});
    }
    button.addEventListener("click",()=>reveal(button,()=>{mode=mode==="dark"?"light":"dark"}));
    document.querySelector("#open-appearance").addEventListener("click",()=>dialog.showModal());
    document.querySelector("#close-appearance").addEventListener("click",()=>dialog.close());
    apply();
  });
})();
