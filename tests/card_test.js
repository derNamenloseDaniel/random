// result card after a perfect round with all codes. node card_test.js <puppeteer> <base url> <outdir>
const pp=require(process.argv[2]),base=process.argv[3],out=process.argv[4];let f=0;const ok=(c,m)=>{console.log((c?"ok   ":"FAIL ")+m);if(!c)f++;},z=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const br=await pp.launch(require("./browser.js"));
const run=async([W,m,road,w,dark])=>{const c=await br.createBrowserContext(),p=await c.newPage();const er=[];p.on("pageerror",e=>er.push(e.message));await p.emulateMediaFeatures([{name:"prefers-color-scheme",value:dark?"dark":"light"}]);await p.setViewport({width:w,height:844,deviceScaleFactor:2});await p.goto(base+`learnable-phone-codes-${W}.html?mode=${m}&view=${road?"road":"code"}`);await z(400);
await p.evaluate(r=>{setRoad(r);begin();while(live()){answer(Q.key);if(Q.ok){clearTimeout(wait);ask();}}},road);await z(200);
const r=await p.evaluate(()=>{const h=document.querySelector("#hud"),b=h.getBoundingClientRect();return{t:h.querySelector(".which").innerText.replace(/\s+/g," "),want:`${C.country} phone codes ${mode}-digit All ${Object.keys(REG[mode]).length} codes${road?" Road map":""} Difficulty ${h.querySelector(".diff b").textContent}`,s:h.innerText.includes("Perfect round"),fit:h.scrollWidth<=h.clientWidth+1&&b.left>=0&&b.right<=innerWidth}});
ok(r.t===r.want&&r.s&&r.fit&&!er.length,`${W} ${w}${dark?" dark":""}: ${r.t} ${er}`);await(await p.$("#hud")).screenshot({path:`${out}/c_${W}_${m}_${w}.png`});await c.close();};
try{(await Promise.allSettled([["argentina",2,false,1440],["argentina",3,true,390],["vietnam",2,true,1440,true],["vietnam",3,false,390,true]].map(run))).forEach(r=>r.status==="rejected"&&ok(false,r.reason.stack.slice(0,300)));}finally{await br.close();}
console.log(f?f+" FAILED":"ALL PASSED");})();
