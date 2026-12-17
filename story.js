(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const canvas=$('art'),ctx=canvas.getContext('2d',{alpha:false});
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  const prologue=[
    ['Sensei','Oltre il portale c’è un teatro incantato. Cento maschere ti sfidano a guadagnare la cintura nera.'],
    ['Tu','Quella volpe ha un arco. E lassù c’è un Tengu con le ali!'],
    ['Sensei','Tu hai il tuo karate. Batti la prima maschera a mani nude. Il teatro ricorderà le tue tre risposte e ti offrirà un’arma.'],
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
  // Sagome delle due tavole in coordinate originali. Mani, obi e risvolti di
  // luce rimangono fuori dalla tinta del tessuto. La composizione avviene una
  // volta per scena, anche quando il gioco è aperto direttamente da file.
  const cuts={
    alba:{
      cloth:`M35 558 Q63 404 107 392 L155 357 201 334 224 320 246 269 260 264 298 264
        L292 274 263 273 C323 311 407 404 453 540 Q470 465 456 377 L484 367
        522 396 585 426 608 454 629 500 625 530 641 567 619 568 579 594 562 624
        502 654 493 672 443 846 119 846 118 807 84 774 88 724 68 653 55 635 Z
        M447 846 L571 846 623 694 603 694 560 716 511 751 476 784 Z
        M552 846 L622 846 Q706 765 690 700 Z`,
      hair:`M317 232 Q338 194 321 145 L327 121 341 103 333 101
        356 88 342 91 371 62 399 54 376 53 410 42 404 41 432 30
        464 18 482 23 501 17 548 40 565 42 580 52 560 56 598 65
        617 84 599 81 628 108 621 106 Q648 158 646 190
        L639 223 636 191 616 245 619 224 599 267 602 244 581 272 586 253
        572 260 Q601 224 581 184 L571 180 551 178 532 172 520 183
        Q511 215 523 249 L505 225 502 198 498 230 493 198 489 229
        477 204 475 187 469 202 462 213 464 192 455 208 450 189 443 198
        421 202 410 211 401 229 398 192 Q387 144 357 164 Q338 180 347 209
        L341 217 339 214 331 224 330 218 Z`,
      tail:[336,102,1.08],knot:[375,84,1.02],badge:[536,449,-.10,.77]
    },
    ritorno:{
      cloth:`M506 671 L519 625 522 591 527 572 520 550 521 530 546 501 551 469
        591 423 608 396 630 362 663 325 682 312 792 278 816 247 828 242
        Q803 261 832 383 Q873 316 954 234 L937 235 937 228 952 229 960 235
        976 269 1055 299 1090 319 1120 358 1144 391 1175 456 1204 504 1201 559
        1207 595 1170 708 1084 680 1114 657 1149 629 Q1091 568 1051 628
        L1046 609 1058 588 1052 571 1060 556 1052 537 1058 523 1034 505
        1027 529 1016 539 1030 562 1028 573 1004 596 992 600 988 588
        923 589 885 594 832 592 760 590 700 597 700 603 679 590 671 568
        684 553 678 535 694 511 695 500 663 524 662 555 648 566 655 581
        647 596 653 614 643 636 Q619 575 569 612 L549 637 596 685 526 710 Z
        M558 846 L577 780 613 711 637 720 576 820 632 831 663 747
        688 728 719 704 718 695 816 651 827 658 871 658 879 650
        959 689 971 711 1009 730 1038 830 1086 818 1041 715 1061 708 1092 756 1117 846 Z
        M722 633 L724 658 772 632 Z M929 635 L974 659 966 634 Z`,
      hair:`M756 142 L779 111 762 121 777 106 755 110 787 89 789 79
        764 77 791 67 802 51 818 41 810 42 827 34 815 24 830 29
        850 17 881 32 882 17 893 38 908 36 926 48 919 50 943 64
        939 65 954 97 947 89 951 114 946 113 943 131 935 151 931 135
        923 143 926 119 911 138 906 110 892 136 885 137 880 149 867 155
        Q893 116 872 93 L862 96 849 94 843 100 849 124 841 115
        837 132 828 119 831 134 816 119 817 136 806 132 810 151
        802 140 791 136 788 152 781 134 774 147 777 132 Z`,
      tail:[781,84,.72],knot:[806,51,.65],badge:[968,452,.06,1.04]
    }
  };
  const dye=['','#e9efff','#3658aa','#40385b','#e23d31','#24a581','#9654b8'];
  const swatches=[
    ['#0c0814','#23182d','#4d3458','#ae8190'],
    ['#1c0c14','#441e16','#964d26','#ffc78b'],
    ['#28213c','#776c87','#c8cbe1','#ffffff'],
    ['#2e0c18','#822016','#d94c19','#ffd99e']
  ];
  function tie(c,model,knot,shade){
    const [x,y,k]=knot?model.knot:model.tail;
    const [dark,base,light,rim]=swatches[shade];
    c.save();c.translate(x,y);c.scale(k,k);
    const shape=(ink,path)=>{c.fillStyle=ink;c.fill(new Path2D(path))};
    if(knot){
      shape('#18091a','M17 8 L-20 1 C-194 34 -118 -123 -43 -58 L11 -19 Z');
      shape(dark,'M-20 -2 C-181 26 -108 -115 -43 -51 L-9 -24 Z');
      shape(base,'M-27 -9 C-124 15 -135 -54 -83 -63 Q-123 -30 -27 -22 Q-123 -55 -71 -62 L-10 -25 Z');
      shape(light,'M-100 -44 Q-109 -6 -37 -13 Q-100 -12 -100 -44 M-48 -35 Q-120 -74 -55 -53 L-26 -34 Q-115 -74 -48 -35');
      shape(rim,'M-104 -37 C-95 -80 -70 -62 -49 -55 Q-94 -69 -104 -37');
      c.rotate(.49);
    }else{
      shape('#190a18','M13 21 C-98 -5 -103 209 -266 162 L-232 156 Q-265 151 -300 111 C-148 192 -173 -79 10 -24 Z');
      shape(dark,'M-1 14 C-92 -7 -115 190 -247 162 L-201 147 Q-263 144 -280 126 C-149 184 -162 -64 -10 -22 Z');
      shape(base,'M-21 -10 C-136 -21 -171 180 -263 133 C-162 153 -142 -26 -51 -22 Q-107 8 -109 32 Q-57 -25 -21 -10 M-19 8 C-98 4 -127 174 -217 146 C-116 130 -125 6 -19 -5 Z');
      shape(light,'M-236 145 Q-174 159 -135 68 Q-183 143 -236 145 M-168 131 Q-147 111 -126 78 L-141 111 Q-101 45 -68 26 Q-125 105 -168 131 M-115 30 Q-65 -33 -28 -15 Q-75 -10 -115 30');
      shape(rim,'M-99 6 Q-55 -36 -22 -21 Q-65 -19 -99 6 M-146 99 L-112 52 -126 62 Z');
      c.rotate(.23);
    }
    shape('#1d0c20','M-16 -23 H4 L5 23 -16 20 -23 -8 Z');
    shape('#b92923','M-14 -20 H0 L1 17 -13 16 -18 -9 Z');
    shape('#ffcd6a','M-17 -12 H0 V-5 H-16 Z M-12 9 H1 V13 H-12 Z');
    c.restore();
  }
  function costume(kind,kit){
    const original=Scene.images[kind],model=cuts[kind];
    const {hair=0,dogi=0,mark=0}=kit;
    if(!hair&&!dogi&&!mark)return original;
    const frame=document.createElement('canvas');
    frame.width=original.width;frame.height=original.height;
    const c=frame.getContext('2d',{alpha:false});
    c.drawImage(original,0,0);
    function shade(path,tones){
      c.save();c.clip(new Path2D(path));
      for(const [op,color] of tones){
        c.globalCompositeOperation=op;c.fillStyle=color;
        c.fillRect(0,0,frame.width,frame.height);
      }
      c.restore();
    }
    if(dogi)shade(model.cloth,[['saturation','#808080'],['multiply',dye[dogi]]]);
    const tint=[0,1,2,3,0,1,2,0,3][hair];
    if(tint)shade(model.hair,[
      ['screen',['','#160600','#130f1d','#231003'][tint]],
      ['color-dodge',['','#9a6b27','#c0d0aa','#9f6b2c'][tint]],
      ['color',swatches[tint][1]]
    ]);
    if(hair>=4)tie(c,model,hair>=7,tint);
    if(mark){
      const [x,y,angle,size]=model.badge;
      c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
      c.textBaseline='middle';c.textAlign='center';
      c.fillStyle=dogi>1?'#fff1c7':'#261530';
      c.shadowColor=dogi>1?'#180e2f':'#fff0c1';c.shadowOffsetY=2;
      if(mark===1){
        c.font='900 38px "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif';
        c.fillText('極',0,-19);c.fillText('真',0,17);
      }else{
        c.font='700 36px Oswald,sans-serif';c.fillText(Vesti.mark[mark],0,0,76);
        c.fillStyle=dogi>1?'#ffcd57':'#b72024';c.fillRect(-34,21,68,4);
      }
      c.restore();
    }
    return frame;
  }
  let shot;
  function show(kind,g,done,lastLabel){
    const lv=g.run.level,biome=Math.floor((lv-1)/2);
    const [oni,,color]=Kumite.guardians[biome];
    const boss=[[oni,encounters[lv-1][0]],['Tu',encounters[lv-1][1]]];
    const lines=kind==='boss'?boss:kind==='alba'?prologue:epilogue;
    const kit=g.run.equip;
    shot={kind,done,lines,biome,lv,color,idx:0,t:0,age:0,kit,
      lastLabel:lastLabel||({ritorno:'RISULTATO',alba:'INIZIA',boss:'COMBATTI'})[kind],
      plate:kind==='boss'?null:costume(kind,kit)};
    $('chapter').textContent=kind==='alba'?'PROLOGO  /  L’ALBA':kind==='ritorno'?'EPILOGO  /  SHODAN':'DUELLO '+String(lv).padStart(2,'0')+'  /  '+Kumite.levels[lv-1];
    showLine();
  }
  function showLine(){
    const [name,words]=shot.lines[shot.idx];
    $('speaker').textContent=name;
    $('speaker').style.color=shot.kind==='boss'&&!shot.idx?shot.color:'#ffd765';
    $('words').textContent=words;
    $('forward').firstChild.nodeValue=(shot.idx===shot.lines.length-1?shot.lastLabel:'AVANTI')+' ';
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
    const focus=s.lines[s.idx][0]==='Tu',hold=still.matches?0:Math.min(1,s.age/4);
    if(s.kind!=='boss'){
      if(s.kind==='ritorno'&&s.idx===2){
        // Il primo piano segue il gesto sulla cintura durante la consegna.
        cover(s.plate,1.30+.038*hold,.44,.92);
      }else if(s.kind==='ritorno'){
        cover(s.plate,(focus?1.07:1)+.038*hold,.44,.012);
      }else if(s.idx===3){
        cover(s.plate,1.29+.047*hold,.45,.83);
      }else if(w/h>=1.63){
        cover(s.plate,1.005+(s.idx===1?.09:s.idx===2?.045:0)+.032*hold,focus?.2:.67,.04);
      }else{
        // Sul telefono due vignette affiancate tengono in campo entrambi
        // gli interlocutori anche quando il canvas è quasi quadrato.
        const divider=w*(focus?.60:.54),tilt=Math.min(w*.06,h*.09);
        for(const hero of [true,false]){
          const x=hero?0:w;
          ctx.save();ctx.beginPath();
          ctx.moveTo(x,0);ctx.lineTo(divider+tilt,0);
          ctx.lineTo(divider-tilt,h);ctx.lineTo(x,h);ctx.closePath();ctx.clip();
          const k=h/s.plate.height*(1.015+(hero===focus?.065+.035*hold:0));
          const anchor=hero?divider*.53:(w+divider)*.5;
          const offset=anchor-k*(hero?423:1565);
          ctx.drawImage(s.plate,Math.min(0,Math.max(w-s.plate.width*k,offset)),0,s.plate.width*k,s.plate.height*k);
          if(hero!==focus){ctx.fillStyle='#16093130';ctx.fillRect(0,0,w,h)}
          ctx.restore();
        }
        ctx.beginPath();ctx.moveTo(divider+tilt,0);ctx.lineTo(divider-tilt,h);
        ctx.lineWidth=Math.max(2,h*.014);ctx.strokeStyle='#271638';ctx.stroke();
        ctx.lineWidth=Math.max(1,h*.006);ctx.strokeStyle='#ffdc78';ctx.stroke();
      }
    }else{
      cover(I['valle'+s.biome],1.04+.06*enter,.6,.48);
      const u=Math.min(w*.94,h*1.4),middle=w*.5,cut=Math.min(w*.085,h*.28);
      for(const left of [true,false]){
        ctx.save();
        ctx.beginPath();ctx.moveTo(middle+cut,0);ctx.lineTo(middle-cut,h);ctx.lineTo(left?0:w,h);ctx.lineTo(left?0:w,0);ctx.closePath();ctx.clip();
        ctx.fillStyle=left?'#1b106344':s.color+'60';ctx.fillRect(0,0,w,h);
        const active=left===focus;
        const stowed=left&&s.kit.family==='hand'&&s.kit.back;
        const size=(stowed?Math.min(u*.88,w*.69):u)*(active?1.09:1)*(1+hold*.032);
        const x=middle+(left?-1:1)*(Math.min(w*(stowed?.17:.25),h*.68)+u*(1-enter)*.7);
        const y=Math.max(h*(stowed?.245:.035),h-size*.78);
        if(left){
          const armed=s.kit.family!=='hand';
          ctx.translate(x-size*(armed?.075:.03),y+size*.965);
          ctx.scale(size/100,size/100);
          Kata.draw(ctx,I,s.kit,{on:0,vx:0,walk:0},t);
        }else{
          ctx.drawImage(I.oni,0,s.lv%2===0?512:0,512,512,x-size*.5,y,size,size);
        }
        if(!active){ctx.resetTransform();ctx.fillStyle='#170b294e';ctx.fillRect(0,0,w,h)}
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
