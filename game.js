(() => {
  const $=(id)=>document.getElementById(id);
  const S=(sel)=>document.querySelector(sel);
  const show=(id)=>document.getElementById(id).classList.remove('hidden');
  const hide=(id)=>document.getElementById(id).classList.add('hidden');

  // Sections
  const secHome='home', secSettings='settings', secShop='shop', secGameColor='gameColor', secGameMascot='gameMascot';

  // Elements
  const coinsEl=$('coins'), toasts=$('toasts');
  const btnMute=$('btnMute'), volMusic=$('volMusic'), volSfx=$('volSfx');
  const selDuration=$('duration'), selDiff=$('difficulty'), selTheme=$('theme'), selVoice=$('voice'), selMascot=$('mascot');
  const shopGrid=$('shopGrid');

  // Home buttons
  $('goColor').addEventListener('click', ()=>startGame('color'));
  $('goMascot').addEventListener('click', ()=>startGame('mascot'));
  $('goShop').addEventListener('click', ()=>{ hide(secHome); show(secShop); });
  $('goSettings').addEventListener('click', ()=>{ hide(secHome); show(secSettings); });
  $('goLeaderboard').addEventListener('click', showLeaderboard);

  $('backFromSettings').addEventListener('click', ()=>{ hide(secSettings); show(secHome); });
  $('backFromShop').addEventListener('click', ()=>{ hide(secShop); show(secHome); });

  // Animated BG
  const canvas=document.getElementById('bgCanvas'),ctx=canvas.getContext('2d');let W=canvas.width=innerWidth,H=canvas.height=innerHeight;
  const circles=Array.from({length:12},()=>({x:Math.random()*W,y:Math.random()*H,r:Math.random()*120+40,dx:(Math.random()-0.5)*0.3,dy:(Math.random()-0.5)*0.3,c:`hsla(${Math.floor(Math.random()*360)},80%,60%,.06)`}));
  addEventListener('resize',()=>{W=canvas.width=innerWidth;H=canvas.height=innerHeight;});
  (function draw(){ctx.clearRect(0,0,W,H);for(const c of circles){ctx.beginPath();ctx.fillStyle=c.c;ctx.arc(c.x,c.y,c.r,0,Math.PI*2);ctx.fill();c.x+=c.dx;c.y+=c.dy;if(c.x<-200)c.x=W+200;if(c.x>W+200)c.x=-200;if(c.y<-200)c.y=H+200;if(c.y>H+200)c.y=-200;}requestAnimationFrame(draw);})();

  // Audio
  let audioCtx=null, muted=false;
  const ensureAudio=()=>{ if(!audioCtx) audioCtx=new (window.AudioContext||window.webkitAudioContext)(); };
  const buffers = {};
  async function loadBuffer(url){ const res=await fetch(url); const arr=await res.arrayBuffer(); ensureAudio(); return await audioCtx.decodeAudioData(arr); }
  async function initAudio(){
    buffers.click = await loadBuffer('audio/click.wav');
    buffers.start = await loadBuffer('audio/start.wav');
    buffers.pause = await loadBuffer('audio/pause.wav');
    buffers.restart = await loadBuffer('audio/restart.wav');
    buffers.menu = await loadBuffer('audio/menu.wav');
    buffers.yay = await loadBuffer('audio/yay.wav');
    buffers.coin = await loadBuffer('audio/coin.wav');
    buffers.switch = await loadBuffer('audio/switch.wav');
    buffers.bg = await loadBuffer('audio/bg_loop.wav');
    buffers.bgGame = await loadBuffer('audio/bg_game.wav');
  }
  function musicMul(name){ return (name==='bg'||name==='bgGame') ? musicVol : sfxVol; }
  function playBuf(name, vol=0.7, loop=false){
    if(muted || !buffers[name]) return;
    ensureAudio();
    const src = audioCtx.createBufferSource(); src.buffer=buffers[name]; src.loop=!!loop;
    const g = audioCtx.createGain(); g.gain.value=vol * musicMul(name);
    src.connect(g).connect(audioCtx.destination); src.start();
    return {src, g};
  }
  function fadeGain(node, to=0, ms=400){
    if(!node || !node.g) return;
    const now = audioCtx.currentTime;
    node.g.gain.cancelScheduledValues(now);
    node.g.gain.setValueAtTime(node.g.gain.value, now);
    node.g.gain.linearRampToValueAtTime(Math.max(0,to), now+ms/1000);
  }
  function stopNode(node){ if(node && node.src){ try{ node.src.stop(); }catch(_){ } } }

  // Volume
  let musicVol=Number(localStorage.getItem('cm_music')||0.18), sfxVol=Number(localStorage.getItem('cm_sfx')||0.5);
  volMusic.value=musicVol; volSfx.value=sfxVol;
  volMusic.addEventListener('input', e=>{ musicVol=Number(e.target.value); localStorage.setItem('cm_music', musicVol); });
  volSfx.addEventListener('input', e=>{ sfxVol=Number(e.target.value); localStorage.setItem('cm_sfx', sfxVol); });

  function setMuted(m){ muted=m; btnMute.textContent=muted?'🔇':'🔊'; }
  btnMute.addEventListener('click', ()=>setMuted(!muted)); setMuted(false);

  // Speech
  const synth='speechSynthesis' in window ? window.speechSynthesis : null;
  let voiceEN=null, voiceAR=null, voicesReady=false;
  function pickVoices(){ if(!synth) return; const vs=synth.getVoices(); voiceEN=vs.find(v=>/^en(-|_)/i.test(v.lang))||vs.find(v=>/English/i.test(v.name))||null; voiceAR=vs.find(v=>/^ar(-|_)/i.test(v.lang))||vs.find(v=>/Arabic/i.test(v.name))||null; voicesReady=true; }
  if (synth) { synth.onvoiceschanged = pickVoices; pickVoices(); }
  function speak(text, lang){ if(!synth) return; try{synth.cancel();}catch(_){}
    const u=new SpeechSynthesisUtterance(text); u.lang=lang==='ar'?'ar-SA':'en-US'; if(lang==='ar'&&voiceAR)u.voice=voiceAR; if(lang!=='ar'&&voiceEN)u.voice=voiceEN; u.rate=lang==='ar'?0.9:1; if(!voicesReady){setTimeout(()=>synth.speak(u),120);} else {synth.speak(u);} }
  function getVoicePref(){ return localStorage.getItem('cm_voice') || selVoice.value || 'en'; }
  selVoice.value = getVoicePref();
  selVoice.addEventListener('change', e=>{ localStorage.setItem('cm_voice', e.target.value); });

  // Theme
  function setThemeBase(v){ document.body.classList.remove('theme-blue','theme-purple','theme-teal'); document.body.classList.add('theme-'+v); }
  function setKidsTheme(v){ document.body.classList.remove('kids-candy','kids-rainbow','kids-space'); if(v==='candy')document.body.classList.add('kids-candy'); if(v==='rainbow')document.body.classList.add('kids-rainbow'); if(v==='space')document.body.classList.add('kids-space'); }
  const savedTheme=localStorage.getItem('cm_theme'); if(savedTheme){ selTheme.value=savedTheme; }
  setThemeBase(selTheme.value); setKidsTheme(selTheme.value);
  selTheme.addEventListener('change', e=>{ localStorage.setItem('cm_theme', e.target.value); setThemeBase(e.target.value); setKidsTheme(e.target.value); play('switch',0.5,false); });

  // Mascot pref
  function setMascot(v){ localStorage.setItem('cm_mascot', v); S('#mascotTxt') && (S('#mascotTxt').textContent=v); }
  const savedMascot=localStorage.getItem('cm_mascot') || selMascot.value; selMascot.value=savedMascot; setMascot(savedMascot);
  selMascot.addEventListener('change', e=>{ setMascot(e.target.value); play('switch',0.5,false); });

  // Coins & Shop
  let coins=Number(localStorage.getItem('cm_coins')||0); coinsEl.textContent=coins;
  function saveCoins(){ localStorage.setItem('cm_coins', coins); coinsEl.textContent=coins; }
  const SHOP_ITEMS=[
    {id:'theme_gold',name:'Gold',emoji:'⭐',type:'theme',value:'rainbow',price:25},
    {id:'theme_rainbow',name:'Rainbow',emoji:'🌈',type:'theme',value:'rainbow',price:20},
    {id:'theme_candy',name:'Candy',emoji:'🍭',type:'theme',value:'candy',price:15},
    {id:'theme_space',name:'Space',emoji:'🌌',type:'theme',value:'space',price:15},
    {id:'m_cat',name:'Cat',emoji:'🐱',type:'mascot',value:'🐱',price:10},
    {id:'m_dog',name:'Dog',emoji:'🐶',type:'mascot',value:'🐶',price:10},
    {id:'m_panda',name:'Panda',emoji:'🐼',type:'mascot',value:'🐼',price:12},
    {id:'m_owl',name:'Owl',emoji:'🦉',type:'mascot',value:'🦉',price:12},
    {id:'m_penguin',name:'Penguin',emoji:'🐧',type:'mascot',value:'🐧',price:12},
    {id:'m_lion',name:'Lion',emoji:'🦁',type:'mascot',value:'🦁',price:14},
    {id:'m_monkey',name:'Monkey',emoji:'🐵',type:'mascot',value:'🐵',price:14}
  ];
  const unlocked = JSON.parse(localStorage.getItem('cm_unlocked')||'{}');
  function renderShop(){
    shopGrid.innerHTML='';
    SHOP_ITEMS.forEach(it=>{
      const el=document.createElement('div'); el.className='shop-item'+(unlocked[it.id]?' unlocked':'');
      el.innerHTML=`<div class="emoji">${it.emoji}</div><b>${it.name}</b><div class="price">🪙 ${it.price}</div><button class="btn">${unlocked[it.id]?'استعمال':'فتح'}</button>`;
      el.querySelector('button').addEventListener('click',()=>{
        if(unlocked[it.id]){
          if(it.type==='theme'){ selTheme.value=it.value; selTheme.dispatchEvent(new Event('change')); toast('🎨 بدّلنا الثيم: '+it.name); }
          if(it.type==='mascot'){ setMascot(it.value); toast('🐾 اخترنا الماسكوت: '+it.name); }
        }else{
          if(coins>=it.price){ coins-=it.price; saveCoins(); unlocked[it.id]=True; localStorage.setItem('cm_unlocked', JSON.stringify(unlocked)); renderShop(); toast('✅ تفتحات: '+it.name); play('yay',0.6,false); }
          else toast('❗ ما عندكش كوينز كفاية');
        }
      });
      shopGrid.appendChild(el);
    });
  }
  function toast(t){ const x=document.createElement('div'); x.className='toast'; x.textContent=t; toasts.appendChild(x); setTimeout(()=>x.remove(),3000); }
  renderShop();

  // Color data
  const COLORS=[
    {en:'Red',ar:'أحمر',hex:'#ef4444'},{en:'Green',ar:'أخضر',hex:'#22c55e'},{en:'Blue',ar:'أزرق',hex:'#3b82f6'},
    {en:'Yellow',ar:'أصفر',hex:'#facc15'},{en:'Purple',ar:'بنفسجي',hex:'#a855f7'},{en:'Orange',ar:'برتقالي',hex:'#f97316'},
    {en:'Pink',ar:'وردي',hex:'#fb7185'},{en:'Cyan',ar:'سماوي',hex:'#06b6d4'},{en:'Lime',ar:'ليموني',hex:'#84cc16'},
    {en:'Teal',ar:'أخضر مزرق',hex:'#14b8a6'},{en:'Brown',ar:'بني',hex:'#92400e'},{en:'Gray',ar:'رمادي',hex:'#9ca3af'},
    {en:'White',ar:'أبيض',hex:'#ffffff'},{en:'Black',ar:'أسود',hex:'#111827'}
  ];
  const MASCOTS=[
    {en:'Lion',ar:'أسد',emoji:'🦁'},{en:'Monkey',ar:'قرد',emoji:'🐵'},{en:'Cat',ar:'قط',emoji:'🐱'},{en:'Dog',ar:'كلب',emoji:'🐶'},
    {en:'Panda',ar:'باندا',emoji:'🐼'},{en:'Owl',ar:'بومة',emoji:'🦉'},{en:'Penguin',ar:'بطريق',emoji:'🐧'},
    {en:'Rabbit',ar:'أرنوب',emoji:'🐇'},{en:'Bear',ar:'دب',emoji:'🐻'},{en:'Robot',ar:'روبوت',emoji:'🤖'}
  ];

  // Shared state
  let coins=Number(localStorage.getItem('cm_coins')||0); coinsEl.textContent=coins;
  let best=Number(localStorage.getItem('cm_best_pro')||0);
  let leaderboard = JSON.parse(localStorage.getItem('cm_lb')||'[]');
  function saveLB(){ localStorage.setItem('cm_lb', JSON.stringify(leaderboard)); }
  function play(name, vol=0.7, loop=false){ return playBuf(name, vol, loop); }

  // Game states
  let mode='color'; // or 'mascot'
  let baseDuration=60,difficulty='normal',time=0,level=1,score=0,combo=0,streak=0,paused=true,timerId=null;
  let currentPair=null;
  function levelSpeed(){ return 1+(level-1)*({easy:0.04,normal:0.07,hard:0.1}[difficulty]); }

  // UI refs for color mode
  const timeEl=$('time'), levelEl=$('level'), scoreEl=$('score'), bestEl=$('best'), streakEl=$('streak'), wordEl=$('promptWord'), boxEl=$('colorBox');
  // UI refs for mascot mode
  const timeM=$('timeM'), levelM=$('levelM'), scoreM=$('scoreM'), streakM=$('streakM'), promptM=$('promptMascot'), emojiBox=$('emojiBox');

  // Start/Pause/Menu/Restart handlers
  S('#btnPause')?.addEventListener('click', ()=>pauseToggle());
  S('#btnRestart')?.addEventListener('click', ()=>{ play('restart',0.6,false); startGame(mode); });
  S('#btnMenu')?.addEventListener('click', ()=>{ play('menu',0.6,false); goHome(); });
  S('#btnPauseM')?.addEventListener('click', ()=>pauseToggle());
  S('#btnRestartM')?.addEventListener('click', ()=>{ play('restart',0.6,false); startGame(mode); });
  S('#btnMenuM')?.addEventListener('click', ()=>{ play('menu',0.6,false); goHome(); });
  S('#btnYes')?.addEventListener('click', ()=>answer(true));
  S('#btnNo')?.addEventListener('click', ()=>answer(false));
  S('#btnYesM')?.addEventListener('click', ()=>answer(true));
  S('#btnNoM')?.addEventListener('click', ()=>answer(false));
  window.addEventListener('keydown', e=>{ if(e.code==='ArrowRight'||e.code==='Enter') answer(true); if(e.code==='ArrowLeft') answer(false); if(e.code==='Space') pauseToggle(); });

  function goHome(){
    hide(secGameColor); hide(secGameMascot); show(secHome);
    clearInterval(timerId); paused=true;
    // stop game music
  }

  // Rounds
  function nextRound(){
    if(mode==='color'){
      const w=COLORS[Math.floor(Math.random()*COLORS.length)];
      const matchChance={easy:0.65,normal:0.55,hard:0.45}[difficulty];
      const c=(Math.random()<matchChance)?w:COLORS[Math.floor(Math.random()*COLORS.length)];
      currentPair={word:w,color:c};
      const useAr=(localStorage.getItem('cm_voice')||selVoice.value||'en')==='ar';
      wordEl.textContent=(useAr?w.ar:w.en).toUpperCase();
      wordEl.style.color=COLORS[Math.floor(Math.random()*COLORS.length)].hex;
      boxEl.style.background=c.hex;
      setTimeout(()=>speak(useAr?c.ar:c.en, useAr?'ar':'en'),60);
    } else {
      const w=MASCOTS[Math.floor(Math.random()*MASCOTS.length)];
      const matchChance={easy:0.65,normal:0.55,hard:0.45}[difficulty];
      const c=(Math.random()<matchChance)?w:MASCOTS[Math.floor(Math.random()*MASCOTS.length)];
      currentPair={word:w,mascot:c};
      const useAr=(localStorage.getItem('cm_voice')||selVoice.value||'en')==='ar';
      promptM.textContent=useAr?w.ar:w.en;
      emojiBox.textContent=c.emoji;
      setTimeout(()=>speak(useAr?c.ar:c.en, useAr?'ar':'en'),60);
    }
  }

  function addScore(p){ score+=p; (mode==='color'?scoreEl:scoreM).textContent=score; if(score>best){best=score; localStorage.setItem('cm_best_pro',best); if(bestEl) bestEl.textContent=best;} }
  function tick(){
    if(paused)return;
    time-=levelSpeed(); if(time<0)time=0;
    (mode==='color'?timeEl:timeM).textContent=Math.ceil(time);
    if(time<=0){
      clearInterval(timerId); paused=true;
      toast('⏱️ سالى الوقت — مجموع: '+score);
      leaderboard.push({mode,score,level,date:Date.now()}); leaderboard.sort((a,b)=>b.score-a.score); leaderboard=leaderboard.slice(0,10); localStorage.setItem('cm_lb', JSON.stringify(leaderboard));
      show(secHome); hide(secGameColor); hide(secGameMascot);
    }
  }

  function answer(isMatch){
    if(paused||time<=0) return;
    let correct=false;
    if(mode==='color'){ correct=(currentPair.word.en===currentPair.color.en); }
    else { correct=(currentPair.word.emoji===currentPair.mascot.emoji); }
    if(isMatch===correct){
      combo+=1; streak+=1; (mode==='color'?streakEl:streakM).textContent=streak;
      const bonus=1+Math.floor(combo/3); addScore(bonus); time+=0.6; coins+=1; localStorage.setItem('cm_coins', coins); coinsEl.textContent=coins; play('coin',0.6,false);
      if(score>=level*12){ level+=1; (mode==='color'?levelEl:levelM).textContent=level; toast('🎉 Level Up! → '+level); play('yay',0.6,false); }
      if(streak===10) toast('🏆 سلسلة 10 صحيحة!');
    } else {
      combo=0; streak=0; (mode==='color'?streakEl:streakM).textContent=streak; time=Math.max(0,time-1.2); addScore(-1);
    }
    play('click',0.35,false);
    nextRound();
  }

  function pauseToggle(){ play('pause',0.5,false); paused=!paused; if(mode==='color'){ S('#btnPause').textContent=paused?'▶️ كمل':'⏸️ ستوب شوية'; } else { S('#btnPauseM').textContent=paused?'▶️ كمل':'⏸️ ستوب شوية'; } }

  // Start game
  async function startGame(which){
    mode=which; ensureAudio(); await initAudio(); play('start',0.6,false);
    baseDuration=Number(selDuration.value||60); difficulty=selDiff.value; level=1; score=0; combo=0; streak=0; time=baseDuration; paused=false;
    if(which==='color'){ hide(secHome); hide(secShop); hide(secSettings); show(secGameColor); $('level').textContent=1; $('score').textContent=0; $('streak').textContent=0; $('time').textContent=time; }
    else { hide(secHome); hide(secShop); hide(secSettings); show(secGameMascot); $('levelM').textContent=1; $('scoreM').textContent=0; $('streakM').textContent=0; $('timeM').textContent=time; }
    if(timerId) clearInterval(timerId); timerId=setInterval(tick,1000);
    nextRound();
  }

  function showLeaderboard(){
    const lb = JSON.parse(localStorage.getItem('cm_lb')||'[]');
    const list = lb.map((e,i)=>`${i+1}. [${e.mode}] نقاط: ${e.score} — مستوى: ${e.level}`).join('\\n') || 'لا توجد نتائج بعد.';
    alert('🏆 أفضل النتائج:\\n'+list);
  }

  function toast(t){ const x=document.createElement('div'); x.className='toast'; x.textContent=t; toasts.appendChild(x); setTimeout(()=>x.remove(),3000); }

  // Try start bg music on first interaction
  document.body.addEventListener('click', ()=>{ ensureAudio(); initAudio().then(()=>{ playBuf('bg', musicVol, true); }); }, {once:true});
})();