/* Player portraits. Images are original concepts; idle motion is compositor-friendly. */
const avatarChoices=Object.freeze({
 shadow:{label:"Shadow Hunter",letter:"A",file:"shadow.webp"},
 arcane:{label:"Arcane Tactician",letter:"B",file:"arcane.webp"},
 ronin:{label:"Moonlit Ronin",letter:"C",file:"ronin.webp"},
 cyber:{label:"Cyber Operative",letter:"D",file:"cyber.webp"}
});
const avatarValid=id=>typeof id==="string"&&Object.hasOwn(avatarChoices,id);
function renderAvatar(){
 const scene=$("#avatar-stage"),portrait=$("#avatar-portrait");if(!scene||!portrait)return;
 const id=avatarValid(state.avatar)?state.avatar:"ronin",a=avatarChoices[id];
 if(scene.dataset.avatar!==id||portrait.getAttribute("src")!=="assets/"+a.file){scene.dataset.avatar=id;portrait.setAttribute("src","assets/"+a.file);}
 portrait.alt=a.label+" anime-style player portrait";$("#avatar-caption").textContent=a.label.toUpperCase();
 document.documentElement.dataset.avatarMotion=state.avatarMotion===false?"off":"on";
 $$("#avatar-options [data-avatar-choice]").forEach(b=>{b.setAttribute("aria-pressed",String(b.dataset.avatarChoice===id));b.querySelector(".avatar-tick").textContent=b.dataset.avatarChoice===id?"✓":""});
 if($("#avatar-motion"))$("#avatar-motion").checked=state.avatarMotion!==false;
}
function initAvatar(){
 const dialog=$("#avatar-dialog"),list=$("#avatar-options");
 for(const [id,a] of Object.entries(avatarChoices)){
  const b=document.createElement("button");b.type="button";b.className="avatar-option";b.dataset.avatarChoice=id;b.setAttribute("aria-pressed","false");b.setAttribute("aria-label",a.letter+" · "+a.label);
  const img=document.createElement("img");img.src="assets/"+a.file;img.alt="";img.loading="lazy";img.decoding="async";
  const span=document.createElement("span");span.textContent=a.letter+" · "+a.label;const tick=document.createElement("span");tick.className="avatar-tick";tick.setAttribute("aria-hidden","true");span.append(tick);b.append(img,span);list.append(b);
  b.addEventListener("click",()=>{state.avatar=id;save();render();renderAvatar();dialog.close();notify(a.label+" equipped.")});
 }
 $("#choose-avatar").addEventListener("click",()=>{renderAvatar();dialog.showModal()});$("#close-avatar").addEventListener("click",()=>dialog.close());
 $("#avatar-motion").addEventListener("change",e=>{state.avatarMotion=e.target.checked;save();render();renderAvatar();});
 renderAvatar();
}
