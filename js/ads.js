import {ADS} from "./config.js";
export class AdsManager{
 constructor(){this.matches=0}
 showMenu(){this.mount("menu")}
 showResult(){this.mount("result")}
 mount(where){if(!ADS.enabled)return;const slot=where==="menu"?ADS.web.menuSlot:ADS.web.resultSlot;if(!slot||slot==="0000000000")return;const host=document.getElementById("adMenu");if(host)host.dataset.slot=slot}
 matchFinished(){this.matches++}
 rewardedChaos(){return false}
}