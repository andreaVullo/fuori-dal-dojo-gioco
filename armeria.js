(() => {
  'use strict';
  const tiers=[0,1,2,3,4,5,6,7,9,11];
  const names={
    hand:['Mani nude'],
    sword:['Bokken','Lama d’autunno','Zanna di volpe','Mezzaluna','Vetro del mare','Fendente solare','Spina di giada','Artiglio del tuono','Coda di fenice','Drago dell’alba'],
    bow:['Arco di frassino','Corno rosso','Due serpenti','Arco delle maree','Rami di ghiaccio','Ala del sole','Cervo del bosco','Occhio del tifone','Corvo di fuoco','Ali celesti'],
    spear:['Asta di quercia','Punta del tramonto','Piuma d’ambra','Uncino del porto','Tridente dei ghiacci','Falce del deserto','Vite del tempio','Fulmine viola','Loto di sangue','Guardiana del cielo']
  };
  const colors=['#ffc589','#ff7a47','#ff9b23','#5fafff','#3cfdff','#ffe354','#86ff57','#cf72ff','#ff3b64','#ffdc5d'];
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  function clean(raw,maxGrade){
    const kit={family:'hand',tier:1,hair:0,dogi:0,mark:0};
    if(raw&&Object.prototype.hasOwnProperty.call(names,raw.family)){
      kit.family=raw.family;
      if(kit.family!=='hand')kit.tier=clamp(raw.tier|0,1,tiers.filter(n=>n<=maxGrade).length);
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
  function sprite(c,im,family,tier,time,draw=0){
    const row=['sword','bow','spear'].indexOf(family);
    if(row===-1||!im?.naturalWidth)return;
    const i=tier-1,t=still.matches?.32:time;
    const L=row===1?36+i*2.7:row===2?78+i*3.9:51+i*3;
    const tint=colors[i],dy=[0,-1,-5,-9,-3,-9,-15,-5,-11,-16][i];
    c.save();
    if(row===1){
      const x=-(13+i*1.1)*.8;
      for(const d of [-1,1]){
        line(c,x,L*d,x-36*draw,0,'#1b102d',2.1);
        line(c,x,L*d,x-36*draw,0,'#fffed6',.88);
      }
      if(draw>.04){c.save();c.translate(x-36*draw+39,0);arrow(c,{tier},true);c.restore()}
    }
    if(tier>=3){
      c.shadowColor=tint;c.shadowBlur=3+i*1.18+Math.cos(t*7)*2;
    }
    c.drawImage(im,i*200,row*156,200,156,-60,-78,200,156);
    c.shadowBlur=0;
    if(tier>=4){
      c.globalCompositeOperation='lighter';
      for(let j=0;j<tier-1;j++){
        const s=(t*.86+j*.618)%1;
        const x=row===1?-17*s:s*L,y=row===1?(j%2?-1:1)*s*L:row===2?0:s*s*dy;
        c.globalAlpha=.78*Math.sin(s*Math.PI);
        const dir=j%2?1:-1;
        if(j%3===0)gleam(c,x,y,1.1+i*.36,'#fff6bf');
        else line(c,x,y,x-5,y+dir*i*1.35,tint,1.45);
      }
      if(tier>=7){
        c.globalAlpha=.62+.24*Math.cos(t*6);
        for(let side of [-1,1]){
          const x=row===1?-16:L-7,y=row===1?L*side:row===0?dy+4:0;
          gleam(c,x,y,5+Math.cos(t*10)*1.8,tint);
          if(tier>=9)for(let k=0;k<6;k++){
            const z=(t*1.85+k*.182)%1;
            line(c,x-z*36,y+side*(4+Math.sin(k*5+t*13)*4),x-z*36-5,y+side*(12-z*5),k%2?tint:'#ffebad',1.25);
          }
        }
      }
    }
    c.restore();
  }
  function arrow(c,q,nocked=false){
    const col=colors[q.tier-1];
    if(!nocked){
      line(c,-80,0,-8,0,col+'66',q.finisher?8:4);line(c,-63,0,0,0,col,2);
      if(q.finisher)for(const d of [-1,1])line(c,-44,d*8,0,d*2,'#fff9ce',1.75);
    }
    line(c,-41,0,7,0,'#160d21',4);line(c,-41,0,7,0,'#ffdea3',2);
    for(const d of [-1,1]){
      line(c,-42,5*d,-31,0,col,4);
      line(c,-3,5*d,9,0,'#190d29',5);line(c,-3,5*d,9,0,d===1?col:'#fff',3);
    }
  }
  // Calibrazione perno dell'arma su ciascuna mano del protagonista.
  const hand={protagonista:[[17,-73],[44,-73],[13,-79],[16,-84],[38,-58],[18,-79]],
    corsa:[[35,-66],[24,-66],[40,-74],[24,-102],[32,-68],[36,-37]]};
  function grip(c,im,equip,name,pose,time,a,dir=1){
    const family=equip?.family;
    if(!family||family==='hand'||!hand[name]||pose===4||a?.key==='wave')return;
    c.save();
    const [x,y]=hand[name][pose],bow=family==='bow',sword=family==='sword';
    const thrust=a&&pose===1;
    let angle=bow?-.09:sword?-.78:-.34,draw=0;
    if(thrust){
      const dt=a.t-a.impact-Math.max(0,a.pulse)*a.spacing;
      if(bow){angle=0;draw=dt<0?clamp(1+dt/.18,.1,1):Math.max(0,1-dt*42)}
      else{
        const sweep=a.pose==='sweep',turn=a.pose==='spin',up=a.pose==='upper';
        const motion=clamp(dt/(turn?.095:.12),-.82,1);
        angle=a.pose==='lunge'?-.01:up?-.58-motion:sweep?.28+motion*.84:turn?.14+motion*1.68:.15+motion*.75;
        const L=sword?51+(equip.tier-1)*3:78+(equip.tier-1)*3.9;
        const goal=clamp(a.reach-42,L*.83,L*1.61);
        c.translate(x,y);c.rotate(angle);
        const edge=colors[equip.tier-1];
        const factor=1-Math.min(1,Math.abs(dt)/.152);
        if(factor>0){
          c.save();c.globalAlpha*=factor;
          const sign=up?-1:1;
          const span=a.pose==='lunge'?7:(turn?48:26)*sign;
          for(let j=0;j<3;j++){
            c.fillStyle=[edge+'75',edge,'#fffcd7'][j];
            c.beginPath();c.moveTo(goal+6,0);
            c.quadraticCurveTo(goal-5,-span*(1.9-j*.42),12,-span*(2-j*.68));
            c.quadraticCurveTo(goal-7,-span*(1.18-j*.4),goal-7,1);
            c.fill();
          }
          c.restore();
        }
        c.scale(goal/L,1);angle=0;
      }
    }
    if(!thrust||bow){c.translate(x,y);c.rotate(angle)}
    sprite(c,im,family,equip.tier,time,draw);
    // Le dita chiudono il pugno sull'impugnatura.
    c.fillStyle='#37142a';c.fillRect(-3,-4,7,8);c.fillStyle='#d87548';c.fillRect(-2,-3,5,6);
    c.fillStyle='#ffcf91';c.fillRect(-2,-3,5,3);
    c.restore();
  }
  function preview(canvas,equip,t){
    const c=canvas.getContext('2d'),im=Scene.images;
    c.clearRect(0,0,520,432);c.imageSmoothingEnabled=false;
    const base=Vesti.sheet('protagonista',Obi.sheet('protagonista',im.protagonista),equip);
    const scale=equip.family==='spear'?2.54:equip.family==='hand'?3.26:2.79;
    c.save();c.translate(equip.family==='hand'?260:equip.family==='spear'?157:188,381+(still.matches?0:Math.sin(t*4)*3));
    c.scale(scale,scale);
    c.drawImage(base,0,0,512,512,-48.5,-100,103.5,103.5);
    grip(c,im.armi,equip,'protagonista',0,t);
    c.restore();
  }
  let draft,limit;
  function show(equip,grade){draft={...equip};limit=grade;refresh()}
  const $=id=>document.getElementById(id);
  function refresh(){
    const {family,tier}=draft;
    const profile=Tecniche.describe(family,tier),need=tiers[tier-1],locked=need>limit;
    const hand=family==='hand';
    $('kitName').textContent=names[family][tier-1];
    $('kitTier').textContent=hand?'KARATE':('GRADO '+tier+' / 10');
    $('kitStats').textContent='Danno '+profile.damage+'  ·  Velocità '+profile.speed+'%';
    $('kitUnlock').textContent=locked?'Richiede '+Dojo.full(need):'Disponibile · '+Dojo.full(limit);
    $('kitUnlock').classList.toggle('locked',locked);
    $('kitCombo').textContent=profile.signature.split('').join(' › ');
    $('kitEffect').textContent=profile.effect;
    for(const key of ['hair','dogi','mark'])$(key+'Text').textContent=Vesti[key][draft[key]];
    for(const el of document.querySelectorAll('[data-family]'))el.setAttribute('aria-pressed',el.dataset.family===family);
    $('kitPrev').disabled=$('kitNext').disabled=hand;
    $('applyKit').disabled=locked;
    $('applyKit').textContent=locked?'BLOCCATA':'EQUIPAGGIA';
    $('kitFigure').style.setProperty('--tone',hand?'#ffc078':colors[tier-1]);
    Dojo.belt($('kitBelt'),locked?need:limit);
    preview($('kitView'),draft,0);
  }
  function setup(){
    for(const el of document.querySelectorAll('[data-family]'))el.onclick=()=>{
      draft.family=el.dataset.family;if(draft.family==='hand')draft.tier=1;
      DojoAudio.sfx('select');refresh();
    };
    for(const el of document.querySelectorAll('[data-field]'))el.onclick=()=>{
      const k=el.dataset.field,n=k==='tier'?10:Vesti[k].length,base=k==='tier'?1:0;
      draft[k]=(draft[k]-base+n+Number(el.dataset.delta))%n+base;
      DojoAudio.sfx('select');refresh();
    };
  }
  window.Armeria={preview:t=>preview($('kitView'),draft,t),grip,arrow,clean,show,setup,kit:()=>clean(draft,limit),colors,tiers};
})();
