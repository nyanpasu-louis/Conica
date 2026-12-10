const $=id=>document.getElementById(id), colors=['#cf3573','#2b6ce6'], subs=['₁','₂'],tau=Math.PI*2;
const distanceColors=['#bb1b60','#145bd6','#157047','#a95209'];
const maxOffset=10;
const defaults={alpha:28,beta:62,h:5,t:2.25,yaw:-2.10,pitch:.725,zoom:5,x:0,y:0};
const defaultLayers=[true,true,true];
const st={...defaults},layers=[...defaultLayers],hits=new Map();let selected=-1,model,step=0,frontMix=0,animation=0;
for(const [id,title,min,max,inc] of [['alpha','半顶角 α',0,90,1],['beta','截面倾角 β',0,90,1],['h','偏移量 h',-maxOffset,maxOffset,.1]]){
 const label=document.createElement('label');label.innerHTML='<span>'+mathText(title)+'</span><output></output><input type="range" aria-label="'+title+'">';$('params').append(label);
 const input=label.querySelector('input');Object.assign(input,{id,min,max,step:inc,value:st[id]});input.oninput=()=>{st[id]=+input.value;st.x=0;st.y=0;draw()};
}
['截面','焦点','准线'].forEach((name,i)=>{const l=document.createElement('label');l.innerHTML=name+'<input type="checkbox">';$('layers').append(l);const input=l.lastChild;input.checked=layers[i];input.onchange=()=>{layers[i]=input.checked;draw()}});
const ring=(z,r)=>Array.from({length:81},(_,i)=>[r*Math.cos(tau*i/80),r*Math.sin(tau*i/80),z]);
function mathText(text){
 return text.replace(/cos|[𝒞CPFTSHαβπΔzaeh][₁₂ᵢ]*/gu,token=>token==='cos'?token:'<var>'+token+'</var>');
}
function render(canvas,flat,measurements,frame){
 const {width:w,height:h}=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio,2);if(!w||!h)return;
 canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);
 const m=model,{lower,upper}=m,far=Math.max(-lower,upper);
 const cs=Math.cos(st.yaw),sn=Math.sin(st.yaw),cp=Math.cos(st.pitch),sp=Math.sin(st.pitch);
 const horizontal=([x,y])=>-sn*x+cs*y;
 const vertical=([x,y,z])=>z*cp-(cs*x+sn*y)*sp;
 // Fit the full offset travel around the apex so moving h stays visible.
 const frameRadius=Math.max(-frame.lower,frame.upper)*frame.k;
 const halfW=Math.max(frameRadius,...frame.section.map(p=>Math.abs(horizontal(p))));
 const halfH=Math.max(Math.max(-frame.lower,frame.upper)*Math.abs(cp)+frameRadius*Math.abs(sp),
  ...frame.section.map(p=>Math.abs(vertical(p))));
 const spaceScale=Math.min(.86*w/(2*halfW),.86*h/(2*halfH))*st.zoom;
 const flatCorners=frame.section.map(frame.flat);
 const flatHalfW=Math.max(...flatCorners.map(([u])=>Math.abs(u)));
 const flatHalfH=Math.max(...flatCorners.map(([,v])=>Math.abs(v)));
 const scale=flat?Math.min(.86*w/(2*flatHalfW),.86*h/(2*flatHalfH)):spaceScale;
 // Frame the finite construction; the infinite cone has no screen-space center.
 const horizontalBounds=flat?m.section.map(p=>m.flat(p)[0]):[0,...m.section.map(horizontal)];
 const verticalBounds=flat?m.section.map(p=>m.flat(p)[1]):[0,...m.section.map(vertical)];
 if(!flat)for(const ball of m.balls){
  const y=vertical([0,0,ball.z]);
  horizontalBounds.push(-ball.r,ball.r);
  verticalBounds.push(y-ball.r,y+ball.r);
 }
 const midpoint=values=>(Math.min(...values)+Math.max(...values))/2;
 const centerX=midpoint(horizontalBounds),centerY=midpoint(verticalBounds);
 const proj=p=>{
  const [x,y]=flat?m.flat(p):[horizontal(p),vertical(p)];
  return [w/2+(flat?0:st.x)+(x-centerX)*scale,h/2+(flat?0:st.y)-(y-centerY)*scale];
 };
 const apex=[0,0,0];
 const [apexX,apexY]=proj(apex);
 const beyondViewport=Math.hypot(Math.max(Math.abs(apexX),Math.abs(w-apexX)),
  Math.max(Math.abs(apexY),Math.abs(h-apexY)))+2;
 const rayEnd=direction=>{
  const [x,y]=proj(direction);
  const projectedLength=Math.hypot(x-apexX,y-apexY);
  // The canvas clips the ray after it has passed every point in the viewport.
  return projectedLength>1e-8?direction.map(value=>value*beyondViewport/projectedLength):apex;
 };
 const path=(points,ink,width=1,dash=[],fill=null)=>{ctx.beginPath();points.forEach((p,i)=>{const [x,y]=proj(p);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.setLineDash(dash);ctx.strokeStyle=ink;ctx.lineWidth=width;if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}ctx.stroke();ctx.setLineDash([])};
 const label=(p,str,col,off=8)=>{const [x,y]=proj(p);ctx.fillStyle=col;ctx.font='italic 16px Georgia';ctx.fillText(str,x+off,y-7)};
 const dot=(p,str,col)=>{const [x,y]=proj(p);ctx.beginPath();ctx.arc(x,y,3.7,0,tau);ctx.fillStyle=col;ctx.fill();label(p,str,col)};
 const lines=[],dots=[];const extent=Math.max(1.8,Math.abs(st.h)*.87);
 if(flat){
 ctx.strokeStyle='#d9ded9';ctx.lineWidth=.65;ctx.beginPath();for(let x=w/2%24;x<w;x+=24){ctx.moveTo(x,0);ctx.lineTo(x,h)}for(let y=h/2%24;y<h;y+=24){ctx.moveTo(0,y);ctx.lineTo(w,y)}ctx.stroke();
 }else{
 ctx.globalAlpha=1-.8*frontMix;
 path([rayEnd([0,0,-1]),rayEnd([0,0,1])],'#969f99',.8,[5,5]);label([0,0,upper*1.04],'z','#747e77');
 if(m.limit&&!m.axis){
  for(let i=-6;i<=6;i++){
   const d=i*far/6;
   path([[-far,d,0],[far,d,0]],'#aeb6af',.7);
   path([[d,-far,0],[d,far,0]],'#aeb6af',.7);
  }
 }
 if(!m.limit)for(const z of [lower,upper]){
  const sign=Math.sign(z);
  const generator=q=>[m.k*Math.cos(q),m.k*Math.sin(q),sign];
  for(let i=0;i<40;i++)path([apex,rayEnd(generator(tau*i/40))],'rgba(143,154,146,.14)',.5);
  const silhouette=sign*m.k*Math.tan(st.pitch);
  if(Math.abs(silhouette)<1){
   const angle=Math.acos(silhouette);
   for(const q of [st.yaw-angle,st.yaw+angle])path([apex,rayEnd(generator(q))],'#919b95',1);
  }
  for(let j=1;j<=7;j++)path(ring(z*j/8,Math.abs(z)*m.k*j/8),'rgba(147,157,150,.23)',.65);
 }
 ctx.globalAlpha=1;
 if(layers[0]){const pts=m.section;path(pts,'#909b94',.9,[],'rgba(202,211,204,.3)');label(pts[2],'π','#69746c');hits.set('handle',proj(pts[2]));dot(pts[2],'','#76847a')}
 }
 m.balls.forEach((b,i)=>{const col=colors[i],accent=distanceColors[i],sub=subs[i];
 const focus=measurements.focus[i],directrix=measurements.directrix[i];
 if(!flat&&layers[1]){const [x,y]=proj([0,0,b.z]),r=b.r*scale;
 const grad=ctx.createRadialGradient(x-r*.33,y-r*.42,0,x,y,r);grad.addColorStop(0,i?'#e6ecf2':'#f1e7eb');grad.addColorStop(.68,i?'#c6d4e5':'#dfccd4');grad.addColorStop(1,i?'#a3b7cd':'#c7abb7');ctx.globalAlpha=.54*(1-frontMix*.93);ctx.fillStyle=grad;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();ctx.globalAlpha=1;path(ring(b.level,Math.abs(b.level)*m.k),col,.9,[4,3]);label([0,0,b.z],'S'+sub,col)}
 if(layers[2]&&b.dx!==null){if(!flat){const r=Math.max(extent,Math.abs(b.dx));path([[-r,-extent,b.level],[r,-extent,b.level],[r,extent,b.level],[-r,extent,b.level]],col+'38',.6,[],col+'06')}path([[b.dx,-far,b.level],[b.dx,far,b.level]],accent,2.2,[9,4]);if(b.H&&m.P){lines.push([m.P,b.H,directrix.color,2.4,[4,3]]);dots.push([b.H,'H'+sub,col])}}
 if(layers[1]||layers[2]){if(m.P)lines.push([m.P,b.F,focus.color,selected===i?3.6:2.4,[]]);if(!flat&&layers[1]&&m.P){lines.push([m.P,b.T,focus.color,selected===i?3:1.2,[5,3]]);dots.push([b.T,'T'+sub,col])}if(i===0||m.c)dots.push([b.F,'F'+(m.c?sub:'₁₂'),col])}
 });
 const samples=[];let last=null;
 for(let j=0;j<=800;j++){const t=tau*j/800,p=m.point(t);if(!p||p[2]<lower||p[2]>upper){last=null;continue}if(last&&layers[0]&&last[2]*p[2]>=0)path([last,p],'#242a26',flat?1.8:2.1);samples.push([t,...proj(p)]);last=p}
 if(layers[0]&&!st.h&&m.e>=1){for(const a of [1,-1]){const q=a*Math.acos(Math.min(1,m.s/(m.c*m.k)));path([-1,1].map(z=>rayEnd([z*m.k*Math.cos(q),z*m.k*Math.sin(q),z])),'#242a26',2)}}
 lines.sort(([a,b],[c,d])=>Geometry.distance(c,d)-Geometry.distance(a,b));
 lines.forEach(([a,b,col,l,d])=>path([a,b],col,l,d));dots.forEach(d=>dot(...d));if(m.P)dot(m.P,'P','#202321');
 hits.set(canvas,{samples,p:m.P&&proj(m.P),proj});
}
function draw(){
 model=Geometry.solve(st.alpha,st.beta,st.h,st.t);if(!model.P&&!model.limit){st.t+=.01;model=Geometry.solve(st.alpha,st.beta,st.h,st.t)}
 for(const id of ['alpha','beta','h']){$(id).value=st[id];$(id).previousSibling.value=st[id]+(id==='h'?'':'°')}
 const fmt=x=>Number.isFinite(x)?x.toFixed(3):'—';
 const focus=model.balls.map(b=>({length:Geometry.distance(model.P,b.F)}));
 const directrix=model.balls.map(b=>b.H&&{length:Geometry.distance(model.P,b.H)});
 const segments=[...focus,...directrix.filter(Boolean)];
 Geometry.lengthGroups(segments.map(segment=>segment.length)).forEach((group,i)=>{
  segments[i].color=distanceColors[group];
 });
 const measurements={focus,directrix};
 const frame=Geometry.solve(st.alpha,st.beta,maxOffset,st.t);
 $('type').textContent=model.type;render($('space'),false,measurements,frame);render($('plane'),true,measurements,frame);
 const ds=focus.map(segment=>segment.length);
 $('formula').innerHTML=(layers[0]?'<div>𝒞 = C ∩ π</div>':'')+(layers[1]&&ds.length===2?'<div>'+ (model.e>1?'|PF₁ − PF₂|':'PF₁ + PF₂')+' = 2a</div>':'')+(layers[2]&&model.c?'<div>PFᵢ / PHᵢ = e</div>':'')+'<div>e = cos β / cos α</div>';
 if(model.limit)$('formula').innerHTML=layers[0]?'<div>𝒞 = C ∩ π</div>':'';
 for(const line of $('formula').children)line.innerHTML=mathText(line.textContent);
 const rows=[['e',model.e]];
 if(layers[1]||layers[2])focus.forEach(({length,color},i)=>rows.push(['PF'+subs[i],length,color,i]));
 if(layers[1]&&ds.length===2)rows.push(['2a',model.e>1?Math.abs(ds[0]-ds[1]):ds[0]+ds[1]]);
 if(layers[2])directrix.forEach((segment,i)=>{
  if(segment)rows.push(['PH'+subs[i],segment.length,segment.color]);
 });
 $('measure').innerHTML=rows.map(([n,v,color,i])=>'<div class="measure" style="color:'+(color||'inherit')+'">'+(i!==undefined?'<button data-i="'+i+'">'+mathText(n)+'</button>':'<span>'+mathText(n)+'</span>')+'<b>'+fmt(v)+'</b></div>').join('');
}
$('measure').onclick=e=>{if(e.target.dataset.i!==undefined){selected=+e.target.dataset.i===selected?-1:+e.target.dataset.i;draw()}};
for(const canvas of [$('space'),$('plane')]){
 let drag=null;const pos=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
 canvas.onpointerdown=e=>{const [x,y]=pos(e),hit=hits.get(canvas),handle=hits.get('handle');drag={x,y,mode:canvas===$('plane')||(hit.p&&Math.hypot(x-hit.p[0],y-hit.p[1])<16)?'point':layers[0]&&handle&&Math.hypot(x-handle[0],y-handle[1])<18?'plate':e.shiftKey?'pan':'rotate'};canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(!drag)return;const [x,y]=pos(e),dx=x-drag.x,dy=y-drag.y;if(drag.mode==='point'){let best=Infinity;for(const [q,u,v] of hits.get(canvas).samples){const d=Math.hypot(x-u,y-v);if(d<best){best=d;st.t=q}}}else if(drag.mode==='plate'){st.beta=Math.max(0,Math.min(90,st.beta-dy*.35))}else if(drag.mode==='pan'){st.x+=dx;st.y+=dy}else{st.yaw-=dx*.009;st.pitch=Math.max(-1.55,Math.min(1.55,st.pitch+dy*.009));frontMix=0}Object.assign(drag,{x,y});draw()};canvas.onlostpointercapture=()=>drag=null;
 canvas.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key))return;e.preventDefault();const d=['ArrowLeft','ArrowDown','-'].includes(e.key)?-1:1;if('+-'.includes(e.key))zoom(1.15**d);else if(canvas===$('plane'))st.t+=d*.04;else if(['ArrowDown','ArrowUp'].includes(e.key))st.pitch+=d*.08;else st.yaw+=d*.08;draw()};
}
function zoom(f){st.zoom=Math.max(.15,Math.min(8,st.zoom*f));draw()}
$('space').onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.001))};$('plus').onclick=()=>zoom(1.2);$('minus').onclick=()=>zoom(1/1.2);
$('front').onclick=()=>{cancelAnimationFrame(animation);const start=performance.now(),pitch=st.pitch,yaw=st.yaw,delta=Math.atan2(Math.sin(Math.PI-yaw),Math.cos(Math.PI-yaw)),dur=matchMedia('(prefers-reduced-motion: reduce)').matches?1:1100;function frame(now){const t=Math.min(1,(now-start)/dur),u=t*t*(3-2*t);st.yaw=yaw+delta*u;st.pitch=pitch+(st.beta*Math.PI/180-pitch)*u;frontMix=u;draw();if(t<1)animation=requestAnimationFrame(frame)}animation=requestAnimationFrame(frame)};
$('reset').onclick=()=>{cancelAnimationFrame(animation);Object.assign(st,defaults);frontMix=0;selected=-1;document.querySelectorAll('#layers input').forEach((el,i)=>el.checked=layers[i]=defaultLayers[i]);draw()};
function proof(){const m=model;const parts=m.limit?[(m.axis?'圆锥退化为轴线。':'圆锥退化为过锥顶且垂直于轴线的平面。')+'与截平面的交集为'+m.type+'。']:!st.h?['截平面经过锥顶。依据平面与母线的夹角，交集为锥顶、一条母线或两条相交母线。']:['球与截平面相切于 Fᵢ，与经过 P 的母线相切于 Tᵢ。由球心到切点的半径垂直于切线，两个直角三角形全等，所以 PFᵢ = PTᵢ。',m.type==='抛物线'?'β = α 时，第二个球心趋于无穷远，仅保留一个有限切球。':(m.e>1?'两个切点位于 P 的同侧，故 |PF₁ − PF₂| = T₁T₂。':'P 位于两切点之间，故 PF₁ + PF₂ = T₁T₂。')+' 两个相切圆的高度固定，母线与轴夹角固定。',m.c?'令 Δz 为 P 与相切圆平面的高度差。沿母线有 PTᵢ cos α = |Δz|，沿截平面内的垂线有 PHᵢ cos β = |Δz|。相除即得 PFᵢ / PHᵢ = cos β / cos α。':'水平截面上的两个焦点都在圆心。相切圆平面平行于截平面，没有有限准线，e = 0。'];$('proof').innerHTML=mathText(parts[step]);$('next').textContent=step===parts.length-1?'完成':'下一步';$('next').onclick=()=>{if(++step>=parts.length)$('proof-dialog').close();else proof()}}
$('proofBtn').onclick=()=>{step=0;proof();$('proof-dialog').showModal()};
const resizeObserver=new ResizeObserver(draw);
resizeObserver.observe($('space'));
resizeObserver.observe($('plane'));
const proofButton=$('proofBtn'),frontButton=$('front');
new ResizeObserver(()=>{
 frontButton.style.width=proofButton.getBoundingClientRect().width+'px';
}).observe(proofButton);
window.onresize=draw;
draw();
