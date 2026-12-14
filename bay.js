// Pixel sprites share a palette so the header portrait matches the character.
(() => {
  const $ = selector => document.querySelector(selector);
  const palette = {
    x:'#15182b', d:'#242940', b:'#38425a', l:'#596989', s:'#d58b60',
    f:'#ffbd85', h:'#ffdbab', w:'#fff7e6', a:'#75402e', t:'#402736',
    r:'#fa4055', p:'#ff9590', o:'#e57730', y:'#ffb745', g:'#ffe385'
  };
  function sprite(selector, rows) {
    const el = $(selector);
    el.width = Math.max(...rows.map(row => row.length));
    el.height = rows.length;
    const ctx = el.getContext('2d');
    rows.forEach((row,y) => [...row].forEach((pixel,x) => {
      if (!palette[pixel]) return;
      ctx.fillStyle = palette[pixel];
      ctx.fillRect(x,y,1,1);
    }));
  }
  const head = [
    '......xxxxxxxx......',
    '....xxbbbbbbbbxx....',
    '...xblblbbbbdbddx...',
    '..xblblbbbbdbdbddx..',
    '..xblblbbbbdbdbddx..',
    '.xxxxxxxxxxxxxxxxxx.',
    '.xbblbbbbbbbbbbdddx.',
    '.xbbbbbbbbbbbdddddx.',
    '.xxxxxxxxxxxxxxxxxx.',
    '..xtsffffffffffstx..',
    '..xtfaaffffffaaftx..',
    '.xsffxxffffffxxfsfx.',
    '.xsfhxxffffffxxfffx.',
    '..xtsffffssffffstx..',
    '...xtffaaaaaafftx...',
    '...xttaffffffattx...',
    '....xttttaattttx....',
    '.....xxxttttxxx.....'
  ];
  sprite('.avatar',head);
  sprite('#person',[...head,
    '....xbddxxxxddbx....',
    '...xbbbxddddxbbbx...',
    '..xblbbbxddxbbdddx..',
    '..xbbdbbwwwwbbdbdx..',
    '..xbbdbbwbbwbxdddx..',
    '..xbxdblwbbwbxdxdx..',
    '..xdxdbbbbbbbxdxdx..',
    '..xxxdxxxxxxdxxxxx..',
    '..xfsxbbbbbbdxsffx..',
    '...xxxxxxxxxxxxxx...',
    '....xbdbbbbbdddx....',
    '....xbbbdxxdbbdx....',
    '....xbbdx..xbbdx....',
    '....xdddx..xdddx....',
    '...xxxxx....xxxxx...',
    '..xbdddx....xdddbx..',
    '..xwwwwx....xwwwwx..',
    '..xxxxxx....xxxxxx..'
  ]);
  sprite('#cat canvas',[
    '..x.....x......',
    '..xx...xx......',
    '..xyxxxyx......',
    '.xyyoyooyx.....',
    '.xyxyyyxyx...xx',
    '.xywwwwwyx..xyx',
    '..xwwwwwx...xox',
    '..xywwwwyx..xyx',
    '.xoywwwyyx.xyx.',
    '.xyywywyoxxyx..',
    '.xowywywyoyx...',
    '..xxxxxxxxx....'
  ]);
  sprite('#heart',['.xxx..xxx.','xrprxxrrrx','xprrrrrrrx','xrrrrrrrrx','.xrrrrrrx.','..xrrrrx..','...xrrx...','....xx....']);
  sprite('#hand',[
    '......xx........','..xx.xggx.xx....','..xgx.xgxxyx....','...xgxxgxxyx....',
    'xx.xggxggxyx....','xgx.xgggggyx..xx','.xgxggggggyx.xgx','..xggggggggxxggx',
    '...xgggggggyygyx','...xggggggyggyx.','....xgggggggyx..','.....xyyyyyyx...','......xxxxxx....'
  ]);

  const scene = $('.bay'), sky = $('#landscape'), sea = $('#waves');
  const c = sky.getContext('2d'), m = sea.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let W,H,water,mode=0,seed;
  const rand = n => (seed = seed * 16807 % 2147483647) / 2147483647 * n;
  const int = n => Math.floor(rand(n));
  const R = Math.round;
  function box(color,x,y,w=1,h=1,ctx=c) {
    ctx.fillStyle=color;
    ctx.fillRect(R(x),R(y),R(w),R(h));
  }
  function line(color,x,y,X,Y,width=1) {
    const steps=Math.max(1,Math.ceil(Math.hypot(X-x,Y-y)));
    for(let i=0;i<=steps;i++) box(color,x+(X-x)*i/steps,y+(Y-y)*i/steps,width,width);
  }
  function disk(color,x,y,r,ratio=1) {
    for(let i=-r;i<=r;i++){
      const dx=R(Math.sqrt(r*r-i*i)*ratio);
      box(color,x-dx,y+i,2*dx+1);
    }
  }
  function fade(y,end,colors) {
    const g=c.createLinearGradient(0,y,0,end);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    box(g,0,y,W,end-y);
  }
  // Small landmarks carry the pixel treatment through the page.
  const icons = [
    ['..xxxxxx....','.xyyyyyyx...','xyggggggxxxx','xyyyyyyyyyyx','xxxxxxxxxxxx','xggggggggggx','xgyyyyyyyyyx','xgyyyyyyyyyx','xyyyyyyyyyyx','.xxxxxxxxxx.'],
    ['...xxxxxx...','....xwwx....','....xwwx....','....xwwx....','...xwllwx...','..xwblblwx..','.xwlwlbllwx.','.xllllbblbx.','xllblblbbblx','.xxxxxxxxxx.'],
    ['.xxx....xxx.','xwwwx..xwwwx','.xxx....xxx.','..x......x..','..x.....xx..','..xxxxxxx...','..x.........','.xxx........','xwwwx.......','.xxx........'],
    ['....xxxx....','...x....x...','.xxxxxxxxxx.','xaaaaaaaaaax','xttttyyttttx','xxxxxyyxxxxx','xaaaaaaaaaax','xaaaaaaaaaax','xttttttttttx','.xxxxxxxxxx.'],
    head
  ];
  document.querySelectorAll('.sec-title').forEach((title,i)=>{
    const icon=document.createElement('canvas');
    icon.setAttribute('aria-hidden','true');
    title.prepend(icon);
    sprite('#'+title.id+' canvas',icons[i]);
  });
  function cloud(x,y,size) {
    const lobes=[];
    for(let i=0;i<12;i++){
      const t=i/11;
      lobes.push([x+size*(t-.5),Math.max(1,R(size*(.025+Math.sin(t*Math.PI)*rand(.14))))]);
    }
    for(const [offset,color] of [[3,'#b6dff8'],[1,'#e4f6ff'],[0,'#fffdf2']]) {
      for(const [cx,r] of lobes) disk(color,cx,y+offset,r,1.35);
      box(color,x-size*.56,y+offset,size*1.12,2);
    }
    box('#cdeafe',x-size*.57,y+4,size*1.14,3);
    for(let i=0;i<10;i++) box('#fffef5',x+rand(size*1.4)-size*.7,y+int(7),2+int(14));
  }
  function bridge(compact) {
    const A=R(W*(compact?.34:.57)), B=R(W*.855);
    const far=R(H*(compact?.55:.46)), near=R(H*(compact?.434:.24));
    const deck=x=>R(water-H*.069-(x-A)*.075);
    const iron='#a74140',lit='#ff7550',red='#e85539',shade='#713849';
    for(const delta of [-1,1]){
      let prev;
      for(let x=0;x<W;x++){
        const t=(x-A)/(B-A);
        const cable=t<0?far+(deck(A)-far-3)*(1-(1+t*1.65)**2):
          t>1?near+(deck(B)-near)*(1-(1-t*.95)**2):
          (1-t)*far+t*near+4*t*(1-t)*(deck(A*.6+B*.4)-far*.6-near*.4-6);
        if(t<-.61) continue;
        const y=R(cable)+delta*R(1+t*2);
        if(x%(compact?5:8)===0 && delta===1) box('#c96858',x,y,1,deck(x)-y);
        if(prev!=null)line(delta<0?red:iron,x-1,prev,x,y,t>.52?2:1);
        prev=y;
      }
    }
    for(let x=0;x<W;x++){
      const y=deck(x);
      box(shade,x,y,1,5);box(red,x,y,1,2);
      if(x%4===0)box(iron,x,y-1);
      if(x%12===0)box('#ffe7a6',x,y-2);
    }
    for(const [x,y,k] of [[A,far,compact?2:3],[B,near,compact?3:5]]){
      const floor=deck(x);
      box('#536783',x-3*k,water-3,6*k,5);
      box('#e4c6ac',x-3*k,water-4,6*k,2);
      for(let i=0;i<5;i++){
        const a=R(y+3+(floor-y-4)*i/4);
        box(shade,x-2*k,a,4*k,k);
        box(red,x-2*k,a,4*k,k-1);
        box(lit,x-2*k,a,4*k);
      }
      for(const side of [-1,1]){
        const px=x+side*2*k-R(k/2);
        box(shade,px,y-2,k+1,water-y-2);
        box(red,px,y-2,k-1,water-y-3);
        box(lit,px,y-2,1,water-y-3);
        box(iron,px+1,y-4,k-1,2);
        box('#fff1cb',px+1,y-5);
      }
    }
  }
  // Layered clusters of leaves, with sunlit upper edges.
  function bush(x,y,r,dark=false) {
    const colors=dark?['#102f3c','#135048','#247051','#43974c']:['#19554a','#328349','#6eb441','#afd947'];
    for(let i=0;i<16;i++){
      const dx=int(r*2)-r,dy=R(dx*dx/r*.45)-int(r*.6);
      const radius=R(r*.44+rand(r*.3));
      disk(colors[0],x+dx,y+dy,radius);
      disk(colors[1],x+dx,y+dy-2,radius-1);
      for(let n=0;n<20;n++)box(colors[2+int(2)],x+dx+int(radius*1.3)-radius*.65,y+dy-radius+int(radius*.6),1+int(3),1+int(2));
    }
  }
  function paint(){
    seed=45;
    const compact=matchMedia('(max-aspect-ratio:21/20), (max-width:640px)').matches;
    H=compact?340:288;
    W=R(H*scene.clientWidth/scene.clientHeight);
    sky.width=sea.width=W; sky.height=sea.height=H;
    water=R(H*(compact?.69:.685));
    fade(0,water,[['#78bfff','#acdfff','#d3f1ff','#fff9de'],['#9399ef','#ffbac4','#ffdb9c'],['#111d46','#253d80','#737eb8']][mode]);
    if(mode===2){
      for(let i=0;i<120;i++){
        const x=int(W),y=int(water);
        if(y<H*.13 || y>H*.55 || (!compact && x>W*.57)) box('#fffad9',x,y);
      }
      disk('#fff7cf',W*.73,H*.18,10);
      disk('#203370',W*.73-4,H*.18-4,9);
    }
    c.globalAlpha=[.94,.44,0][mode];
    for(const [x,y,n] of [[.01,.175,62],[.49,.14,40],[.7,.28,65],[.985,.17,85],[.93,.46,56],[.5,.53,46],[.08,.51,72]]){
      if (!compact || y>.4 || x>.8) cloud(x*W,y*H,n*(compact?.55:1));
    }
    c.globalAlpha=1;
    for(let layer=0;layer<3;layer++){
      let noise=0;
      for(let x=0;x<W;x++){
        noise=noise*.96+rand(1.4)-.7;
        const t=x/W;
        const y=water-R((13+7*Math.sin(t*14+layer)+4*Math.sin(t*35)+noise+Math.max(0,t-.43)*30-layer*4)*(compact?.64:1));
        box(['#a1cde1','#79b3cb','#5192aa'][layer],x,y,1,water-y);
      }
    }
    fade(water,H,['#70cde4','#419dc9','#1c709c']);
    for(let i=0;i<600;i++)box(['#adede9','#4aa8ce','#76cee1'][int(3)],int(W),water+int(45),1+int(11));
    bridge(compact);
    // The waterfront skyline, including the Transamerica Pyramid.
    for(let layer=0;layer<2;layer++){
      const base=water+layer*4;
      for(let x=-3;x<W*(compact?.27:.51);){
        const w=3+int(8),h=3+int(12)+(x<W*.23?int(10):0);
        const color=['#6295b6','#89b4c9','#bdd4d8','#6494ac'][int(4)];
        box(color,x,base-h,w,h);
        box('#e1e0d2',x,base-h,2,h);
        for(let j=2;j<h;j+=3)for(let k=3;k<w;k+=2)if(rand(1)>.3)box(mode?'#ffe2a9':'#487da1',x+k,base-h+j);
        x+=w;
      }
      if(!layer){
        const p=R(W*(compact?.125:.055));
        for(let j=0;j<42;j++){
          box('#fff3d6',p-j/8,base-42+j,j/8+1);
          box('#6088a3',p,base-42+j,j/9+1);
        }
      }
    }
    box('#407375',0,water+4,W*(compact?.27:.51),3);
    for(let i=0;i<35;i++)bush(int(W*(compact?.24:.44)),water+5,3);
    const ground=x=>R(H*(.795+.045*Math.sin(x/W*6-1.2)+.014*Math.cos(x/W*13)));
    for(let x=0;x<W;x++){
      const y=ground(x)+int(3);
      box('#174438',x,y,1,H-y);
      box('#46893b',x,y,1,10+int(6));box('#93c947',x,y,1,5+int(4));
      box('#dbed64',x,y,1,2);
      if(int(3)===0)box('#86bc3b',x,y-int(4),1,5);
    }
    for(let i=0;i<32;i++){
      const x=int(W*.48);
      bush(x,ground(x)-int(9),4+int(8));
    }
    for(const side of [0,1]){
      for(let i=0;i<12;i++)bush(side*W+(side?-1:1)*int(W*.09),H*.79-int(18),6+int(10),true);
    }
    for(let x=0;x<W;x+=10)bush(x,H*.945+int(11),10+int(9),true);
    for(let i=0;i<W*1.4;i++){
      const x=int(W),y=ground(x)+int(27)-4;
      if(x>W*.51&&x<W*.88&&y<H*.795)continue;
      const color=['#ffe55a','#fff9dc','#ff9962','#fff9dc'][int(4)];
      box('#6ba73c',x,y,1,4);
      if(int(5)===0){
        box(color,x-1,y,3);box(color,x,y-1,1,3);box('#fda437',x,y);
      }
    }
    if(mode){
      fade(H*.15,H*.68,mode===1?['#fd704100','#fd70412b']:['#08154500','#08154598']);
      box(mode===1?'#fd70412b':'#08154598',0,H*.68,W,H);
    }
    fade(H*.83,H,['#08233900','#061b30e8']);
    animate(0);
  }
  function animate(t){
    m.clearRect(0,0,W,H);
    const dot=(color,x,y,w,h)=>box(color,x,y,w,h,m);
    for(let i=0;i<36;i++){
      const x=W*(.42+(i*17%43)/100);
      dot(mode===2?'#98aee7':'#fffde0',x,water+4+i*7%21,2+2*Math.sin(t*.003+i));
    }
    const boat=W*.49+W*.08*Math.cos(t*.00022);
    for(let j=0;j<10;j++)dot('#fff8db',boat-j*.55,water+11+j,j*.55+1);
    dot('#c44438',boat-7,water+22,13,2);
    for(let i=0;i<5;i++){
      const compact=H===340;
      const x=W*(compact?.46:.62)+i*(compact?7:10)+W*.042*Math.sin(t*.00034);
      const y=H*(compact?.44:.205)+Math.abs(i-2)*3+Math.sin(i+t*.001)*2;
      for(let j=-3;j<=3;j++)dot(mode===2?'#cddbea':'#304964',x+j,y-Math.abs(j)*Math.sin(t*.005+i)*.45-.32);
    }
  }
  let frame,last=0;
  function run(now){
    if(now-last>65){animate(now);last=now}
    frame=requestAnimationFrame(run);
  }
  function sync(){
    cancelAnimationFrame(frame);
    if(!reduced.matches && scene.getBoundingClientRect().bottom>0) frame=requestAnimationFrame(run);
  }
  new IntersectionObserver(sync).observe(scene);
  reduced.addEventListener('change',sync);
  new ResizeObserver(paint).observe(scene);
  const lights=document.querySelectorAll('.light button');
  lights.forEach((btn,i)=>btn.onclick=()=>{
    mode=i;
    lights.forEach(b=>b.setAttribute('aria-pressed',b===btn));
    scene.dataset.mode=i;
    paint();
  });
  const bubble=$('.bubble'),heart=$('#heart');
  let timer,index=0;
  function say(text) {
    clearTimeout(timer);
    bubble.textContent=text;
    timer=setTimeout(()=>bubble.replaceChildren(heart),4200);
  }
  const lines=['Welcome to SF!','I study how people pause in conversation.','Try searching for “speech” above.','Click the cat!'];
  $('#kayvan').onclick=()=>say(lines[index++%lines.length]);
  $('#cat').onclick=()=>{
    say('Purr…');
    if(!reduced.matches) $('#cat').animate([{translate:'0 0'},{translate:'0 -19px'},{translate:'0 0'}],{duration:350});
  };
  const clock=new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',hour:'numeric',minute:'2-digit'});
  const update=()=>$('.location time').textContent=clock.format(new Date());
  update();
  setInterval(update,10000);
})();
