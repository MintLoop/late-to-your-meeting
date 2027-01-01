const test = require('node:test'), assert = require('node:assert/strict');
const { Save, PaySlip, wealth, MODE_CONFIG } = require('../modes.js');
const W = require('../wardrobe.js'), rooms = require('../apartments.json');
function store(start) {
  let value=JSON.stringify(start);
  return { getItem:()=>value, setItem:(_,v)=>value=v };
}
test('Wallet bonuses add up, reset dirty streaks and settle once without changing scores',()=>{
  const save=new Save(store()), slip=new PaySlip(), before={...save.data.best};
  assert.equal(slip.track(['perfect','close']),250);
  assert.equal(slip.track(['corner']),200);
  assert.equal(slip.track(['corner']),200);
  assert.equal(slip.track(['corner']),700);
  for(const event of ['fall','bonk','skid','bump']){
    slip.track([event]);
    assert.equal(slip.track(['corner']),0);
    assert.equal(slip.track(['corner']),200);
  }
  slip.finishLeg(true,0,true,false);
  slip.finishLeg(false,0,false,false);
  slip.finishLeg(true,1,true,true);
  assert.equal(slip.settle(save,true,true),9400);
  assert.equal(slip.settle(save,true,true),0);
  assert.equal(save.data.lifetime,9400);
  assert.deepEqual(save.data.best,before);
});
test('Titles use earned yen and persist after spending. Old balances exclude the starting grant',()=>{
  const local=store({yen:MODE_CONFIG.first_pay+9000}),s=new Save(local);
  assert.equal(s.data.lifetime,9000);
  s.earn(1000);
  assert.equal(wealth(s.data.lifetime).title,'Salaried Employee');
  s.buy('sample',5000);
  assert.equal(new Save(local).data.lifetime,10000);
  assert.equal(wealth(1e10).progress,1);
  assert.equal(new Save(store({yen:10})).data.lifetime,0);
});
test('Apartment upgrades are sequential, affordable and permanent. Moving back is free',()=>{
  const local=store(),s=new Save(local);
  assert.deepEqual(rooms.map(r=>r.price),[0,15000,60000,200000,650000,2000000]);
  assert.equal(s.moveIn(rooms,1),false);
  s.earn(4000000);
  assert.equal(s.moveIn(rooms,2),false);
  assert.equal(s.moveIn(rooms,-1),false);
  for(let i=1;i<rooms.length;i++){
    const before=s.data.yen;
    assert.ok(s.moveIn(rooms,i));
    assert.equal(s.data.yen,before-rooms[i].price);
    assert.equal(new Save(local).data.residence,i);
  }
  const before=s.data.yen;
  assert.ok(s.moveIn(rooms,0));assert.ok(s.moveIn(rooms,5));
  assert.equal(s.data.yen,before);
  assert.equal(s.data.lifetime,4000000);
});
test('Daily shop freezes six unowned offers, applies discounts and rotates at UTC rollover',()=>{
  const local=store(),s=new Save(local),day='2026-12-31';
  s.earn(1e10);
  const offers=W.offers(s,day);
  assert.equal(new Set(offers.map(o=>o.entry.id)).size,6);
  assert.equal(offers.filter(o=>o.entry.luxury).length,1);
  assert.equal(offers.filter(o=>['high','extra'].includes(o.entry.item.tier)).length,2);
  for(const o of offers){
    assert.ok(!o.entry.signature&&o.off>=15&&o.off<=50);
    assert.equal(o.price,Math.round(o.entry.price*(100-o.off)/100));
  }
  const {entry,price}=offers[0];
  s.buy(entry.id,price);
  assert.deepEqual(W.offers(new Save(local),day),offers.slice(1));
  const tomorrow=W.offers(s,'2027-01-01');
  assert.equal(tomorrow.length,6);
  assert.ok(tomorrow.every(o=>o.entry!==entry));
  s.data.owned=[...W.BAGS,...W.OUTFITS].map(e=>e.id);
  assert.deepEqual(W.offers(s,'2027-01-02'),[]);
});
test('Briefcase shortcut has twelve distinct panels and each item can be worn',()=>{
  const cases=W.BAGS.filter(e=>e.item?.set==='BAG-022');
  assert.equal(cases.length,12);
  assert.equal(new Set(cases.map(e=>e.item.detail)).size,12);
  for(const e of cases){
    assert.equal(e.item.shape,'briefcase');
    assert.ok(e.item.detail);
    assert.equal(W.worn('bag',e.id,{owned:[e.id]}),e);
  }
});
test('Secret outfits are earned only, including for existing saves',()=>{
 const s=new Save(store()), d=s.data;
 const [miss,ice,home,fly,collector,ceo,late]=W.SECRETS;
 for(const e of W.SECRETS){
   assert.equal(W.open(e,d),false);
   assert.equal(s.buy(e.id,1),false);
   assert.equal(s.buyAll([e.id],1),false);
   assert.equal(W.worn('outfit',e.id,d),W.OUTFITS[0]);
   assert.ok(!e.price);
 }
 const m={state:'LATE',day:{side:1,door_s0:9,door_s1:11},x:2.17,s:10,vx:3,c:{door_depth:.7,half_width:1.5}};
 s.miss('arcade',m);
 s.miss('weekend',m,true);
 assert.equal(W.open(late,d),false);
 s.miss('errand',m);
 assert.ok(W.open(late,d));assert.equal(d.missed,undefined);
 for(let i=0;i<19;i++)s.miss('weekend',m);
 assert.equal(W.open(miss,d),false);
 s.miss('classic',m);
 assert.ok(W.open(miss,d));
 Object.assign(d,{perfects:100,home:5,hemibrainWins:3,lifetime:1e9});
 for(const e of [ice,home,fly,ceo])assert.equal(W.worn('outfit',e.id,d),e);
 const groups=Object.values(Object.groupBy(W.OUTFITS.filter(e=>e.price&&!e.luxury),e=>e.item.set));
 d.owned=groups.slice(0,9).flat().map(e=>e.id);assert.equal(W.open(collector,d),false);
 d.owned.push(...groups[9].map(e=>e.id));assert.ok(W.open(collector,d));
 assert.equal(W.news({},d).filter(e=>e.secret).length,7);
});
test('Unranked sprints have achievable targets and stay out of the ranked errand list',()=>{
  const {TINY,course}=require('../modes'),{Sim}=require('../sim'),{Bot,random}=require('./bots');
  for(const e of TINY){
    assert.ok(!require('../errands').some(r=>r.id===e.id));
    const m=new Sim(course(e)),bot=new Bot('skilled',random(1));
    while(!m.done){const leg=m.leg;m.update(bot.act(m));if(leg!==m.leg)bot.errors={}}
    assert.equal(m.state,'WIN');assert.ok(m.tick/60<=e.routes.A.medals[0]);
  }
});
