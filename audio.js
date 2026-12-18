// Kumite dei Cento – colonna sonora e campioni sintetizzati in memoria.
(() => {
  'use strict';
  let ctx, music, effects, timer, next, step = 0, mode = 'menu', muted = false, unlocked = false;
  let level = 1, boss = false, phase = 1, chain = 0;
  let dragonStep = 0;
  const lastSound = Object.create(null);
  const samples = new Map();
  const { sin, exp, PI } = Math;
  const tau = 2 * PI;
  const pitch = semitones => 2 ** (semitones / 12);

  // Gli strumenti hanno una sola nota campionata, trasposta in riproduzione.
  const instruments = {
    pluck: [.95, (t, noise) => {
      const a = tau * (293.665 * t + .045 * (1 - exp(-90 * t)));
      const string = .55 * sin(a) + .21 * sin(2.004 * a) + .13 * sin(3.008 * a);
      return exp(-5 * t) * (Math.round(16 * string) / 16 + .14 * sin(5.02 * a) * exp(-12 * t))
        + .2 * noise * exp(-120 * t);
    }],
    bell: [1.3, t => {
      const a = tau * 293.665 * t;
      return .62 * sin(a) * exp(-3.8 * t) + .23 * sin(2.71 * a) * exp(-8 * t)
        + .11 * sin(4.09 * a) * exp(-14 * t);
    }],
    flute: [1.6, (t, _, mid) => {
      const a = tau * (293.665 * t - .14 * (1 - exp(-80 * t))) + .24 * sin(31 * t);
      const tone = .64 * sin(a) + .15 * sin(2 * a) + .09 * sin(3 * a) + .09 * mid;
      return tone * (1 - exp(-44 * t)) * exp(-1.6 * t);
    }],
    pulse: [.65, t => {
      const a = tau * 293.665 * t;
      const tone = .6 * sin(a) + .25 * sin(2*a) + .11 * sin(3*a) + .04 * sin(5*a);
      return Math.round(14 * tone) / 14 * exp(-5.3 * t);
    }],
    tom: [.58, (t, _, mid) => {
      const a = tau * (152*t + .9 * (1 - exp(-110*t)));
      return (.55*sin(a) + .27*sin(1.59*a))*exp(-11*t) + .62*mid*exp(-48*t);
    }],
    spring: [.15, t => {
      const a = tau * (165 * t + 890 * t * t);
      return (.56 * sin(a) + .12 * sin(3*a)) * sin(PI * (t/.15) ** .68);
    }],
    fall: [.48, t => {
      const a = tau * (425 * t - 365 * t*t);
      return (.61 * sin(a) + .14 * sin(2*a)) * sin(PI*t/.48);
    }],
    bass: [.23, t => {
      const a = tau * 73.416 * t;
      return Math.tanh(1.35 * sin(a) + .55 * sin(2 * a)) * exp(-6 * t);
    }],
    drum: [.55, (t, noise) => {
      const a = tau * (83 * t + 1.65 * (1 - exp(-80 * t)));
      return .7 * sin(a) * exp(-9 * t) + .32 * sin(1.57 * a) * exp(-16 * t)
        + .35 * noise * exp(-140 * t);
    }],
    rim: [.16, (t, noise, mid) => (.42 * sin(1300 * t) + .32 * sin(2220 * t)
      + .3 * noise + mid) * exp(-30 * t)],
    hat: [.09, (t, noise, mid) => (noise - mid) * exp(-58 * t)],
    wind: [.22, (t, _, mid) => 2.2 * mid * sin(PI * (t / .22) ** .68) ** 2],
    steel: [.49, (t, noise, mid) => {
      const a=tau*578*t;
      return (.46*sin(a)+.21*sin(2.31*a)+.14*sin(3.84*a))*exp(-11*t)
        +(.17*noise+.54*mid)*exp(-66*t);
    }],
    swing: [.29, (t, _, mid) => {
      const a=tau*(229*t-313*t*t);
      return (1.45*mid+.19*sin(a)+.11*sin(a*2.15))*sin(PI*(t/.29)**.79)**2;
    }],
    kiRise: [.59, (t, _, mid) => {
      const a = tau * (112*t + 496*t*t);
      return (.3*sin(a) + .13*sin(2*a) + .5*mid) * (1 + .26*sin(56*t)) * sin(PI*t/.59);
    }],
    kiBlast: [.63, (t, _, mid) => {
      const a = tau*(68*t + 2.9*(1-exp(-40*t)));
      const crackle = mid * (1.1 + .48*sin(t*53));
      return (.5*sin(a) + .19*sin(2.07*a) + crackle) * exp(-4.9*t) * (1-exp(-155*t));
    }],
    // Soffio breve, con armoniche udibili anche dagli altoparlanti del telefono.
    // Ogni impulso parte dal gioco, senza un loop da fermare in pausa.
    dragonBreath: [.27, (t, _, mid) => {
      const a = tau * (86*t + 1.48*(1-exp(-45*t)) + 44*t*t);
      const growl = sin(a + .48*sin(94*t)) + .61*sin(2*a) + .35*sin(3.02*a);
      const swell = (1-exp(-165*t)) * (1-(t/.27)**3);
      return (.39*growl + .49*mid*(1+.37*sin(61*t))) * swell;
    }],
    impact: [.28, (t, noise, mid) => {
      const a = tau * (68 * t + 2.7 * (1 - exp(-72 * t)));
      return .73 * sin(a) * exp(-17 * t) + 1.6 * mid * exp(-27 * t) + .4 * noise * exp(-100 * t);
    }]
  };

  function sample(name) {
    if (samples.has(name)) return samples.get(name);
    const [duration, render] = instruments[name];
    const rate = 22050;
    const buffer = ctx.createBuffer(1, Math.ceil(rate * duration), rate);
    const data = buffer.getChannelData(0);
    let mid = 0;
    for (let i = 0; i < data.length; i++) {
      const noise = Math.random() * 2 - 1;
      mid += .24 * (noise - mid);
      data[i] = render(i / rate, noise, mid) * Math.min(1, i / 32, (data.length - i) / 220);
    }
    samples.set(name, buffer);
    return buffer;
  }

  function sound(bus, name, at, volume, speed = 1, gate = 0) {
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = sample(name);
    source.playbackRate.value = speed;
    gain.gain.value = volume;
    if (gate) gain.gain.setTargetAtTime(0, at + gate, .024);
    source.connect(gain);
    gain.connect(bus);
    source.start(at);
  }

  // Un carattere per ottavo. Le cifre indicano i gradi di due ottave
  // pentatoniche, il trattino la pausa, il punto il prolungamento di una nota.
  const yo = [0,2,5,7,9], hira = [0,2,3,7,8], minor = [0,3,5,7,10], insen = [0,1,5,7,10];
  const scores = [
    { // Valle dei ciliegi
      bpm:128, base:0, scale:yo, lead:'pluck', answer:'flute',
      bass:[0,-5,2,-5,0,-3,-5,0], rhythm:[0,3,6,8,11,14], kicks:[0,7,10],
      tune:['0-234.32','3.253.2-','1-234-52','35423...','565432-1','434564-2','3-132.1-','01-20...'],
      bridge:['2..35.43','1.2-3...','4.321.23','3..5-321']
    },
    { // Bambù
      bpm:112, base:3, scale:hira, lead:'flute', answer:'pluck',
      bass:[0,-5,-4,-5,0,3,-5,0], rhythm:[0,6,10,14], kicks:[0,10],
      tune:['3..2543.','1-2.3.2-','4.35-4.3','2...1-0-','5.435.6-','7..5632.','34-21.2-','0....-12'],
      bridge:['05-23.2-','3..42543','12-45..3','0....12-']
    },
    { // Porto delle lanterne
      bpm:134, base:-1, scale:minor, lead:'pulse', answer:'bell',
      bass:[0,-2,-5,0,3,5,-2,0], rhythm:[0,3,5,8,10,13,15], kicks:[0,6,8,14],
      tune:['0-34-532','41-35-43','2.3-2-10','03-415-3','15-6543-','2-65-43-','4642.1-4','5..3-10-'],
      bridge:['3-0-2-30','4.132-1-','2-0-3-54','31-2023-']
    },
    { // Neve all'alba
      bpm:105, base:5, scale:yo, lead:'bell', answer:'flute',
      bass:[0,-3,-5,2,0,-5,-3,0], rhythm:[0,6,8,14], kicks:[0,8],
      tune:['5...3-2-','4.32-1.0','3..21.02','1.....23','5..6-54.','3..21-23','4.313-2-','0....-23'],
      bridge:['3-201--2','4..53..2','1.234..3','5....43-']
    },
    { // Castello di ossidiana
      bpm:143, base:-2, scale:insen, lead:'pluck', answer:'pulse',
      bass:[0,1,0,-2,5,1,-2,0], rhythm:[0,3,4,7,8,11,12,14], kicks:[0,3,8,10,14],
      tune:['00-310-3','11-25421','00-30453','4.32-1-0','22-35432','1.253-21','4-135.43','10120...'],
      bridge:['3..13-21','0-156.54','3.23-410','1-2-4543']
    },
    { // Oni
      bpm:156, base:0, scale:[0,1,5,7,8], lead:'pulse', answer:'pluck',
      bass:[0,0,1,-5,0,-4,1,0], rhythm:[0,2,3,6,8,10,11,14], kicks:[0,3,6,8,11,14],
      tune:['03-03-54','03-01-03','6161-321','3432-101','53-05653','44-35243','6-343-21','0103-010'],
      bridge:['0-31-036','5-04-3-2','1-002-13','4.356-54']
    }
  ];
  const title = {
    bpm:83, base:0, scale:insen, lead:'pluck', answer:'bell',
    bass:[0,0,-2,-5,0,0,5,-5], rhythm:[0], kicks:[0,10],
    tune:['0.2.4.2.','0.3.4.2.','4.5.4.2.','3.1.2.0.','0.3.6.4.','2.4.7.4.','2.3.0.2.','1.0.2.0.']
  };
  function currentScore() {
    return mode === 'game' ? scores[boss ? 5 : Math.floor((level - 1) / 2)] : title;
  }

  function beat(at, tick, dt) {
    const score = currentScore();
    const playing = score !== title;
    // Un ciclo di 32 battute, con risposta, ponte e ripresa. Il secondo
    // livello di ogni ambiente attacca dalla risposta con altro timbro.
    const bar = (tick >> 4) + (playing && !boss && level % 2 === 0 ? 8 : 0);
    const section = (bar >> 3) % 4, measure = bar % 8, i = tick % 16;
    const bridge = playing && section === 2;
    const phrase = bridge ? score.bridge[bar % 4] : score.tune[measure];
    const root = score.base + score.bass[measure];
    const note = phrase[i >> 1];
    if (i % 2 === 0 && note >= '0' && note <= '9') {
      const instrument = (section === 1 || bridge && measure < 4) ? score.answer : score.lead;
      const key = score.base + score.scale[note % 5] + (note >= '5' ? 12 : 0);
      let length = 1;
      while (phrase[(i >> 1) + length] === '.') length++;
      const amp = (i % 4 === 0 ? .121 : .087) * (instrument === 'flute' ? 1.09 : 1);
      const gate = instrument === 'flute' ? dt * (2*length - .33) : 0;
      sound(music, instrument, at, amp, pitch(key), gate);
      if (section === 3 && i % 4 === 0)
        sound(music, 'pulse', at, .051, pitch(key - 12));
      else if (score.lead !== 'pulse')
        sound(music, 'pluck', at + 3*dt, .024, pitch(key));
    }
    const breakBar = bridge && measure < 4;
    if (i === 0 || !breakBar && score.rhythm.includes(i))
      sound(music, 'bass', at, i ? .081 : .109, pitch(root + (i % 2 ? 12 : 0)));
    if (i === 0 || !breakBar && score.kicks.includes(i))
      sound(music, 'drum', at, .156, i ? 1.1 : .91);
    if (!playing) return;
    if (boss && phase > 1) {
      if (i%4 === 3) sound(music, 'rim', at, .068, 1.57);
      if (phase === 3 && i%4 === 2) sound(music, 'tom', at, .105, .69);
    }

    if (!breakBar) {
      if (i === 4 || i === 12) sound(music, 'rim', at, .109, score.bpm < 125 ? 1.36 : .96);
      if (i % 2 === 0) sound(music, 'hat', at, i % 4 ? .042 : .02, 1.1);
      if (section === 1 && (i === 2 || i === 10))
        sound(music, 'pluck', at, .044, pitch(root + (i === 2 ? 0 : 7)));
      if (score.bpm > 140 && [2,6,11].includes(i))
        sound(music, 'tom', at, .092, i === 11 ? 1.15 : .76);
    } else if (i === 4 || i === 10) {
      sound(music, 'bell', at, .061, pitch(root - (i === 4 ? 0 : 5)));
    }
    if ((measure === 7 && i >= 12) || (measure === 3 && i > 12 && i % 2 === 0))
      sound(music, 'tom', at, .068 + .019*(i-12), 1.52 - .25*(i-12));
  }

  function schedule() {
    // Cambio di ritmo senza interrompere la misura in corso.
    const dt = 15 / (currentScore().bpm + (mode==='game' && boss ? 9*(phase-1) : 0));
    const now = ctx.currentTime;
    next = Math.max(next, now + .004);
    while (next < now + .12) {
      beat(next, step++, dt);
      next += dt;
    }
  }

  function channel(volume) {
    const gain = ctx.createGain();
    gain.gain.value = volume;
    gain.connect(ctx.destination);
    return gain;
  }

  function restartMusic() {
    clearInterval(timer);
    if (music) music.gain.setTargetAtTime(0, ctx.currentTime, .02);
    music = null;
    if (!effects || mode === 'pause') return;
    music = channel(mode === 'game' ? .74 : mode === 'menu' ? .62 : .36);
    next = ctx.currentTime + (mode === 'end' ? 1.3 : .025);
    schedule();
    timer = setInterval(schedule, 40);
  }

  function refresh() {
    if (!unlocked) return;
    if (document.hidden || muted) {
      if (!ctx || ctx.state === 'closed') return;
      if (effects) effects.gain.setTargetAtTime(0, ctx.currentTime, .006);
      effects = null;
      restartMusic();
      if (document.hidden) ctx.suspend().catch(() => {});
      return;
    }
    if (!ctx || ctx.state === 'closed') {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      try { ctx = new Audio(); } catch { return; }
      effects = null;
      samples.clear();
      for (const key of Object.keys(lastSound)) delete lastSound[key];
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    if (!effects) {
      effects = channel(.63);
      restartMusic();
    }
  }

  // Su iPhone la Web Audio segue l'interruttore del silenzioso: con la sessione
  // «playback» suona come un video. Dove manca (iOS prima della 17) un file
  // muto in un <audio> porta la pagina nella stessa sessione.
  const apple = /iP(hone|ad|od)/.test(navigator.userAgent)
    || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  let keeper = null;
  function session() {
    const play = !muted && !document.hidden;
    try {
      if (navigator.audioSession) navigator.audioSession.type = play ? 'playback' : 'ambient';
    } catch {}
    if (!apple || navigator.audioSession) return;
    if (!keeper) {
      const rate = 8000, frames = 800, bytes = new Uint8Array(44 + frames);
      const view = new DataView(bytes.buffer);
      const text = (at, value) => [...value].forEach((c, i) => bytes[at + i] = c.charCodeAt(0));
      text(0, 'RIFF'); view.setUint32(4, 36 + frames, true); text(8, 'WAVEfmt ');
      view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
      view.setUint32(24, rate, true); view.setUint32(28, rate, true);
      view.setUint16(32, 1, true); view.setUint16(34, 8, true);
      text(36, 'data'); view.setUint32(40, frames, true); bytes.fill(128, 44);
      keeper = document.createElement('audio');
      keeper.src = URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }));
      keeper.loop = true;
      keeper.setAttribute('playsinline', '');
      keeper.setAttribute('x-webkit-airplay', 'deny');
    }
    if (play) keeper.play().catch(() => {});
    else keeper.pause();
  }

  function unlock() {
    unlocked = true;
    session();
    refresh();
  }

  // Su telefono il pointerdown dei controlli non vale come gesto per l'audio:
  // il contesto si sblocca, o riparte dopo uno sfondo o una chiamata, solo con
  // un tocco completo, un clic o un tasto.
  for (const type of ['touchend', 'pointerup', 'click', 'keydown'])
    addEventListener(type, () => {
      if (!unlocked || muted) return;
      if (!ctx || ctx.state !== 'running' || (keeper && keeper.paused)) unlock();
    }, true);

  function sfx(name) {
    if (!effects || ctx.state === 'closed') return;
    const now = ctx.currentTime;
    const gap = now - (lastSound[name] ?? -1);
    // Un colpo può rompere più casse o raccogliere un gruppo di monete.
    // Accorpa i suoni simultanei per lasciare leggibili gli impatti.
    if (gap < (name === 'warn' ? .35 : name === 'coin' ? .075 : .045)) return;
    lastSound[name] = now;
    const hit = (type, volume, speed = 1, delay = 0) => sound(effects, type, now + delay, volume, speed);
    const riff = (notes, length, volume = .17) => notes.forEach((note, i) => {
      hit('bell', volume, pitch(note), i * length);
      hit('pluck', volume * .6, pitch(note), i * length);
    });
    const jitter = .96 + Math.random() * .08;
    switch (name) {
      case 'select': riff([7, 12], .055, .13); break;
      case 'start': hit('drum', .3); riff([0, 5, 7, 12], .075); break;
      case 'punch': hit('impact', .37, 1.24 * jitter); hit('rim', .17, 1.3, .012); break;
      case 'kick': hit('wind', .22, 1.6); hit('impact', .44, .85 * jitter, .035); break;
      case 'block': hit('tom', .26, .85); hit('steel', .33, .71*jitter); hit('rim', .19, 1.35); break;
      case 'airPunch': hit('swing', .29, 1.78); hit('impact', .32, 1.36*jitter,.015); break;
      case 'airKick': hit('swing', .4, 1.17); hit('impact', .36, 1.05*jitter,.036); hit('hat', .1,.89,.06); break;
      case 'sword': hit('swing',.32,1.51); hit('steel',.26,1.61,.024);hit('hat',.08,1.42,.09);break;
      case 'spear': hit('wind',.29,1.84); hit('rim',.24,.81,.046);hit('steel',.15,.88,.084);break;
      case 'bow': hit('spring',.11,1.88); hit('wind',.26,2.1,.022);hit('rim',.12,1.84);break;
      case 'combo': hit('steel',.17,1.65);hit('steel',.11,2.15,.057);break;
      case 'hook': hit('wind', .31,1.3); hit('steel', .21,1.3,.063); hit('tom', .16,1.36,.075); break;
      case 'climb': hit('wind', .22,1.62); hit('rim', .13,.89,.025); hit('tom', .12,1.61,.055); break;
      case 'hurt': hit('impact', .38, .72 * jitter); hit('bass', .19, 1.8); hit('bass', .2, 1.23, .07); break;
      case 'ko': hit('drum', .4, .76); hit('wind', .23, .56); hit('rim', .2, .8, .13); break;
      case 'win': hit('drum', .36); riff([0, 5, 7, 12, 10, 12, 17], .14, .21); break;
      case 'lose': hit('drum', .32, .75); riff([7, 5, 1, 0, -5, -12], .19); break;
      case 'round': hit('drum', .34); hit('drum', .32, 1.12, .13); hit('bell', .23, .75, .21); break;
      case 'miss': hit('wind', .28, 1.27 * jitter); break;
      case 'jump': hit('spring', .128, .95); hit('wind', .15, 1.12); break;
      case 'jump2': hit('spring', .12, 1.48); hit('bell', .085, 1.5, .04); break;
      case 'dash': hit('wind', .45, 1.7); hit('wind', .26, .86, .03); hit('tom', .105, .68); break;
      case 'coin': {
        chain = gap < .46 ? (chain + 1) % 5 : 0;
        const note = [0,2,5,7,9][chain];
        hit('pulse', .073, pitch(note + 7));
        hit('bell', .089, pitch(note + 12), .032);
        break;
      }
      case 'scroll': hit('wind', .14, .9); riff([5,12,17], .092, .135); break;
      case 'chest': hit('tom', .29, .75); riff([0,4,7,12], .084, .14); break;
      case 'power': hit('spring', .109, .68); riff([2,5,9,14], .075, .14); break;
      case 'ki': hit('pulse', .12, pitch(7)); hit('pulse', .119, pitch(14), .055); break;
      case 'heal': riff([12,9,14], .084, .139); break;
      case 'check': hit('drum', .21, 1.15); riff([0,7,5,12], .115, .145); break;
      case 'buy': hit('rim', .112, 1.14); riff([7,11,14], .052, .125); break;
      case 'break': hit('impact', .24, 1.64); hit('rim', .23, .75, .02); hit('rim', .15, 1.5, .073); break;
      case 'warn': hit('pulse', .178, pitch(3)); hit('pulse', .163, pitch(2), .104); break;
      case 'fall': hit('fall', .137); hit('wind', .24, .45); break;
      case 'parry': hit('steel', .39, 1.31); hit('impact', .22, 1.28);
        hit('bell', .2, pitch(19), .052); hit('bell', .154, pitch(24), .115);
        hit('swing', .19, 1.4, .024); break;
      case 'wave': hit('kiBlast', .34, 1.12); hit('wind', .29, .6); hit('spring', .096, .67); break;
      case 'burst': hit('kiBlast', .42, .77); hit('tom', .23, .86); hit('wind', .28, .52, .03); hit('bell', .12, 1.62, .08); break;
      case 'charge': hit('kiRise', .28); hit('bell', .085, .84); break;
      case 'dragonReady':
        hit('spring', .11, 1.55); hit('bell', .15, pitch(12)); hit('bell', .13, pitch(19), .065); break;
      case 'dragon':
        dragonStep = 0;
        hit('drum', .3, .81); hit('dragonBreath', .34); hit('steel', .12, .72); break;
      case 'dragonPulse':
        dragonStep = Math.min(5, dragonStep + 1);
        hit('dragonBreath', .295, pitch(dragonStep*.6));
        hit('tom', .13, pitch(dragonStep), .014); break;
      case 'dragonEnd':
        hit('impact', .29, .75); hit('kiBlast', .32, .85); hit('bell', .17, pitch(7), .055); break;
      case 'sprint': hit('wind', .19, .82); hit('hat', .092, .74); break;
      case 'spring': hit('tom', .14, 1.15); hit('spring', .23, .78); hit('spring', .13, 1.41, .085); break;
      case 'phase': hit('drum', .38, .62); hit('tom', .23, .84, .12); hit('kiBlast', .26, .6, .18); riff([0,1,-5],.115,.11); break;
      case 'belt': hit('drum', .24, .81); riff([0,5,7,12,17,19], .104, .16); hit('bell', .14, 2, .62); break;
      case 'dialogue': hit('pluck', .091, pitch(7)); hit('bell', .061, pitch(12), .032); break;
    }
  }

  document.addEventListener('visibilitychange', () => { if (unlocked) session(); refresh(); });
  window.DojoAudio = {
    unlock, sfx,
    phase(n) { phase = Math.max(1, Math.min(3, Math.trunc(n)||1)); },
    stage(value, isBoss = false) {
      const n = Math.min(10, Math.max(1, Math.trunc(value) || 1));
      if (n === level && boss === !!isBoss) return;
      if(n!==level)phase=1;
      level = n;
      boss = !!isBoss;
      step = 0;
      if (mode === 'game') restartMusic();
    },
    setMuted(value) {
      muted = !!value;
      if (unlocked) session();
      refresh();
    },
    mode(value) {
      if (mode === value) return;
      if (value !== 'pause' && !(mode === 'pause' && value === 'game')) step = 0;
      mode = value;
      restartMusic();
    }
  };
})();
