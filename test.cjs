const assert=require("node:assert/strict"),{solve,distance}=require("./dist/geometry");
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7*Math.max(1,Math.abs(b)));
for(const h of [-2,2])for(const beta of [0,20,29.999,30,30.001,65,90])for(const t of [.4,1.4,2.7]){
 const m=solve(30,beta,h,t);assert.equal(m.balls.length,beta===30?1:2);
 for(const b of m.balls){near(distance([0,0,b.z],b.F),b.r);near(distance([0,0,b.z],b.T),b.r);near(-m.c*b.F[0]+m.s*b.F[2],h);near(distance(m.P,b.F),distance(m.P,b.T));if(b.H)near(distance(m.P,b.F)/distance(m.P,b.H),m.e)}
 if(m.balls.length===2){const [a,b]=m.balls;near(Math.abs(distance(m.P,a.F)+(m.e>1?-1:1)*distance(m.P,b.F)),distance(a.T,b.T))}
}
assert.equal(solve(30,30,0,.5).balls.length,0);console.log("Geometry checks passed");
for(const h of [-4,-.1,.1,4])for(const alpha of [12,28,60])for(const beta of [0,alpha-.001,alpha,alpha+.001,75,90]){
 const m=solve(alpha,beta,h,.8);
 for(const b of m.balls)assert.ok(b.z-b.r>m.lower && b.z+b.r<m.upper);
 if(beta<=alpha)continue;
 for(let i=0;i<360;i++){
  const p=m.point(i*Math.PI/180),[u,v]=m.flat(p);
  assert.ok(p[2]>m.lower && p[2]<m.upper);
  assert.ok(Math.abs(u-m.ellipse.center)<=m.ellipse.major*1.000001);
  assert.ok(Math.abs(v)<=m.ellipse.minor*1.000001);
 }
}
console.log("Cone and ellipse bounds passed");
const {lengthGroups}=require("./dist/geometry");
assert.deepEqual(lengthGroups([1,2,3,4]),[0,1,2,3]);
assert.deepEqual(lengthGroups([1,2,1+Number.EPSILON,2]),[0,1,0,1]);
assert.deepEqual(lengthGroups([5,5,5,5]),[0,0,0,0]);
console.log("Length color groups passed");
for(const h of [-4,-.1,0,.1,4])for(const alpha of [12,28,60])for(const beta of [0,alpha-.001,alpha,alpha+.001,75,90]){
 const m=solve(alpha,beta,h,.8);
 for(const [x,,z] of m.section)near(-m.c*x+m.s*z,h);
 const [[left,bottom],,[right,top]]=m.section.map(m.flat);
 assert.ok(left<right && bottom<top);
 for(let i=0;i<1600;i++){
  const p=m.point(i*Math.PI/800);
  if(!p || p[2]<m.lower || p[2]>m.upper)continue;
  const [u,v]=m.flat(p);
  assert.ok(u>=left && u<=right && v>=bottom && v<=top);
 }
}
console.log("Section plane bounds passed");
