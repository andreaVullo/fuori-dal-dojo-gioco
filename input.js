(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const body=document.body;

  // La dimensione effettiva del canvas è quella dello stage, anche quando il
  // telefono resta in verticale. Nessun vincolo su fullscreen o Screen.lock().
  function viewport(resize){
    const stage=$('stage'),rotate=$('rotate'),vv=window.visualViewport;
    let manual=false,last='',frame=0;
    function fit(){
      frame=0;
      const view=vv&&Math.abs(vv.scale-1)<.025?vv:null;
      const width=Math.round(view?.width||innerWidth),height=Math.round(view?.height||innerHeight);
      if(!width||!height)return;
      // Una tastiera virtuale può dimezzare l'altezza senza ruotare il telefono.
      const typing=document.activeElement.matches('input:not([type=checkbox])');
      const portrait=width<height||typing&&width<innerHeight;
      const turned=manual&&portrait;
      const left=Math.round(view?.offsetLeft||0),top=Math.round(view?.offsetTop||0);
      const key=[width,height,left,top,turned,portrait].join('/');
      if(last===key)return;
      last=key;
      rotate.hidden=!portrait;
      rotate.setAttribute('aria-pressed',String(turned));
      rotate.title=turned?'Torna in verticale':'Gioca in orizzontale';
      rotate.setAttribute('aria-label',rotate.title);
      body.classList.toggle('turned',turned);
      const w=turned?height:width,h=turned?width:height;
      stage.classList.toggle('compact',w>h&&h<=540);
      stage.style.width=w+'px';stage.style.height=h+'px';
      stage.style.left=left+'px';stage.style.top=top+'px';
      stage.style.setProperty('--vw',w/100+'px');
      stage.style.setProperty('--vh',h/100+'px');
      resize();
    }
    function schedule(){if(!frame)frame=requestAnimationFrame(fit)}
    rotate.addEventListener('click',()=>{manual=!manual;fit()});
    for(const ev of ['resize','pageshow','orientationchange','focusin','focusout'])addEventListener(ev,schedule);
    for(const ev of ['resize','scroll'])vv?.addEventListener(ev,schedule);
    for(const ev of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(ev,schedule);
    fit();
  }

  const direction={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
  const defaults={menu:'play',break:'resume',guide:'cinema',result:'retry',match:'format',board:'global',
    belts:'closeBelts',confirm:'cancel',shop:'advance'};
  const close={break:'resume',guide:'back',board:'closeBoard',match:'closeMatch',path:'cancelPath',
    confirm:'cancel',belts:'closeBelts',result:'return',locker:'closeLocker'};
  // LB/LT per la parata. Croce e levetta verticali restano direzioni
  // indipendenti (appigli e accovacciata), solo A invia il salto.
  const keys=['jump','kick','punch','wave','guard','dash','guard','climb',null,'start',null,'sheathe','up','down','left','right'];

  // L'isteresi impedisce che una levetta ferma fra due posizioni generi
  // ripetizioni, soprattutto nelle schede dei menu.
  function read(pad,previous){
    const down=new Set(),x=pad.axes[0]||0,y=pad.axes[1]||0;
    keys.forEach((key,i)=>{
      const b=pad.buttons[i];
      if(key&&b&&(b.pressed||b.value>.5))down.add(key);
    });
    function axis(k,v){if(v>(previous.has(k) ? .32 : .56))down.add(k)}
    axis('left',-x);axis('right',x);axis('up',-y);axis('down',y);
    return down;
  }

  function menus(){
    let focus=null,editing=null,backup='',cursor=0;
    const hint=document.createElement('p');
    hint.className='pad-hint';
    const panel=()=>document.querySelector('.panel:not([hidden])');
    function list(screen){
      const candidates=screen==='menu'?document.querySelectorAll('#menu button,.tools button'):
        panel()?.querySelectorAll('button,input,select,a')||[];
      return [...candidates].filter(el=>!el.disabled&&el.getClientRects().length);
    }
    function finish(cancel=false){
      if(!editing)return;
      if(cancel){
        editing.value=backup;
        editing.dispatchEvent(new Event('input',{bubbles:true}));
      }
      editing.classList.remove('pad-edit');
      editing.blur();editing=null;hint.remove();
    }
    function highlight(el,scroll=true){
      if(focus!==el){
        finish();focus?.classList.remove('pad-focus');focus=el;
        focus?.classList.add('pad-focus');
      }
      if(scroll&&el&&panel())el.scrollIntoView({block:'nearest',inline:'nearest'});
    }
    function reset(screen){
      const items=list(screen);
      const preferred=screen==='locker'?document.querySelector('[data-family][aria-pressed=true]'):
        screen==='path'?document.querySelector('[data-path][aria-pressed=true]'):$(defaults[screen]);
      highlight(items.includes(preferred)?preferred:items[0],false);
    }
    function select(el,step){
      if(!el.length)return;
      el.selectedIndex=(el.selectedIndex+el.length+step)%el.length;
      el.dispatchEvent(new Event('change',{bubbles:true}));
    }
    function edit(k){
      if(k==='jump'||k==='kick'||k==='start'){finish(k==='kick');return}
      const el=editing,alphabet=el.id==='seed'?'0123456789ABCDEF':'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789- ';
      let text=el.value;
      if(k==='left')cursor=Math.max(0,cursor-1);
      if(k==='right')cursor=Math.min(text.length,el.maxLength-1,cursor+1);
      if(k==='punch'&&text){
        cursor=Math.min(cursor,text.length-1);
        text=text.slice(0,cursor)+text.slice(cursor+1);
      }
      if(k==='up'||k==='down'){
        const i=alphabet.indexOf(text[cursor]||'');
        const index=i<0?(k==='up'?0:alphabet.length-1):(i+alphabet.length+(k==='up'?1:-1))%alphabet.length;
        text=text.slice(0,cursor)+alphabet[index]+text.slice(cursor+1);
      }
      if(text!==el.value){el.value=text;el.dispatchEvent(new Event('input',{bubbles:true}))}
      el.setSelectionRange(cursor,cursor+1);
    }
    function point(el){
      const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
      return body.classList.contains('turned')?[y,-x]:[x,y];
    }
    function navigate(screen,k){
      if(editing){edit(k);return}
      if(screen==='story'){
        if(k==='jump')$('line').click();
        if(k==='start'||k==='kick')$('skip').click();
        return;
      }
      if(k==='kick'||k==='start'&&screen==='break'){$(close[screen])?.click();return}
      if(screen==='path'){
        if(k==='start'||k==='jump'&&focus?.dataset.path){$('startPath').click();return}
        if(focus?.dataset.path&&(k==='left'||k==='right')){
          const all=list(screen).filter(el=>el.dataset.path);
          const next=all[(all.indexOf(focus)+all.length+(k==='left'?-1:1))%all.length];
          next.click();highlight(next);return;
        }
      }
      if(screen==='locker'){
        const command={start:'applyKit',guard:'kitPrev',dash:'kitNext',sheathe:'kitStow'}[k];
        if(command){$(command).click();return}
        if(focus?.dataset.field&&(k==='left'||k==='right')){
          const el=focus.closest('.kitRow').querySelector('[data-delta="'+(k==='left'?-1:1)+'"]');
          highlight(el);el.click();return;
        }
      }
      if(!focus?.isConnected||focus.disabled)reset(screen);
      if(!focus)return;
      if(k==='jump'||k==='start'){
        if(focus.tagName==='SELECT'){select(focus,1);return}
        if(focus.matches('input:not([type=checkbox])')){
          editing=focus;backup=focus.value;cursor=0;
          hint.textContent='↑ ↓ Carattere · ← → Sposta · X Cancella · A Ok · B Annulla';
          focus.closest('form,.filters').after(hint);
          focus.classList.add('pad-edit');focus.focus({preventScroll:true});edit('');
          hint.scrollIntoView({block:'nearest'});return;
        }
        focus.click();
        if(screen===body.dataset.screen&&(!focus.isConnected||focus.disabled))reset(screen);
        return;
      }
      if(focus.tagName==='SELECT'&&(k==='punch'||focus.id==='format'&&(k==='left'||k==='right'))){
        select(focus,k==='right'?1:-1);return;
      }
      if(!direction[k])return;
      const [dx,dy]=direction[k],[x,y]=point(focus);
      let best=Infinity,next=null;
      for(const el of list(screen)){
        if(el===focus)continue;
        const [u,v]=point(el),forward=(u-x)*dx+(v-y)*dy;
        if(forward<3)continue;
        const cost=forward+Math.abs((u-x)*dy-(v-y)*dx)*1.35;
        if(cost<best){best=cost;next=el}
      }
      if(next){highlight(next);if(screen==='path'&&next.dataset.path)next.click()}
      else if(dy&&panel())panel().scrollTop+=dy*panel().clientHeight*.54;
    }
    return {navigate,reset,clear:()=>highlight(null),scroll:y=>{const el=panel();if(el)el.scrollTop+=y}};
  }

  function init({input,resize,pause}){
    viewport(resize);
    const menu=menus(),pads=new Map(),sent=new Set(),status=$('padStatus');
    const legends={A:'←',D:'→',SPAZIO:'A',E:'RT',J:'X',K:'B',L:'Y',F:'LB / LT',AA:'RB',
      'A D':'Stick','AA / DD':'RB',ESC:'Start',S:'↓',R:'R3','W / ↑ / SPAZIO':'A','W / ↑':'↑','S / ↓':'↓',Salto:'A'};
    const labels=[...document.querySelectorAll('#keybar kbd,#guide kbd,#guide p b')]
      .filter(el=>legends[el.textContent]).map(el=>[el,el.textContent]);
    let owner=null,screen='',question='',using=false,repeatAt=0,last=0,available=true;
    function combo(){
      for(const el of document.querySelectorAll('#kitCombo,#kitPaths b')){
        const code=el.textContent;
        const translated=using?code.replace(/J/g,'X').replace(/K/g,'B'):code.replace(/X/g,'J').replace(/B/g,'K');
        if(code!==translated)el.textContent=translated;
      }
    }
    function feedback(state){
      if(using===state)return;
      using=state;
      body.classList.toggle('playingPad',using);
      for(const [el,text] of labels)el.textContent=using?(legends[text]||text):text;
      if(screen==='locker')combo();
      if(using)menu.reset(screen);else menu.clear();
    }
    function release(){
      for(const k of sent)input('pad-'+k,null);
      sent.clear();repeatAt=0;
    }
    function disconnect(i){
      if(i===owner){
        release();owner=null;
        if(using&&screen==='game')pause();
        feedback(false);
      }
      pads.delete(i);
    }
    function suspend(){
      release();owner=null;pads.clear();feedback(false);
    }
    function tell(line){if(status&&status.textContent!==line)status.textContent=line}
    function tick(now,next,ready){
      const dt=Math.max(0,Math.min(.08,(now-last)/1000));last=now;
      if(!ready||document.hidden||!document.hasFocus()||!available)return;
      if(screen!==next||next==='path'&&question!==$('path').dataset.step){
        question=$('path').dataset.step;screen=next;release();
        if(using)menu.reset(screen);
      }
      let list;
      try{list=navigator.getGamepads()}
      catch{
        suspend();available=false;tell('Gamepad non disponibile in questo browser.');return;
      }
      for(const i of pads.keys())if(!list[i]?.connected||list[i].id!==pads.get(i).id)disconnect(i);
      for(const pad of list){
        if(!pad?.connected)continue;
        let item=pads.get(pad.index);
        if(!item){
          item={id:pad.id,held:new Set(),armed:false};
          pads.set(pad.index,item);
        }
        const previous=item.held;
        const down=item.held=read(pad,previous);
        const scroll=pad.axes[3]||0;
        // Richiedi una posizione neutra anche dopo il ritorno da un'altra app.
        if(!item.armed){item.armed=!down.size&&Math.abs(scroll)<.45;continue}
        const fresh=[...down].filter(k=>!previous.has(k));
        if(fresh.length||Math.abs(scroll)>.55){
          if(owner!==pad.index){release();owner=pad.index}
          feedback(true);
        }
        if(owner!==pad.index)continue;
        if(screen==='game'){
          if(fresh.includes('start')){
            release();
            if($('tutorialSkip')?.getClientRects().length)$('tutorialSkip').click();
            else pause();
            continue;
          }
          for(const k of sent)if(!down.has(k)){input('pad-'+k,null);sent.delete(k)}
          for(const k of fresh)if(k!=='start'){input('pad-'+k,k);sent.add(k)}
        }else if(using){
          if(Math.abs(scroll)>.38)menu.scroll(scroll*dt*460);
          const arrow=[...down].find(k=>direction[k]);
          if(!arrow)repeatAt=0;
          if(fresh.length){
            menu.navigate(screen,fresh.find(k=>!direction[k])||fresh[0]);repeatAt=now+380;
          }else if(arrow&&repeatAt&&now>=repeatAt){
            menu.navigate(screen,arrow);repeatAt=now+128;
          }
        }
      }
      if(screen==='locker'&&using)combo();
      tell(pads.size?'Gamepad collegato':'Premi un tasto sul gamepad per collegarlo.');
    }
    for(const ev of ['pointerdown','keydown'])addEventListener(ev,()=>feedback(false),true);
    for(const ev of ['blur','pagehide'])addEventListener(ev,suspend);
    document.addEventListener('visibilitychange',suspend);
    addEventListener('gamepaddisconnected',e=>disconnect(e.gamepad.index));
    return {tick};
  }

  window.DojoInput={init};
})();
