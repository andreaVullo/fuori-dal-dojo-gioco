(() => {
  'use strict';
  const loot=['Il gatto del botteghino','La piuma di Tengu','Il fiore di giada','La clessidra di carta','La lanterna dei pescatori','Il fulmine del porto','La zanna del monte','I sandali di neve','Il pugno della fenice','Il sigillo del dojo'];
  const glyph=['lucky','wing','lotus','hourglass','lamp','lightning','fang','boots','fist','scroll'];
  const badge=(canvas,n)=>{
    canvas.width=canvas.height=64;
    DojoPixel.draw(canvas.getContext('2d'),glyph[n-1],32,32,64,0,true);
  };
  function progress(g,emit){
    const {w,p,run:r}=g,s=w.secret;
    if(!s)return;
    const high=p.y<=s.bottom+45&&p.x>s.left-90&&p.x<s.right+90;
    if(!g.inSky&&high&&p.y<=s.entrance.y+25){
      g.inSky=true;
      if(g.skyStart==null){
        g.skyStart=r.seconds;
        emit('toast',{text:s.name+' · Trova il tesoro in 45 s per il bonus!',icon:'gate'});
        emit('sound','round');
      }
    }else if(g.inSky&&!high&&p.y>s.bottom+175)g.inSky=false;
    const t=s.treasure;
    if(!g.skyWon&&Math.abs(t.x-p.x)<60&&Math.abs(t.y-p.y)<85){
      g.skyWon=true;
      const bonus=r.seconds-g.skyStart<=45;
      r.score+=bonus?4000:2000;r.coins+=40;r.hp=Math.min(r.max,r.hp+30);
      r.curios=(r.curios||0)+1;
      emit('sound','belt');emit('secret',r.level);
      emit('effect',{x:t.x,y:t.y-60,dir:1,kind:'phase'});
      emit('toast',{text:loot[r.level-1]+(bonus?' · +4.000 PT':' · +2.000 PT'),icon:glyph[r.level-1]});
    }
  }
  window.Alture={loot,glyph,badge,progress};
})();
