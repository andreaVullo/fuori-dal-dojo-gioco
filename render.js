(() => {
  'use strict';
  const canvas=document.getElementById('view'), ctx=canvas.getContext('2d',{alpha:false});
  const images={}, reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const titleArt=['wide','tall'];
  const names=[...titleArt,'valle0','protagonista','maschera','fronde','corsa','passi0','passi1','kitsune','tengu','tora','oni','valle1','valle2','valle3','valle4','alba','ritorno','acrobazie','cielo','tori','kiba','ryu','armi','volti','karate','arco','spada','lancia','passo','volo','basso','drago'];
  const versions={"acrobazie":"36c926aa09","alba":"2b73036587","arco":"76cc3e4fda","armi":"fc8803b61d","basso":"5fd954daf4","cielo":"d77b9276bc","corsa":"21b9abce29","drago":"88dc60e905","fdd":"670343125b","fronde":"d65324b7e9","karate":"b744cced3c","kiba":"d317daf845","kitsune":"8900d24187","lancia":"2f1d14ed3d","maschera":"74bbd79a14","oni":"3e16503da5","passi0":"f15609cd09","passi1":"cfb09d2ba6","passo":"7076e969a5","protagonista":"b87cca86de","ritorno":"ecb30ee6c3","ryu":"db8c8736d0","spada":"889250d512","tall":"fa9df27083","tengu":"2bc1b59625","tora":"2578c0e72c","tori":"8350313bc0","valle0":"146f8c4c97","valle1":"33fe4b42e7","valle2":"7fe47a98a1","valle3":"3aae4c0761","valle4":"cfed0fb976","volo":"45ee386dfd","volti":"d1834499d6","wide":"3d7f49adfc"};
  const loading=names.map(name=>new Promise((resolve,reject)=>{
    const im=images[name]=new Image();
    im.fetchPriority=titleArt.includes(name)?'high':'low';
    im.onload=resolve;im.onerror=()=>reject(new Error(name));
    im.src=name+'.webp?v='+versions[name];
  }));
  const ready=Promise.all(loading), preview=Promise.all(loading.slice(0,titleArt.length));
  const {draw:icon,dimensions}=DojoPixel;
  const {py,fireOn,nearest}=Kumite;
  const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
  let W,H,scale,portrait,cam=0,rise=0,mode='',time=0,shake=0;
  let fx=[],outfit={};
  const terrain=new Map();
  const sky=['#231643','#153643','#120f40','#23285d','#321027'];
  function resize(playing) {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const dpr=Math.min(devicePixelRatio||1,2.25,2250/Math.max(w,h));
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    portrait=w/h<1;
    scale=playing?Math.min(canvas.width/565,canvas.height/540):canvas.height/540;
    W=canvas.width/scale;H=canvas.height/scale;
    mode=playing?'world':'menu';terrain.clear();
    ctx.setTransform(scale,0,0,scale,0,0);ctx.imageSmoothingEnabled=false;
  }
  function footIcon(kind,x,y,s,t=0,on=false){
    icon(ctx,kind,x,y-dimensions(kind,s,on).height/2,s,t,on);
  }
  function text(str,x,y,size,color='#ffde71',align='center'){
    ctx.save();ctx.textAlign=align;ctx.textBaseline='middle';ctx.lineJoin='round';
    ctx.font=size+'px Arcade, monospace';ctx.strokeStyle='#160b26';ctx.lineWidth=Math.max(2.6,size*.29);
    ctx.strokeText(str,Math.round(x),Math.round(y+1));ctx.fillStyle=color;
    ctx.fillText(str,Math.round(x),Math.round(y));ctx.restore();
  }
  function box(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))}
  function polygon(fill,...points){
    ctx.fillStyle=fill;ctx.beginPath();
    for(let i=0;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
    ctx.closePath();ctx.fill();
  }
  function aura(x,y,r,color){
    const glow=ctx.createRadialGradient(x,y,0,x,y,r);glow.addColorStop(0,color);glow.addColorStop(1,color.slice(0,7)+'00');
    box(x-r,y-r,2*r,2*r,glow);
  }
  // Piccole sequenze disegnate su una griglia di pixel. La fase è ciclica:
  // una volta generati i fotogrammi, ogni proiettile usa la stessa animazione.
  const atlas=new Map(),tau=Math.PI*2;
  const fireColors=['','#ae163c','#f92f25','#ff6211','#ffa514','#ffe03c','#fff692','#fffde8'];
  const kiColors=['','#481bae','#2636fd','#136dff','#08c6fa','#44f8ff','#baffff','#ffffff'];
  function sprite(kind,t){
    const i=reduced.matches?0:Math.floor(t*28)%16,key=kind*16+i;
    if(atlas.has(key))return atlas.get(key);
    const im=document.createElement('canvas'),d=im.getContext('2d');
    const colors=kind===0?kiColors:fireColors;
    im.width=84;im.height=38;
    const a=i/16*tau;
    for(let y=0;y<im.height;y++){
      for(let x=0;x<im.width;x++){
        let value=0;
        {
          const u=(65-x)/60,v=(y-18.5)/12;
          const frac=Math.max(0,u);
          const roll=a-14*u;
          const dy=v-frac*.25*Math.sin(roll)-.06*Math.cos(a*2-21*u);
          // Nucleo a goccia, due scie turbolente e bordi di plasma separati.
          const radius=u<0?1-u*u*24:Math.pow(Math.max(0,1-u),2);
          const knot=.055*Math.sin(8*v+roll)+.055*Math.cos(21*u-6*v-a);
          value=radius-dy*dy*1.1+knot-.28*Math.max(0,u-.45);
          if(u>=0){
            for(const sign of [-1,1]){
              const center=sign*(.39+.61*(1-u)+.16*Math.sin(roll+sign*2)+u*.28*Math.sin(6*u-a));
              const side=.54-u*.73+.12*Math.sin(roll+sign*3)-Math.abs(v-center)*1.6;
              value=Math.max(value,side);
            }
            value=Math.max(value,.86-u-.11*Math.sin(roll)-Math.abs(dy)*2.1);
          }
        }
        if(value<=0)continue;
        const k=1+Math.min(6,Math.floor(value*7.8));
        d.fillStyle=colors[k];d.fillRect(x,y,1,1);
      }
    }
    atlas.set(key,im);
    return im;
  }
  function glint(x,y,r,col){
    box(x-1,y-r,2,r*2,col);box(x-r,y-1,r*2,2,col);
    box(x-2,y-2,4,4,'#fffffc');
  }
  function ring(x,y,r,ry,col,width=2,from=0,to=tau,tilt=0){
    if(r<=0||ry<=0)return;
    ctx.beginPath();ctx.ellipse(x,y,r,ry,tilt,from,to);
    ctx.lineWidth=width;ctx.strokeStyle=col;ctx.stroke();
  }
  function energy(q,t){
    const good=q.good,power=q.power||0;
    const size=(good?1: .76)*(1+power*.54);
    const col=good?'#33e8ff':'#ff7514',hot=good?'#e1fdff':'#fff895';
    const cycle=reduced.matches?0:t;
    ctx.scale(size,size);
    const extend=good?1+power*.19:.83;
    if(q.slam)ctx.scale(1.48,.78);
    aura(-23,0,85,col+'ce');
    aura(-63,0,64,good?'#2a46ff8c':'#f8321279');
    ctx.drawImage(sprite(good?0:1,t),-130*extend,-38,168*extend,76);
    for(let i=0;i<13;i++){
      const z=(cycle*2.7+i*.618)%1,sign=i%2?1:-1;
      const x=-z*135+14,y=sign*(16+z*13+9*Math.sin(i*3.71+z*3));
      const len=(i%3+1)*6*(1-z)+2;
      if(i%5===0)glint(x,y,2+(1-z)*3,col);
      else box(x-len,y,len,i%3===0?3:2,i%2?col:hot);
    }
    if(q.charged){
      const ph=Math.floor(cycle*20);
      for(const s of [-1,1]){
        let px=24,py=0;
        for(let i=1;i<=17;i++){
          const x=22-i*8,y=s*(18+Math.sin(i*.31)*12+Math.sin(i*14+ph*2.7)*5);
          polygon('#58ffff',px,py-2,x,y-1,x,y+1,px,py+2);
          polygon('#fff',px,py-1,x,y,px,py+1);px=x;py=y;
        }
      }
    }
  }
  function flames(x,y,w,h,t){
    Hazards.flame(ctx,x,y,w,h,t);
  }
  const pivots={
    protagonista: [[240,495,480],[220,495,480],[154,495,480],[222,496,480],[221,497,480],[190,496,480]],
    maschera: [[238,490,480],[260,490,480],[306,493,480],[238,503,494],[242,503,480],[255,504,492]],
    kitsune: [[231,495,490],[231,495,490],[290,495,490],[218,504,498],[206,503,484],[228,505,493]],
    tengu: [[237,493,487],[252,493,487],[301,496,487],[237,505,497],[220,503,483],[241,507,495]],
    tora: [[239,496,490],[247,496,490],[307,496,490],[237,505,498],[226,503,482],[243,508,495]],
    oni: [[238,492,485],[256,491,485],[310,496,485],[231,504,495],[222,504,485],[250,508,495]]
    ,corsa:[[247,433,457],[247,464,457],[247,460,457],[249,461,461],[247,474,465],[247,480,465]]
  };
  function fighter(name,pose,x,y,h,dir=1,opacity=1,angle=0,blink=false){
    const [cx,cy,u]=pivots[name][pose],s=h/u;
    const left=name!=='protagonista' && name!=='corsa';
    const sheet=!left && window.Obi ? Vesti.sheet(name,Obi.sheet(name,images[name]),outfit) : images[name];
    ctx.save();
    ctx.globalAlpha*=opacity;
    ctx.translate(x,y);
    ctx.scale(dir*(left?-1:1),1);
    if(angle){ctx.translate(0,-h*.4);ctx.rotate(angle);ctx.translate(0,h*.4)}
    if(blink)ctx.filter='brightness(1.95) saturate(.5)';
    const row=pose>=3?1:0,c=pose%3;
    const cuts=!row && name==='kitsune'?[0,497,995,1536]:!row && name==='tengu'?[0,490,1002,1536]:[0,512,1024,1536];
    const sx=cuts[c],sw=cuts[c+1]-sx;
    let sy=row*512,sh=512;
    if(name==='corsa'&&c===0){sy=row?480:0;sh=row?544:480}
    ctx.drawImage(sheet,sx,sy,sw,sh,(sx-c*512-cx)*s,(sy-row*512-cy)*s,sw*s,sh*s);
    ctx.restore();
  }
  function shadow(x,y,h){
    ctx.fillStyle='#0a051dbb';ctx.beginPath();ctx.ellipse(x,y+1,h*.43,h*.034,0,0,Math.PI*2);ctx.fill();
  }
  // Motivi su scala di un pixel logico, precalcolati per ogni tratto del livello.
  function tile(w,ground,biome,kind) {
    const key=[w,ground,biome,kind].join('/');
    if(terrain.has(key))return terrain.get(key);
    const img=document.createElement('canvas'),d=img.getContext('2d');
    img.width=Math.ceil(w/2);img.height=ground?167:19;
    const n=img.width;
    let seed=w*191+biome;
    const rand=k=>(seed=Math.imul(seed,1664525)+1013904223>>>0)%k;
    function rect(x,y,a,b,c){d.fillStyle=c;d.fillRect(Math.round(x),y,Math.round(a),b)}
    const ink='#100c24';
    const rock=[
      ['#191330','#372048','#613153','#a95754','#ffe288','#ef9950','#a34933'],
      ['#0c182b','#142941','#205065','#397778','#eaff92','#8fcc52','#437b43'],
      ['#0f1028','#281930','#562339','#a8483c','#ffc371','#db7345','#8d3438'],
      ['#121333','#252459','#454888','#8b8fcc','#fffaff','#b5deff','#739fdf'],
      ['#180c24','#33152d','#673040','#a24538','#ffe497','#ff8434','#dc3d2c']
    ][biome];
    const [deep,base,side,light,hi,mid,dark]=rock;
    if(ground){
      rect(0,0,n,167,ink);
      for(let y=10;y<165;y+=10){
        for(let x=rand(16)-16;x<n;){
          let b=12+rand(18);
          let shaded=rand(3)||y>46;
          rect(x,y,b-1,9,shaded?deep:base);
          rect(x+1,y,b-3,rand(3)+4,shaded?base:side);
          rect(x+1,y,b-4,1,shaded?side:light);
          rect(x+1,y,1,5,side);rect(x+3,y+1,rand(b-7),1,side);
          rect(x+rand(b-6),y+5,4,1,base);
          rect(x,y,1,1,ink);rect(x+b-2,y+8,1,1,ink);
          x+=b;
        }
      }
      if(biome===0||biome===2){
        for(let x=8;x<n;x+=58){
          rect(x,0,10,160,ink);rect(x+2,7,6,156,'#47213b');rect(x+3,4,2,128,'#8e3439');
          rect(x-2,10,14,4,ink);rect(x,10,10,1,'#b55d46');rect(x+3,11,3,2,'#69333b');
          for(let i=0;i<11;i++){rect(x+8+i*2,24-i,4,3,ink);rect(x+8+i*2,24-i,3,1,side)}
        }
        rect(0,8,n,3,ink);rect(0,7,n,1,'#633548');
      }
      for(let x=1;x<n-2;x+=rand(14)+3){
        const len=2+rand(biome===1?20:7);
        for(let k=0;k<len;k+=2){
          const c=rand(3);
          rect(x+c,5+k,2,2,k<5?dark:side);
          rect(x+c-1,4+k,1,2,k<5?mid:light);
        }
      }
      const fog=d.createLinearGradient(0,9,0,80);fog.addColorStop(0,'#08062000');fog.addColorStop(1,'#09051ef7');
      rect(0,6,n,161,fog);
    }else{
      rect(1,1,n-2,11,ink);rect(0,1,n,9,ink);
      rect(3,8,n-6,5,ink);rect(6,11,n-12,3,deep);
      rect(3,9,n-6,2,side);
      for(let x=4;x<n-6;x+=8){
        rect(x,8,4,4,ink);rect(x+1,8,2,3,light);rect(x,8,4,1,dark);
      }
      for(const x of [6,n-11]){
        rect(x,8,5,8,ink);rect(x+1,9,3,4,'#af5037');rect(x+1,13,3,1,'#ffb84d');
      }
      if(kind==='moving')for(const x of [n/2-4,n/2+3]){
        rect(x,9,2,3,'#1ea8ca');rect(x+1,8,1,3,'#85ffff');
      }
    }
    const edge=kind==='moving'?['#bafbff','#28cce4','#1473a0']:kind==='crumble'?['#ffb66d','#eb5a32','#93303c']:[hi,mid,dark];
    rect(0,0,n,7,ink);rect(1,1,n-2,5,edge[2]);rect(1,1,n-2,3,edge[1]);rect(1,0,n-2,1,edge[0]);
    for(let x=0;x<n;){
      const size=rand(12)+10;
      rect(x,1,1,4,dark);rect(x+2,1,rand(6)+1,1,edge[0]);rect(x+3,3,rand(6)+2,1,edge[2]);
      rect(x+1,5,rand(5)+1,1,light);
      if(kind==='crumble')for(let k=0;k<8;k++)rect(x+(k>>1)%2,k,1,1,ink);
      if(biome===3)rect(x+rand(4),3,3,rand(6)+1,'#cee6ff');
      x+=size;
    }
    terrain.set(key,img);return img;
  }
  function floor(x,y,w,kind,b){
    const base=kind==='ground',img=tile(w,base,b,kind);
    ctx.drawImage(img,x,y,w,img.height*2);
  }
  function surface(f,x,y,t){
    const w=f.w,mid=x+w*.5;
    if(reduced.matches)t=0;
    if(f.surface==='conveyor'){
      const d=Math.sign(f.flow);
      box(x,y,w,14,'#170f2c');box(x+2,y,w-4,2,'#fff191');
      const offset=(Math.abs(f.flow)*t)%25;
      for(let k=offset+7;k<w-7;k+=25){
        const u=x+(d>0?k:w-k);
        for(let i=0;i<5;i++)box(u-d*Math.abs(i-2)*3,y+3+i*2,5,2,'#ffb127');
      }
      for(const u of [x+2,x+w-11]){
        box(u,y+4,9,8,'#a35937');box(u+2,y+5,5,5,'#ffcd55');
      }
    }else if(f.surface==='spring'){
      const lift=7+Math.sin((f.bounce||0)*12)*10;
      box(x+1,y+1,w-2,14,'#1b1030');
      for(let k=11;k<w-11;k+=23){
        const u=x+k;
        for(let i=0;i<3;i++){
          const v=y+11-i*lift*.4;
          box(u-7+(i%2)*2,v,13,3,'#25cd7d');box(u-4+(i%2)*2,v,5,2,'#d7ff70');
        }
      }
      const h=y+4-lift*.63;
      box(x,h-2,w,6,'#147969');box(x,h-3,w,3,'#bfff48');
      for(const u of [mid-19,mid,mid+19]){
        const yy=h-10+Math.round(Math.cos(t*7)*2);
        for(let i=-2;i<=2;i++)box(u+i*3-3,yy+Math.abs(i)*3-2,7,8,'#103a3c');
        for(let i=-2;i<=2;i++)box(u+i*3-1,yy+Math.abs(i)*3,3,4,'#e1ff72');
      }
    }else if(f.surface==='ice'){
      box(x,y,w,13,'#295ad0');box(x,y+1,w,7,'#57dfff');box(x,y,w,2,'#efffff');
      for(let k=5;k<w-11;k+=29){
        for(let i=0;i<4;i++)box(x+k-i*2,y+2+i*2,7,2,'#edffff');
        const h=7+(k*37)%15;
        polygon('#78dfff',x+k+3,y+9,x+k+8,y+9+h,x+k+12,y+9);
        polygon('#dffaff',x+k+3,y+9,x+k+8,y+9+h,x+k+8,y+9);
      }
      if(!reduced.matches)glint(x+(t*.4%1)*w,y+2,6,'#fff');
    }else if(f.kind==='moving'){
      const dy=Math.cos(t*f.speed+f.phase);
      box(mid-9,y+6,18,14,'#153052');
      for(let i=0;i<4;i++)box(mid-1-i*2,y+8+(dy<0?i:3-i)*2,2+i*4,2,'#85ffff');
      const a=f.y-f.amp+12;
      for(const u of [x+4,x+w-6]){
        for(let k=a;k<a+f.amp*2;k+=8)box(u,k,2,4,'#aafaff80');
      }
    }
  }
  function tree(b,x,y,h,dir=1){
    const index=[0,1,0,2,3][b],im=images.fronde,tile=im.width/2;
    ctx.save();ctx.translate(x,y);ctx.scale(dir,1);
    const off=(index%2)*tile+(index===1?16:0);
    ctx.drawImage(im,off,index<2?0:tile,tile-(index===1?16:0),tile,-h*.46,-h,h,h);
    ctx.restore();
  }
  function fence(x,y,w,b){
    const bright=b===1?'#8f9762':'#df5744';
    const shade=b===1?'#325048':'#862438';
    for(let k=0;k<w;k+=9) {
      box(x+k,y-27,3,28,'#211334');box(x+k,y-22,1,23,shade);
    }
    for(const dy of [29,11]){
      box(x-1,y-dy,w+2,6,'#1f1028');box(x,y-dy,w,3,shade);
      box(x,y-dy,w,1,b===3?'#e7faff':bright);
    }
    for(let k=0;k<w;k+=76){
      box(x+k-3,y-34,8,35,'#201026');box(x+k-1,y-31,3,31,shade);
      box(x+k-4,y-35,10,4,'#130f28');box(x+k-3,y-35,8,2,'#e49853');
    }
  }
  function post(x,y,dir,t,h=108){
    box(x-4,y-h-8,8,h+9,'#17112b');box(x-2,y-h-8,3,h+8,'#893442');
    box(x-5,y-h+5,11,3,'#ff9b4a');box(x-5,y-14,11,4,'#483055');
    const start=dir===1?x-11:x-37;
    box(start,y-h,49,7,'#210e25');box(start,y-h,49,2,'#c55339');
    box(x+dir*27,y-h+6,2,11,'#211125');
    icon(ctx,'lamp',x+dir*27,y-h+36,43,t,true);
  }
  function skybox(idx,t,camera,menu=false){
    const im=images['valle'+idx];
    const h=menu?H:Math.max(H,540);
    const w=Math.max(W,h*(menu?2.16:2.25));
    const offset=menu?W*.5-w*.45:(W-w)*.28-camera*.135;
    const key=Math.floor(-offset/w);
    for(let i=key;i<=key+2;i++){
      const left=Math.round(offset+w*i);
      ctx.save();if(i%2){ctx.translate(left+w,0);ctx.scale(-1,1)}else ctx.translate(left,0);
      ctx.drawImage(im,0,0,Math.ceil(w)+1,h);ctx.restore();
    }
    let grad=ctx.createLinearGradient(0,0,0,H);
    grad.addColorStop(0,'#14082277');grad.addColorStop(.32,'#14082200');grad.addColorStop(.58,'#160d2700');grad.addColorStop(1,sky[idx]);
    box(0,0,W,H,grad);
  }
  function weather(t,b,offset=0){
    const cols=[['#ffb6d2','#ffdeaf','#fc84b9'],['#caff77','#ffffaa','#adedef'],['#ffac1f','#ffde91','#f87137'],['#ffffff','#cce6ff','#f2efff'],['#ff6523','#ffa625','#ffe683']][b];
    const up=b===2||b===4;
    for(let i=0;i<48;i++){
      const x=((i*.6183*W+Math.cos(i+t*1.3)*18+t*(i%4+6)*3-offset*.25)%(W+15)+W+15)%(W+15)-7;
      let y=((i*.7417*H+t*(i%4+3)*9)%H);
      if(up)y=H-y;
      const s=i%4===0?2:1;
      box(x,y,s*1.5,s,cols[i%3]);if(!up&&i%2===0)box(x-s,y+s,s*1.6,s,cols[(i+2)%3]);
    }
  }
  // Secondo passaggio nello stesso ambiente: cambiano luce e meteo.
  // La nebbia resta dietro le superfici percorribili.
  function atmosphere(t,b,offset,second,arena){
    if(reduced.matches)t=0;
    if(second){
      const tint=ctx.createLinearGradient(0,0,0,H);
      tint.addColorStop(0,['#22014cb5','#082559b0','#25135b78','#0b2159a4','#350617a8'][b]);
      tint.addColorStop(.68,['#62134b58','#107b8869','#14137662','#5292e359','#fc430418'][b]);
      tint.addColorStop(1,'#0e092944');
      box(0,0,W,H,tint);
    }
    if(b===0||b===1&&!second){
      const x=W+124-((t*32+offset*.13+255)%(W+250));
      for(let i=0;i<5;i++){
        const u=x+i*23,v=H*.31+Math.sin(t*1.24+i)*4+Math.abs(i-2)*7;
        const flap=Math.sin(t*5+i*1.8);
        for(let d=-3;d<=3;d++)box(u+d*2,v-Math.abs(d)*flap*1.55,3,2,'#241738ba');
      }
    }
    if(b===2){
      for(let i=0;i<9;i++){
        const x=((i*.6183*W+Math.sin(i+t)*9+offset*-.22)%(W+40)+W+40)%(W+40)-20;
        const y=H*.58-((t*(5+i%3)+i*98)%(H*.59));
        if(y<55)continue;
        const s=i%2?.8:1.28;
        ctx.globalAlpha=Math.min(.94,(y-55)/53);
        aura(x,y,23*s,second?'#95ecff93':'#ff9649ac');
        box(x-4*s,y-6*s,8*s,10*s,second?'#61c2fe':'#ff8635');
        box(x-3*s,y-4*s,6*s,7*s,second?'#deffff':'#ffd370');
        box(x-3*s,y+4*s,6*s,2*s,'#68404b');
      }
      ctx.globalAlpha=1;
    }
    if(second&&!reduced.matches){
      if(b===1||b===3)for(let i=0;i<92;i++){
        const rain=b===1;
        const dx=t*(rain?115:75);
        const x=(i*W*.61711+dx+offset*.27)%(W+30)-15;
        const y=(i*H*.73427+t*(rain?550:44+i%6*5))%H;
        if(rain)polygon('#bee9ff6b',W-x,y,W-x-3,y+15,W-x-4,y+15);
        else box(W-x+Math.sin(i+t*2)*4,y,2+i%3,2+i%3,'#f8feffac');
      }
      if(b===4)for(let i=0;i<15;i++){
        const x=(W+i*W*.3741+t*14+offset*.06)%W;
        const y=H*(.4+.12*Math.sin(i+3*t*.16));
        aura(x,y,35+11*Math.sin(t+i),'#ff612b38');
      }
    }
    if(arena>1){
      const v=ctx.createRadialGradient(W*.5,H*.59,H*.16,W*.5,H*.59,Math.max(W,H)*.65);
      v.addColorStop(0,'#1f001800');
      v.addColorStop(1,arena===3?'#290523a6':'#13051674');
      box(0,0,W,H,v);
    }
  }
  // La regia mantiene il volto nello stesso punto mentre la finestra cambia formato.
  function menu(t){
    if(mode!=='menu')resize(false);
    const vertical=W<H,im=images[vertical?'tall':'wide'];
    if(reduced.matches)t=7;
    const frame=im.naturalWidth/im.naturalHeight;
    const z=1.008+.065*Math.exp(-t*1.52)+.004*(1+Math.sin(.44*t));
    const sw=Math.max(W,H*frame)*z,sh=sw/frame;
    const xx=(W-sw)*(vertical?.5:.757),yy=(H-sh)*(vertical?.37:.217);
    ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='medium';
    ctx.drawImage(im,xx,yy,sw,sh);
    const glow=.5+.3*Math.sin(t*1.8);
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=glow;
    const eyeX=vertical?[.755,.858]:[.487,.545],eyeY=vertical?[.338,.314]:[.11,.075];
    for(let i=0;i<2;i++)aura(xx+sw*eyeX[i],yy+sh*eyeY[i],sh*.028,'#ff522147');
    ctx.globalAlpha=1;
    const shade=ctx.createLinearGradient(0,0,0,H);
    shade.addColorStop(0,'#00051347');shade.addColorStop(.52,'#00041600');
    shade.addColorStop(.89,vertical?'#000615a4':'#00041320');shade.addColorStop(1,'#020514bb');
    ctx.globalCompositeOperation='source-over';box(0,0,W,H,shade);
    if(!vertical){
      const edge=ctx.createLinearGradient(0,0,W*.6,0);
      edge.addColorStop(0,'#04091777');edge.addColorStop(.42,'#05071a40');edge.addColorStop(1,'#05071a00');
      box(0,0,W*.6,H,edge);
    }
    // Braci a velocità diverse e petali che cadono in primo piano.
    for(let i=0;i<(vertical?36:78);i++){
      const s=.45+(i*.712%1)**3*1.94;
      const flake=i%7===0;
      const life=(i*.382+t*s*(flake?.049:.083))%1;
      const x=(((i*.618+life*.35+.011*Math.sin(t+i))%1)*1.22-.12)*W;
      const y=H*(flake?life:1-life);
      ctx.save();ctx.translate(x,y);
      ctx.globalAlpha=(.36+.63*Math.sin(Math.PI*life))*Math.min(1,s);
      if(flake){
        ctx.rotate(Math.sin(i+t*2)*.82-.6);
        ctx.scale(s,s*(.42+.45*Math.sin(i+t*2)));
        ctx.fillStyle=i%2?'#ff8b89':'#f44944';ctx.beginPath();
        ctx.moveTo(-8,0);ctx.quadraticCurveTo(-3,-8,7,-1);ctx.lineTo(5,0);
        ctx.lineTo(7,1);ctx.quadraticCurveTo(1,6,-8,0);ctx.fill();
        polygon('#ffc5aab3',-8,0,3,-2,7,-1);
      }else{
        ctx.globalCompositeOperation='lighter';
        ctx.rotate(-.8+.32*Math.sin(i+t));
        aura(0,0,s*5.7,'#ff36097a');
        polygon(i%2?'#ff7745':'#ffd693',-s*3,0,0,-s*.55,s*2,0,0,s*.65);
      }
      ctx.restore();
    }
    ctx.restore();
  }
  function speedLines(x,y,dir,t,amount,col){
    if(reduced.matches||amount<=0)return;
    for(let i=0;i<11;i++){
      const z=(t*4+i*.617)%1,dx=dir*(12+z*79)*amount;
      const h=y-14-i*7+(i%2)*2;
      const len=(20+(i%4)*13)*(1-z)*amount;
      ctx.globalAlpha=amount*(1-z);
      box(x-dx-dir*len,h,dir*len,i%2?2:3,i%3?col:'#fff');
    }
    ctx.globalAlpha=1;
  }
  function charge(p,t){
    const power=p.charge,up=p.attack?.aim,x=p.x+p.dir*(up?43:38),y=p.y-(up?100:75);
    const over=p.attack.dragonCharge||0,ready=p.attack.ready;
    const r=6+power*15+over*7;
    if(reduced.matches)t=0;
    if(over){
      // Scintille risucchiate verso le mani nella seconda fase di carica.
      for(let j=0;j<20;j++){
        const a=j*2.39+t,u=(1+j*.618-t*2%1)%1;
        const dx=Math.cos(a),dy=Math.sin(a)*.74;
        const near=r*.76+u*95,far=near+over*32*(1-u);
        polygon(j%3?'#ffc232':'#ffffbf',x+dx*near,y+dy*near,x+dx*far-dy*3,y+dy*far+dx*3,x+dx*far,y+dy*far);
      }
      const by=p.y-128;
      box(p.x-42,by-4,84,10,'#170d27');box(p.x-40,by-2,80,6,'#653653');
      box(p.x-40,by-2,80*over,6,'#ffa718');box(p.x-40,by-2,80*over,2,'#fff79a');
      text(ready?'RILASCIA':'DRAGO',p.x,by-14,10,ready?'#ffeb86':'#fff');
    }
    aura(x,y,r*1.72,over?'#ffc82fcd':'#47e3ffae');
    for(let i=0;i<11;i++){
      const z=(i*.382+t*2)%1,dist=r+z*48;
      const angle=i*2.9+t*2+z;
      const u=x+Math.sin(angle)*dist,v=y+Math.cos(angle)*dist;
      box(u,v,3,3,'#fff');
      box(u+1,v+2,4,2,'#24d9ff');
    }
    for(const [k,ink] of [[1,over?'#ed790d':'#3a63ff'],[.86,over?'#ffe956':'#44f6ff'],[.65,'#fff']]){
      for(let v=-Math.floor(r*k/2)*2;v<=r*k;v+=2){
        const w=Math.sqrt(Math.max(0,r*r*k*k-v*v));
        box(x-w,y+v,w*2,2,ink);
      }
    }
    glint(x+r*.51,y-r*.61,r*.54,'#fff');
  }
  function dragon(p,ray){
    const {x,y,length,age,end,angle}=ray;
    const still=reduced.matches,t=still?0:age;
    const rush=still?0:Math.sin(t*24);
    const force=Math.min(1,.26+age*7),fade=Math.min(1,(1-end)*2.6);
    ctx.save();ctx.translate(x,y);ctx.scale(p.dir,1);ctx.rotate(angle);
    ctx.globalAlpha=fade;
    const width=force*(32+3*rush+23*Math.sin(end*Math.PI));
    const tip=Math.min(169+12*rush+Math.max(0,age-1.42)*148,length*.94);
    const flare=ctx.createLinearGradient(0,-width*2.8,0,width*2.8);
    for(const [u,col] of [[0,'#1c49ff00'],[.32,'#116dffb8'],[.5,'#77feffff'],[.68,'#116dffb8'],[1,'#1c49ff00']])flare.addColorStop(u,col);
    box(0,-width*2.8,length,width*5.6,flare);
    // Ogni impatto si propaga dal pugno fino alla punta dell'onda.
    const step=7,cols=Math.ceil(length/step);
    function edge(i,side){
      const u=i*step,f=u*.025-23*t;
      const variation=.12*Math.sin(f+side)+.085*Math.cos(2.15*f-side)+.05*Math.sin(13*i+35*t);
      const pulse=1+.22*Math.max(0,Math.sin(.016*u-t*24))**4;
      return side*width*(1+variation)*pulse*Math.min(1,.32+u/106,.5+(length-u)/100);
    }
    const upper=[],lower=[];
    for(let i=0;i<=cols;i++){upper.push(edge(i,-1));lower.push(edge(i,1))}
    for(const [scale,color] of [[1.24,'#3126d7'],[1.13,'#0660f8'],[.99,'#08ddff'],[.72,'#95fffc'],[.54,'#fffef1']]){
      ctx.beginPath();
      for(let i=0;i<=cols;i++)ctx.lineTo(i*step,Math.round(upper[i]*scale));
      for(let i=cols;i>=0;i--)ctx.lineTo(i*step,Math.round(lower[i]*scale));
      ctx.fillStyle=color;ctx.fill();
    }
    for(let i=0;i<53;i++){
      const u=(t*1.57+i*.618)%1,px=u*length,side=i%2?1:-1;
      const py=width*side*(.66+(i%7)*.176+.13*Math.cos(i+t*20));
      const size=Math.min(px,(16+i%7*9)*force);
      polygon(i%4?'#ebffff':'#ffce38',px-size,py+side*2,px,py-side*3,px+6,py);
      if(i%6===1)glint(px,py*1.25,4,'#ffe275');
    }
    // Le due creste dorate lasciano visibile il nucleo bianco del fascio.
    for(const side of [-1,1]){
      let prev=0;
      for(let i=1;i<=cols;i++){
        const u=i*step,f=u*.033-18*t+side*1.6;
        const v=side*width*(.96+.34*Math.sin(f)+.07*Math.cos(12*f));
        if(Math.cos(f)>-.32){
          polygon('#f28807',u-step,prev-4,u,v-4,u,v+4,u-step,prev+4);
          polygon('#fff48a',u-step,prev-2,u,v-2,u,v+2,u-step,prev+2);
        }
        prev=v;
      }
    }
    aura(length,0,width*2.3,'#abfffd');aura(0,0,82,'#45eaff');
    const span=Math.min(tip+19,force*(189+11*rush+42*end));
    ctx.drawImage(images.drago,tip-span,-span*.463,span,span*2/3);
    aura(tip-4,0,width*1.12,'#ffef9bd5');glint(tip,0,width*.55,'#fffffe');
    ctx.restore();
  }
  function acrobat(p,t){
    const sheet=Vesti.sheet('acrobazie',Obi.sheet('acrobazie',images.acrobazie),outfit);
    ctx.save();ctx.translate(p.x,p.y);
    if(p.inv&&Math.floor(p.inv*14)%2)ctx.globalAlpha=.6;
    if(p.hook){
      // I pugni fanno perno sulla fune. Le gambe seguono la tangente.
      ctx.translate(0,-94);
      ctx.rotate(-p.hook.angle*.37+clamp(p.hook.omega*.055,-.33,.33));
      ctx.scale(p.dir,1);
      Kata.carry(ctx,images,outfit,'acrobazie',5,t);
      ctx.scale(.228,.228);
      ctx.drawImage(sheet,1024,512,512,512,-205,-33,512,512);
    }else if(p.ladder){
      const step=Math.floor((p.ladder.bottom-p.y)/24)%2;
      ctx.save();
      ctx.scale(step?-.22:.22,.22);
      ctx.drawImage(sheet,step*512,512,512,512,-257,-496,512,512);
      ctx.restore();
      // Qui vediamo il dorso. Il passo cambia braccio ma non lato del fodero.
      Kata.carry(ctx,images,outfit,'acrobazie',3+step,t);
    }else{
      const f=p.flip,turn=f*f*(3-2*f)*tau;
      ctx.translate(0,-49);ctx.scale(p.flipDir,1);
      const col=f<.21?0:f<.79?1:2;
      ctx.rotate(turn);Kata.carry(ctx,images,outfit,'acrobazie',col,t);
      if(!reduced.matches){
        const fade=ctx.globalAlpha;
        ctx.globalAlpha*=Math.sin(f*Math.PI);
        polygon('#ffbf538f',-44,-23,-36,-34,15,-42,-23,-33);
        polygon('#fff4bd',-34,-39,-25,-42,7,-46,-22,-39);
        polygon('#edfbffcf',3,41,31,34,41,21,34,35);
        ctx.globalAlpha=fade;
      }
      ctx.scale(.213,.213);
      ctx.drawImage(sheet,col*512,0,512,500,[-266,-246,-238][col],[-213,-223,-249][col],512,500);
    }
    ctx.restore();
  }
  function hero(g){
    const p=g.p;
    const {x,y,dir,attack:a}=p;
    if(p.on>=0)shadow(x,y,97);
    if(p.charge>.1){
      aura(x+dir*27,y-(a?.aim?100:68),34+p.charge*65,a?.dragonCharge?'#ffca21ec':'#18caffda');
    }
    if(a?.signature||a?.ultimate){
      const u=a.t-a.impact-Math.max(0,a.pulse)*a.spacing;
      if(u>-.06&&u<.12){
        const tint=Armeria.colors[a.tier-1];
        aura(x+dir*27,y-57,79,tint+'94');speedLines(x,y,dir,g.t,1.1,tint);
      }
    }
    if(p.shield||p.rage){
      const col=p.shield||p.guard?'#65f6ff':'#ff793d';
      aura(x,y-47,73,col+'99');
      if(p.shield)for(let k=0;k<6;k++){
        const f=(k*.617+g.t*1.45)%1;
        const u=x+(k%2?1:-1)*(20+k*3);
        box(u,y-94*f,2,10-8*f,col);
        box(u,y-94*f,2,3,'#e1fcff');
      }
    }

    if(p.dash||p.sprint>.5) speedLines(x,y,dir,g.t,p.dash?1:(p.sprint-.5)*1.5,p.dash?'#6cffff':'#ffd789');
    if(p.rage)for(const d of [-1,1])flames(x+d*26-14,y,28,44,g.t);
    if(p.hook||p.ladder||p.flip&&!a&&!p.stun)acrobat(p,g.t);
    else {
      const alpha=p.inv&&Math.floor(p.inv*14)%2?.55:1;
      ctx.save();ctx.translate(x,y);ctx.scale(dir,1);
      if(p.glide&&!reduced.matches){
        for(let i=0;i<6;i++){
          const f=(g.t*2.7+.61*i)%1,dx=13-f*108,v=-70+i*9;
          ctx.globalAlpha=p.glide*(1-f)*.82;
          polygon(i%2?'#8ff5ff':'#fffad3',dx,v,dx-48,v-9,dx-6,v+2);
        }
      }
      if(p.dash&&!reduced.matches)for(let k=3;k>0;k--){
        ctx.save();ctx.translate(-k*23,0);ctx.globalAlpha=.44-k*.09;
        Kata.draw(ctx,images,outfit,p,g.t);ctx.restore();
      }
      ctx.globalAlpha=alpha;
      Kata.draw(ctx,images,outfit,p,g.t);ctx.restore();
    }
    if(p.burn>0)Hazards.burn(ctx,p,g.t);
    if(p.charge>.1)charge(p,g.t);
  }
  const walkRows={maschera:[0,0],kitsune:[0,1],tengu:[0,2],tora:[1,0],oni:[1,1]};
  function walk(e,x,y,h){
    const [set,row]=walkRows[e.kind],sheet=images['passi'+set];
    const col=[0,1,2,1][Math.floor(e.walk*3.1)%4];
    const edge=sheet.width/3;
    const sx=Math.round(edge*col),sy=Math.round(edge*row);
    const size=h*1.018;
    ctx.save();ctx.translate(x,y);ctx.scale(-e.dir,1);
    ctx.drawImage(sheet,sx,sy,Math.floor(edge),Math.floor(edge),-size*.51,-size*.963,size,size);
    ctx.restore();
  }
  function enemy(e,t,b){
    if(!e.hp && !e.timer)return;
    const h=e.boss?132:e.weapon==='wing'?132:e.weapon==='spear'?112:e.weapon?102:94;
    const ko=e.phase==='ko'?1-e.timer/.46:0;
    let x=e.x-e.dir*ko*74,y=e.y-Math.sin(ko*Math.PI)*42;
    const warning=e.phase==='wind',chant=e.phase==='chant';
    const [name,,color]=Kumite.guardians[b];
    const phase=e.bossPhase||1;
    let pose=0;
    if(ko||e.phase==='stun')pose=4;
    if(e.phase==='guard'||chant)pose=3;
    if(warning)pose=['kick','rush','slam'].includes(e.move)?5:3;
    if(e.phase==='strike')pose=['kick','rush','slam'].includes(e.move)?2:1;
    if(e.phase==='walk'&&!e.flight)y-=Math.abs(Math.sin(e.walk*1.6))*3.5;
    shadow(x,e.y+(e.flight||0),h*(1-ko)*(e.flight?.5:1));
    if(e.elite&&!ko){
      aura(x,y-48,67,'#ffad3b8c');
      for(let i=0;i<7;i++){
        const progress=(t*1.3+i*.272)%1;
        const px=x+Math.cos(i*13+t*3)*38;
        box(px,y-104*progress,3,5,'#fff489');
      }
    }
    if(e.boss && !ko){
      aura(x,y-68,chant?135:88+phase*12,color+(chant?'bd':'66'));
      if(phase===3)for(const d of [-1,1])flames(x+d*37-18,y,36,81,t);
      for(let i=0;i<12;i++){
        const f=(t*1.6+i*.37)%1;
        const px=x+Math.sin(i*7.7+t*2)*(chant?73:57);
        box(px,y-f*146,chant?6:3,chant?9:4,color);
      }
    }
    if(e.phase==='strike'&&e.move==='rush')speedLines(x,y,e.dir,t,1,'#ff7745');
    if(warning){
      const f=1-e.timer/e.delay;
      aura(x,e.y-h/2,80,'#f0372280');
      if(e.move==='rush'||e.move==='slam'){
        const w=e.move==='rush'?196:295;
        box(e.dir>0?x:x-w,e.y-5,w,5,'#ff453d88');
        box(e.dir>0?x:x-w*f,e.y-5,w*f,3,'#ffb545');
      }
      text('!',x,y-h-40,18+f*7,'#ff6238');
    }
    if(e.weapon)Arsenal.draw(ctx,images,e,x,y,t,ko);
    else if(e.phase==='walk')walk(e,x,y,h);
    else fighter(e.kind,pose,x,y,h,e.dir,1-ko,-ko*1.2,e.flash>.04);
    if(e.hp){
      const bw=e.boss?108:54;
      const bx=x-bw/2,by=y-h-17;
      box(bx-2,by-2,bw+4,10,'#150c24');
      box(bx,by,bw,6,'#65314f');
      box(bx,by,bw*e.hp/e.max,6,e.boss?color:e.elite?'#ff9b24':'#f32e46');
      box(bx,by,bw*e.hp/e.max,2,e.boss||e.elite?'#fff5ce':'#ffab75');
      if(e.boss){
        for(const z of [.3,.65])box(bx+bw*z-1,by,2,6,'#160d28');
        if(!warning)text(name+' '+['','I','II','III'][phase],x,by-11,9,color);
      }else if(e.elite){
        polygon('#211027',bx-18,by+3,bx-11,by-5,bx-4,by+3,bx-11,by+11);
        polygon('#ffe274',bx-15,by+3,bx-11,by-2,bx-7,by+3,bx-11,by+8);
      }
    }
  }
  function magic(m,b,t){
    const color=Kumite.guardians[b][2],{x,y,time}=m;
    if(time>0){
      const progress=1-time/m.wait;
      const w=b===2?98:39;
      const a=b===2&&m.dir>0?x:b===2?x-2*w:x-w;
      if(b!==0){
        box(a,y-7,w*2,8,'#251332');
        box(a,y-5,w*2,5,color+'88');
        box(a,y-5,w*2*progress,4,color);
        box(a,y-19,4,14,color);box(a+w*2-4,y-19,4,14,color);
        if(b!==2)box(a,y-(b===3?335:119),2*w,b===3?330:114,color+'32');
        text(b===2?m.dir>0?'>>':'<<':'!',a+w,y-31,14,color);
      }
      return;
    }
    const h=(b===1?101:144)*Math.min(1,-time*24,(.34+time)*15);
    if(b===4){flames(x-39,y,78,h*1.14,t);return}
    aura(x,y-h*.42,85,color+'b5');
    for(let i=-2;i<=2;i++){
      const u=x+i*13,top=y-h*(1-.12*Math.abs(i))-(b===4?8*Math.sin(i+t*35):0);
      polygon('#1e6443',u-9,y,u-9,top+14,u,top-5,u+9,top+14,u+9,y);
      polygon(color,u-6,y,u-6,top+16,u,top,u+5,top+16,u+5,y);
      for(let j=y-22;j>top+12;j-=25)box(u-7,j,14,3,'#ecffad')
    }
  }
  function element(q,b,t){
    const color=Kumite.guardians[b][2];
    aura(0,0,45,color+'c9');
    if(b===0){
      ctx.rotate(t*6);
      for(let i=0;i<5;i++){
        ctx.rotate(Math.PI*2/5);
        polygon('#661535',-9,-12,0,-24,9,-12,0,0);
        polygon(color,-7,-12,0,-21,7,-12,0,0);
      }
      box(-4,-4,8,8,'#fff3c2');
    }else if(b===3){
      polygon('#1f4084',-15,-31,0,-45,15,-31,0,17);
      polygon(color,-12,-30,0,-40,12,-30,0,11);
      polygon('#ffffff',-12,-30,0,-40,0,11);
    }else{
      polygon('#1558a6',-66,28,-43,11,-36,-13,-22,-25,-6,-25,10,-16,16,28);
      polygon(color,-55,25,-35,7,-27,-14,-13,-23,6,-14,12,24);
      polygon('#f0ffff',-32,3,-26,-16,-15,-24,3,-19,8,-10,-10,-14);
      for(let i=0;i<4;i++)box(-40-i*7,6*Math.sin(i+t*12),5,5,'#dcfcff');
    }
  }
  function event(type,data) {
    if(Defense.event(type,data))return;
    if(type==='text')fx.push({...data,age:0,end:.68,vy:-53,vx:0});
    if(type!=='effect')return;
    const {x,y,kind,dir}=data;
    const color=({dust:'#e0b492',break:'#f7a74f',parry:'#8cf4ff',hurt:'#ff4d3e',pickup:'#ffe46b',hit:'#ffad4b',heavy:'#ff783a',
      spring:'#bfff48',power:'#4abaff',burst:'#40f7ff',dash:'#69feff',phase:'#ff7857',sprint:'#ffce7e'})[kind]||'#fff';
    const hit=['heavy','hurt','hit','parry'].includes(kind);
    if(hit){
      fx.push({x,y,vx:0,vy:0,burst:true,color,age:0,end:.18,kind});
      if(!reduced.matches)shake=kind==='heavy'?4:2.4;
    }
    if(reduced.matches)return;
    const sonic=['spring','burst','dash','phase','sprint','dust','power'].includes(kind);
    if(sonic){
      fx.push({x,y,vx:0,vy:0,kind,color,dir:dir||1,sonic:true,age:0,end:kind==='phase'?.54:kind==='dust'?.19:.31});
      if(kind==='phase'||kind==='burst')shake=kind==='phase'?6:3;
    }
    const strong=hit||kind==='phase'||kind==='burst';
    const count=strong?18:kind==='pickup'?5:9;
    for(let i=0;i<count;i++){
      const theta=tau*(i+Math.random()*.6)/count;
      const speed=(.45+Math.random()*.6)*(strong?310:130);
      fx.push({x,y,kind,age:0,end:.16+Math.random()*.29,
        color:i%2?color:'#fff3ac',vx:Math.cos(theta)*speed+(dir||1)*20,vy:Math.sin(theta)*speed-62});
    }
    if(fx.length>360)fx.splice(0,fx.length-360);
  }
  function particles(dt){
    for(const o of fx){
      const fade=1-o.age/o.end;
      ctx.globalAlpha=Math.min(1,fade*2);
      if(o.text)text(o.text,o.x,o.y,11,o.color);
      else if(o.burst){
        const r=(o.kind==='heavy'?84:58)*(1-fade*.88);
        aura(o.x,o.y,r,o.color+'ce');
        for(let j=0;j<2;j++){
          ctx.beginPath();ctx.fillStyle=j?'#fffbd5':o.color;
          for(let i=0;i<26;i++){
            const a=i/13*Math.PI,len=(i%2?.24:i%4?.71:1)*(1-j*.4)*(51-fade*26);
            ctx.lineTo(o.x+Math.cos(a)*len,o.y+Math.sin(a)*len);
          }
          ctx.fill();
        }
      }else if(o.sonic){
        const {x,y,kind,color}=o;
        const low=['spring','dust','sprint'].includes(kind);
        // Tracce brevi nella direzione del movimento, polvere radente ai piedi.
        const r=(1-fade*fade)*(kind==='phase'?179:kind==='spring'?78:53);
        const n=kind==='phase'?14:5;
        for(let i=0;i<n;i++){
          const side=low||kind==='phase'?(i%2?1:-1):-o.dir;
          const u=x+side*r*(.61+.47*Math.sin(i*17));
          const v=y-(low?1.8*i:kind==='phase'?i*7-34:13*i-26);
          polygon(i%3?color:'#fff8cb',u,v,u-side*r*fade,v+1,u-side*r*.47*fade,v+5*fade);
        }
        if(kind==='phase')aura(x,y,155,'#ffb34772');
      }else{
        if(o.kind==='pickup')glint(o.x,o.y,4*fade,o.color);
        else if(o.kind==='break'){
          box(o.x-4,o.y,9,6,'#5b222c');box(o.x-4,o.y,7,3,o.color);
        }else if(o.kind==='dust'){
          box(o.x-3,o.y,11*fade,6*fade,o.color);
          box(o.x-2,o.y-2,7*fade,4*fade,'#fff3c8');
        }else {
          polygon(o.color,o.x-o.vx*.052,o.y-o.vy*.052,o.x-2,o.y-2,o.x+o.vx*.014,o.y+o.vy*.014,o.x+2,o.y+2);
          box(o.x,o.y,3,3,'#fff');
        }
        o.vy+=dt*(o.kind==='dust'?150:520);
      }
      ctx.globalAlpha=1;
      o.x+=dt*o.vx;o.y+=dt*o.vy;o.age+=dt;
    }
    fx=fx.filter(o=>o.age<o.end);
  }
  function stairs(g,visible){
    const {w,p}=g,near=Kumite.ladderNear(g);
    for(const l of w.ladders){
      if(!visible(l.x,42))continue;
      const {x,y,bottom}=l,active=near===l||p.ladder?.x===x;
      for(const d of [-1,1]){
        const u=x+d*19;
        box(u-5,y-7,10,bottom-y+7,'#210e25');
        box(u-3,y-6,6,bottom-y+6,'#a64430');
        box(u-2,y-6,2,bottom-y+6,active?'#ffe179':'#ec8852');
      }
      for(let v=y+9;v<bottom-5;v+=19){
        box(x-24,v,48,8,'#28102a');
        box(x-23,v+1,46,5,'#8e4835');
        box(x-23,v+1,46,2,active?'#ffeb83':'#ffb469');
        for(const d of [-1,1])box(x+d*20-2,v,4,6,'#ffb142');
      }
      for(const d of [-1,1]){box(x+d*19-6,y-9,12,7,'#592236');box(x+d*19-5,y-8,10,3,'#ffdb64')}
      if(active&&!p.ladder&&!p.hook&&g.run.level===1)text('↑',x,y-26,15,'#fff497');
    }
  }
  function weaponStands(g,visible){
    if(g.tutorial)return;
    const near=Kumite.weaponNear(g),t=reduced.matches?0:g.t;
    for(const o of g.w.weapons||[]){
      const {x,y,family,tier}=o;
      if(o.taken||!visible(x,46))continue;
      const active=o===near,col=Armeria.colors[tier-1];
      const bob=Math.sin(t*4+x)*3;
      ctx.save();ctx.translate(x,y);
      aura(0,-37,active?61:45,col+(active?'b4':'72'));
      for(const [w,h,top,c] of [[48,7,-7,'#100921'],[41,7,-12,'#271b31'],[37,4,-11,'#974935'],[37,2,-12,'#ffb05d'],[31,2,-8,'#59263b']])box(-w/2,top,w,h,c);
      for(const u of [-12,12]){box(u-2,-18,5,10,'#1b1125');box(u,-17,2,7,col)}
      polygon('#1c1028',-7,-9,0,-15,7,-9,0,-2);polygon(col,-4,-9,0,-13,4,-9,0,-5);
      ctx.save();ctx.translate(family==='bow'?2:-9,-33+bob);ctx.scale(.58,.58);
      ctx.rotate(family==='bow'?-.42:family==='sword'?-.91:-.51);
      Armeria.sprite(ctx,images.armi,family,tier,t);ctx.restore();
      for(let i=0;i<5;i++){
        const f=(t*1.14+i*.618)%1;
        glint(Math.cos(i*17)*21,-17-f*49,Math.sin(f*Math.PI)*2,col);
      }
      ctx.restore();
    }
  }
  function pickupLabel(g){
    const o=Kumite.weaponNear(g);
    if(!o)return;
    const {x,y,family,tier}=o,col=Armeria.colors[tier-1];
    const pad=document.body.classList.contains('playingPad');
    const key=pad?'RT':document.body.classList.contains('touching')?'GANCIO':'E';
    const name=Armeria.names[family][tier-1]+' · '+tier;
    const w=key.length*9+22+name.length*9+16,l=Math.round(x-w/2),top=Math.round(y-138);
    box(l-2,top-2,w+4,27,'#100c21');box(l,top,w,23,'#201028ef');
    box(l,top,w,2,col);box(l,top,key.length*9+13,23,col);
    text(name,l+key.length*9+24,top+12,9,'#ffefcc','left');
    text(key,l+key.length*4.5+7,top+12,9,'#fffada');
    polygon(col,x-6,top+24,x+6,top+24,x,top+30);
  }
  function anchors(g,visible,mobile){
    const {p,w,t}=g;
    const near=Kumite.hookNear(g);
    for(const h of w.hooks){
      if(!visible(h.x,50))continue;
      const {x,y}=h,active=near===h||p.hook?.x===x;
      const tint=active?'#6cffff':'#ffd05e';
      if(active)aura(x,y,48,'#45eaff8e');
      for(let i=1;i<=3;i++){
        box(x-5,y-11*i-14,10,14,'#110e2a');box(x-3,y-11*i-13,6,9,'#767499');
        box(x-1,y-11*i-11,2,5,'#2c264e');
      }
      box(x-29,y-51,58,7,'#26112a');box(x-25,y-50,50,3,'#d25039');
      box(x-20,y-44,40,4,'#532436');
      for(const d of [-1,1])box(x+18*d-2,y-50,4,8,'#ffcd57');
      ring(x,y,14,14,'#0e1028',12);ring(x,y,14,14,'#a4562d',8);
      ring(x,y-1,14,14,tint,6);ring(x,y-1,14,14,'#fffec7',2,3.55,5.97);
      if(active&&!p.hook&&!p.ladder&&g.run.level===1){
        // Su telefono l'anello si afferra ripremendo il salto: mostra il suo triangolo.
        if(mobile&&!document.body.classList.contains('playingPad'))polygon('#fff9ab',x-5,y+4,x+5,y+4,x,y-5);
        else text(document.body.classList.contains('playingPad')?'RT':'E',x,y+1,10,'#fff9ab');
        if(!reduced.matches)glint(x+13,y-8,5+Math.sin(t*7)*2,'#fff');
      }
    }
    if(p.hook){
      const {x,y,length,angle}=p.hook;
      ctx.save();ctx.translate(x,y);ctx.rotate(-angle);
      box(-3,0,6,length,'#210e29');box(-1,0,3,length,'#e29440');
      for(let j=2;j<length-2;j+=8)box(-2,j,4,3,'#fff3a7');
      ring(0,0,4,4,'#ffde6e',3);ctx.restore();
    }
  }
  function cloud(x,y,w){
    for(let i=0;i<3;i++){
      const color=['#36295e','#a09ae3','#f9edff'][i];
      const left=x+i*2,wide=w-4*i,h=25-6*i;
      box(left,y,wide,h,color);
      for(let j=0;j<wide-16;j+=18){
        const k=3+Math.round(Math.abs(Math.cos(j*.082))*10);
        box(left+j+2,y+h-1,14,k,color);box(left+j+5,y+h+k-1,8,4,color);
      }
    }
    box(x+3,y,w-6,3,'#fffdaa');
    for(let j=7;j<w-15;j+=29)box(x+j,y+6,10,3,'#b3dffe');
  }
  function shrine(g,visible){
    const s=g.w.secret;
    if(!s)return;
    if(visible(s.entrance.x))footIcon('gate',s.entrance.x,s.entrance.y,142,g.t,true);
    const {x,y}=s.treasure;
    if(!visible(x))return;
    footIcon('chest',x,y,68,g.t,g.skyWon);
    if(g.skyWon)return;
    const dy=y-89+5*Math.sin(g.t*3);
    aura(x,dy,85,'#ffe54bd4');
    icon(ctx,Alture.glyph[g.run.level-1],x,dy,48,g.t,true);
    glint(x+24,dy-24,8,'#fff');
  }
  function game(g,dt,reset=false){
    if(mode!=='world')resize(true);
    outfit=g.run.equip||{};
    const {p,w,t}=g,b=Math.floor((g.run.level-1)/2);
    const target=clamp(p.x-W*.445+clamp(p.vx*.12,-44,44),0,Math.max(0,w.width-W));
    if(reset||Math.abs(cam-target)>W*.74){cam=target;fx=[]}
    cam+=(target-cam)*(1-Math.exp(-dt*8.6));
    const camera=Math.round(cam),visible=(x,w=0)=>x+w>=camera-115&&x<=camera+W+115;
    // La zona neutra mantiene stabile il terreno nei salti brevi.
    const desired=Math.max(0,Math.min(-w.ceiling,315-p.y-Math.max(0,p.vy)*.055));
    if(reset)rise=desired;
    const focus=p.on>=0||p.ladder||p.hook?desired:clamp(rise,230-p.y,402-p.y);
    rise+=((Math.max(0,focus))-rise)*(1-Math.exp(-dt*9.5));
    rise=clamp(rise,Math.max(0,173-p.y),Math.max(0,441-p.y));
    const elevate=Math.round(rise),mix=clamp((rise-250)/410,0,1);
    skybox(b,t,camera);
    atmosphere(t,b,camera,g.run.level%2===0,g.arena&&w.enemies[9].bossPhase);
    if(mix){
      ctx.save();ctx.globalAlpha=mix;
      const sw=Math.max(W*1.2,H*2.2),off=(sw-W)*(.24+.62*camera/w.width);
      ctx.drawImage(images.cielo,-Math.round(off),0,Math.ceil(sw)+1,H);
      box(0,0,W,H,'#130d334d');ctx.restore();
    }
    ctx.save();
    const mobileLandscape=!portrait&&document.body.classList.contains('touching');
    const top=Math.max(0,H-540)*.67-(mobileLandscape?62:0);
    if(shake>.1){ctx.translate(Math.sin(t*190)*shake,Math.cos(t*212)*shake);shake*=Math.exp(-dt*23)}
    ctx.translate(0,top+elevate);
    // Le chiome degli alberi scorrono meno delle travi in primo piano.
    for(let i=0;i<30;i++){
      const x=i*541-camera*.62+10+(i%3)*103;
      if(x>W+200)break;
      if(x< -220)continue;
      ctx.globalAlpha=i?.64:1;
      tree(b,x,560+(i%3)*18,i?258+(i%3)*34:375,i%2?-1:1);
    }
    ctx.globalAlpha=1;
    const mist=ctx.createLinearGradient(0,397,0,543);
    mist.addColorStop(0,'#100b2100');mist.addColorStop(.85,sky[b]);mist.addColorStop(1,'#0e071c');
    box(0,398,W,H-397+Math.max(0,-top),mist);
    ctx.translate(-camera,0);
    stairs(g,visible);
    for(const f of w.platforms){
      if(f.broken>0||!visible(f.x,f.w))continue;
      const y=Math.round(py(f,t)),x=f.x;
      if(f.kind==='ground'){
        if(!b||b===2||b===4)fence(x+5,y,f.w-12,b);
        if(f.w>510)post(x+32,y,1,t,b===2?154:119);
        if(f.w>720)post(x+f.w-35,y,-1,t);
      }
      const jitter=f.fuse>0?Math.round(Math.sin(t*63)*2):0;
      if(f.cloud)cloud(x,y,f.w);
      else floor(x+jitter,y,f.w,f.kind,b);
      surface(f,x+jitter,y,t);
    }
    for(const h of w.hazards)if(visible(h.x,h.w))Hazards.trap(ctx,h,t,fireOn(g,h));
    anchors(g,visible,document.body.classList.contains('touching'));
    shrine(g,visible);
    w.checkpoints.forEach((c,i)=>{if(visible(c.x))footIcon('flag',c.x,c.y,125,t,g.checkpoint>i)});
    if(visible(w.exit.x))footIcon('gate',w.exit.x-18,w.exit.y,209,t,g.defeated===10);
    for(const o of w.items){
      if(!visible(o.x))continue;
      if(o.kind==='chest')footIcon(o.kind,o.x,o.y,57,t,o.used);
      if(o.used||o.kind==='chest')continue;
      if(o.kind==='crate'){footIcon('crate',o.x,o.y,49);continue}
      const y=o.y+Math.sin(t*3+o.x*.018)*3;
      if(o.kind!=='coin')aura(o.x,y,36,o.kind==='scroll'?'#ff9b2bbb':'#f4fcfe7e');
      icon(ctx,o.kind,o.x,y,o.kind==='coin'?22:o.kind==='scroll'?40:33,t);
    }
    weaponStands(g,visible);
    for(const m of g.marks||[])if(visible(m.x))magic(m,b,t);
    const ray=Kumite.dragonRay(p);
    if(ray||p.attack?.dragonCharge){
      const darkness=ray?Math.min(1,ray.age*8,(1-ray.end)*2):p.attack.dragonCharge*.75;
      ctx.globalAlpha=darkness;box(camera,-top-elevate,W,H,'#0e043c69');ctx.globalAlpha=1;
      if(ray)dragon(p,ray);
    }
    for(const e of w.enemies)if(visible(e.x))enemy(e,t,b);
    hero(g);
    Defense.draw(ctx,g,dt);
    for(const q of g.projectiles){
      ctx.save();ctx.translate(q.x,q.y);ctx.scale(Math.sign(q.vx)||1,1);
      if(!q.good&&q.element!=null){element(q,q.element,t);ctx.restore();continue}
      if(q.vy)ctx.rotate(Math.atan2(q.vy,Math.abs(q.vx)));
      if(q.playerArrow)Armeria.arrow(ctx,q);
      else if(q.weapon)Arsenal.shot(ctx,q,t);
      else energy(q,t);
      ctx.restore();
    }
    particles(dt);
    pickupLabel(g);
    ctx.restore();
    if(!reduced.matches&&mix<.8)weather(t,b,camera);
    // La freccia porta alla maschera più vicina, anche se lasciata alle spalle.
    if(g.tutorial||p.y<100&&(!g.inSky||g.skyWon))return;
    const dest=p.y<100?w.secret.treasure:nearest(g),left=dest.x<camera+12;
    if(left||dest.x>camera+W-12){
      const x=left?30:W-30;
      const y=top+245;
      ctx.save();ctx.translate(x,y);ctx.scale(left?-1:1,1);
      polygon('#1b0e21',-11,-17,13,0,-11,17);polygon('#ffcf50',-7,-11,8,0,-7,11);ctx.restore();
    }
  }
  window.Scene={menu,game,ready,preview,event,resize,images};
})();
