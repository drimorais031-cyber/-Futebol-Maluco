import {TEAMS,teamByName} from "./teams.js";
import {AudioEngine} from "./audio.js";
import {FootballGame} from "./game.js";
import {AdsManager} from "./ads.js";
const $=id=>document.getElementById(id),audio=new AudioEngine(),ads=new AdsManager();let game=null,pointer=false,lastScore="0:0",goalTimer=null;
for(const t of TEAMS){for(const id of ["homeTeam","awayTeam"]){const o=document.createElement("option");o.value=t.name;o.textContent=t.name;$(id).append(o)}}$("awayTeam").value="Palmeiras";
function hud(v){$("homeScore").textContent=v.score[0];$("awayScore").textContent=v.score[1];$("clock").textContent=v.golden?"GOL DE OURO":Math.floor(v.time/60).toString().padStart(2,"0")+":"+Math.floor(v.time%60).toString().padStart(2,"0");const now=v.score.join(":");if(now!==lastScore){const side=v.score[0]>Number(lastScore.split(":")[0])?0:1;$("goalBanner").textContent="GOOOL! "+(side===0?v.home.name:v.away.name);$("goalBanner").hidden=false;clearTimeout(goalTimer);goalTimer=setTimeout(()=>$("goalBanner").hidden=true,1800);lastScore=now}}
function event(v){const el=$("eventBanner");if(!v){el.hidden=true;return}el.hidden=false;el.textContent="⚡ "+v.name+" · "+v.left+"s"}
function end(v){$("resultTitle").textContent=v.winner==="EMPATE"?"EMPATE":v.winner===v.home?"VITÓRIA!":"DERROTA";$("resultText").textContent=v.home+" "+v.score[0]+" x "+v.score[1]+" "+v.away;$("resultLayer").hidden=false;ads.matchFinished();ads.showResult()}
async function start(){await audio.start();const home=teamByName($("homeTeam").value),away=teamByName($("awayTeam").value);document.body.classList.add("playing");$("menu").hidden=true;$("game").hidden=false;$("resultLayer").hidden=true;$("pauseLayer").hidden=true;$("homeLabel").textContent=home.abbr+" · "+home.name;$("awayLabel").textContent=away.abbr+" · "+away.name;game=new FootballGame($("pitch"),{audio,onHud:hud,onEvent:event,onEnd:end});lastScore="0:0";$("goalBanner").hidden=true;game.start({home,away,count:+$("mode").value,difficulty:+$("difficulty").value});}
$("play").addEventListener("click",start);$("again").addEventListener("click",start);
function menu(){game?.stop();game=null;document.body.classList.remove("playing");$("game").hidden=true;$("menu").hidden=false;$("resultLayer").hidden=true;$("pauseLayer").hidden=true;event(null);audio.menuMusic();ads.showMenu()}
$("backMenu").addEventListener("click",menu);$("quit").addEventListener("click",menu);
$("cameraToggle").addEventListener("click",()=>{if(!game)return;const full=game.camera.mode!=="full";game.setCameraMode(full?"full":"dynamic");$("cameraToggle").textContent=full?"CAMPO INTEIRO":"CÂMERA DINÂMICA";$("cameraToggle").setAttribute("aria-pressed",String(full))});
$("pause").addEventListener("click",()=>{if(!game)return;game.pause();$("pauseLayer").hidden=false});$("resume").addEventListener("click",()=>{$("pauseLayer").hidden=true;game?.resume()});
$("soundToggle").addEventListener("click",async()=>{const muted=audio.toggle();if(!muted)await audio.start();$("soundToggle").textContent=muted?"🔇 SOM DESLIGADO":"🔊 SOM LIGADO";$("soundToggle").setAttribute("aria-pressed",String(!muted))});
const pad=$("pad"),stick=$("stick");function movePad(e){const r=pad.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,max=r.width*.34,m=Math.hypot(dx,dy),scale=m>max?max/m:1,x=dx*scale,y=dy*scale;stick.style.transform="translate("+x+"px,"+y+"px)";game?.setStick(x/max,y/max)}
function endPad(){pointer=false;stick.style.transform="";game?.setStick(0,0)}
pad.addEventListener("pointerdown",e=>{pointer=true;pad.setPointerCapture(e.pointerId);movePad(e)});pad.addEventListener("pointermove",e=>{if(pointer)movePad(e)});pad.addEventListener("pointerup",endPad);pad.addEventListener("pointercancel",endPad);
$("kick").addEventListener("pointerdown",e=>{e.preventDefault();game?.kick()});
if("serviceWorker"in navigator&&location.protocol.startsWith("http"))window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(console.error));
audio.menuMusic();ads.showMenu();