const palettes = [
  ['#fde9bf','#ca965b','#531221'], ['#662037','#26070e','#fff0cd'],
  ['#591125','#3b080f','#fff0d5'], ['#591125','#220710','#ffd789']
];
function oval(ctx,x,y,rx,ry,color) {
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  ctx.fill();
}
function star(ctx,x,y,size,color) {
  ctx.fillStyle=color;
  ctx.beginPath();
  for(let i=0;i<8;i++){
    const angle=Math.PI*i/4;
    const r=i%2 ? size*.23 : size;
    ctx.lineTo(x+Math.cos(angle)*r,y+Math.sin(angle)*r);
  }
  ctx.fill();
}
export function winter(ctx, x, y, scale, variant=0) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(scale,scale);
  const gold='#f5cb79';
  for(let i=0;i<22;i++) star(ctx, (i*191)%690+14, (i*79)%232+14, 2+i%8, i%3 ? '#dea560' : '#ffe9b7');
  const snow=ctx.createLinearGradient(0,245,0,330);
  snow.addColorStop(0,'#fff0d7');
  snow.addColorStop(1,'#c28773');
  oval(ctx,360,337,430,89,snow);
  const tx=variant===1 ? 135 : 560;
  ctx.fillStyle='#653a21';ctx.fillRect(tx-8,231,16,57);
  for(let i=4;i>=0;i--){
    const top=30+i*39, width=31+i*20;
    ctx.fillStyle=i%2 ? '#26432e' : '#1c3527';
    ctx.beginPath();ctx.moveTo(tx,top);ctx.quadraticCurveTo(tx+width*.22,top+51,tx+width,top+83);
    ctx.quadraticCurveTo(tx,top+102,tx-width,top+83);ctx.quadraticCurveTo(tx-width*.22,top+51,tx,top);ctx.fill();
    for(let j=0;j<5;j++) star(ctx,tx+(j-2)*width*.36,top+62+(j*13)%26,4+(j+i)%4,gold);
  }
  star(ctx,tx,32,15,'#ffe7a7');
  const sx=variant===1 ? 453 : 278;
  oval(ctx,sx,278,112,12,'#8e514447');
  for(const leg of [-55,-27,34,57]){
    oval(ctx,sx+leg,252,11,29,'#c09a79');
    oval(ctx,sx+leg,273,12,8,'#53302a');
  }
  oval(ctx,sx,200,101,56,'#dac1a3');
  for(let i=0;i<92;i++){
    const angle=i*2.39996, r=Math.sqrt(i/92);
    oval(ctx,sx+Math.cos(angle)*92*r,199+Math.sin(angle)*49*r,11+i%6,10+i%6,['#f6e5cc','#e8d2b7','#fff1db'][i%3]);
  }
  oval(ctx,sx+72,172,26,43,'#8a222d');
  ctx.fillStyle='#a32b39';ctx.fillRect(sx+62,174,18,53);
  oval(ctx,sx+85,147,50,31,'#ead3b9');
  oval(ctx,sx+54,149,20,10,'#b78972');
  for(let i=0;i<6;i++) oval(ctx,sx+48+i*9,124+i%2*4,11,10,'#fff1dc');
  ctx.strokeStyle='#583529';ctx.lineWidth=3;
  ctx.beginPath();ctx.arc(sx+104,143,6,0,Math.PI/2);ctx.stroke();
  oval(ctx,sx+133,145,4,3,'#654638');
  ctx.restore();
}
function lines(ctx,text,width){
  const result=[];
  let line='';
  for(const word of text.split(' ')){
    const candidate=line ? line+' '+word : word;
    if(ctx.measureText(candidate).width>width&&line){result.push(line);line=word;}
    else line=candidate;
  }
  return [...result,line];
}
export function drawCard(canvas,prediction,template,logo,url,brand,artwork){
  const ctx=canvas.getContext('2d');
  const [light,dark,ink]=palettes[template];
  const background=ctx.createRadialGradient(530,600,0,540,900,1200);
  background.addColorStop(0,light);background.addColorStop(1,dark);
  ctx.fillStyle=background;ctx.fillRect(0,0,1080,1920);
  ctx.strokeStyle='#d5a35b';ctx.lineWidth=4;ctx.strokeRect(45,45,990,1830);ctx.lineWidth=1;ctx.strokeRect(62,62,956,1796);
  for(let i=0;i<26;i++) star(ctx,96+(i*193)%882,i%2 ? 110+(i*101)%297 : 1030+(i*83)%380,5+i%13,template===0?'#a56522':'#f6d088');
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=ink;
  if(logo){
    const scale=Math.min(260/logo.naturalWidth,140/logo.naturalHeight);
    const w=logo.naturalWidth*scale, h=logo.naturalHeight*scale;
    ctx.drawImage(logo,(1080-w)/2,112,w,h);
  }else{
    ctx.font='44px Georgia';ctx.fillText(brand,540,188,810);
  }
  ctx.font='48px Georgia';ctx.fillText('Моё предсказание на 2027 год',540,333,870);
  if(template===3){ctx.font='36px Georgia';ctx.fillText('Золотое предсказание',540,414,850);}
  let size=78, wrapped;
  do {ctx.font='bold '+size+'px Georgia';wrapped=lines(ctx,prediction,820);if(wrapped.length*size*1.25<=590)break;size-=2;}while(size>38);
  const step=size*1.25;
  wrapped.forEach((line,i)=>ctx.fillText(line,540,747+(i-(wrapped.length-1)/2)*step));
  star(ctx,540,1126,24,template===0?'#966121':'#f4c77c');
  if(artwork){
    ctx.save();
    ctx.beginPath();ctx.rect(67,1070,946,525);ctx.clip();
    if(template===1){ctx.translate(1080,0);ctx.scale(-1,1);}
    const destination = template===2 ? [184,960,720,635] : [67,910,946,685];
    ctx.drawImage(artwork,...destination);
    ctx.restore();
    if(template===3){
      ctx.strokeStyle='#ffdd89';ctx.lineWidth=7;ctx.strokeRect(67,1069,946,525);
    }
  }else winter(ctx,75,1165,1.29,template);
  ctx.fillStyle=ink;ctx.font='39px Georgia';ctx.fillText('Счастье с натуральным составом',540,1692,890);
  if(url){ctx.font='28px system-ui';ctx.fillText(url.replace(/^https?:\/\//,''),540,1782,850);}
}
