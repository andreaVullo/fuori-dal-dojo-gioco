// Le schede dell'armeria e gli attacchi leggono gli stessi valori.
(() => {
  'use strict';
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
  const families={
    hand: {reach:82, damage:18, speed:100, skill:'Pugno'},
    sword:{reach:108,damage:23, speed:96,  skill:'Fendente'},
    spear:{reach:144,damage:25, speed:85,  skill:'Affondo'},
    bow:  {reach:505,damage:22, speed:91,  skill:'Tiro'}
  };
  // Sequenza, bonus al danno, portata, ritmo, numero di colpi e tratto.
  const ranks=[
    ['JJK', 0, 0, 0,1,'power'],
    ['JKJ', 1, 4, 6,2,'double'],
    ['KJJ', 3, 8, 1,1,'energy'],
    ['JJJ', 4,10,12,3,'triple'],
    ['KKJ', 5,15, 2,1,'wide'],
    ['JKK', 6,17, 9,2,'drain'],
    ['KJK', 8,19, 6,1,'stun'],
    ['KKK', 9,22, 5,2,'blast'],
    ['JK', 10,24,16,2,'shield'],
    ['KJ', 12,29,18,3,'storm']
  ];
  // Ogni stile ha due percorsi. Una tecnica breve ottenuta durante il
  // percorso dà ancora il suo bonus, senza spezzare la sequenza più lunga.
  const combos={
    hand:[],
    sword:[
      {code:'JJKJK',name:'Doppia luna',effect:'Due rotazioni tagliano anche i proiettili',
        pose:'spin',trait:'cut',count:2,spacing:.172,power:1.26},
      {code:'KJJKKJ',name:'Sigillo del tuono',effect:'Triplo fendente stordente',
        pose:'straight',trait:'stun',count:3,spacing:.126,power:.94}
    ],
    spear:[
      {code:'JJJKK',name:'Ruota del drago',effect:'Due spazzate respingono i nemici',
        pose:'sweep',trait:'blast',count:2,spacing:.166,power:1.24},
      {code:'KJKJJJ',name:'Mille punte',effect:'Quattro affondi in serie',
        pose:'lunge',trait:'flurry',count:4,spacing:.107,power:.73}
    ],
    bow:[
      {code:'JJKJJ',name:'Volo di gru',effect:'Cinque frecce a ventaglio',
        pose:'shoot',trait:'fan',count:1,spacing:.132,power:1.62},
      {code:'KJKKJJ',name:'Pioggia di stelle',effect:'Tre frecce perforanti in rapida successione',
        pose:'shoot',trait:'storm',count:3,spacing:.143,power:1}
    ]
  };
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
    return {family,tier,signature,effect,count,trait,combos:combos[family],damage:base.damage+bonus,
      reach:base.reach+(bow?range*5:tier-1),speed:base.speed+rate};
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
  // Le entrate non sono intercambiabili. Alla spada si alternano tagli e
  // affondi, la lancia apre la linea con l'asta, l'arco dà spazio col calcio.
  const links={
    sword:{
      J:['straight',.074,.146,0,1,69],JJ:['lunge',.078,.136,7,1.08,61],
      K:['sweep',.104,.181,0,1.43,52],KJK:['sweep',.098,.176,0,1.76,64],
      JJKJ:['upper',.084,.146,0,1.21,146],KJJK:['sweep',.087,.152,0,1.19,55],
      KJJKK:['spin',.116,.152,0,1.34,81]
    },
    spear:{
      J:['lunge',.089,.135,0,1,62],JJ:['straight',.082,.139,0,1.08,75],
      JJJ:['lunge',.084,.134,3,1.29,67],K:['sweep',.132,.179,0,1.54,48],
      JK:['straight',.103,.171,0,1.48,92],KJ:['lunge',.094,.139,0,1.21,62],
      KJK:['upper',.106,.151,0,1.42,154],KJJ:['lunge',.088,.167,0,1.72,68],
      JJJK:['spin',.114,.161,0,1.37,85],KJKJ:['straight',.088,.148,0,1.17,93],
      KJKJJ:['lunge',.078,.123,0,1.26,62]
    },
    bow:{
      JJK:['kick',.093,.165,14,1.29,66],KJK:['sweep',.098,.164,17,1.24,49],
      JJKJ:['shoot',.063,.128,0,1.09,0],KJKK:['kick',.104,.173,14,1.38,70],
      KJKKJ:['shoot',.071,.122,0,1.14,0]
    }
  };
  function attack(equip,previous,key,air,raised=false){
    const spec=describe(equip?.family,equip?.tier);
    const {family,tier,speed,reach,damage}=spec;
    const next=key==='kick'?'K':'J';
    const sequence=(previous||'')+next;
    const path=spec.combos.find(move=>move.code.startsWith(sequence));
    const code=(path||moves[sequence])?sequence:next;
    const ultimate=path?.code===code;
    const signature=code===spec.signature;
    const finisher=ultimate||signature||(!path&&code.length===3);
    const link=!finisher||!!path&&!ultimate;
    const trait=ultimate?path.trait:signature?spec.trait:null;
    const count=ultimate?path.count:signature?spec.count:1;
    const shot=family==='bow'&&(next==='J'||finisher);
    const heavy=next==='K'||finisher;
    let [pose,start,end,extent,mult,height]=ultimate?
      [path.pose,.132,.218,0,path.power,98]:(links[family]?.[code]||moves[code]);
    if((family==='sword'||family==='spear')&&(trait==='wide'||trait==='storm'))pose='spin';
    const rising=raised&&family!=='bow'&&!ultimate;
    if(rising){
      if(family==='hand'&&pose!=='upper')extent=-12;
      pose='upper';
      height=Math.max(height,family==='hand'?144:family==='sword'?155:181);
    }
    let range=reach+extent;
    if(shot){
      pose='shoot';start+=.067;end+=.028;range=reach;
      if(next==='K')mult*=.88;
    }else if(family==='bow'){
      pose=pose==='sweep'||pose==='spin'?'sweep':'kick';
      range=84+Math.min(16,extent);mult*=.82;
    }else if(family==='sword'){
      range=reach+(pose==='lunge'?7:pose==='upper'?-9:0);
    }else if(family==='spear'){
      range=reach-(pose==='lunge'?0:pose==='upper'?23:11);
    }
    if(path&&!finisher&&code.length===3){mult=Math.min(mult,1.39);end=Math.min(end,.164)}
    if(air)mult*=heavy?1.23:1.13;
    if(trait==='power')mult*=1.4;
    if(!ultimate)mult*=count===1?1:count===2?.73:.57;
    const impact=start*100/speed,spacing=(ultimate?path.spacing:.102)*100/speed;
    const duration=impact+end*100/speed+(count-1)*spacing;
    const wide=trait==='wide'||trait==='storm'||ultimate&&(trait==='cut'||trait==='blast');
    return {key,code,family,tier,variant:tier,signature,trait,finisher,heavy,pose,shot,link,
      ultimate,name:ultimate?path.name:'',air:!!air,manualUp:false,aim:0,
      impact,duration,spacing,count,t:0,hits:[],pulse:-1,reach:range,
      damage:Math.round(damage*mult),
      above:height,below:rising?24:air?106:pose==='sweep'?77:58,back:wide?range:pose==='spin'?range*.74:23};
  }
  const gravity=366;
  const arrowSpeed=a=>(640+a.tier*14)*(a.finisher?1.12:1);
  // Il Tengu si alza e poi si tuffa. Valuta il punto d'incontro prima
  // del rilascio, senza deviare una freccia che sia già partita.
  function lead(g,e,time){
    if(e.weapon!=='wing')return e.y;
    const floor=g.w.platforms[e.platform].y;
    const rate=(e.elite?1.12:1)*(g.run.master?1.13:1);
    if(e.phase==='walk'){
      const rise=Math.min(1,(e.takeoff||0)+1.86*rate*time);
      return floor-Math.sin(rise*Math.PI*.5)*128;
    }
    if(e.move!=='dive'||e.phase!=='strike'&&e.phase!=='wind')return e.y;
    const u=clamp((e.phase==='strike'?1:0)+(time-e.timer)*rate/.43,0,1);
    return floor-(floor-e.fromY)*(1-u*u);
  }
  // L'angolo del braccio mentre la corda è in tensione è lo stesso con
  // cui la freccia esce dall'arco. Dopo il rilascio, solo la gravità.
  function aim(g,a){
    const {p,w}=g,dir=p.dir,wave=a.key==='wave';
    const speed=wave?718+p.charge*228:arrowSpeed(a);
    let distance=wave?575:a.reach+43,target=null;
    for(const e of w.enemies){
      const d=(e.x-p.x)*dir;
      if(!e.hp||d<0||d>distance||Math.abs(e.y-p.y)>185)continue;
      distance=d;target=e;
    }
    const altitude=target?p.y-lead(g,target,Math.max(0,distance-43)/speed):0;
    if(wave)return altitude>70?Math.atan2(42-altitude,Math.max(69,distance-43)):0;
    // Il renderer usa questo flag per il fotogramma del tiro inclinato.
    a.manualUp=altitude>65;
    const t=Math.max(.065,(distance-(a.manualUp?36:43))/speed);
    const dy=target?(a.manualUp?32:17)-altitude:0;
    const vy=clamp(dy/t-gravity*t*.5,-speed*1.14,speed*.7);
    return Math.atan2(vy,speed);
  }
  function arrow(g,a,spread=0){
    const {p}=g,dir=p.dir,speed=arrowSpeed(a),angle=a.aim+spread;
    const x=p.x+dir*(a.manualUp?36:43),y=p.y-(a.manualUp?88:73);
    const factor=speed/Math.cos(a.aim);
    return {x,y,vx:dir*factor*Math.cos(angle),vy:factor*Math.sin(angle),gravity,
      ttl:a.reach/speed,good:true,hits:[],playerArrow:true,launch:p.x,
      family:'bow',tier:a.tier,finisher:a.finisher,code:a.code,heavy:a.heavy,
      damage:spread?Math.round(a.damage*.29):a.damage,
      pierce:a.trait==='wide'||a.trait==='storm',trait:a.trait,pulse:a.pulse,count:a.count,
      ultimate:a.ultimate,link:a.link};
  }
  window.Tecniche={describe,attack,aim,arrow};
})();
