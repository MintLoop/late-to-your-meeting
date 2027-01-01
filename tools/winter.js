// Compile Menta's pipe-delimited design sheets into native game assets.
// Run from the repo root, then check the candidates before adoption.
const fs=require('node:fs'),{far,lum}=require('./theme_rules');
const sheet=id=>fs.readFileSync('tickets/winter/WIN-00'+id+'.txt','utf8').trim().split(/\r?\n/).map(row=>row.split('|').map(s=>s.trim()));
const write=(file,o)=>fs.writeFileSync(file+'.json',JSON.stringify(o,null,1)+'\n');
const hex=s=>'#'+s.replace(/^#/,'');
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
const ink='#15162e',white='#fff7ea',contrast=c=>lum(c)>.28?ink:white;
const pop=(a,b,n=65)=>far(a,b)>n?b:contrast(a);
const tier=i=>['low','medium','high','extra'][Math.floor(i/3)];
function clothing(){
 const rows=sheet(2);
 ['Hostile Takeover','Airport Security','Midnight Jazz'].forEach((name,k)=>{
  const skins=rows.slice(k*12,k*12+12).map(([name,line,shape,pattern,a,b,c,charm],i)=>{
   const shoe=hex(a),trousers=pop(shoe,hex(b)),accent=pop(shoe,hex(c)),stripe=pop(trousers,hex(c)),glove=mix(shoe,ink,.28);
   const colors={shoe,sole:contrast(shoe),accent,trousers,stripe,glove,cuff:contrast(glove),bag:trousers,trim:stripe,buckle:contrast(trousers)};
   const pitch={boot:225,slipper:335,sneaker:490,loafer:680,oxford:970,geta:1430}[shape];
   const sound={step:{pitch:Math.round(pitch*(1+.09*k)),length:i>=3&&i<6?.05+.06*k:.05+.024*(i%6),volume:.36,ring:1+k},ice:{pitch:3400+100*i,length:.08,volume:.4,ring:5},
    extra:i<6?null:{from:280+170*(i-6),to:500+380*k+55*i,wave:['triangle','sine','square'][k],length:.06,volume:.035,every:3}};
   return {name,line,shape,pattern,shine:30+6*i,colors,sound,tier:tier(i),charm:i>=6?charm:null};
  });
  write('skins/candidates/SKN-0'+(33+k),{name,kind:'variety',skins});
 });
}
function bags(){
 const rows=sheet(3);
 ['Cabin Baggage','Boardroom to Bebop'].forEach((name,k)=>{
  const bags=rows.slice(k*12,k*12+12).map(([name,line,shape,a,b,c,charm],i)=>{
   // Keep matching outfit names distinct in goals and avoid a prior Encore bag.
   name=({'Encore':'Rainy Encore','Queue Jumper':'Queue Jump Kit','Golden Parachute':'Bailout Case','Gate Agent':'Gate Desk Duffel','Metal Detector':'Scanner Tote','Blue Note':'Blue Hour'})[name]||name;
   const bag=hex(a);
   return {name,line,shape,colors:{bag,trim:pop(bag,hex(b),35),buckle:pop(bag,hex(c),60)},tier:tier(i),charm:i>=6?charm:null};
  });
  write('skins/candidates/BAG-0'+(23+k),{name,kind:'bags',bags});
 });
}
function interiors(rows){
 const styles=rows.map(([name,line,a,b,c,d,feature],i)=>({name,line,colors:[a,b,c,d].map(hex),feature}));
 write('interiors',styles);
}
function obstacle([name,line,a,b,c,kind],i){
 const [main,trim,accent]=[a,b,c].map(hex),boxes=[];
 function box(x,y,z,w,h,d,color=main,glow=false){boxes.push({at:[x,y,z],size:[w,h,d],color,glow})}
 function wheels(){for(const x of [-.28,.28])for(const z of [-.2,.2])box(x,.07,z,.11,.14,.12,ink)}
 switch(i){
 case 0:
  wheels();box(0,.15,0,.68,.08,.48,trim);box(0,.34,0,.12,.38,.12,accent);
  box(0,.52,0,.68,.14,.58);box(0,.87,-.25,.66,.64,.12);box(0,1.08,-.18,.52,.09,.04,trim);
  for(const x of [-.32,.32])box(x,.7,0,.08,.09,.47,trim);break;
 case 1:
  wheels();box(0,.56,0,.8,.9,.65);box(0,1,0,.88,.12,.73,trim);box(0,1.11,0,.78,.12,.69);
  box(.22,1.06,.36,.22,.08,.06,accent,true);
  for(let j=0;j<3;j++)box(0,.3+j*.2,.34,.59,.045,.04,trim);
  box(-.44,.87,0,.33,.04,.54,trim);box(-.46,.91,0,.21,.06,.43,white);break;
 case 2:
  box(0,.15,0,.75,.29,.75);box(0,.16,0,.79,.1,.79,trim);box(0,.31,0,.59,.08,.59,accent);
  box(-.12,.41,0,.1,.15,.1,'#ed3939');box(0,.49,0,.36,.08,.1,'#ed3939');break;
 case 3:
  for(const x of [-.11,.11]){box(x,.32,-.14,.16,.64,.18);box(x,.07,-.07,.19,.14,.35,ink)}
  box(0,.76,.03,.48,.34,.56);box(0,.76,.38,.32,.29,.28,trim);box(0,.86,.39,.35,.16,.3,ink);
  box(0,.6,.3,.07,.27,.06,accent);box(.31,.52,.13,.14,.3,.45,'#985128');break;
 case 4:
  for(const x of [-.32,0,.32]){
   const z=x===0?.14:-.08;box(x,.1,z,.09,.2,.09,'#fc9346');box(x,.26,z,.27,.23,.36);
   box(x,.44,z+.09,.18,.21,.2,trim);box(x,.45,z+.2,.09,.055,.1,'#fc9346');box(x,.5,z+.19,.12,.03,.02,ink);
   box(x,.28,z+.18,.08,.12,.03,x===0?'#f53545':accent);
  }break;
 case 5:
  wheels();box(0,.18,0,.88,.1,.55);for(const x of [-.4,.4])box(x,.91,0,.06,1.45,.06,accent);
  box(0,1.63,0,.85,.07,.08,accent);[trim,main,accent].forEach((color,j)=>box(0,.42+j*.34,0,.74-j*.08,.32,.48,color));
  box(0,.74,.25,.08,1.03,.04,ink);break;
 case 6:
  box(0,.1,0,.46,.2,.46,ink);box(0,.87,0,.29,1.5,.29);
  for(const k of [-1,1]){box(.3*k,1.12,0,.36,.12,.12,trim);box(.47*k,1.36,0,.11,.57,.13,accent);box(.075*k,1.48,.15,.04,.08,.03,ink)}
  box(0,1.34,.15,.13,.035,.03,white);box(0,1.67,0,.25,.13,.27,trim);break;
 case 7:
  box(0,.36,0,.94,.72,.2);box(0,.64,.1,.96,.16,.05,trim);
  for(const k of [-1,1])for(let j=0;j<4;j++)box(k*(.38-.1*j),.56-.05*j,.12,.12,.07,.05,accent);
  box(0,.36,.15,.22,.2,.06,'#c03735');box(0,.36,.19,.12,.06,.03,white);break;
 }
 return {name,line,kind,boxes};
}
function place([name,line,a,b,c,d,signs],i){
 const [mid,low,wall,accent]=[a,b,c,d].map(hex);
 const theme={skyTop:mix(mid,ink,.55),skyMid:mid,skyLow:low,fog:low,fogNear:18,fogFar:95,
 light:'#e5eaff',ground:wall,lightPower:.83,sun:low,sunPower:.23,road:'#525469',pavement:'#9197a5',snow:'#f3f6fc',ice:'#15213b',
 shine:[accent,white,low],walls:[wall,mix(wall,ink,.35),mix(wall,white,.3),mix(wall,accent,.35)],windows:mix(accent,white,.44),lit:.72,snowfall:i===2?2:1,office:wall};
 const shops=signs.split(',').map((sign,j)=>{
  const board=[ink,accent,wall][j];
  return {sign:sign.trim(),board,text:contrast(board),wall:theme.walls[j],awning:accent,window:theme.windows,goods:[white,accent,wall],floors:[1,3,2,1,2,4][i]};
 });
 // Pixel signs face players on both sides of the street.
 const icons=[['...#...','...#...','..###..','#######','...#...','..###..'],
 ['##.....','..#..#.','...##..','....#.#','.....##','....###'],
 ['..##..','.#..#.','##..##','..##..','.#..#.','..##..'],
 ['...#...','..##...','.###.#.','...#...','#######','.#####.'],
 ['..####','..#..#','..#..#','..#.##','###.##','###...'],
 ['######','#....#','#.##.#','#....#','######','..##..']][i];
 const cube=(x,y,z,w,h,l,color,glow=false)=>({at:[x,y,z],size:[w,h,l],color,glow});
 function icon(x,y,size){
  const boxes=[];
  icons.forEach((row,j)=>[...row].forEach((v,k)=>{if(v==='#')boxes.push(cube(x+size*(k-3),y-j*size,0,size,size,.1,accent,true))}));
  return boxes;
 }
 const props=[
  {name:'Hanging emblem',first:6,every:22,boxes:[cube(0,4.23,-.15,2.28,1.96,.16,ink),...icon(0,4.88,.26)]},
  {name:'Platform lamps',first:2,every:8,boxes:[cube(1.97,.65,0,.15,1.3,.15,wall),cube(1.97,.1,0,.4,.2,.4,ink),cube(1.97,1.5,0,.29,.54,.29,accent,true),cube(1.97,1.81,0,.33,.09,.33,white)]},
  {name:'Projecting sign',first:3,every:11,boxes:[cube(-1.9,2,0,.44,1.86,.32,ink),...[0,1,2].map(j=>cube(-1.9,1.48+j*.51,.18,.31,.36,.08,j===1?white:accent,true))]},
 ];
 const feature=[];
 const add=(x,y,z,w,h,l,color,glow)=>feature.push(cube(x+8.5,y,z,w,h,l,color,glow));
 if(i===0){
  add(0,3,0,1.1,1,6,white);add(0,3,-.3,6.5,.22,1,wall);add(0,3.8,-2.6,.3,1.3,.8,accent);
  add(0,3.22,2.97,.85,.33,.12,ink);for(const k of [-1,1])add(2.9*k,3.14,-.3,.35,.25,.4,accent,true);
 }else if(i===1){
  add(0,2,0,.3,4,.3,wall);add(0,3,0,2.8,2.3,.4,ink);
  for(let j=0;j<8;j++){const h=.45+(7-j)*.15;add(-1.1+j*.31,2+h/2,.23,.21,h,.07,j%3?accent:'#65f7ba',true)}
 }else if(i===2){
  add(0,1.65,0,.4,3.3,.4,'#603948');
  for(let j=0;j<7;j++)add(Math.sin(j*4)*1.1,3.7+Math.sin(j),Math.cos(j*3)*1.1,1.74,1.5,1.62,j%2?accent:'#f7d5e9');
 }else if(i===3){
  add(0,.45,0,2.2,.82,4.8,wall);add(0,.9,0,2.28,.19,4.9,white);add(0,1.5,-.6,1.65,1.2,1.7,white);
  add(0,1.63,.28,1.44,.53,.12,ink);add(0,2.72,-.6,.12,1.42,.12,accent);add(0,3.51,-.6,.23,.23,.23,accent,true);
 }else if(i===4){
  for(const k of [-1,1]){add(.78*k,1.55,0,.27,3,.25,accent,true);add(.78*k-.4,.43,0,1,.78,.35,accent,true)}
  add(0,3,0,1.8,.34,.3,accent,true);
 }else{
  add(0,1,0,2.6,.18,1.6,white);add(0,1.38,0,.24,.76,.24,ink);add(0,1.83,0,1.6,.93,.22,ink);add(0,1.83,.14,1.44,.8,.08,'#a6dfdb',true);
  for(const k of [-1,1])add(1.1*k,.48,0,.15,.96,1.4,wall);
 }
 props.push({name:['Jet','Stock chart','Sakura','Trawler','Eighth notes','Workstation'][i],every:18,first:10,boxes:feature});
 const landmark=icon(-9,28,3).map(({at,size,color})=>({at,size,color}));
 return {name,line,theme,keep:{trees:i===2,poles:i===3,fence:i===0},near:{height:i===1?[12,24]:[4,8],width:[5,9]},across:{height:[7,16],width:[8,14]},shops,props,landmark};
}
const batch=sheet(1);
interiors(batch.slice(0,6));
batch.slice(6,12).forEach((row,i)=>write('places/candidates/PLC-0'+(74+i),place(row,i)));
write('obstacles/candidates/OBS-014',{name:'Office on the Loose',obstacles:batch.slice(12).map(obstacle)});
if(fs.existsSync('tickets/winter/WIN-002.txt'))clothing();
if(fs.existsSync('tickets/winter/WIN-003.txt'))bags();
