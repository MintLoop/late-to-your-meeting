// Pixel interiors from Menta's apartment art direction. Draw only when the home changes.
const Apartment = (() => {
function draw(canvas,r,style,level=0) {
  if(style){
    const [wall,floor,bedding,accent]=style.colors;
    r={...r,colors:[wall,floor,r.colors[2],bedding,r.colors[4],accent,...r.colors.slice(6)],props:[]};
  }
  const c=canvas.getContext('2d'), [wall,floor,wood,quilt,rug,accent,night,sun]=r.colors;
  const ink='#28253f', white='#fff4da', snow='#e7edf9', gold='#ffce69', shade='#21183744', light='#fff6d555';
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)}
  function frame(x,y,w,h,color){rect(x-1,y-1,w+2,h+2,ink);rect(x,y,w,h,color)}
  function line(x,y,u,v,color,size=1){
    const n=Math.max(Math.abs(u-x),Math.abs(v-y),1);
    for(let i=0;i<=n;i++)rect(x+(u-x)*i/n,y+(v-y)*i/n,size,size,color);
  }
  function oval(x,y,w,h,color){
    for(let i=-h;i<=h;i++){const a=Math.round(w*Math.sqrt(1-(i/h)**2));rect(x-a,y+i,2*a+1,1,color)}
  }
  function gradient(y,h,a,b){const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g}
  rect(0,0,200,90,gradient(0,90,wall,wood));rect(0,0,200,4,wood);rect(0,4,200,2,shade);
  for(let i=0;i<200;i+=24)rect(i,6,1,80,'#ffffff10');
  rect(0,83,200,6,wood);rect(0,87,200,3,ink);
  rect(0,90,200,46,floor);
  const boards=r.floor==='boards',tatami=r.floor==='tatami';
  for(let y=90;y<136;y+=boards?7:16){
    rect(0,y,200,1,shade);
    for(let x=(y%2)*23-32;x<200;x+=boards?53:tatami?72:31){
      line(x,y,x+(x-100)/14,y+(boards?6:15),shade);
      if(boards)rect(x+9,y+3,13,1,light);
      if(r.floor==='marble')line(x+5,y+13,x+21,y+4,light);
    }
  }
  if(tatami)for(let y=92;y<136;y+=2)rect(0,y,200,1,'#fff7af33');
  // The skyline behind the glass, from low rooftops to a high panoramic view.
  const [x,y,w,h]={small:[75,17,62,48],wide:[43,12,113,58],tall:[67,8,81,72],panoramic:[4,5,192,78]}[r.window];
  frame(x-4,y-4,w+8,h+8,wood);
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
  rect(x,y,w,h,gradient(y,h*.78,night,sun));
  const horizon=y+Math.round(h*.6);
  oval(116,horizon-8,9,9,'#ffd78f');oval(116,horizon-8,7,7,white);
  for(let i=0;i<200;i++){
    const a=Math.round(11*Math.sin(i/17)+4*Math.cos(i/5));
    rect(i,horizon+Math.floor(a*.55),1,40,'#77799c');
    if(a<0)rect(i,horizon+Math.floor(a*.55),1,Math.ceil(-a/4),snow);
  }
  for(let j=0;j<2;j++)for(let i=0;i<202;i+=j?14:9){
    const roof=horizon+((i*31+7*j)%17)-5+9*j;
    rect(i,roof, j?13:8,48,j?'#394465':'#606486');rect(i,roof-1,j?13:8,2,snow);
    for(let dy=4;dy<35;dy+=5)for(let dx=1;dx<(j?12:7);dx+=4)rect(i+dx,roof+dy,2,2,(dy+i+dx)%3?light:gold);
  }
  for(const k of [-1,1])line(94,horizon-15,94+k*6,horizon+18,'#b84d47',2);
  rect(94,horizon-24,1,19,white);rect(91,horizon-8,8,4,ink);rect(92,horizon-7,6,2,gold);
  for(let i=0;i<135;i++)rect(i*73%199,(i*i*13+7*i)%83,1,1,white);
  for(let i=x;i<x+w;i+=33)line(i,y+h,i+28,y,'#fff8ec29',3);
  c.restore();
  for(let i=1;i<(w>100?4:2);i++)rect(x+Math.floor(w*i/(w>100?4:2)),y,3,h,wood);
  rect(x-5,y+h,10+w,3,ink);rect(x-5,y+h,10+w,1,white);
  for(const k of [x-5,x+w-4]){rect(k,y-3,9,h+6,rug);rect(k+2,y-3,2,h+6,shade);rect(k,y+h*.65,9,3,accent)}
  for(let i=0;i<30;i++)rect(67+i,90+i,54,1,'#ffdf922e');
  // A framed print, alarm clock, and bedside light.
  if(r.window!=='panoramic'){
    frame(164,22,24,28,wood);rect(166,24,20,24,white);rect(168,26,16,20,night);
    oval(178,32,4,4,sun);for(let i=0;i<16;i++)rect(168+i,37+Math.abs(i-6),1,Math.max(0,9-Math.abs(i-6)),snow);
    rect(10,18,2,29,wood);rect(12,18,25,2,wood);rect(34,19,1,8,ink);oval(34,32,7,7,accent);rect(28,31,13,3,gold);
  }
  for(let i=0;i<25;i++)rect(41-i,105+i,117+i*2,1,ink);
  for(let i=0;i<21;i++)rect(43-i,107+i,113+i*2,1,rug);
  for(let i=0;i<2;i++)rect(45-15*i,109+i*16,109+30*i,1,accent);
  for(let i=43;i<155;i+=8)rect(i,116,3,3,light);
  const low=r.bed==='futon'||tatami, queen=['double','canopy'].includes(r.bed),bw=queen?84:63,by=low?94:80;
  rect(4,106,bw+12,6,shade);
  if(!low){frame(5,by-18,bw,31,wood);rect(9,by-14,bw-8,14,quilt);frame(9,95,bw,12,wood);rect(10,102,bw-2,3,shade)}
  frame(6,by,bw,low?12:20,white);
  for(let i=0;i<(queen?2:1);i++){frame(10+36*i,by-4,queen?30:33,8,white);rect(12+36*i,by+1,25,2,'#dbc8bf')}
  frame(8,by+4,bw+3,low?9:17,quilt);rect(8,by+5,bw+3,2,light);rect(8,by+10,bw+3,3,shade);
  rect(bw-6,by+4,6,low?9:17,accent);rect(bw-5,by+4,1,low?9:17,light);
  if(r.bed==='canopy'){
    for(const i of [4,91]){rect(i,33,3,76,wood);rect(i,32,3,4,gold);for(let j=0;j<50;j++)rect(i+(i===4?1:-1)*Math.floor(j/8),37+j,4,'#fff0dbaf')}
    frame(3,35,92,3,wood);rect(4,36,90,1,accent);
  }
  const top=tatami?101:91;
  for(const i of [104,143])frame(i,top+2,4,109-top,wood);
  frame(100,top,51,4,wood);rect(100,top,51,1,white);
  frame(127,top-10,20,9,ink);c.fillStyle='#ff917a';c.font='bold 7px monospace';c.fillText('8:59',128,top-3);
  function cat(x,y){
    oval(x,y,12,3,shade);oval(x,y-3,9,5,'#e69b56');rect(x-9,y-12,3,6,ink);rect(x-2,y-12,3,6,ink);
    rect(x-9,y-10,10,8,'#ffbb65');rect(x-8,y-7,2,1,ink);rect(x-3,y-7,2,1,ink);rect(x-6,y-5,3,2,white);
    line(x+5,y-2,x+13,y-8,'#e69b56',2);rect(x+12,y-10,3,3,white);
  }
  for(const prop of r.props)switch(prop){
    case 'cat':cat(88,121);break;
    case 'heater':frame(161,78,27,27,'#ddd1b8');rect(164,83,21,16,ink);for(let i=166;i<185;i+=4)rect(i,85,2,12,'#ff7439');rect(180,80,4,2,accent);break;
    case 'ramen':case 'coffee':
      rect(109,top-8,10,8,white);rect(109,top-8,10,2,prop==='ramen'?gold:wood);rect(109,top-4,10,2,accent);
      if(prop==='ramen'){line(115,top-8,121,top-16,wood);line(117,top-8,124,top-15,wood)}else{rect(119,top-6,3,5,white);rect(119,top-5,2,3,wood)}
      for(let i=0;i<7;i++)rect(112+Math.round(Math.sin(i)),top-10-i,1,1,light);break;
    case 'lamp':rect(174,69,2,30,ink);rect(167,99,16,3,ink);for(let i=0;i<13;i++)rect(169-(i>>1),57+i,12+2*(i>>1),1,gold);break;
    case 'books':for(let i=0;i<5;i++){frame(80+i%2*2,97-4*i,15,3,i%2?accent:rug);rect(81,98-4*i,13,1,white)}break;
    case 'plant':case 'bonsai':
      frame(166,87,15,12,wood);rect(164,87,19,3,accent);line(173,87,171,66,ink,3);
      for(const [dx,dy] of [[0,0],[-8,7],[8,12]]){oval(172+dx,65+dy,9,5,'#28574b');oval(171+dx,63+dy,7,3,'#74a779')}break;
    case 'fish':frame(72,84,26,17,'#68afbf');rect(73,85,24,2,snow);oval(84,94,4,2,'#ff812f');rect(88,92,2,4,gold);rect(79,89,2,2,white);break;
    case 'laptop':frame(93,top-15,15,13,ink);rect(94,top-14,13,10,'#86b9ca');rect(94,top-1,17,2,snow);break;
    case 'record':frame(147,108,28,15,wood);oval(157,115,8,5,ink);oval(157,115,2,2,accent);line(171,110,163,116,white);break;
    case 'guitar':oval(109,102,7,9,accent);oval(111,94,5,6,accent);line(110,96,118,68,wood,3);oval(110,99,3,3,ink);break;
    case 'chandelier':rect(99,0,2,19,ink);for(let i=-2;i<=2;i++){const yy=31-Math.abs(i)*4;line(100,19,100+i*9,yy,accent,2);oval(100+i*9,yy,3,4,gold);rect(99+i*9,yy-2,3,4,white)}break;
    case 'telescope':for(const k of [-1,1])line(171,71,171+k*11,102,ink,2);line(159,74,183,57,ink,7);line(161,73,185,56,snow,4);line(181,56,188,64,accent,3);break;
  }
  // Interior themes keep the purchased room's window, flooring and footprint.
  if(!style)return;
  function screen(x,y,w,color){
    frame(x,y,w,13,ink);rect(x+1,y+1,w-2,11,color);
    rect(x+3,y+3,w-7,1,white);rect(x+3,y+6,w-10,1,light);rect(x+3,y+9,w-6,1,light);
    rect(x+Math.floor(w/2),y+13,2,4,ink);rect(x+Math.floor(w/2)-4,y+16,10,1,ink);
  }
  if(style.name==='Cat Landlord'){
    for(const i of [0,1,2]){
      const y=96-23*i;frame(168,y-22,5,24,'#d6a674');
      for(let k=2;k<20;k+=4)rect(168,y-k,5,1,shade);
      frame(154,y-3,33,4,accent);
    }
    frame(154,22,33,24,wood);oval(170,36,10,9,ink);cat(171,43);
    cat(167,69);cat(179,92);
    for(let i=0;i<=level;i++)cat([36,116,53,132,24,80][i],[by,top,124,120,112,75][i]);
    frame(20,118,16,5,accent);rect(22,117,12,2,'#75402b');
  }else if(style.name==='Corporate Nightmare'){
    // The bed has become a boardroom. Every move adds another monitor.
    for(let j=0;j<4;j++){
      frame(9+j*19,by-14,14,15,'#293441');rect(15+j*19,by,3,8,ink);
      frame(10+j*19,by+14,13,12,'#374954');
    }
    frame(5,by-1,83,14,wood);rect(5,by-1,83,2,accent);
    for(let j=0;j<4;j++){rect(11+j*19,by+3,11,6,white);rect(12+j*19,by+5,8,1,ink)}
    frame(143,68,54,4,'#8494a0');rect(149,73,3,32,ink);rect(190,73,3,32,ink);
    screen(149,51,21,accent);
    for(let j=0;j<=level;j++)screen(8+26*(j%3),16+24*Math.floor(j/3),21,j%2?'#287c80':accent);
    frame(95,113,41,11,white);rect(96,114,39,2,accent);
    for(let j=0;j<4;j++)rect(100,117+j*2,28-j*3,1,ink);
  }else if(style.name==='Showa Nostalgia'){
    frame(153,61,37,29,wood);frame(156,64,24,21,'#608682');
    for(let j=0;j<9;j++)rect(157,65+2*j,22,1,light);
    for(const dx of [-11,11])line(171,60,171+dx,49,ink);
    rect(184,66,3,3,accent);rect(184,72,3,3,gold);
    for(let j=0;j<18;j++)rect(82-(j>>1),103+j,45+(j>>1)*2,1,j%5?quilt:gold);
    frame(80,100,50,5,wood);oval(105,98,5,2,'#ef8937');
  }else if(style.name==='Tokyo Minimalist'){
    frame(152,58,42,2,wood);rect(158,46,3,12,white);rect(161,48,4,10,accent);
    oval(183,53,5,5,white);line(183,50,178,37,ink);oval(177,39,4,2,'#507b54');
    rect(101,top-11,48,11,wall);rect(125,top-5,7,5,white);
  }else if(style.name==='Gamer Cave'){
    rect(0,4,200,2,accent);rect(0,87,200,2,'#ef50ea');
    frame(94,top,94,3,ink);
    for(let i=0;i<3;i++)screen(96+29*i,top-17,27,['#882fc7','#0c8e8d','#345adf'][i]);
    frame(124,top-5,21,24,ink);rect(126,top-3,17,19,quilt);rect(130,top+1,9,4,accent);
    rect(133,top+19,3,6,ink);rect(126,top+25,17,3,ink);
  }else{
    for(const x of [11,181]){
      frame(x,8,8,79,gold);rect(x+1,8,2,78,white);
      for(const y of [8,82])frame(x-3,y,14,5,accent);
    }
    frame(68,112,62,9,gold);rect(70,113,58,3,white);
    for(let i=0;i<7;i++){const x=75+i*8;line(x,121,x,129,accent);oval(x,126,2,2,white)}
    for(let i=0;i<5;i++){line(100,0,80+10*i,13+i%2*6,gold);oval(80+10*i,13+i%2*6,4,4,gold);rect(79+10*i,11+i%2*6,2,4,white)}
  }
}
return {draw};
})();
