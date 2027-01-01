const {tidy}=require('../replay');
const test=require('node:test'),assert=require('node:assert/strict');
const {slopDaily,TINY,Save,course}=require('../modes');
const {Sim}=require('../sim'),{Bot,random}=require('./bots');
const day=86400000;
test('four UTC lineups cover all twelve courses, each target is reachable',()=>{
  const ids=new Set();
  for(let n=0;n<4;n++){
    const {maps}=slopDaily(n*day);
    assert.equal(maps.length,3);
    for(const e of maps){
      ids.add(e.id);
      const m=new Sim(course(e)),bot=new Bot('skilled',random(1));
      while(!m.done){
        const leg=m.leg;
        m.update(tidy(bot.act(m)));
        if(leg!==m.leg)bot.errors={};
      }
      assert.equal(m.state,'WIN',e.name);
      assert.ok(m.tick/60<=e.routes.A.medals[0],e.name);
    }
  }
  assert.equal(ids.size,TINY.length);
});
test('finish, improvement and sweep pay once across reloads and UTC resets',()=>{
  let data;
  const store={getItem:()=>data,setItem:(_,v)=>data=v};
  let save=new Save(store);
  const initial=save.data.yen, [a,b,c]=slopDaily(0).maps;
  assert.equal(save.slopResult(a.id,null,0,0),0);
  assert.equal(save.slopResult('fake',1,0,0),0);
  assert.equal(save.slopResult(a.id,7,0,0),300);
  save=new Save(store);
  assert.equal(save.slopResult(a.id,7,0,0),0);
  assert.equal(save.slopResult(b.id,5,0,0),500);
  assert.equal(save.slopResult(c.id,5,0,0),1100);
  assert.equal(save.slopResult(a.id,5,0,0),200);
  assert.equal(save.slopResult(a.id,4,0,0),0);
  assert.equal(save.data.yen-initial,2100);
  assert.equal(save.data.lifetime,2100);
  assert.equal(save.slopResult(a.id,5,0,day),0);
  assert.equal(save.slopResult(a.id,5,4,4*day),500);
  assert.equal(save.slopResult(a.id,5,0,0),0);
});
