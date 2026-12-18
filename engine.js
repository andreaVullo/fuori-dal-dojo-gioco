// Kumite dei Cento • simulazione a passo fisso, separata da rendering, suoni e input.
(() => {
  'use strict';
  const levels=['Valle dei ciliegi','Tetti del crepuscolo','Sentiero di bambù','Cascate di giada','Porto delle lanterne','Baia degli spiriti','Monte di neve','Passo del gelo','Fiume di cenere','Castello di ossidiana'];
  const names={maschera:'Kabuki',kitsune:'Kitsune',tengu:'Tengu',tora:'Tora',oni:'Oni'};
  const guardians=[
    ['ONI SAKURA','Vortice di petali','#ff78b5'],
    ['ONI DI GIADA','Lance di bambù','#7aff7b'],
    ['ONI DEL MARE','Doppia marea','#38d8fa'],
    ['ONI DEL GELO','Pioggia di ghiaccio','#b0eaff'],
    ['ONI DI CENERE','Colonne di fuoco','#ff642e']
  ];
  const relics={
    fist:['Pugno di ferro','+20% ai danni di pugni e calci.'],
    wing:['Ali della gru','Un salto in aria in più.'],
    lotus:['Fiore di loto','Recuperi 5 PV a ogni vittoria.'],
    fang:['Zanna di tigre','Ogni terzo colpo in combo fa il doppio dei danni.'],
    hourglass:['Clessidra','Gli oggetti a tempo durano il 50% in più.'],
    lightning:['Fulmine','Lo scatto danneggia chi attraversi.'],
    lucky:['Gatto dorato','Le monete valgono doppio.'],
    boots:['Passo del vento','Scatto più frequente e corsa più rapida.'],
    shield:['Armatura','Subisci il 18% di danni in meno.'],
    ki:['Cuore azzurro','Onda Ki a 35 MP e Onda del drago a 75 MP.'],
    heart:['Vigore','Aumenti di 25 i PV massimi e recuperi 25 PV.'],
    magnet:['Pietra lunare','Attiri le monete anche da lontano.']
  };
  const labels={coin:'MONETA',heart:'+25 PV',ki:'+35 KI',shield:'SCUDO',magnet:'MAGNETE',rage:'FURIA'};
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
  const toward=(a,b,s)=>a+clamp(b-a,-s,s);
  const dec=(o,keys,dt)=>{for(const k of keys)o[k]=Math.max(0,(o[k]||0)-dt)};
  const sign=d=>d<0?-1:1;
  const dashCost=10,glideRate=12,glideDelay=.18;
  const py=(p,t)=>p.kind==='moving'?p.y+p.amp*Math.sin(t*p.speed+p.phase):p.y;
  const inventory=()=>({sword:[],bow:[],spear:[]});
  const styles=['sword','bow','spear','hand'];
  function fresh(seed,path='sword') {
    return {seed:seed>>>0,level:1,score:0,coins:0,hp:100,max:100,ki:50,lives:2,scrolls:0,kills:0,bestCombo:0,relics:[],seconds:0,loot:0,training:0,
      master:false,parries:0,charged:0,elites:0,falls:0,hitsTaken:0,
      path:styles.includes(path)?path:'sword',weapons:inventory(),equip:{family:'hand',tier:1,back:null,dogi:0,hair:0,mark:0}};
  }
  // Le armi appartengono alla scalata. Vestiti e acconciatura sono
  // preferenze permanenti, gestite separatamente dal profilo.
  function owned(run,item){
    return !!item&&item.family!=='hand'&&styles.includes(item.family)&&
      Number.isInteger(item.tier)&&item.tier>=1&&item.tier<=10&&
      !!run.weapons?.[item.family]?.includes(item.tier);
  }
  function equip(g,kit,keepInput=false) {
    const {p,run}=g;
    const old=run.equip;
    const next={...old,...kit,back:null};
    if(next.family==='hand'){
      next.tier=1;
      const weapon=owned(run,kit.back)?kit.back:owned(run,old)?old:old?.back;
      if(owned(run,weapon))next.back={family:weapon.family,tier:weapon.tier};
    }else if(!owned(run,next))return false;
    if(next.family!==old?.family||next.tier!==old?.tier){
      p.chain=p.chainTime=0;p.chainText='';p.pendingSheathe=false;
      if(!keepInput){p.wantTime=0;p.inputs=[]}
      if(p.attack?.key!=='wave')p.attack=null;
    }
    run.equip=next;
    return true;
  }
  // La schiena contiene un riferimento all'arma nello zaino. Riporla
  // non trasferisce né consuma l'oggetto e lascia intatto il costume.
  function flushSheathe(g,emit){
    const {p,run}=g;
    if(!p.pendingSheathe||p.attack||g.freeze>0)return;
    p.pendingSheathe=false;
    const current=run.equip;
    const next=current.family==='hand'?current.back:{family:'hand',tier:1};
    if(next&&equip(g,next,true))emit('sheathe',run.equip);
  }
  function sheathe(g,emit=()=>{}){
    const {p,run}=g,current=run.equip;
    if(g.tutorial||!owned(run,current?.family==='hand'?current.back:current))return false;
    p.pendingSheathe=!p.pendingSheathe;
    flushSheathe(g,emit);
    return true;
  }
  function refreshStands({run,w}){
    w.weapons=DojoWorld.weaponStands(w,run);
    for(const item of w.weapons)item.taken=run.weapons[item.family].includes(item.tier);
  }
  function restoreWeapons(g) {
    const {run,w,p}=g;
    run.weapons ||= inventory();
    p.aimUp=false;
    if(!styles.includes(run.path)){
      // Si può riprendere anche una partita con i vecchi tre piedistalli.
      // Il giocatore conserva l'inventario già conquistato e prosegue
      // nella scuola dell'arma impugnata o della più avanzata nello zaino.
      const family=run.equip?.family;
      const found=styles.filter(k=>run.weapons[k]?.length);
      found.sort((a,b)=>Math.max(...run.weapons[b])-Math.max(...run.weapons[a]));
      run.path=family!=='hand'&&styles.includes(family)?family:found[0]||'sword';
    }
    if(!w.weapons){
      // Nel formato precedente la prima moneta occupava il posto del supporto.
      for(const [i,x] of [226,274,322,370].entries()){
        const coin=w.items[i];
        if(coin?.kind==='coin'&&coin.x===x)coin.x=283+i*38;
      }
    }
    refreshStands(g);
    if(!w.weapons.length)p.pendingWeapon=false;
    if(!run.equip||!equip(g,run.equip))equip(g,{family:'hand',tier:1});
    // Nei vecchi salvataggi il karate lasciava l'arma nello zaino.
    // Consenti di estrarla al volo sin dalla prima ripresa.
    if(run.equip.family==='hand'&&!run.equip.back&&run.weapons[run.path]?.length){
      const last={family:run.path,tier:Math.max(...run.weapons[run.path])};
      if(owned(run,last))run.equip.back=last;
    }
  }
  function weaponNear(g){
    const {p,w}=g;
    if(g.tutorial||p.on<0||p.hook||p.ladder||p.attack||p.stun||p.dash)return null;
    const item=w.weapons?.find(o=>!o.taken&&Math.abs(o.x-p.x)<=78&&Math.abs(o.y-p.y)<=4);
    // Anche su mappe precedenti E dà precedenza a una scala o un gancio.
    return item&&!ladderNear(g)&&!hookNear(g)?item:null;
  }
  function stage(run) {
    const w=DojoWorld.generate(run.seed,run.level,run.master,run.path,run.sprint);
    const lv=run.level;
    const player={...w.spawn,vx:0,vy:0,dir:1,on:0,safeX:w.spawn.x,safeY:w.spawn.y,
      dodge:0,dash:0,inv:0,stun:0,air:0,guard:false,attack:null,magnet:0,shield:0,rage:0,combo:0,chain:0,comboTime:0,walk:0,buffer:0,step:0,
      sprint:0,charge:0,lift:0,hook:null,ladder:null,flip:0,flipDir:1,launch:0,burn:0,chainText:'',inputs:[],
      jumpAt:0,glide:0,glideTime:0,crouch:false,aimUp:false,pendingSheathe:false};
    for (const [i,e] of w.enemies.entries()){
      const base=e.boss?162+lv*31:({kitsune:41,tengu:53,tora:59,maschera:45}[e.kind]+lv*4);
      const hp=Math.round(base*(e.elite?1.32:1)*(run.master?1.18:1));
      if(e.boss)e.bossPhase=1;
      Object.assign(e,{id:i,hp,max:hp,dir:-1,origin:e.x,phase:'idle',timer:0,cd:.5,flash:0,vx:0,hits:0,step:0,walk:0});
    }
    window.Masks?.prepare(w,run);
    return {run,w,p:player,t:0,checkpoint:0,sigils:0,defeated:0,projectiles:[],marks:[],state:'play',arena:false,freeze:0,rng:run.seed^Math.imul(lv,0x93a4c111),lastHint:-4};
  }
  function random(g){
    g.rng=(Math.imul(g.rng,1664525)+1013904223)>>>0;
    return g.rng/4294967296;
  }
  function has(g,k){return g.run.relics.includes(k)}
  function waveCost(g){return has(g,'ki')?35:50}
  const waveFull=.75,dragonReady=1.4,dragonAuto=1.95,extraMP=40;
  const dragonFinish=1.62,dragonDuration=1.86;
  function dragonCost(g){return waveCost(g)+extraMP}
  // La simulazione e il disegno condividono la posizione del palmo, la
  // direzione e l'avanzamento del fronte, anche durante un salto.
  function dragonRay(p){
    const a=p.attack;
    if(!a?.dragon)return null;
    const age=a.t-a.impact,angle=a.aim||0;
    const end=clamp((age-dragonFinish)/(dragonDuration-dragonFinish),0,1);
    return {age,angle,end,x:p.x+p.dir*43,y:p.y-(angle?100:73),
      length:Math.min(960,36+age*3320),radius:40+22*end};
  }
  function offers(g) {
    const pool=Object.keys(relics).filter(k=>!has(g,k));
    return Array.from({length:Math.min(3,pool.length)},()=>pool.splice(Math.floor(random(g)*pool.length),1)[0]);
  }
  function shop(g,what) {
    if(g.state!=='shop')return false;
    const r=g.run;
    if(what==='heal' && r.coins>=15 && r.hp<r.max){r.coins-=15;r.hp=Math.min(r.hp+40,r.max)}
    else if(what==='life' && r.coins>=38 && r.lives<5){r.coins-=38;r.lives++}
    else if(what==='reroll' && !g.pick && r.coins>=price(g,what)){
      r.coins-=price(g,what);g.rolls=(g.rolls||0)+1;
      const previous=g.choices;
      g.choices=offers(g);
      if(g.choices.every(k=>previous.includes(k)))g.choices[0]=Object.keys(relics).find(k=>!previous.includes(k)&&!has(g,k));
    }
    else if(what==='train' && r.coins>=price(g,what) && r.training<5){
      r.coins-=price(g,what);r.training++;
    }
    else if(g.choices.includes(what) && !g.pick){
      g.pick=what;r.relics.push(what);
      if(what==='heart'){r.max+=25;r.hp+=25}
    }else return false;
    return true;
  }
  function price(g,k){
    return {heal:15,life:38,reroll:10+20*(g.rolls||0),train:90+40*g.run.training}[k];
  }
  function next(g){
    if(g.state!=='shop'||!g.pick)return;
    const r=g.run;
    r.level++;r.ki=Math.max(50,r.ki);r.hp=Math.min(r.max,r.hp+20);
    return stage(r);
  }
  function nearest(g){
    let target=null;
    for (const e of g.w.enemies) if(e.hp>0 && (!target||Math.abs(e.x-g.p.x)<Math.abs(target.x-g.p.x)))target=e;
    return target||g.w.exit;
  }
  const handHeight=94;
  const hookReach=325;
  function hookNear({p,w},skip=-1){
    let best=null,reach=hookReach;
    for(const [i,h] of (w.hooks||[]).entries()){
      if(i===skip||h.y>p.y-handHeight-10)continue;
      const d=Math.hypot(p.x-h.x,p.y-58-h.y);
      if(d<=reach){reach=d;best=h}
    }
    return best;
  }
  // Vero negli ultimi 50 ms prima di toccare una pedana.
  function touchdown(p,w,t){
    return p.on<0&&!p.drop&&p.vy>80&&w.platforms.some(f=>{
      const dy=py(f,t)-p.y;
      const x=p.x+p.vx*.05;
      return !f.broken&&dy>=0&&dy<=Math.min(30,p.vy*.05+1)&&x>=f.x-7&&x<=f.x+f.w+7;
    });
  }
  function ladderNear({p,w}){
    let best=null,reach=41;
    for(const l of w.ladders||[]){
      const dx=Math.abs(p.x-l.x);
      if(dx<=reach && p.y>l.y+1 && p.y<=l.bottom+15){best=l;reach=dx}
    }
    return best;
  }
  // L'angolo è misurato dalla verticale. L'aggancio conserva la componente
  // tangenziale della velocità e la lunghezza della fune: il giocatore oscilla
  // da dove si è aggrappato. Il rocchetto interviene solo oltre ropeMax.
  const ropeMax=235;
  function attach(p,w,h,move,standing){
    const dx=p.x-h.x,dy=p.y-handHeight-h.y;
    const length=Math.hypot(dx,dy),angle=Math.atan2(dx,dy);
    let tangent=p.vx*Math.cos(angle)-p.vy*Math.sin(angle);
    if(Math.abs(angle)<.2&&Math.abs(tangent)<100)tangent=115*(move||p.dir);
    // Da fermo la presa solleva appena i piedi dalla pedana.
    p.hook={x:h.x,y:h.y,length,angle,omega:tangent/length,index:w.hooks.indexOf(h),
      rest:Math.min(length,ropeMax,standing?Math.max(46,length-18):length)};
  }
  // Distanza minima dei piedi da ciò che sta sotto l'arco: 18 px dal suolo,
  // 42 px sopra le trappole, con un raccordo di 60 px ai lati.
  function clearance(w,x,ground){
    let lift=ground?18:0;
    for(const z of w.hazards||[]){
      const out=Math.max(z.x-25-x,x-(z.x+z.w+25),0);
      if(out<60)lift=Math.max(lift,42-24*out/60);
    }
    return lift;
  }
  function swing(p,w,move,dt){
    const h=p.hook;
    const reel=Math.min(190,(h.length-h.rest)/dt);
    const restoring=-1580*Math.sin(h.angle);
    const drive=move*970*Math.cos(h.angle);
    const acc=(restoring+drive+2*reel*h.omega)/h.length-.31*h.omega;
    h.length=Math.max(h.rest,h.length-reel*dt);
    const limit=Math.min(13,685/h.length);
    h.omega=clamp(h.omega+acc*dt,-limit,limit);
    h.angle+=h.omega*dt;
    if(Math.abs(h.angle)>1.38){
      h.angle=sign(h.angle)*1.38;h.omega*=-.39;
    }
    const sin=Math.sin(h.angle),cos=Math.cos(h.angle);
    const x=h.x+h.length*sin;
    // Accorcia la corda quando l'arco attraversa il suolo solido o una trappola.
    for(const f of w.platforms){
      if(f.kind!=='ground'||x<f.x||x>f.x+f.w)continue;
      const above=f.y-clearance(w,x,true)-handHeight-h.y;
      if(above>0 && above<h.length*cos){
        h.length=above/cos;h.rest=Math.min(h.rest,h.length);
      }
    }
    for(const z of w.hazards||[]){
      if(x<z.x-85||x>z.x+z.w+85)continue;
      const above=z.y-clearance(w,x,false)-handHeight-h.y;
      if(above>0 && above<h.length*cos){
        h.length=above/cos;h.rest=Math.min(h.rest,h.length);
      }
    }
    p.x=h.x+h.length*sin;p.y=h.y+handHeight+h.length*cos;
    p.vx=h.length*h.omega*cos-reel*sin;
    p.vy=-h.length*h.omega*sin-reel*cos;
    if(move||Math.abs(p.vx)>60)p.dir=move||sign(p.vx);
  }
  // Conserva anche le sequenze rapide da sei tasti durante la pausa d'impatto.
  // La guardia svuota la coda e l'onda la sostituisce.
  function remember(p,pressed){
    const queue=p.inputs||=[];
    if(pressed.guard||pressed.down)queue.length=0;
    for(const key of ['wave','kick','punch']){
      if(!pressed[key])continue;
      if(key==='wave')queue.length=0;
      if(queue.length<(p.attack?.family==='hand'?2:5)){
        queue.push({key});
      }
      p.wantTime=Math.max(.24,(p.attack?p.attack.duration-p.attack.t:0)+.16);
      break;
    }
  }
  // Tutte le informazioni necessarie per salvare e riaprire una scalata sono dati serializzabili.
  function tick(g,dt,held,pressed,emit=()=>{}){
    if(g.state!=='play')return;
    // Il tempo per la classifica include le pause d'impatto, mentre
    // il tempo della fisica e dei pericoli rimane fermo in quei frame.
    g.run.seconds+=dt;
    if(pressed.sheathe)sheathe(g,emit);
    if(g.freeze>0){
      g.freeze-=dt;
      if(pressed.jump)g.p.buffer=Math.max(.154,g.p.dash+.06);
      if(pressed.dash||pressed.dashDir){g.p.dashBuffer=.13;g.p.dashTarget=pressed.dashDir||0}
      for(const k of ['climb','up','down','guard'])if(pressed[k])(g.p.queued||={})[k]=true;
      remember(g.p,pressed);
      return;
    }
    const {w,p,run:r}=g;
    if(p.queued){pressed={...p.queued,...pressed};p.queued=null}
    const biome=Math.floor((r.level-1)/2);
    const mastery=r.master?1.16:1;
    g.marks ||= [];
    g.t+=dt;
    const sfx=name=>emit('sound',name);
    const pop=(x,y,text,color='#ffdf62')=>emit('text',{x,y,text,color});
    const vfx=(x,y,kind,dir=1)=>emit('effect',{x,y,kind,dir});
    const toast=(text,icon='')=>emit('toast',{text,icon});
    // La planata usa decimi di MP a 120 Hz. Non perdere uno scatto o
    // un'onda alla soglia esatta per gli arrotondamenti in virgola mobile.
    const ki=amount=>r.ki=Math.round(clamp(r.ki+amount,0,100)*1e6)/1e6;
    const refund=()=>p.attack?.key==='wave'&&!p.attack.started?waveCost(g):0;
    function lowMP(){
      if(g.t<(p.mpWarningUntil||0))return;
      p.mpWarningUntil=g.t+.8;
      pop(p.x,p.y-103,'MP INSUFFICIENTI','#5aefff');
    }
    const heal=amt=>r.hp=Math.min(r.max,r.hp+amt);
    const inside=(x,f,margin=0)=>x>=f.x-margin && x<=f.x+f.w+margin;
    const dist=(x,y)=>Math.hypot(p.x-x,p.y-48-y);
    function interrupt(){
      const reserved=refund();
      if(reserved)ki(reserved);
      p.crouch=false;p.counter=0;
      p.jumpAt=p.glide=p.glideTime=0;
      p.charge=0;p.attack=null;p.chainTime=p.chain=0;p.chainText='';p.inputs=[];
    }
    function respawn(at) {
      Object.assign(p,{...at,vx:0,vy:0,on:-1,inv:1.75,stun:0,dash:0,attack:null,combo:0,chain:0,
        guard:false,buffer:0,air:0,land:0,dir:1,drop:0,safeX:at.x,safeY:at.y,
        charge:0,sprint:0,lift:0,coyote:0,wantTime:0,dashBuffer:0,hook:null,ladder:null,flip:0,launch:0,burn:0});
      p.on=w.platforms.findIndex(f=>f.kind==='ground' && f.y===at.y && inside(at.x,f));
      g.projectiles.length=0;
      g.marks.length=0;
      emit('respawn');
    }
    function parry(source,gain){
      ki(gain);r.parries++;p.counter=.9;
      // Si può continuare a difendersi, ma tenere vivo lo stesso
      // avversario oltre tre parate non moltiplica i punti all'infinito.
      source.counters=(source.counters||0)+1;
      if(source.counters<=3)r.score+=100;
      sfx('parry');
    }
    function hurt(amount,dir,source,fall=false,fire=false) {
      if(!fall && (p.inv>0||p.dash>0||p.shield>0))return;
      if(!fall && source && p.guard && p.dir===-dir){
        if(p.parry>0){
          parry(source,24);vfx(p.x,p.y-55,'perfect',p.dir);
          if(source.hp>0){source.phase='stun';source.timer=.94;source.vx=-dir*240;source.cd=1.1}
          p.inv=.27;g.freeze=.045;return;
        }
        amount=Math.ceil(amount*.19);
        ki(6);sfx('block');vfx(p.x,p.y-56,'guard',p.dir);p.inv=.32;
      } else {
        interrupt();p.guard=false;p.combo=0;p.chain=0;p.lift=0;p.sprint=0;
        p.hook=null;p.ladder=null;p.flip=p.launch=0;
        p.inv=.91;p.stun=.235;
        if(!fall){p.vx=dir*210;p.vy=-135;p.on=-1}
        vfx(p.x,p.y-47,'hurt',dir);sfx(fall?'fall':'hurt');
      }
      if(fire&&!p.guard)p.burn=.77;
      r.hitsTaken++;
      if(fall)r.falls++;
      const damage=Math.ceil(amount*(has(g,'shield')?.82:1)*(fall?1:mastery));
      r.hp=Math.max(0,r.hp-damage);
      pop(p.x,Math.min(420,p.y-103),'−'+damage,'#ff815e');
      if(!r.hp){
        if(r.lives>0){
          r.lives--;r.hp=r.max;
          const point=w.checkpoints[g.checkpoint-1]||w.spawn;
          respawn(point);sfx('check');toast('Riparti dal punto di controllo','heart');
        }else {g.state='lost';sfx('lose')}
      }else if(fall)respawn({x:p.safeX,y:p.safeY});
    }
    function hit(e,amount,dir,heavy=false,technique=null){
      if(!e.hp)return;
      if(e.boss && !g.arena && Math.abs(e.x-p.x)>=575)return;
      if(e.phase==='chant'){vfx(e.x,e.y-65,'parry');sfx('block');return}
      if(e.phase==='guard'&&!heavy && e.dir===-dir){
        sfx('block');vfx(e.x,e.y-56,'parry');pop(e.x,e.y-110,'CALCIO!');
        if(e.elite) {e.phase='wind';e.move='kick';e.timer=e.delay=.26}
        return;
      }
      p.combo++;p.comboTime=1.65;
      r.bestCombo=Math.max(p.combo,r.bestCombo);
      const counter=p.counter>0&&technique;
      if(counter){
        p.counter=0;
        pop(p.x,p.y-115,'CONTRATTACCO','#7affef');
        vfx(p.x,p.y-47,'power',p.dir);
      }
      const n=Math.round(amount*(1+.07*r.training)*(has(g,'fist')?1.2:1)*(p.rage?1.7:1)*(has(g,'fang')&&p.combo%3===0?2:1)*(counter?1.35:1));
      // Anche una super onda con danno critico lascia spazio alla risposta
      // dell'Oni. Ogni fascia di energia ha un attacco e un ritmo propri.
      const threshold=!e.boss?0:Math.ceil(e.max*([0,.65,.30,0][e.bossPhase]));
      const damage=Math.min(n,e.hp-threshold);
      e.hp-=damage;e.flash=.12;
      const dragon=technique?.dragon;
      g.freeze=dragon&&!technique.finalPulse ? .012 : heavy ? .044 : .025;
      // I colpi successivi del fascio non ricaricano da soli un'altra finale.
      if(!dragon)ki(heavy?12:8);
      r.score+=Math.min(p.combo,8)*15;
      vfx(e.x,e.y-(e.boss?75:59),heavy?'heavy':'hit',dir);
      pop(e.x,e.y-(e.boss?140:106),String(damage),heavy?'#ffcd55':'#fff6de');
      e.vx=dir*(e.boss?70:heavy?280:137);
      if(dragon&&!e.boss)e.vx=dir*(technique.finalPulse?475:54);
      const trait=technique?.trait;
      const follow=technique&&(technique.link||technique.pulse<technique.count-1);
      // I colpi di preparazione non devono spingere il bersaglio fuori
      // portata prima dell'ultimo impatto.
      if(trait==='blast'&&technique.pulse===technique.count-1&&(!technique.link||!p.inputs.length))e.vx*=1.62;
      else if(follow&&technique.family!=='hand')e.vx=clamp(e.vx,-74,74);
      else if(follow)e.vx*=.57;
      if(trait&&!technique.rewarded&&!technique.pulse){
        technique.rewarded=true;
        if(trait==='energy')ki(18);
        if(trait==='drain')heal(6);
        if(trait==='shield')p.shield=Math.max(p.shield,1);
        r.score+=75;
      }
      e.hits++;
      if(!e.hp){
        e.phase='ko';e.timer=.46;
        g.defeated++;r.kills++;
        if(e.elite)r.elites++;
        r.score+=e.boss?1500:e.elite?550:250;
        if(e.boss)g.projectiles=g.projectiles.filter(q=>q.owner!==e.id);
        sfx('ko');if(has(g,'lotus'))heal(5);
        if(e.id===0&&!g.tutorial&&(r.level===1||r.sprint)){
          refreshStands(g);
          const item=w.weapons[0];
          if(item&&!item.taken){
            vfx(item.x,item.y-36,'power');
            emit('reveal',{family:item.family,tier:item.tier});
          }
        }
        w.items.push({x:e.x,y:e.y-44,kind:'coin',value:e.boss?8:e.elite?6:2});
        if(!e.boss && random(g)<.15)w.items.push({x:e.x+36,y:e.y-40,kind:'heart'});
        if(g.defeated===10)toast('Portale aperto!','gate');
        else if(e.boss)toast('Segui la freccia verso le maschere rimaste');
      }else if(e.boss && e.hp===threshold){
        // Il cambio di fase fissa i bersagli. Si può uscire dalle zone
        // evidenziate prima del colpo anche senza usare lo scatto.
        const final=++e.bossPhase===3;
        const charge=final?.73:.91;
        e.phase='chant';e.timer=charge;e.vx=0;e.cd=charge+.38;e.step=0;e.follow=null;
        e.dir=sign(p.x-e.x);
        const move=guardians[biome][1];
        toast((final?'FASE III':'FASE II')+' · '+move);sfx('phase');
        vfx(e.x,e.y-60,'phase',e.dir);emit('phase',e.bossPhase);
        const floor=w.platforms[e.platform];
        const target=clamp(p.x,floor.x+90,floor.x+floor.w-90);
        const mark=(x,wait=charge,dir=1)=>{
          if(x<floor.x||x>floor.x+floor.w)return;
          g.marks.push({x,y:e.y,wait,time:wait,dir,final});
        };
        if(biome===0){mark(e.x);if(final)mark(e.x,charge+.48)}
        if(biome===1){
          for(let i=-1;i<=1;i++)mark(target+i*130);
          if(final)for(let i=-2;i<=1;i++)mark(target+i*130+65,charge+.59);
        }
        if(biome===2)for(const d of [-1,1]){
          const x=clamp(target-d*295,floor.x+25,floor.x+floor.w-25);
          mark(x,charge,d);if(final)mark(x,charge+.87,d);
        }
        if(biome===3)for(let i=-2;i<=2;i++)mark(target+i*109,charge+(final?2-Math.abs(i):i+2)*.14);
        if(biome===4)for(let i=-3;i<=3;i++)mark(target+i*93,charge+Math.abs(i%2)*(final?.64:.82));
      }else if(!e.boss || e.hits%6===0 || trait==='stun'){
        e.phase='stun';e.timer=(heavy?.29:.16)*(e.elite?.72:1);e.follow=null;
        if(trait==='stun')e.timer=e.boss?.53:.87;
        if(!dragon||!e.flight)e.y=w.platforms[e.platform].y;
      }
    }
    function collect(item) {
      item.used=true;
      const k=item.kind;
      if(k==='coin'){
        const count=(item.value||1)*(has(g,'lucky')?2:1);
        r.coins+=count;r.score+=10*count;sfx('coin');
      }else if(k==='scroll'){
        g.sigils++;r.scrolls++;r.score+=350;sfx('scroll');ki(20);
        toast('Pergamena '+g.sigils+'/3','scroll');
        if(g.sigils===3){const extra=r.lives<5;if(extra)r.lives++;r.coins+=20;toast('Tris! +20 monete'+(extra?' e una vita':''),'scroll')}
      }else{
        if(k==='heart')heal(25);
        if(k==='ki')ki(35);
        if(['magnet','shield','rage'].includes(k))p[k]=(k==='shield'?9:16)*(has(g,'hourglass')?1.5:1);
        r.score+=65;sfx(k==='heart'?'heal':k==='ki'?'ki':'power');
        pop(item.x,item.y-36,labels[k],'#8affdf');
      }
      vfx(item.x,item.y,'pickup');
    }
    function takeWeapon(item){
      const {family,tier}=item;
      const found=r.weapons[family];
      if(!found.includes(tier))found.push(tier);
      item.taken=true;p.pendingWeapon=false;
      if(r.equip?.family==='hand'&&r.equip.back?.family===family){
        r.equip={...r.equip,back:{family,tier}};
      }else equip(g,{family,tier});
      sfx('power');vfx(item.x,item.y-36,'pickup');emit('weapon',item);
    }
    function open(o){
      o.used=true;r.loot++;
      const chest=o.kind==='chest';
      sfx(chest?'chest':'break');vfx(o.x,o.y-19,'break');
      w.items.push({kind:'coin',value:chest?9:3,x:o.x-16,y:o.y-52});
      const pool=chest?['rage','shield','magnet','heart']:['ki','heart'];
      if(chest||random(g)<.55)w.items.push({kind:pool[Math.floor(random(g)*pool.length)],x:o.x+21,y:o.y-51});
    }
    // Comandi. Un piccolo buffer conserva i salti premuti prima dell'atterraggio.
    const move=Number(!!held.right)-Number(!!held.left);
    const blocking=held.guard||held.down;
    const climbing=held.climb||held.up;
    if(p.climbLock&&!climbing)p.climbLock=false;
    const crouching=()=>!!held.down&&w.platforms[p.on]?.kind==='ground'&&
      !p.guard&&!p.attack&&!p.stun&&!p.dash;
    p.glide=0;
    dec(p,['burn','inv','stun','dash','dodge','magnet','rage','shield','buffer','dashBuffer','coyote','comboTime','land','parry','counter','drop','chainTime','wantTime','lift','launch','gripTime'],dt);
    if(p.flip>0 && (p.flip+=dt/.43)>=1)p.flip=0;
    if(!p.comboTime)p.combo=0;
    if(!p.chainTime){p.chain=0;p.chainText=''}
    if(!held.wave)p.waveLock=false;
    if(pressed.jump)p.buffer=Math.max(.154,p.dash+.06);
    if(pressed.dash||pressed.dashDir){p.dashBuffer=.13;p.dashTarget=pressed.dashDir||0}
    if(!p.wantTime&&p.inputs?.length)p.inputs.length=0;
    remember(p,pressed);
    for(const [index,f] of w.platforms.entries()){
      if(f.bounce>0)f.bounce=Math.max(0,f.bounce-dt);
      if(f.reset>0)f.reset=Math.max(0,f.reset-dt);
      if(!f.travel)continue;
      const x=f.origin+f.travel*Math.sin(g.t*f.speed);
      const dx=x-f.x;
      const dy=py(f,g.t)-py(f,g.t-dt);
      f.x=x;
      if(p.on===index)p.x+=dx;
      for(const id of f.cargo){
        const o=w.items[id];
        if(!o.used){o.x+=dx;o.y+=dy}
      }
    }
    if(p.on>=0){
      const f=w.platforms[p.on];
      if(f.broken>0||!inside(p.x,f,11)){p.on=-1;p.coyote=.105}
      else p.y=py(f,g.t);
    }
    // Durante il rientro dell'ultimo colpo si può già chiudere la
    // guardia. Una combo inserita a mano riparte prima dell'autoattacco.
    const active=p.attack;
    if(active?.family&&active.started&&active.pulse===active.count-1){
      const last=active.impact+active.pulse*active.spacing;
      const progress=(active.t-last)/(active.duration-last);
      if((held.guard&&progress>=.4)||(active.link&&!p.pendingSheathe&&p.inputs.length&&progress>=.73))p.attack=null;
    }
    flushSheathe(g,emit);
    // Non perdere un potenziamento se si attraversa il supporto mentre
    // si sta tirando una freccia o caricando l'onda. Finisci prima la posa.
    if(p.pendingWeapon&&!p.attack&&!p.stun&&!g.tutorial){
      const item=w.weapons?.[0];
      if(item&&!item.taken)takeWeapon(item);
      else p.pendingWeapon=false;
    }
    if(!p.stun&&!p.dash){
      // Prima di lasciare una scala o una fune verifica che lo scatto
      // sia possibile. L'onda annullata rimborsa gli MP prenotati.
      if(p.dashBuffer&&!p.dodge&&r.ki+refund()<dashCost){
        p.dashBuffer=0;lowMP();
      }
      const floor=w.platforms[p.on];
      const attached=p.hook||p.ladder;
      const pickup=pressed.climb&&!p.buffer&&weaponNear(g);
      const handsFree=!p.attack&&!p.inputs.length&&!held.punch&&!held.kick&&!held.wave;
      const grab=pressed.climb||pressed.up&&handsFree;
      // In aria il salto afferra l'anello a portata: su telefono basta ripremere
      // lo stesso tasto. L'anello appena lasciato torna afferrabile col salto
      // solo dopo un appoggio, così il doppio salto dopo il lancio resta libero.
      if(p.on>=0)p.unhook=-1;
      const jumpGrab=pressed.jump&&!p.hook&&!p.ladder&&p.on<0&&!p.coyote&&!p.drop&&!p.dashBuffer&&
        !touchdown(p,w,g.t)&&!ladderNear(g)&&!!hookNear(g,p.unhook??-1);
      // Si può tenere E o Su prima di raggiungere i pioli. I ganci
      // richiedono un nuovo impulso, anche all'uscita in cima alla scala.
      const autoClimb=climbing&&!p.climbLock&&handsFree&&!blocking&&!held.jump&&!p.drop&&!p.dashBuffer;
      if(attached){
        const onRope=!!p.hook;
        // La direzione usata per avvicinarsi alla scala non deve staccare
        // il giocatore se sta ancora salendo in diagonale.
        const dismount=p.ladder&&move&&((!climbing&&!held.down)||(!p.gripTime&&(pressed.left||pressed.right)));
        const release=onRope?(pressed.climb||pressed.down||pressed.guard):pressed.guard;
        if(p.buffer||release||dismount||(p.dashBuffer&&!p.dodge)){
          if(climbing)p.climbLock=true;
          if(p.buffer){
            // Una spinta verso l'alto si somma alla velocità tangenziale
            // già acquisita. Rimane disponibile il salto in aria.
            p.vy=onRope?clamp(p.vy-610,-790,-610):-650;
            p.jumpAt=held.jump?g.t:0;
            p.lift=.16;p.air=0;p.buffer=0;sfx('jump');
          }
          if(onRope){
            p.launch=.34;p.vx=clamp(p.vx,-680,680);p.unhook=p.hook.index;
          }else if(move){
            p.vx=move*277;p.dir=move;
          }
          p.hook=p.ladder=null;
        }
      }else if(pressed.down&&floor&&floor.kind!=='ground'){
        p.drop=.12;p.on=-1;p.y+=5;p.vy=123;p.buffer=0;p.guard=false;p.lift=0;
      }else if(pickup){
        takeWeapon(pickup);
      }else if((grab||autoClimb)&&!p.buffer||jumpGrab){
        const ladder=ladderNear(g);
        const anchor=(grab||jumpGrab)&&!ladder&&hookNear(g,grab?-1:p.unhook??-1);
        if(ladder||anchor){
          const standing=p.on>=0;
          interrupt();p.on=-1;p.guard=false;
          p.air=p.flip=p.lift=p.launch=p.coyote=p.buffer=p.dashBuffer=p.sprint=p.drop=0;
          if(ladder){
            p.ladder={...ladder,index:w.ladders.indexOf(ladder)};
            p.x=ladder.x;p.y=Math.min(p.y,ladder.bottom);p.vx=p.vy=0;
            p.gripTime=.115;p.rung=0;sfx('climb');
          }else{
            attach(p,w,anchor,move,standing);sfx('hook');vfx(anchor.x,anchor.y,'parry',p.dir);
          }
        }
      }
    }
    if(!p.stun&&!p.dash&&!p.hook&&!p.ladder){
      if(move&&(!p.attack||(p.attack.key==='wave'&&!p.attack.started)))p.dir=move;
      p.guard=!!held.guard&&!p.attack;
      if(!p.guard)p.parry=0;
      else if(pressed.guard)p.parry=.19;
      // Negli ultimi 50 ms prima di toccare una pedana, prenota lo
      // stacco da terra anziché consumare il doppio salto per pochi pixel.
      const landing=p.buffer>0&&touchdown(p,w,g.t);
      if(p.buffer>0&&p.dashBuffer>0&&!p.dodge)p.buffer=.226;
      else if(p.buffer>0&&!landing){
        const floor=w.platforms[p.on];
        if(held.down&&floor&&floor.kind!=='ground'){
          p.drop=.145;p.on=-1;p.y+=5;p.buffer=0;p.guard=false;
        }else if(p.on>=0||p.coyote>0||p.air<1+Number(has(g,'wing'))){
          const first=p.on>=0||p.coyote>0;
          p.vy=first?-650:-565;p.lift=first?.2:.15;
          p.jumpAt=held.jump?g.t:0;
          p.on=-1;p.guard=false;p.coyote=p.buffer=0;p.land=0;
          if(!first){p.air++;p.flip=dt/.43;p.flipDir=p.dir}
          sfx(first?'jump':'jump2');vfx(p.x,p.y,'dust');
        }
      }
      if(p.dashBuffer>0 && !p.dodge){
        p.dashBuffer=0;p.dodge=has(g,'boots')?.58:.88;p.dash=.166;
        p.guard=false;interrupt();ki(-dashCost);p.lift=0;p.vy=0;p.dashHits=[];p.flip=p.launch=0;
        p.dir=p.dashTarget||move||p.dir;sfx('dash');vfx(p.x,p.y-43,'dash',p.dir);
      }
      if(!p.guard&&!p.attack&&!p.dash){
        // I salvataggi precedenti conservavano il solo nome del tasto.
        const queued=p.inputs.shift();
        let key=queued?.key||queued||(held.wave&&!p.waveLock?'wave':held.kick?'kick':held.punch?'punch':'');
        if(key==='wave')p.waveLock=true;
        if(key==='wave' && r.ki<waveCost(g)){
          pop(p.x,p.y-100,'KI '+waveCost(g),'#5aefff');key='';p.wantTime=0;
        }
        if(key){
          p.wantTime=0;
          // A distanza ravvicinata la rotazione segue il rivale in
          // portata, ignorando quelli sotto un ponte o sopra la torre.
          let target=null,reach=146;
          for(const e of w.enemies){
            const dx=e.x-p.x,d=Math.abs(dx);
            if(!e.hp||d>=reach||Math.abs(e.y-p.y)>180||move&&dx*p.dir< -18)continue;
            target=e;reach=d;
          }
          if(!move&&target&&reach>4)p.dir=sign(target.x-p.x);
          const wave=key==='wave';
          if(!wave&&window.Tecniche){
            const previous=p.chainTime&&p.chain>0?p.chainText:'';
            const a=p.attack=Tecniche.attack(r.equip,previous,key,p.on<0,target&&p.y-target.y>54);
            p.chainText=a.code;p.chain=a.link?a.code.length:0;
            p.chainTime=a.duration+.39;
            if(a.signature||a.ultimate)sfx('combo');
          }else{
            const heavy=key==='kick'||p.chain===2||wave;
            p.attack={key,t:0,hits:[],heavy,impact:wave?waveFull:heavy?.12:.061,duration:wave?1.05:heavy?.375:.243,
              aim:0};
            if(!wave){p.chain=heavy?0:p.chain+1;p.chainTime=.58}
            else{ki(-waveCost(g));p.chainTime=p.chain=0;p.chainText=''}
          }
          if(p.inputs.length)p.wantTime=p.attack.duration+.13;
          p.land=0;
        }
      }
    }
    const oldY=p.y;
    if(p.hook){
      swing(p,w,move,dt);
    }else if(p.ladder){
      const l=p.ladder,dy=held.down?225:climbing?-218:0;
      p.vy=dy;p.y=clamp(p.y+dy*dt,l.y,l.bottom);
      p.rung+=Math.abs(dy)*dt;
      if(p.rung>=54){sfx('climb');p.rung-=54}
      if((dy<0&&p.y===l.y)||(dy>0&&p.y===l.bottom)){
        p.ladder=null;p.vy=0;
        p.on=w.platforms.findIndex(f=>inside(p.x,f)&&!f.broken&&Math.abs(py(f,g.t)-p.y)<2);
      }
    }else if(p.dash){
      p.vx=p.dir*(730+p.dash*1650+75*p.sprint);
      if(has(g,'lightning'))for(const e of w.enemies){
        if(e.hp && Math.abs(e.x-p.x)<55&&Math.abs(e.y-p.y)<75&&!p.dashHits.includes(e.id)){
          p.dashHits.push(e.id);hit(e,28,p.dir,true);
        }
      }
    }else if(!p.stun){
      // L'accelerazione premia la rincorsa. Si frena più in fretta a
      // terra e si può togliere lo slancio sul ghiaccio con la parata.
      const floor=w.platforms[p.on];
      const ice=floor?.surface==='ice'&&!p.guard;
      const brace=p.guard&&p.on>=0||crouching();
      const running=move && p.vx*move>=260 && !brace && !p.attack;
      const full=p.sprint>=1;
      p.sprint=toward(p.sprint,running?1:0,dt*(running?1.36:4));
      if(!full&&p.sprint>=1){sfx('sprint');vfx(p.x,p.y-26,'sprint',p.dir)}
      const max=(332+103*p.sprint)*(has(g,'boots')?1.13:1);
      const target=move*max*(brace?.32:p.attack&&p.on>=0?.58:1);
      const accel=ice?(!move?1120:2450):floor?(move?4160:5200):move*p.vx<0?3780:move?2910:3360;
      // Lasciando il comando si frena prima, per atterrare sulla pedana
      // vicina. La direzione mantenuta allunga il lancio oltre il vuoto.
      const glide=p.launch && (move?p.vx*move>0:p.launch>.21) && Math.abs(p.vx)>Math.abs(target);
      p.vx=toward(p.vx,target,dt*(glide?163:accel));
      if(floor?.flow&&!p.guard)p.x+=floor.flow*dt;
    }
    // Integrazione e collisioni continue sulle superfici mobili.
    if(!p.hook&&!p.ladder){
      p.x=clamp(p.x+p.vx*dt,27,w.width-25);
      p.walk+=Math.abs(p.vx)*dt*.025;
      if(!held.jump||p.vy>=0)p.lift=0;
      // Serve una pressione continua dal salto. Cadere da un bordo o
      // tenere Su per salire una scala non basta. Un nuovo salto riabilita
      // la planata anche se il primo volo si è interrotto per mancanza di MP.
      if(!held.jump||blocking||p.stun||p.dash||p.attack||p.drop)p.jumpAt=0;
      if(p.jumpAt&&g.t-p.jumpAt>=glideDelay&&p.on<0&&p.vy>0&&!p.flip){
        if(r.ki<glideRate*dt){p.jumpAt=0;lowMP()}
        else{
          ki(-glideRate*dt);
          p.glideTime=(p.glideTime||0)+dt;
          p.glide=Math.min(1,p.glideTime*8);
          p.vy=toward(p.vy,116,dt*(p.vy>116?2900:480));
          if(move)p.vx=toward(p.vx,move*402,dt*480);
        }
      }
      if(!p.glide){
        p.glideTime=0;
        if(!p.dash){
          const dive=held.down&&p.vy>=0&&p.on<0&&!p.drop&&!p.stun&&!held.guard;
          // S comprime la discesa. I primi metri della caduta da una
          // pedana attraversabile conservano la velocità normale.
          if(dive)p.vy=Math.max(300,p.vy);
          p.vy=Math.min(1050,p.vy+dt*(dive?2820:p.lift?1040:p.vy>0?1740:1580));
        }
      }
      p.y+=p.vy*dt;
    }
    const prevOn=p.on;
    p.on=-1;
    for(const [idx,f] of w.platforms.entries()){
      if(f.kind==='crumble'){
        if(f.broken>0)f.broken-=dt;
        if(f.fuse>0 && (f.fuse-=dt)<=0){f.broken=2.4;vfx(f.x+f.w/2,f.y,'break');sfx('break')}
      }
      if(p.hook||p.ladder||!inside(p.x,f,11)||f.broken>0||(p.drop&&f.kind!=='ground'))continue;
      const y=py(f,g.t);
      if((prevOn===idx||oldY<=py(f,g.t-dt)+1.2) && p.y>=y && p.vy>=0){
        p.on=idx;p.y=y;p.vy=0;p.air=0;p.coyote=0;p.flip=p.launch=p.glide=p.glideTime=p.jumpAt=0;
        if(f.surface==='spring'&&prevOn<0&&!blocking&&!p.dash&&!f.reset){
          f.bounce=.26;f.reset=1.1;p.on=-1;p.vy=-790;p.lift=0;p.buffer=0;p.land=0;
          sfx('spring');vfx(p.x,p.y,'spring',p.dir);
          break;
        }
        if(!p.dash&&prevOn<0){p.land=.084;vfx(p.x,p.y,'dust')}
        if(f.kind==='crumble'&&!(f.fuse>0))f.fuse=.69;
        if(f.kind==='ground'&&inside(p.x,f,-28)&&!w.hazards.some(h=>p.x>h.x-48&&p.x<h.x+h.w+48)){
          p.safeX=p.x;p.safeY=p.y;
        }
      }
    }
    if(prevOn>=0 && p.on<0 && !p.drop)p.coyote=Math.max(.12,p.dash+.06);
    p.crouch=crouching();
    // Solo il contatto col piedistallo, mai il semplice caricamento del
    // livello, equipaggia l'arma. Saltandolo si può continuare a mani nude.
    if(!g.tutorial&&p.on===0&&!p.stun){
      const stand=w.weapons?.[0];
      if(stand&&!stand.taken&&Math.abs(stand.x-p.x)<=27&&Math.abs(stand.y-p.y)<=4){
        if(p.attack)p.pendingWeapon=true;
        else takeWeapon(stand);
      }
    }
    if(p.y>580)hurt(16,0,null,true);
    for(const h of w.hazards)if((h.kind==='spikes'||fireOn(g,h))&&p.x>h.x-13&&p.x<h.x+h.w+13&&p.y>h.y-26&&p.y<h.y+25)hurt(14,-p.dir,null,false,h.kind==='fire');
    if(g.state!=='play')return;
    const a=p.attack;
    if(a){
      a.t+=dt;
      if(a.shot&&a.pulse<a.count-1)a.aim=Tecniche.aim(g,a);
      if(a.key==='wave'&&!a.started){
        if(window.Tecniche)a.aim=Tecniche.aim(g,a);
        // Il primo scatto di carica rimane disponibile con 50 MP. Solo
        // chi mantiene il comando oltre la soglia apre la seconda carica.
        if(held.wave&&a.t+1e-6>=waveFull&&r.ki>=extraMP){
          a.impact=dragonAuto;a.duration=dragonAuto+.28;
          a.dragonCharge=clamp((a.t-waveFull+1e-6)/(dragonReady-waveFull),0,1);
          if(!a.ready&&a.dragonCharge>=1){
            a.ready=true;sfx('dragonReady');
            vfx(p.x+p.dir*39,p.y-(a.aim?100:75),'power',p.dir);
          }
        }
        if(!held.wave)a.impact=Math.min(a.impact,Math.max(.115,a.t));
        if(a.t>=.15&&!a.charging){a.charging=true;sfx('charge');vfx(p.x+p.dir*(a.aim?43:32),p.y-(a.aim?100:75),'power',p.dir)}
        p.charge=clamp((a.t-.15)/(waveFull-.15),0,1);
      }
      if(a.t>=a.impact&&!a.started){
        a.started=true;
        if(a.key==='wave'){
          const power=p.charge,charged=power>=.999;
          a.duration=a.t+.28;
          if(charged){r.charged++;vfx(p.x+p.dir*(a.aim?43:47),p.y-(a.aim?100:73),'burst',p.dir)}
          if(a.ready&&r.ki>=extraMP){
            ki(-extraMP);a.dragon=true;a.impact=a.t;a.duration=a.t+dragonDuration;
            a.beat=-1;a.spent=[];p.flip=0;
            sfx('dragon');
          }else{
            const angle=a.aim||0,speed=718+power*228;
            g.projectiles.push({x:p.x+p.dir*43,y:p.y-(angle?100:73),vx:p.dir*speed*Math.cos(angle),
              vy:speed*Math.sin(angle),good:true,ttl:1.08,hits:[],power,charged});
            sfx(charged?'burst':'wave');
          }
          p.charge=0;
        }else if(!a.family)sfx(p.on<0?(a.heavy?'airKick':'airPunch'):a.heavy?'kick':'punch');
      }
      if(a.started&&a.family){
        const pulse=Math.min(a.count-1,Math.floor((a.t-a.impact)/a.spacing));
        if(a.pulse!==pulse){
          a.pulse=pulse;a.hits=[];
          if(a.ultimate&&!pulse)pop(p.x,p.y-132,a.name.toUpperCase(),window.Armeria?.colors?.[a.tier-1]);
          if(a.shot){
            const angles=a.trait==='fan'?[0,-.116,.116,-.232,.232]:[0];
            for(const spread of angles)g.projectiles.push(Tecniche.arrow(g,a,spread));
            sfx('bow');
          }
          else if(a.family==='sword'||a.family==='spear')sfx(a.family);
          else sfx(p.on<0?(a.heavy?'airKick':'airPunch'):a.heavy?'kick':'punch');
          if(a.signature)vfx(p.x+p.dir*39,p.y-55,'power',p.dir);
        }
      }
      const impact=a.impact+(a.pulse>0?a.pulse*a.spacing:0);
      if(a.started&&a.key!=='wave'&&!a.shot&&a.t<=impact+.108){
        const reach=a.reach||(a.heavy?107:82);
        if(a.trait==='cut')for(const q of g.projectiles){
          if(!q.good&&q.ttl>0&&Math.abs(q.x-p.x)<reach&&Math.abs(q.y-p.y+56)<60){
            q.ttl=0;vfx(q.x,q.y,'parry',p.dir);sfx('parry');
          }
        }
        for(const e of w.enemies){
          const dx=(e.x-p.x)*p.dir,dy=e.y-p.y;
          if(e.hp&&dx>=-(a.back||23)&&dx<reach&&dy>-(a.above||41)&&dy<(a.below||58)+(e.boss?34:0)&&!a.hits.includes(e.id)){
            a.hits.push(e.id);hit(e,a.damage||(a.heavy?(p.on<0?37:30):18),dx< -23?-p.dir:p.dir,a.heavy,a);
          }
        }
        for(const o of w.items){
          if(o.used||!['chest','crate'].includes(o.kind))continue;
          const dx=(o.x-p.x)*p.dir;
          if(dx>=-(a.back||23)&&dx<reach&&Math.abs(o.y-p.y)<55)open(o);
        }
      }
      if(a.t>=a.duration){p.attack=null;flushSheathe(g,emit)}
    }
    for(const o of w.items){
      if(o.used || Math.abs(o.x-p.x)>300 || ['crate','chest'].includes(o.kind))continue;
      const d=dist(o.x,o.y);
      if(d<48 || (Math.abs(o.x-p.x)<32&&Math.abs(o.y-p.y+45)<62))collect(o);
      else if(o.kind==='coin'&&d<(p.magnet?285:has(g,'magnet')?164:76)){
        o.x=toward(o.x,p.x,dt*550);o.y=toward(o.y,p.y-47,dt*550);
      }
    }
    for(const [i,c] of w.checkpoints.entries())if(i>=g.checkpoint&&p.x>=c.x&&p.x<=c.x+580&&Math.abs(p.y-c.y)<300){
      g.checkpoint=i+1;heal(15);ki(15);sfx('check');
      toast('Punto di controllo '+(i+1)+'/2','flag');emit('checkpoint');
    }
    // L'Oni apre lo scontro con colpi singoli, poi usa le tecniche
    // dell'arena e conclude con una concatenazione a distanza variabile.
    const oni=w.enemies[9];
    const arena=!!oni.hp && Math.abs(oni.x-p.x)<575 && p.y>oni.y-300;
    if(arena!==g.arena){g.arena=arena;emit('boss',arena)}
    for(const e of w.enemies){
      dec(e,['cd','timer','flash'],dt);
      if(!e.hp)continue;
      if(e.weapon){
        Masks.step(g,e,dt,{hurt,sfx,vfx,toast});
        if(r.level===1&&!g.run.sprint&&Math.abs(e.x-p.x)<405&&Math.abs(e.y-p.y)<165){
          const seen=g.run.seen||(g.run.seen=[]);
          if(!seen.includes(e.weapon)&&g.t-g.lastHint>3){
            seen.push(e.weapon);g.lastHint=g.t;toast(Masks.hints[e.weapon]);
          }
        }
        continue;
      }
      const floor=w.platforms[e.platform];
      const dx=p.x-e.x, ad=Math.abs(dx), closeY=Math.abs(p.y-e.y)<74;
      const angry=e.bossPhase>=2;
      const final=e.bossPhase===3;
      const ranged=e.kind==='kitsune';
      const leaper=e.kind==='tora'||e.kind==='maschera';
      const speedMod=mastery*(e.elite?1.18:1);
      if(ad>810||(!e.boss&&p.y<floor.y-220)){e.phase='idle';e.vx=0;e.y=floor.y;e.follow=null;continue}
      const step=speed=>{
        const old=e.x;
        e.x=clamp(e.x+speed*dt,floor.x+40,floor.x+floor.w-40);
        e.walk+=Math.abs(e.x-old)*.026;
      };
      step(e.vx);e.vx=toward(e.vx,0,dt*1020);
      if(e.phase==='rest' && e.elite && ranged && ad<255 && ad>80)step(-e.dir*138);
      if(e.phase==='stun'||e.phase==='rest'||e.phase==='guard'||e.phase==='chant'){
        if(!e.timer)e.phase='idle';
        else continue;
      }
      if(e.phase==='wind'){
        if(e.timer>0)continue;
        const shot=e.move==='shot', slam=e.move==='slam',dash=e.move==='rush';
        e.phase='strike';e.timer=dash?.245:.205;e.connected=false;
        if(shot||slam){
          const offsets=slam?[0]:final?[-.41,-.19,0,.19,.41]:angry||e.elite?[-.21,0,.21]:[0];
          for(const k of offsets){
            const dy=slam?0:clamp((p.y-e.y)/Math.max(ad,1),-.62,.62)+k;
            const speed=(slam?342:angry?389:315)*speedMod;
            g.projectiles.push({x:e.x+e.dir*25,y:e.y-(slam?20:61),vx:e.dir*speed,vy:dy*speed,ttl:2.1,slam,owner:e.id});
          }
          if(slam)vfx(e.x,e.y-5,'heavy');
          sfx('wave');
        }else sfx('miss');
      }
      if(e.phase==='strike'){
        if(e.move==='rush'){
          step(e.dir*(angry?772:625)*speedMod);
          if(leaper && e.elite)e.y=floor.y-42*Math.sin(Math.PI*e.timer/.245);
        }
        if(!e.connected && e.move!=='shot'&&e.move!=='slam'&&closeY&&dx*e.dir>=-22&&ad<(e.boss?112:e.move==='kick'?96:77)){
          e.connected=true;hurt(Math.round((e.boss?16:e.elite?13:9)+r.level*.7),e.dir,e);
          if(e.phase==='stun'){e.y=floor.y;e.follow=null;continue}
        }
        if(!e.timer){
          e.y=floor.y;
          if(e.follow && ad<420){
            e.dir=sign(dx);
            e.move=ad>228?'shot':e.follow;
            e.follow=null;e.phase='wind';e.timer=e.delay=.30/mastery;
            sfx('warn');continue;
          }
          e.follow=null;e.phase='rest';e.timer=(angry?.36:e.boss?.53:.61)/speedMod;
          e.cd=e.timer+(e.boss?.02:.19);
        }
        continue;
      }
      e.dir=sign(dx);
      if(ad>(e.boss?540:ranged?474:e.elite?407:358)){
        e.phase='idle';continue;
      }
      const pattern=e.step%4;
      const moveName=e.boss?(ad>218?'shot':final?['rush','slam','kick','shot'][pattern]:['kick','slam','rush','shot'][pattern]):
        ranged&&ad>110?'shot':(e.kind==='tora'||e.elite&&leaper)&&ad>105?'rush':e.kind==='tengu'||pattern%2?'kick':'punch';
      const range={punch:69,kick:83,rush:e.elite?246:216,shot:451,slam:205}[moveName];
      if(ad<=range && (closeY||moveName==='shot')&&!e.cd){
        if(e.kind==='tengu' && e.step%3===0){
          e.phase='guard';e.timer=.69;e.step++;continue;
        }
        e.phase='wind';e.move=moveName;e.step++;
        e.follow=final?(moveName==='rush'?'slam':'rush'):e.elite && leaper && moveName==='punch'?'kick':null;
        e.timer=e.delay=((angry?.39:e.boss?.55:moveName==='shot'?.63:.54)-r.level*.008)/speedMod;
        if(e.boss || moveName==='rush')sfx('warn');
      }else if(ad>55){
        e.phase='walk';
        step(e.dir*(e.boss?151:e.kind==='tora'?178:124)*(1+r.level*.025)*speedMod);
      }else {
        e.phase='idle';
        if(ad<43&&closeY)step(-e.dir*105);
      }
    }
    if(!oni.hp)g.marks.length=0;
    for(const m of g.marks){
      m.time-=dt;
      if(m.time>0)continue;
      if(!m.fired){
        m.fired=true;sfx('wave');
        const shot=(height,vx,vy,ttl)=>g.projectiles.push({x:m.x,y:m.y-height,vx,vy,ttl,owner:oni.id,element:biome});
        if(biome===0)for(let i=0;i<9;i++){
          const speed=m.final?313:252;
          shot(65,speed*Math.cos(i*Math.PI/8),-speed*Math.sin(i*Math.PI/8),1.85);
        }
        if(biome===2)shot(28,m.dir*338,0,2.4);
        if(biome===3)shot(351,0,530,.69);
        if(biome===1||biome===4)vfx(m.x,m.y-6,'heavy');
      }
      if((biome===1||biome===4)&&!m.hit && Math.abs(p.x-m.x)<38 && p.y>m.y-(biome===1?101:144) && p.y<m.y+16){
        m.hit=true;hurt(12+r.level,sign(p.x-m.x),null,false,biome===4);
      }
    }
    if(g.marks.length)g.marks=g.marks.filter(m=>m.time>((biome===1||biome===4)?-.34:0));
    // Fronte continuo contro i proiettili, sei impulsi e una scarica finale
    // contro i corpi. Una sola attivazione non può saltare le fasi dell'Oni.
    const ray=dragonRay(p);
    if(ray){
      const a=p.attack,cs=Math.cos(ray.angle),sn=Math.sin(ray.angle);
      const touches=(x,y,radius)=>{
        const dx=(x-ray.x)*p.dir,dy=y-ray.y,along=dx*cs+dy*sn;
        return dx>=-50 && along>=-46 && along<=ray.length+radius &&
          Math.abs(dy*cs-dx*sn)<ray.radius+radius;
      };
      for(const q of g.projectiles)if(!q.good&&q.ttl>0&&touches(q.x,q.y,13)){
        q.ttl=0;vfx(q.x,q.y,'parry',p.dir);
      }
      const beat=ray.age<.32?0:Math.min(6,1+Math.floor((ray.age-.32)/.26));
      if(beat!==a.beat){
        a.beat=beat;a.hits=[];a.finalPulse=beat===6;
        if(beat)sfx(a.finalPulse?'dragonEnd':'dragonPulse');
        if(a.finalPulse)vfx(ray.x,ray.y,'burst',p.dir);
      }
      for(const e of w.enemies){
        if(!e.hp||a.hits.includes(e.id)||a.spent.includes(e.id)||e.phase==='chant')continue;
        if(!touches(e.x,e.y-(e.boss?73:55),e.boss?52:38))continue;
        const phase=e.bossPhase;
        hit(e,a.finalPulse?70:24,p.dir,true,a);a.hits.push(e.id);
        if(e.bossPhase!==phase)a.spent.push(e.id);
        if(a.finalPulse)vfx(e.x,e.y-56,'burst',p.dir);
      }
      for(const o of w.items)if(!o.used&&(o.kind==='crate'||o.kind==='chest')&&touches(o.x,o.y-25,24))open(o);
    }
    for(const q of g.projectiles){
      if(q.ttl<=0 || (!oni.hp&&q.owner===oni.id)){q.ttl=0;continue}
      const lastY=q.y;
      if(q.gravity)q.vy+=q.gravity*dt;
      q.x+=q.vx*dt;q.y+=(q.vy||0)*dt;q.ttl-=dt;
      if(q.playerArrow){
        for(const f of w.platforms){
          if(!inside(q.x,f)||f.broken>0)continue;
          const y=py(f,g.t);
          if((lastY<=y&&q.y>=y)||(f.kind==='ground'&&q.y>y)){q.ttl=0;break}
        }
        if(!q.ttl)continue;
        for(const o of w.items){
          if(o.used||!['crate','chest'].includes(o.kind))continue;
          if(Math.abs(o.x-q.x)<28&&Math.abs(q.y-o.y+25)<31)open(o);
        }
        for(const e of w.enemies){
          if(!e.hp||q.hits.includes(e.id))continue;
          // Anche un nemico tra il corpo e la punta della freccia viene
          // raggiunto nel fotogramma del rilascio, mai alle spalle.
          const close=q.launch!=null&&(e.x-q.launch)*(e.x-q.x)<=0;
          if(!close&&Math.abs(q.x-e.x)>(e.boss?45:33))continue;
          if(q.y<e.y-(e.boss?137:100)||q.y>e.y+4)continue;
          q.hits.push(e.id);hit(e,q.damage,sign(q.vx),q.heavy,q);
          if(!q.pierce){q.ttl=0;break}
        }
        q.launch=null;
      }else if(q.good){
        const power=q.power||0;
        if(q.charged)for(const other of g.projectiles){
          if(!other.good && other.ttl>0 && Math.hypot(q.x-other.x,q.y-other.y)<57){
            other.ttl=0;vfx(other.x,other.y,'parry',sign(q.vx));
          }
        }
        for(const e of w.enemies)if(e.hp&&!q.hits.includes(e.id)&&Math.abs(e.x-q.x)<55+power*26&&Math.abs(q.y-e.y+58)<72+power*27){
          hit(e,48+power*41+(q.charged?12:0),sign(q.vx),true);q.hits.push(e.id);
        }
        for(const o of w.items)if(!o.used && (o.kind==='crate'||o.kind==='chest')&&Math.abs(o.x-q.x)<40&&Math.abs(o.y-25-q.y)<52)open(o);
      }else if(Math.abs(q.x-p.x)<31&&q.y>p.y-(p.crouch?44:95)&&q.y<p.y+6){
        const source=w.enemies[q.owner];
        if(!source.boss&&p.y<source.y-220)continue;
        if(q.vx && p.guard&&p.parry>0&&p.dir===-sign(q.vx)){
          q.vx*=-1;q.vy=0;q.gravity=0;q.ttl=1.5;q.good=true;q.hits=[];
          parry(source,15);vfx(p.x,p.y-55,'perfect',p.dir);
        }else {q.ttl=0;hurt(q.damage||(q.slam?19:Math.ceil(11+r.level*.5)),sign(q.vx),q.vx?source:null,false,source.boss&&biome===4)}
      }
    }
    g.projectiles=g.projectiles.filter(q=>q.ttl>0);
    if(g.state!=='play')return;
    if(Math.abs(p.x-w.exit.x)<65&&Math.abs(p.y-w.exit.y)<91){
      if(g.defeated===10){
        r.score+=1000+r.hp*5;
        g.state=r.level===10?'won':'shop';
        g.choices=offers(g);g.pick=null;sfx('win');
      }else if(g.t-g.lastHint>3){g.lastHint=g.t;toast('Restano '+(10-g.defeated)+' maschere. Segui la freccia.')}
    }
  }
  function fireOn(g,h){return (g.t+h.x*.1)%2.55<1.38}
  window.Kumite={levels,names,relics,labels,guardians,fresh,stage,shop,price,next,tick,nearest,py,fireOn,waveCost,dragonCost,dragonRay,dashCost,glideRate,hookNear,ladderNear,hookReach,weaponNear,equip,sheathe,restoreWeapons};
})();
