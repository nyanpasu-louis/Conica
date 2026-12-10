const Geometry = (() => {
 const rad=Math.PI/180, distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
 function limitSection(alpha,beta,h,t){
  const s=Math.sin(beta*rad),c=beta===90?0:Math.cos(beta*rad);
  const axis=alpha===0,parallel=axis?s===0:c===0;
  const type=parallel?(h?'空集':axis?'直线':'重合平面'):axis?'点':'直线';
  const center=parallel?[0,0,0]:axis?[0,0,h/s]:[-h/c,0,0];
  const radius=Math.max(2,Math.abs(h),...center.map(Math.abs));
  const flat=p=>[s*p[0]+c*p[2],p[1]];
  const mid=flat(center)[0];
  const section=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>{
   const u=mid+x*radius;
   return [-h*c+u*s,y*radius,h*s+u*c];
  });
  const point=q=>{
   if(type==='点')return center;
   if(type!=='直线')return null;
   const offset=radius*Math.cos(q);
   return axis?[0,0,offset]:[center[0],offset,0];
  };
  return {limit:true,axis,flat,section,point,P:point(t),type,s,c,e:null,k:axis?0:1,
   lower:-radius*2,upper:radius*2,balls:[],ellipse:null};
 }
 function solve(alpha,beta,h,t){
  if(alpha===0||alpha===90)return limitSection(alpha,beta,h,t);
  const a=alpha*rad,b=beta*rad,k=Math.tan(a),s=Math.sin(b),c=beta===90?0:Math.cos(b),sa=Math.sin(a),ca=Math.cos(a);
  const e=c/ca, point=q=>{const d=s-c*k*Math.cos(q); if(Math.abs(d)<1e-9)return null;const z=h/d;return [z*k*Math.cos(q),z*k*Math.sin(q),z]};
  const P=point(t), balls=[];
  if(h)for(const sign of [1,-1]){
   const denom=s+sign*sa;if(Math.abs(denom)<1e-10)continue;
   const z=h/denom,r=Math.abs(z*sa),delta=z*s-h,F=[delta*c,0,z-delta*s],level=z*ca*ca;
   const T=[level*k*Math.cos(t),level*k*Math.sin(t),level],dx=c?(s*level-h)/c:null,H=dx===null||!P?null:[dx,P[1],level];
   balls.push({z,r,F,T,H,dx,level});
  }
  const type=!h?'退化截面':!c?'圆':alpha===beta?'抛物线':beta>alpha?'椭圆':'双曲线';
  const flat=p=>[p[0]*s+p[2]*c,p[1]];
  let ellipse=null;
  const axial=[0];
  for(const ball of balls)axial.push(ball.z-ball.r,ball.z+ball.r);
  if(h && beta>alpha){
   // The two axial extrema lie in the plane containing both axes.
   const ends=[point(0),point(Math.PI)];
   if(ends.every(Boolean)){
    axial.push(...ends.map(p=>p[2]));
    const [u,v]=ends.map(p=>flat(p)[0]);
    const major=Math.abs(u-v)/2;
    ellipse={center:(u+v)/2,major,minor:major*Math.sqrt(1-e*e)};
   }
  }
  const support=Math.max(1,Math.abs(h))*(beta>alpha?.42:2.5);
  const lower=1.12*Math.min(-support,...axial),upper=1.12*Math.max(support,...axial);
  const sectionBounds=ellipse
   ? [ellipse.center-ellipse.major,ellipse.center+ellipse.major,ellipse.minor]
   : openSectionBounds({h,k,s,c,point,flat,lower,upper});
  const [left,right,halfWidth]=sectionBounds;
  const center=(left+right)/2;
  const minimum=.08*Math.max(-lower,upper);
  const halfLength=Math.max(minimum,1.12*(right-left)/2);
  const width=Math.max(minimum,1.12*halfWidth);
  const section=[
   [center-halfLength,-width],[center+halfLength,-width],
   [center+halfLength,width],[center-halfLength,width]
  ].map(([u,v])=>[-h*c+u*s,v,h*s+u*c]);
  return {P,point,balls,e,k,s,c,type,flat,ellipse,lower,upper,section};
 }
 function openSectionBounds({h,k,s,c,point,flat,lower,upper}){
  const edges=[];
  // Vertices and intersections with the displayed rim planes bound each visible branch.
  for(const q of [0,Math.PI]){
   const p=point(q);
   if(p && p[2]>=lower && p[2]<=upper)edges.push(flat(p));
  }
  if(c)for(const z of [lower,upper]){
   const x=(s*z-h)/c,r=Math.abs(k*z);
   if(Math.abs(x)<=r)edges.push(flat([x,Math.sqrt((r-x)*(r+x)),z]));
  }
  if(!edges.length)return [0,0,0];
  const us=edges.map(([u])=>u);
  return [Math.min(...us),Math.max(...us),Math.max(...edges.map(([,v])=>v))];
 }
 function lengthGroups(lengths){
  return lengths.map((length,i)=>lengths.findIndex((other,j)=>j<=i &&
   Math.abs(length-other)<=1e-9+32*Number.EPSILON*Math.max(length,other)));
 }
 return {solve,distance,lengthGroups};
})();
if(typeof module!=='undefined')module.exports=Geometry;
