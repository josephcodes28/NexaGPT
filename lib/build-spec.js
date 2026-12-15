const GAME_GENRES = [
  { id:"football", test:/\b(football|soccer|dream league|fifa|efootball)\b/i, name:"football", concepts:[
    ["Stadium Legends","A touch-first football career with quick matches, team selection and cup progression.","Pass, shoot, tackle, goalkeeper saves, timed halves, tournament ladder."],
    ["Street Football Rivals","Small-sided street matches with tight arenas and skill moves.","Dribbling, passing, shooting, wall rebounds, combo skill meter."],
    ["Club Manager Matchday","A tactical football game where formation and substitutions shape matches.","Team formation, player roles, stamina, substitutions, match simulation."],
    ["Penalty Masters","A focused penalty shootout game with keeper reads and shot placement.","Aim, power, curve, goalkeeper prediction, tournament rounds."],
    ["World Cup Journey","A national-team tournament with group stages and knockout matches.","Team selection, group table, match clock, knockout bracket."]
  ]},
  { id:"fighting", test:/\b(fighting|fight game|mortal kombat|combat|martial arts|boxing|wrestling)\b/i, name:"fighting", concepts:[
    ["Arena Champions","A one-on-one arena fighter with readable move sets and round-based combat.","Light/heavy attacks, block, dodge, combo timing, best-of-three rounds."],
    ["Shadow Dojo","A martial-arts duel focused on precision, counters and stamina.","Strike, guard, counter, stamina management, training challenges."],
    ["Tag Team Clash","A two-character tag fighter with assist attacks and tactical swaps.","Tag, assist, combo chains, cooldowns, team health."],
    ["Tournament of Masters","A tournament fighter with distinct character archetypes and unlockable arenas.","Character select, special meter, rounds, bracket progression."],
    ["Survival Brawl","An arena survival fighter facing waves of increasingly difficult rivals.","Enemy waves, dodge, attack, upgrades, boss encounters."]
  ]},
  { id:"shooter", test:/\b(shoot|shooter|shooting|target|fire game|fps|sniper|battle royale)\b/i, name:"shooter", concepts:[
    ["Target Ops","A precision target range with moving targets, timed challenges and accuracy scoring.","Aim, fire, reload, target priority, accuracy and time score."],
    ["Frontline Patrol","A mission-based tactical shooter with cover, objectives and enemy waves.","Move, aim, fire, reload, cover, mission objectives."],
    ["Rogue Outpost","A survival shooter defending an outpost against escalating enemy waves.","Directional movement, firing, pickups, wave progression, upgrades."],
    ["Skyline Marksman","A long-range precision challenge with wind and moving targets.","Scope, breath control, wind compensation, limited ammunition."],
    ["Arena Strike","A compact arena shooter with pickups, map hazards and round scoring.","Movement, aim, fire, dodge, weapon pickups, round timer."]
  ]},
  { id:"openworld", test:/\b(gta|open[- ]world|crime|city driving|street life|sandbox action)\b/i, name:"open-world action", concepts:[
    ["Metro District","A compact open-world city with driving, exploration and mission hubs.","Walk, drive, interact, mission objectives, minimap."],
    ["Street Syndicate","An original urban action game about rival crews and territory missions.","Explore districts, dialogue, vehicle handling, non-linear missions."],
    ["Coastal Pursuit","An open coastal map built around driving challenges and pursuit escapes.","Vehicle steering, route finding, pursuit meter, checkpoints."],
    ["City Stories","A story-led city sandbox with side activities and character progression.","Mission selection, exploration, collectibles, reputation."],
    ["Night Shift","A neon city exploration game with timed delivery and driving missions.","Drive, navigate, time trials, upgrades, unlockable zones."]
  ]},
  { id:"racing", test:/\b(racing|race game|car game|driving|motorsport|drift)\b/i, name:"racing", concepts:[
    ["Apex Circuit","A polished circuit racer with lap timing and rival ghosts.","Steer, accelerate, brake, drift, lap records."],
    ["Drift District","A score-focused drift game with linked corners and combo multipliers.","Steering, throttle, handbrake, drift chain, score zones."],
    ["Rally Frontier","A rally time trial across changing terrain and weather.","Steering, braking, checkpoints, surface grip, stage times."],
    ["Street Sprint","Short urban races with traffic awareness and nitro management.","Lane control, boost, braking, overtaking, race positions."],
    ["Endurance Cup","Longer races with tyre wear, fuel strategy and pit decisions.","Driving, pit stop, tyre choice, fuel, championship points."]
  ]}
];
const APP_TYPES = [
  {id:"banking",test:/\b(bank|banking|fintech|wallet|payment|money transfer)\b/i,name:"banking / fintech",workflows:["Account overview with clearly labelled demo balances","Transaction list with filters and details","Beneficiary management and transfer review","Security centre, device sessions and alerts","Support and audit activity"],notes:"Never collect bank passwords, PINs or live card credentials. Real money movement requires a licensed banking/payment partner and server-side authorization."},
  {id:"commerce",test:/\b(shop|shopping|e-?commerce|store|marketplace|cart|delivery)\b/i,name:"commerce",workflows:["Product catalogue and search","Product details and variants","Cart and order review","Customer orders and delivery status","Owner product and inventory management"],notes:"Payments and order fulfillment require configured payment and logistics providers; never fake payment success."},
  {id:"booking",test:/\b(booking|appointment|reservation|salon|barber|clinic|hotel)\b/i,name:"booking",workflows:["Service or resource catalogue","Availability and booking request","Customer booking history","Reschedule and cancellation rules","Owner calendar and booking management"],notes:"Live availability and confirmations require a persistent backend and configured notification provider."},
  {id:"social",test:/\b(chat|messaging|social|community|dating|forum)\b/i,name:"social / messaging",workflows:["User onboarding and profiles","Conversation list and message thread","Send, receive and delivery states","Block, report and privacy controls","Notifications and account settings"],notes:"Real-time messaging needs authenticated server connections, persistence, abuse controls and delivery handling."},
  {id:"business",test:/\b(business|crm|inventory|pos|sales|accounting|staff|management)\b/i,name:"business operations",workflows:["Business overview and key metrics","Customer and contact records","Orders, stock and service records","Income, expense and reports","Owner roles, audit trail and exports"],notes:"Persistent business data requires a database, authorization, backups and audit logging."},
  {id:"education",test:/\b(education|school|learning|course|student|classroom|quiz)\b/i,name:"education",workflows:["Course or subject catalogue","Lessons and learning progress","Quizzes with scored feedback","Student profile and saved progress","Teacher or administrator workspace"],notes:"Real student records need access controls, privacy safeguards and persistent storage."}
];
export function detectGameGenre(message=""){
  return GAME_GENRES.find(x=>x.test.test(String(message)))||{id:"adventure",name:"adventure",concepts:[
    ["Questbound","A story adventure with exploration and objective-based progression.","Explore, interact, solve objectives, collect items."],
    ["Survival Frontier","A survival challenge with resource gathering and escalating threats.","Move, gather, craft, defend, upgrade."],
    ["Mystic Trials","A skill challenge built around puzzles, timing and boss trials.","Jump, dodge, interact, solve, unlock."],
    ["Rogue Expedition","A replayable expedition with procedural encounters and upgrades.","Explore, fight, loot, choose upgrades."],
    ["Champion's Path","A progression game with challenges, rivals and unlockable stages.","Complete challenges, earn points, unlock stages."]
  ]};
}
export function makeGameFallbackConcepts(message="",dimension="game"){
  const genre=detectGameGenre(message),dim=dimension==="3d"?"3D":dimension==="2d"?"2D":"2D";
  return genre.concepts.map(([title,description,mechanics],i)=>({
    id:"game-"+(i+1),kind:"game",title,description,
    designBrief:description+" Genre: "+genre.name+". Gameplay: "+mechanics+" Build this as a genuine "+dim+" browser game, with original visual assets, readable HUD, levels and mobile touch controls.",
    dimension:dim,mechanics:mechanics.split(", ").map(x=>x.trim()),controls:["Touch controls","Keyboard controls"],
    previewHtml:dim==="3D"
      ? '<div style="position:relative;height:190px;overflow:hidden;background:linear-gradient(180deg,#101b35 0%,#324c67 55%,#d78a4b 100%);perspective:520px;color:#fff;font:10px Arial"><div style="position:absolute;inset:12px 12px auto;display:flex;justify-content:space-between;z-index:5;text-shadow:0 1px 4px #000">MISSION 01 <b>HEALTH 100 · SCORE 000</b></div><div style="position:absolute;left:8%;right:8%;bottom:-54px;height:145px;transform:rotateX(62deg) rotateZ(-7deg);background:repeating-linear-gradient(90deg,#263b35 0 38px,#385347 39px 40px),repeating-linear-gradient(0deg,transparent 0 27px,#91a48a55 28px 30px);border:2px solid #9eb39b;box-shadow:0 0 35px #0009"></div><div style="position:absolute;left:47%;bottom:48px;width:32px;height:65px;transform:translateX(-50%) rotateY(-18deg);background:linear-gradient(90deg,#17202c,#506b84 45%,#182330);border-radius:12px 12px 7px 7px;box-shadow:8px 9px 12px #0009"><i style="position:absolute;left:8px;top:-18px;width:17px;height:19px;border-radius:50%;background:linear-gradient(90deg,#7c5038,#d59b72)"></i><i style="position:absolute;left:-8px;top:22px;width:11px;height:34px;background:#26384b;transform:rotate(12deg);border-radius:8px"></i><i style="position:absolute;right:-8px;top:22px;width:11px;height:34px;background:#26384b;transform:rotate(-12deg);border-radius:8px"></i></div><div style="position:absolute;right:19%;bottom:68px;width:24px;height:38px;background:linear-gradient(90deg,#572b24,#d85e37);transform:skewY(-8deg);border-radius:8px;box-shadow:0 0 15px #ff8b4c"></div><div style="position:absolute;left:12px;bottom:12px;padding:6px 9px;background:#07111dcc;border:1px solid #ffffff55;border-radius:8px">MOVE ◀ ▶　 ACTION ●</div></div>'
      : '<div style="position:relative;height:190px;overflow:hidden;background:linear-gradient(#8fc5e9 0 58%,#dce9f2 58%);font:10px Arial;color:#14243a"><div style="position:absolute;left:10px;top:10px;padding:6px 9px;background:#10243bdc;color:white;border-radius:7px">LEVEL 01 · SCORE 000</div><div style="position:absolute;left:0;right:0;bottom:0;height:36px;background:linear-gradient(#527b42,#294b2d)"></div><div style="position:absolute;left:18%;bottom:35px;width:30px;height:48px;background:linear-gradient(90deg,#172d52,#4f83c1);border-radius:12px 12px 5px 5px;box-shadow:5px 5px 0 #172d52"><i style="position:absolute;left:7px;top:-14px;width:16px;height:16px;background:#d8a47b;border-radius:50%"></i></div><div style="position:absolute;right:22%;bottom:40px;width:27px;height:27px;background:#ffd65a;border:4px solid #fff4a8;border-radius:50%;box-shadow:0 0 18px #fff"></div><div style="position:absolute;right:8%;bottom:35px;width:30px;height:55px;background:#a54b35;clip-path:polygon(50% 0,100% 100%,0 100%)"></div><div style="position:absolute;left:12px;bottom:7px;color:white">◀ MOVE　 JUMP ▲　 ACTION ●</div></div>'
  }));
}
export function detectAppType(message=""){
  return APP_TYPES.find(x=>x.test.test(String(message)))||{id:"general",name:"general-purpose",workflows:["Onboarding and account profile","Primary task dashboard","Create, view, update and delete core records","Activity and notifications","Settings, privacy and help"],notes:"Identify any external integrations and label unconfigured services as setup required."};
}
export function makeAppFallbackConcepts(message=""){
  const type=detectAppType(message);
  const styles=[
    ["Command Centre","A dense, data-forward workspace with a strong action hierarchy."],
    ["Everyday Mobile","A calm, thumb-first experience that makes the primary task immediate."],
    ["Premium Editorial","A refined, spacious interface with rich typography and clear detail pages."],
    ["Operations Pro","A structured multi-workspace layout for repeat daily workflows."],
    ["Accessible Simple","A high-contrast, low-friction design with clear language and large controls."]
  ];
  return styles.map(([title,description],i)=>({
    id:"app-"+(i+1),kind:"app",title:type.name+" — "+title,
    description,designBrief:description+" App category: "+type.name+". Required screens and workflows: "+type.workflows.join("; ")+". Integration boundary: "+type.notes,
    screens:["Overview",...type.workflows.slice(0,4)],features:type.workflows
  }));
}
export function buildQualityContract(kind="digital product"){
  return [
    "Understand the exact product category and requested workflows before generating files.",
    "Generate in stages: requirements/specification, concepts, selected product, files, validation.",
    "Every visible interactive control must have a meaningful event handler and correct action.",
    "Validate all required files, references, syntax, routes and state transitions before marking complete.",
    "Do not claim external services, payments, messaging, authentication, persistence or multiplayer work unless implemented and tested.",
    "For frontend-only prototypes, persist only appropriate demo state and label it clearly.",
    "For backend/full-stack products, include server routes, database schema, authorization, validation, error handling, setup guide and tests.",
    "For 3D games, use actual WebGL/Three.js scene objects, camera, lighting, materials and animation; never substitute a flat mockup.",
    "For 2D games, use Canvas 2D or an equivalent 2D engine and real gameplay loops.",
    "Provide five relevant, genuinely distinct concepts; never fill missing results with unrelated generic concepts."
  ].join("\n");
}
