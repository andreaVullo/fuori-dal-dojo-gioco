// Sei spiriti del teatro incantato. Ogni schieramento dipende dalla mappa,
// senza consumare il generatore usato dal negozio e dai forzieri.
(() => {
  'use strict';
  const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
  const types=['axe','spear','flail','star','bow','wing'];
  const projectiles={
    axe:{speed:316,gravity:694,damage:13,range:398,wind:.69},
    star:{speed:352,gravity:0,damage:8,range:380,wind:.45},
    bow:{speed:492,gravity:0,damage:11,range:451,wind:.74}
  };
  function prepare(w,run){
    const level=run.level;
    let seed=(run.seed^(run.master?0xcad3e002:0x15b81711))>>>0;
    const roll=n=>{
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return Math.floor(n*seed/4294967296);
    };
    const order=types.slice();
    for(let i=order.length-1;i>0;i--){
      const j=roll(i+1);
      [order[i],order[j]]=[order[j],order[i]];
    }
    // Le prime due tappe presentano tutte le specialità. Se disponibile,
    // la maschera del Tengu prende le ali senza cambiare tipo o statistiche.
    const count=run.master||level>2?6:5;
    const group=Array.from({length:count},(_,i)=>order[(i+5*(level-1))%6]);
    const positions=Array.from({length:count},(_,i)=>{
      const a=Math.floor(8*i/count),b=Math.floor(8*(i+1)/count);
      return 1+a+roll(b-a);
    });
    const wing=group.indexOf('wing');
    if(wing>=0){
      const bird=positions.findIndex(i=>w.enemies[i].kind==='tengu');
      if(bird>=0)[group[wing],group[bird]]=[group[bird],group[wing]];
      else{
        const birdIndex=w.enemies.findIndex((e,i)=>i>0&&i<9&&e.kind==='tengu');
        if(birdIndex>0)positions[wing]=birdIndex;
      }
    }
    for(let i=0;i<count;i++){
      const e=w.enemies[positions[i]];
      if(!e.boss)Object.assign(e,{weapon:group[i],flight:0,progress:0,reach:0,aim:0});
    }
  }

  // Centro della mazza in coordinate mondo. L'animazione e la collisione
  // usano la stessa traiettoria, incluso il tratto alto del colpo.
  function flail(e,angle,length){
    e.ballX=e.x+e.dir*(24+length*Math.cos(angle));
    e.ballY=e.y-59+length*Math.sin(angle);
  }
  function step(g,e,dt,{hurt,sfx,vfx}){
    const {w,p,run}=g,f=w.platforms[e.platform];
    const kind=e.weapon,shot=projectiles[kind],wing=kind==='wing';
    const left=f.x+40,right=f.x+f.w-40;
    const rate=(e.elite?1.12:1)*(run.master?1.13:1);
    const damage=base=>Math.round(base+run.level*.56+(e.elite?2:0));
    function move(delta){
      const old=e.x;
      e.x=clamp(old+delta,left,right);
      e.walk+=Math.abs(e.x-old)*.026;
    }
    function altitude(h){
      e.flight=Math.max(0,h);e.y=f.y-e.flight;
    }
    function rest(time){
      e.phase='rest';e.timer=time/rate;e.cd=e.timer+.14;
      altitude(0);e.progress=0;e.reach=0;
    }
    function wind(move,time,reach){
      e.phase='wind';e.move=move;e.step++;
      e.timer=e.delay=time/rate;e.progress=0;e.reach=reach;
      e.connected=false;e.fromX=e.x;e.fromY=e.y;
      e.targetX=clamp(p.x,left,right);
      if(move!=='kick')sfx('warn');
    }
    move(e.vx*dt);
    e.vx=Math.sign(e.vx)*Math.max(0,Math.abs(e.vx)-dt*1020);
    if(kind==='flail')flail(e,.83+Math.sin(g.t*4)*.14,46);
    if(e.phase==='stun'||e.phase==='rest'){
      altitude(0);e.takeoff=0;
      if(e.timer>0)return;
      e.phase='idle';
    }
    const dx=p.x-e.x,ad=Math.abs(dx),above=f.y-p.y;
    // Nessun attacco dalle stanze lontane o mentre si è sulla via fra le nuvole.
    if(ad>630||above>220){
      e.phase='idle';e.vx=0;e.takeoff=0;
      altitude(e.flight-460*dt);
      return;
    }
    if(e.phase==='wind'){
      e.progress=1-e.timer/e.delay;
      if(e.move==='sweep')flail(e,.83-2.95*e.progress,46+62*e.progress);
      if(e.move==='dive')altitude(f.y-e.fromY+Math.sin(e.progress*Math.PI)*8);
      if(e.timer>0)return;
      e.phase='strike';e.progress=0;
      e.timer=e.delay=({lunge:.275,sweep:.345,dive:.43,shot:.18,kick:.185})[e.move]/rate;
      if(e.move==='shot'){
        // Il tiro rimane ancorato alla mira mostrata durante il caricamento.
        const offsets=kind!=='star'?[0]:e.elite||run.master?[-.19,0,.19]:[-.12,.025];
        for(const offset of offsets){
          const vx=e.dir*shot.speed*rate;
          g.projectiles.push({weapon:kind,owner:e.id,damage:damage(shot.damage),
            x:e.x+e.dir*29,y:e.y-64,vx,vy:Math.abs(vx)*(Math.tan(e.aim)+offset),
            gravity:shot.gravity,ttl:kind==='axe'?e.airtime+.3:1.55});
        }
        sfx(kind==='axe'?'airKick':kind==='bow'?'hook':'miss');
      }else sfx(e.move==='dive'?'airKick':'miss');
    }
    if(e.phase==='strike'){
      const u=e.progress=1-e.timer/e.delay;
      let touches=false,base=9;
      if(e.move==='lunge'){
        const advance=Math.sin(Math.min(1,u*2.35)*Math.PI*.5);
        move(e.fromX+(e.targetX-e.fromX)*advance-e.x);
        e.reach=64+72*Math.sin(Math.PI*Math.min(1,u*1.12));
        const d=(p.x-e.x)*e.dir;
        touches=u>.1&&u<.79&&d>=0&&d<=e.reach&&Math.abs(p.y-e.y)<61;
        base=12;
      }else if(e.move==='sweep'){
        flail(e,-2.12+2.55*u,108);
        touches=Math.abs(p.x-e.ballX)<40 && Math.abs(p.y-44-e.ballY)<57;
        base=15;
      }else if(e.move==='dive'){
        move(e.fromX+(e.targetX-e.fromX)*u-e.x);
        altitude((f.y-e.fromY)*(1-u*u));
        const d=(p.x-e.x)*e.dir;
        touches=u>.38 && d>=-22 && d<70 && Math.abs(p.y-e.y)<65;
        base=12;
      }else if(e.move==='kick'){
        touches=dx*e.dir>=-13 && ad<91 && Math.abs(p.y-e.y)<65;
      }
      if(touches&&!e.connected){
        e.connected=true;hurt(damage(base),e.dir,e);
        if(e.phase==='stun'){altitude(0);return}
      }
      if(!e.timer){
        if(e.move==='dive'){vfx(e.x,f.y,'dust',e.dir);sfx('jump')}
        rest(({shot:.85,lunge:.76,sweep:.9,dive:1.12,kick:.59})[e.move]);
      }
      return;
    }
    e.dir=dx<0?-1:1;
    if(wing){
      if(ad>393||e.cd>0){
        altitude(e.flight-450*dt);e.phase='idle';e.takeoff=0;
        return;
      }
      // Decollo, breve volo di avvicinamento, puntamento, picchiata.
      // La lunga sosta a terra rende possibile batterlo anche a pugni.
      e.phase='walk';
      e.takeoff=Math.min(1,(e.takeoff||0)+dt*rate*1.86);
      const rise=Math.sin(e.takeoff*Math.PI*.5);
      altitude(rise*(128+6*Math.sin(g.t*8)));
      if(ad>213)move(e.dir*dt*136*rate);
      if(e.takeoff>=1){
        wind('dive',.52,ad);
        e.targetX=clamp(p.x-e.dir*24,left,right);
        e.takeoff=0;
      }
      return;
    }
    if(ad>(shot?shot.range+40:409)){e.phase='idle';return}
    if(!e.cd){
      if(ad<(kind==='flail'?91:76)&&Math.abs(above)<66){wind('kick',.47,90);return}
      if(shot&&ad<=shot.range&&ad>=76){
        wind('shot',shot.wind,ad);
        const speed=shot.speed*rate;
        e.airtime=(ad-29)/speed;
        e.aim=Math.atan(clamp((p.y-e.y+16-.5*shot.gravity*e.airtime**2)/(ad-29),-1.6,.65));
        return;
      }
      if(kind==='spear'&&ad<=221&&Math.abs(above)<81){
        wind('lunge',.6,221);
        e.targetX=clamp(e.x+e.dir*Math.min(92,Math.max(0,ad-71)),left,right);
        return;
      }
      if(kind==='flail'&&ad<=167&&above<151&&above>-74){
        wind('sweep',.63,157);return;
      }
    }
    if(ad>(shot?shot.range*.8:73)){
      e.phase='walk';move(e.dir*(104+run.level*2.3)*rate*dt);
    }else if(shot&&ad<147&&e.cd>0){
      e.phase='walk';move(-e.dir*95*dt);
    }else e.phase='idle';
  }
  const hints={
    axe:'Ascia in volo · Scatta sotto la traiettoria',
    star:'Shuriken · Tieni la guardia per la raffica',
    bow:'Kitsune · Para all’ultimo per rinviare la freccia',
    wing:'Tengu · Evita la picchiata, colpisci quando atterra',
    flail:'Mazza snodata · Arretra e aspetta la fine del colpo',
    spear:'Lancia · Salta l’affondo e contrattacca'
  };
  window.Masks={prepare,step,hints};
})();
