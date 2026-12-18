/* v4.1 首页交互（含缓动滚动与入场过渡）；v4.0 起：全屏翻页圆点、侧边抽屉、第 4 幕角色切换、手机菜单（中英共用） */
(function(){
  var EN=document.documentElement.lang==='en';
  var ROOT=EN?'../':'';
  var snap=document.getElementById('snap');
  var acts=[].slice.call(document.querySelectorAll('.act'));
  var dots=[].slice.call(document.querySelectorAll('.dots button'));
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mqMobile=window.matchMedia('(max-width: 768px)');
  var current=0;
  var charIdx=0, setChar=function(){}, charReady=false;

  /* v4.1：自定义 rAF + easeInOutCubic 缓动滚动（约 800ms） */
  var animId=null, animating=false;
  function isWin(){ return mqMobile.matches; }
  function getY(){ return isWin() ? (window.pageYOffset||document.documentElement.scrollTop||0) : snap.scrollTop; }
  function setY(y){ if(isWin()) window.scrollTo(0,y); else snap.scrollTop=y; }
  function stopAnim(){ if(animId){ cancelAnimationFrame(animId); animId=null; } animating=false; if(snap) snap.style.scrollSnapType=''; }
  function ease(t){ return t<.5 ? 4*t*t*t : 1-Math.pow(-2*t+2,3)/2; }
  function animateTo(to){
    stopAnim();
    var from=getY(), dist=to-from;
    if(reduce || Math.abs(dist)<2){ setY(to); return; }
    var dur=Math.min(1100,Math.max(650,Math.abs(dist)*0.9));
    if(!isWin() && snap) snap.style.scrollSnapType='none';
    animating=true;
    var t0=null;
    function step(ts){
      if(t0===null) t0=ts;
      var p=Math.min(1,(ts-t0)/dur);
      setY(from+dist*ease(p));
      if(p<1){ animId=requestAnimationFrame(step); }
      else { animId=null; animating=false; if(snap) snap.style.scrollSnapType=''; }
    }
    animId=requestAnimationFrame(step);
  }
  function go(i){
    i=Math.max(0,Math.min(acts.length-1,i));
    var to = isWin() ? acts[i].getBoundingClientRect().top+window.pageYOffset : acts[i].offsetTop;
    animateTo(to);
  }
  /* 用户自己滚动时，立刻交还控制 */
  ['wheel','touchstart'].forEach(function(ev){
    window.addEventListener(ev,function(){ if(animating) stopAnim(); },{passive:true});
    if(snap) snap.addEventListener(ev,function(){ if(animating) stopAnim(); },{passive:true});
  });
  window.addEventListener('keydown',function(e){ if(animating && /^(ArrowDown|ArrowUp|PageDown|PageUp|Home|End| )$/.test(e.key)===false) stopAnim(); },{passive:true});

  /* v4.1：每幕进入视口时加 .is-inview（电影感入场） */
  document.documentElement.classList.add('v41-js');
  acts[0].classList.add('is-inview');
  if('IntersectionObserver' in window){
    var ioIn=new IntersectionObserver(function(es){
      es.forEach(function(en){ if(en.isIntersecting) en.target.classList.add('is-inview'); else if(en.intersectionRatio<0.08) en.target.classList.remove('is-inview'); });
    },{root:null,threshold:[0,0.08,0.35]});
    acts.forEach(function(a){ ioIn.observe(a); });
  }else{ acts.forEach(function(a){ a.classList.add('is-inview'); }); }

  function setCurrent(i){
    current=i;
    dots.forEach(function(d,k){ if(k===i) d.setAttribute('aria-current','true'); else d.removeAttribute('aria-current'); });
  }
  document.addEventListener('click',function(e){
    var b=e.target.closest('[data-goto]'); if(!b) return;
    if(b.hasAttribute('data-close-drawer')) closeDrawer();
    closeMenu();
    go(+b.getAttribute('data-goto'));
  });
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){
      es.forEach(function(en){ if(en.isIntersecting && en.intersectionRatio>=(mqMobile.matches?0.3:0.55)) setCurrent(+en.target.getAttribute('data-act')); });
    },{root:null,threshold:[0.3,0.55,0.8]});
    acts.forEach(function(a){ io.observe(a); });
  }
  setCurrent(0);

  /* ---------- 手机菜单 ---------- */
  var menuBtn=document.querySelector('.menu-btn');
  var topnav=document.getElementById('topnav');
  function closeMenu(){
    if(!menuBtn) return;
    menuBtn.setAttribute('aria-expanded','false');
    document.body.classList.remove('menu-open');
  }
  if(menuBtn){
    menuBtn.addEventListener('click',function(){
      var open=menuBtn.getAttribute('aria-expanded')!=='true';
      menuBtn.setAttribute('aria-expanded',open?'true':'false');
      document.body.classList.toggle('menu-open',open);
    });
    document.addEventListener('click',function(e){
      if(document.body.classList.contains('menu-open') && !e.target.closest('.topbar')) closeMenu();
    });
    if(mqMobile.addEventListener) mqMobile.addEventListener('change',closeMenu);
  }

  /* ---------- 抽屉 ---------- */
  var scrim=document.getElementById('scrim');
  var openDr=null, opener=null, pushed=false;
  function openDrawer(id,btn){
    var d=document.getElementById(id); if(!d) return;
    if(openDr && openDr!==d) closeDrawer(true);
    closeMenu();
    openDr=d; opener=btn||null;
    scrim.hidden=false; requestAnimationFrame(function(){ scrim.classList.add('is-on'); });
    d.classList.add('is-open'); d.setAttribute('aria-hidden','false'); d.removeAttribute('inert');
    d.scrollTop=0;
    document.body.classList.add('drawer-open');
    document.querySelectorAll('[data-drawer]').forEach(function(b){ b.setAttribute('aria-expanded', b.getAttribute('data-drawer')===id ? 'true':'false'); });
    /* 手机返回键可关闭抽屉 */
    if(!pushed && mqMobile.matches && window.history && history.pushState){
      try{ history.pushState({v4drawer:id},''); pushed=true; }catch(err){}
    }
    var c=d.querySelector('.dr-close'); if(c) c.focus({preventScroll:true});
  }
  function closeDrawer(silent,fromPop){
    if(!openDr) return;
    var d=openDr; openDr=null;
    d.classList.remove('is-open'); d.setAttribute('aria-hidden','true'); d.setAttribute('inert','');
    scrim.classList.remove('is-on'); setTimeout(function(){ if(!openDr) scrim.hidden=true; },520);
    document.body.classList.remove('drawer-open');
    document.querySelectorAll('[data-drawer]').forEach(function(b){ b.setAttribute('aria-expanded','false'); });
    if(pushed && !fromPop){ pushed=false; try{ history.back(); }catch(err){} }
    if(fromPop) pushed=false;
    if(!silent && opener) opener.focus({preventScroll:true});
  }
  window.addEventListener('popstate',function(){ if(pushed && openDr) closeDrawer(false,true); else pushed=false; });
  document.querySelectorAll('[data-drawer]').forEach(function(b){
    b.addEventListener('click',function(){
      var id=b.getAttribute('data-drawer');
      if(openDr && openDr.id===id) closeDrawer(); else openDrawer(id,b);
    });
  });
  document.querySelectorAll('.drawer .dr-close').forEach(function(c){ c.addEventListener('click',function(){ closeDrawer(); }); });
  scrim.addEventListener('click',function(){ closeDrawer(); });

  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'){
      if(openDr){ e.preventDefault(); closeDrawer(); return; }
      if(document.body.classList.contains('menu-open')){ closeMenu(); if(menuBtn) menuBtn.focus(); }
      return;
    }
    var t=e.target, tag=(t&&t.tagName)||'';
    if(openDr){
      if(e.key==='Tab'){ /* 焦点留在抽屉内 */
        var f=[].slice.call(openDr.querySelectorAll('a[href],button:not([disabled]),summary,[tabindex]:not([tabindex="-1"])'));
        if(!f.length) return;
        var first=f[0], last=f[f.length-1];
        if(e.shiftKey && document.activeElement===first){ e.preventDefault(); last.focus(); }
        else if(!e.shiftKey && document.activeElement===last){ e.preventDefault(); first.focus(); }
      }
      return;
    }
    if(mqMobile.matches) return;
    if(/^(INPUT|TEXTAREA|SELECT)$/.test(tag)) return;
    if(tag==='SUMMARY') return;
    if(e.key==='ArrowDown'||e.key==='PageDown'){ e.preventDefault(); go(current+1); }
    else if(e.key==='ArrowUp'||e.key==='PageUp'){ e.preventDefault(); go(current-1); }
    else if(e.key==='Home'){ e.preventDefault(); go(0); }
    else if(e.key==='End'){ e.preventDefault(); go(acts.length-1); }
    else if((e.key==='ArrowRight'||e.key==='ArrowLeft') && current===3){ e.preventDefault(); setChar(charIdx+(e.key==='ArrowRight'?1:-1)); }
  });

  /* ---------- 第 4 幕角色 ---------- */
  var zh=[
    {k:'yehua',n:'野花',hook:'被放逐的特斯神将，曾在燃烧的吊桥上救下数千人。',bio:'被放逐的特斯神将，曾在燃烧的吊桥上救下数千人。她能感知别人的情绪，却不能替任何人作出选择。',alt:'AI 辅助制作的配图：一位发辫上插着骨簪的年轻女子，脸上沾满水珠，身后是瀑布的水雾',sheetAlt:'AI 辅助制作的配图：野花的角色设定拼板：全身多角度与面部特写'},
    {k:'yanming',n:'言明',hook:'来自古晋的年轻人，普勒的前学生，擅长辨识古文字。',bio:'来自古晋的年轻人，普勒的前学生，擅长辨识古文字。他在谷里听懂了陌生的语言，却渐渐失去了家乡话。',alt:'AI 辅助制作的配图：一位黑发年轻男子俯身看向水面，水中映出他的倒影',sheetAlt:'AI 辅助制作的配图：言明的角色设定拼板：全身多角度与面部特写'},
    {k:'puller',n:'阿利斯泰尔·普勒',hook:'考古学教授，为亡父留下的一个问题走进雨林。',bio:'考古学教授，为亡父留下的一个问题走进雨林：上帝，是不是右撇子？',alt:'AI 辅助制作的配图：一位戴圆框眼镜、留短须的卷发男子仰头欢笑，周围飘着萤火般的光点',sheetAlt:'AI 辅助制作的配图：阿利斯泰尔·普勒的角色设定拼板：全身多角度与面部特写'},
    {k:'ximen',n:'西门',hook:'三十九岁的伊班族前空军运输机飞行员。',bio:'三十九岁的伊班族前空军运输机飞行员。在谷里，他第一次尝到被承认的滋味，也开始为力量付出代价。',alt:'AI 辅助制作的配图：一位满身尘土的男子，神情惊惧，身后是昏黄的沙尘',sheetAlt:'AI 辅助制作的配图：西门的角色设定拼板：全身多角度与面部特写'},
    {k:'zeen',n:'泽恩',hook:'喇葛之王。如今要用一场战争终结四族的分裂。',bio:'喇葛之王。曾为救病危的儿女悬身断崖，如今要用一场战争终结四族的分裂。',alt:'AI 辅助制作的配图：一位白发老者张口怒吼，身旁是燃烧的火把',sheetAlt:'AI 辅助制作的配图：泽恩的角色设定拼板：全身多角度与面部特写'},
    {k:'ailu',n:'艾鲁',hook:'瑶南族长，以精神织成的网络统御全军。',bio:'瑶南族长，以精神织成的网络统御全军，也承受每一名战士的死亡。',alt:'AI 辅助制作的配图：一位白发留须的老者口含烟斗，低头望着身前篝火的余烬',sheetAlt:'AI 辅助制作的配图：艾鲁的角色设定拼板：全身多角度与面部特写'},
    {k:'lanji',n:'岚姬',hook:'朔影族长，天生失明，以空间与电磁的感知认识世界。',bio:'朔影族长，天生失明，以空间与电磁的感知认识世界。',alt:'AI 辅助制作的配图：一位披紫色纱巾的年轻女子，双眼呈乳白色，脸微微侧向一边',sheetAlt:'AI 辅助制作的配图：岚姬的角色设定拼板：全身多角度与面部特写'}
  ];
  var en=[
    {k:'yehua',n:'Wildflower',hook:'An exiled Tesi divine general who once saved thousands on a burning rope bridge.',bio:'An exiled Tesi divine general who once saved thousands on a burning rope bridge. She can feel what others feel, but she cannot choose for them.',alt:'AI-assisted image: a young woman with braided hair and a bone hairpin, water droplets on her face, in the mist of a waterfall',sheetAlt:'AI-assisted image: character design sheet of Wildflower: full-body views from several angles and face close-ups'},
    {k:'yanming',n:'Yan Ming',hook:"A young man from Kuching, Puller's former student, with a gift for ancient scripts.",bio:"A young man from Kuching, Puller's former student, with a gift for ancient scripts. In the valley he comes to understand a strange language, and slowly loses his own.",alt:'AI-assisted image: a dark-haired young man leaning over still water, his reflection below him',sheetAlt:'AI-assisted image: character design sheet of Yan Ming: full-body views from several angles and face close-ups'},
    {k:'puller',n:'Alistair Puller',hook:"An archaeology professor who walks into the rainforest to answer his late father's question.",bio:"An archaeology professor who walks into the rainforest to answer his late father's question: is God right-handed?",alt:'AI-assisted image: a curly-haired man with round glasses and a short beard laughing and looking upward, small glowing lights drifting around him',sheetAlt:'AI-assisted image: character design sheet of Alistair Puller: full-body views from several angles and face close-ups'},
    {k:'ximen',n:'Ximen',hook:'A 39-year-old Iban former air-force transport pilot.',bio:'A 39-year-old Iban former air-force transport pilot. In the valley he tastes recognition for the first time, and begins to pay for his strength.',alt:'AI-assisted image: a dust-covered man with a frightened expression against a hazy golden cloud of dust',sheetAlt:'AI-assisted image: character design sheet of Ximen: full-body views from several angles and face close-ups'},
    {k:'zeen',n:"Ze'en",hook:"King of the Lage. Now he means to end the tribes' division with a war.",bio:"King of the Lage. He once hung from a cliff to save his dying children; now he means to end the tribes' division with a war.",alt:'AI-assisted image: a white-haired older man shouting in anger, a burning torch beside him',sheetAlt:"AI-assisted image: character design sheet of Ze'en: full-body views from several angles and face close-ups"},
    {k:'ailu',n:'Ailu',hook:'Chief of the Yaonan. He commands his army through a web of thought.',bio:'Chief of the Yaonan. He commands his army through a web of thought, and dies a little with every soldier who falls.',alt:'AI-assisted image: an older man with grey hair and a beard, a pipe in his mouth, looking down at the embers of a campfire',sheetAlt:'AI-assisted image: character design sheet of Ailu: full-body views from several angles and face close-ups'},
    {k:'lanji',n:'Lanji',hook:'Chief of the Shuoying, blind from birth, who knows the world through space and electromagnetic sense.',bio:'Chief of the Shuoying, blind from birth, who knows the world through space and electromagnetic sense.',alt:'AI-assisted image: a young woman in a purple veil with milky white eyes, her face turned slightly to one side',sheetAlt:'AI-assisted image: character design sheet of Lanji: full-body views from several angles and face close-ups'}
  ];
  var chars=EN?en:zh;
  var bgs=document.querySelector('.char-bgs'), fgs=document.querySelector('.char-fgs'), list=document.getElementById('char-list');
  chars.forEach(function(c,i){
    var src=ROOT+'assets/img/chars/stills/'+c.k+'.webp';
    c.sheet=ROOT+'assets/img/chars/'+c.k+'.webp';
    var bg=document.createElement('div'); bg.className='char-bg'; bg.style.backgroundImage='url('+src+')'; bgs.appendChild(bg); c.bg=bg;
    var fg=document.createElement('figure'); fg.className='char-fg'; fg.style.margin='0';
    var im=document.createElement('img'); im.src=src; im.alt=c.alt; im.width=800; im.height=1067; if(i>0) im.loading='lazy';
    fg.appendChild(im); fgs.appendChild(fg); c.fg=fg;
    var li=document.createElement('li'); var b=document.createElement('button'); b.type='button'; b.textContent=c.n.replace('阿利斯泰尔·','');
    b.addEventListener('click',function(){ setChar(i); }); li.appendChild(b); list.appendChild(li); c.btn=b;
  });
  function pad(n){ return (n<10?'0':'')+n; }
  setChar=function(i){
    charIdx=(i+chars.length)%chars.length;
    var c=chars[charIdx];
    chars.forEach(function(x,k){ var on=k===charIdx; x.bg.classList.toggle('is-on',on); x.fg.classList.toggle('is-on',on); if(on) x.btn.setAttribute('aria-current','true'); else x.btn.removeAttribute('aria-current'); });
    document.getElementById('char-name').textContent=c.n;
    document.getElementById('char-hook').textContent=c.hook;
    document.getElementById('char-idx').textContent=pad(charIdx+1);
    document.getElementById('dr4-t').textContent=c.n;
    document.getElementById('dr4-bio').textContent=c.bio;
    var s=document.getElementById('dr4-sheet'); s.src=c.sheet; s.alt=c.sheetAlt;
    /* v4.1：只在角色条内部横向滚动，不再带动整页纵向滚动（修复手机端首次载入被滚到第 4 幕） */
    if(charReady && mqMobile.matches && list.scrollWidth>list.clientWidth){
      var lr=list.getBoundingClientRect(), br=c.btn.getBoundingClientRect();
      var dx=(br.left+br.width/2)-(lr.left+lr.width/2);
      try{ list.scrollBy({left:dx,behavior:reduce?'auto':'smooth'}); }catch(err){ list.scrollLeft+=dx; }
    }
  };
  document.getElementById('char-prev').addEventListener('click',function(){ setChar(charIdx-1); });
  document.getElementById('char-next').addEventListener('click',function(){ setChar(charIdx+1); });
  setChar(0); charReady=true;

  window.__v4={go:go,get current(){return current;},get char(){return charIdx;},get drawer(){return openDr?openDr.id:null;},get menu(){return document.body.classList.contains('menu-open');}};
})();
