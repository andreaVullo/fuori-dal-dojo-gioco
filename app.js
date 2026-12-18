(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const K=window.Kumite, A=window.DojoAudio;
  const keys={ArrowLeft:'left',ArrowRight:'right',KeyA:'left',KeyD:'right',KeyS:'down',KeyF:'guard',ArrowDown:'down',KeyW:'jump',ArrowUp:'jump',KeyE:'climb',KeyR:'sheathe',Space:'jump',ShiftLeft:'dash',ShiftRight:'dash',KeyJ:'punch',KeyK:'kick',KeyL:'wave'};
  const digits=n=>String(n).padStart(6,'0');
  const storage='fuoridaldojo.gioco.demo.1.';
  const D=window.Dojo;
  const read=k=>{try{return localStorage.getItem(storage+k)}catch{return null}};
  function write(k,v){
    try{if(v===null)localStorage.removeItem(storage+k);else localStorage.setItem(storage+k,v);return true}catch{return false}
  }
  let g,ready=false,screen='menu',from='menu',saved=null;
  let muted=read('muted')==='1',record=Number(read('best'))||0;
  let best=Math.max(0,Math.min(11,Number(read('belt'))||0));
  let board=[],lastEntry,prior='menu',matchOrigin='menu',pending,showBoss=false,rankTime=0;
  let online=true,updating=false,offline=false,ticket=null,lastFetch=0;
  const rowsShown=()=>online?Classifica.rows:board;
  try{
    const request=JSON.parse(read('pendingScore'));
    if(request&&Classifica.valid(request)){ticket=request;if(!ticket.id)ticket.id=Classifica.newId()}
  }catch{}
  let rival=null,kitOrigin='menu',nextExercise=null,portraitKey='',trainingSeen=read('tutorial')==='1';
  let kit=Armeria.clean(null);
  try{kit=Armeria.clean(JSON.parse(read('kit')))}catch{}
  function worn(r){
    if(!r)return kit;
    return Armeria.clean({...kit,family:r.equip.family,tier:r.equip.tier,back:r.equip.back},r.weapons);
  }
  function openKit(){
    if(!ready||g?.tutorial)return;
    kitOrigin=screen;
    const state=g||saved,r=state?.run;
    view('locker');Armeria.show(worn(r),r,!!state?.w.weapons?.length);
  }
  function applyKit(){
    const selection=Armeria.kit();
    if((g||saved)&&!K.equip(g||saved,selection))return;
    // Un nuovo tentativo eredita solo l'aspetto, anche dopo uno Sprint.
    kit=Armeria.clean(selection);write('kit',JSON.stringify(kit));
    if(g){
      resetCam=true;hud();save();
    }else if(saved)write('game',JSON.stringify(saved));
    view(kitOrigin);
  }
  function lesson(after,dragon=false){
    nextExercise=after;g=Tutorial.create(dragon);
    g.run.equip={...kit};g.w.weapons=[];
    Obi.set(0);A.stage(1,false);
    tipTime=rankTime=0;
    for(const id of ['promoted','tip','secret','bossBar'])$(id).hidden=true;
    view('game');resize();hud();
  }
  function endLesson(){
    if(!g?.tutorial)return;
    if(!g.tutorial.dragon){trainingSeen=true;write('tutorial','1')}
    const next=nextExercise;nextExercise=null;
    clear();acc=0;
    if(next)run(next);
    else home();
  }
  function face(p,r){
    const danger=r.hp/r.max<.28;
    const frame=p.stun||p.burn?3:p.attack||p.rage||p.charge>.47?2:danger?4:
      p.combo>=3||p.parry>0||rankTime>0?5:g.t%3.8>3.67?1:0;
    const id=frame+'-'+(r.equip?.hair||0)+'-'+danger;
    if(id===portraitKey)return;
    portraitKey=id;
    const canvas=$('portrait'),c=canvas.getContext('2d');
    canvas.dataset.state=frame;canvas.classList.toggle('danger',danger);
    c.clearRect(0,0,144,144);c.imageSmoothingEnabled=true;
    c.drawImage(Scene.images.volti,(frame%3)*256,Math.floor(frame/3)*256,256,256,0,0,144,144);
    canvas.setAttribute('aria-label',['In guardia','Concentrato','In attacco','Colpito','Salute critica','In vantaggio'][frame]);
  }

  K.levels.forEach((name,i)=>{
    const label='Sprint '+String(i+1).padStart(2,'0')+' · '+name;
    $('format').add(new Option(label,i+1));$('mode').add(new Option(label,'s'+(i+1)));
  });
  $('cinema').checked=read('cinema')!=='0';
  $('cinema').onchange=()=>write('cinema',$('cinema').checked?'1':'0');
  try{
    const rows=JSON.parse(read('board'));
    if(Array.isArray(rows))board=rows.filter(x=>x&&Number.isFinite(x.score)&&typeof x.name==='string');
  }catch{}
  let mobile=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
  let last=0,elapsed=0,acc=0,saveAge=0,tipTime=0,resetCam=true,notice;
  const sources=new Map(),buttons=[...document.querySelectorAll('[data-key]')];
  let held={},pressed={},tap=null;
  const curioSet=new Set((read('curios')||'').split(',').map(Number).filter(n=>n>0&&n<=10));
  try{
    const old=JSON.parse(read('game'));
    if(old && ['play','shop'].includes(old.state) && old.run?.level>=1 && old.run.level<=10 && old.w?.enemies?.length===10){
      K.restoreWeapons(old);
      if(!read('kit'))kit=Armeria.clean(old.run.equip);
      saved=old;
    }
  }catch{}
  function save() {
    if(!g||g.tutorial||g.run.sprint||!['play','shop'].includes(g.state))return;
    if(g.run.score>record){record=g.run.score;write('best',record)}
    const data=JSON.stringify(g);
    saved=JSON.parse(data);
    saveAge=0;
    if(!write('game',data)&&!notice)message('Memoria locale non disponibile. La partita resta in questa scheda.');
  }
  function message(str) {
    $('message').textContent=str;$('message').hidden=false;
    clearTimeout(notice);
    notice=setTimeout(()=>$('message').hidden=true,3600);
  }
  function icon(canvas,kind){
    canvas.width=96;canvas.height=96;
    DojoPixel.draw(canvas.getContext('2d'),kind,48,48,96);
  }
  function image(kind) {const c=document.createElement('canvas');icon(c,kind);return c}
  for(const node of document.querySelectorAll('[data-icon]'))icon(node,node.dataset.icon);
  function set(id,txt){if($(id).textContent!==String(txt))$(id).textContent=txt}
  function soundUI(){
    A.setMuted(muted);
    $('sound').querySelector('use').setAttribute('href',muted?'#i-muted':'#i-sound');
    $('sound').title=muted?'Attiva audio':'Disattiva audio';
    $('sound').setAttribute('aria-label',$('sound').title);
    $('sound').setAttribute('aria-pressed',String(!muted));
  }
  function sound(){muted=!muted;write('muted',muted?'1':'0');soundUI();if(!muted)A.sfx('select')}
  function fullUI(){
    const active=!!(document.fullscreenElement||document.webkitFullscreenElement);
    $('full').hidden=!(document.fullscreenEnabled||document.webkitFullscreenEnabled);
    $('full').querySelector('use').setAttribute('href',active?'#i-small':'#i-full');
    $('full').title=active?'Esci da schermo intero':'Schermo intero';
    $('full').setAttribute('aria-label',$('full').title);
  }
  async function fullscreen(){
    try{
      const root=document.documentElement;
      if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
      else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root);
    }catch{message('Schermo intero non disponibile.')}
  }
  function clear(){
    held={};pressed={};tap=null;sources.clear();buttons.forEach(b=>b.classList.remove('active'));
  }
  function refreshTouch(){
    document.body.classList.toggle('touching',mobile);
    $('touch').hidden=!mobile||screen!=='game';
  }
  function resize(){Scene.resize(!!g);resetCam=true}
  function view(next){
    clear();screen=next;
    document.body.dataset.screen=next;
    $('view').classList.toggle('world',!!g);
    $('menu').hidden=!!g||next==='story';$('menu').inert=screen!=='menu';
    $('hud').hidden=!g||next==='story';
    $('exercise').hidden=!g?.tutorial||next!=='game';
    $('hud').classList.toggle('training',!!g?.tutorial);
    $('kitPause').hidden=!!g?.tutorial;
    $('tutorial').hidden=from!=='menu';
    $('pause').hidden=!!g?.tutorial;
    $('story').hidden=next!=='story';
    $('shade').hidden=['game','menu','story'].includes(screen);
    for(const panel of document.querySelectorAll('.panel')){
      panel.hidden=panel.id!==next;
      if(!panel.hidden)panel.scrollTop=0;
    }
    refreshTouch();
    if(document.activeElement instanceof HTMLButtonElement)document.activeElement.blur();
    A.mode(next==='game'?'game':next==='menu'?'menu':['shop','result'].includes(next)?'end':'pause');
    last=performance.now();acc=0;
  }
  function home(){
    g=null;
    Obi.set(saved?D.grade(saved):best);D.belt($('bestBelt'),best);
    $('new').hidden=!saved;
    document.body.classList.toggle('has-save',!!saved);
    set('new','CONTINUA · LIV. '+(saved?.run.level||1));
    if(ready){$('play').disabled=false;set('playText',saved?'RICOMINCIA':'GIOCA')}
    view('menu');resize();
  }
  function promotion(announce=false){
    const n=D.grade(g);Obi.set(n);
    if(n>best){best=n;write('belt',best)}
    D.belt($('obi'),n);set('grade',D.title(n));
    if(!announce||g.run.master||g.run.sprint)return;
    A.sfx('belt');
    if(g.state==='play'){
      D.belt($('newBelt'),n);
      set('promotion','Cintura '+D.name(n).toLowerCase()+' · '+D.title(n));
      rankTime=2.4;$('promoted').hidden=false;
    }
  }
  function scene(kind,done){
    if(!$('cinema').checked){done();return}
    view('story');Story.show(kind,g,done);
  }
  function run(level,opening=false){
    g=level;K.equip(g,worn(g.run));resetCam=true;tipTime=0;$('tip').hidden=true;
    showBoss=false;rankTime=0;$('promoted').hidden=true;
    D.begin(g);promotion();
    const r=g.run;
    Alture.badge($('curio'),r.level);
    set('act',(r.sprint?'SPRINT ':r.master?'M. ':'LIV. ')+String(r.level).padStart(2,'0'));set('title',K.levels[r.level-1]);
    rival=r.sprint?D.top(board,D.category(r),D.code(r.seed),true)[0]:null;
    $('pace').hidden=!rival;$('rival').hidden=!rival?.trace;
    if(rival)set('pace','◆ '+D.precise(rival.seconds));
    if(r.sprint)g.trace=[];
    $('markers').replaceChildren(...g.w.enemies.map(e=>{
      const mark=document.createElement('span');mark.style.left=e.origin/g.w.width*100+'%';return mark;
    }));
    A.stage(r.level,g.arena);A.phase(g.w.enemies[9].bossPhase||1);
    view(g.state==='shop'?'shop':'game');resize();
    hud();save();
    if(g.state==='shop'){drawShop();return}
    const enter=()=>{
      view('game');A.sfx('start');
      if(g.t<.05)emit('toast',{text:'Prova · '+D.trial(g).task,icon:'scroll'});
    };
    if(opening&&!r.master&&!r.sprint)scene('alba',()=>{
      if(trainingSeen)enter();else lesson(level);
    });else enter();
  }
  function random(){return crypto.getRandomValues(new Uint32Array(1))[0]}
  function start({seed,master,sprint,path}){
    if(!ready)return;
    const r=K.fresh(seed,path);r.master=master&&best===11;
    if(sprint){
      r.sprint=r.level=sprint;r.startGrade=best;r.master=false;
      r.training=Math.floor(sprint/2);
    }
    run(K.stage(r),true);
  }
  function requestStart(seed,master=false,sprint=0){
    if(!ready)return;
    pending={seed,master,sprint,origin:screen};
    showPaths();
  }
  function showPaths(){
    view('path');
    Via.show(pending.path,kit,pending.sprint||1,pending.sprint?best:pending.master?11:0);
  }
  function choosePath(path){
    if(screen!=='path')return;
    pending.path=path;
    if(!saved||pending.sprint){start(pending);return}
    set('confirmText','Riparti dal livello 1. Sostituirai il salvataggio del livello '+saved.run.level+'. Aspetto, cinture e record restano tuoi.');
    view('confirm');
  }
  function play(){requestStart(random())}
  function pause(){
    if(screen!=='game'||g?.tutorial)return;
    save();view('break');
    const r=g.run;
    const n=D.grade(g),goal=D.trial(g);
    D.belt($('pauseBelt'),n);set('pauseGrade',D.full(n));
    set('home',r.sprint?'ESCI DALLO SPRINT':'SALVA ED ESCI');
    set('summary',(r.sprint?'Sprint ':r.master?'Maestro ':'Livello ')+r.level+' · '+K.levels[r.level-1]+' · '+D.time(r.seconds)+'\n'+r.kills+(r.sprint?'/10':'/100')+' vittorie  ·  '+r.scrolls+' pergamene  ·  '+(r.medals||0)+' prove\nAllenamento +'+(7*r.training)+'%  ·  Mappa '+D.code(r.seed));
    set('pauseTrial','Prova · '+goal.task+' · '+goal.progress+'\nPremio +1.500 punti e 25 monete');
    $('equipment').replaceChildren(...r.relics.map(k=>{
      const button=document.createElement('button');const [label,desc]=K.relics[k];
      button.title=label+' · '+desc;button.setAttribute('aria-label',button.title);
      button.append(image(k));button.onclick=()=>message(button.title);return button;
    }));
  }
  const shopItems={heal:['heart','Cura +40'],life:['lucky','Vita +1'],reroll:['scroll','Cambia trio'],train:['fist','Danni +7%']};
  function drawShop(){
    const r=g.run;
    const n=D.grade(g);D.belt($('shopBelt'),n);
    set('shopGrade',D.full(n));
    set('trialResult',g.bonus?'Prova superata · +1.500 pt · +25 monete':'Prova mancata · '+D.trial(g).task);
    set('cleared','LIVELLO '+r.level+' SUPERATO');
    set('gold',r.coins);
    set('shopTip',g.pick?'Reliquia ottenuta. Recuperi 20 PV al prossimo livello.':'Scegli una reliquia gratuita. La manterrai per tutta la partita.');
    $('cards').replaceChildren(...g.choices.map(k=>{
      const b=document.createElement('button');
      const label=document.createElement('b');
      label.textContent=K.relics[k][0];
      b.append(image(k),label,document.createTextNode(K.relics[k][1]));
      b.disabled=!!g.pick;b.dataset.relic=k;
      b.classList.toggle('chosen',g.pick===k);
      b.onclick=()=>buy(k);return b;
    }));
    $('stock').replaceChildren(...Object.entries(shopItems).map(([k,[iconName,label]])=>{
      const b=document.createElement('button'),price=K.price(g,k),cost=document.createElement('span');
      b.dataset.buy=k;
      cost.append(image('coin'),String(price));
      const max=k==='life'&&r.lives===5||k==='train'&&r.training===5||k==='heal'&&r.hp===r.max;
      if(max)cost.textContent='MAX';
      b.append(image(iconName),label,cost);b.disabled=max||r.coins<price||k==='reroll'&&!!g.pick;
      b.onclick=()=>buy(k);return b;
    }));
    set('advance','LIVELLO '+(r.level+1));$('advance').disabled=!g.pick;
  }
  function buy(k){
    if(screen==='shop'&&K.shop(g,k)){
      A.unlock();A.sfx('buy');drawShop();hud();save();
    }
  }
  function finish(){
    if(g.run.sprint&&g.state==='shop')g.state='won';
    if(g.state!=='lost'){D.prize(g);promotion(true)}
    if(g.state==='shop'){view('shop');save();drawShop();return}
    const r=g.run,won=g.state==='won';
    if(!r.sprint){saved=null;write('game',null)}
    $('entry').hidden=false;$('alias').value=read('alias')||'';
    $('alias').setCustomValidity('');
    D.belt($('endBelt'),D.grade(g));set('endGrade',D.full(D.grade(g))+' · '+(r.sprint?(g.bonus?'Prova superata':'Prova mancata'):(r.medals||0)+'/10 prove'));
    if(!r.sprint&&r.score>record){record=r.score;write('best',record)}
    set('outcome',won?(r.sprint?'SPRINT COMPLETATO':'100 VITTORIE!'):'FINE PARTITA');
    const info=r.sprint?'Sprint '+r.level:won?r.master?'Percorso Maestro completato':'Modalità Maestro sbloccata':'Livello '+r.level;
    set('resultStats',info+' · '+D.precise(Math.ceil(r.seconds*100)/100)+' · Mappa '+D.code(r.seed));
    $('prize').hidden=!won;
    set('total',digits(r.score));set('kills',r.kills+(r.sprint?'/10':'/100'));set('chain','×'+r.bestCombo);set('seals',r.scrolls+(r.sprint?'/3':'/30'));
    const showResult=()=>{view('result');podium();refreshBoard()};
    if(won&&!r.sprint)scene('ritorno',showResult);else showResult();
  }
  function drawWeapon(icon,{family,tier}){
    const c=icon.getContext('2d');
    icon.width=icon.height=96;
    c.save();c.imageSmoothingEnabled=false;
    c.translate(family==='bow'?55:family==='spear'?30:22,family==='bow'?50:family==='spear'?64:72);
    c.rotate(family==='bow'?.44:-.77);
    const scale=family==='spear'?.91:family==='bow'?.97:1.41;
    c.scale(scale,scale);c.shadowBlur=5;c.shadowColor=Armeria.colors[tier-1];
    Armeria.sprite(c,Scene.images.armi,family,tier,g.t);c.restore();
  }
  function hud(){
    const {p,run:r}=g;
    $('keybar').hidden=r.level>1||!!g.tutorial;
    const pad=document.body.classList.contains('playingPad');
    const weapon=$('heldWeapon'),button=$('sheathe'),back=r.equip.back;
    const {family,tier}=back||r.equip;
    const wid=family+tier+!!back+pad+mobile;
    if(weapon.dataset.id!==wid){
      weapon.dataset.id=wid;
      button.hidden=weapon.hidden=family==='hand';
      if(!weapon.hidden){
        const action=back?'Estrai':'Riponi',hotkey=pad?'R3':'R';
        const name=Armeria.names[family][tier-1];
        const stat=back?'KARATE':({sword:'SPADA',bow:'ARCO',spear:'LANCIA'})[family]+' · '+tier;
        const label=action+' '+name+(mobile&&!pad?'':' ('+hotkey+')');
        weapon.title=label;weapon.setAttribute('aria-label',label);
        weapon.style.color=back?'#97ffe7':Armeria.colors[tier-1];
        weapon.textContent=stat;
        const hint=document.createElement('span');
        hint.textContent=hotkey+' '+action;weapon.append(hint);
        button.setAttribute('aria-label',label);
        button.classList.toggle('stored',!!back);
        button.querySelector('canvas').hidden=!back;
        if(back)drawWeapon(button.querySelector('canvas'),back);
      }
    }
    const charging=p.attack?.key==='wave'&&!p.attack.started;
    const wave=charging||r.ki>=K.waveCost(g);
    const dragon=r.ki+(charging?K.waveCost(g):0)>=K.dragonCost(g);
    $('hud').classList.toggle('dragonReady',dragon);
    $('waveLabel').classList.toggle('lit',wave);
    set('waveText',dragon?'Tieni per il drago':'Onda Ki');
    const keyWave=$('castKi');
    keyWave.classList.toggle('dragonReady',dragon);
    keyWave.classList.toggle('cool',!wave&&!g.tutorial);
    const describe=dragon?'Tieni premuto per l’Onda del drago':'Onda Ki';
    if(keyWave.getAttribute('aria-label')!==describe)keyWave.setAttribute('aria-label',describe);
    if(g.tutorial){
      set('exerciseText',Tutorial.hint(g));
      set('tutorialSkip',document.body.classList.contains('playingPad')?'START · SALTA':'SALTA ▸');
      return;
    }
    face(p,r);
    const n=D.grade(g),next=n===0?5:Math.min(100,n*10),base=n===1?5:n===0?0:(n-1)*10;
    $('gradeProgress').firstElementChild.style.width=(n===11||r.sprint?100:Math.max(0,Math.min(100,(r.kills-base)*100/(next-base))))+'%';
    $('gradeProgress').style.setProperty('--belt',Obi.color(n));
    const chain=p.chainTime&&p.chainText?p.chainText:'';
    const moves=$('comboMoves');
    const label=p.attack?.dragon?'ONDA DEL DRAGO':p.attack?.ultimate?p.attack.name:pad?chain.replaceAll('J','X').replaceAll('K','B'):chain;
    const icons=!!(mobile&&!pad&&!p.attack?.ultimate&&chain);
    if(moves.dataset.label!==label+icons){
      moves.dataset.label=label+icons;
      if(icons)moves.replaceChildren(...chain.split('').map(k=>document.querySelector('[data-key='+(k==='J'?'punch':'kick')+'] svg').cloneNode(true)));
      else moves.textContent=p.attack?.ultimate||p.attack?.dragon?label:label.split('').join(' › ');
    }
    if(p.attack?.dragon){
      moves.classList.add('chiusa');
      moves.style.setProperty('--window',Math.max(0,(p.attack.duration-p.attack.t)/(p.attack.duration-p.attack.impact)).toFixed(2));
    }else if(chain){
      $('comboMoves').classList.toggle('chiusa',!!p.attack?.finisher);
      $('comboMoves').style.setProperty('--window',Math.min(1,p.chainTime/.39).toFixed(2));
    }
    set('hpText',r.hp);set('kiText',Math.floor(r.ki));
    $('hp').style.transform='scaleX('+r.hp/r.max+')';
    $('ki').style.transform='scaleX('+r.ki/100+')';
    set('coins',r.coins);set('lives',r.lives);set('scrolls',g.sigils+'/3');set('score',digits(r.score));
    set('combo',p.combo>=2?p.combo+' COMBO':'');
    set('race',r.sprint?D.precise(r.seconds):D.time(r.seconds));
    if(r.sprint){
      // Un campione ogni 200 ms, massimo quattro minuti per ogni traccia.
      const step=r.seconds*5,i=Math.floor(step);
      if(i<1200&&g.trace.length<=i)g.trace.push(Math.round(1000*p.x/g.w.width));
      if(rival?.trace){
        const x=rival.trace[i]??1000,y=rival.trace[i+1]??x;
        $('rival').style.left=((x+(y-x)*(step-i))/10)+'%';
      }
    }
    const boss=g.w.enemies[9];
    $('bossBar').hidden=!g.arena||boss.hp<=0;
    if(g.arena){
      const [name,,color]=K.guardians[Math.floor((r.level-1)/2)];
      set('bossName',name);set('phase','FASE '+(boss.bossPhase||1)+'/3');
      $('bossBar').style.setProperty('--element',color);
      $('bossHp').style.transform='scaleX('+boss.hp/boss.max+')';
    }
    const secret=g.w.secret;
    const up=secret&&p.y<100;
    const high=up&&g.inSky;
    set('progress',up?'↑ '+Math.max(0,Math.round((427-p.y)/10))+' M · '+(g.skyWon?'TESORO TROVATO':'IN QUOTA'):g.defeated===10?'PORTALE APERTO':g.defeated+'/10 MASCHERE');
    $('secret').hidden=!high||tipTime>0;
    if(high){
      set('secretName',g.skyWon?Alture.loot[r.level-1]:secret.name);
      set('secretTime',g.skyWon?'✓':Math.max(0,Math.ceil(45-(r.seconds-g.skyStart)))+'s');
    }
    const pos=p.x/g.w.width*100+'%';
    $('you').style.left=pos;$('journey').style.width=pos;
    g.w.enemies.forEach((e,i)=>$('markers').children[i].classList.toggle('done',!e.hp));
    $('dashLabel').classList.toggle('cool',p.dodge>0||r.ki<K.dashCost);
    for(const b of buttons){
      if(b.dataset.key==='climb'){
        const pickup=K.weaponNear(g);
        b.classList.toggle('reach',!!(pickup||p.hook||p.ladder||K.hookNear(g)||K.ladderNear(g)));
        const action=pickup?'Raccogli '+Armeria.names[pickup.family][pickup.tier-1]:'Scala o gancio';
        if(b.getAttribute('aria-label')!==action)b.setAttribute('aria-label',action);
      }
      if(b.dataset.key==='jump')b.classList.toggle('reach',!p.hook&&!p.ladder&&p.on<0&&!!K.hookNear(g,p.unhook??-1));
      if(b.dataset.key==='dash')b.classList.toggle('cool',p.dodge>0||r.ki<K.dashCost);
    }
    const buffs=['counter','rage','shield','magnet','burn','stun'].filter(k=>p[k]>0&&!(k==='stun'&&p.burn));
    const labels={counter:'Riposta +35%',rage:'Furia',shield:'Scudo',magnet:'Magnete',burn:'Fuoco',stun:'Stordito'};
    const id=buffs.map(k=>k+Math.ceil(p[k])).join();
    if($('buffs').dataset.id!==id){
      $('buffs').dataset.id=id;
      $('buffs').replaceChildren(...buffs.map(k=>{
        const el=document.createElement('span'),bad=k==='stun'||k==='burn';
        el.classList.toggle('negative',bad);
        if(k==='counter'){el.className='riposte';el.append(image('fist'),labels.counter)}
        else el.append(image(bad?k==='burn'?'rage':'lightning':k),labels[k]+(bad?'':' '+Math.ceil(p[k])+'s'));
        return el;
      }));
    }
  }
  function emit(type,val){
    if(type==='sound')A.sfx(val);
    else if(type==='boss'){
      A.stage(g.run.level,val);A.phase(g.w.enemies[9].bossPhase||1);
      if(val&&!g.metBoss){g.metBoss=true;showBoss=true}
    }
    else if(type==='phase')A.phase(val);
    else if(type==='reveal'||type==='weapon'||type==='sheathe'){
      const {family,tier}=val.back||val;
      const title=Armeria.names[family][tier-1];
      const school={sword:'spada',bow:'arco',spear:'lancia'}[family];
      const text=type==='reveal'?'La via '+(family==='bow'?'dell’arco':'della '+school)+' · '+title:
        type==='sheathe'&&val.back?'Karate · Arma sulla schiena':
        title+' · Liv. '+tier+(g.run.equip.back?' · Riposta':'');
      emit('toast',{text});
      const icon=$('tipIcon');icon.hidden=false;drawWeapon(icon,{family,tier});
      if(type==='reveal'){tipTime=3.2;A.sfx('belt')}
      if(type==='sheathe'){tipTime=.9;A.sfx('select')}
      saveAge=3;
    }
    else if(type==='checkpoint')saveAge=3;
    else if(type==='secret'){
      curioSet.add(g.run.level);write('curios',[...curioSet].join(','));
      saveAge=3;
    }
    else if(type==='respawn')resetCam=true;
    else if(type==='toast'){
      set('tipText',val.text);tipTime=val.text.startsWith('Prova')?3.2:2;
      $('tipIcon').hidden=!val.icon;if(val.icon)icon($('tipIcon'),val.icon);$('tip').hidden=false;
    }else Scene.event(type,val);
  }
  function input(id,key){
    // Scegli al momento della pressione. Passare davanti a una scala in
    // volo non interrompe la planata e Spazio rimane sempre un salto.
    if((id==='KeyW'||id==='ArrowUp')&&key==='jump'&&g&&!g.tutorial&&
       (g.p.ladder||(g.p.on>=0&&K.ladderNear(g))))key='up';
    const was=sources.get(id);
    if(was===key)return;
    sources.delete(id);
    if(was)held[was]=Array.from(sources.values()).includes(was);
    if(key){
      sources.set(id,key);
      if((id==='KeyA'||id==='KeyD'||typeof id==='number')&&(key==='left'||key==='right')&&!was){
        const now=performance.now();
        if(tap&&tap.dir===key&&now-tap.at<=270){
          pressed.dashDir=key==='left'?-1:1;pressed.dash=true;tap=null;
        }else tap={dir:key,at:now};
      }
      if(!held[key])pressed[key]=true;
      held[key]=true;
    }
    buttons.forEach(b=>b.classList.toggle('active',!!held[b.dataset.key]));
  }
  function bind(id,fn){
    $(id).onclick=()=>{A.unlock();if(!['sound','play','retry','advance'].includes(id))A.sfx('select');fn()};
  }
  function showBelts(){
    D.ladder($('ladder'),best);
    $('collection').hidden=curioSet.size===0;
    if(curioSet.size){
      set('relicCount','Tesori delle nuvole · '+curioSet.size+'/10');
      $('curios').replaceChildren(...Alture.loot.map((label,i)=>{
        const tile=document.createElement('button');
        if(curioSet.has(i+1)){
          const c=document.createElement('canvas');Alture.badge(c,i+1);tile.append(c);
          tile.setAttribute('aria-label',label);tile.title=label;
          tile.onclick=()=>message('Livello '+(i+1)+' · '+label);
        }else{tile.disabled=true;tile.textContent='?'}
        return tile;
      }));
    }
    set('milestone',best===0?'Parti dalla bianca. Dopo cinque vittorie ricevi la prima arancione. Ogni portale vale un altro grado.':best===11?'Shodan raggiunto. In Sfida puoi affrontare la modalità Maestro.':'Grado massimo · '+D.full(best)+'. Supera il portale '+best+' per ottenere il grado successivo.');
    view('belts');
  }
  function podium(){
    const top=D.top(Classifica.rows,D.category(g.run),'',false);
    const text=offline?'Classifica offline':!Classifica.updated?'Classifica online…':
      !top.length?'Nessun record online. Puoi essere il primo!':
      'Record online · '+top[0].name+' · '+digits(top[0].score)+' pt';
    set('podium',text);
  }
  function ticketSent(row){
    if(ticket&&ticket.id&&row.id)return ticket.id===row.id;
    return !!ticket&&ticket.name===row.name&&ticket.score===row.score&&ticket.seconds===row.seconds&&
      ticket.seed===row.seed&&ticket.kills===row.kills&&ticket.path===row.path&&ticket.won===row.won&&D.category(ticket)===D.category(row);
  }
  // Invio del risultato al servizio della classifica: nessun account.
  // Lo stesso identificativo si può reinviare senza creare doppioni.
  let sending=false,sendError='';
  async function send(){
    if(!ticket||sending)return;
    if(!ticket.id)ticket.id=Classifica.newId();
    sending=true;sendError='';
    if(screen==='board')standings();
    try{
      const {trace,...body}=ticket;
      await Classifica.submit(body);
      write('pendingScore',null);
    }catch(e){
      sendError=e?.message==='troppi'||e?.message==='limit'?'Troppi invii, riprova tra un minuto.':
        e?.message==='nome'?'Nickname non valido.':e?.message==='dati'||e?.message==='coerenza'?'Dati della partita non validi.':'Servizio non raggiungibile.';
    }
    sending=false;
    if(screen==='board'){boardMaps();standings()}
    if(screen==='result')podium();
  }
  async function refreshBoard(force=false){
    if(updating)return;
    updating=true;lastFetch=Date.now();
    if(online&&screen==='board')standings();
    try{await Classifica.load(force);offline=false}
    catch{offline=true}
    updating=false;
    if(screen==='board'&&online){boardMaps();standings()}
    if(screen==='result')podium();
  }
  function chooseBoard(global){
    online=global;
    $('global').setAttribute('aria-pressed',String(online));
    $('device').setAttribute('aria-pressed',String(!online));
    $('refresh').hidden=!online;
    boardMaps();standings();
    if(online)refreshBoard(!!ticket);
    if(online&&ticket&&!sending&&!Classifica.rows.some(ticketSent))send();
  }
  // Aggiorna al ritorno dal modulo e durante la consultazione. Nessuna
  // richiesta periodica in partita o con la scheda in secondo piano.
  function checkBoard(){
    if(screen!=='board'||!online||document.hidden||updating)return;
    if(Date.now()-lastFetch>90000)refreshBoard(false);
  }
  addEventListener('focus',checkBoard);
  document.addEventListener('visibilitychange',checkBoard);
  addEventListener('online',()=>{if(screen==='board'&&online||screen==='result')refreshBoard(true)});
  setInterval(()=>{if(Date.now()-lastFetch>90000)checkBoard()},15000);
  function boardMaps(){
    const value=$('mapSelect').value;
    const list=new Set(rowsShown().filter(row=>D.category(row)===$('mode').value).map(row=>D.code(row.seed)));
    $('mapSelect').replaceChildren(new Option('Ogni mappa',''),...[...list].map(m=>new Option(m,m)));
    if(list.has(value))$('mapSelect').value=value;
  }
  function standings(){
    const list=$('ranking'),mode=$('mode').value,race=$('order').value==='speed';
    const rows=D.top(rowsShown(),mode,$('mapSelect').value,race);
    list.replaceChildren();
    const sent=online&&Classifica.rows.some(ticketSent);
    if(sent)write('pendingScore',null);
    $('sendAgain').hidden=!online||!ticket||sent||sending||!sendError;
    if(!$('sendAgain').hidden)$('sendAgain').firstElementChild.textContent=ticket.name+' · '+ticket.score+' pt · '+sendError+' ';
    const status=sending?'Invio del punteggio…':updating?'Aggiorno la classifica…':offline?
      (Classifica.limit>Date.now()?'Troppe richieste.':'Classifica non raggiungibile.')+(Classifica.updated?' Ultima classifica salvata.':' Riprova tra poco.'):
      sent?'Punteggio pubblicato.':'Top 10 online · Il miglior risultato di ogni giocatore';
    set('summaryScore',online?status:rows.length?'Top 10 locale · Seleziona un nome per ripetere la sfida':'Sul dispositivo · Record campagna '+digits(record)+' pt');
    if(!rows.length){
      const el=document.createElement('p');
      el.textContent=online&&!Classifica.updated?(updating?'Lettura dei punteggi online…':'I tuoi risultati sono disponibili su «Sul dispositivo».'):
        race?'Completa il percorso e registra il tuo tempo.':mode==='master'?'Ottieni la cintura nera e completa una partita Maestro.':
        online?'Nessun risultato per questa prova. A fine partita puoi pubblicare i tuoi punti anche se perdi.':'Inserisci il tuo nickname a fine partita e premi Salva qui.';
      list.append(el);return;
    }
    const header=document.createElement('div');
    const cell=(row,v)=>{const a=document.createElement('span');a.textContent=v;row.append(a);return a};
    for(const v of ['#','Nome','Grado','Punti','Tempo','Mappa'])cell(header,v);
    list.append(header);
    rows.forEach((v,i)=>{
      const row=document.createElement('button');
      cell(row,i+1);cell(row,v.name);
      const icon=document.createElement('canvas');
      D.belt(icon,v.grade);cell(row,D.title(v.grade)).prepend(icon);
      cell(row,digits(v.score));cell(row,D.precise(v.seconds));
      cell(row,D.code(v.seed));
      row.title=v.kills+' vittorie · Sfida sulla mappa '+D.code(v.seed);
      if(v===lastEntry||ticketSent(v))row.classList.add('latest');
      row.onclick=()=>openMatch(v.seed,v.master,v.sprint);
      list.append(row);
    });
  }
  function scores(global=true){
    prior=screen==='result'?'result':'menu';
    const current=g?.run||board[0]||{};
    $('mode').value=D.category(current);
    $('order').value=current.sprint&&(current.won||g?.state==='won')?'speed':'score';$('mapSelect').value='';
    view('board');chooseBoard(global);
  }
  function setSeed(n){
    $('seed').value=D.code(n);$('seed').setCustomValidity('');setRule();
  }
  function setRule(){
    const level=Number($('format').value);
    $('hard').parentElement.hidden=!!level;
    if(level){
      const code=$('seed').value.toUpperCase().padStart(8,'0');
      const rival=D.top(board,'s'+level,code,true)[0];
      set('rule',rival?'Tempo da battere · '+rival.name+' · '+D.precise(rival.seconds)+'. Segui il rombo azzurro sulla mappa.':'Sprint · 10 avversari e un portale. La campagna e il grado restano invariati.'+(code===D.code(D.today())?' Mappa del giorno.':''));
      return;
    }
    set('rule',($('hard').checked?'Maestro · Più élite, più ostacoli e attacchi più rapidi.':best!==11?'Vinci i 100 incontri per sbloccare Maestro.':'Percorso · Dalla bianca alla nera.')+
      ($('seed').value.toUpperCase()===D.code(D.today())?' Mappa del giorno.':''));
  }
  $('format').onchange=setRule;
  function openMatch(seed,master=false,sprint=0){
    matchOrigin=screen;
    $('format').value=String(sprint);
    $('hard').disabled=best<11;$('hard').checked=master&&best===11;
    setSeed(seed);view('match');
  }
  function beginMatch(){
    const value=$('seed').value.trim();
    if(!/^[a-f0-9]{1,8}$/i.test(value)){
      $('seed').setCustomValidity('Inserisci da 1 a 8 caratteri tra 0–9 e A–F.');$('seed').reportValidity();return;
    }
    requestStart(parseInt(value,16),$('hard').checked,Number($('format').value));
  }
  $('seed').oninput=()=>{$('seed').setCustomValidity('');setRule()};
  $('hard').onchange=setRule;
  $('entry').onsubmit=e=>{
    e.preventDefault();
    if(screen!=='result'||$('entry').hidden)return;
    const name=$('alias').value.trim().normalize('NFC');
    const publish=e.submitter?.id!=='onlyHere';
    if(!name||publish&&!Classifica.validName(name)){
      $('alias').setCustomValidity('Usa un nickname di 1–14 lettere o numeri. Puoi aggiungere spazi, punti, trattini e apostrofi.');
      $('alias').reportValidity();return;
    }
    board=D.add(board,g,name);lastEntry=board[0];
    if(!write('board',JSON.stringify(board)))message('La classifica resterà in questa scheda.');
    write('alias',name);
    $('entry').hidden=true;
    const shared=publish&&Classifica.valid(lastEntry);
    if(shared){
      lastEntry.id=Classifica.newId();
      ticket=lastEntry;sendError='';
      const {trace,...pendingScore}=ticket;
      write('pendingScore',JSON.stringify(pendingScore));
    }else if(publish)message('Risultato salvato solo su questo dispositivo. I dati della partita non sono validi per la classifica online.');
    A.sfx('belt');scores(!!shared);
  };
  $('alias').oninput=()=>$('alias').setCustomValidity('');
  $('mode').onchange=()=>{boardMaps();standings()};
  $('order').onchange=$('mapSelect').onchange=standings;
  bind('challenge',()=>openMatch(D.today(),best===11,best===11?0:1));bind('daily',()=>setSeed(D.today()));bind('random',()=>setSeed(random()));
  bind('begin',beginMatch);bind('closeMatch',()=>view(matchOrigin));
  bind('grades',showBelts);bind('closeBelts',home);
  bind('scores',scores);bind('showScore',scores);bind('closeBoard',()=>view(prior));
  bind('global',()=>chooseBoard(true));bind('device',()=>chooseBoard(false));
  bind('refresh',()=>refreshBoard(true));
  bind('discardTicket',()=>{ticket=null;sendError='';write('pendingScore',null);standings()});
  bind('openTicket',send);
  bind('compete',()=>openMatch($('mapSelect').value?parseInt($('mapSelect').value,16):D.today(),$('mode').value==='master',Number($('mode').value.slice(1))||0));
  $('skip').onclick=()=>Story.advance(true);$('line').onclick=()=>Story.advance();$('art').onclick=()=>Story.advance();
  Armeria.setup();
  bind('kitMenu',openKit);bind('kitPause',openKit);
  $('heldWeapon').onclick=()=>{
    if(screen==='game'&&!g?.tutorial){pressed.sheathe=true;$('heldWeapon').blur()}
  };
  bind('applyKit',applyKit);bind('closeLocker',()=>view(kitOrigin));
  bind('tutorial',()=>lesson(null));bind('tutorialSkip',endLesson);
  bind('play',play);bind('resume',()=>view('game'));bind('pause',pause);
  bind('help',()=>{from='menu';view('guide')});
  bind('controls',()=>{from='break';view('guide')});
  bind('back',()=>view(from));bind('full',fullscreen);bind('sound',sound);
  Via.setup(choosePath,()=>view(pending.origin));
  bind('new',()=>{if(saved)run(JSON.parse(JSON.stringify(saved)))});
  bind('restart',()=>requestStart(g.run.seed,g.run.master,g.run.sprint||0));
  bind('startOver',()=>start(pending));bind('cancel',()=>view('path'));bind('home',home);
  bind('advance',()=>{const stage=K.next(g);if(stage)run(stage)});
  bind('return',home);bind('retry',()=>requestStart(random(),g.run.master,g.run.sprint||0));
  bind('repeat',()=>requestStart(g.run.seed,g.run.master,g.run.sprint||0));
  for(const btn of buttons){
    btn.addEventListener('pointerdown',e=>{
      if(screen!=='game')return;
      e.preventDefault();A.unlock();btn.setPointerCapture(e.pointerId);input(e.pointerId,btn.dataset.key);
    });
    btn.addEventListener('pointermove',e=>{
      if(!sources.has(e.pointerId))return;
      const under=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-key]');
      if(under)input(e.pointerId,under.dataset.key);
    });
    for(const event of ['pointerup','pointercancel','lostpointercapture'])btn.addEventListener(event,e=>input(e.pointerId,null));
    btn.addEventListener('contextmenu',e=>e.preventDefault());
  }
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||!ready)return;
    if(e.target.closest?.('input,select')){
      if(e.code==='Escape')e.target.blur();
      if(e.target.id==='seed'&&e.code==='Enter'){e.preventDefault();beginMatch()}
      return;
    }
    if(g?.tutorial&&e.code==='Escape'){e.preventDefault();endLesson();return}
    if(screen==='locker'&&e.code==='KeyR'){e.preventDefault();if(!e.repeat)$('kitStow').click();return}
    if(screen==='path'){
      const options=[...$('path').querySelectorAll('[data-path]')];
      let i=options.findIndex(el=>el.getAttribute('aria-pressed')==='true');
      const dir=({ArrowLeft:-1,KeyA:-1,ArrowUp:-1,KeyW:-1,ArrowRight:1,KeyD:1,ArrowDown:1,KeyS:1})[e.code];
      if(dir||/^Digit[1-3]$/.test(e.code)){
        e.preventDefault();
        const n=dir?(i+dir+options.length)%options.length:+e.code.slice(-1)-1;
        const pick=options[n];if(pick){pick.click();pick.focus({preventScroll:true})}
      }else if(e.code==='Escape'){e.preventDefault();$('cancelPath').click()}
      else if(['Enter','Space'].includes(e.code)&&e.target.id!=='cancelPath'){
        e.preventDefault();
        if(!e.repeat){if(e.target.dataset.path&&e.target.getAttribute('aria-pressed')!=='true')e.target.click();$('startPath').click()}
      }
      return;
    }
    if(screen==='story'&&['Enter','Space','Escape'].includes(e.code)){
      e.preventDefault();if(!e.repeat)Story.advance(e.code==='Escape'||e.target.id==='skip');return;
    }
    if((e.code==='Enter'||e.code==='Space')&&e.target.closest?.('button,a'))return;
    if(e.repeat){if(e.code in keys)e.preventDefault();return}
    if(!keys[e.code]&&!['Escape','KeyP','KeyM','Enter'].includes(e.code))return;
    e.preventDefault();A.unlock();
    if(e.code==='Escape'||e.code==='KeyP'){
      if(screen==='game')pause();
      else if(screen==='break')view('game');
      else if(screen==='locker')view(kitOrigin);
      else if(screen==='guide')view(from);
      else if(screen==='board')view(prior);
      else if(screen==='match')view(matchOrigin);
      else if(screen==='confirm')view('path');
      else if(['belts','result'].includes(screen))home();
    }else if(e.code==='KeyM')sound();
    else if(e.code==='Enter'){
      if(screen==='menu')play();else if(screen==='break')view('game');
      else if(screen==='shop'&&g.pick)$('advance').click();else if(screen==='result')$('retry').click();
    }else if(screen==='game')input(e.code,keys[e.code]);
  });
  addEventListener('keyup',e=>input(e.code,null));
  addEventListener('resize',resize);
  addEventListener('blur',pause);
  addEventListener('pagehide',save);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  for(const ev of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(ev,fullUI);
  function frame(now){
    requestAnimationFrame(frame);
    controls.tick(now,screen,ready);
    const dt=Math.max(0,Math.min(.1,(now-last)/1000));
    last=now;elapsed+=dt;
    if(screen==='locker')Armeria.preview(elapsed);
    if(screen==='path')Via.paint(elapsed);
    if(screen==='story'){Story.paint(dt);return}
    if(!g){Scene.menu(elapsed);return}
    if(g.tutorial&&screen==='game'){
      acc+=dt;
      while(acc>=1/120){
        const done=Tutorial.step(g,held,pressed,emit,1/120);
        acc-=1/120;pressed={};
        if(done){endLesson();return}
      }
      hud();Scene.game(g,dt,resetCam);resetCam=false;return;
    }
    if(screen==='game'){
      acc+=dt;
      const previous=D.grade(g);
      while(acc>=1/120 && g.state==='play'&&!showBoss){
        K.tick(g,1/120,held,pressed,emit);
        if(g.state==='play')Alture.progress(g,emit);
        pressed={};acc-=1/120;
      }
      if(g.state!=='play')finish();
      else if(showBoss){
        showBoss=false;save();
        if($('cinema').checked)scene('boss',()=>{view('game');A.sfx('warn')});
      }
      else if(previous!==D.grade(g)){promotion(true);save()}
      else if((saveAge+=dt)>2.5)save();
      if((rankTime-=dt)<=0)$('promoted').hidden=true;
      if((tipTime-=dt)<=0)$('tip').hidden=true;
      hud();
    }
    if(screen==='game'||resetCam){Scene.game(g,screen==='game'?dt:0,resetCam);resetCam=false}
  }
  const controls=DojoInput.init({input,resize,pause});
  fullUI();soundUI();home();
  Scene.preview.then(()=>requestAnimationFrame(frame)).catch(()=>{});
  Scene.ready.then(()=>{
    ready=true;$('kitMenu').disabled=false;
    if(screen==='menu'){
      home();
      if(location.hash==='#ricomincia')play();
      else if(location.hash==='#drago')lesson(null,true);
      else if(location.hash==='#prologo'){
        // Rivedi la consegna della cintura senza avviare o salvare una partita.
        view('story');
        Story.show('alba',{run:{level:1,equip:kit}},home,'MENU');
      }
    }else {$('play').disabled=false;set('playText',saved?'RICOMINCIA':'GIOCA')}
  }).catch(error=>{
    $('message').hidden=false;set('message','Impossibile caricare '+error.message+'. Controlla i file del gioco.');
  });
})();
