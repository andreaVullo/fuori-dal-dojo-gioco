// Costruisce un livello a partire da mappa, numero e modalità. Lo stato della partita
// (nemici sconfitti, forzieri aperti ecc.) rimane a carico del motore.
(() => {
  'use strict';

  function dice(seed, level) {
    let n = (seed ^ Math.imul(level, 0x9e3779b9)) >>> 0;
    function roll() {
      n = (n + 0x6d2b79f5) >>> 0;
      let v = Math.imul(n ^ n >>> 15, 1 | n);
      v ^= v + Math.imul(v ^ v >>> 7, 61 | v);
      return ((v ^ v >>> 14) >>> 0) / 4294967296;
    }
    function int(a,b) { return a + Math.floor(roll()*(b-a+1)); }
    function shuffle(list) {
      for (let i=list.length-1;i>0;i--) {
        const j=int(0,i);
        [list[i],list[j]]=[list[j],list[i]];
      }
      return list;
    }
    return {int, shuffle, roll};
  }

  // Stima conservativa al di sotto della velocità di corsa base. Ogni
  // salto obbligatorio è reversibile, anche al culmine di un ascensore.
  function maxGap(a,b) {
    const rise=Math.abs(a.y-b.y)+(a.amp||0)+(b.amp||0);
    const airTime=(650+Math.sqrt(650*650-2*1580*rise))/1580;
    return Math.floor(310*airTime)-74;
  }

  // La strada principale offre sempre le tre famiglie prima del secondo
  // tratto. L'ordine varia senza consumare i numeri casuali della mappa.
  function weaponStands(w,{seed,level,master}) {
    const start=w.platforms[0],camp=w.checkpoints[0];
    const families=['sword','bow','spear'];
    const random=dice((seed^0x216c490b)>>>0,level);
    if(level>1||master)random.shuffle(families);
    const points=[
      [221,start.y],
      [start.x+start.w-random.int(111,131),start.y],
      [camp.x+random.int(213,278),camp.y]
    ];
    return points.map(([x,y],i)=>({x,y,family:families[i],tier:level,taken:false}));
  }

  function generate(seed, level, master=false) {
    level=Math.min(10,Math.max(1,level|0));
    const {int,roll,shuffle}=dice((master?seed^0x7e72adc3:seed)>>>0,level);
    const difficulty=level+(master?3:0);
    const biome=Math.floor((level-1)/2);
    const platforms=[], enemies=[], items=[], hazards=[], checkpoints=[];
    const ladders=[], hooks=[], camps=[];
    let firstRoof;
    const roomList=[];
    const add=(kind,x,y)=>items.push({kind,x:Math.round(x),y:Math.round(y)});
    const groundY=()=>int(396,444);
    const heights=[groundY(),groundY(),groundY()].sort((a,b)=>a-b);
    const rhythm=shuffle([0,1,2,1,2,0]);
    const powers=shuffle(['shield','magnet','ki','rage']);

    // Ogni tratto propone un combattimento con una pergamena in quota.
    // Si rimescolano le coppie, gli ostacoli e i punti di riposo, mantenendo
    // sempre 9 avversari ordinari e un'ultima arena libera per l'Oni.
    roomList.push({kind:'start',count:1,w:int(865,935),y:427});
    const stops=[int(3,4),int(6,7),9];
    const danger=shuffle([0,1,2]).slice(0,1+Math.floor((level-1)/4)+Number(master));
    let placed=1;
    for (let k=0;k<3;k++) {
      const area=[];
      const n=stops[k]-placed;
      const pair=n>=2 && (k===2 || roll()<.26+difficulty*.06);
      if (pair) area.push({kind:'battle',count:2});
      for (let i=pair?2:0;i<n;i++) area.push({kind:'battle',count:1});
      area[int(0,area.length-1)].scroll=true;
      if (danger.includes(k)) area.push({kind:'trap',w:int(442,530)});
      roomList.push(...shuffle(area));
      if (k!==2) roomList.push({kind:'camp',w:int(697,757)});
      placed=stops[k];
    }
    roomList.push({kind:'arena',count:1,w:int(954,1120),y:427});

    const bridges=shuffle(roomList.map((_,i)=>i).filter(i=>
      i>0 && i<roomList.length-1 && roomList[i].kind!=='camp'
    )).slice(0,1+Math.floor(difficulty/3));
    // I veterani si aggiungono alle maschere normali senza cambiare la
    // sequenza dei ranghi. Lo scontro introduttivo resta leggibile.
    const elites=shuffle([1,2,3,4,5,6,7,8]).slice(0,Math.floor((level+1)/3)+(master?2:0));
    const masks=['maschera'];
    const types=['maschera','kitsune','tengu','tora'];
    for(let i=0;i<2;i++) {
      const batch=shuffle(types.slice());
      if (batch[0]===masks[masks.length-1]) batch.push(batch.shift());
      masks.push(...batch);
    }

    function coins(x1,y1,x2,y2,count,lift=0) {
      for (let i=0;i<count;i++) {
        const f=i/(count-1);
        add('coin',x1+f*(x2-x1),y1+f*(y2-y1)-lift*4*f*(1-f));
      }
    }
    function shelf(x,y,w,kind='ledge',amplitude=0) {
      const p={x,y,w,kind};
      if (kind==='moving') {
        p.amp=amplitude; p.speed=int(11,19)/10; p.phase=int(0,628)/100;
      }
      platforms.push(p);
      return p;
    }
    function cross(from,to) {
      const farEdge=from.x+from.w;
      const max=Math.min(maxGap(from,to),difficulty===1?107:115+difficulty*5);
      const gap=int(Math.min(max,64+difficulty*5),max);
      to.x=farEdge+gap;
      const start=farEdge-32, end=to.x+32;
      coins(start,from.y-83,end,to.y-83,Math.floor((end-start)/47)+1,86);
      platforms.push(to);
    }
    function connect(prev,next,i) {
      if (bridges.includes(i)) {
        const count=difficulty>=3 && roll()<(master?.61:.4) ? 2 : 1;
        for (let j=0;j<count;j++) {
          const moving=difficulty>=3 && roll()<(biome===1?.7:.4);
          // Il bordo più basso resta a meno di 80 px di dislivello anche
          // dopo due gradoni consecutivi in salita e con gli ascensori alti.
          // La pedana accoglie sia il salto breve sia il salto in corsa.
          const step={kind:moving?'moving':'ledge',w:int(230,281),
            y:Math.max(next.y-(moving?60:80),Math.min(prev.y+(j?32:0),next.y)-int(25,49))};
          if (moving) {
            step.amp=int(13,20); step.speed=int(10,17)/10; step.phase=int(0,628)/100;
          }
          if (biome===3) step.surface='ice';
          if (biome===2 || (biome===4 && j===0)) {
            step.surface='conveyor';step.flow=(j?1:-1)*int(53,76);
          }
          cross(prev,step);
          add('coin',step.x+step.w/2,step.y-44);
          prev=step;
        }
      }
      cross(prev,next);
    }
    function lookout(p,k) {
      // Si può entrare da entrambi i lati con un doppio salto, oppure
      // risalire i gradoni. I tesori non dipendono da una pedana instabile.
      const centre=p.x+Math.round(p.w/2)+int(-18,18);
      const crown=shelf(centre-92,p.y-int(198,213),184);
      add('scroll',centre,crown.y-43);
      for (const dir of [-1,1]) add('coin',centre+dir*66,crown.y-37);
      const side=roll()<.5?-1:1;
      const x=dir=>centre+dir*int(208,238)-81;
      const first=shelf(x(side),p.y-int(111,122),162);
      if(biome===3)first.surface='ice';
      else if(k===1 || biome===1)first.surface='spring';
      add(powers.pop(),first.x+81,first.y-42);
      if (level>1 || roll()<.5) {
        const kind=(k+level)%2===0?'moving':'crumble';
        const second=shelf(x(-side),p.y-136,162,kind,22);
        coins(second.x+30,second.y-44,second.x+132,second.y-44,3);
      }
    }
    function bonus(p) {
      const w=int(176,243);
      const left=int(88,p.w-w-88);
      const kind=roll()<.35?'ledge':roll()<.5?'moving':'crumble';
      const upper=shelf(p.x+left,p.y-(kind==='moving'?143:int(119,163)),w,kind,28);
      if (kind==='ledge') add('chest',upper.x+w/2,upper.y);
      else coins(upper.x+29,upper.y-51,upper.x+w-29,upper.y-51,4);
    }

    // Le soste offrono un percorso alto facoltativo. Il trampolino porta
    // alla navetta con le monete, poi si può scendere sul forziere.
    function skyRoute(p,second) {
      const jump=shelf(p.x+145,p.y-int(90,110),156);
      if(!second || biome===1) jump.surface='spring';
      else if(biome===3) jump.surface='ice';
      else {jump.surface='conveyor';jump.flow=(master?-1:1)*105}
      coins(jump.x+29,jump.y-42,jump.x+127,jump.y-42,3);
      const ride=shelf(p.x+p.w-305,p.y-int(183,202),177,'moving',14);
      ride.origin=ride.x;
      ride.travel=int(45,76);
      ride.cargo=[];
      for (let i=0;i<4;i++) {
        ride.cargo.push(items.length);
        add('coin',ride.x+24+i*43,ride.y+ride.amp*Math.sin(ride.phase)-42);
      }
    }

    let prev=null, scrollGroup=0;
    roomList.forEach((room,i)=>{
      const w=room.w || (room.count===2?int(821,948):room.scroll?int(788,849):int(529,710));
      const y=room.y || (i%2===0?groundY():heights[rhythm[i%rhythm.length]]);
      const p={kind:'ground',x:0,y,w};
      if (prev) connect(prev,p,i);
      else platforms.push(p);
      prev=p;
      const idx=platforms.length-1;
      const x=p.x, mid=x+Math.round(w/2);
      if (room.kind==='camp') {
        camps.push(p);
        checkpoints.push({x:x+136,y});
        add('heart',x+230,y-45);
        add('chest',x+w-90,y);
        skyRoute(p,checkpoints.length===2);
      } else if (room.kind==='trap') {
        const width=Math.min(w-324,int(master?91:65,85+difficulty*3));
        const fire=biome===4 || (difficulty>1 && roll()<.57);
        hazards.push({x:mid-Math.floor(width/2),y,w:width,kind:fire?'fire':'spikes'});
        coins(mid-126,y-50,mid+126,y-50,6,121);
        if(biome===3) p.surface='ice';
        if(biome===2 || biome===4) {p.surface='conveyor';p.flow=roll()<.45?-64:82}
      } else {
        const boss=room.kind==='arena';
        function opponent(at) {
          enemies.push({kind:boss?'oni':masks[enemies.length],x:Math.round(at),y,platform:idx,boss,elite:elites.includes(enemies.length)});
        }
        if (room.kind==='start') {
          opponent(int(592,624));
          coins(283,y-43,397,y-43,4);
          add('crate',451,y);
          const roof=firstRoof=shelf(int(304,324),y-121,225);
          add(powers.pop(),roof.x+113,roof.y-47);
          for (const dx of [38,187]) add('coin',roof.x+dx,roof.y-41);
        } else if (boss) {
          opponent(x+w*.6);
        } else {
          if(biome===3 && (room.scroll || roll()<.43))p.surface='ice';
          if (room.count===2) {
            opponent(x+int(249,295));
            opponent(x+w-int(211,261));
          } else opponent(mid+int(-42,65));
          if (room.scroll) lookout(p,scrollGroup++);
          else if (roll()<.79) bonus(p);
          const left=roll()<.5;
          const crate=roll()<.67;
          add(crate?'crate':'ki',left?x+112:x+w-104,crate?y:y-43);
        }
      }
    });
    const width=prev.x+prev.w;

    // I nuovi percorsi vengono estratti per ultimi. A parità di mappa il
    // tracciato sul terreno resta indipendente dalle scelte fatte in quota.
    const hook=(x,y)=>hooks.push({x,y});
    const ladder=(x,low,high)=>ladders.push({x,y:high.y,bottom:low.y});
    function sky(x,y,w,kind='ledge',surface){
      const p=shelf(x-Math.floor(w/2),y,w,kind==='cloud'?'ledge':kind,kind==='moving'?int(9,15):0);
      p.sky=true;
      if(kind==='cloud')p.cloud=true;
      if(surface){
        p.surface=surface;
        if(surface==='conveyor')p.flow=int(64,91)*(roll()>.5?1:-1);
      }
      return p;
    }
    function reward(p,kind='coin',dx=0){
      const cx=p.x+Math.floor(p.w/2);
      add(kind,cx+dx,p.y-(kind==='chest'?0:44));
      items[items.length-1].sky=true;
    }
    function jewels(p){
      reward(p,'coin',-47);reward(p);reward(p,'coin',47);
    }

    // Una scala sul primo tetto, poi una biforcazione. La via di sinistra
    // è interamente a scalini. A destra si può provare il primo rampino.
    const towerX=firstRoof.x+176;
    const porch=sky(towerX,89,204);
    ladder(348,platforms[0],firstRoof);
    ladder(towerX,firstRoof,porch);
    hook(towerX+173,-143);
    const high=sky(512,-335,226);
    const east=sky(782,int(-24,-8),190,'cloud');
    const eastTop=sky(786,int(-266,-252),190);
    ladder(823,east,eastTop);
    reward(east,'coin',-46);reward(eastTop,'coin',-46);
    const west=sky(229,int(-24,-8),188,'cloud');
    const westTop=sky(235,int(-266,-252),202);
    ladder(197,west,westTop);
    reward(west,'coin',46);reward(westTop,'coin',46);
    const start=sky(512,int(-532,-485),286,'cloud');
    ladder(512,high,start);
    for(const dir of [-1,1])reward(high,'coin',dir*66);

    // Gara fra le nuvole. Le piattaforme di recupero sotto il lungo
    // salto del pendolo permettono anche di risalire dopo un errore.
    const trail=[start];
    const choices=shuffle(['moving','crumble','cloud','ledge']);
    const grip=['spring','spring','conveyor','ice','conveyor'][biome];
    function step(dx,rise,kind,surface){
      const from=trail[trail.length-1];
      const x=from.x+Math.floor(from.w/2)+dx;
      const p=sky(x,from.y-rise,int(master?152:168,196),kind,surface);
      trail.push(p);jewels(p);
      return p;
    }
    step(int(242,267),int(56,85),choices[0]);
    step(int(209,239),int(54,80),choices[1]);
    const launch=step(int(225,252),int(42,72),'ledge');
    const pivot=launch.x+Math.floor(launch.w/2)+int(171,201);
    hook(pivot,launch.y-int(215,251));
    step(int(424,462),-int(23,51),'cloud');
    const cradle=sky(pivot+35,launch.y+int(188,214),192,'ledge','spring');
    reward(cradle,'ki');
    const rise=level%2===1;
    step(int(210,247),rise?int(44,72):-int(46,74),choices[2]);
    const spring=step(int(216,244),int(59,80),'ledge',grip);
    const summit=step(int(234,257),grip==='spring'?int(113,145):int(64,85),choices[3]);
    if(level>1)hook(spring.x+260,spring.y-255);
    const finishX=summit.x+Math.floor(summit.w/2)+int(251,276);
    const finish=sky(finishX,summit.y-int(20,66),284,'cloud');
    for(const dir of [-1,1])reward(finish,'coin',dir*98);
    const secret={
      name:['Giardino sospeso','Scala degli aironi','Foresta celeste','Fonte della gru',
        'Vele nella nebbia','Rotta delle stelle','Picco della luna','Ponte di brina',
        'Nido della fenice','Tempio del sole'][level-1],
      entrance:{x:512,y:start.y},
      treasure:{x:finishX,y:finish.y},
      left:start.x,right:finish.x+finish.w,top:finish.y-230,bottom:Math.max(cradle.y,start.y)+48
    };

    // In prossimità delle bandiere ci sono due scorciatoie a specchio.
    // Il palo della scala passa all'esterno della piattaforma mobile.
    camps.forEach((p,i)=>{
      const dir=i?-1:1;
      const edge=i?p.x+p.w-49:p.x+49;
      const perch=sky(edge+dir*27,p.y-348,170);
      ladder(edge,p,perch);
      const pivotX=edge+dir*213;
      hook(pivotX,perch.y-237);
      const bridge=sky(edge+dir*267,perch.y-82,160,i?'crumble':'moving');
      reward(bridge);
      const nest=sky(edge+dir*506,perch.y-int(134,164),202,'cloud');
      reward(nest,'chest');
    });
    // Gli anelli sopra le trappole sono raggiungibili da terra.
    for(const h of hazards)hook(h.x+Math.floor(h.w/2),h.y-int(234,258));
    const ceiling=Math.min(...hooks.map(p=>p.y), ...platforms.map(p=>p.y-(p.amp||0)))-340;
    const weapons=weaponStands({platforms,checkpoints},{seed,level,master});
    return {width,spawn:{x:145,y:platforms[0].y},exit:{x:width-92,y:prev.y},weapons,
      platforms,enemies,items,hazards,checkpoints,ladders,hooks,secret,ceiling};
  }
  window.DojoWorld={generate,weaponStands};
})();
