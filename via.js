// L'ordine varia tra le prove, ma lo stesso percorso vale per ogni giocatore.
// Due risposte concordi decidono il percorso. In caso di parità conta l'ultima.
(() => {
  'use strict';
  const questions=[
    {
      title:'IL TEMPO',prompt:'Il rivale abbassa la guardia. Quando colpisci?',
      answers:[
        ['sword','Subito, con due colpi veloci.'],
        ['bow','Aspetto che si scopra del tutto.'],
        ['spear','Appena fa un passo verso di me.']
      ],
      scene:0,center:.63,tint:'#ffc276',move:['J','punch']
    },
    {
      title:'LA DISTANZA',prompt:'Un avversario ti carica. Dove ti sposti?',
      answers:[
        ['spear','Arretro di un passo per calciare.'],
        ['sword','Al suo fianco, dentro la guardia.'],
        ['bow','Balzo sul ripiano più alto.']
      ],
      scene:1,center:.68,tint:'#7dfcd2',move:['','kick']
    },
    {
      title:'IL GRUPPO',prompt:'Tre maschere ti circondano. Come reagisci?',
      answers:[
        ['bow','Salto oltre il gruppo e le separo.'],
        ['spear','Le allineo e le tengo a distanza.'],
        ['sword','Rispondo con una raffica di colpi.']
      ],
      scene:2,center:.76,tint:'#9cc9ff',move:['J','kick']
    }
  ];
  const $=id=>document.getElementById(id);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let step=0,answers=[],buttons,rank,equip,attack,started=0,lastFrame=-1;
  let bg,canvas;
  function setup(onConfirm,onCancel){
    const root=$('path');
    root.setAttribute('aria-labelledby','pathTitle');
    root.innerHTML=`
      <div id="pathScene"><canvas aria-hidden="true"></canvas></div>
      <div id="pathQuiz">
        <div aria-live="polite" aria-atomic="true">
          <div id="pathHead">
            <h2 id="pathTitle"></h2>
            <span id="pathProgress" aria-hidden="true"><i></i><i></i><i></i></span>
            <span id="pathStep"></span>
          </div>
          <p id="pathQuestion"></p>
        </div>
        <div id="pathLine" role="group" aria-labelledby="pathQuestion"></div>
        <div class="actions">
          <button id="cancelPath" class="button secondary">INDIETRO</button>
          <button id="startPath" class="button primary"><svg><use href="#i-play"/></svg><span></span></button>
        </div>
      </div>`;
    canvas=$('pathScene').firstElementChild;
    bg=document.createElement('canvas');
    buttons=questions[0].answers.map((_,i)=>{
      const b=document.createElement('button');
      b.type='button';
      b.innerHTML=`<span aria-hidden="true">${i+1}</span><strong></strong>`;
      b.onclick=()=>{
        DojoAudio.sfx('select');
        select(i);
        started=performance.now()/1000;
        lastFrame=-1;
      };
      $('pathLine').append(b);
      return b;
    });
    $('startPath').onclick=()=>{
      if(step===2){
        const [a,b,c]=questions.map((q,i)=>q.answers[answers[i]][0]);
        onConfirm(a===b?a:c);
      }else page(step+1);
    };
    $('cancelPath').onclick=()=>step?page(step-1):onCancel();
  }
  function select(index){
    answers[step]=index;
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
  }
  function page(i){
    step=i;
    const q=questions[i];
    $('path').dataset.step=i+1;
    $('pathTitle').textContent=q.title;
    $('pathStep').textContent=(i+1)+'/3';
    [...$('pathProgress').children].forEach((el,k)=>el.classList.toggle('filled',k<=i));
    $('pathQuestion').textContent=q.prompt;
    $('startPath').lastElementChild.textContent=i===2?'INIZIA':'AVANTI';
    buttons.forEach((b,k)=>{
      b.dataset.path=q.answers[k][0];
      b.lastElementChild.textContent=q.answers[k][1];
      if(b===document.activeElement)b.blur();
    });
    select(answers[i]??0);
    attack=Tecniche.attack(equip,...q.move,false);
    started=performance.now()/1000;
    lastFrame=-1;
    $('path').scrollTop=0;
    paint(0);
  }
  function show(_path,kit,_level,grade=0){
    rank=grade;
    answers=[];
    equip={...kit,family:'hand',tier:1};
    page(0);
  }

  // Il fondale viene ritagliato sullo spazio effettivo del riquadro.
  // Le figure mantengono le proporzioni in verticale e in orizzontale.
  function backdrop(w,h,q){
    bg.width=canvas.width=w;
    bg.height=canvas.height=h;
    const c=bg.getContext('2d'),im=Scene.images['valle'+q.scene];
    const scale=Math.max(w/im.width,h/im.height);
    const crop=w/scale,top=(im.height-h/scale)/2;
    c.drawImage(im,Math.min(im.width-crop,Math.max(0,im.width*q.center-crop/2)),top,crop,h/scale,0,0,w,h);
    const shade=c.createLinearGradient(0,0,0,h);
    shade.addColorStop(0,'#1c092205');shade.addColorStop(.52,'#12062f36');shade.addColorStop(1,'#0e051cd4');
    c.fillStyle=shade;c.fillRect(0,0,w,h);
    const light=c.createRadialGradient(w*.46,h*.56,0,w*.46,h*.56,h*.47);
    light.addColorStop(0,q.tint+'bb');light.addColorStop(1,q.tint+'00');
    c.fillStyle=light;c.fillRect(0,0,w,h);
    c.scale(h/250,h/250);
    const width=w*250/h;
    c.fillStyle='#160c23';c.fillRect(0,221,width,29);
    for(let i=0;i<width+20;i+=61){
      for(const [y,n,ink] of [[222,7,'#a55b46'],[222,2,q.tint],[228,2,'#ffdb93'],[230,6,'#73354a'],[236,2,'#462143'],[240,12,'#301633']]){
        c.fillStyle=ink;c.fillRect(i-17,y,59,n);
      }
    }
    c.fillStyle='#140c21c0';c.beginPath();c.ellipse(width*.46,224,Math.min(83,width*.4),5,0,0,Math.PI*2);c.fill();
  }
  function paint(time){
    const w=2*canvas.clientWidth,h=2*canvas.clientHeight;
    if(!w||!h||!equip)return;
    const resized=w!==canvas.width||h!==canvas.height;
    if(!resized&&lastFrame!==-1&&(reduced.matches||time-lastFrame<1/30))return;
    const q=questions[step];
    if(resized||lastFrame===-1)backdrop(w,h,q);
    lastFrame=time;
    const c=canvas.getContext('2d');
    c.drawImage(bg,0,0);
    c.save();
    const t=reduced.matches?0:time;
    const scale=Math.min(w/139,h/143);
    c.scale(scale,scale);
    const width=w/scale,height=h/scale;
    for(let i=0;i<30;i++){
      const k=(t*(.14+(i%3)*.06)+i*.381)%1;
      const x=width*((i*.613)%1)+4*Math.sin(k*7+i),y=height*(.88-k*.82);
      c.globalAlpha=Math.sin(k*Math.PI);
      c.fillStyle=i%2?q.tint:'#ffeb9c';c.fillRect(x|0,y|0,1.4,1.4);
      if(i%5===0){c.fillRect((x|0)+.4,(y|0)-1.4,.6,4);c.fillRect((x|0)-1.4,(y|0)+.4,4,.6)}
    }
    c.globalAlpha=1;
    c.translate(width*.46,height*.896);
    c.imageSmoothingEnabled=false;
    const dt=reduced.matches ? .52 : (performance.now()/1000-started+.07)%3.1;
    const pose={on:0,vx:0,walk:0};
    if(dt<2.1){
      // Rallentamento all'impatto, poi rientro in guardia.
      const release=.15*Math.min(1,(dt-.22)/1.4)+.85*Math.max(0,(dt-1.62)/.48);
      attack.t=dt<.22?dt/.22*attack.impact:attack.impact+release*(attack.duration-attack.impact);
      pose.attack=attack;
    }
    const grade=Obi.grade();
    try{
      Obi.set(rank);
      Kata.draw(c,Scene.images,equip,pose,t);
    }finally{
      Obi.set(grade);
      c.restore();
    }
  }
  window.Via={setup,show,paint};
})();
