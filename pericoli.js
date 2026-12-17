// Il piede delle trappole resta fisso. I fronti caldi salgono e si separano.
(() => {
  'use strict';
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  const tau=Math.PI*2;
  const frames=[];
  let light;
  const palette=['#bd122a','#ff3216','#ff6811','#ff9808','#ffcb14','#ffeb52','#fff7a4','#fffef2'];
  function box(c,x,y,w,h,color){
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  }
  // Campo di calore periodico. Ogni lingua ha una radice ellittica,
  // una cresta mobile e una punta che può staccarsi mentre sale.
  const tongues=[
    [-.72,.44,.28,1.3],[-.43,.68,.37,4.1],[-.04,.94,.46,.2],
    [.33,.72,.36,2.4],[.68,.51,.28,4.7]
  ];
  function frame(t){
    const n=still.matches?0:Math.floor(t*30)%42;
    if(frames[n])return frames[n];
    const im=document.createElement('canvas'),c=im.getContext('2d');
    im.width=72;im.height=88;
    const a=tau*n/42;
    const field=new Float32Array(72);
    for(let i=0;i<88;i++){
      field.fill(0);
      const z=(i-2)/76;
      const wind=.042*Math.sin(a-z*6)+z*(.09+.13*Math.sin(10*z-2*a));
      for(const [x,h,w,phase] of tongues){
        const root=.16+.045*Math.cos(phase+2*a)+.035*Math.abs(x);
        const height=h*(.91+.135*Math.sin(2*a+phase)+.055*Math.cos(3*a+phase*2));
        const v=(z-root)/Math.max(.13,height-root);
        if(z<root-.142||v>1)continue;
        const u=Math.max(0,v);
        const wave=16*z-3*a+phase;
        const cx=x*(1-.2*u)+wind+u*(.155*Math.sin(10*z-2*a+phase)+.058*Math.sin(25*z-4*a+phase));
        const neck=1+u*.85*Math.sin(wave)+u*.47*Math.sin(26*z-5*a+phase*2);
        const radius=w*Math.pow(1-u,.62)*Math.max(0,neck);
        if(radius<=0)continue;
        const cap=(Math.min(0,z-root)/.142)**2;
        for(let j=0;j<72;j++){
          const d=((j-35.5)/27-cx)/radius;
          const heat=(1-cap-d*d)*(.92-.65*u);
          if(heat>field[j])field[j]=heat;
        }
      }
      for(let j=0;j<72;j++){
        const u=(j-35.5)/27;
        const bed=1.19-((z-.208+.029*Math.sin(7*u+2*a))/.195)**2-((u-wind)/.79)**2;
        const heat=Math.max(bed,field[j]);
        if(heat>0)box(c,j,87-i,1,1,palette[Math.min(7,Math.floor(heat*7.9))]);
      }
    }
    frames[n]=im;
    return im;
  }
  function backlight(){
    if(light)return light;
    light=document.createElement('canvas');
    light.width=84;light.height=80;
    const d=light.getContext('2d'),g=d.createRadialGradient(42,40,0,42,40,40);
    g.addColorStop(0,'#ffb517d9');g.addColorStop(.4,'#ff5a0e91');
    g.addColorStop(1,'#ff300000');d.fillStyle=g;d.fillRect(0,0,84,80);
    return light;
  }
  function embers(c,x,y,w,h,t,count,drift=10){
    if(still.matches)return;
    for(let i=0;i<count;i++){
      const age=(t*(1.06+(i%4)*.26)+i*.618)%1;
      const side=(i*.382+.23)%1;
      const px=x+w*side+age*(Math.sin(t*5+i)*6+drift);
      const py=y-h*(age*.9+.32);
      const size=i%2+1;
      box(c,px,py,size,2+size,age<.5?'#fff590':age<.76?'#ff8b16':'#de4925b3');
      if(i%4===0)box(c,px-1,py+size+2,1,2,'#ff5222a6');
    }
  }
  function flame(c,x,y,w,h,t,attached=false){
    if(!(w>0&&h>0))return;
    const now=still.matches?0:t;
    c.save();
    c.imageSmoothingEnabled=false;
    c.imageSmoothingEnabled=true;
    c.drawImage(backlight(),x-w*.61,y-h*1.10,w*2.22,h*1.60);
    c.imageSmoothingEnabled=false;
    const count=Math.max(1,Math.min(7,Math.round(w/(h*.84))));
    const span=w/count;
    for(let i=0;i<count;i++){
      const local=now+.37*(i%3)+.19*(i%2);
      const width=span*(count>1?1.52:1.32);
      const height=h*(1.14+.09*Math.sin(i*3+now*7));
      const mid=x+span*(i+.5);
      const lift=(attached?.035:.065)*h*(1+Math.sin(8*local));
      c.drawImage(frame(local),Math.round(mid-width*.5),Math.round(y-height-lift),
        Math.ceil(width),Math.ceil(height));
      if(!still.matches){
        // Faville a goccia con velocità di risalita indipendente.
        for(let j=0;j<3;j++){
          const life=(local*1.64+j*.384)%1;
          const dx=Math.cos(i+j*3+.4)*span*.37+life*span*.155*Math.sin(local*5);
          const cy=y-lift-h*(.42+.67*life);
          const r=Math.min(4,span*.133)*Math.sin(life*Math.PI);
          c.fillStyle=life>.72?'#f54217':j===1?'#ff8b0d':'#ffce26';
          c.beginPath();c.ellipse(mid+dx,cy,r*.7,r*1.67,.31*Math.cos(local*8+j),0,tau);c.fill();
        }
      }
    }
    embers(c,x,y,w,h,now,Math.min(18,Math.max(3,Math.floor(w*.16))));
    c.restore();
  }
  function trap(c,h,t,on){
    const x=Math.round(h.x),y=Math.round(h.y),w=Math.round(h.w);
    const spikes=h.kind==='spikes',now=still.matches?0:t;
    c.save();
    // Il fissaggio sotto il pavimento nasconde l'estremità inferiore
    // delle punte. Piastre e rivetti coprono anche i bordi della pietra.
    box(c,x-4,y,w+8,15,'#100d24');
    box(c,x-2,y+2,w+4,10,'#34334b');
    box(c,x-2,y+2,w+4,3,'#69647b');
    box(c,x,y,w,7,'#0d0a1a');
    if(spikes){
      const count=Math.max(3,Math.round(w/17));
      for(let i=0;i<count;i++){
        const l=Math.round(x+i*w/count),r=Math.round(x+(i+1)*w/count);
        const mid=Math.round((l+r)*.5);
        const size=Math.floor((r-l)*.5),height=28+(i%2)*2;
        for(let k=0;k<height+3;k++){
          const a=Math.round(size*k/(height+3));
          const v=y-height+k;
          box(c,mid-a-1,v,a*2+3,1,'#1b1128');
          if(k<1)continue;
          box(c,mid-a,v,a+1,1,k<15?'#fff8dd':'#b4d2ec');
          box(c,mid+1,v,a,1,k<12?'#8aaccf':'#515377');
          if(k>7)box(c,mid,v,1,1,'#fbffff');
          if(k>16)box(c,mid+a-1,v,2,1,'#35253f');
          if(k>23)box(c,mid-a,v,a*2,1,'#240f3e5e');
        }
        // Breve riflesso lungo il filo della punta.
        const glint=(now*.63+i*.177)%1;
        if(glint<.12){
          const u=mid-3,v=y-15+Math.round(glint*36);
          box(c,u-3,v,7,1,'#ffffff');box(c,u,v-3,1,7,'#ffffff');
        }
        box(c,l+2,y+5,r-l-4,5,'#1d1b32');
        box(c,l+4,y+6,r-l-8,2,'#8e90ad');
      }
    }else{
      for(let dx=3;dx<w-4;dx+=9){
        box(c,x+dx,y+4,6,6,'#160d20');
        box(c,x+dx,y+4,6,4,on?'#ff4c12':'#891c26');
        box(c,x+dx,y+4,5,2,on?'#ffce38':'#bf4027');
      }
      if(on){
        flame(c,x,y+1,w,45,now);
      }
      else{
        for(let j=2;j<w-3;j+=6){
          const a=Math.sin(now*9+j*1.4);
          box(c,x+j,y-1,4,3,a>.52?'#ffb32f':'#c53c24');
        }
        embers(c,x,y,w,10,now,5);
      }
    }
    box(c,x-4,y+2,w+8,2,'#92849b');
    box(c,x-2,y+12,w+4,1,'#585269');
    for(const u of [x-6,x+w-2]){
      box(c,u,y-1,8,15,'#161126');box(c,u+1,y,6,12,'#58607c');
      box(c,u+1,y,6,2,'#e0e6ea');box(c,u+2,y+5,4,4,'#161126');
      box(c,u+2,y+5,3,2,'#c7c2d0');
    }
    c.restore();
  }
  function burn(c,p,t){
    if(!(p.burn>0))return;
    const life=Math.min(1,p.burn/.77),fade=Math.min(1,life*2.8);
    const now=still.matches?0:t;
    const drift=Math.max(-1,Math.min(1,-(p.vx||0)/340)),dir=p.dir||1;
    c.save();c.globalAlpha*=fade;
    // Dal risvolto alla manica: i diversi focolai seguono il corpo,
    // mentre la punta di ogni fiamma si allunga contro il movimento.
    const spots=[[-22,9,16,38],[11,17,20,27],[-7,27,17,23],[-16,48,13,39],[17,58,9,16]];
    for(const [u,v,w,h] of spots){
      const twist=Math.sin(now*12+u);
      const dx=u*dir+4*twist+drift*4;
      const dy=v+Math.sin(now*7+u)*4;
      const height=h*(.61+life*.49+twist*.17);
      c.save();
      c.translate(p.x+dx,p.y-dy);
      c.transform(1,0,-drift*.8+.17*dir+.24*twist,1,0,0);
      flame(c,-w*.5,0,w,height,now+v*.03,true);
      c.restore();
    }
    embers(c,p.x-20,p.y-17,40,78,now,12,drift*44);
    c.restore();
  }
  window.Hazards={flame,trap,burn};
})();
