// Fuori dal Dojo · atlante in pixel art disegnato su griglie a risoluzione nativa.
(() => {
  'use strict';
  const colors = {
    k:'#170e27', q:'#33203b', v:'#57334f', h:'#834668',
    a:'#502432', b:'#843833', c:'#b85b30', t:'#e88e47', n:'#ffcb7c',
    d:'#bc5316', o:'#f38c16', y:'#ffca26', l:'#fff387', w:'#fffdea',
    u:'#a01533', r:'#ec2532', s:'#ff6340', f:'#ffa895',
    p:'#ff78aa', j:'#ffbdd1', x:'#d63675',
    z:'#273b78', m:'#42589c', e:'#7d8ed0', i:'#bfcaf6',
    B:'#1d64c6', C:'#0da9ed', D:'#47eeff', I:'#c7fff9',
    G:'#0c6a69', H:'#13b48f', L:'#65f6ae'
  };

  // La silhouette riceve un bordo scuro di un pixel quando viene memorizzata.
  const glyphs = {
    coin: [
      '....oyyyyo....',
      '..oyllwwllyo..',
      '.oywlyyyyylyo.',
      '.ylwoddodoyyo.',
      'oylooyyyoydyyd',
      'ylodykkkkodyyd',
      'ylodyk..kodyyd',
      'ylodyk..kodyyd',
      'yloookkkkldyyd',
      'oyydyllllyoyod',
      '.oyyoddoolyod.',
      '.doyylwwlyood.',
      '..doyyyyyodd..',
      '....dddddd....'
    ],
    heart: [
      '..rrr....rrr..',
      '.sffsr..rsssr.',
      'sfwwfsrrrssssr',
      'swwfsrrrssssrr',
      'sfssrrrrrrrrru',
      'ssrrrrrrrrrrru',
      '.rrrrrrrrrrru.',
      '..rrrrrrrruu..',
      '...rrrrrruu...',
      '....rrrruu....',
      '.....rruu.....',
      '......uu......'
    ],
    ki: [
      '.....BBBB.....',
      '...BCDDDDCB...',
      '..BCIwIIDCCB..',
      '.BCwwICBBBDCB.',
      '.CIDCCBzBCDDB.',
      'BCDCCBzBCDIICB',
      'BDICCzBCDwIIDB',
      'BDCCzBCDIIIDCB',
      'BCBzBCDIIDCCBB',
      '.BBBCDIIDCBBz.',
      '.BBCDIIDCCBBz.',
      '..BCDDCCBBzz..',
      '...BBCCBBzz...',
      '.....zzzz.....'
    ],
    shield: [
      '......DD......',
      '....DIwwID....',
      '..DIwwDDwwID..',
      'IIwwCCBBBCwwII',
      'IDCCCDDBBBBCDm',
      'IDCCDIIDBBBCDm',
      'IDCCDIIDBBBCDm',
      '.DCIwwwwIBBCm.',
      '.DCBDIIDBBBCm.',
      '..DBDIIDBBCm..',
      '..ICBDDBBCDm..',
      '...ICBBBBCm...',
      '....ICBBCm....',
      '.....IDCm.....',
      '......Im......'
    ],
    magnet: [
      '.ziwi....ziwi.',
      '.iwwi....iwwi.',
      '.iiie....iiie.',
      '.mmem....mmem.',
      '.rsru....rsru.',
      '.rsru....rsru.',
      '.rsru....rsru.',
      '.rsru....rsru.',
      '.rsrru..rrsru.',
      '.rsrrruurrsru.',
      '..rssrrrrssu..',
      '..urrssssruu..',
      '...uurrrruu...',
      '.....uuuu.....'
    ],
    rage: [
      '......o.......',
      '......yo......',
      '.....oyo......',
      '.....yyyo.....',
      '..o.oyyyor....',
      '..oyyylyyo....',
      '..oyylllyo..o.',
      '.oyyylllyyoro.',
      '.ryyllwlloyyo.',
      'royllwwwloyyo.',
      'roylwwwwlyyyr.',
      'roylwwwwllyor.',
      '.roylwwlloor..',
      '..rrolyyoor...',
      '....rrrrr.....'
    ],
    scroll: [
      '..oylllllllllyo..',
      '.oynwwwwwwwlnyc..',
      'dlytnnnnnnnnttcd.',
      '..ccbbbbbbbbcb...',
      '...nwwwwwwwwtn...',
      '...nwcbccctwtn...',
      '...nwwwwwwwwtn...',
      '...nwccttuuutn...',
      '...nwwwwusssun...',
      '...nwctwusrrun...',
      '...nwwwwwuruwt...',
      '...ntnnnururnt...',
      '..ooyyyyrnrtyo...',
      '.dylllllllylyod..',
      '..doooooooood....'
    ],
    fist: [
      '......tt..nn....',
      '...tnknnkwwnk...',
      '.tnknkwtknntknn.',
      'towkntntknntkwn.',
      'twnktnntktttktn.',
      'tnnktnttktttktt.',
      'tttktcbccbbbcbc.',
      '.cbbbknnnnnntcb.',
      '.bttknwwnnnntcb.',
      '..ttktntcccttcb.',
      '..cttcbtttttcbb.',
      '...ctttttttcbb..',
      '....bbbbbbbbb...',
      '....usssrru.....',
      '....urrrruu.....'
    ],
    wing: [
      '.............wi',
      '...........Iwwi',
      '.........Iwwwie',
      '.......IwwIIie.',
      '.....Iwwwiieewi',
      '....IwwiieeIwie',
      '...IwieeiIwwie.',
      '..IwiieIwwiee..',
      '.Iwieiwiiieewi.',
      '.IwieiieeIwie..',
      '.Iwwiiewwiee...',
      '.iIIwiiiee.....',
      '.eDiiiee.......',
      '.CDDe..........',
      'BD.............'
    ],
    lotus: [
      '........j........',
      '.......jwj.......',
      '...j..jwwjj..j...',
      '...wj.jwjpp.jp...',
      '...wwpjwppxjwp...',
      '...jwwpjppjwjp...',
      'jp.jjwjjpjwjpp.pj',
      'pjjppjjwpwjpppjjp',
      '.xpppjjylyjjpppx.',
      '..xxppylllyppxx..',
      'GLLLLxpjyjpxLLLLG',
      '.HLLHHxxpxxHHLLH.',
      '..GGGHHHHHHHGGG..',
      '.....GGGGGGG.....'
    ],
    fang: [
      '.ddyyyo.......',
      '.ylwwllyy.....',
      '.lyyyyllly....',
      '.dyyyoodlo....',
      '.oddddooyo....',
      '.wwwwiied.....',
      '..wwwwiie.....',
      '...wwwwie.....',
      '...wwwwie.....',
      '...iwwwie.....',
      '..iwwwwi......',
      '..iwwiie......',
      '.iwwie........',
      '.wie..........',
      'ie............'
    ],
    hourglass: [
      'oylwwlllyyyo',
      'doyyyyyyyood',
      '.btiiiieetc.',
      '.btwIIIDetc.',
      '.btwlllyetc.',
      '.btiyyyoetc.',
      '.bt.eooe.tc.',
      '.bt..ie..tc.',
      '.bt.eoye.tc.',
      '.btiIlyDetc.',
      '.btwIyyDetc.',
      '.btIlyyodtc.',
      '.btlyyyootc.',
      'oylwwlllyyyo',
      'doyyyyyyyood'
    ],
    lightning: [
      '.......ylllly.',
      '......ylwllyo.',
      '.....ylwllyo..',
      '.....lwllyo...',
      '....ylwlyo....',
      '...ylwlyy.....',
      '..ylwllllllly.',
      '..lyyyyyllyo..',
      '.oooooyllyo...',
      '.....yllyo....',
      '....yllyo.....',
      '...yllyo......',
      '...llyo.......',
      '..lyo.........',
      '.lo...........'
    ],
    lucky: [
      '...w......w.......',
      '..www....www......',
      '..wfwwwwwwfw......',
      '..wrswwwours..www.',
      '.wwwwwwwwwwwi.wwwi',
      '.wwkkwwwwkkwi.ieei',
      '.ffwwwkkwwwff.wwi.',
      '.iwwkwffwkwwi.wwi.',
      '..iwwkkkkwwi.wwi..',
      '...urrrrrru.wwi...',
      '..wwiylloo.wwi....',
      '..wiylwlyoywwi....',
      '.wiylyddyooiei....',
      '.iwylytloooie.....',
      '.iwwoyyyodwii.....',
      '.eiwiidiiwiee.....'
    ],
    boots: [
      '....bbbtbb......',
      '...nnttncc......',
      '....bcbbba......',
      '....cttcbb.bbb..',
      '....bcccbtnnttnc',
      '....bcccb.bcccb.',
      '....bcccbbtcccb.',
      '..nncbbcbcyyyob.',
      '.tttcccbbcbccb..',
      '.bcccbbbtcbbcb..',
      '.qqaaaantnccbb..',
      '.....nntcttccb..',
      '....nttccccbbb..',
      '....bccccbbbaa..',
      '....qqqqqqqqqq..'
    ]
  };

  function art() {
    const cells = [];
    let left = Infinity, top = Infinity, right = 0, bottom = 0;
    function put(x, y, color) {
      if (!color || color === '.') return;
      (cells[y] ||= [])[x] = color;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
    function bar(x,y,w,h,color) {
      for (let j=y;j<y+h;j++) for(let i=x;i<x+w;i++) put(i,j,color);
    }
    function rows(x,y,pattern) {
      pattern.forEach((s,j) => {for (let i=0;i<s.length;i++) put(x+i,y+j,s[i])});
    }
    function columns(x,y,pattern,h) {
      for (let i=0;i<pattern.length;i++) bar(x+i,y,1,h,pattern[i]);
    }
    function bands(x,y,w,pattern) {
      for (let j=0;j<pattern.length;j++) bar(x,y+j,w,1,pattern[j]);
    }
    function finish() {
      const canvas=document.createElement('canvas');
      canvas.width=right-left+3;
      canvas.height=bottom-top+3;
      const ctx=canvas.getContext('2d');
      ctx.fillStyle=colors.k;
      for(let y=top;y<=bottom;y++){
        const row=cells[y];
        if(!row) continue;
        for(let x=left;x<=right;x++) {
          if (!row[x]) continue;
          ctx.fillRect(x-left,y-top+1,3,1);
          ctx.fillRect(x-left+1,y-top,1,3);
        }
      }
      for(let y=top;y<=bottom;y++){
        const row=cells[y];
        if(!row) continue;
        for(let x=left;x<=right;x++) {
          if (!row[x]) continue;
          ctx.fillStyle=colors[row[x]];
          ctx.fillRect(x-left+1,y-top+1,1,1);
        }
      }
      return canvas;
    }
    return { put,bar,rows,columns,bands,finish };
  }

  function box({bar,bands,columns,rows},open) {
    // Cerniere di ottone sul coperchio e sul baule.
    const cap=open?8:4;
    bands(3,0,18,'yllnyo');
    bands(1,1,22,'ylldo');
    bands(1,2,22,'ctcbba');
    for (const x of [3,18]) {
      columns(x,0,'ylo',6);
      bar(x+1,0,1,2,'w');
      bar(x,5,3,1,'d');
    }
    if (open) {
      bands(2,1,20,'kvaaaqk');
      columns(1,2,'dk',5); columns(21,2,'kd',5);
      rows(2,3,[
        '....wy.......l......',
        '.wwylly.ll..ywly....',
        'ylllyyylwwlyyllllwly',
        'yooyylyyyyyyyolyylyo',
        'ooyyooylyoyoyyyoyyyo'
      ]);
    }
    bands(0,cap+1,24,'konnokka');
    bands(1,cap+5,22,'tcbactcbba');
    bands(1,cap+12,22,'db');
    bands(2,cap+14,20,'a');
    for(const x of [2,18]){
      columns(x,cap+4,'klyd',10);
      bar(x,cap+12,4,1,'y');
      bar(x+1,cap+12,2,1,'l');
      bar(x,cap+2,4,1,'w');
      bar(x+2,cap+5,1,1,'a');
      bar(x+2,cap+10,1,1,'a');
    }
    rows(8,cap,[
      '..kkkk..',
      '.klwlyk.',
      'klyyyyok',
      'klykkyok',
      'kloyyook',
      'koykkyok',
      '.koyyok.',
      '..kkkk..'
    ]);
  }

  function crate({bar,bands,columns,put,rows}) {
    bands(0,0,22,'nntb');
    for(let i=0;i<4;i++) bands(0,4+i*4,22,'ctcb');
    columns(0,2,'ntcb',18); columns(18,2,'atbc',18);
    bands(0,18,22,'atcb');
    for (let i=3;i<19;i++) {
      bar(i,i-2,1,6,'a');
      bar(i,i-1,1,3,'b');
      put(i,i,'c');
    }
    for (let i=3;i<19;i++) columns(i,18-i,'t',4);
    for (let i=3;i<19;i++) {
      put(i,18-i,'n');
      put(i,21-i,'c');
      put(i,22-i,'b');
    }
    for(const x of [0,18]) for(const y of [0,18]) {
      rows(x,y,['tnnc','neib','tmmb','cbba']);
    }
  }

  function sign({bands,columns,rows}) {
    columns(10,0,'ntcba',25);
    for(const y of [2,7,12]) bands(0,y,24,'ntccb');
    columns(0,2,'tb',15); columns(22,2,'ct',15);
    rows(4,4,[
      '.........k......',
      '.........kk.....',
      '.........klkk...',
      '.kkkkkkkkkllkk..',
      'klllllllllllykk.',
      'kyyyyyyyyyyyykkk',
      '.kkkkkkkkkyykk..',
      '.........kykk...',
      '.........kk.....',
      '.........k......'
    ]);
    bands(7,23,11,'cba');
  }

  function lantern({rows,bar,columns},x,y,lit) {
    columns(x+5,y,'dk',3);
    rows(x,y+3,[
      '...eeeeei...', '..qzzzzzmk..', '..kkkkkkkk..',
      '.kussssrruk.', 'kusssssrrruk', 'kuxrrrrrruuk',
      'krssoooosruk', 'kussrrrssruk', 'krsoylllosuk',
      'kusoyyyoosuk', 'krsollwlosuk', 'kusoyyyoosuk',
      'krsoylllosuk', 'kxssrrrssruk', 'krssoooosruk',
      '.kurrrrrruk.', '..kkkkkkkk..', '..kzmzzzzk..',
      '...kkkkkk...'
    ]);
    if(lit) {
      for (let i=0;i<4;i++) bar(x+3,y+9+i*2,6,1,i%3?'w':'l');
      columns(x+2,y+7,'o',10); columns(x+9,y+7,'o',10);
    }
    rows(x+4,y+22,['.oy.','.rr.','ussr','usrr']);
  }

  function flag({rows,put,bar,columns,bands},active) {
    // L'asta attraversa la manica del drappo. Al salvataggio il mon diventa rosso.
    const border=active?'o':'u', face=active?'y':'r', light=active?'l':'s';
    columns(4,4,'ntba',48);
    rows(2,0,['...y....','..ywy...','.ylwly..','..oyo...','..bbb...']);
    bands(0,5,32,'lbcb');
    columns(0,4,'oy',5);columns(30,4,'oy',5);
    for(const x of [10,17,25]) columns(x,4,'lo',7);
    for(let i=0;i<20;i++) {
      const len=36-Math.floor(Math.min(i,19-i)*.8);
      bar(9+i,10,1,len,face);
      if (i<2 || i>=18 || i===5 || i===6) bar(9+i,10,1,len,border);
      if (i===2 || i===17) bar(9+i,10,1,len,'l');
      if (i===7 || i===15) bar(9+i,10,1,len,light);
      put(9+i,10+len-3,'l'); put(9+i,10+len-2,border);
    }
    bands(9,10,20,'dly');
    const crest = [
      '....AAAAAA....',
      '..AAAAAAAAAA..',
      '.AAAA.....AAA.',
      '.AAA........A.',
      'AAA...........',
      'AAA....AAAAAA.',
      'AA..AAAAAA....',
      'AAAAAA....AAA.',
      '.AAA.......AA.',
      '.A.........AA.',
      'A........AAA..',
      '......AAAAA...',
      '....AAAA......'
    ];
    rows(12,19,crest.map(s=>s.replace(/A/g,active?'u':'w')));
    for(let i=0;i<4;i++) {
      const x=11+i*5;
      bar(x,34,2,2,light);
    }
    for(const y of [9,40,47]) bands(3,y,6,'lyd');
    bands(2,50,8,'emz');
    bands(0,53,13,'mzq');
  }

  function gate(g,lit) {
    const {bar,columns,bands,put,rows}=g;
    // Legno laccato, basamenti in pietra e anelli dorati.
    for(const x of [14,74]) {
      bands(x-1,80,10,'kzyomzzq');
      bands(x-3,86,14,'eimzq');
      columns(x,10,'ksfrruuk',70);
      columns(x+3,17,'s',62);
      for(const y of [19,69,76]) bands(x-1,y,10,'klydk');
      columns(x,30,'krssruuk',4);
      columns(x+1,36,'r',30);
      for(const y of [25,31,43,59,71]){
        put(x+1,y,'f'); put(x+2,y,'s'); put(x+6,y-2,'r');
      }
    }
    bands(7,24,82,'ksrrruk');
    for(const x of [6,85]) columns(x,23,'koydk',9);
    for(const x of [14,74]) {
      columns(x,22,'ksfsrruk',12);
      rows(x+2,25,['.ky.','klok','kook','.kk.']);
    }
    // Corda intrecciata con cinque shide di carta.
    for(let i=0;i<56;i++){
      const y=30+Math.round(7*Math.sin(Math.PI*i/55));
      bands(20+i,y,1,i%4===0?'kodbk':i%4===1?'klddk':'klyok');
    }
    for (const x of [26,35,47,59,68]) {
      const y=33+Math.round(7*Math.sin(Math.PI*(x-20)/55));
      rows(x-2,y,['.yy..','.wwi.','.wi..','wwii.','..wwi','.wwi.','iww..','.i...']);
    }
    lantern(g,1,30,lit); lantern(g,83,30,lit);
    // Colmo ricurvo e tegole simmetriche in ardesia.
    for(let x=0;x<96;x++){
      const fromEnd=Math.min(x,95-x);
      const y=Math.round(7*(1-Math.min(1,fromEnd/30))**2);
      const roof = fromEnd%5===1 ? 'ekmzmqz' : fromEnd%5===0 ? 'meqzqzq' : 'mzzqqqq';
      if(fromEnd>=10) bands(x,14,1,'kurssruak');
      if(fromEnd>=6) bands(x,10,1,'yodkksruk');
      if(fromEnd>=2) bands(x,Math.floor(5-y*.5),1,'mqkzyokzz');
      bands(x,7-y,1,roof);
      if (fromEnd<5) put(x,7-y,lit?'w':'i');
      if(lit) put(x,7-y+6,fromEnd%5?'y':'w');
    }
    for(const x of [11,71]) bands(x,17,14,'koydkk');
    const medal=lit?'l':'y';
    bands(39,10,18,'kyok');
    columns(40,13,'koykzzzzzzzzkdok',18);
    bands(39,30,18,'kydk');
    rows(44,15,[
      '...AA...','.AAAAAA.','...AA...','.AAAAAA.','.A....A.',
      '.AAAAAA.','.A....A.','.AAAAAA.','.A....A.','.AAAAAA.',
      'AAAAAAAA','..A..A..','.A....A.'
    ].map(s=>s.replace(/A/g,medal)));
    if(lit) {
      // Si illuminano solo i bordi per mantenere trasparente il passaggio.
      for(const x of [22,73]){
        columns(x,35,'l',46);
        for(let i=0;i<13;i++) put(x<40?x+1:x-1,39+i*3,'y');
      }
      bands(24,90,48,'y');
    }
  }

  const props = {chest:box,crate,gate,flag,sign,lamp:(g,lit)=>lantern(g,0,0,lit)};
  const states = new Set(['chest','gate','flag','lamp']);
  const cache = new Map();
  function sprite(kind,active) {
    const lit=!!active && states.has(kind);
    const key=lit?kind+'+':kind;
    if (cache.has(key)) return cache.get(key);
    const g=art();
    if (Object.prototype.hasOwnProperty.call(glyphs,kind)) g.rows(0,0,glyphs[kind]);
    else if (Object.prototype.hasOwnProperty.call(props,kind)) props[kind](g,lit);
    else return null;
    const img=g.finish();
    cache.set(key,img);
    return img;
  }

  function dimensions(kind,size,active=false) {
    const img=sprite(kind,active);
    if (!img) return {width:0,height:0};
    const scale=size/Math.max(img.width,img.height);
    return {width:Math.round(img.width*scale),height:Math.round(img.height*scale)};
  }

  let aureole;
  function glow() {
    if (aureole) return aureole;
    aureole=document.createElement('canvas');
    aureole.width=aureole.height=100;
    const ctx=aureole.getContext('2d');
    const gradient=ctx.createRadialGradient(50,50,0,50,50,50);
    gradient.addColorStop(0,'rgba(255,255,194,.92)');
    gradient.addColorStop(.28,'rgba(255,215,51,.7)');
    gradient.addColorStop(.5,'rgba(255,163,13,.4)');
    gradient.addColorStop(1,'rgba(255,151,9,0)');
    ctx.fillStyle=gradient;
    ctx.fillRect(0,0,100,100);
    return aureole;
  }

  function shine(ctx,x,y,r) {
    const a=Math.max(1,Math.round(r*.24));
    ctx.fillStyle=colors.l;
    ctx.fillRect(x-a,y-r,a*2,r*2); ctx.fillRect(x-r,y-a,r*2,a*2);
    ctx.fillStyle=colors.w;
    ctx.fillRect(x-a,y-a,a*2,a*2);
  }

  function draw(ctx,kind,x,y,size,time=0,active=false) {
    const image=sprite(kind,active);
    if(!image || !(size>0)) return;
    const scale=size/Math.max(image.width,image.height);
    const w=Math.round(image.width*scale), h=Math.round(image.height*scale);
    const left=Math.round(x-w/2), top=Math.round(y-h/2);
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    const lit=active && (kind==='gate'||kind==='flag'||kind==='lamp');
    if(lit){
      const halo=glow(), opacity=ctx.globalAlpha;
      ctx.globalAlpha*=.73+.15*Math.sin(4*time);
      if(kind==='gate') {
        ctx.drawImage(halo,x-w*.4,top+h*.65,w*.8,h*.53);
        for(const offset of [.08,.92]) ctx.drawImage(halo,x+w*(offset-.5)-w*.25,top+h*.22,w*.5,h*.5);
      } else ctx.drawImage(halo,x-size*.5,y-size*.58,size,size);
      ctx.globalAlpha=opacity;
    }
    ctx.drawImage(image,left,top,w,h);
    if (lit && kind==='gate') {
      ctx.fillStyle=colors.l;
      const step=Math.round(size/100)||1;
      for (let j=0;j<20;j++) {
        const t=(j*.317 + time*.45)%1;
        const mx=Math.round(x+(j%2?1:-1)*w*(.18+.05*Math.sin(t*7+j)));
        const my=Math.round(top+h*(.97-.46*t));
        if (j%5===0) shine(ctx,mx,my,step*2);
        else ctx.fillRect(mx,my,step,step);
      }
    }
    if(time && (kind==='coin'||kind==='ki'||kind==='scroll'||kind==='chest'||lit)){
      const radius=Math.round(Math.max(0,Math.sin(time*5.4+x*.009+y*.012)-.42)*size*(lit ? .1 : .34));
      if(radius>1) shine(ctx,left+Math.round(w*.73),top+Math.round(h*.16),radius);
    }
    ctx.restore();
  }

  window.DojoPixel=Object.freeze({draw,dimensions});
})();
