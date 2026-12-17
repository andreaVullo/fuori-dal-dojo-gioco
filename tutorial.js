// Sessione autonoma: il dojo non condivide lo stato della partita o i suoi
// premi. Le cinque prove usano la fisica e gli impatti del gioco normale.
(() => {
  'use strict';
  const K=window.Kumite;
  const floor=427,start=145,stance=404,opponent=468;
  function create(dragon=false){
    const g=K.stage(K.fresh(0x444f4a4f));
    const w=g.w;
    Object.assign(w,{
      width:1450,spawn:{x:start,y:floor},exit:{x:1900,y:floor},
      platforms:[{x:0,y:floor,w:1450,kind:'ground'}],ceiling:-65,
      hazards:[],ladders:[],hooks:[],checkpoints:[],secret:null,
      items:[210,269,328,387].map(x=>({kind:'coin',x,y:floor-46}))
    });
    // Il motore mantiene dieci posizioni, inclusa quella del guardiano.
    // Soltanto la prima maschera partecipa all'esercizio.
    for(const e of w.enemies){
      Object.assign(e,{x:opponent,y:floor,origin:opponent,platform:0,weapon:null,
        hp:0,max:1,timer:0,phase:'idle'});
    }
    Object.assign(w.enemies[0],{hp:200,max:200,phase:'rest',timer:1});
    g.tutorial={step:dragon?4:0,time:0,sequence:'',finish:0,dragon};
    if(dragon){g.p.x=stance;g.run.ki=100}
    return g;
  }
  const controls={
    keyboard:['→','W, ↑ o Spazio','J','K','F','L'],
    touch:['→','Salto','Pugno','Calcio','Scudo','Ki'],
    pad:['Stick →','A','X','B','LB','Y']
  };
  function hint(g){
    const t=g.tutorial;
    const classes=globalThis.document?.body?.classList;
    const mode=classes?.contains('playingPad')?'pad':classes?.contains('touching')?'touch':'keyboard';
    const [right,jump,j,k,block,wave]=controls[mode];
    const instructions=[
      right+' · Corri verso la maschera',
      jump+' ×2 · Salta di nuovo in aria',
      [j,j,k].map((s,i)=>i<t.sequence.length?'✓':s).join(' → ')+' · Combo rapida',
      block+' · Tieni premuto per parare',
      t.finish?'Ottimo! Sei pronto.':wave+' · Onda Ki o tieni per il drago'
    ];
    if(t.dragon)return t.finish?'Onda del drago!':'Tieni '+wave+' per 1,4 s e rilascia · 90 MP';
    return (t.step+1)+'/5  ·  '+instructions[t.step];
  }
  function step(g,held,pressed,emit=()=>{},dt=1/120){
    const {p,w,run:r,tutorial:t}=g;
    if(t.done)return true;
    const e=w.enemies[0];
    const select=keys=>Object.fromEntries(keys.map(k=>[k,!!held[k]]));
    const tap=keys=>Object.fromEntries(keys.map(k=>[k,!!pressed[k]]));
    const buttons=[['left','right'],['jump'],['punch','kick'],['guard'],['wave']][t.step];
    const down=select(buttons),edge=tap(buttons);
    t.time+=dt;
    if(t.step>0){
      p.x=stance;p.vx=0;p.dir=1;
    }
    e.vx=0;e.dir=-1;e.cd=1;
    if(t.step===3){
      // La maschera avvisa e aspetta una guardia effettiva. Anche se il
      // giocatore lascia i comandi, il pugno non parte contro di lui.
      if(t.time<.72||!p.guard||!down.guard||p.on<0){
        e.phase='wind';e.move='punch';e.delay=.72;e.timer=Math.max(.04,.72-t.time);
      }else{
        e.phase='strike';e.move='punch';e.connected=false;e.timer=.13;
      }
    }else{
      if(e.phase!=='stun'||e.timer<=dt){
        e.phase='rest';e.timer=1;
      }
      if(t.step===4){
        e.x=opponent+224*(1-(1-Math.min(1,t.time/.36))**2);
        if(!p.attack)r.ki=100;
      }
    }
    let blocked=false;
    const before=e.hits;
    K.tick(g,dt,down,edge,(kind,data)=>{
      if(kind==='effect'&&(data.kind==='guard'||data.kind==='perfect'))blocked=true;
      // Le monete indicano il tragitto. Non si conservano punti né danni.
      if(kind==='text'&&String(data.text).startsWith('−'))return;
      if(kind==='sound'||kind==='text'||kind==='effect')emit(kind,data);
    });
    r.hp=r.max;r.score=r.coins=r.seconds=r.hitsTaken=r.parries=r.charged=r.bestCombo=0;
    e.hp=e.max;
    const advance=()=>{
      t.step++;t.time=0;
      p.inputs=[];p.wantTime=0;
      emit('sound','check');
    };
    if(t.step===0&&p.x>=stance){
      p.x=stance;p.vx=0;advance();
    }else if(t.step===1&&p.air>0&&p.on<0){
      t.doubled=true;
    }else if(t.step===1&&t.doubled&&p.on>=0){
      advance();
    }else if(t.step===2){
      const a=p.attack;
      if(e.hits>before&&a){
        const key=a.key==='punch'?'J':'K';
        const code=a.code||t.sequence+key;
        t.sequence='JJK'.startsWith(code)?code:'';
        // Il primo esercizio concede più tempo fra un comando e il seguente.
        if(t.sequence==='JJK'){
          advance();
        }else{
          if(!t.sequence){p.chain=0;p.chainText=''}
          p.chainTime=1.2;
        }
      }else if(!p.chainTime&&!a)t.sequence='';
    }else if(t.step===3&&blocked){
      advance();
    }else if(t.step===4){
      if(!t.finish&&e.hits>before&&(!t.dragon||p.attack?.dragon)){
        t.finish=p.attack?.dragon?2.16:.56;emit('sound','combo');
        emit('effect',{kind:'burst',x:e.x,y:e.y-55,dir:1});
      }
      if(t.finish>0){
        t.finish=Math.max(0,t.finish-dt);
        if(!t.finish){t.done=true;return true}
      }
    }
    return false;
  }
  window.Tutorial={create,step,hint};
})();
