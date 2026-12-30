const fs=require("fs"),{Sim,PRESETS}=require("../v1/sim_v1.js");
const G=JSON.parse(fs.readFileSync(__dirname+'/../v1/golden.json'));let bad=0,n=0,mx=0;
for(const c of G.cases){const m=new Sim(PRESETS[c.preset]);let i=0;for(const[k,d,s]of c.inputs)for(let j=0;j<k&&!m.done;j++){m.update(d,s);if(m.tick%30===0||m.done){const e=c.trace[i++],g=[m.tick,m.state,m.x,m.s,m.speed,m.sp,m.hp];n++;e.forEach((v,q)=>{if(typeof v==='string'?v!==g[q]:Math.abs(v-g[q])>1e-4)bad++;else if(typeof v!=='string')mx=Math.max(mx,Math.abs(v-g[q]))})}}
if(m.state!==c.final||i!==c.trace.length)bad++}console.log('cases',G.cases.length,'points',n,'mismatches',bad,'max err',mx);process.exit(bad?1:0)
