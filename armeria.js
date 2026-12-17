(() => {
  'use strict';
  const names={
    hand:['Mani nude'],
    sword:['Bokken','Lama d’autunno','Zanna di volpe','Mezzaluna','Vetro del mare','Fendente solare','Spina di giada','Artiglio del tuono','Coda di fenice','Drago dell’alba'],
    bow:['Arco di frassino','Corno rosso','Due serpenti','Arco delle maree','Rami di ghiaccio','Ala del sole','Cervo del bosco','Occhio del tifone','Corvo di fuoco','Ali celesti'],
    spear:['Asta di quercia','Punta del tramonto','Piuma d’ambra','Uncino del porto','Tridente dei ghiacci','Falce del deserto','Vite del tempio','Fulmine viola','Loto di sangue','Guardiana del cielo']
  };
  const colors=['#ffc589','#ff7a47','#ff9b23','#5fafff','#3cfdff','#ffe354','#86ff57','#cf72ff','#ff3b64','#ffdc5d'];
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  function clean(raw,weapons){
    const kit={family:'hand',tier:1,hair:0,dogi:0,mark:0};
    if(raw){
      const {family,tier}=raw;
      if(Object.prototype.hasOwnProperty.call(names,family)&&tier>=1&&tier<=10&&weapons?.[family]?.includes(tier)){
        kit.family=family;kit.tier=tier;
      }else if(family==='hand'&&raw.back&&weapons?.[raw.back.family]?.includes?.(raw.back.tier)){
        kit.back={family:raw.back.family,tier:raw.back.tier};
      }
      for(const field of ['hair','dogi','mark'])kit[field]=clamp(raw[field]|0,0,Vesti[field].length-1);
    }
    return kit;
  }
  function line(c,x,y,u,v,col,w=1){
    c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }
  function gleam(c,x,y,r,tint){
    c.fillStyle=tint;c.fillRect(x-1,y-r,2,r*2);c.fillRect(x-r,y-1,r*2,2);
    c.fillStyle='#fffded';c.fillRect(x-1.6,y-1.6,3.2,3.2);
  }
  // L'elsa, il centro dell'arco e la presa anteriore della lancia
  // coincidono sempre col pixel 60,78 nella rispettiva cella.
  function sprite(c,im,family,tier,time,pull=null,stowed=false){
    const row=['sword','bow','spear'].indexOf(family);
    if(row===-1||!im?.naturalWidth)return;
    const i=tier-1,t=still.matches?.32:time;
    const tint=colors[i],L=[64,45,96][row];
    c.save();
    if(row===1){
      for(const d of [-1,1]){
        line(c,-15,45*d,pull?.x??-15,pull?.y??0,'#1b102d',2.1);
        line(c,-15,45*d,pull?.x??-15,pull?.y??0,'#fffed6',.88);
      }
      if(pull){
        c.save();c.translate(pull.x,pull.y);
        c.rotate(Math.atan2(-pull.y,-pull.x));
        c.translate(56,0);arrow(c,{tier},true);c.restore();
      }
    }
    if(tier>=3){c.shadowColor=tint;c.shadowBlur=stowed?2:1+tier*.72}
    c.drawImage(im,i*200,row*156,200,156,-60,-78,200,156);
    c.shadowBlur=0;
    if(tier>=4&&!stowed){
      c.globalCompositeOperation='lighter';
      const opacity=c.globalAlpha;
      for(let j=0;j<tier-2;j++){
        const s=(t*.86+j*.618)%1,side=j%2?1:-1;
        const x=row===1?-15*s*s:L*(.4+s*.6),y=row===1?side*s*L:row===0?-5*s:0;
        c.globalAlpha=opacity*.78*Math.sin(s*Math.PI);
        if(j%3===0)gleam(c,x,y,1+i*.30,'#fff6bf');
        else line(c,x,y,x-5,y+side*i*.88,tint,1.25);
      }
    }
    c.restore();
  }
  function arrow(c,q,nocked=false){
    const col=colors[q.tier-1];
    if(!nocked){
      const length=q.ultimate?135:q.finisher?106:73;
      c.save();
      const plume=c.createLinearGradient(-length,0,-6,0);
      plume.addColorStop(0,col+'00');plume.addColorStop(1,col+'dc');
      c.shadowColor=col;c.shadowBlur=6;
      for(const side of [-1,1]){
        c.fillStyle=plume;c.beginPath();c.moveTo(-length,side*5);
        c.quadraticCurveTo(-55,side*(q.finisher?14:7),3,0);
        c.lineTo(-length,side*2);c.fill();
      }
      line(c,-length+12,0,1,0,plume,2);
      c.restore();
    }
    line(c,-56,0,7,0,'#160d21',3);line(c,-56,0,7,0,'#ffdea3',1.25);
    for(const d of [-1,1]){
      line(c,-56,3*d,-45,0,col,2.4);
      line(c,-3,3*d,8,0,'#190d29',3);line(c,-3,3*d,8,0,d===1?col:'#fff',1.7);
    }
  }
  function preview(canvas,equip,t){
    const c=canvas.getContext('2d');
    c.clearRect(0,0,520,432);c.imageSmoothingEnabled=false;
    const scale=equip.family==='spear'||equip.back?2.78:3.22;
    c.save();c.translate(({hand:260,sword:196,bow:231,spear:155})[equip.family],365);
    c.scale(scale,scale);
    Kata.draw(c,Scene.images,equip,{on:0,vx:0,walk:0},still.matches?0:t);
    c.restore();
  }
  let draft,run,foundPath;
  function show(equip,current,discovered){
    run=current;foundPath=discovered;
    draft=clean(equip,run?.weapons);
    refresh();
  }
  const $=id=>document.getElementById(id);
  function refresh(){
    const {family,tier}=draft;
    const profile=Tecniche.describe(family,tier);
    const hand=family==='hand';
    const locked=!hand&&!run?.weapons?.[family]?.includes(tier);
    const count=run?.weapons?.[run.path]?.length||0;
    const revealed=count>0||foundPath||run?.path==='hand';
    const school={sword:'Spada',spear:'Lancia',bow:'Arco',hand:'Mani nude'}[run?.path];
    $('kitName').textContent=names[family][tier-1];
    $('kitTier').textContent=hand?draft.back?'KARATE · ARMA RIPOSTA':'KARATE':('LIVELLO '+tier+' / 10');
    $('kitStats').textContent='Danno '+profile.damage+'  ·  Velocità '+profile.speed+'%';
    $('kitUnlock').textContent=!run?'Inizi sempre a mani nude':!revealed?'Prima prova · Affronta le maschere a mani nude':
      locked&&run.path!==family?'Altra via · Disponibile in una nuova partita':
      locked?(run.level>tier?'Non raccolta al livello ':'Trovala nel livello ')+tier:
      run.path==='hand'?'Karate a mani nude':school+' · '+count+'/10 armi raccolte';
    $('kitUnlock').classList.toggle('locked',locked);
    $('kitCombo').textContent=profile.signature.split('').join(' › ');
    $('kitEffect').textContent=profile.effect;
    $('kitPaths').replaceChildren(...profile.combos.map(({code,name,effect})=>{
      const row=document.createElement('div'),keys=document.createElement('b');
      keys.textContent=code.split('').join(' ');row.append(keys,'  '+name);row.title=effect;
      return row;
    }));
    for(const key of ['hair','dogi','mark'])$(key+'Text').textContent=Vesti[key][draft[key]];
    for(const el of document.querySelectorAll('[data-family]'))el.setAttribute('aria-pressed',el.dataset.family===family);
    $('kitPrev').disabled=$('kitNext').disabled=hand;
    $('kitStow').hidden=hand&&!draft.back;
    $('kitStow').textContent=locked?'ANNULLA':hand?'ESTRAI':'RIPONI';
    $('applyKit').disabled=locked;
    $('applyKit').textContent=locked?(revealed&&run?.path===family?'DA TROVARE':'ANTEPRIMA'):run&&!hand?'EQUIPAGGIA':'SALVA';
    $('kitFigure').style.setProperty('--tone',hand?'#ffc078':colors[tier-1]);
    $('kitBelt').hidden=true;
    preview($('kitView'),draft,0);
  }
  function setup(){
    $('kitStow').onclick=()=>{
      if($('kitStow').hidden)return;
      if(draft.family==='hand'){
        Object.assign(draft,draft.back,{back:null});
      }else if(run?.weapons?.[draft.family]?.includes(draft.tier)){
        draft.back={family:draft.family,tier:draft.tier};
        draft.family='hand';draft.tier=1;
      }else{
        const current=run?.equip;
        Object.assign(draft,{family:current?.family||'hand',tier:current?.tier||1,back:current?.back||null});
      }
      DojoAudio.sfx('select');refresh();
    };
    for(const el of document.querySelectorAll('[data-family]'))el.onclick=()=>{
      draft.back=null;
      draft.family=el.dataset.family;
      const found=run?.weapons?.[draft.family];
      draft.tier=draft.family==='hand'?1:found?.length?Math.max(...found):run?.level||1;
      DojoAudio.sfx('select');refresh();
    };
    for(const el of document.querySelectorAll('[data-field]'))el.onclick=()=>{
      const k=el.dataset.field,n=k==='tier'?10:Vesti[k].length,base=k==='tier'?1:0;
      draft[k]=(draft[k]-base+n+Number(el.dataset.delta))%n+base;
      DojoAudio.sfx('select');refresh();
    };
  }
  window.Armeria={preview:t=>preview($('kitView'),draft,t),sprite,arrow,clean,show,setup,kit:()=>clean(draft,run?.weapons),colors,names};
})();
