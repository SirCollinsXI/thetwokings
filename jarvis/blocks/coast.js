// Küstenbrücke · OUT's low four bits select one of sixteen planks.
// All animation uses the host clock in seconds. Zero renders a complete still.
const Coast = (() => {
  'use strict';
  const W = 336, H = 126, deck = 91, lane = n => 18 + n * 20;
  const ink = '#132639', gold = '#ffb52e', ivory = '#fff9cb';
  let backdrop;
  function brush(c) {
    return (x,y,w,h,color) => {
      c.fillStyle = color;
      c.fillRect(Math.round(x),Math.round(y),w,h);
    };
  }
  function stamp(box,x,y,art,palette) {
    art.forEach((row,j) => {
      for (let i=0; i<row.length;) {
        let end=i+1;
        while (row[end]===row[i]) end++;
        if (row[i]!=='.') box(x+i,y+j,end-i,1,palette[row[i]]);
        i=end;
      }
    });
  }

  function paint(c) {
    const box=brush(c);
    // Stable texture across redraws and viewport changes.
    let seed=807;
    function rnd(n) {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return Math.floor(n*seed/4294967296);
    }
    function wash(y,h,colors) {
      const g=c.createLinearGradient(0,y,0,y+h);
      colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
      box(0,y,W,h,g);
    }

    // Sunset and stepped cloud banks.
    wash(0,59,['#6467ad','#d887a8','#ffad7c','#ffdd8a']);
    const halo=c.createRadialGradient(122,40,15,122,40,72);
    halo.addColorStop(0,'#ffec81dc'); halo.addColorStop(1,'#ffb36600');
    box(0,0,W,59,halo);
    for(let i=0;i<36;i++) {
      const x=rnd(W),y=rnd(49);
      box(x,y,3+rnd(21),1,y<17?'#ffa4ad70':'#fff3ad66');
    }
    for (let i=-16;i<=16;i++) {
      const w=Math.round(Math.sqrt(16.35**2-i*i));
      if(i!==8 && i!==12 && i!==15)
        box(122-w,40+i,w*2+1,1,i<3?'#fffbd1':'#fff19e');
    }
    function clouds(x,y,lobes) {
      for(const [a,w,h] of lobes) {
        const u=x+a,v=y-h;
        box(u,v+5,w,h-4,'#ffdf95');
        box(u+2,v+2,w-5,h-3,'#ffdf95');
        box(u+5,v,w-11,4,'#ffc397');
        box(u+1,v+6,w-2,h-6,'#ed8c92');
        box(u+3,v+3,w-7,h-4,'#ee9092');
        box(u+6,v+1,w-13,4,'#f49b91');
        box(u+4,v+6,w-9,h-7,'#c67595');
        box(u+7,v+5,w-15,3,'#d57f96');
      }
      const end=lobes[lobes.length-1];
      box(x-6,y,end[0]+end[1]+13,1,'#ffe79d');
      box(x+5,y+2,end[0]+7,1,'#ffbd91');
    }
    clouds(-13,26,[[0,35,27],[24,24,17],[42,18,11],[55,17,8]]);
    clouds(58,38,[[0,17,8],[12,21,11],[29,18,8]]);
    clouds(154,31,[[0,18,8],[13,26,15],[29,25,11],[50,17,8]]);
    clouds(274,21,[[0,18,8],[12,24,11],[29,30,17],[46,38,26]]);
    for (const [x,y,w] of [[48,11,15],[62,10,7],[37,32,14],[132,35,19],[91,41,23],[102,43,9],[132,45,34],[231,15,24],[248,13,12]])
      box(x,y,w,1,'#ffdda0');

    // Distant headlands fade towards the horizon.
    function ridge(points,base,shade,rim) {
      for(let i=1;i<points.length;i++){
        const [x,y]=points[i-1],[u,v]=points[i];
        for(let j=x;j<u;j++){
          const top=Math.round(y+(v-y)*(j-x)/(u-x));
          box(j,top,1,base-top,shade);
          if((x<122)===(v>y)) box(j,top,1,1+rnd(3),rim);
        }
      }
    }
    ridge([[0,37],[17,35],[35,43],[46,40],[56,43],[62,39],[72,46],[86,50],[97,56],[105,59]],59,'#aa7799','#ed9991');
    ridge([[145,59],[159,53],[166,54],[189,43],[196,45],[216,34],[223,33],[240,42],[284,45],[336,19]],59,'#ac7699','#f19b8b');
    ridge([[0,41],[36,43],[49,47],[58,46],[71,52],[80,53],[94,59]],59,'#6f608a','#a97195');
    ridge([[180,59],[196,52],[201,53],[213,45],[225,47],[238,42],[283,45],[336,33]],59,'#795d89','#a97493');

    wash(59,H-59,['#469cae','#20b9b1','#097d92','#16465f']);
    box(0,59,W,1,'#f2ce9b');
    for(let i=0;i<445;i++){
      const y=60+rnd(66), x=rnd(W);
      box(x,y,2+rnd(12),1,['#126a975e','#2f648a60','#97fff086','#ffe09c85'][rnd(4)]);
    }
    for(let i=0;i<97;i++) {
      const y=59+rnd(31),r=16+(y-59)*.6;
      box(119+rnd(r*2)-r,y,2+rnd(9),1,['#ffeda1','#fdb177cf','#ffeeb972'][rnd(3)]);
    }

    function pine(x,y,h) {
      box(x,y-h,1,h,'#233c59');
      for (let i=2;i<h-1;i++){
        const w=Math.floor(i*.29)-(i%5===4?1:0);
        box(x-w,y-h+i,2*w+1,1,'#213d55');
        box(x-w,y-h+i,w,1,'#21655d');
        if (w>1 && i%4===2) box(x-w,y-h+i,2,1,'#7f9e58');
      }
    }
    function islet(x,heights) {
      heights.forEach((h,i)=>{
        const u=x+4*i,v=69-h;
        box(u,v,4,h,'#273752');
        box(u,v,1+rnd(3),Math.floor(h*.8),'#46506c');
        box(u,v,1,Math.floor(h*.6),'#a16c6c');
        box(u,v-1,4,2+rnd(3),'#195555');
        box(u,v-2,4,1+rnd(2),'#5f9556');
        box(u,v-2,4,1,'#bfbd54');
        box(u+rnd(4),v-3,1,1,'#94bf62');
      });
      const w=4*heights.length;
      box(x-4,69,w+8,1,'#bdffda');
      for(let i=0;i<w/3;i++) box(x-4+rnd(w),70+rnd(6),3+rnd(13),1,'#2456788d');
    }
    islet(0,[24,22,22,19,17,16,16,12,11,10,7,5,6,3,2]);
    for (const tree of [[4,44,21],[14,50,14],[22,52,18],[29,56,9],[34,58,14],[39,60,8]]) pine(...tree);
    islet(216,[1,3,3,4,6,7,12,13,15,15,16,18,18,19,20,20,20,19,18,17,16,16,14,12,11,8,7,6,4,2]);
    for (const tree of [[243,57,9],[250,54,13],[294,52,16],[302,55,22],[310,57,13],[314,59,8]]) pine(...tree);

    // Lantern, lighthouse and keeper's cottage.
    stamp(box,266,10,[
      '........n........','........n........','.......rrr.......','.....orrrrrr.....',
      '....orrrrrrrn....','...nnnnnnnnnnn...','....nywywwyyn....','....nywywwyyn....',
      '....nywywwyyn....','..nnnnnnnnnnnnn..','..n.nwwwwbbbn.n..','..nnnnnnnnnnnnn..',
      '...nnwwwwbbnnn...','....nwwwwbbbn....','....nwwnnbbbn....','....nwwnnbbbn....',
      '....nwwwwbbbn....','....nwwwwbbbn....','....norrreddn....','...noorrrreddn...',
      '...noorrrreddn...','...noorrrreddn...','...noorrrreddn...','...noorrrreddn...',
      '...nwwwwwbbbbn...','...nwwwnnbbbbn...','...nwwwnnbbbbn...','...nwwwwwbbbbn...',
      '..nwwwwwwbbbbbn..','..nwwwwwwbbbbbn..','..noorrrrredddn..','..noorrrrredddn..',
      '..noorrrrredddn..','..noorrrrredddn..','..nwwwwwwbbbbbn..','..nwwwnnnnbbbbn..',
      '.nwwwwnyynbbbbbn.','.nwwwwnyynbbbbbn.','.nnnnnnnnnnnnnnn.'
    ],{n:'#26304f',r:'#ef5650',d:'#af384d',o:'#ff9650',w:ivory,y:gold,b:'#d2b1ad',e:'#ce414d'});
    box(255,43,11,8,'#ffda9d');box(262,43,4,8,'#be786c');box(257,45,3,3,'#493653');
    box(253,42,15,2,'#763853');box(255,40,11,2,'#de5145');box(257,39,7,1,'#ff9353');

    // A sailboat for scale.
    const mast=211;
    box(mast,50,1,16,'#663950');
    for(let j=0;j<10;j++) {
      const w=Math.floor(j*.7)+1;
      box(mast-w,52+j,w,1,'#fff0bd');box(mast+2,53+j,w,1,'#ee7a66');
    }
    box(mast-9,64,19,1,'#fca964');box(mast-8,65,17,1,'#633757');box(mast-6,66,12,1,'#352f52');
    box(mast-12,67,22,1,'#adf3d9');

    // Timber bridge with a brass pin on each individually cut plank.
    for(let i=0;i<8;i++){
      const x=28+40*i;
      for(let j=0;j<12;j++){
        for(const s of [-1,1]){
          const u=x+j*s;
          box(u-3,118-j,7,1,'#33243c');box(u-2,117-j,4,1,'#984637');
        }
      }
      box(x-5,106,11,20,'#33243c'); box(x-4,107,8,19,'#7b3734');
      box(x-3,107,3,19,'#b96036');
      box(x-6,117,13,4,'#442d3d');box(x-5,118,11,1,'#e69350');
    }
    box(0,deck,W,17,'#382236');
    box(0,104,W,2,'#9b4835');box(0,104,W,1,'#ca6e3d');
    for(let i=0;i<16;i++){
      const u=lane(i)-9;
      box(u,91,19,11,'#974035');
      box(u,91,19,6,i%2?'#e78743':'#e89550');
      box(u,91,19,1,'#ffdb85');box(u,96,19,1,'#ffbd5b');
      box(u+1+rnd(9),93,5+rnd(4),1,'#bc5b38');
      box(u+1,98,17,3,'#b65632');box(u+rnd(6),100,5,1,'#873732');
      box(u+7,97,5,5,'#693036');box(u+8,98,3,3,'#d7884d');box(u+8,98,2,1,'#ffe387');
    }
    for(const dir of [1,-1]){
      const root=dir===1?0:W-1;
      for(let i=0;i<29;i++){
        const u=root+i*dir,v=i<8?89:109+Math.floor(i*.45)+rnd(3);
        box(u,v,1,H-v,'#17324a');
        box(u,v,1,4+rnd(4),'#176454');
        box(u,v-2,1,2+rnd(4),'#5cb754');
        box(u,v-3-rnd(3),1,4,'#a4d54d');
      }
      for(let i=0;i<26;i++){
        const u=root+dir*rnd(32),v=116+rnd(12);
        box(u,v,3,10,'#11505a');box(u,v,2,3,'#248764');
        if(i%4===0) {box(u-1,v-1,4,2,'#fe6c55');box(u,v-2,2,2,'#ffc64c');}
      }
    }
  }

  const scales={n:ink,l:'#dafa7b',m:'#7ae95a',g:'#35bb6b',t:'#148171',
    h:'#ffdc80',w:'#fffdd9',r:'#fa8356',a:gold};
  const head=[
    '.......nnnnnnnnnn....',
    '.....nnllllllllllnn..',
    '....nllmmmmmmmmmmmln.',
    '...nlmmmmmmmmmmmmmmln',
    '.nnnmmmmmnnnnmmmmmmln',
    'narnmmmnnwwwwnmmmmmgn',
    'narnmmmnwwnnnnmmmmngn',
    '.nngmmmnwnnnnnmmmmggn',
    '..ngmmmnwnnnnnmmmgggn',
    '.nnggmmmnwnnnmmgggggn',
    'narggggrrrmmmgggnnnn.',
    'narnaggghhhhhhhhnnn..',
    '.nntggghwwwwwwwahn...',
    '...nttghwwwwwhhnn....',
    '.....nghwwwhhnn......'
  ];
  const body=[
    '...........nnn..nnnn....',
    '..........nrannnarrn....',
    '.nn......nnangggnnnn....',
    'nlgn...nnlmmggggggghn...',
    'nmggnnnlmmmgaggmggghhn..',
    'ntgggmmlmagggggggghhhn..',
    '.ntggggggggaggmggghhgn..',
    '..nntgggggggggggghhhggn.',
    '....nnttgggggggghhwhnnn.',
    '......nntgggggghhwhn....',
    '........nttggghhhhn.....',
    '.........nnnnnnnnn......'
  ];
  function dino(box,x,pos,t,won) {
    const moving=Math.abs(pos-Math.round(pos))>.01;
    const stride=moving?Math.sin(pos*Math.PI*2):0;
    const hop=won?Math.round(4*Math.abs(Math.sin(t*4))):Math.round(Math.abs(stride)*2);
    const y=deck-hop;
    box(x-9,deck,19,2,'#472836ac');box(x-7,deck+2,15,1,'#5e303680');
    const step=Math.round(stride*2);
    stamp(box,x+step,y-9,['nttttn.','nttttn.','nttttn.','nttttn.','nttttn.','nttttn.','nttttnn','nthhhhn','nnnnnnn'],scales);
    stamp(box,x-16,y-15,body,scales);
    stamp(box,x-6-step,y-7+(stride>.15?-1:0),['nggggn.','nggggn.','ntgggn.','ntgggnn','ntgwwwn','ntthhhn','nnnnnnn'],scales);
    stamp(box,x+1,y-11,['mggnn..','tggggnn','ntgggwn','.nnnnn.'],scales);
    const top=y-26+Math.round(.7*Math.sin(t*3));
    stamp(box,x-6,top,head,scales);
    if((t+1.4)%4<.15) {box(x+1,top+4,7,6,scales.m);box(x+2,top+7,5,1,ink);}
    return top;
  }

  const crown=[
    '.......n.......','......nwn......','nn....nwn....nn','nwn..nwwan..nwn',
    'nwwnnwaaaannwwn','.nwaaaaaaaaaan.','.nwaaaaraaaaan.','.nwaaarwraaaan.',
    '.naaaaaraaaaan.','..nrrrrrrrrrn..','..nwwwwwwwwan..','..nnnnnnnnnnn..'
  ];
  function glint(box,x,y,r) {
    box(x-r,y,2*r+1,1,'#fff186');box(x,y-r,1,2*r+1,'#fffde5');
  }
  function draw(canvas,pos,goal,time=0,won=false) {
    if(canvas.width!==W) canvas.width=W;
    if(canvas.height!==H) canvas.height=H;
    if(!backdrop) {
      backdrop=document.createElement('canvas');
      backdrop.width=W;backdrop.height=H;
      paint(backdrop.getContext('2d'));
    }
    const c=canvas.getContext('2d'),box=brush(c);
    c.drawImage(backdrop,0,0);
    for(let i=0;i<32;i++){
      const w=Math.round(3+3*Math.sin(time*2.7+i*5));
      if(w>0) box(12+i*53%311+Math.sin(time+i)*2,71+i*7%19,w,1,'#aaffdf');
    }
    for(const [x,y,o] of [[67,18,2],[79,14,0],[89,20,1],[202,12,3],[213,9,2]]){
      const v=y+1.5*Math.sin(time*1.6+o), tip=Math.round(Math.sin(time*4+o));
      box(x-1,v,3,1,'#513655');
      for(const s of [-1,1]){
        box(x+s*2-1,v-1,3,1,'#513655');box(x+s*4,v-1+tip,1,1,'#513655');
      }
    }
    glint(box,274,17,Math.round(1.5+1.5*Math.cos(time*2)));
    const x=Math.round(lane(pos)),gx=lane(goal);
    box(gx-9,deck,19,6,'#ffdb5b');box(gx-9,deck,19,1,ivory);
    box(gx-3,97,7,5,ink);box(gx-2,98,5,3,gold);box(gx-1,98,3,1,ivory);
    box(x-8,94,17,2,won?ivory:'#a1fff1');
    const top=dino(box,x,pos,time,won);
    const cy=won?top-11:44+Math.round(Math.sin(time*3)*2);
    if(!won){
      for(let i=0;i<4;i++) box(gx-3+i,cy+14+i,7-2*i,1,ink);
      for(let i=0;i<3;i++) box(gx-2+i,cy+14+i,5-2*i,1,ivory);
    }
    const hx=won?x+4:gx;
    stamp(box,hx-7,cy,crown,scales);
    for(let i=0;i<(won?14:3);i++){
      const a=i*2.4+time*.7,r=won?17+i%4*3:11;
      glint(box,hx+Math.cos(a)*r,cy+6+Math.sin(a)*r,1+Math.round(Math.sin(i+time*5)));
    }
  }
  return Object.freeze({draw});
})();
