// ---- Movement rules: a direct port of ref_sim.py. Checked against golden.json. ----
const T={hz:60,clock_ticks:1800,half_width:1.5,block_end:80,ice_s0:62,ice_s1:70,ice_x0:-1.5,ice_x1:.6,slush_x0:.6,slush_speed:1.6,
 door_s0:66,door_s1:68,hold_ticks:11,step_ticks:25,step_speed:1.15,step_accel:8,walk_start:1,walk_accel:.9,hurry_speed:3,brisk_speed:1.9,
 stop_dry:4,stop_ice:1,turn_slow:200,turn_fast:70,sp_max:100,sp_drain:4.5,sp_regen:10,slip_speed:1.5,skid_ignore:9,skid_open:27,skid_close:51,
 skid_decel:.4,skid_steer:.5,recover_keep:.65,stumble_ticks:12,grip_ticks:36,fall_ticks:190,fall_decel_ice:.5,fall_decel_dry:3,hp_max:100,fall_hp:30,bank_keep:.5};
const PRESETS={long:{},short:{clock_ticks:1120,block_end:46,ice_s0:28,ice_s1:36,door_s0:32,door_s1:34}};
const toward=(v,to,d)=>v<to?Math.min(v+d,to):Math.max(v-d,to);
class Sim{
 constructor(p){const t=this.t={...T,...p};this.x=this.s=this.vx=this.vs=this.heading=0;this.state='MOVE';this.st=this.tick=0;
  this.hold=this.step=this.grip=this.falls=this.skids=this.recovers=0;this.prev=false;this.sp=t.sp_max;this.hp=t.hp_max;this.maxS=0;this.why=''}
 get ice(){const t=this.t;return t.ice_s0<=this.s&&this.s<=t.ice_s1&&t.ice_x0<=this.x&&this.x<=t.ice_x1}
 get slush(){const t=this.t;return t.ice_s0<=this.s&&this.s<=t.ice_s1&&this.x>t.slush_x0}
 get speed(){return Math.hypot(this.vx,this.vs)}
 get done(){return this.state==='WIN'||this.state==='LATE'||this.state==='SICK'}
 go(s){this.state=s;this.st=0}
 scaleTo(v){const c=this.speed,k=c>1e-9?v/c:0;this.vx*=k;this.vs*=k}
 fall(why){this.why=why;this.falls++;this.hp=Math.max(this.hp-this.t.fall_hp,0);this.go(this.hp===0?'SICK':'FALL')}
 update(down,steer=0){
  if(this.done)return;const t=this.t,dt=1/t.hz,pressed=down&&!this.prev;this.prev=down;this.tick++;this.st++;this.hold=down?this.hold+1:0;
  let v=this.speed,ice=this.ice,hurried=false;
  if(this.state==='MOVE'){
   if(pressed&&this.step===0)this.step=t.step_ticks;
   if(down){const k=Math.min(v/t.hurry_speed,1);this.heading+=(t.turn_slow+(t.turn_fast-t.turn_slow)*k)*Math.PI/180*steer*dt}
   if(down&&this.hold>t.hold_ticks){this.step=0;let cap=this.sp>0?t.hurry_speed:t.brisk_speed;if(this.slush)cap=t.slush_speed;
    v=toward(Math.max(v,t.walk_start),cap,(v<cap?t.walk_accel:t.stop_dry)*dt);hurried=v>t.brisk_speed}
   else if(this.step>0){this.step--;v=toward(v,t.step_speed,(v<t.step_speed?t.step_accel:ice?t.stop_ice:t.stop_dry)*dt)}
   else v=toward(v,0,(ice?t.stop_ice:t.stop_dry)*dt);
   this.vx=v*Math.sin(this.heading);this.vs=v*Math.cos(this.heading);this.grip=Math.max(this.grip-1,0);
   if(ice&&v>t.slip_speed&&this.grip===0){this.skids++;this.step=0;this.go('SKID')}
  }else if(this.state==='SKID'){
   this.scaleTo(Math.max(v-t.skid_decel*dt,0));if(down)this.vx+=t.skid_steer*steer*dt;
   if(pressed&&this.st>t.skid_ignore){
    if(this.st>=t.skid_open&&this.st<=t.skid_close){this.scaleTo(this.speed*t.recover_keep);this.recovers++;this.grip=t.grip_ticks;this.go('STUMBLE')}
    else this.fall(this.st<t.skid_open?'Tapped too soon.':'Tapped too late.')
   }else if(this.st>t.skid_close)this.fall(down?'Never let go.':'Never tapped.')
  }else if(this.state==='STUMBLE'){if(this.st>=t.stumble_ticks){this.hold=0;this.go('MOVE')}}
  else if(this.state==='FALL'){this.scaleTo(Math.max(v-(ice?t.fall_decel_ice:t.fall_decel_dry)*dt,0));if(this.st>=t.fall_ticks){this.vx=this.vs=0;this.hold=0;this.go('MOVE')}}
  if(this.state!=='SICK'){if(hurried)this.sp=Math.max(this.sp-t.sp_drain*dt,0);
   else if(this.speed<=t.brisk_speed&&!(down&&this.state==='MOVE'))this.sp=Math.min(this.sp+t.sp_regen*dt,t.sp_max)}
  this.x+=this.vx*dt;this.s+=this.vs*dt;this.maxS=Math.max(this.maxS,this.s);const w=t.half_width;
  if(this.x<-w&&t.door_s0<=this.s&&this.s<=t.door_s1){this.go('WIN');return}
  if(Math.abs(this.x)>w){this.x=Math.sign(this.x)*w;this.vx=0;if(this.state==='SKID'){this.scaleTo(this.speed*t.bank_keep);this.go('STUMBLE')}}
  if(this.s<0||this.s>t.block_end){this.s=Math.min(Math.max(this.s,0),t.block_end);this.vs=0}
  if(this.state!=='SICK'&&this.tick>=t.clock_ticks)this.go('LATE')
 }
}
if(typeof module!=="undefined")module.exports={T,PRESETS,Sim};
