// I punteggi sono pubblici e non serve alcun account. A fine partita il gioco
// invia il risultato con il nickname scelto al servizio della classifica
// (uno script Google collegato a un foglio) e legge da lì la graduatoria.
(() => {
  'use strict';
  const endpoint='https://script.google.com/macros/s/AKfycbw1EfMTrJdh4wTHlhZ1VuUTrCnU2E0IU96WEiWW6ZhKxEb85WycMZvGaA0tRMIXWOGFyw/exec';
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
  const newId=()=>[...crypto.getRandomValues(new Uint8Array(8))].map(b=>b.toString(16).padStart(2,'0')).join('');
  // Il miglior risultato di ogni nickname: «account» serve al raggruppamento.
  const account=name=>name.normalize('NFC').toLocaleLowerCase('it');
  function parse(a){
    if(!Array.isArray(a)||a.length!==12)return null;
    const [id,date,name,score,kills,cs,grade,seed,sprint,master,won,path]=a;
    if(typeof id!=='string'||!/^[a-f0-9]{16,32}$/.test(id)||!Number.isFinite(date)||!number(cs,3153600000))return null;
    const row={id,name,score,kills,seconds:cs/100,grade,seed,sprint,master,won,path,date,account:typeof name==='string'?account(name):''};
    return valid(row)?row:null;
  }
  async function call(init,ms){
    const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),ms);
    try{
      const res=await fetch(endpoint+(init?'':'?t='+Date.now()),{...init,signal:ctl.signal,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'follow'});
      if(res.status===429){limit=Date.now()+60000;throw Error('limit')}
      if(!res.ok)throw Error('HTTP '+res.status);
      return await res.json();
    }finally{clearTimeout(timer)}
  }
  let task=null,updated=0,rows=[],limit=0;
  const mine=new Map();   // risultati inviati in questa sessione
  const key='fuoridaldojo.gioco.online.2';
  try{
    const cache=JSON.parse(localStorage.getItem(key));
    if(cache&&Array.isArray(cache.rows)&&cache.rows.every(valid)&&cache.updated<=Date.now()){rows=cache.rows;updated=cache.updated}
  }catch{}
  const keep=()=>{try{localStorage.setItem(key,JSON.stringify({rows,updated}))}catch{}};
  async function fetchBoard(){
    const data=await call(null,12000);
    if(!data||data.ok!==true||!Array.isArray(data.rows))throw Error('formato');
    rows=data.rows.map(parse).filter(Boolean);
    // Una lettura partita prima dell'invio non deve far sparire il risultato appena salvato.
    for(const [id,row] of mine)if(!rows.some(x=>x.id===id))rows.unshift(row);
    updated=Date.now();keep();
    return rows;
  }
  function load(force=false){
    if(task)return task;
    if(limit>Date.now())return Promise.reject(Error('limit'));
    if(Date.now()-updated<(force?2000:90000))return Promise.resolve(rows);
    task=fetchBoard().finally(()=>{task=null});
    return task;
  }
  // Un reinvio dello stesso risultato non crea doppioni: il servizio
  // riconosce l'identificativo e risponde «duplicate».
  async function submit(r){
    if(!valid(r)||typeof r.id!=='string'||!/^[a-f0-9]{16,32}$/.test(r.id))throw Error('dati');
    const body={v:1,id:r.id,name:r.name,score:r.score,kills:r.kills,cs:Math.round(r.seconds*100),grade:r.grade,seed:r.seed,
      sprint:r.sprint,master:r.master,won:r.won,path:r.path};
    const data=await call({method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(body)},20000);
    if(!data||data.ok!==true){
      if(data&&data.error==='troppi')limit=Date.now()+60000;
      throw Error(data&&data.error||'servizio');
    }
    const row=parse([body.id,Number(data.at)||Date.now(),body.name,body.score,body.kills,body.cs,body.grade,body.seed,body.sprint,body.master,body.won,body.path]);
    if(row){mine.set(row.id,row);if(!rows.some(x=>x.id===row.id)){rows=[row,...rows];keep()}}
    return data;
  }
  window.Classifica={validName,valid,newId,submit,parse,load,get rows(){return rows},get updated(){return updated},get limit(){return limit}};
})();
