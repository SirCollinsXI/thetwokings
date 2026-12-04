(() => {
  'use strict';
  const canvas = document.getElementById('chart');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const routes = [
    {open:'post', points:[.235,.648,.355,.60,.362,.375,.511,.327]},
    {open:'post', points:[.235,.648,.347,.736,.412,.803,.562,.713]},
    {open:'pirate', points:[.554,.347,.684,.50,.754,.31,.869,.379]},
    {open:'dock', points:[.632,.727,.82,.784,.754,.526,.869,.379]}
  ];
  function draw() {
    const {width,height} = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    ctx.setTransform(density,0,0,density,0,0);
    ctx.lineCap = 'round';
    const done = window.TTKSeaMap.getProgress();
    for (const {open,points} of routes) {
      const active = done.includes('post') && done.includes(open);
      const [x,y,a,b,c,d,tx,ty] = points;
      ctx.beginPath();
      ctx.moveTo(x * width,y * height);
      ctx.bezierCurveTo(a*width,b*height,c*width,d*height,tx*width,ty*height);
      ctx.setLineDash(active ? [7,5] : [1,6]);
      ctx.strokeStyle = active ? '#294641' : 'rgba(25,54,49,.55)';
      ctx.lineWidth = active ? 4 : 3.2;
      ctx.stroke();
      ctx.strokeStyle = active ? '#ffda83' : 'rgba(250,237,196,.87)';
      ctx.lineWidth = active ? 2 : 1.4;
      ctx.stroke();
    }
  }
  new ResizeObserver(draw).observe(canvas.parentElement);
  window.addEventListener('pageshow',draw);
  window.addEventListener('storage',draw);
  draw();
})();
