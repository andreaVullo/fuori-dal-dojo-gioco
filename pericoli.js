// Fuoco e trappole sono ancorati al piano di collisione. Il pennacchio
// sale dal bordo del braciere e non sposta mai il punto d'appoggio.
(() => {
  'use strict';
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  const tau=Math.PI*2;
  const frames=[];
  let light;
  const palette=['#bd122a','#ff3216','#ff6811','#ff9808','#ffcb14','#ffeb52','#fff7a4','#fffef2'];
  const tongues=[
    // ascissa alla base, quota, larghezza, fase
    [-.74,.44,.36,1.3],[-.43,.67,.40,3.8],[-.09,.94,.46,.2],
    [ .28,.71,.40,2.4],[ .63,.52,.34,4.7],[ .84,.32,.22,1.2]
  ];
  function box(c,x,y,w,h,color){
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  }
  function frame(t){
    const n=still.matches?0:Math.floor(t*23)%24;
    if(frames[n])return frames[n];
    const im=document.createElement('canvas'),c=im.getContext('2d');
    im.width=60;im.height=60;
    const a=tau*n/24;
    for(let i=0;i<60;i++){
      const z=(i+.5)/60;
      const wind=.066*Math.sin(a-z*6)+z*(.10+.10*Math.sin(10*z-2*a));
      const strength=new Float32Array(60);
      for(const [x,h,w,phase] of tongues){
        const height=h*(.92+.135*Math.sin(a*2+phase)+.055*Math.cos(a*3+phase*2));
        const v=z/height;
        if(v>1)continue;
        const sway=Math.sin(9*v-2*a+phase)*.11+Math.sin(15*v-3*a+phase)*.063;
        const center=x*(1-.18*v)+wind+v*sway;
        const taper=Math.max(.035,(1-v)**.73);
        const pulse=1+.22*Math.sin(17*v-3*a+phase)+.13*Math.sin(26*v-4*a+phase*2);
        const radius=w*taper*pulse;
        for(let j=0;j<60;j++){
          const dx=Math.abs((j-29.5)/22-center);
          if(dx>radius)continue;
          const heat=(1-dx/radius)**.5*(1.09-.76*v);
          strength[j]=Math.max(strength[j],heat);
        }
      }
      for(let j=0;j<60;j++){
        const u=(j-29.5)/22;
        // Une le lingue alla base, poi lascia tra loro canali più scuri.
        const bed=1.05-z*2.15-Math.abs(u-wind)**2*1.03+.12*Math.sin(u*11+z*13-2*a);
        const heat=Math.max(bed,strength[j]);
        if(heat>0){
          const index=Math.max(0,Math.min(7,Math.floor(heat*8.15-.52*z)));
          box(c,j,59-i,1,1,palette[index]);
        }else if(z>.45&&Math.abs(u-wind*1.9)<.35 &&
          Math.sin(u*11+2*a-z*9)+Math.cos(z*21-3*a)>.47){
          box(c,j,59-i,1,1,'#37152940');
        }
      }
    }
    frames[n]=im;
    return im;
  }
  // Alone morbido a goccia. Il bordo svanisce sia in alto sia ai lati.
  function backlight(){
    if(light)return light;
    light=document.createElement('canvas');
    light.width=84;light.height=80;
    const d=light.getContext('2d'),img=d.createImageData(84,80);
    for(let i=0;i<80;i++)for(let j=0;j<84;j++){
      const z=1-i/79;
      const u=Math.abs((j-41.5)/41.5);
      const edge=Math.max(0,1-u/(1-.49*z));
      const k=(i*84+j)*4;
      img.data[k]=255;img.data[k+1]=65+Math.round(54*(1-z));img.data[k+2]=12;
      img.data[k+3]=Math.round(210*edge**1.25*(1-z)**1.17);
    }
    d.putImageData(img,0,0);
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
    if(attached){
      // I piccoli focolai sulle maniche e sulle caviglie si assottigliano
      // anche verso il basso, senza il bordo piatto del braciere.
      c.beginPath();
      c.moveTo(x-w,y-h*1.3);
      c.lineTo(x+w*2,y-h*1.3);
      c.lineTo(x+w*2,y-h*.46);
      c.lineTo(x+w*.6,y);
      c.lineTo(x+w*.38,y-1);
      c.lineTo(x-w,y-h*.36);
      c.closePath();c.clip();
    }
    c.imageSmoothingEnabled=true;
    c.drawImage(backlight(),x-w*.72,y-h*1.22,w*2.44,h*1.22);
    c.imageSmoothingEnabled=false;
    const count=Math.max(1,Math.min(6,Math.round(w/(h*.88))));
    const span=w/count;
    for(let i=0;i<count;i++){
      const width=span*60/44;
      const height=h*(1+.07*Math.sin(i*3+now*7));
      const mid=x+span*(i+.5);
      c.drawImage(frame(now+.3*(i%3)+.19*(i%2)),Math.round(mid-width*.5),
        Math.round(y-height),Math.ceil(width),Math.ceil(height));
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
        flame(c,x,y+2,w,45,now);
        box(c,x,y,w,2,'#fff395');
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
