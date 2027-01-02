/* TTK-8 · 16 steps across the inlet. All motifs are drawn on a 240 × 104 pixel grid.
 * Time is supplied by the host. A still frame needs no animation loop or network.
 */
var drawIsland = (() => {
  'use strict';
  const W = 240, H = 104, row = 75, lane = n => 15 + n * 14;
  let backdrop;
  function pen(c) {
    return (x,y,w,h,tint) => {
      c.fillStyle = tint;
      c.fillRect(Math.round(x),Math.round(y),w,h);
    };
  }
  function stamp(box,x,y,art,palette) {
    art.forEach((s,j) => {
      for (let i=0; i<s.length; ) {
        let k=i+1;
        while (s[k] === s[i]) ++k;
        if (s[i] !== '.') box(x+i,y+j,k-i,1,palette[s[i]]);
        i=k;
      }
    });
  }
  function landscape(c) {
    const box=pen(c);
    // Seeded stippling. Every frame and language shares the same coastline.
    let seed=9031;
    const rnd=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed*n/4294967296)};
    const wash=(y,h,a,b)=>{
      const g=c.createLinearGradient(0,y,0,y+h);
      g.addColorStop(0,a);
      g.addColorStop(1,b);
      box(0,y,W,h,g);
    };
    wash(0,32,'#349dd7','#a1edef');
    wash(32,14,'#a1edef','#ffecb6');
    const light=c.createRadialGradient(76,22,6,76,22,49);
    light.addColorStop(0,'#ffec93dd');light.addColorStop(1,'#fffdcc00');
    box(0,0,W,46,light);
    [4,8,10,12,12,14,14,14,14,12,12,10,8,4].forEach((w,i)=>box(76-w/2,15+i,w,1,'#fffed7'));
    // Puffy sunlit cumulus banks with cooler stepped shadows.
    function cloud(x,y,lobes){
      const cream='#fff9de',shade='#c6ebee';
      let end=0;
      for(const [a,w,h] of lobes){
        box(x+a,y-h+3,w,h-3,cream);
        box(x+a+2,y-h+1,w-4,2,cream);
        box(x+a+4,y-h,w-8,1,cream);
        end=a+w;
      }
      box(x-6,y-2,end+11,2,cream);
      box(x-11,y,end+21,1,'#fff4d8');
      box(x-2,y+1,end+3,1,shade);
      for(const [a,w,h] of lobes){
        box(x+a+1,y-2,w-5,2,'#e1f4e8');
        box(x+a+3,y-3,w-7,1,'#e1f4e8');
        if(h>9) {
          box(x+a+1,y-h+4,3,h-5,'#e1f4e8');
          box(x+a+3,y-h+2,3,h-4,'#e1f4e8');
        }
      }
    }
    cloud(-9,27,[[0,18,8],[12,24,16],[31,15,12],[42,13,6]]);
    cloud(142,25,[[0,13,5],[9,17,9],[22,22,15],[40,14,9],[49,16,6]]);
    cloud(209,18,[[0,12,5],[8,23,11],[24,18,15]]);
    cloud(81,35,[[0,11,4],[8,16,6],[20,12,4]]);
    for (const [x,y,w] of [[48,11,12],[54,10,11],[32,9,10],[100,8,14],[104,7,5],[67,26,12],[74,28,12],[127,31,20],[96,41,20],[45,39,12],[145,38,10]])
      box(x,y,w,1,'#fffde1b8');
    // Distant headlands fade towards the horizon.
    function coast(x,peaks,base,rock,rim,edge){
      for(const [dx,y,w] of peaks){
        box(x+dx,y,w,base-y,rock);box(x+dx,y,w,2,rim);
        box(x+dx+w-2,y+2,2,base-y-2,edge);
      }
    }
    coast(0,[[0,28,28],[23,31,13],[36,34,8],[42,36,6],[47,40,9],[56,41,6],[61,44,7]],46,'#77c3ca','#8ed8cc','#a1dad1');
    coast(131,[[0,44,7],[7,42,10],[16,38,6],[21,35,7],[27,33,12],[35,29,21],[49,35,9],[56,38,11],[66,42,6],[69,43,9],[79,38,16],[93,34,16]],46,'#75c2cf','#8ed7d3','#a6dfd3');
    wash(46,27,'#21b3c9','#62e4cf');
    wash(73,H-73,'#47d9c6','#1083ad');
    box(0,46,W,1,'#68d3d5');
    for(let i=0;i<350;i++) {
      const y=47+rnd(58);
      box(rnd(240),y,2+rnd(13),1,['#0f8ab46b','#0e8ca454','#caffed70','#91fcda70'][rnd(4)]);
    }
    for (let i=0;i<47;i++) {
      const y=46+rnd(26);
      box(73+rnd(y-28)-(y-28)/2,y,2+rnd(8),1,['#f8ffcb','#fefad8af','#fff5a9a0'][rnd(3)]);
    }
    // Rock face growing from the sea, with distinct grassy ledges.
    function islet(x,y,profile,step,far=false) {
      const cols=far ? ['#235b77','#367b89','#50a090','#277f63','#72bd59','#bbdf6d'] :
        ['#164967','#266584','#489186','#18655b','#52a94c','#afdb56'];
      profile.forEach((h,i)=>{
        const u=x+i*step;
        box(u,y-h,step,h,cols[0]);box(u,y-h,step-1,Math.floor(h*.8),cols[1]);
        box(u,y-h,1+rnd(2),Math.floor(h*.6),cols[2]);
        box(u,y-h-1,step,2+rnd(3),cols[3]);
        box(u,y-h-2,step,2+rnd(2),cols[4]);box(u,y-h-2,step,1,cols[5]);
        box(u+rnd(step),y-h-3,1,2,cols[4]);
      });
      const w=profile.length*step;
      box(x-3,y,w+7,1,'#b4fff3');box(x+3,y+1,w-7,2,'#197893ac');
      for (let i=0;i<w/3;i++) box(x+rnd(w)-5,y+1+rnd(6),rnd(8)+2,1,'#13768a92');
    }
    function pine(x,y,h) {
      box(x,y-h,1,h,'#144659');
      for (let j=2;j<h-1;j++){
        const w=Math.min(4,Math.floor(j/3))-(j%4===0?1:0);
        box(x-w,y-h+j,2*w+1,1,'#155965');box(x-w,y-h+j,w,1,'#229273');
      }
    }
    islet(-3,54,[17,17,13,14,13,10,11,9,7,6,3,4,2],4,true);
    pine(7,38,13);pine(17,41,9);pine(25,42,11);pine(32,44,7);
    islet(160,55,[2,3,3,6,7,10,11,11,13,13,13,13,14,15,13,13,9,7,8,8,6,4,2],3);
    pine(184,42,10);pine(214,41,15);pine(220,46,11);pine(227,48,8);
    // Lighthouse and keeper's cottage.
    stamp(box,187,8,[
      '.......a.......',
      '.......a.......',
      '......rrr......',
      '.....rrrrr.....',
      '....yrrrrra....',
      '...aaaaaaaaa...',
      '....ailllga....',
      '....aiwlwga....',
      '....ailllga....',
      '...aaaaaaaaa...',
      '...aawwwwaa....',
      '..aaaaaaaaaaa..',
      '...aawwwgaa....',
      '....awwwga.....',
      '....awwaga.....',
      '....awwwga.....',
      '....ayrrra.....',
      '...aryrrrra....',
      '...aryrrrra....',
      '...aryrrrra....',
      '...awwwwgga....',
      '...awwwagga....',
      '...awwwwgga....',
      '...awwwwgga....',
      '..aryyrrrrra...',
      '..aryyrrrrra...',
      '..aryyrrrrra...',
      '..aryyrrrrra...',
      '..awwwwwggga...',
      '..awwwaaggga...',
      '..awwwaaggga...',
      '..awwwaaggga...',
      '..aaaaaaaaaa...'
    ],{a:'#20445c',r:'#dd5041',y:'#ff9361',w:'#fff5cc',g:'#bacbd1',l:'#fffbac',i:'#fcba46'});
    box(202,34,9,5,'#ffe7bb');box(207,34,4,5,'#b7b7a4');box(204,35,2,4,'#284863');
    box(201,32,11,2,'#a93d3b');box(203,30,7,2,'#e7573d');box(204,29,4,1,'#ff9761');
    // Frame the bay with palm fronds and dense foreground shrubs.
    function leaf(x,y,dx,dy,w,col,light){
      for(let j=0;j<Math.abs(dx);j++){
        const f=j/Math.abs(dx),u=x+Math.sign(dx)*j,v=y+dy*f-4*Math.sin(f*3.14);
        const h=Math.round(w*Math.sin(f*3.05))+(j%4===0?0:1);
        box(u,v,1,h,col); box(u,v,1,1,light);
      }
    }
    for(const mirror of [0,1]){
      const x=mirror?245:-4,dx=mirror?-1:1;
      for(let i=0;i<7;i++) leaf(x+dx*i,-3,dx*(34-i*3),i*4.6,7,'#125563','#227269');
      for(let i=0;i<9;i++) leaf(x,64+i,dx*(6+rnd(12)),-rnd(10),5,'#1d6e50','#69bd57');
    }
    // Timber footbridge. Marker centers line up with the output register's low nibble.
    box(0,75,W,17,'#3c2734');
    for(let i=0;i<8;i++){
      const x=4+i*32;
      for(let b=0;b<12;b++) {
        box(x-b-2,99-b,5,1,'#422832');box(x+b+3,99-b,5,1,'#422832');
        box(x-b-1,98-b,3,1,'#844533');box(x+b+4,98-b,3,1,'#844533');
      }
      box(x-2,90,9,14,'#332e3b');box(x-1,91,5,14,'#82402b');box(x,92,2,14,'#c37440');
      box(x-3,94,11,3,'#4e2e27');box(x-3,94,9,1,'#cf9b56');
    }
    box(0,86,W,2,'#ba6b3b');box(0,88,W,2,'#874032');
    for(let i=-1;i<17;i++) {
      const x=lane(i);
      box(x-7,75,13,9,'#a9522f');
      box(x-7,75,13,5,i%3?'#d58b44':'#e49c50');
      box(x-7,75,13,1,'#ffdb85');box(x-7,79,13,1,'#ffbb57');
      box(x-7,81,12,3,i%4?'#b06436':'#915036');
      box(x-5+rnd(6),77,4,1,'#ac593884');box(x-7+rnd(7),82,5,1,'#86442d');
      if(i<0||i>15) continue;
      box(x-3,80,7,5,'#603834');box(x-2,81,5,3,'#e1a15e');
      box(x-1,81,3,2,'#ffe097');box(x-1,83,3,1,'#ac602c');
    }
    for(const mirror of [0,1]){
      const x=mirror?249:-7,dx=mirror?-1:1;
      for(let i=0;i<13;i++) leaf(x+dx*i,102+0.3*i,dx*(10+rnd(24)),-rnd(17),7,'#135663','#34a578');
      for(let i=0;i<9;i++) leaf(x+dx*i,104+0.3*i,dx*(10+rnd(25)),-rnd(8),6,'#133b53','#167370');
    }
  }
  const hide=['.............dddd.....dd......',
              '...........ddggggd...dyd......',
              '..........dgglggggd.dwyd..dd..',
              '.........dgggogggggdwwd..dyd..',
              '.........dggggggggggwdd.dwyd..',
              '..........dtgglgggggggdwwyd...',
              '.........dggggggmmmmmdwwyd....',
              '.......dddtgogtmllllldwyd.....',
              '.....ddllldtgtmlllllllygd.....',
              '....dmmlmmdttgmlllllggggd..dd.',
              '...dmlgglgdtogmllgggddggd.dyd.',
              '...dgltggmdtggmlgggdwdggddwyd.',
              '.ddmgttggggdtggggggdddggggyd..',
              'dmmgggggggggdtggggggggggggggd.',
              '.dddtggggggggdtgggggggghggdgd.',
              '....ddtgggghhhddtgggggdgggggd.',
              '......dtghhhhhhhdttghhhddddd..',
              '.......dddddddddd.ddddhhhhhd..',
              '......................ddddd...'];
  const scales={d:'#10263c',t:'#05635e',g:'#10a975',m:'#4ddb96',l:'#a9f288',o:'#ffba42',h:'#fae393',y:'#f5c46b',w:'#fffae7'};
  function dinosaur(box,x,position,t){
    const moving=Math.abs(position-Math.round(position))>.005;
    const stride=moving?Math.sin(position*Math.PI*2):0;
    const y=row-22-Math.round(Math.abs(stride));
    box(x-12,row,23,2,'#4e292fa8');box(x-9,row+2,18,1,'#4e292f62');
    const leg=(offset,s,front)=>{
      const u=x+offset+Math.round(stride*s);
      const h=front?Math.max(0,Math.round(stride*s)):0;
      stamp(box,u,row-6-h,front?['.ggg.','.ggg.','dgggd','dgggd','dtwwd','ddddd']:['.ttt.','dtttd','dtttd','dtttd','dtyyd','ddddd'],scales);
    };
    leg(-5,-1,false);leg(2,1,false);
    stamp(box,x-15,y,hide,scales);
    leg(-8,1,true);leg(-1,-1,true);
    if((t+1.7)%4.2<.15){box(x+4,y+10,3,3,scales.g);box(x+4,y+12,3,1,scales.d)}
  }
  function flag(box,x,t,hit){
    box(x-1,18,3,57,'#623d32');box(x,18,1,57,'#f3b859');
    box(x-2,17,5,3,'#9b542b');box(x-1,16,3,3,'#ffe286');
    const left=x>W-25;
    for(let i=0;i<=22;i++){
      const u=x+(left?-1:1)*(i+1),y=22+Math.round(1.35*Math.sin(i*.27-t*2));
      const h=17-(i>13?Math.floor((i-13)*.75):0);
      if(i===22){box(u,y+1,1,h-1,'#90412c');continue;}
      box(u,y,1,h,'#90412c');box(u,y+1,1,h-2,hit?'#f69216':'#f9b222');
      box(u,y+1,1,1,'#fffc9a');box(u,y+h-3,1,1,'#f07c12');
    }
    stamp(box,x+(left?-15:5),25+Math.round(1.2*Math.sin(2.4-t*2)),[
      '....d....','w...w...w','ww.www.ww','wwwwwwwww','.wwwwwww.','.ddddddd.','.wwwwwww.','.ddddddd.'
    ],{w:'#fffed3',d:'#99551e'});
  }
  return function drawIsland(canvas,pos,goal=8,time=0) {
    if(canvas.width!==W) canvas.width=W;
    if(canvas.height!==H) canvas.height=H;
    if(!backdrop) {
      backdrop=document.createElement('canvas');
      backdrop.width=W;backdrop.height=H;landscape(backdrop.getContext('2d'));
    }
    const c=canvas.getContext('2d'),box=pen(c);
    c.drawImage(backdrop,0,0);
    for(let i=0;i<26;i++){
      const w=Math.round(3+3*Math.sin(i*7+time*2.7));
      if(w>0)box(31+(i*41)%179+Math.sin(i+time),48+(i*27)%23,w,1,'#e7fff0');
    }
    for(const [dx,dy,phase] of [[92,17,0],[104,12,1],[112,16,3]]){
      const y=dy+Math.sin(phase+time*1.6),a=Math.round(Math.sin(time*3+phase));
      box(dx,y,3,1,'#265c73');box(dx-2,y-1,2,1,'#265c73');box(dx+3,y-1,2,1,'#265c73');
      box(dx-3,y-1+a,1,1,'#265c73');box(dx+5,y-1+a,1,1,'#265c73');
    }
    const gx=lane(goal),x=Math.round(lane(pos)),hit=Math.abs(pos-goal)<.01;
    flag(box,gx,time,hit);
    if(hit){
      for(let i=0;i<7;i++) {
        const a=i/7*6.28, u=gx+Math.cos(a)*18,v=55+Math.sin(a)*16;
        box(u-1,v,3,1,'#fff58d');box(u,v-1,1,3,'#fffde0');
      }
    }
    dinosaur(box,x,pos,time);
    box(gx-3,80,7,5,'#82411e');box(gx-2,80,5,4,'#ffb500');box(gx-1,80,3,2,'#fff988');
    const tone=hit?'#ffe75d':'#edfff9';
    box(x-4,84,9,2,'#322a35');box(x-3,82,7,2,'#322a35');
    for(let i=0;i<4;i++) box(x-i,81+i,i*2+1,1,tone);
  };
})();
