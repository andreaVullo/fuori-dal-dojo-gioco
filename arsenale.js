// I perni sono misurati sui piedi di ciascuna posa, in pixel del foglio.
(() => {
  'use strict';
  const poses={
    axe:['kiba',.219,[28,25,440,478,274,489],[560,0,424,504,773,490],[1014,47,516,457,1310,487]],
    star:['kiba',.218,[48,545,448,469,292,1002],[517,552,475,462,767,1002],[1016,605,520,409,1327,1001]],
    spear:['ryu',.233,[130,0,290,484,252,470],[516,45,429,440,754,470],[947,97,581,389,1311,470]],
    flail:['ryu',.219,[80,527,360,485,255,1002],[518,501,444,513,752,1002],[981,554,547,460,1316,997]],
    bow:['tori',.218,[98,512,376,507,275,1007],[572,505,418,515,800,1007],[1078,504,444,516,1305,1007]],
    wing:['tori',.265,[41,0,441,505,246,491],[506,72,486,395,750,450],[1010,38,526,381,1282,390]]
  };
  function poly(c,color,...points){
    c.fillStyle=color;c.beginPath();
    for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();c.fill();
  }
  function line(c,x,y,u,v,col,size=2){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=size;c.stroke();
  }
  function iron(c,r){
    for(let i=0;i<6;i++){
      c.rotate(Math.PI/3);
      poly(c,'#220d22',-6,-r+4,0,-r-7,6,-r+4);
      poly(c,'#ffecb4',-3,-r+3,0,-r-4,2,-r+3);
    }
    const edge=(z,col)=>poly(c,col,-z,-z*.43,-z*.44,-z,z*.44,-z,z,-z*.43,z,z*.43,z*.44,z,-z*.44,z,-z,z*.43);
    edge(r,'#170d27');edge(r-2,'#ac89ae');edge(r-4,'#352648');
    poly(c,'#f3d9d4',-r+2,0,-r*.31,-r+2,2,-r+2,-r*.42,-1);
    edge(4,'#f9b252');edge(2,'#fffbdd');
  }
  function flail(c,e,x,y,pose){
    const u=[-24,-31,-70][pose],v=[-77,-102,-73][pose];
    const end=(e.ballX-x)*-e.dir,top=e.ballY-y;
    const slack=pose===0?21:8;
    const n=Math.max(5,Math.round(Math.hypot(end-u,top-v)/7));
    let px=u,py=v;
    for(let i=1;i<=n;i++){
      const s=i/n,xx=u+(end-u)*s,yy=v+(top-v)*s+4*slack*s*(1-s);
      line(c,px,py,xx,yy,'#1c1028',6);
      line(c,px,py,xx,yy,i%2?'#c89567':'#ffce87',i%2?2:4);
      if(!(i%2))line(c,px,py,xx,yy,'#472638',1.5);
      px=xx;py=yy;
    }
    c.save();c.translate(end,top);c.rotate(e.progress*5);iron(c,13);c.restore();
  }
  function warn(c,e){
    const tint=e.progress>.68?'#ff8b38':'#ffcd79';
    const dist=(e.x-e.targetX)*e.dir;
    if(e.move==='dive'){
      const y=e.flight;
      for(let d=-1;d<=1;d+=2){
        const x=dist+d*30;
        poly(c,'#381327',x+d*9,y-12,x-d*6,y-2,x+d*9,y+8);
        poly(c,tint,x+d*6,y-7,x-d*3,y-2,x+d*6,y+3);
      }
      line(c,dist-25,y-3,dist+25,y-3,'#ff713a',3);
    }else if(e.move==='shot'){
      const length=Math.min(420,e.reach-29);
      for(let i=12;i<length*(.45+.55*e.progress);i+=19){
        const y=-64+Math.tan(e.aim)*i+(e.weapon==='axe'?347*(i*e.airtime/(e.reach-29))**2:0);
        line(c,-29-i,y,-34-i,y,'#33162d',4);
        line(c,-29-i,y-1,-34-i,y-1,tint,2);
      }
    }else{
      const width=e.move==='lunge'?136-dist:e.reach;
      line(c,0,-3,-width,-3,'#5d1735',5);
      line(c,0,-4,-width*e.progress,-4,tint,3);
      poly(c,'#ff643c',-width,-5,-width+6,-13,-width-6,-13);
    }
  }
  function draw(c,images,e,x,y,t,ko){
    const [name,scale,...cells]=poses[e.weapon];
    const wing=e.weapon==='wing',prep=e.phase==='wind',attack=e.phase==='strike',kick=e.move==='kick';
    let pose=prep?1:attack?2:0;
    if(wing)pose=attack&&!kick?2:prep?1:Math.floor(t*(e.flight?8:3))%2;
    if(kick&&!wing)pose=0;
    const [sx,sy,sw,sh,px,py]=cells[pose];
    c.save();c.translate(x,y);c.scale(-e.dir,1);c.globalAlpha*=1-ko;
    if(prep)warn(c,e);
    if(e.weapon==='flail'&&Number.isFinite(e.ballX)&&!ko)flail(c,e,x,y,pose);
    if(ko||e.phase==='stun'){
      c.translate(0,-42);c.rotate(ko?1.8*ko:.22);c.translate(0,42);
    }else if(kick&&(prep||attack)){
      c.translate(attack?-29:5,attack?-3:0);
      c.rotate(attack?-.19:.09);
      if(attack){
        poly(c,'#ff7033',-69,-46,-26,-68,-37,-51,-20,-42);
        poly(c,'#fff6b8',-64,-47,-30,-58,-31,-47);
      }
    }else if(attack&&e.weapon==='spear'){
      // La scia prosegue dalla punta disegnata fino alla portata dell’affondo.
      const tip=-(px-952)*scale;
      const front=-e.reach;
      if(front<tip){
        poly(c,'#ff9434',front-6,-52,tip+41,-60,tip+30,-45);
        poly(c,'#fff6cc',front,-52,tip+13,-55,tip+19,-49);
      }
    }else if(attack&&wing){
      poly(c,'#fad686',113,-112,21,-40,34,-63);
      poly(c,'#fffbcb',78,-96,-19,-44,27,-78);
    }
    if(!wing){
      const step=e.phase==='walk'?Math.sin(e.walk*1.6):0;
      c.transform(1,0,step*.061,1+.012*Math.sin(5*t+e.id),0,0);
    }
    if(e.flash>.04)c.filter='brightness(1.95) saturate(.5)';
    c.drawImage(images[name],sx,sy,sw,sh,(sx-px)*scale,(sy-py)*scale,sw*scale,sh*scale);
    c.restore();
  }
  function shot(c,q,t){
    const tint=q.good?'#75ffff':q.weapon==='star'?'#ffaffc':'#ffbd50';
    poly(c,q.good?'#65f7ffb0':'#ff7b3288',-69,2,-3,-4,-2,4);
    line(c,-43,-4,-18,-4,tint,1.4);
    if(q.weapon==='bow'){
      line(c,-31,0,8,0,'#1e092b',6);line(c,-32,0,9,0,'#ffa33c',3);
      poly(c,'#46153a',-3,-8,18,0,-3,8);
      poly(c,'#fffdf6',-1,-5,14,0,-1,5,3,0);
      poly(c,'#ffc661',-1,5,14,0,3,0);
      for(const d of [-1,1])poly(c,tint,-36,7*d,-25,7*d,-18,0,-30,0);
    }else if(q.weapon==='star'){
      c.rotate(17*t);
      for(let i=0;i<4;i++){
        c.rotate(Math.PI/2);
        poly(c,'#1f102e',-4,-6,5,-18,6,-5,6,6,-6,6);
        poly(c,'#f6fcff',-3,-4,4,-15,4,0);
        poly(c,'#9b93b9',4,-14,5,4,0,6);
      }
      poly(c,'#25103b',-3,-3,3,-3,3,3,-3,3);
    }else{
      c.rotate(12*t);
      line(c,-13,-9,16,12,'#230d2a',8);line(c,-13,-9,16,12,'#db873b',4);
      poly(c,'#170e25',-19,-7,-13,-18,-4,-9,9,-7,4,3,-5,12,-16,16,-14,6,-10,0);
      poly(c,'#aba8ca',-15,-8,-12,-15,-6,-10,5,-6,2,2,-6,9,-13,13,-8,0);
      poly(c,'#fffef2',-13,13,-3,3,5,-6,3,2,-5,10);
      line(c,-6,-8,-10,-3,'#ffd57b',3);
    }
  }
  window.Arsenal={draw,shot};
})();
