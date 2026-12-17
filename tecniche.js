// Le schede dell'armeria e gli attacchi leggono gli stessi valori.
(() => {
  'use strict';
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
  const families={
    hand: {reach:82, damage:18, speed:100, skill:'Pugno'},
    sword:{reach:122,damage:23, speed:96,  skill:'Fendente'},
    spear:{reach:158,damage:25, speed:85,  skill:'Affondo'},
    bow:  {reach:505,damage:22, speed:91,  skill:'Tiro'}
  };
  // Sequenza, bonus al danno, portata, ritmo, numero di colpi e tratto.
  const ranks=[
    ['JJK', 0, 0, 0,1,'power'],
    ['JKJ', 1, 4, 6,2,'double'],
    ['KJJ', 3, 8, 1,1,'energy'],
    ['JJJ', 4,10,12,3,'triple'],
    ['KKJ', 5,15, 2,1,'wide'],
    ['JKK', 6, 9, 9,2,'drain'],
    ['KJK', 8,19, 6,1,'stun'],
    ['KKK', 9,16, 5,2,'blast'],
    ['JK', 10,24,16,2,'shield'],
    ['KJ', 12,29,18,3,'storm']
  ];
  function describe(family,tier=1){
    if(!Object.prototype.hasOwnProperty.call(families,family))family='hand';
    tier=clamp(tier|0,1,10);
    const base=families[family],bow=family==='bow';
    const [,bonus,range,rate,count,trait]=ranks[tier-1];
    const offset={hand:0,sword:1,bow:3,spear:6}[family];
    const signature=ranks[(tier-1+offset)%ranks.length][0];
    const effect={
      power:base.skill+' potenziato +40%',
      double:base.skill+' doppio',
      energy:base.skill+' · +18 Ki',
      triple:base.skill+' triplo',
      wide:bow?'Freccia perforante':'Colpo a 360°',
      drain:'Doppio colpo · +6 PV',
      stun:'Stordimento prolungato',
      blast:'Doppio colpo respingente',
      shield:'Doppio colpo · scudo 1 s',
      storm:bow?'Tre frecce perforanti':'Tre colpi a 360°'
    }[trait];
    return {family,tier,signature,effect,count,trait,damage:base.damage+bonus,
      reach:base.reach+range*(bow?5:1),speed:base.speed+rate};
  }
  // Posa, preparazione, recupero, estensione, danno, altezza.
  const moves={
    J:  ['jab',     .061,.182, 0,1,    45],
    K:  ['kick',    .120,.255,25,1.67, 57],
    JJ: ['straight',.071,.149, 7,1.16, 56],
    JK: ['sweep',   .104,.194,33,1.8,  37],
    KJ: ['upper',   .091,.177, 6,1.45,141],
    KK: ['spin',    .112,.237,30,1.8,  70],
    JJJ:['upper',   .102,.211,13,1.77,166],
    JJK:['spin',    .148,.236,38,2.1,  81],
    JKJ:['lunge',   .086,.191,31,1.87, 67],
    JKK:['sweep',   .137,.217,38,2.02, 46],
    KJJ:['straight',.082,.182,17,1.75, 58],
    KJK:['kick',    .135,.213,36,2.07,128],
    KKJ:['upper',   .116,.202,20,1.93,154],
    KKK:['spin',    .155,.248,42,2.22, 72]
  };
  function attack(equip,previous,key,air){
    const spec=describe(equip?.family,equip?.tier);
    const {family,tier,speed,reach,damage}=spec;
    const next=key==='kick'?'K':'J';
    const code=(previous?.length<3&&moves[previous+next])?previous+next:next;
    const signature=code===spec.signature;
    const finisher=code.length===3||signature;
    const trait=signature?spec.trait:null;
    const count=signature?spec.count:1;
    let [pose,start,end,extent,mult,height]=moves[code];
    const shot=family==='bow'&&(next==='J'||finisher);
    const heavy=next==='K'||finisher;
    let range=reach+extent;
    if(shot){
      pose='shoot';start+=.079;end+=.062;range=reach;
      if(next==='K')mult*=.88;
    }else if(family==='bow'){
      range=84+extent;mult*=.82;
    }else if(family==='sword'){
      if(pose==='jab')pose='straight';
      else if(code==='JJ')pose='lunge';
      if(pose==='kick')pose='sweep';
      height+=21;
    }else if(family==='spear'){
      if(['jab','straight','kick'].includes(pose))pose=code==='JJ'?'sweep':'lunge';
      height+=15;
    }
    if(air)mult*=heavy?1.23:1.13;
    if(trait==='power')mult*=1.4;
    const impact=start*100/speed,spacing=.102*100/speed;
    const duration=impact+end*100/speed+(count-1)*spacing;
    const wide=trait==='wide'||trait==='storm';
    return {key,code,family,tier,variant:tier,signature,trait,finisher,heavy,pose,shot,
      impact,duration,spacing,count,t:0,hits:[],pulse:-1,reach:range,
      damage:Math.round(damage*mult*(count===1?1:count===2?.73:.57)),
      above:height,below:air?106:pose==='sweep'?77:58,back:wide?range:pose==='spin'?range*.74:23};
  }
  function arrow(g,a){
    const {p,w}=g,dir=p.dir;
    const x=p.x+dir*27,y=p.y-63;
    const speed=(640+a.tier*14)*(a.finisher?1.12:1),gravity=366;
    let distance=a.reach,dy=0;
    for(const e of w.enemies){
      const d=(e.x-x)*dir,height=e.y-56-y;
      if(!e.hp||d<0||d>distance||Math.abs(height)>172)continue;
      distance=d;dy=height;
    }
    const t=Math.max(.08,distance/speed);
    const vy=clamp(dy/t-gravity*t*.5,-speed*.64,speed*.62);
    return {x,y,vx:dir*speed,vy,gravity,ttl:a.reach/speed,good:true,hits:[],playerArrow:true,
      family:'bow',tier:a.tier,finisher:a.finisher,code:a.code,heavy:a.heavy,damage:a.damage,
      pierce:a.trait==='wide'||a.trait==='storm',trait:a.trait,pulse:a.pulse};
  }
  window.Tecniche={describe,attack,arrow};
})();
