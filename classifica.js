// I punteggi sono pubblici. Il giocatore li conferma nel proprio account.
// Il gioco si limita a leggere le issue del repository, senza credenziali.
(() => {
  'use strict';
  const repo='andreaVullo/fuori-dal-dojo-gioco';
  const web='https://github.com/'+repo,api='https://api.github.com/repos/'+repo;
  const styles={hand:'Karate',sword:'Spada',spear:'Lancia',bow:'Arco'};
  const validName=s=>typeof s==='string'&&s.trim()===s&&/^[\p{L}\p{M}0-9 ._'-]{1,14}$/u.test(s)&&/[\p{L}0-9]/u.test(s);
  const number=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
  function valid(r){
    if(!r||!validName(r.name)||!number(r.seed,0xffffffff)||!number(r.score,9999999)||
      !number(r.kills,r.sprint?10:100)||!number(r.grade,11)||!number(r.sprint,10)||
      !Number.isFinite(r.seconds)||r.seconds<=0||r.seconds>31536000||typeof r.path!=='string'||!Object.prototype.hasOwnProperty.call(styles,r.path)||
      typeof r.master!=='boolean'||typeof r.won!=='boolean'||r.sprint&&r.master)return false;
    if(r.won&&r.kills!==(r.sprint?10:100))return false;
    if((r.master||r.won&&!r.sprint)&&r.grade!==11)return false;
    if(r.seconds<r.kills*.2||r.score<r.kills*250)return false;
    return true;
  }
  function title(r){return '[FDD] '+r.name+' · '+r.score+' pt · '+(r.sprint?'Sprint '+r.sprint:r.master?'Maestro':'Campagna')}
  function submission(r){
    if(!valid(r))return '';
    const data=[r.name,r.score,r.kills,Math.round(r.seconds*100),r.grade,r.seed,r.sprint,r.master,r.won,r.path];
    const body=[
      '🎮 **Fuori dal Dojo – Il gioco**',
      '',
      (r.won?'Completato':'Fine partita')+' · '+styles[r.path]+' · '+Dojo.title(r.grade),
      r.kills+' vittorie · '+Dojo.precise(r.seconds)+' · Mappa '+Dojo.code(r.seed),
      '',
      'Conferma con **Create** per entrare nella classifica pubblica. Lascia invariati titolo e dati. Per ritirare il risultato, chiudi questa issue.',
      '',
      '<!-- fdd-v1 '+JSON.stringify(data)+' -->'
    ].join('\n');
    return web+'/issues/new?'+new URLSearchParams({title:title(r),body});
  }
  function parse(issue){
    if(!issue||issue.state!=='open'||issue.pull_request||!Number.isSafeInteger(issue.user?.id)||!Number.isSafeInteger(issue.number)||issue.user.id<=0||issue.number<=0||
        typeof issue.title!=='string'||
        !issue.title?.startsWith('[FDD] ')||typeof issue.body!=='string'||issue.body.length>1024)return null;
    const match=/<!-- fdd-v1 (\[[^\r\n]{1,200}\]) -->/.exec(issue.body);
    if(!match)return null;
    let data;
    try{data=JSON.parse(match[1])}catch{return null}
    if(!Array.isArray(data)||data.length!==10||!number(data[3],3153600000))return null;
    const [name,score,kills,cs,grade,seed,sprint,master,won,path]=data;
    const row={name,score,kills,seconds:cs/100,grade,seed,sprint,master,won,path,
      date:Date.parse(issue.created_at),account:issue.user.id,issue:issue.number};
    return valid(row)&&Number.isFinite(row.date)&&title(row)===issue.title?row:null;
  }
  // Il primo caricamento legge tutti i risultati. In seguito si chiedono solo
  // le modifiche, comprese le chiusure, con una sovrapposizione di un minuto.
  let task=null,updated=0,rows=[],after=0,limit=0;
  const key='fuoridaldojo.gioco.online.1';
  try{
    const cache=JSON.parse(localStorage.getItem(key));
    if(cache&&Array.isArray(cache.rows)&&cache.rows.every(valid)&&cache.updated<=Date.now()){
      rows=cache.rows;updated=cache.updated;after=cache.after||0;
    }
  }catch{}
  async function fetchBoard(){
    const since=Date.now()-updated<3600000?after:0;
    const entries=new Map((since?rows:[]).map(r=>[r.issue,r]));
    let cutoff=0;
    for(let page=1;;page++){
      const qs=new URLSearchParams({state:since?'all':'open',per_page:100,page,sort:'updated',direction:'desc'});
      if(since)qs.set('since',new Date(since).toISOString());
      const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),9000);
      let items;
      try{
        const res=await fetch(api+'/issues?'+qs,{signal:ctl.signal,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'});
        if(!res.ok){
          if(res.status===403||res.status===429)limit=Number(res.headers.get('x-ratelimit-reset'))*1000||Date.now()+60000;
          throw Error('HTTP '+res.status);
        }
        if(!cutoff)cutoff=Date.parse(res.headers.get('Date'))||Date.now();
        items=await res.json();
      }finally{clearTimeout(timer)}
      for(const issue of items){
        const row=parse(issue);
        if(row)entries.set(row.issue,row);else if(issue?.number)entries.delete(issue.number);
      }
      if(items.length<100)break;
    }
    rows=[...entries.values()];updated=Date.now();after=cutoff-60000;
    try{localStorage.setItem(key,JSON.stringify({rows,updated,after}))}catch{}
    return rows;
  }
  function load(force=false){
    if(task)return task;
    if(limit>Date.now())return Promise.reject(Error('limit'));
    if(Date.now()-updated<(force?2000:90000))return Promise.resolve(rows);
    task=fetchBoard().finally(()=>{task=null});
    return task;
  }
  window.Classifica={validName,submission,parse,load,get rows(){return rows},get updated(){return updated},get limit(){return limit}};
})();
