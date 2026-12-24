import { test } from "node:test";
import assert from "node:assert/strict";
import { effectStyle, particlePlan } from "./table-effects.js";

const from={x:-2,z:2}, to={x:0,z:0};
function sample(plan,ms) {
  const result=[];
  plan.emit(ms,(shape,color,x,y,z,size,angle,alpha)=>{
    assert.ok([x,y,z,size,angle,alpha].every(Number.isFinite));
    result.push({shape,color,x,z});
  });
  return result;
}

test("theme trails follow the moving piece and disappear",()=>{
  for(const [theme,pieces,piece,shape] of [
    ["wood","magic","p","star"], ["stadium","ink","b","sole"],
    ["wood","team","p","paper"], ["lake","festival","r","paper"],
    ["wood","monkeys","k","leaf"], ["lake","ink","q","bubble"],
    ["wood","ink","n","spark"],
  ]){
    const plan=particlePlan(effectStyle(theme,pieces),{piece},from,to);
    const trail=sample(plan,165);
    assert.ok(trail.length);
    assert.ok(trail.every(p=>p.shape===shape && p.x-p.z<=-2));
    assert.deepEqual(sample(plan,plan.duration),[]);
  }
});

test("capture pattern follows the victim, even on a different square",()=>{
  for(const captured of "prnbq"){
    const plan=particlePlan("aurora",{piece:"p",captured},from,to,{x:0,z:1});
    const ring=sample(plan,300).find(p=>p.shape==="ring");
    assert.equal(ring.z,1);
    const stars=sample(plan,720).filter(p=>p.shape==="star");
    assert.ok(stars.length);
    for(const {x,z} of stars){
      const a=Math.abs(x), b=Math.abs(z-1);
      if(captured==="r") assert.ok(Math.min(a,b)<1e-6);
      if(captured==="b") assert.ok(Math.abs(a-b)<1e-6);
      if(captured==="n") assert.ok(Math.abs(Math.max(a,b)-2*Math.min(a,b))<1e-6);
    }
    assert.equal(sample(plan,840).length>0,captured==="q");
    assert.deepEqual(sample(plan,plan.duration),[]);
  }
});
