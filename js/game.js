import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import {GAME} from "./config.js";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),rand=(a,b)=>a+Math.random()*(b-a);
const EVENTS=["BOLA GIGANTE","DUAS BOLAS","GOL MÓVEL","CAMPO DE GELO","VENTANIA","CHUTE CANHÃO","BOLA TURBO","GRAVIDADE LUNAR"];
export class FootballGame{
 constructor(canvas,{audio,onHud,onEvent,onEnd}={}){this.canvas=canvas;this.audio=audio;this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance"});this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.scene=null;this.camera3D=new THREE.PerspectiveCamera(48,1,1,2600);this.playerModels=[[],[]];this.orbModels=[];this.dynamicGroup=null;this.resizeObserver=typeof ResizeObserver!=="undefined"?new ResizeObserver(()=>this.resize3D()):null;this.resizeObserver?.observe(canvas.parentElement);this.onHud=onHud||(()=>{});this.onEvent=onEvent||(()=>{});this.onEnd=onEnd||(()=>{});this.W=GAME.width;this.H=GAME.height;this.camera={x:this.W/2,y:this.H/2,zoom:1,targetZoom:1,mode:"dynamic"};this.shake=0;this.keys={};this.stick={x:0,y:0};this.kickBuffer=0;this.running=false;this.paused=false;this.last=0;this.raf=0;this.fans=Array.from({length:500},(_,i)=>({x:rand(8,this.W-8),y:i<250?rand(7,70):rand(570,633),r:rand(1.5,3),phase:rand(0,6.28),side:i<250?0:1}));this.boundKey=e=>{this.keys[e.key.toLowerCase()]=true;if(e.code==="Space"){e.preventDefault();this.kickBuffer=.45}};this.boundUp=e=>{this.keys[e.key.toLowerCase()]=false}}
 start({home,away,count,difficulty}){this.stop();this.s={home,away,count,difficulty,teams:[home,away],players:[[],[]],ball:{x:460,y:320,vx:0,vy:0,r:9,owner:{side:0,i:0},z:0,vz:0},extraBall:null,score:[0,0],time:120,golden:false,over:false,chaos:null,nextChaos:18,orbTimer:5,orbs:[],controlled:0,goalMove:0,goalShield:[0,0],flash:0,wind:1,ice:0};for(let side=0;side<2;side++)for(let i=0;i<count;i++){const x=side===0?190+i*28:730-i*28,y=320+(i-(count-1)/2)*82;this.s.players[side].push(this.makePlayer(x,y,side,i))}this.running=true;this.paused=false;this.last=performance.now();window.addEventListener("keydown",this.boundKey);window.addEventListener("keyup",this.boundUp);this.audio?.matchMusic();this.build3D();this.resize3D();this.raf=requestAnimationFrame(t=>this.loop(t))}
 makePlayer(x,y,side,i){return{x,y,vx:0,vy:0,side,i,number:i+1,phase:rand(0,6.28),boost:0,shield:0}}
 stop(){cancelAnimationFrame(this.raf);this.running=false;window.removeEventListener("keydown",this.boundKey);window.removeEventListener("keyup",this.boundUp)}
 pause(){this.paused=true}
 resume(){if(!this.running||!this.paused)return;this.paused=false;this.last=performance.now();this.raf=requestAnimationFrame(t=>this.loop(t))}
 loop(t){if(!this.running||this.paused)return;const dt=Math.min(.033,(t-this.last)/1000||0);this.last=t;this.update(dt);this.updateCamera(dt);this.draw();if(this.running)this.raf=requestAnimationFrame(n=>this.loop(n))}
 update(dt){const s=this.s,b=s.ball;if(s.over)return;s.time-=dt;if(s.time<=0){s.time=0;if(s.score[0]===s.score[1])s.golden=true;else return this.finish()}if(s.golden&&s.score[0]!==s.score[1])return this.finish();
 if(s.chaos){s.chaos.left-=dt;this.onEvent({name:s.chaos.name,left:Math.ceil(s.chaos.left)});if(s.chaos.left<=0){if(s.chaos.name==="BOLA GIGANTE")s.ball.r=9;s.chaos=null;s.goalMove=0;this.onEvent(null)}}else{s.nextChaos-=dt;if(s.nextChaos<=0){this.activateChaos(EVENTS[Math.floor(Math.random()*EVENTS.length)]);s.nextChaos=GAME.chaosInterval}}
 s.orbTimer-=dt;if(s.orbTimer<=0&&s.orbs.length<3){s.orbs.push({x:rand(150,770),y:rand(130,510),type:["VELOCIDADE","ESCUDO","ÍMÃ"][Math.floor(Math.random()*3)],life:15,phase:0});s.orbTimer=GAME.orbInterval}
 const controlled=s.players[0][s.controlled],ix=this.stick.x+(this.keys.d||this.keys.arrowright?1:0)-(this.keys.a||this.keys.arrowleft?1:0),iy=this.stick.y+(this.keys.s||this.keys.arrowdown?1:0)-(this.keys.w||this.keys.arrowup?1:0),mag=Math.hypot(ix,iy)||1,speed=300*(controlled.boost>0?1.35:1)*(s.chaos?.name==="BOLA TURBO"?1.25:1);
 controlled.vx=ix/mag*speed*(Math.hypot(ix,iy)>1?1:Math.min(1,Math.hypot(ix,iy)));controlled.vy=iy/mag*speed*(Math.hypot(ix,iy)>1?1:Math.min(1,Math.hypot(ix,iy)));this.move(controlled,dt);
 for(let side=0;side<2;side++){const arr=s.players[side],owner=b.owner;for(let i=0;i<arr.length;i++){const p=arr[i];if(side===0&&i===s.controlled)continue;let tx,ty;if(owner&&owner.side===side&&owner.i===i){tx=p.x+(side===0?95:-95);ty=p.y}else{const chaser=this.nearest(side,b);if(i===chaser){tx=b.x+(side===0?-14:14);ty=b.y}else{const lane=i-(arr.length-1)/2;tx=clamp(b.x+(side===0?-100:100)+lane*35,115,805);ty=clamp(320+lane*95,125,515)}}this.aiMove(p,tx,ty,side===1?220*s.difficulty:190,dt)}}
 if(b.owner){const p=s.players[b.owner.side][b.owner.i],dir=b.owner.side===0?1:-1,targetX=p.x+dir*19,targetY=p.y+4;b.x+=(targetX-b.x)*Math.min(1,dt*24);b.y+=(targetY-b.y)*Math.min(1,dt*24);b.vx=p.vx;b.vy=p.vy;const goalCenter=this.goalCenter();if((b.owner.side===0&&b.x>820||b.owner.side===1&&b.x<90)&&Math.abs(b.y-goalCenter)<(s.chaos?.name==="BOLA GIGANTE"?90:75)){this.goal(b.owner.side);return;}
 const enemy=s.players[1-b.owner.side],nearest=enemy.reduce((best,q)=>dist(q,b)<dist(best,b)?q:best,enemy[0]);if(nearest&&dist(nearest,b)<22){const side=1-b.owner.side;b.owner={side,i:nearest.i};if(side===0)this.changeControl(nearest.i);else this.changeControl(this.nearest(0,b));this.audio?.steal()}
 }else{b.vx*=Math.pow(s.chaos?.name==="CAMPO DE GELO" ? 0.998 : 0.985,dt*60);b.vy*=Math.pow(s.chaos?.name==="CAMPO DE GELO"?.998:.985,dt*60);if(s.chaos?.name==="VENTANIA")b.vx+=s.wind*115*dt;if(s.chaos?.name==="GRAVIDADE LUNAR"){b.vz-=90*dt;b.z=Math.max(0,b.z+b.vz*dt);if(!b.z&&b.vz<0)b.vz=Math.abs(b.vz)*.8}else if(b.z>0){b.vz-=550*dt;b.z=Math.max(0,b.z+b.vz*dt);if(!b.z)b.vz=Math.abs(b.vz)*.35}b.x+=b.vx*dt;b.y+=b.vy*dt;
 const goalY=Math.abs(b.y-this.goalCenter())<(s.chaos?.name==="BOLA GIGANTE"?90:78);if(b.x<78&&goalY){this.goal(1);return}if(b.x>842&&goalY){this.goal(0);return}
 if(b.x<90){b.x=90;b.vx=Math.abs(b.vx)*.72;if(Math.abs(b.vx)>420)this.shake=Math.max(this.shake,3)}if(b.x>830){b.x=830;b.vx=-Math.abs(b.vx)*.72;if(Math.abs(b.vx)>420)this.shake=Math.max(this.shake,3)}if(b.y<90){b.y=90;b.vy=Math.abs(b.vy)*.72}if(b.y>550){b.y=550;b.vy=-Math.abs(b.vy)*.72}
 if(Math.hypot(b.vx,b.vy)<250){let nearestPlayer=null,bd=56;for(let side=0;side<2;side++)for(const p of s.players[side]){const d=dist(p,b);if(d<bd){bd=d;nearestPlayer=p}}if(nearestPlayer){b.owner={side:nearestPlayer.side,i:nearestPlayer.i};if(nearestPlayer.side===0)this.changeControl(nearestPlayer.i)}}}
 if(b.owner?.side===0&&b.owner.i!==s.controlled)this.changeControl(b.owner.i);
 this.kickBuffer=Math.max(0,this.kickBuffer-dt);if(this.kickBuffer>0&&b.owner?.side===0&&b.owner.i===s.controlled&&dist(controlled,b)<43){this.shoot(0,controlled);this.kickBuffer=0}
 this.aiKick(dt);this.updateOrbs(dt);if(s.extraBall){this.updateLooseBall(s.extraBall,dt);const eb=s.extraBall;if((eb.x<78||eb.x>842)&&Math.abs(eb.y-this.goalCenter())<75){this.goal(eb.x>842?0:1);s.extraBall=null;return}if(eb.life<=0)s.extraBall=null}
 this.onHud({score:s.score,time:s.time,golden:s.golden,home:s.home,away:s.away})}
 move(p,dt){p.x=clamp(p.x+p.vx*dt,105,815);p.y=clamp(p.y+p.vy*dt,110,530);p.boost=Math.max(0,p.boost-dt)}
 aiMove(p,x,y,speed,dt){const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy)||1,ice=this.s.chaos?.name==="CAMPO DE GELO"?1.25:1,blend=Math.min(1,dt*7/ice);p.vx+=(dx/d*speed-p.vx)*blend;p.vy+=(dy/d*speed-p.vy)*blend;p.x=clamp(p.x+p.vx*dt,105,815);p.y=clamp(p.y+p.vy*dt,110,530)}
 nearest(side,b){let best=0,d=Infinity;this.s.players[side].forEach((p,i)=>{const n=dist(p,b);if(n<d){d=n;best=i}});return best}
 changeControl(i){if(this.s.count===1||this.s.controlled===i)return;this.s.controlled=i;this.audio?.steal();this.s.flash=.35}
 shoot(side,p){const b=this.s.ball;if(!b.owner||b.owner.side!==side)return;const dir=side===0?1:-1,dx=(side===0?860:60)-p.x,dy=320-p.y,travel=Math.max(.18,Math.abs(dx)/780),power=this.s.chaos?.name==="CHUTE CANHÃO"?1.65:1;b.owner=null;b.x=p.x+dir*22;b.y=p.y;b.vx=dir*760*power;b.vy=clamp(dy/travel,-230,230)*power;b.vz=this.s.chaos?.name==="GRAVIDADE LUNAR"?190:35;if(Math.hypot(b.vx,b.vy)>650)this.shake=Math.max(this.shake,5);this.audio?.kick()}
 aiKick(dt){const s=this.s,b=s.ball;if(b.owner?.side!==1)return;const p=s.players[1][b.owner.i];if((p.x<300||dist(p,{x:460,y:320})<145)&&Math.random()<dt*(s.difficulty*1.7)){const dir=-1;b.owner=null;b.x=p.x-20;b.y=p.y;b.vx=dir*(this.s.chaos?.name==="CHUTE CANHÃO"?1150:700)*s.difficulty;b.vy=clamp((320-p.y)*1.5,-210,210);this.audio?.kick()}}
 goalCenter(){return this.s.chaos?.name==="GOL MÓVEL"?320+Math.sin(performance.now()/390)*48:320}
 updateLooseBall(b,dt){b.x+=b.vx*dt;b.y+=b.vy*dt;b.vx*=.985;b.vy*=.985;b.life-=dt;if(b.x<80||b.x>840)b.vx*=-.7;if(b.y<90||b.y>550)b.vy*=-.7}
 activateChaos(name){const s=this.s;s.chaos={name,left:GAME.chaosDuration};if(name==="BOLA GIGANTE")s.ball.r=19;if(name==="DUAS BOLAS")s.extraBall={x:460,y:320,vx:rand(-280,280),vy:rand(-180,180),r:8,life:12};if(name==="CAMPO DE GELO")s.ice=12;if(name==="VENTANIA")s.wind=Math.random()<.5?-1:1;if(name==="GOL MÓVEL")s.goalMove=1;this.onEvent({name,left:12});this.audio?.tone?.(700,.18,"square")}
 updateOrbs(dt){const s=this.s;s.orbs=s.orbs.filter(o=>{o.life-=dt;o.phase+=dt*4;for(let side=0;side<2;side++)for(const p of s.players[side])if(dist(p,o)<24){if(o.type==="VELOCIDADE")p.boost=8;if(o.type==="ESCUDO")s.goalShield[side]=8;if(o.type==="ÍMÃ"){const b=s.ball;b.vx+=(p.x-b.x)*.8;b.vy+=(p.y-b.y)*.8}this.audio?.steal();return false}return o.life>0})}
 goal(side){const s=this.s,defender=1-side;if(s.goalShield[defender]>0){s.goalShield[defender]=0;s.ball.vx=side===0?-520:520;s.ball.vy=rand(-180,180);s.ball.owner=null;this.audio?.steal();return}s.score[side]++;s.flash=1;this.shake=14;this.audio?.goal();s.ball={x:460,y:320,vx:0,vy:0,r:9,owner:null,z:0,vz:0};s.players.forEach((arr,k)=>arr.forEach((p,i)=>{p.x=k===0?190+i*28:730-i*28;p.y=320+(i-(s.count-1)/2)*82;p.vx=p.vy=0}));s.controlled=0;if(s.chaos?.name==="BOLA GIGANTE")s.ball.r=19;if(s.golden)this.finish()}
 finish(){if(this.s.over)return;this.s.over=true;this.running=false;this.audio?.whistle();this.stop();this.onEnd({home:this.s.home,away:this.s.away,score:[...this.s.score],winner:this.s.score[0]===this.s.score[1]?"EMPATE":this.s.score[0]>this.s.score[1]?this.s.home:this.s.away})}

 build3D(){
  const T=THREE;
  this.scene=new T.Scene();this.scene.background=new T.Color(0x07130f);this.scene.fog=new T.Fog(0x07130f,900,1750);
  this.scene.add(new T.HemisphereLight(0xdff4ff,0x29452e,2.0));
  const sun=new T.DirectionalLight(0xfff2d8,2.7);sun.position.set(-260,520,340);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.camera.left=-600;sun.shadow.camera.right=600;sun.shadow.camera.top=500;sun.shadow.camera.bottom=-500;this.scene.add(sun);
  const mat=(color,roughness=.82)=>new T.MeshStandardMaterial({color,roughness});
  const grass=new T.MeshStandardMaterial({color:0x238b3d,roughness:.95,emissive:0x08240c,emissiveIntensity:.22}),stripe1=new T.MeshStandardMaterial({color:0x2a9846,roughness:.95,emissive:0x092b10,emissiveIntensity:.2}),stripe2=new T.MeshStandardMaterial({color:0x197333,roughness:.95,emissive:0x061d0a,emissiveIntensity:.2}),white=mat(0xf4f4e8),dark=mat(0x172426),concrete=mat(0x435358),seatA=mat(0x33464a),seatB=mat(0x25373b),roof=mat(0x18282b),net= new T.MeshStandardMaterial({color:0xdce8e5,transparent:true,opacity:.28,wireframe:true});
  const plane=new T.Mesh(new T.PlaneGeometry(930,650),mat(0x0d2119));plane.rotation.x=-Math.PI/2;plane.position.y=-2;plane.receiveShadow=true;this.scene.add(plane);
  const field=new T.Mesh(new T.PlaneGeometry(760,460),grass);field.rotation.x=-Math.PI/2;field.receiveShadow=true;this.scene.add(field);
  for(let i=0;i<10;i++){const m=new T.Mesh(new T.PlaneGeometry(76,460),i%2?stripe1:stripe2);m.rotation.x=-Math.PI/2;m.position.set(-342+i*76,.03,0);m.receiveShadow=true;this.scene.add(m)}
  const line=(x1,z1,x2,z2,y=.18)=>{const g=new T.BufferGeometry().setFromPoints([new T.Vector3(x1,y,z1),new T.Vector3(x2,y,z2)]);const o=new T.Line(g,new T.LineBasicMaterial({color:0xf5f5e9}));this.scene.add(o);return o};
  const rect=(x,z,w,h)=>{line(x-w/2,z-h/2,x+w/2,z-h/2);line(x+w/2,z-h/2,x+w/2,z+h/2);line(x+w/2,z+h/2,x-w/2,z+h/2);line(x-w/2,z+h/2,x-w/2,z-h/2)};
  rect(0,0,760,460);line(0,-230,0,230);
  const circlePts=[];for(let i=0;i<=96;i++){const a=i/96*Math.PI*2;circlePts.push(new T.Vector3(Math.cos(a)*67,.19,Math.sin(a)*67))}
  this.scene.add(new T.Line(new T.BufferGeometry().setFromPoints(circlePts),new T.LineBasicMaterial({color:0xf5f5e9})));
  const dot=new T.Mesh(new T.CircleGeometry(3,20),white);dot.rotation.x=-Math.PI/2;dot.position.y=.22;this.scene.add(dot);
  rect(-327,0,105,230);rect(327,0,105,230);rect(-359,0,42,110);rect(359,0,42,110);
  for(const x of [-260,260]){const p=new T.Mesh(new T.CircleGeometry(2.5,16),white);p.rotation.x=-Math.PI/2;p.position.set(x,.22,0);this.scene.add(p)}
  // Arquibancadas em quatro lados, com degraus e cobertura.
  for(const side of [-1,1])for(let row=0;row<7;row++){const step=new T.Mesh(new T.BoxGeometry(900,13,19),row%2?seatA:seatB);step.position.set(0,18+row*13,side*(263+row*7));step.castShadow=true;this.scene.add(step)}
  for(const side of [-1,1])for(let row=0;row<6;row++){const step=new T.Mesh(new T.BoxGeometry(19,13,570),row%2?seatB:seatA);step.position.set(side*(414+row*8),18+row*13,0);step.castShadow=true;this.scene.add(step)}
  for(const side of [-1,1]){const canopy=new T.Mesh(new T.BoxGeometry(960,9,45),roof);canopy.position.set(0,112,side*315);this.scene.add(canopy);for(const x of [-430,-220,0,220,430]){const col=new T.Mesh(new T.CylinderGeometry(3,4,105,8),concrete);col.position.set(x,55,side*300);this.scene.add(col)}}
  // Público colorido com instâncias leves para celular.
  const crowdGeo=new T.SphereGeometry(3.2,6,5),crowdMat=new T.MeshStandardMaterial({color:0xffffff,roughness:1}),crowd=new T.InstancedMesh(crowdGeo,crowdMat,520),dummy=new T.Object3D(),colors=[0xe9e5d6,0xd33b32,0x2859a7,0xd8b43c,0xeeeeee,0x263b31];
  for(let i=0;i<520;i++){const upper=i<260,side=upper?-1:1,x=rand(-430,430),z=side*rand(265,310),y=rand(26,95);dummy.position.set(x,y,z);dummy.scale.set(1,rand(1,1.7),1);dummy.updateMatrix();crowd.setMatrixAt(i,dummy.matrix);crowd.setColorAt(i,new T.Color(colors[i%colors.length]))}this.scene.add(crowd);
  // Gols com postes, travessão e rede tridimensional.
  this.goalGroups=[];
  for(const side of [-1,1]){const g=new T.Group(),x=side*380;const postMat=mat(0xf4f7f2,.35),netMat=new T.LineBasicMaterial({color:0xdde9e2,transparent:true,opacity:.5});
   for(const z of [-60,60]){const post=new T.Mesh(new T.CylinderGeometry(3.2,3.2,72,12),postMat);post.position.set(x,36,z);post.castShadow=true;g.add(post)}
   const bar=new T.Mesh(new T.CylinderGeometry(3.2,3.2,120,12),postMat);bar.rotation.x=Math.PI/2;bar.position.set(x,72,0);bar.castShadow=true;g.add(bar);
   const backX=x+side*42;for(let z=-60;z<=60;z+=12){const geom=new T.BufferGeometry().setFromPoints([new T.Vector3(x,0,z),new T.Vector3(backX,0,z),new T.Vector3(backX,72,z)]);g.add(new T.Line(geom,netMat))}
   for(let y=0;y<=72;y+=12){const geom=new T.BufferGeometry().setFromPoints([new T.Vector3(x,y,-60),new T.Vector3(backX,y,-60),new T.Vector3(backX,y,60),new T.Vector3(x,y,60)]);g.add(new T.Line(geom,netMat))}
   this.scene.add(g);this.goalGroups.push(g)
  }
  this.dynamicGroup=new T.Group();this.scene.add(this.dynamicGroup);this.playerModels=[[],[]];this.orbModels=[];
  for(let side=0;side<2;side++)for(const p of this.s.players[side]){const model=this.make3DPlayer(p);this.dynamicGroup.add(model);this.playerModels[side].push(model)}
  this.ballModel=this.make3DBall();this.dynamicGroup.add(this.ballModel);
  this.extraBallModel=this.make3DBall(.72);this.dynamicGroup.add(this.extraBallModel);this.extraBallModel.visible=false;
  this.orbModels=this.s.orbs.map(o=>this.make3DOrb(o));this.orbModels.forEach(o=>this.dynamicGroup.add(o.group));
  this.camera3D.position.set(0,650,120);this.camera3D.lookAt(0,0,0);
 }
 make3DPlayer(p){
  const T=THREE,group=new T.Group(),team=this.s.teams[p.side],shirt=new T.MeshStandardMaterial({color:team.shirt,roughness:.55}),trim=new T.MeshStandardMaterial({color:team.trim,roughness:.55}),shorts=new T.MeshStandardMaterial({color:team.shorts||0x202020}),skin=new T.MeshStandardMaterial({color:0xb98261}),hair=new T.MeshStandardMaterial({color:p.i%2?0x30251e:0x171412}),shoe=new T.MeshStandardMaterial({color:0x101719});
  const sphere=(r,m,x,y,z)=>{const o=new T.Mesh(new T.SphereGeometry(r,12,10),m);o.position.set(x,y,z);o.castShadow=true;group.add(o);return o};
  const cylinder=(r1,r2,len,m,x,y,z)=>{const o=new T.Mesh(new T.CylinderGeometry(r1,r2,len,9),m);o.position.set(x,y,z);o.castShadow=true;group.add(o);return o};
  const shadow=new T.Mesh(new T.CircleGeometry(15,18),new T.MeshBasicMaterial({color:0x001006,transparent:true,opacity:.32}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.5;group.add(shadow);
  const torso=new T.Mesh(new T.CylinderGeometry(7.5,8,11,12),shirt);torso.position.y=22;torso.castShadow=true;group.add(torso);sphere(7.5,shirt,0,16.5,0);sphere(7.5,shirt,0,27.5,0);
  cylinder(7,7,7,shorts,0,12,0);sphere(5,skin,0,34,0);sphere(5.2,hair,0,36,-1.5);
  const arms=[];for(const sign of [-1,1]){const arm=cylinder(2.2,2.6,13,skin,sign*10,23,0);arm.rotation.z=sign*.22;arms.push(arm)}
  const legs=[];for(const sign of [-1,1]){const leg=cylinder(2.8,2.2,12,skin,sign*4,6,0);legs.push(leg);const boot=new T.Mesh(new T.BoxGeometry(5,3,8),shoe);boot.position.set(sign*4,1,3);boot.castShadow=true;group.add(boot)}
  group.userData={arms,legs,shadow};return group;
 }
 make3DBall(scale=1){const T=THREE,g=new T.Group(),white=new T.MeshStandardMaterial({color:0xf4f4ee,roughness:.42}),black=new T.MeshStandardMaterial({color:0x202725,roughness:.6});const core=new T.Mesh(new T.SphereGeometry(9*scale,24,18),white);core.castShadow=true;g.add(core);for(let i=0;i<5;i++){const a=i*Math.PI*2/5,patch=new T.Mesh(new T.SphereGeometry(2.5*scale,8,6),black);patch.position.set(Math.cos(a)*6*scale,Math.sin(a)*3*scale,Math.sin(a)*6*scale);g.add(patch)}return g}
 make3DOrb(o){const T=THREE,g=new T.Group(),gem=new T.Mesh(new T.IcosahedronGeometry(10,1),new T.MeshStandardMaterial({color:o.type==="VELOCIDADE"?0x72e9ff:o.type==="ESCUDO"?0x74ff83:0xffc94a,emissive:0x443300,metalness:.3,roughness:.25}));gem.castShadow=true;g.add(gem);const ring=new T.Mesh(new T.TorusGeometry(15,1.5,8,24),new T.MeshBasicMaterial({color:0xffe16b}));ring.rotation.x=Math.PI/2;g.add(ring);return{group:g,gem}}
 updateCamera(dt){
  const s=this.s,cam=this.camera,b=s.ball;
  if(!s||!b)return;
  if(cam.mode==="full"){
   cam.targetZoom=.86;
   const a=1-Math.exp(-dt*2.8);
   cam.x+=(460-cam.x)*a;cam.y+=(320-cam.y)*a;cam.zoom+=(cam.targetZoom-cam.zoom)*a;
   return;
  }
  const p=s.players[0][s.controlled]||s.players[0][0];
  const contested=s.players[1].some(q=>Math.hypot(q.x-b.x,q.y-b.y)<95);
  const focusX=contested?(p.x*.48+b.x*.52):(p.x*.62+b.x*.38);
  const focusY=contested?(p.y*.48+b.y*.52):(p.y*.62+b.y*.38);
  const attacking=Math.abs(b.x-460)>245;
  cam.targetZoom=attacking?1.08:contested?1.0:.92;
  const lookX=(b.x-p.x)*.16,lookY=(b.y-p.y)*.12;
  const a=1-Math.exp(-dt*3.4);
  const tx=clamp(focusX+lookX,80,840),ty=clamp(focusY+lookY,95,545);
  cam.x+=(tx-cam.x)*a;cam.y+=(ty-cam.y)*a;cam.zoom+=(cam.targetZoom-cam.zoom)*(1-Math.exp(-dt*2.4));
 }
 resize3D(){if(!this.renderer||!this.canvas.parentElement)return;const rect=this.canvas.getBoundingClientRect(),w=Math.max(1,Math.floor(rect.width)),h=Math.max(1,Math.floor(rect.height));this.renderer.setSize(w,h,false);this.camera3D.aspect=w/h;this.camera3D.updateProjectionMatrix()}
 draw(){
  if(!this.scene||!this.s)return;const T=THREE,s=this.s,cam=this.camera,focusX=cam.x-460,focusZ=cam.y-320,zoom=cam.zoom||1;
  this.playerModels.forEach((arr,side)=>arr.forEach((model,i)=>{const p=s.players[side][i];model.position.set(p.x-460,0,p.y-320);const speed=Math.hypot(p.vx,p.vy),angle=Math.atan2(p.vx,p.vy);model.rotation.y=angle;const swing=Math.sin(performance.now()/95+p.phase)*Math.min(1,speed/180)*.42;model.userData.legs.forEach((leg,j)=>leg.rotation.x=(j?1:-1)*swing);model.userData.arms.forEach((arm,j)=>arm.rotation.x=(j?1:-1)*swing*.65);if(side===0&&i===s.controlled){model.scale.setScalar(1.08);model.userData.shadow.material.opacity=.58}else{model.scale.setScalar(1);model.userData.shadow.material.opacity=.32}}));
  const b=s.ball;this.ballModel.position.set(b.x-460,9+(b.z||0),b.y-320);this.ballModel.rotation.x+=.04;this.ballModel.rotation.z+=.06;this.ballModel.scale.setScalar(b.r/9);
  if(s.extraBall){this.extraBallModel.visible=true;this.extraBallModel.position.set(s.extraBall.x-460,9,s.extraBall.y-320)}else this.extraBallModel.visible=false;
  while(this.orbModels.length<s.orbs.length){const o=s.orbs[this.orbModels.length],m=this.make3DOrb(o);this.orbModels.push(m);this.dynamicGroup.add(m.group)}
  this.orbModels.forEach((m,i)=>{const o=s.orbs[i];m.group.visible=!!o;if(o){m.group.position.set(o.x-460,17+Math.sin(o.phase)*3,o.y-320);m.group.rotation.y+=.035}});
  const targetX=focusX,targetZ=focusZ,baseHeight=cam.mode==="full"?650:650/zoom,back=cam.mode==="full"?120:120/zoom;
  const desired=new T.Vector3(targetX,baseHeight,targetZ+back);this.camera3D.position.lerp(desired,.10);this.camera3D.lookAt(targetX,0,targetZ);
  this.goalGroups.forEach((g,i)=>{g.position.z=this.goalCenter()-320});
  if(s.chaos?.name==="CAMPO DE GELO"){this.scene.fog.color.setHex(0x9bcbd4)}else this.scene.fog.color.setHex(0x07130f);
  this.renderer.render(this.scene,this.camera3D);
 }
 setCameraMode(mode){this.camera.mode=mode==="full"?"full":"dynamic";if(this.camera.mode==="full"){this.camera.targetZoom=1}}
 setStick(x,y){const m=Math.hypot(x,y)||1;this.stick={x:x/m*Math.min(1,m),y:y/m*Math.min(1,m)}}
 kick(){this.kickBuffer=.45}
}