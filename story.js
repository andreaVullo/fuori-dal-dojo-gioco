(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const canvas=$('art'),ctx=canvas.getContext('2d',{alpha:false});
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  const prologue=[
    ['Sensei','Oltre il portale c’è un teatro incantato. Cento maschere ti sfidano a guadagnare la cintura nera.'],
    ['Tu','Quella volpe ha un arco. E lassù c’è un Tengu con le ali!'],
    ['Sensei','Il teatro ti presta le sue armi di luce. Ricorda il Kyokushin. Trova la distanza, scegli il momento e controlla il colpo.'],
    ['Sensei','Quando torni, dimmi chi ti ha dato la lezione più importante. Adesso stringi bene il nodo.']
  ];
  const epilogue=[
    ['Sensei','Allora, chi ti ha dato la lezione più importante?'],
    ['Tu','La prima maschera. Dopo il mio primo capitombolo si è fermata ad aspettarmi.'],
    ['Sensei','Eccoti la nera. C’è qualcuno al portale con una cintura bianca, proprio come te quella mattina.'],
    ['Tu','Vado ad aspettarlo. Osu!']
  ];
  const encounters=[
    ['La tua cintura è ancora rigida. Sai parare un petalo?', 'Solo se lo guardo fino all’ultimo istante.'],
    ['Hai imparato a parare. Vediamo come te la cavi nel vento.', 'Ascolto i tuoi passi. Fra due raffiche c’è tempo per un calcio.'],
    ['Guarda sotto i piedi. Qui il bambù cresce in un respiro.', 'Allora mi sposto prima che spunti.'],
    ['Ti resta un salto. Sopra di te c’è soltanto acqua.', 'Ne tengo sempre uno per la discesa.'],
    ['La marea arriva da entrambi i lati. Dove scappi?', 'Se le onde si incontrano, passo sopra.'],
    ['Di quante onde hai bisogno per mandarmi a terra?', 'Una, se mi lasci il tempo di caricarla.'],
    ['Ogni passo sul ghiaccio tradisce la tua direzione.', 'E ogni ombra mi dice dove cadrà il prossimo frammento.'],
    ['Senti il silenzio? È il momento in cui abbassi la guardia.', 'È il momento in cui aspetto il tuo colpo.'],
    ['Il fuoco si sposta con te. Hai il fiato per due salti?', 'E uno scatto per attraversare la fiamma.'],
    ['Hai contato le vittorie. Ti ricordi ancora la prima maschera?', 'Mi ricordo che mi ha aspettato. Dopo questo incontro tornerò da lei.']
  ];
  let shot;
  function show(kind,g,done){
    const lv=g.run.level,biome=Math.floor((lv-1)/2);
    const [oni,,color]=Kumite.guardians[biome];
    const boss=[[oni,encounters[lv-1][0]],['Tu',encounters[lv-1][1]]];
    const lines=kind==='boss'?boss:kind==='alba'?prologue:epilogue;
    shot={kind,done,lines,biome,lv,color,idx:0,t:0,age:0};
    $('chapter').textContent=kind==='alba'?'PROLOGO  /  L’ALBA':kind==='ritorno'?'EPILOGO  /  SHODAN':'DUELLO '+String(lv).padStart(2,'0')+'  /  '+Kumite.levels[lv-1];
    showLine();
  }
  function showLine(){
    const [name,words]=shot.lines[shot.idx];
    $('speaker').textContent=name;
    $('speaker').style.color=shot.kind==='boss'&&!shot.idx?shot.color:'#ffd765';
    $('words').textContent=words;
    $('forward').firstChild.nodeValue=(shot.idx===shot.lines.length-1?(shot.kind==='ritorno'?'RISULTATO':'COMBATTI'):'AVANTI')+' ';
    $('line').classList.remove('in');void $('line').offsetWidth;$('line').classList.add('in');
    DojoAudio.sfx('dialogue');
    shot.age=0;paint(0);
  }
  function advance(skip=false){
    if(!shot)return;
    if(skip||++shot.idx===shot.lines.length){
      const done=shot.done;shot=null;done();
    }else showLine();
  }
  function paint(dt){
    if(!shot)return;
    const c=canvas,s=shot,I=Scene.images;
    const ratio=Math.min(2,window.devicePixelRatio||1,1980/Math.max(1,c.clientWidth));
    const w=Math.round(c.clientWidth*ratio),h=Math.round(c.clientHeight*ratio);
    if(!w||!h)return;
    const resized=c.width!==w||c.height!==h;
    if(resized){c.width=w;c.height=h}
    if(still.matches&&dt&&!resized)return;
    ctx.imageSmoothingEnabled=false;
    s.t+=dt;s.age+=dt;
    const t=still.matches?0:s.t,r=1-Math.exp(-7*t),enter=still.matches?1:r;
    const cover=(img,k,fx=.5,fy=.5)=>{
      const scale=Math.max(w/img.width,h/img.height)*k;
      ctx.drawImage(img,(w-img.width*scale)*fx,(h-img.height*scale)*fy,img.width*scale,img.height*scale);
    };
    if(s.kind!=='boss'){
      const wide=w/h>1.75;
      const focus=s.kind==='ritorno'?.48:s.idx===1?.18:.83;
      const pos=wide?.5:focus;
      cover(I[s.kind],1.02+.032*Math.sin(t*.38)+.025*Math.min(1,t/7),pos,s.kind==='ritorno'?.08:.36);
    }else{
      cover(I['valle'+s.biome],1.04+.06*enter,.6,.48);
      const u=Math.min(w*.71,h*1.41),middle=w*.5,cut=Math.min(w*.13,h*.29);
      for(const left of [true,false]){
        ctx.save();
        ctx.beginPath();ctx.moveTo(middle+cut,0);ctx.lineTo(middle-cut,h);ctx.lineTo(left?0:w,h);ctx.lineTo(left?0:w,0);ctx.closePath();ctx.clip();
        ctx.fillStyle=left?'#1b106344':s.color+'60';ctx.fillRect(0,0,w,h);
        const focus=left===!!s.idx;
        const size=u*(focus?1.13:1)*(1+Math.min(s.age,3)*.008);
        const x=middle+(left?-1:1)*(Math.min(w*.22,h*.57)+u*(1-enter)*.7);
        const y=Math.max(h*.04,h-size*.67);
        const im=left?Obi.sheet('protagonista',I.protagonista):I.oni;
        const sx=0,sy=!left&&s.lv%2===0?512:0;
        ctx.drawImage(im,sx,sy,512,512,x-size*.5,y,size,size);
        if(!focus){ctx.fillStyle='#170b295c';ctx.fillRect(0,0,w,h)}
        ctx.restore();
      }
      ctx.strokeStyle='#ffdd86';ctx.lineWidth=7;ctx.beginPath();
      ctx.moveTo(middle+cut,0);ctx.lineTo(middle-cut,h);ctx.stroke();ctx.lineWidth=3;ctx.strokeStyle='#fff9ce';ctx.stroke();
      ctx.font='italic 700 '+Math.round(Math.min(w*.105,h*.22))+'px Oswald,sans-serif';
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=Math.max(4,u*.018);
      ctx.strokeStyle='#210c1f';ctx.strokeText('VS',middle,h*.5);ctx.fillStyle='#ffe45f';ctx.fillText('VS',middle,h*.49);
    }
    const particle=Math.max(2,Math.round(h/190));
    for(let i=0;i<34;i++){
      const x=(w*(i*.382+t*.041)+Math.cos(i+.88*t)*.045*w+w)%w;
      const y=(h*(i*.147+t*(.07+i%3*.017)))%h;
      ctx.fillStyle=i%2?'#ffed96':s.kind==='boss'?s.color:'#ffbab8';
      ctx.fillRect(x,y,particle*(1+i%3),particle);
      ctx.fillRect(x+particle,y-particle,particle*(i%3),particle);
    }
    if(!still.matches&&t<.26){ctx.fillStyle='rgba(20,8,36,'+(1-t/.26)+')';ctx.fillRect(0,0,w,h)}
  }
  window.Story={show,advance,paint};
})();
