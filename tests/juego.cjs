const assert = require("node:assert/strict");
const fs = require("node:fs");
const html = fs.readFileSync("index.html", "utf8");
const script = html.split("<script>")[1].split("</script>")[0];

function fakeElement() {
  return {
    innerHTML: "",
    textContent: "",
    dataset: {},
    setAttribute() {},
    removeAttribute() {},
    listeners: new Map(),
    addEventListener(event, callback) { this.listeners.set(event, callback); },
    querySelector() { return null; },
    querySelectorAll() { return []; }
  };
}

const selectors = new Map();
const listeners = new Map();
const document = {
  querySelector(selector) {
    if (!selectors.has(selector)) selectors.set(selector, fakeElement());
    return selectors.get(selector);
  },
  querySelectorAll() { return []; },
  addEventListener(event, callback) { listeners.set(event, callback); }
};
const saves = new Map();
const storage = {
  getItem(key) { return saves.get(key) || null; },
  setItem(key, value) { saves.set(key, value); }
};
const window = { addEventListener() {} };
const context = new Function("document", "window", "localStorage",
  script.replace("launchDistrito404();", "return { api: launchDistrito404(), missions, districts, codeLabs, glossary, subnetResult, runQuery, traces, traceMatches, createInfiniteMission, kit, departments, briefings };"));
const { api, missions, districts, codeLabs, glossary, subnetResult, runQuery, traces, traceMatches, createInfiniteMission, kit, departments, briefings } = context(document, window, storage);
assert.equal(missions.length, 60);
assert.equal(districts.length, 12);
assert.equal(Object.keys(glossary).length, 44);
assert.equal(api.isOpen(api.current().profile, 5), false);
assert.equal(api.economy().credits,0);
assert.equal(api.acquire("laptop-trail",true),false);
assert.equal(api.acquire("laptop-trail",false),false);
assert.equal(kit.length,55);
assert.equal(departments.length,11);
assert.equal(new Set(kit.map(item=>item.id)).size,55);
assert.ok(Object.values(briefings).flat().every(entry=>missions.some(mission=>mission.title===entry[2])));
api.selectMission(5);
assert.equal(api.current().index, 0);
function click(data) {
  listeners.get("click")({target:{closest:()=>({dataset:data,disabled:false})}});
}
assert.match(selectors.get("#app").innerHTML, /El catálogo desaparecido/);
const subnetAnswers = {
  "192.168.24.77": {network:"192.168.24.64", broadcast:"192.168.24.127"},
  "10.40.8.146": {first:"10.40.8.145", last:"10.40.8.158", hosts:"14"},
  "172.20.11.84": {network:"172.20.8.0", broadcast:"172.20.11.255", hosts:"1022"},
  "10.88.15.229": {network:"10.88.15.224", first:"10.88.15.225", last:"10.88.15.254", hosts:"30"}
};
const actualQueryAnswers = {
  inventoryOpen:{choices:[1,1,1],rows:[["Adaptador"],["Monitor"],["Sensor"]]},
  netQueue:{choices:[1,2,1],rows:[[118,5],[122,3],[104,2]]},
  slowRequests:{choices:[0,0,1],rows:[["08:32",451],["08:40",200],["08:42",283],["08:50",231]]},
  missingInventory:{choices:[2,1,0],rows:[["Estación",null],["Teclado",null]]},
  failedRequests:{choices:[1,1,2],rows:[["08:32",451],["08:42",283]]}
};
const traceAnswers = {
  count:["1","1","2","3"],
  indexes:['"norte"','"sur"',"undefined"],
  types:['"32"','"32"',"5"],
  arrays:["[2, 5]","[4, 10]"],
  queue:["2","0","1","0"],
  threshold:['"normal"','"normal"','"normal"','"alerta"']
};
function enter(i,value) {
  selectors.get("#app").listeners.get("input")({target:{dataset:{entry:String(i)},value}});
}
function chooseQuery(i,value) {
  selectors.get("#app").listeners.get("change")({target:{dataset:{query:String(i)},value:String(value)}});
}
function solve(mission, game) {
  if (mission.type === "subnet") {
    const result = subnetResult(mission.ip,mission.prefix);
    mission.targets.forEach((key, i) => {
      assert.equal(result[key],subnetAnswers[mission.ip][key]);
      enter(i,subnetAnswers[mission.ip][key]);
    });
  }
  if (mission.type === "trace") {
    const expected = traces[mission.exercise].evaluate();
    traceAnswers[mission.exercise].forEach((answer,i)=>{
      assert.ok(traceMatches(answer,expected[i]));
      enter(i,answer);
    });
  }
  if (mission.type === "query") {
    const answer = actualQueryAnswers[mission.query];
    assert.deepEqual(runQuery(mission,answer.choices).rows,answer.rows);
    answer.choices.forEach((choice,i)=>chooseQuery(i,choice));
    click({act:"preview-query"});
    assert.deepEqual(game.preview.rows,answer.rows);
  }
  if (mission.type === "route") {
    for (let j = 1; j < mission.path.length; j++) click({route:String(mission.path[j])});
    assert.deepEqual(game.route, mission.path);
  }
  if (mission.type === "logs") {
    for (const selected of mission.keys) click({log:String(selected)});
    assert.deepEqual(game.marked, mission.keys);
  }
  if (mission.type === "order") {
    for (let j=0; j<game.order.length; j++) {
      while (game.order.indexOf(j) > j) click({move:j+",-1"});
    }
    assert.ok(game.order.every((n,i)=>n===i));
  }
  if (mission.fields) for (const [i, [, , answer]] of mission.fields.entries()) click({field:i+","+answer});
  if (mission.task) {
    const lab = codeLabs[mission.task];
    const correct = lab.evaluate.map((fn, j) =>
      lab.tests.every(([, args, expected]) => Object.is(fn(...args), expected)) ? j : -1
    ).filter(j => j >= 0);
    assert.equal(correct.length, 1, mission.title);
    click({code:String(correct[0])});
  }
}
for (const [i, mission] of missions.entries()) {
  assert.equal(api.isOpen(api.current().profile, i), true, mission.title);
  click({mission:String(i)});
  const { game } = api.current();
  assert.equal(game.phase, "apply");
  solve(mission, game);
  click({act:"validate"});
  assert.equal(game.phase, "transfer", mission.title);
  click({transfer:String(mission.transfer[2])});
  click({act:"validate"});
  assert.equal(game.phase, "done", mission.title);
  assert.equal(api.current().profile.completed[i], 3, mission.title);
  assert.equal(game.creditReward,70,mission.title);
  assert.equal(api.current().profile.last, Math.min(i+1,59), mission.title);
}

const finished = JSON.parse(saves.get("distrito404-progreso-v1"));
assert.equal(Object.keys(finished.completed).length, 60);
assert.equal(Object.values(finished.completed).reduce((a,b)=>a+b,0), 180);
assert.equal(api.economy().credits,4200);
assert.ok(api.validateProfile(finished));
assert.equal(api.validateProfile({version:1, last:0, completed:{"29":3}}), null);
assert.equal(api.validateProfile({version:1, last:0, completed:{"0":9}}), null);
assert.equal(api.validateProfile({version:1, last:99, completed:{}}), null);
assert.equal(api.validateProfile({version:1, last:0, completed:[]}), null);
click({view:"practice"});
click({mission:"3"});
const {game} = api.current();
click({act:"hint"});
click({code:"0"});
click({act:"validate"});
assert.equal(game.phase, "apply");
assert.ok(game.results.some(result=>!result.ok));
solve(missions[3],game);
click({act:"validate"});
click({transfer:String(missions[3].transfer[2])});
click({act:"validate"});
assert.equal(game.stars,1);
assert.deepEqual(JSON.parse(saves.get("distrito404-progreso-v1")),finished);
click({mission:"30"});
enter(0,"192.168.24.77");
enter(1,"192.168.24.127");
click({act:"validate"});
assert.equal(api.current().game.phase,"apply");
assert.match(api.current().game.feedback.message,/Dirección de red/);
click({mission:"35"});
[1,0,1].forEach((choice,i)=>chooseQuery(i,choice));
click({act:"validate"});
assert.equal(api.current().game.phase,"apply");
assert.equal(api.current().game.preview.rows.length,6);
assert.equal(traceMatches("32","32"),false);
click({view:"campaign"});
assert.equal(api.current().index,59);
assert.match(selectors.get("#app").innerHTML, /Evaluación metropolitana/);
const oldProfile={version:1,completed:Object.fromEntries(Array.from({length:30},(_,i)=>[i,3])),last:29};
const oldStorage={getItem:()=>JSON.stringify(oldProfile),setItem(){}};
const upgraded=context(document,window,oldStorage).api;
assert.equal(upgraded.isOpen(upgraded.current().profile,30),true);
assert.equal(upgraded.isOpen(upgraded.current().profile,35),false);
assert.equal(upgraded.firstOpen(upgraded.current().profile),30);
assert.equal(upgraded.current().index,30);
assert.deepEqual(upgraded.current().profile.completed,oldProfile.completed);
console.log("60 misiones completas mediante eventos simulados, 180 estrellas, consultas con filas verificadas, trazados, subredes, práctica independiente y compatibilidad con partidas de la primera versión.");

const types = new Set();
for (const seed of [1, 12, 5321, 4294967295]) {
  const snapshots=new Set();
  for (let wave=1;wave<=500;wave++) {
    const lab=createInfiniteMission(seed,wave);
    const again=createInfiniteMission(seed,wave);
    assert.equal(JSON.stringify(lab),JSON.stringify(again));
    assert.ok(lab.transfer[1][lab.transfer[2]]);
    assert.equal(new Set(lab.transfer[1]).size,3);
    types.add(lab.type);
    snapshots.add(JSON.stringify(lab));
    if(lab.type==="route") {
      const pairs=lab.path.slice(1).map((to,i)=>[lab.path[i],to]);
      assert.ok(pairs.every(([a,b])=>lab.edges.some(([x,y])=>(a===x&&b===y)||(a===y&&b===x))));
    }
    if(lab.type==="subnet")assert.ok(Number(subnetResult(lab.ip,lab.prefix).hosts)>=2);
    if(lab.type==="query") {
      const out=runQuery(lab,lab.querySpec.answers);
      assert.deepEqual(out.columns,["ticket","latencia"]);
      assert.ok(out.rows.every((row,i)=>i===0||row[1]<=out.rows[i-1][1]));
      assert.equal(out.rows.length,Number(lab.transfer[1][lab.transfer[2]]));
    }
  }
  assert.ok(snapshots.size>400);
}
assert.equal(types.size,6);

const endlessDocument = {...document};
const endless = context(endlessDocument, window, storage).api;
click({view:"endless"});
assert.equal(endless.current().patrol.wave,1);
assert.equal(endless.current().patrol.health,3);
for(let wave=1;wave<=16;wave++) {
  const {patrolMission:m,game,patrol}=endless.current();
  assert.equal(patrol.wave,wave);
  if(m.type==="subnet")m.targets.forEach((field,i)=>enter(i,subnetResult(m.ip,m.prefix)[field]));
  else if(m.type==="trace")m.lab.evaluate().forEach((v,i)=>enter(i,JSON.stringify(v)));
  else if(m.type==="query")m.querySpec.answers.forEach((v,i)=>chooseQuery(i,v));
  else solve(m,game);
  click({act:"validate"});
  assert.equal(game.phase,"transfer");
  if(wave===2) {
    click({transfer:String((m.transfer[2]+1)%3)});
    click({act:"validate"});
    assert.equal(patrol.health,2);
    assert.equal(patrol.streak,0);
  }
  if(wave===6)click({act:"hint"});
  click({transfer:String(m.transfer[2])});
  click({act:"validate"});
  assert.equal(game.phase,"done");
  assert.ok(patrol.score>0);
  if(wave===1)assert.equal(patrol.streak,1);
  if(wave===5)assert.equal(patrol.health,3);
  if(wave===6)assert.equal(patrol.streak,0);
  click({act:"next-patrol"});
}
assert.equal(endless.current().records.wave,16);
const savedPatrol=JSON.parse(storage.getItem("distrito404-progreso-v1-infinito"));
assert.equal(savedPatrol.run.wave,17);
assert.equal(savedPatrol.records.wave,16);
const resumed=context(endlessDocument,window,storage).api;
click({view:"endless"});
assert.equal(resumed.current().patrol.wave,17);
assert.deepEqual(resumed.current().records,savedPatrol.records);
const runBefore=JSON.parse(storage.getItem("distrito404-progreso-v1-infinito"));
assert.equal(runBefore.run.health,3);
click({act:"hint"});
assert.equal(JSON.parse(storage.getItem("distrito404-progreso-v1-infinito")).run.roundHinted,true);
const m=resumed.current().patrolMission;
if(m.type==="subnet")m.targets.forEach((field,i)=>enter(i,subnetResult(m.ip,m.prefix)[field]));
else if(m.type==="trace")m.lab.evaluate().forEach((v,i)=>enter(i,JSON.stringify(v)));
else if(m.type==="query")m.querySpec.answers.forEach((v,i)=>chooseQuery(i,v));
else solve(m,resumed.current().game);
click({act:"validate"});
click({transfer:String((m.transfer[2]+1)%3)});
for(let i=0;i<3;i++)click({act:"validate"});
assert.equal(resumed.current().patrol.health,0);
assert.equal(resumed.current().game.phase,"failed");
click({act:"reset-patrol"});
assert.equal(resumed.current().patrol.wave,1);
assert.equal(resumed.current().patrol.health,3);
assert.equal(resumed.current().records.wave,16);
assert.deepEqual(JSON.parse(storage.getItem("distrito404-progreso-v1")),finished);
console.log("2.000 rondas generadas, seis familias, 16 rondas jugadas, restauración de corazones, derrota, récords y persistencia independiente.");

assert.equal(resumed.current().workshop.runs.length,1);
assert.equal(resumed.current().workshop.runs[0].waves,16);
assert.equal(resumed.economy().credits,4520);
click({view:"workshop"});
assert.match(selectors.get("#app").innerHTML,/Taller de Agente 404/);
click({buy:"laptop-trail"});
assert.equal(resumed.economy().credits,4340);
assert.equal(resumed.current().workshop.equipped.laptop,"laptop-trail");
click({buy:"laptop-trail"});
assert.equal(resumed.economy().credits,4340);
click({equip:"laptop-base"});
assert.equal(resumed.current().workshop.equipped.laptop,"laptop-base");
assert.equal(resumed.economy().credits,4340);
click({shelf:"parts"});
assert.match(selectors.get("#app").innerHTML,/SSD Centinela/);
selectors.get("#app").listeners.get("submit")({
  target:{id:"alias-form",elements:{alias:{value:"<b>Operador</b>"}}},preventDefault(){}
});
assert.match(selectors.get("#app").innerHTML,/Taller de &lt;b&gt;Operador&lt;\/b&gt;/);
click({view:"ranks"});
assert.match(selectors.get("#app").innerHTML,/Tus mejores turnos/);
click({view:"briefs"});
assert.match(selectors.get("#app").innerHTML,/Tablón tecnológico/);
click({topic:"IA"});
assert.match(selectors.get("#app").innerHTML,/Verifica las salidas con ejemplos/);
click({briefPractice:"29"});
assert.equal(resumed.current().practiceIndex,29);
assert.equal(resumed.economy().credits,4340);
assert.deepEqual(JSON.parse(storage.getItem("distrito404-progreso-v1")),finished);
const last=context(endlessDocument,window,storage).api;
assert.equal(last.economy().credits,4340);
assert.equal(last.current().workshop.name,"<b>Operador</b>");
assert.equal(last.current().workshop.runs.length,1);
console.log("55 objetos, 11 categorías, recompensas, saldo, equipamiento, bloqueo de compras duplicadas, persistencia del personaje, clasificación y 18 consejos enlazados.");
