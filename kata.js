// Fotogrammi interi, senza rotazioni, ricostruzioni o deformazioni del corpo.
// Ogni riga specifica origine sul terreno, presa anteriore e seconda mano
// in pixel sorgente. Gli estremi di ritaglio includono anche piedi e capelli
// oltre le divisioni nominali delle tavole da 1536 × 1024.
(() => {
  'use strict';
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
  const {sin,cos,PI}=Math;
  const ids={hand:0,sword:1,spear:2,bow:3};
  const sheets=['karate','spada','lancia','arco'];
  const meta={
    karate:[[233,498,315,140],[721,498,950,145],[1220,498,1460,260],
      [228,1009,292,548],[648,1009,958,666],[1182,1008,1469,843]],
    spada:[[245,498,316,210,276,237],[753,499,793,29,817,51],[1217,498,1420,175,1383,193],
      [239,1011,419,795,383,807],[728,1011,616,696,645,728],[1258,1009,1376,726,1343,734]],
    lancia:[[241,497,412,136,179,239],[758,488,867,166,623,247],[1184,482,1477,155,1316,208],
      [239,1008,410,868,164,755],[714,1009,914,566,675,762],[1249,995,1435,715,1210,734]],
    arco:[[236,499,371,235],[735,499,919,145,703,175],[1252,499,1470,132,1205,102],
      [233,1012,446,651],[738,1012,915,573,685,625],[1252,1011,1383,655]],
    volo:[[300,510],[766,526],[1290,510],[245,992,473,610],[743,1000,991,680,678,730],[1240,996,1491,673,1223,625]],
    passo:[[223,500,339,221,320,241],[724,500,917,212,600,210],[1230,500,1397,153],
      [256,991,348,776,326,788],[746,988,966,748,585,744],[1265,991,1427,690]],
    basso:[[200,416],[705,410,834,356,774,362],[1238,408,1468,382,1096,382],
      [216,977,472,804],[709,989,923,491],[1253,987,1339,547,1314,578]],
    corsa:[[247,434],[759,465],[1271,461],[249,973],[759,987],[1271,993]],
    protagonista:[[240,496],[732,496],[1178,496],[222,1009],[733,1010],[1214,1009]]
  };
  const margins={
    karate:[[0,496,990,1536],[0,481,1016,1536],504],
    spada:[[0,504,993,1536],[0,490,980,1536]],
    lancia:[[0,490,972,1536],[0,480,965,1536]],
    arco:[[0,498,1016,1536],[0,498,997,1536]],
    volo:[[0,491,1050,1536],[0,495,1018,1536]],
    passo:[[0,487,1012,1536],[0,500,1005,1536]],
    basso:[[0,496,997,1536],[0,503,997,1536],445],
    corsa:[[0,512,1024,1536],[0,512,1024,1536],480]
  };
  const standard=[0,512,1024,1536];
  // Posa di preparazione, impatto, accompagnamento e rientro.
  // La fase zero è sincronizzata con ciascun impatto reale, incluso il multicolpo.
  const attacks={
    hand:{jab:[0,1,1,0],straight:[0,2,2,0],lunge:[0,2,2,0],
      upper:[2,3,3,0],sweep:[0,5,5,0],kick:[0,4,4,0],spin:[2,4,5,0]},
    sword:{straight:[1,2,3,0],lunge:[0,2,2,0],sweep:[4,3,3,0],
      upper:[3,2,1,0],spin:[4,2,3,0]},
    spear:{straight:[4,2,3,0],lunge:[1,2,2,0],sweep:[1,3,3,0],
      upper:[3,4,4,0],spin:[4,2,3,0]}
  };
  function motion(eq,p,t){
    const type=eq.family||'hand',family=ids[type],a=p.attack;
    let key=sheets[family],i=0,dy=0,phase=0,pulse=0,back=false,draw=false;
    const airborne=p.on<0;
    if(p.stun||a?.key==='wave'){
      back=true;
      if(p.stun){key='protagonista';i=4}
      else if(a.aim){key='basso';i=4}
      else {key='protagonista';i=a.started?1:3}
    }else if(a){
      pulse=clamp(Math.round((a.t-a.impact)/a.spacing),0,a.count-1);
      const dt=a.t-a.impact-pulse*a.spacing;
      const wind=pulse?a.spacing/2:a.impact;
      const end=pulse<a.count-1?a.spacing/2:a.duration-a.impact-pulse*a.spacing;
      phase=clamp(dt/(dt<0?wind:end),-1,1);
      if(a.shot){
        i=phase<-.61?1:phase<0?(a.manualUp?4:2):phase<.52?3:0;
        draw=phase<0;
        if(a.manualUp&&phase>=-.61&&phase<.52)i=4;
      }else if(type==='bow'){
        key='karate';back=true;
        i=phase<-.36||phase>.52?0:a.pose==='sweep'?5:4;
      }else{
        const seq=attacks[type][a.pose]||attacks[type].straight;
        i=seq[phase<-.24?0:phase<.19?1:phase<.59?2:3];
        if(a.pose==='upper'&&type==='sword'&&phase>=-.24&&phase<.59){key='basso';i=5}
        if(type==='sword'&&a.pose==='spin'&&phase>-.68&&phase<-.24)i=1;
        if(type==='hand'&&['kick','spin','sweep'].includes(a.pose)&&phase<-.24){key='protagonista';i=5}
      }
    }else if(p.crouch){
      key='basso';i=family;
    }else if(p.guard){
      key='protagonista';i=3;back=true;
    }else if(p.glide){
      key='volo';i=family?family+2:p.glide<.48?2:p.glide<.92?0:1;
      dy=still.matches?0:sin(t*7)*1.8;
    }else if(airborne||p.dash||Math.abs(p.vx)>20){
      if(!family){
        key='corsa';
        i=p.dash?2:airborne?(p.vy<0?3:4):[0,1,2,1][Math.floor(p.walk)%4];
      }else{
        const step=p.dash?2:airborne?(p.vy<0?0:1):Math.floor(p.walk)%4;
        if(step===0)i=5;
        else {key='passo';i=family-1+(step===2?3:0)}
      }
    }else if(p.land){
      key='basso';i=family;
    }
    const [cx,cy,hx,hy,bx,by]=meta[key][i];
    const scale=key==='corsa'?.211:key==='basso'&&i<4?.174:.201;
    const gx=(hx-cx)*scale,gy=(hy-cy)*scale+dy;
    const second=bx!==undefined?[(bx-cx)*scale,(by-cy)*scale+dy]:null;
    let angle=second?Math.atan2(hy-by,hx-bx):0,slide=0;
    if(type==='sword'){
      if(!second)angle=-.31;
      if(key==='basso'&&i===1)angle=-.18;
      if(key==='spada'&&i===2)angle+=a?.pose==='lunge'?.32:.21;
      if(key==='spada'&&i===3)angle+=.28;
    }else if(type==='spear'){
      // La mano anteriore scivola verso la punta mentre si corre.
      const distance=second?Math.hypot(gx-second[0],gy-second[1]):0;
      slide=Math.max(0,distance-40);
      if(key==='basso'){angle=-.066;slide+=1}
      if(key==='lancia'&&i===3)slide=44;
    }else if(type==='bow'){
      angle=draw||a?.shot&&i!==0?a.aim||0:key==='basso'?1.04:
        key==='passo'||i===5?.82:.18;
    }
    return {key,i,cx,cy,scale,dy,angle,slide,gx,gy,second,phase,pulse,draw,back};
  }
  function frame(c,im,m){
    const {key,i,cx,cy,dy,scale}=m;
    const bounds=margins[key],row=i>=3?1:0,col=i%3,cut=bounds?.[2]||512;
    const cuts=bounds?.[row]||standard;
    const left=cuts[col],top=row?cut:0,w=cuts[col+1]-left,h=row?1024-cut:cut;
    c.save();
    // In volo i due talloni si avvicinano al confine della cella accanto.
    if(key==='volo'&&i===3){
      c.beginPath();c.rect(-63,-118,113,75);c.rect(-63,-43,103,54);c.clip();
    }
    c.drawImage(im,left,top,w,h,(left-cx)*scale,(top-cy)*scale+dy,w*scale,h*scale);
    c.restore();
  }
  // Appoggio fra scapola e spalla, in coordinate della posa. Il terzo
  // valore è l'asse dal fianco alla spalla. La planata usa anche il dislivello
  // del singolo fotogramma, le acrobazie il perno della fune o della capriola.
  const straps={
    karate:[[-18,-67,-2.16],[-16,-68,-2.13],[-10,-66,-2.07],
      [-20,-65,-2.24],[-17,-70,-2.18],[-13,-49,-2.25]],
    protagonista:[[-17,-67,-2.16],[-18,-68,-2.15],[-21,-71,-2.24],
      [-13,-69,-2.16],[-19,-68,-2.65],[-10,-70,-2.04]],
    corsa:[[-4,-66,-2.07],[-5,-71,-2.08],[2,-71,-2.05],
      [-10,-59,-2.21],[-9,-72,-2.06],[-11,-45,-2.25]],
    basso:[[-8,-42,-2.4],null,null,null,[-4,-68,-2.19]],
    volo:[[-6,-75,-2.38],[1,-71,-2.70],[-7,-75,-2.38]],
    acrobazie:[[-21,-13,-2.07],[-21,-14,-2.09],[-23,-15,-2.03],
      [0,-70,-2.36],[0,-71,-2.36],[-16,44,-2.13]]
  };
  function binding(c,x,y,width){
    c.fillStyle='#160d24';c.fillRect(x-3,y-width/2-1,6,width+2);
    c.fillStyle='#853d2f';c.fillRect(x-2,y-width/2,4,width);
    c.fillStyle='#df9152';c.fillRect(x-2,y-width/2,1,width);
    c.fillStyle='#ffcf80';c.fillRect(x-1,y-1,2,2);
  }
  // La guaina segue il fianco. Solo l'impugnatura e la guardia della
  // spada originale restano fuori dall'imboccatura del fodero.
  function scabbard(c,images,tier,t){
    c.rotate(PI);
    c.translate(-24,0);
    const color=Armeria.colors[tier-1],thickness=tier<3?3:tier<7?4:5;
    const bend=tier===4?4:1.5;
    const curve=(width,col,offset)=>{
      c.beginPath();c.moveTo(7,offset);c.quadraticCurveTo(39,offset+bend,65,offset);
      c.lineWidth=width;c.strokeStyle=col;c.stroke();
    };
    c.lineCap='round';
    curve(2*thickness+2,'#130d23',0);
    curve(2*thickness,tier===1?'#73372b':'#35213c',0);
    curve(1.3,color,-thickness+1);
    curve(1.2,'#190f22',thickness-1);
    for(const x of [9,62]){
      c.fillStyle='#9b5736';c.fillRect(x,-thickness,4,2*thickness+1);
      c.fillStyle='#ffd185';c.fillRect(x+1,-thickness,1.5,2*thickness);
    }
    c.save();c.beginPath();c.rect(-25,-20,tier===1?32:37,40);c.clip();
    Armeria.sprite(c,images.armi,'sword',tier,t,null,true);c.restore();
    binding(c,21,1,2*thickness+1);binding(c,44,1,2*thickness+1);
  }
  function carry(c,images,eq,key,index,t=0,dy=0){
    const stored=eq.family==='hand'?eq.back:eq;
    if(!stored)return;
    const {family,tier}=stored;
    const [x,y,theta]=straps[key]?.[index]||straps[key]?.[0]||straps.karate[0];
    const bow=family==='bow',spear=family==='spear';
    const k=bow?.93:spear?.88:.95;
    c.save();c.translate(x,y+dy);
    c.rotate(theta+(bow?-.09:spear?-.16:key==='acrobazie'?0:-.14));c.scale(k,k);
    if(family==='sword')scabbard(c,images,tier,t);
    else if(bow){
      // Faretra in cuoio sotto l’impugnatura. Corda dal lato del corpo.
      c.fillStyle='#170f1c';c.fillRect(-31,-5,42,10);
      c.fillStyle='#78322a';c.fillRect(-30,-4,40,8);
      c.fillStyle='#be6834';c.fillRect(-30,-3,40,2);
      for(const [length,side] of [[35,-3],[31,0],[37,3]]){
        c.fillStyle='#190d1f';c.fillRect(9,side-1,length-8,3);
        c.fillStyle='#ffdda2';c.fillRect(9,side,length-9,1);
        c.fillStyle=Armeria.colors[tier-1];c.fillRect(length-7,side-1,6,2);
      }
      binding(c,9,0,9);
      c.save();c.translate(-5,-7);c.rotate(-PI/2);
      Armeria.sprite(c,images.armi,family,tier,t,null,true);c.restore();
      binding(c,-4,-5,9);
    }else{
      // Punta in alto. Due passanti tengono l’asta aderente al dorso.
      c.save();c.translate(-27,0);
      Armeria.sprite(c,images.armi,family,tier,t,null,true);c.restore();
      binding(c,1,0,5);binding(c,-23,0,5);
    }
    c.restore();
  }
  function weapon(c,images,eq,m,t){
    const {gx,gy,angle,second,slide}=m;
    c.save();
    // Solo l'impugnatura passa dietro alle dita già disegnate. L'arma intera
    // condivide la trasformazione dello sprite, anche guardando a sinistra.
    const mask=new Path2D();mask.rect(-180,-218,380,270);
    for(const [x,y] of [ [gx,gy],...(second&&eq.family!=='bow'?[second]:[]) ]){
      mask.moveTo(x+4,y);mask.ellipse(x,y,4.1,3.8,0,0,PI*2);
    }
    c.clip(mask,'evenodd');
    c.translate(gx,gy);c.rotate(angle);c.translate(-slide,0);
    const pull=m.draw&&second?{
      x:cos(angle)*(second[0]-gx)+sin(angle)*(second[1]-gy),
      y:cos(angle)*(second[1]-gy)-sin(angle)*(second[0]-gx)
    }:null;
    Armeria.sprite(c,images.armi,eq.family,eq.tier,t,pull);c.restore();
  }
  function trail(c,eq,p,t,m){
    const a=p.attack;
    if(!a||a.key==='wave'||a.shot||m.phase<-.23||m.phase>.56||m.back&&m.key==='karate'&&m.i===0)return;
    const color=Armeria.colors[eq.tier-1],spear=eq.family==='spear';
    const unarmed=eq.family==='hand'||m.back;
    const kick=unarmed&&(m.i===4||m.i===5);
    const strength=clamp(1-Math.max(0,m.phase)*1.82);
    const power=a.ultimate?1.5:a.signature?1.19:1;
    const len=unarmed?0:(spear?96:64)-m.slide;
    const x=m.gx+len*cos(m.angle),y=m.gy+len*sin(m.angle);
    const thrust=a.pose==='lunge'||unarmed&&!kick;
    const up=a.pose==='upper',spin=a.pose==='spin'||a.trait==='blast';
    const sweep=clamp(1.02-Math.abs(m.phase-.02)*1.78,.16,1);
    const start=(thrust?.01:up?1.23:spin?-2.68:kick?(m.i===5?-1.28:1.1):-1.38)*sweep;
    const radius=thrust?Math.max(31,len+9):Math.hypot(x-5,y+54);
    const angle=Math.atan2(y+54,x-5);
    const w=power*(thrust?9:unarmed?12:19);
    c.save();c.globalAlpha*=strength;
    if(!still.matches){c.shadowColor=color;c.shadowBlur=6*power}
    // La scia parte dalla punta e si assottiglia verso la coda.
    for(const [offset,width,ink] of [[0,1.35,color+'54'],[0,.86,color+'ce'],[0,.23,'#fffedd'],[1.13,.11,color]]){
      const shape=new Path2D();
      for(const side of [0,1])for(let i=0;i<=24;i++){
        const u=(side?24-i:i)/24,spread=w*(offset+width*side)*sin(PI*u);
        if(thrust)shape.lineTo(x-u*radius*sweep,y+u*5-spread*.9);
        else{
          const theta=angle+start*u;
          const r=radius-spread-u*u*radius*.24;
          shape.lineTo(5+r*cos(theta),Math.min(-3,-54+r*sin(theta)));
        }
      }
      c.fillStyle=ink;c.fill(shape);
    }
    if(!still.matches)for(let k=0;k<(a.ultimate?17:6);k++){
      const u=(k*.618+t*3)%1;
      const a=angle+u*start;
      const r=radius*(1-u*u*.24)+5*sin(k*2);
      const dx=thrust?x-u*radius*sweep:5+cos(a)*r,dy=thrust?y+sin(k*3)*6:-54+sin(a)*r;
      if(dy>-2)continue;
      c.fillStyle=k%2?color:'#fffde1';c.fillRect(dx,dy,2+power*(1-u)*3,1.65);
    }
    c.restore();
  }
  function draw(c,images,eq,p,t){
    const m=motion(eq,p,t);
    const im=Vesti.sheet(m.key,Obi.sheet(m.key,images[m.key]),eq);
    if(m.back||eq.family==='hand'&&eq.back)carry(c,images,eq,m.key,m.i,t,m.dy);
    trail(c,eq,p,t,m);
    frame(c,im,m);
    if(!m.back&&eq.family&&eq.family!=='hand')weapon(c,images,eq,m,t);
    return m;
  }
  window.Kata={draw,motion,carry};
})();
