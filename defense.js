// La guardia copre soltanto il lato verso cui è rivolto il karateka.
// Il bordo bianco si consuma nello stesso intervallo della parata perfetta.
(() => {
  'use strict';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const tau=Math.PI*2;
  const shields=[];
  let world,pending,impact;
  const rim=y=>Math.round(38-20*(y/46)**2-8*(y/46)**6);
  function box(c,x,y,w,h,color){
    c.fillStyle=color;
    c.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function glow(c,x,y,r,color){
    const grad=c.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,color);
    grad.addColorStop(1,color.slice(0,7)+'00');
    box(c,x-r,y-r,2*r,2*r,grad);
  }
  function star(c,x,y,r,color){
    box(c,x-1,y-r,2,r*2,color);box(c,x-r,y-1,r*2,2,color);
    box(c,x-2,y-2,4,4,'#fff');
  }
  function shield(timed){
    const k=timed?1:0;
    if(shields[k])return shields[k];
    const panel=document.createElement('canvas'),d=panel.getContext('2d');
    panel.width=46;panel.height=96;
    for(let y=-46;y<=46;y+=2){
      const top=y+47,r=rim(y),l=Math.round(17-8*(y/46)**2);
      box(d,l-2,top,r-l+7,2,'#091441a4');
      box(d,l,top,r-l+2,2,timed?'#007bd993':'#004aba7a');
      box(d,l,top,1,2,'#70ffffab');
      // Scaglie della barriera, con tratteggio alternato sulle facce interne.
      const iy=(top-1)%10,h=Math.max(0,6-iy*1.5);
      for(let x=l+1;x<r-4;x++){
        const dx=(x+Math.floor(top/10)*6)%12;
        if(Math.min(dx,12-dx)===h)box(d,x,top,1,2,'#71fffba8');
      }
      box(d,r-4,top,7,2,'#2143ea');
      box(d,r-2,top,4,2,timed?'#69fdff':'#139bff');
      box(d,r,top,2,2,timed?'#fff':'#95faff');
      if(Math.abs(y)<37)box(d,r-5,top,1,2,'#70ffff9c');
    }
    shields[k]=panel;
    return panel;
  }
  function guard(c,p,t){
    const time=reduced.matches?0:t;
    const timed=p.parry>0;
    c.save();
    c.translate(Math.round(p.x),Math.round(p.y)-51);c.scale(p.dir,1);
    glow(c,28,0,49,timed?'#00ceff92':'#245fff61');
    c.drawImage(shield(timed),0,-47);
    if(timed){
      const span=Math.min(1,p.parry/.19)*44;
      for(let y=-span;y<=span;y+=2)box(c,rim(y),y,4,2,'#f1ffff');
      for(const d of [-1,1])star(c,rim(span)+1,span*d,5,'#8ffaff');
    }
    if(!reduced.matches){
      const v=42-84*((time*1.35)%1);
      star(c,rim(v),v,5,'#62eeff');
      for(let i=0;i<7;i++){
        const z=(time*1.77+i*.618)%1,y=45-z*90;
        box(c,rim(y)+4+(i*7)%10,y,2,3,i%2?'#59ddff':'#e0ffff');
      }
    }
    c.restore();
  }
  function event(type,data){
    if(type!=='effect'||(data.kind!=='perfect'&&data.kind!=='guard'))return false;
    // Un solo segnale leggibile anche contro una raffica di più proiettili.
    if(!pending||data.kind==='perfect')pending=data;
    return true;
  }
  function burst(c,o){
    const age=o.age,perfect=o.perfect;
    const life=age/(perfect?.58:.24);
    const tint=perfect?'#ffcd42':'#72faff';
    const x=o.x+o.dir*34,y=o.y;
    const muted=reduced.matches;
    c.save();
    c.translate(x,y);c.scale(o.dir,1);
    c.globalAlpha=Math.min(1,2*(1-life));
    glow(c,0,0,perfect?56:33,perfect?'#ffdf77ad':'#48cdffb3');
    if(!muted){
      const f=1-(1-life)**3;
      const r=9+f*(perfect?66:34);
      // Le schegge volano verso l'avversario, lasciando libero il volto.
      const n=perfect?19:10;
      for(let i=0;i<n;i++){
        const angle=i/(n-1)*3.95-2.13;
        const dist=(perfect?117:63)*f*(.57+.43*((i*.618)%1));
        const len=(1-life)*(i%3===0?19:11);
        const u=Math.cos(angle),v=Math.sin(angle);
        const px=u*dist,py=v*dist+age*age*214;
        const color=i%3===0?'#62f5ff':i%3===1?tint:'#fffde6';
        c.fillStyle=color;c.beginPath();c.moveTo(px,py);
        c.lineTo(px-u*len-v*1.75,py-v*len+u*1.75);
        c.lineTo(px-u*len+v*1.75,py-v*len-u*1.75);
        c.fill();
        if(perfect&&i%4===0)star(c,px,py,4,color);
      }
    }
    const flare=muted?.27:Math.max(0,1-age/.26);
    if(flare){
      const radius=7+flare*(perfect?26:14);
      for(let j=0;j<2;j++){
        c.beginPath();c.fillStyle=j?'#fffef3':tint;
        for(let i=0;i<24;i++){
          const a=i/24*tau+Math.PI*.09;
          const r=radius*(j?.67:1)*(i%2?.24:i%4?.52:1);
          c.lineTo(r*Math.cos(a),r*Math.sin(a));
        }
        c.fill();
      }
    }
    c.restore();
    if(perfect){
      c.save();
      const v=c.getTransform(),left=-v.e/v.a,right=(c.canvas.width-v.e)/v.a;
      const dy=muted?0:15*Math.min(1,life*2);
      const yy=Math.round(o.y<148?o.y+78:o.y-58-dy);
      const xx=Math.round(Math.min(right-56,Math.max(left+56,o.x+o.dir*12)));
      c.globalAlpha=Math.min(1,(1-life)*4);
      c.font='11px Arcade, monospace';c.textAlign='center';c.lineJoin='round';
      c.lineWidth=4;c.strokeStyle='#130d2d';c.strokeText('PERFETTA!',xx,yy);
      c.fillStyle='#ffed72';c.fillText('PERFETTA!',xx,yy);
      c.restore();
    }
  }
  function draw(c,g,dt){
    if(world!==g){
      world=g;impact=null;
    }
    const p=g.p;
    if(pending){
      const perfect=pending.kind==='perfect';
      if(!impact||perfect||!impact.perfect||impact.age>.38){
        const y=Math.min(p.y-27,Math.max(p.y-80,pending.y));
        impact={x:p.x,y,dir:p.dir,age:0,perfect};
      }
      pending=null;
    }
    if(p.guard)guard(c,p,g.t);
    if(impact){
      burst(c,impact);
      impact.age+=dt;
      if(impact.age>=(impact.perfect?.58:.24))impact=null;
    }
  }
  window.Defense={event,draw};
})();
