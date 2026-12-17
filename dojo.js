(() => {
  'use strict';
  const colors=['Bianca','Arancione','Blu','Gialla','Verde','Marrone','Nera'];
  const name=n=>colors[Math.ceil(n/2)];
  const title=n=>!n?'Mukyu':n===11?'1° Dan':(11-n)+'° Kyu';
  const full=n=>name(n)+(Obi.stripe(n)?' con striscia '+name(n+1).toLowerCase():'')+' · '+title(n);
  function grade(g){
    if(!g)return 0;
    const r=g.run;
    if(r.sprint)return r.startGrade;
    if(r.master||g.state==='won')return 11;
    if(r.level===1&&r.kills<5)return 0;
    return r.level+(g.state==='shop'?1:0);
  }
  const code=n=>(n>>>0).toString(16).padStart(8,'0').toUpperCase();
  function today(now=new Date()){
    const n=now.getFullYear()*10000+100*(now.getMonth()+1)+now.getDate();
    return Math.imul(n^(n>>>9),0x6d2b79f5)>>>0;
  }
  function time(t){
    const sec=Math.floor(t);
    return String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');
  }
  function belt(c,n){
    const ctx=c.getContext('2d');
    c.width=62;c.height=28;
    const main=Obi.color(n),edge=Obi.stripe(n)|| (n===11?'#ffc735':null);
    const box=(x,y,w,h,t)=>{ctx.fillStyle=t;ctx.fillRect(x,y,w,h)};
    const tail=(d)=>{
      ctx.save();ctx.translate(31,8);ctx.rotate(-.53*d);
      box(-6,0,12,22,'#140c1c');
      box(-4,0,8,20,main);
      box(-4,0,2,20,'#ffffff50');box(2,0,2,20,'#0f092452');
      if(d===1&&edge)box(-4,13,8,4,edge);
      ctx.restore();
    };
    box(1,2,60,14,'#140c1c');box(3,4,56,10,main);
    box(3,4,56,2,'#ffffff77');box(3,11,56,3,'#14071666');
    tail(-1);tail(1);
    box(22,0,18,17,'#140c1c');box(24,2,14,13,main);
    box(24,12,14,3,'#14071666');box(24,2,14,2,'#ffffff88');box(31,4,3,4,'#ffffff44');
    c.setAttribute('aria-label',full(n));
  }
  function ladder(root,best){
    root.replaceChildren();
    for(let n=0;n<=11;n++){
      const tile=document.createElement('div'),c=document.createElement('canvas'),tag=document.createElement('strong'),sub=document.createElement('span');
      belt(c,n);tag.textContent=title(n);sub.textContent=name(n);
      tile.className=n===best?'current':n>best?'locked':'achieved';
      tile.title=full(n)+' · '+(n>best?'Da ottenere':'Ottenuta');
      tile.append(c,tag,sub);root.append(tile);
    }
  }
  const trials=[
    ['Una pergamena in quota','scrolls',1],
    ['Lancia due onde Ki cariche','charged',2],
    ['Esegui una parata perfetta','parries',1],
    ['Raccogli le tre pergamene','scrolls',3],
    ['Raggiungi il portale senza cadere','falls',0,true],
    ['Completa il livello in 80 secondi','seconds',80,true],
    ['Lancia quattro onde Ki cariche','charged',4],
    ['Subisci al massimo cinque colpi','hitsTaken',5,true],
    ['Esegui due parate perfette','parries',2],
    ['Concludi in 90 secondi senza cadere','seconds',90,true]
  ];
  function begin(g){
    if(!g.trialBase)g.trialBase=Object.fromEntries(trials.map(([,key])=>[key,g.run[key]||0]));
  }
  function trial(g){
    begin(g);
    const r=g.run,[task,key,limit,max]=trials[r.level-1];
    const value=(r[key]||0)-g.trialBase[key];
    const ok=(max?value<=limit:value>=limit)&&(r.level!==10||r.falls===g.trialBase.falls);
    const progress=(key==='seconds'?time(value):value+(limit&&!max?'/'+limit:''));
    return {task,progress,ok};
  }
  function prize(g){
    if(g.bonus!=null)return;
    const r=g.run;
    g.bonus=trial(g).ok?1500:0;
    r.score+=g.bonus;
    if(g.bonus){r.coins+=25;r.medals=(r.medals||0)+1}
  }
  const points=(a,b)=>b.score-a.score||b.kills-a.kills||a.seconds-b.seconds||a.date-b.date;
  const category=a=>a.sprint?'s'+a.sprint:a.master?'master':'base';
  const precise=t=>time(t)+'.'+String(Math.floor(t*100+.0001)%100).padStart(2,'0');
  function top(entries,mode,seed,fast){
    const all=entries.filter(a=>category(a)===mode && (seed===''||seed===code(a.seed))&&(!fast||a.won));
    all.sort(fast?(a,b)=>a.seconds-b.seconds||points(a,b):points);
    // Un piazzamento per profilo GitHub dopo aver applicato i filtri.
    const seen=new Set(),top=[];
    for(const entry of all){
      if(entry.account&&seen.has(entry.account))continue;
      if(entry.account)seen.add(entry.account);
      top.push(entry);
      if(top.length===10)break;
    }
    return top;
  }
  function add(entries,g,alias){
    const r=g.run;
    const item={name:alias.trim().slice(0,14),master:!!r.master,sprint:r.sprint||0,seed:r.seed,score:r.score,kills:r.kills,seconds:Math.ceil(r.seconds*100)/100,grade:grade(g),won:g.state==='won',date:Date.now()};
    item.path=r.path||'hand';
    if(item.won&&item.sprint)item.trace=g.trace;
    // Conserva sia i record di punteggio sia i tempi, anche alla rotazione delle mappe.
    const all=[item,...entries];
    const keep=new Set(all.slice(0,250));
    for(const mode of new Set(all.map(category)))for(const fast of [true,false])for(const entry of top(all,mode,'',fast))keep.add(entry);
    return [...keep];
  }
  window.Dojo={title,name,full,code,time,precise,category,grade,belt,ladder,today,begin,trial,prize,top,add};
})();
