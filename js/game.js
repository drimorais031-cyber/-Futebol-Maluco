import {GAME} from "./config.js";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),rand=(a,b)=>a+Math.random()*(b-a);
const EVENTS=["BOLA GIGANTE","DUAS BOLAS","GOL MÓVEL","CAMPO DE GELO","VENTANIA","CHUTE CANHÃO","BOLA TURBO","GRAVIDADE LUNAR"];
export class FootballGame{
 constructor(canvas,{audio,onHud,onEvent,onEnd}={}){this.canvas=canvas;this.ctx=canvas.getContext("2d");this.audio=audio;this.onHud=onHud||(()=>{});this.onEvent=onEvent||(()=>{});this.onEnd=onEnd||(()=>{});this.W=GAME.width;this.H=GAME.height;this.camera={x:this.W/2,y:this.H/2,zoom:1,targetZoom:1,mode:"dynamic"};this.shake=0;this.keys={};this.stick={x:0,y:0};this.kickBuffer=0;this.running=false;this.paused=false;this.last=0;this.raf=0;this.fans=Array.from({length:500},(_,i)=>({x:rand(8,this.W-8),y:i<250?rand(7,70):rand(570,633),r:rand(1.5,3),phase:rand(0,6.28),side:i<250?0:1}));this.boundKey=e=>{this.keys[e.key.toLowerCase()]=true;if(e.code==="Space"){e.preventDefault();this.kickBuffer=.45}};this.boundUp=e=>{this.keys[e.key.toLowerCase()]=false}}
 start({home,away,count,difficulty}){this.stop();this.s={home,away,count,difficulty,teams:[home,away],players:[[],[]],ball:{x:460,y:320,vx:0,vy:0,r:9,owner:{side:0,i:0},z:0,vz:0},extraBall:null,score:[0,0],time:120,golden:false,over:false,chaos:null,nextChaos:18,orbTimer:5,orbs:[],controlled:0,goalMove:0,goalShield:[0,0],flash:0,wind:1,ice:0};for(let side=0;side<2;side++)for(let i=0;i<count;i++){const x=side===0?190+i*28:730-i*28,y=320+(i-(count-1)/2)*82;this.s.players[side].push(this.makePlayer(x,y,side,i))}this.running=true;this.paused=false;this.last=performance.now();window.addEventListener("keydown",this.boundKey);window.addEventListener("keyup",this.boundUp);this.audio?.matchMusic();this.raf=requestAnimationFrame(t=>this.loop(t))}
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
 draw(){
 const c=this.ctx;
 c.setTransform(1,0,0,1,0,0);
 c.clearRect(0,0,this.W,this.H);
 c.fillStyle="#17252a";c.fillRect(0,0,this.W,this.H);
 const cam=this.camera,shake=this.shake;
 const sx=shake?(Math.random()-.5)*shake:0,sy=shake?(Math.random()-.5)*shake:0;
 c.save();
 c.translate(this.W/2+sx,this.H/2+sy);
 c.scale(cam.zoom,cam.zoom);
 c.translate(-cam.x,-cam.y);
 const state=this.s,b=state.ball;c.fillStyle="#17252a";c.fillRect(0,0,this.W,this.H);this.drawCrowd();c.fillStyle="#0d3421";c.fillRect(65,75,790,490);c.fillStyle="#174d2b";c.fillRect(80,90,760,460);for(let i=0;i<10;i++){c.fillStyle=i%2?"#1b6334":"#205f32";c.fillRect(80+i*76,90,76,460)}if(state.chaos?.name==="CAMPO DE GELO"){c.fillStyle="#b9e9f366";c.fillRect(80,90,760,460)}c.strokeStyle="#f4f7e9";c.lineWidth=2.5;c.strokeRect(80,90,760,460);c.beginPath();c.moveTo(460,90);c.lineTo(460,550);c.stroke();c.beginPath();c.arc(460,320,67,0,Math.PI*2);c.stroke();c.fillStyle="#f4f7e9";c.beginPath();c.arc(460,320,3,0,Math.PI*2);c.fill();c.strokeRect(80,205,105,230);c.strokeRect(735,205,105,230);c.strokeRect(80,265,42,110);c.strokeRect(798,265,42,110);c.beginPath();c.arc(185,320,67,-Math.PI/2,Math.PI/2);c.stroke();c.beginPath();c.arc(735,320,67,Math.PI/2,Math.PI*1.5);c.stroke();for(const x of [80,840])for(const y of [90,550]){c.beginPath();c.arc(x,y,9,0,Math.PI/2);c.stroke()}c.fillStyle="#f4f7e9";for(const x of [145,775]){c.beginPath();c.arc(x,320,3,0,Math.PI*2);c.fill()}this.drawGoal(80,-1);this.drawGoal(840,1);for(let i=0;i<8;i++){c.fillStyle=i%2?"#172a31":"#273b35";c.fillRect(115+i*88,77,78,10);c.fillStyle="#efffdb";c.font="bold 8px system-ui";c.textAlign="center";c.fillText(i%2?"FUTEBOL MALUCO":"GOOOL!",154+i*88,85)}for(let side=0;side<2;side++)for(const p of state.players[side])this.drawPlayer(p);for(const o of state.orbs){const pulse=Math.sin(o.phase)*3;c.fillStyle="#ffe16b";c.shadowColor="#ffe16b";c.shadowBlur=18;c.beginPath();c.arc(o.x,o.y,11+pulse,0,Math.PI*2);c.fill();c.shadowBlur=0;c.fillStyle="#342900";c.font="bold 9px system-ui";c.textAlign="center";c.fillText(o.type==="VELOCIDADE"?"⚡":o.type==="ESCUDO"?"🛡":"🧲",o.x,o.y+3)}if(state.extraBall)this.drawBall(state.extraBall);this.drawBall(b);if(state.chaos){c.fillStyle="#fff";c.font="900 20px system-ui";c.textAlign="center";c.shadowColor="#d9ff67";c.shadowBlur=15;c.fillText("⚡ "+state.chaos.name+" · "+Math.ceil(state.chaos.left)+"s",460,122);c.shadowBlur=0}
 c.restore();
 if(this.shake>0)this.shake=Math.max(0,this.shake-0.7);
 }
 updateCamera(dt){
 const s=this.s,p=s.players[0][s.controlled],b=s.ball,cam=this.camera;
 if(cam.mode==="full"){cam.targetZoom=1;cam.x+=(this.W/2-cam.x)*Math.min(1,dt*5);cam.y+=(this.H/2-cam.y)*Math.min(1,dt*5);cam.zoom+=(1-cam.zoom)*Math.min(1,dt*4);return}
 const ballDistance=Math.hypot(p.x-b.x,p.y-b.y);
 const nearBall=ballDistance<360;
 // A câmera dá prioridade à disputa da bola, mas mantém o jogador controlado no enquadramento.
 const focusX=nearBall?p.x*.56+b.x*.44:p.x*.72+b.x*.28;
 const focusY=nearBall?p.y*.56+b.y*.44:p.y*.72+b.y*.28;
 const leadX=(p.vx+(nearBall?b.vx*.45:0))*.16;
 const leadY=(p.vy+(nearBall?b.vy*.45:0))*.14;
 const attackingArea=b.x<250||b.x>670;
 const crowded=s.players[0].some(q=>q!==p&&Math.hypot(q.x-p.x,q.y-p.y)<115)||s.players[1].some(q=>Math.hypot(q.x-p.x,q.y-p.y)<115);
 // Zoom mais perceptível: abre no meio do campo e aproxima nas disputas e ataques.
 cam.targetZoom=attackingArea?1.30:(crowded?1.25:1.18);
 const desiredX=clamp(focusX+leadX, this.W/(2*cam.targetZoom),this.W-this.W/(2*cam.targetZoom));
 const desiredY=clamp(focusY+leadY, this.H/(2*cam.targetZoom),this.H-this.H/(2*cam.targetZoom));
 const smooth=1-Math.exp(-dt*3.8);
 cam.x+=(desiredX-cam.x)*smooth;cam.y+=(desiredY-cam.y)*smooth;
 cam.zoom+=(cam.targetZoom-cam.zoom)*(1-Math.exp(-dt*2.0));
 cam.x=clamp(cam.x,this.W/(2*cam.zoom),this.W-this.W/(2*cam.zoom));
 cam.y=clamp(cam.y,this.H/(2*cam.zoom),this.H-this.H/(2*cam.zoom));
 }
 setCameraMode(mode){this.camera.mode=mode==="full"?"full":"dynamic";if(this.camera.mode==="full"){this.camera.targetZoom=1}}
 drawCrowd(){const c=this.ctx,t=performance.now()/300;
 c.fillStyle="#10191a";c.fillRect(0,0,this.W,this.H);
 // Arquibancadas em degraus, com cobertura e faixas de concreto.
 for(let row=0;row<5;row++){const y=row*14;c.fillStyle=row%2?"#344448":"#26373a";c.fillRect(0,y,this.W,13);c.fillStyle="#536267";c.fillRect(0,y+11,this.W,2)}
 for(let row=0;row<5;row++){const y=570+row*14;c.fillStyle=row%2?"#344448":"#26373a";c.fillRect(0,y,this.W,13);c.fillStyle="#536267";c.fillRect(0,y+11,this.W,2)}
 c.fillStyle="#172629";c.beginPath();c.moveTo(0,0);c.lineTo(920,0);c.lineTo(880,18);c.lineTo(40,18);c.closePath();c.fill();
 c.fillStyle="#607176";c.fillRect(0,68,920,5);c.fillRect(0,567,920,5);
 // Público em setores, com variação de cor e movimento discreto.
 for(const f of this.fans){const team=this.s.teams[f.side],yy=f.y+Math.sin(t+f.phase)*1.1;c.fillStyle="#080d10";c.beginPath();c.arc(f.x,yy+1,f.r+1,0,Math.PI*2);c.fill();c.fillStyle=(f.phase%3<1?team.shirt:f.phase%3<2?"#d7d4c7":team.trim);c.beginPath();c.arc(f.x,yy,f.r,0,Math.PI*2);c.fill()}
 c.fillStyle="#0a1717";c.fillRect(180,34,560,27);c.fillStyle="#d8ff69";c.font="900 14px system-ui";c.textAlign="center";c.fillText(this.s.home.name+"  •  FUTEBOL MALUCO  •  "+this.s.away.name,460,52);
 c.fillStyle="#d9e0d7";c.fillRect(0,72,920,3);c.fillRect(0,565,920,3);
 }
 drawGoal(x,dir){const c=this.ctx,y=this.goalCenter()-60,left=dir===1?x:x-42,right=left+42;
 // Rede com profundidade, laterais e travessão iluminado.
 c.save();c.fillStyle="#dce8e51b";c.fillRect(left,y,42,120);
 c.strokeStyle="#dce8e5a8";c.lineWidth=1;
 for(let yy=y+5;yy<y+120;yy+=8){c.beginPath();c.moveTo(left,yy);c.lineTo(right,yy);c.stroke()}
 for(let xx=left+5;xx<right;xx+=8){c.beginPath();c.moveTo(xx,y);c.lineTo(xx,y+120);c.stroke()}
 c.strokeStyle="#aebbb8";c.lineWidth=7;c.beginPath();c.moveTo(left,y);c.lineTo(right,y);c.lineTo(right,y+120);c.stroke();
 c.strokeStyle="#f8fff9";c.lineWidth=4;c.beginPath();c.moveTo(left,y);c.lineTo(left,y+120);c.moveTo(left,y);c.lineTo(right,y);c.stroke();
 c.strokeStyle="#667b78";c.lineWidth=1.2;c.strokeRect(left,y,42,120);c.restore()}
 drawPlayer(p){const c=this.ctx,t=performance.now()/1000,run=Math.min(1,Math.hypot(p.vx,p.vy)/180),step=Math.sin(t*13+p.phase)*5*run,team=this.s.teams[p.side];
 c.save();c.translate(p.x,p.y);
 // Sombra projetada e corpo com volumes, uniforme, calção e chuteiras.
 c.fillStyle="#02080670";c.beginPath();c.ellipse(2,12,15,7,0,0,Math.PI*2);c.fill();
 c.lineCap="round";c.strokeStyle="#b98261";c.lineWidth=4.5;c.beginPath();c.moveTo(-5,3);c.lineTo(-9-step*.55,12);c.moveTo(5,3);c.lineTo(9+step*.55,12);c.stroke();
 c.strokeStyle=team.shorts;c.lineWidth=6;c.beginPath();c.moveTo(-9-step*.55,10);c.lineTo(-11-step*.55,17);c.moveTo(9+step*.55,10);c.lineTo(11+step*.55,17);c.stroke();
 c.fillStyle="#171b1b";c.beginPath();c.ellipse(-12-step*.55,18,5,2.5,-.2,0,Math.PI*2);c.ellipse(12+step*.55,18,5,2.5,.2,0,Math.PI*2);c.fill();
 c.strokeStyle="#b98261";c.lineWidth=4;c.beginPath();c.moveTo(-9,-7);c.lineTo(-15,-1);c.moveTo(9,-7);c.lineTo(15,-1);c.stroke();
 const shirt=c.createLinearGradient(-12,-17,12,8);shirt.addColorStop(0,team.trim);shirt.addColorStop(.28,team.shirt);shirt.addColorStop(1,"#101b18");
 c.fillStyle=shirt;c.strokeStyle="#ffffff99";c.lineWidth=1;c.beginPath();c.roundRect(-10,-16,20,23,5);c.fill();c.stroke();
 c.fillStyle=team.trim;c.fillRect(-2,-15,4,21);c.fillStyle="#ffffff";c.font="900 8px system-ui";c.textAlign="center";c.fillText(p.number,0,-2);
 c.fillStyle="#d9a982";c.beginPath();c.arc(0,-21,6.5,0,Math.PI*2);c.fill();
 c.fillStyle=p.i%2?"#30251e":"#171412";c.beginPath();c.arc(0,-23,6.5,Math.PI,Math.PI*2);c.fill();
 c.restore();
 if(p.side===0&&p.i===this.s.controlled){c.save();c.strokeStyle="#e5ff61";c.lineWidth=2;c.setLineDash([5,4]);c.beginPath();c.ellipse(p.x,p.y+1,22,12,0,0,Math.PI*2);c.stroke();c.setLineDash([]);c.fillStyle="#e5ff61";c.beginPath();c.moveTo(p.x,p.y-39);c.lineTo(p.x-6,p.y-47);c.lineTo(p.x+6,p.y-47);c.closePath();c.fill();c.restore()}}
 drawBall(b){const c=this.ctx,z=b.z||0,r=b.r;
 c.fillStyle="#0008";c.beginPath();c.ellipse(b.x+2,b.y+7,r*1.25,Math.max(3,r*.42),0,0,Math.PI*2);c.fill();
 const ball=c.createRadialGradient(b.x-r*.35,b.y-z-r*.45,1,b.x,b.y-z,r*1.2);ball.addColorStop(0,"#ffffff");ball.addColorStop(.68,"#e6e9e4");ball.addColorStop(1,"#89928d");
 c.fillStyle=ball;c.strokeStyle="#202a28";c.lineWidth=1.3;c.beginPath();c.arc(b.x,b.y-z,r,0,Math.PI*2);c.fill();c.stroke();
 c.save();c.translate(b.x,b.y-z);c.fillStyle="#202a28";c.beginPath();c.arc(0,0,r*.27,0,Math.PI*2);c.fill();
 c.beginPath();for(let i=0;i<5;i++){const a=-Math.PI/2+i*Math.PI*2/5;c.lineTo(Math.cos(a)*r*.62,Math.sin(a)*r*.62)}c.closePath();c.fill();
 c.strokeStyle="#46514c";c.lineWidth=.8;c.beginPath();c.arc(0,0,r*.82,0,Math.PI*2);c.stroke();c.restore()}
 setStick(x,y){const m=Math.hypot(x,y)||1;this.stick={x:x/m*Math.min(1,m),y:y/m*Math.min(1,m)}}
 kick(){this.kickBuffer=.45}
}