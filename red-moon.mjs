import {PlayerMotion} from './movement.mjs';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {block, houseWidth, houseDepth, entranceZ} from './house.mjs?v=moon-wardens-1';

import {createDreamAudio} from './dream-audio.mjs';
import {weapons as gear,catalog,products,price,waveCount,waveTheme,enemyKind,bossForWave,bounty,waveBonus,ammoDropChance} from './raid-campaign.mjs?v=lilac-night-3';

const waveBreak = 25;
const within = (value,min,max) => Math.max(min,Math.min(value,max));

// Normalized keyframes from Quaternius' Animated Guns Pack, retargeted to the FPS view. See MODEL-CREDITS.md.
const fireMotion = [0,.242,.759,1,.862,.5,.138,0];
const reloadMotion = [0,.015,.062,.138,.242,.365,.5,.635,.758,.862,.938,.985,1,.938,.758,.5,.242,.062,0];
const settleMotion = [0,.062,.242,.5,.758,.938,1,.758,.242,0];
function sampleMotion(frames,progress) {
  const frame=within(progress,0,1)*(frames.length-1);
  const index=Math.floor(frame);
  return THREE.MathUtils.lerp(frames[index],frames[Math.ceil(frame)],frame-index);
}

const zombieTypes = {
  leaper:{hp:8,speed:1.68,damage:10,color:'#86a99b',size:.93},
  warden:{hp:48,speed:.75,damage:24,color:'#7d669c',size:1.51},
  walker:{hp:5,speed:1.04,damage:7,color:'#687388',size:1},
  runner:{hp:4,speed:2.12,damage:8,color:'#be815d',size:.88},
  tank:{hp:14,speed:.72,damage:17,color:'#776194',size:1.22},
};

export function createRedMoon({aspect,hud,shop,cue,onShop,onWake,volume,home,knock,audio}) {
  const mix=createDreamAudio({context:audio,volume,animalVolume:home.animalVolume,musicVolume:home.musicVolume});
  const decoded=new Map();
  const voices=new Map();
  function stopVoice(clip) {
    const source=voices.get(clip);
    if(source) { voices.delete(clip); source.stop(); }
  }
  function sound(file) {
    if(audio && !decoded.has(file)) {
      decoded.set(file,null);
      fetch(new URL(file,import.meta.url)).then(response=>{
        if(!response.ok) throw Error(response.status);
        return response.arrayBuffer();
      }).then(bytes=>audio.decodeAudioData(bytes)).then(buffer=>decoded.set(file,buffer))
        .catch(error=>console.warn('Ses örneği yüklenemedi',file,error.message));
    }
    const clip=new Audio(new URL(file,import.meta.url));
    clip.dataset.file=file;
    clip.preload='auto';
    clip.hidden=true;
    document.body.append(clip);
    return clip;
  }
  const pistolShots=Array.from({length:4},()=>sound('./raidshotpix.mp3'));
  const rifleShots=Array.from({length:5},()=>sound('./raidakburst.mp3'));
  const reloadSounds={pulse:sound('./raidpistolcock.mp3'),burst:sound('./raidriflereloadpix.mp3')};
  const emptyClick=sound('./raidclick.mp3');
  const weaponBanks={pulse:pistolShots,burst:rifleShots};
  function shotBank(id) {
    if(!weaponBanks[id]){
      const file=id==='compact'?'./raidpistolalt.mp3':'./raid-rifle.mp3';
      weaponBanks[id]=Array.from({length:3},()=>sound(file));effects.push(...weaponBanks[id]);
    }
    return weaponBanks[id];
  }
  const effects=[...pistolShots,...rifleShots,...Object.values(reloadSounds),emptyClick];
  let reloadAudio;
  let shotIndex=0;
  function playEffect(clip,gain,rate=1) {
    stopVoice(clip);
    const buffer=decoded.get(clip.dataset.file);
    if (buffer && audio.state==='running') {
      clip.pause();
      const source=audio.createBufferSource(),level=audio.createGain();
      source.buffer=buffer;
      source.playbackRate.value=rate;
      level.gain.value=volume()*gain;
      source.connect(level).connect(audio.destination);
      voices.set(clip,source);
      source.onended=()=>{
        source.disconnect(); level.disconnect();
        if(voices.get(clip)===source) voices.delete(clip);
      };
      source.start();
      return Promise.resolve();
    }
    clip.volume=volume()*gain;
    clip.playbackRate=rate;
    if (clip.currentTime) clip.currentTime=0;
    return clip.play();
  }
  const scene=new THREE.Group();
  home.scene.add(scene);
  const {yard,edges,fenceDistance,meshWire}=home.exterior;
  const originalWire=meshWire.color.clone(), originalOpacity=meshWire.opacity;
  const camera=new THREE.PerspectiveCamera(68,aspect,.045,110);
  camera.rotation.order='YXZ';
  camera.position.copy(home.camera.position);
  camera.rotation.copy(home.camera.rotation);
  scene.add(camera);
  const {doors,colliders,walls}=home;
  const front=doors.find(hinge => hinge.userData.door.id==='west');
  const moon=new THREE.Mesh(new THREE.SphereGeometry(4.4,24,12),new THREE.MeshBasicMaterial({color:'#ff5d62'}));
  moon.position.set(-39,21,entranceZ-3);
  scene.add(moon);
  const stars=[];
  for(let i=0;i<160;i++) {
    const a=i*2.39996,u=(i+.5)/160,r=60*Math.sqrt(1-u*u);
    stars.push(r*Math.cos(a),60*u+2,entranceZ+r*Math.sin(a));
  }
  scene.add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(stars,3)),
    new THREE.PointsMaterial({color:'#ffdbdb',size:.13,fog:false})));
  const blaster=new THREE.Group();
  const shell=block(.125,.14,.31,'#74768a');
  const cap=block(.145,.09,.12,'#b2e4e9');
  cap.position.set(0,.02,-.17);
  blaster.add(shell,cap);
  blaster.position.set(.28,-.25,-.56);
  camera.add(blaster);
  const weaponLight=new THREE.PointLight('#d8c9bc',.65,1.4,2);
  weaponLight.position.set(.36,.15,-.20);
  camera.add(weaponLight);
  const flash=new THREE.Group();
  const flashGeometry=new THREE.PlaneGeometry(.18,.18);
  const flashMaterial=new THREE.ShaderMaterial({
    uniforms:{strength:{value:0}},
    vertexShader:`varying vec2 vUv;
      void main() { vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`uniform float strength; varying vec2 vUv;
      void main() {
        vec2 p=abs(vUv*2.-1.);
        float spark=max(1.-length(p)*2.4, max(1.-p.x*7.-p.y,1.-p.y*8.-p.x));
        gl_FragColor=vec4(mix(vec3(1.,.38,.14),vec3(1.,.93,.66),clamp(spark*1.5,0.,1.)),max(0.,spark)*strength);
      }`,
    transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
  });
  flash.add(new THREE.Mesh(flashGeometry,flashMaterial));
  blaster.add(flash);
  flash.visible=false;
  const models=new Map();
  const modelLoader=new GLTFLoader();
  let pistolAnimation;
  let rifleMagazine;
  const rifleMuzzle=new THREE.Vector3(-.06,.046,-.285);
  function disposeZombieAsset(asset) {
    const resources=new Set();
    asset?.scene.traverse(node=>{
      if (!node.isMesh) return;
      resources.add(node.geometry);
      resources.add(node.material);
      if (node.material.map) resources.add(node.material.map);
    });
    resources.forEach(resource=>resource.dispose());
  }
  function applyWeaponModel() {
    for (const [id,model] of models) model.visible=id===weapon;
    shell.visible=cap.visible=!models.has(weapon);
  }
  const requestedModels=new Set();
  function loadWeapon(id) {
    if(requestedModels.has(id)) return;
    requestedModels.add(id);
    const file={pulse:'raidmotion',burst:'raidaknew',compact:'compact',heavy:'heavy'}[id];
    const angle=Math.PI*.56, length={pulse:.25,burst:.63,compact:.46,heavy:.59}[id];
    modelLoader.load(new URL('./models/'+file+'.glb?v=finish2',import.meta.url).href,({scene:model,animations})=>{
    if (closed) {
      disposeZombieAsset({scene:model});
      return;
    }
    const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());
    const midpoint=bounds.getCenter(new THREE.Vector3());
    const fitted=new THREE.Group();
    fitted.add(model);
    model.traverse(node=>{
      if (!node.isMesh) return;
      node.material.roughness=THREE.MathUtils.clamp(node.material.roughness,.38,.81);
      node.frustumCulled=false;
    });
    const scale=length/Math.max(size.x,size.y,size.z);
    if (id==='pulse') {
      const mixer=new THREE.AnimationMixer(model);
      const clips=Object.fromEntries(animations.map(clip=>[clip.name,mixer.clipAction(clip)]));
      pistolAnimation={mixer,clips,active:null};
    } else if(id==='burst') {
      const part=model.getObjectByName('Magazine');
      rifleMagazine={part,y:part.position.y,zRotation:part.rotation.z,scale};
      const barrel=new THREE.Box3().setFromObject(model.getObjectByName('Ak_exit'));
      barrel.getCenter(rifleMuzzle);
      rifleMuzzle.x=barrel.max.x;
      rifleMuzzle.sub(midpoint).multiplyScalar(scale).applyAxisAngle(new THREE.Vector3(0,1,0),angle);
    }
    model.position.sub(midpoint);
    fitted.rotation.y=angle;
    fitted.scale.setScalar(scale);
    models.set(id,fitted);
    blaster.add(fitted);
    applyWeaponModel();
  },undefined,()=>requestedModels.delete(id));
  }

  function posePistol(name,progress) {
    const action=pistolAnimation?.clips[name];
    if (!action) return;
    if (pistolAnimation.active!==action) {
      pistolAnimation.active?.stop();
      pistolAnimation.active=action.reset().play();
      action.paused=true;
    }
    const clip=action.getClip();
    // The source Fire clip starts with an anticipation pose before the flash.
    const start=name==='Fire' ? .265 : 0;
    action.time=THREE.MathUtils.lerp(start,clip.duration,within(progress,0,1));
    pistolAnimation.mixer.update(0);
  }
  const flashlight=new THREE.SpotLight('#fff1df',26,23,.44,.76);
  flashlight.castShadow=true;
  flashlight.shadow.mapSize.set(1024,1024);
  flashlight.shadow.camera.near=.18;
  flashlight.shadow.normalBias=.018;
  flashlight.shadow.bias=-.00015;
  flashlight.position.set(.09,-.065,-.32);
  flashlight.target.position.set(0,0,-12);
  camera.add(flashlight,flashlight.target);

  const enemies=[];
  const enemyPool=new Map();
  const dropPool=[];
  const powerPool=[];
  const drops=[];
  const falling=[];
  let knocked=false;
  const doorPoint=new THREE.Vector3(0,1.25,entranceZ);
  const traps=[];
  const ray=new THREE.Raycaster();
  ray.far=25;
  const center=new THREE.Vector2();
  const playerBox=new THREE.Box3();
  const motion=new PlayerMotion();
  const geometry=new THREE.BoxGeometry(1,1,1);
  const material=color => new THREE.MeshStandardMaterial({color,flatShading:true});
  const skin=material('#a7b192'), clothing=material('#687388');
  const outfits=Object.fromEntries(Object.entries(zombieTypes).map(([type,data])=>[type,material(data.color)]));
  const dropMaterial=material('#c8def5'), trapMaterial=material('#f0a76f');
  const trapBase=new THREE.CylinderGeometry(.29,.25,.08,12);
  const trapRing=new THREE.TorusGeometry(.20,.017,6,24);
  const trapMetal=material('#5a4c69');
  let noticeUntil=0;
  let stage='door',armed=false,injured=false,crouched=false,eyeHeight=1.59;
  let punchAt=-Infinity,hurtAt=-Infinity,fenceHealth=100,lastRepair=-Infinity;
  let supplyCharge=0,decoys=0,decoyUntil=0;
  let charmReady=false;
  let waveDamage=0,healthMax=100,nextSound=0;
  const levels=Object.create(null),owned=new Set(['pulse']);
  const decoyPoint=new THREE.Vector3();
  const buffs={double:0,infinite:0,one:0};
  const groundStains=[],stainTint=material('#542c32');
  const wetGround=new THREE.CircleGeometry(1,9);
  const fist=new THREE.Group();
  const sleeve=block(.09,.10,.17,'#645872'),glove=block(.088,.085,.11,'#c09380');
  glove.position.set(0,.01,-.095);
  fist.add(sleeve,glove);
  camera.add(fist);
  function nearestThreat(point) {
    let nearest=null,min=Infinity;
    for(const enemy of enemies) {
      const pos=enemy.group.position,d=pos.distanceToSquared(point);
      if(d<min){min=d;nearest=pos;}
    }
    return nearest;
  }
  function makeStation(id,x,z,tint) {
    const group=new THREE.Group();
    const crate=block(.73,.45,.5,'#35333b'),strip=block(.75,.07,.52,tint);
    crate.position.y=.23; strip.position.y=.39;
    const lid=block(.77,.075,.54,'#735c66');
    lid.position.y=.46;group.add(lid);
    for(const sx of [-.24,.24]){
      const strap=block(.054,.47,.516,'#846f75');
      strap.position.set(sx,.24,0);group.add(strap);
      const latch=block(.08,.095,.03,'#efc59b');
      latch.position.set(sx,.38,.272);group.add(latch);
    }
    const grip=block(.22,.045,.065,'#4b424e');
    grip.position.y=.55;group.add(grip);
    for(const sx of [-.09,.09]){
      const foot=block(.035,.08,.045,'#4b424e');
      foot.position.set(sx,.515,0);group.add(foot);
    }
    const marker=new THREE.Mesh(new THREE.OctahedronGeometry(.13),new THREE.MeshBasicMaterial({color:tint}));
    marker.position.y=.78; group.add(crate,strip,marker);group.position.set(x,0,z);
    group.userData.id=id;scene.add(group);return group;
  }
  const stations={
    supply:makeStation('supply',-2.7,entranceZ,'#f1c494'),
  };
  for(const station of Object.values(stations)) station.visible=false;
  const stationHints={supply:'E · Yardım sandığını aç'};
  function nearStation(){
    for(const station of Object.values(stations)) if(station.visible && Math.hypot(camera.position.x-station.position.x,camera.position.z-station.position.z)<1.85) return station;
    return null;
  }
  let wave=0, health=100, ammo=gear.pulse.magazine, reserve=24, credits=0, trapCount=0, score=0;
  let weapon='pulse', shield=0, snackCount=0,  fenceReinforced=false;
  let breakLeft=0, remaining=0, spawnDelay=0, clock=0, nextShot=0, nextHurt=0;
  let jump=0, wasJump=false, closed=false, paused=false, hitUntil=0;
  let triggerHeld=false, reloadUntil=0, stride=0, walkCycle=0;
  let shotAt=-Infinity, emptyAt=-Infinity, equipAt=-Infinity;
  const cards=new Map(),grid=shop.querySelector('.raid-shop-grid');
  grid.replaceChildren();
  for(const sectionName of [...new Set(catalog.map(entry=>entry[1]))]) {
    const heading=document.createElement('h3');heading.textContent=sectionName;heading.className='raid-shop-group';grid.append(heading);
    for(const [id,section,title,description,,icon] of catalog) {
      if(section!==sectionName) continue;
      const card=document.createElement('button'),symbol=document.createElement('i'),name=document.createElement('span');
      const effect=document.createElement('small'),cost=document.createElement('b'),status=document.createElement('small');
      card.type='button';card.dataset.buy=id;symbol.textContent=icon;symbol.setAttribute('aria-hidden','true');
      name.textContent=title;effect.textContent=description;status.className='raid-shop-reason';
      name.append(effect,status);card.append(symbol,name,cost);grid.append(card);cards.set(id,{card,cost,status});
      card.onclick=()=>buy(id);
    }
  }
  shop.querySelector('#raid-shop-time').max=waveBreak;
  const read=id=>hud.querySelector(id);
  const waveLabel=read('.raid-wave strong'), enemiesLabel=read('#raid-enemies'), notice=read('#raid-notice');
  const hpLabel=read('#raid-health'), healthBar=read('#raid-health-bar'), shieldLabel=read('#raid-shield');
  const weaponLabel=read('#raid-weapon'), ammoLabel=read('#raid-ammo'), reloadHint=read('#raid-reload-hint');
  const creditsLabel=read('#raid-credits'), itemsLabel=read('#raid-items'), controls=read('#raid-controls');
  const shopTime=shop.querySelector('#raid-shop-time'), shopOutput=shop.querySelector('output');
  const shopNote=shop.querySelector('#raid-shop-note');
  const setText=(node,value)=>{if(node.textContent!==value) node.textContent=value;};
  const pulse=(node)=>{node.dataset.motion=node.dataset.motion==='a' ? 'b' : 'a';};
  function purchaseProblem(kind) {
    if(!products[kind]) return 'Ürün bulunamadı.';
    if(gear[kind] && owned.has(kind)) return 'Silah sende';
    const unlock=gear[kind]?.unlock ?? (kind==='power' ? 4 : 1);
    if(gear[kind] && wave+1<unlock) return unlock+'. dalgaya girerken açılır';
    if(!gear[kind] && wave<unlock) return 'Dalga '+unlock+' gerekli';
    if(kind==='heal' && health>=healthMax) return 'Can dolu';
    if(kind==='fence' && fenceHealth>=100) return 'Çit sağlam';
    if(kind==='shield' && shield>=3) return 'Kalkan dolu';
    if(kind==='loader' && levels.loader>=4) return 'Son kademe';
    if(kind==='charm' && levels.charm) return charmReady?'Muska takılı':'Bu rüyada kullanıldı';
    if(credits<price(kind,wave,levels)) return (price(kind,wave,levels)-credits)+' jeton eksik';
    return '';
  }
  const tell=(value,seconds=3) => {
    notice.dataset.kind=value.includes('jeton')?'reward':value.includes('kritik')?'danger':value.includes('alındı')?'gear':value.startsWith('Dalga')?'wave':'hint';
    setText(notice,value);
    pulse(notice);
    if (stage==='shop') setText(shopNote,value);
    noticeUntil=clock+seconds;
  };
  const setShop=(open) => {
    triggerHeld=false;
    reloadUntil=0;
    stopVoice(reloadAudio);
    reloadAudio?.pause();
    reloadAudio=undefined;
    shop.hidden=!open;
    onShop(open);
  };
  function buy(kind,field=false) {
    if ((stage!=='shop' && !field) || paused) return;
    const reason=purchaseProblem(kind);
    if (reason) return tell(reason);
    credits-=price(kind,wave,levels);
    levels[kind]=(levels[kind]||0)+1;
    if(kind==='decoy') decoys++;
    if(kind==='charm') charmReady=true;
    if(kind==='fence') fenceHealth=100;
    if (kind==='ammo') reserve+=18;
    if (kind==='heal') health=Math.min(healthMax,health+36);
    if (kind==='trap') trapCount++;
    if (kind==='shield') shield=Math.min(3,shield+2);
    if (kind==='snack') snackCount++;
    if (kind==='fence') {
      fenceReinforced=true;
      meshWire.color.set('#f7d2b4');
      meshWire.opacity=.9;
    }
    if (gear[kind]) equipWeapon(kind);
    cue('pickup');
    tell(products[kind].title+' alındı');
    renderHud();
  };
  function equipWeapon(id) {
    loadWeapon(id); owned.add(id);weapon=id;equipAt=clock;shotAt=emptyAt=-Infinity;reloadUntil=0;
    ammo=gear[id].magazine;reserve+=gear[id].magazine;applyWeaponModel();
    tell(gear[id].label+' alındı');
  }
  function callSupply(rounds) {
    supplyCharge=rounds;stations.supply.visible=true;stations.supply.position.y=6;
  }
  function useStation(station) {
    const id=station.userData.id;
    if(id==='supply') {
      if(station.position.y>.7) return tell('Sandık alçalıyor…');
      if(!armed){
        armed=true;equipWeapon('pulse');stage='wave';startWave();
        Object.values(stations).forEach(s=>s.visible=true);tell('Glock alındı · Dalga 1',3);
      } else {reserve+=supplyCharge;tell('İkmal · +'+supplyCharge+' mermi');}
      station.visible=false;supplyCharge=0;return;
    }

  }
  shop.querySelector('#red-moon-next').onclick=() => {if(stage==='shop' && !paused) startWave();};
  const shape=(parent,mat,w,h,d,x,y,z) => {
    const mesh=new THREE.Mesh(geometry,mat);
    mesh.scale.set(w,h,d);
    mesh.position.set(x,y,z);
    parent.add(mesh);
    return mesh;
  };
  const hitProxyMaterial=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});
  const magazineEdge=new THREE.MeshStandardMaterial({color:'#8e969c',metalness:.55,roughness:.56});
  const furShape=new THREE.SphereGeometry(1,18,14);
  const furPalette=['#9691a7','#443c53','#fff0df','#d99ab1','#291f33','#ffc9ef'].map(color=>
    new THREE.MeshStandardMaterial({color,roughness:.94,emissive:color,emissiveIntensity:.15}));
  const hostileEyes=new THREE.MeshStandardMaterial({color:'#ed2947',emissive:'#ff1735',emissiveIntensity:1.45,roughness:.32});
  const crystalGeometry=new THREE.OctahedronGeometry(1);
  const bossGems=[10,20,30].map(w=>{
    const color=bossForWave(w).color;
    return new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.65,roughness:.29});
  });
  function makeRaccoon(group,type,boss) {
    function oval(parent,shade,x,y,z,w,h,d) {
      const mesh=new THREE.Mesh(furShape,shade===0 && type!=='walker' ? outfits[type] : furPalette[shade]);
      mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
    }
    oval(group,0,0,.47,-.04,.34,.35,.45);
    const head=new THREE.Group();head.position.set(0,.83,.27);group.add(head);
    oval(head,0,0,0,0,.39,.32,.3);
    for(const side of [-1,1]){
      oval(head,0,side*.26,.24,-.02,.11,.15,.08);
      oval(head,3,side*.26,.25,.038,.066,.09,.035);
      oval(head,2,side*.19,-.07,.17,.18,.12,.13);
      oval(head,1,side*.15,.018,.234,.156,.103,.075).rotation.z=side*.21;
      oval(head,4,side*.145,.035,.304,.045,.052,.025).material=hostileEyes;
      oval(head,2,side*.145-.01,.053,.327,.013,.014,.009);
    }
    oval(head,2,0,-.071,.284,.124,.09,.082);
    oval(head,4,0,-.046,.354,.055,.034,.031);
    const tail=new THREE.Group();tail.position.set(0,.41,-.32);group.add(tail);
    for(let i=0;i<6;i++){
      const radius=.14+.035*Math.sin(i*Math.PI/5);
      oval(tail,i%2?1:0,i*.035,i*.072,-i*.104,radius,radius,.147);
    }
    if(type==='runner'){
      head.position.y-=.1;
      for(const side of [-1,1]) oval(head,5,side*.26,.03,-.16,.065,.055,.24);
      tail.scale.set(.75,.75,1.3);
    } else if(type==='tank'){
      for(const side of [-1,1]) oval(group,1,side*.28,.62,.04,.19,.21,.28);
      oval(group,2,0,.61,.18,.34,.24,.25);
    } else if(type==='leaper'){
      for(const side of [-1,1]){
        oval(head,0,side*.23,.34,-.06,.09,.22,.075);
        oval(group,0,side*.24,.34,-.26,.17,.24,.2);
      }
      tail.rotation.x=.38;
    } else if(type==='warden'){
      const mantle=boss.variant===1;
      for(const side of [-1,1]){
        for(let i=0;i<3;i++){
          const gem=new THREE.Mesh(crystalGeometry,bossGems[boss.variant]);
          const parent=mantle?group:head;
          gem.position.set(side*(mantle?.34:.17+i*.061),mantle?.66+i*.025:.25+i*.042,mantle?.12-i*.13:-.02-i*.044);
          gem.scale.set(.075,.12+i*.04+(boss.variant===2?.08:0),.075);
          gem.rotation.z=-side*(mantle?.95:.2+i*.13);
          parent.add(gem);
        }
        oval(group,2,side*.29,.64,.12,.16,.23,.16);
      }
      oval(group,1,0,.65,-.18,.44,.29,.42);
    }
    const legs=[-.19,.19].flatMap(x=>[-.24,.24].map(z=>oval(group,1,x,.18,z,.103,.17,.125)));
    group.userData.parts={legs,arms:[],proxy:[...group.children],head,tail};
  }
  function spawn(first=false) {
    const order=remaining;
    const type=first ? 'walker' : enemyKind(wave,order);
    const stats=zombieTypes[type];
    const outfit=type==='walker' ? clothing : outfits[type];
    const boss=type==='warden'?bossForWave(wave):null;
    const poolKey=boss?'warden-'+boss.variant:type;
    const reserve=enemyPool.get(poolKey);
    const recycled=reserve?.pop();
    const group=recycled?.group??new THREE.Group();
    group.rotation.set(0,0,0);group.scale.setScalar(stats.size);
    if(!recycled){
    makeRaccoon(group,type,boss);
    }
    const {legs,arms,proxy}=group.userData.parts;
    const [axis,line,from,to,out]=edges[(wave+order)%edges.length];
    const at=THREE.MathUtils.lerp(from,to,.18+Math.random()*.64);
    const depth=8+Math.random()*3;
    group.position.set(first ? -1.55 : axis==='x' ? line+out*depth : at,0,
      first ? entranceZ : axis==='x' ? at : line+out*depth);
    group.rotation.y=Math.PI/2;
    const entry={...recycled,group,legs,arms,proxy,crossed:false,stagger:0,slowUntil:0,waypoint:null,pose:null,animation:null,indoorRoute:null,hp:first ? 4 : stats.hp+Math.min(5,Math.floor(wave/4))+(type==='tank' ? Math.min(4,Math.floor(wave/4)) : 0),first,stats,type};
    entry.poolKey=poolKey;
    entry.boss=boss;
    if(boss){
      entry.hp=boss.hp;entry.nextRush=clock+3;entry.rushStart=Infinity;
      tell(boss.name+' avluya girdi',3);
    }
    enemies.push(entry);

    scene.add(group);

  }
  function defeat(enemy) {
    enemy.mixer?.stopAllAction();
    falling.push({enemy,born:clock,baseY:enemy.group.position.y,side:Math.random()<.5 ? -1 : 1});
    enemies.splice(enemies.indexOf(enemy),1);
    const reward=(enemy.first ? 1 : bounty[enemy.type])*(clock<buffs.double ? 2 : 1);
    mix.cue('twinkle',enemy.group.position,enemy.type);
    
    credits+=reward;
    tell('+'+reward+' jeton',.95);
    score++;
    if(!enemy.first && wave>1 && score%12===0) {
      const buff=['double','one','infinite','clear'][Math.floor(Math.random()*4)];
      const token=powerPool.pop()??new THREE.Mesh(new THREE.OctahedronGeometry(.15),new THREE.MeshBasicMaterial({color:'#ebaaec'}));
      token.position.copy(enemy.group.position);scene.add(token);
      drops.push({mesh:token,born:clock,y:.6,buff,rounds:0});
    }
    const lowAmmo=ammo+reserve<gear[weapon].magazine;
    if (!enemy.first && Math.random()>=ammoDropChance(enemy.type,lowAmmo)) return;
    const rounds=3+Math.floor(Math.random()*4)+(enemy.type==='tank' ? 2 : 0)+(lowAmmo ? 2 : 0);
    const drop=dropPool.pop()??new THREE.Group();
    if(!drop.children.length){
    shape(drop,dropMaterial,.083,.19,.052,-.016,.09,0).rotation.z=-.18;
    shape(drop,dropMaterial,.084,.10,.052,.009,.218,0).rotation.z=-.04;
    shape(drop,magazineEdge,.103,.023,.065,-.032,.014,0);
    shape(drop,magazineEdge,.034,.024,.038,.012,.271,0);
    }
    drop.position.copy(enemy.group.position);
    scene.add(drop);
    drops.push({mesh:drop,born:clock,y:drop.position.y+.62,rounds});
  }
  function startShop() {
    stage='shop';
    breakLeft=waveBreak;
    const bonus=waveBonus(wave)+(waveDamage===0 ? 1 : 0);
    credits+=bonus;
    tell('Dalga tamamlandı · +'+bonus+' jeton'+(waveTheme(wave+1)?' · Sırada '+waveTheme(wave+1):''),5);
    setShop(true);
  }
  function startWave() {
    stage='wave';
    wave++;
    home.exterior.setEclipse?.(waveTheme(wave)==='Tutulma');
    remaining=waveCount(wave);
    waveDamage=0;
    if(wave===4) loadWeapon('burst');
    if(wave%4===0) callSupply(18);
    spawnDelay=wave===1 ? 2.1 : 1.1;
    tell('Dalga '+wave+' · '+(waveTheme(wave)||'Hasarsız bitir: +1 jeton'));
    setShop(false);
  }
  function shoot() {
    if (paused) return;
    if (!['duel','wave'].includes(stage) || clock<nextShot || reloadUntil) return;
    if(!armed) return punch();
    nextShot=clock+gear[weapon].cooldown;
    if (!ammo) {
      emptyAt=clock;
      playEffect(emptyClick,.38).catch(()=>{});
      tell(reserve ? 'Şarjör boş · R ile doldur' : 'Yedek mermi kalmadı');
      return;
    }
    if(clock>=buffs.infinite) ammo--;
    shotAt=clock;
    const shots=shotBank(weapon);
    const take=shotIndex++ % shots.length;
    const clip=shots[take];
    playEffect(clip,weapon==='burst' ? .47 : .49,[1,.97,1.035,.99][shotIndex%4]).catch(()=>{
      if(!closed && !paused && volume()>0) cue('shot');
    });
    poseWeapon();
    damageAim(gear[weapon].damage+(levels.power||0),25);
  }
  function punch(){
    if(paused || !['duel','wave'].includes(stage) || clock<punchAt+.46) return;
    punchAt=clock;
    mix.cue('swing',camera.position);
    damageAim(1,1.9,true);
  }
  function leaveMark(position) {
    let mark=groundStains.find(mark=>!mark.visible);
    if(!mark && groundStains.length<18){
      mark=new THREE.Mesh(wetGround,stainTint.clone());
      mark.material.transparent=true;mark.material.depthWrite=false;
      mark.rotation.x=-Math.PI/2;scene.add(mark);groundStains.push(mark);
    }
    if(!mark) mark=groundStains.reduce((a,b)=>a.userData.at<b.userData.at?a:b);
    mark.visible=true;mark.userData.at=clock;mark.position.set(position.x,.012,position.z);
    mark.scale.set(.22,.15,1);
  }
  function damageAim(damage,reach,melee=false){
    home.scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    ray.setFromCamera(center,camera);
    const hit=ray.intersectObjects([...walls,...doors,...home.items.map(item=>item.mesh),...enemies.flatMap(enemy=>enemy.proxy)],true)[0];
    if (!hit || hit.distance>reach) return;
    let root=hit.object;
    while (root.parent && root.parent!==scene) root=root.parent;
    const enemy=enemies.find(entry=>entry.group===root);
    if (enemy) {
      hitUntil=clock+.14;
      enemy.stagger=clock+(damage>3?.32:.19);
      mix.cue('bop',enemy.group.position,enemy.type);
      const boosted=!melee && clock<buffs.one;
      const impact=boosted ? (enemy.boss ? damage*2 : enemy.hp) : damage;
      if ((enemy.hp-=impact)<=0) defeat(enemy);
    }
  }
  function trigger(held) {
    if (held && !triggerHeld) shoot();
    triggerHeld=held && !paused && ['duel','wave'].includes(stage);
  }
  function interact() {
    if(stage==='shop') return;
    const station=nearStation();
    if(station) return useStation(station);
    if(stage==='wave' && fenceHealth<100 && fenceDistance(camera.position.x,camera.position.z)<1.2){
      if(clock-lastRepair>1.5/(1+(levels.repair||0)*.35)){
        lastRepair=clock;fenceHealth=Math.min(100,fenceHealth+12);tell('Çit onarıldı');
      }
      return;
    }
    if (stage!=='door' || Math.hypot(camera.position.x,camera.position.z-entranceZ)>3.2) {
      ray.setFromCamera(center,camera);
      const hit=ray.intersectObjects([...walls,...doors,...home.items.map(item=>item.mesh)],true)[0];
      if (hit && hit.distance<2.4) {
        let node=hit.object;
        while (node && !node.userData.door) node=node.parent;
        if (node) home.toggleDoor(node,camera);
      }
      return;
    }
    if (!front.userData.door.open) home.toggleDoor(front,camera);
    if (!front.userData.door.open) return;
    stage='duel';
    if(enemies[0]) { mix.cue('warning',enemies[0].group.position); nextSound=clock+1.5; }
    tell('Sol tık · Yakından yumruk at');
  }
  function action(code) {
    if (paused) return;
    if(code==='Space') motion.jump();
    if(code==='KeyC') crouched=!crouched;
    if(code==='KeyB') punch();
    if(code==='KeyG' && stage==='wave' && decoys){decoys--;decoyPoint.copy(camera.position);decoyUntil=clock+8;tell('Yankı yemi etkin');}
    if (code==='KeyX') shoot();
    if (code==='KeyE') interact();
    if (armed && code==='KeyR' && ['duel','wave'].includes(stage) && reserve && ammo<gear[weapon].magazine && !reloadUntil) {
      reloadUntil=clock+gear[weapon].reload/(1+(levels.loader||0)*.16);
      reloadAudio=reloadSounds[weapon]??reloadSounds.burst;
      if (reloadAudio) playEffect(reloadAudio,.58,1+(levels.loader||0)*.16).catch(()=>{});
      tell('Şarjör değişiyor…',gear[weapon].reload);
    }
    if (code==='KeyV' && stage==='wave' && snackCount && health<healthMax) {
      snackCount--;
      health=Math.min(healthMax,health+22);
      cue('pickup');
      tell('Enerji atıştırmalığı yedin.');
    }
    if (stage==='shop') {
      const kind={Digit1:'ammo',Digit2:'heal',Digit3:'trap'}[code];
      if (kind) buy(kind);
      if (code==='Enter') startWave();
    }
    if (code==='KeyF' && stage==='wave' && trapCount) {
      trapCount--;
      const pad=new THREE.Group();
      const base=new THREE.Mesh(trapBase,trapMetal);
      base.position.y=.045;pad.add(base);
      const ring=new THREE.Mesh(trapRing,trapMaterial);
      ring.rotation.x=Math.PI/2;ring.position.y=.098;pad.add(ring);
      for(let i=0;i<3;i++){
        const gem=new THREE.Mesh(crystalGeometry,bossGems[2]);
        const a=i*2*Math.PI/3;gem.position.set(.21*Math.cos(a),.125,.21*Math.sin(a));
        gem.scale.set(.044,.084,.044);pad.add(gem);
      }
      pad.position.set(camera.position.x,0,camera.position.z);
      traps.push(pad);
      scene.add(pad);
      tell('Işık kapanı kuruldu.');
    }
  }
  function move(dt,keys) {
    const space=keys.has('Space');
    if(space && !wasJump) motion.jump();
    wasJump=space;
    motion.step(dt,keys,camera.rotation.y,crouched,2.65,4.9+(levels.sprint||0)*.4,4.8+(levels.boots||0)*.22);
    jump=motion.height;
    const blocked=(x,z) => {
      if(x<yard.west-2.5 || x>yard.east+2.5 || z<yard.north-2.5 || z>yard.south+2.5) return true;
      if(fenceDistance(x,z)<.23 && jump<.74) return true;
      playerBox.min.set(x-.22,jump,z-.22);
      playerBox.max.set(x+.22,jump+1.75,z+.22);
      return colliders.some(box=>box.intersectsBox(playerBox)) || doors.some(d=>d.userData.door.bounds.intersectsBox(playerBox)) || home.blocksFurniture(playerBox);
    };
    const {x,z}=camera.position;
    if (!blocked(x+motion.x*dt,z)) camera.position.x+=motion.x*dt;
    if (!blocked(camera.position.x,z+motion.z*dt)) camera.position.z+=motion.z*dt;
    eyeHeight=THREE.MathUtils.damp(eyeHeight,crouched?.99:1.59,12,dt);
    camera.position.y=eyeHeight+jump;
    const speedOnGround=jump===0 ? Math.hypot(camera.position.x-x,camera.position.z-z)/dt : 0;
    stride=THREE.MathUtils.damp(stride,Math.min(1,speedOnGround/4),13,dt);
    walkCycle+=speedOnGround*dt*8;
  }
  const houseFootprint=new THREE.Box3(new THREE.Vector3(-.26,-1,-.26),new THREE.Vector3(houseWidth+.26,1,houseDepth+.26));
  const routeRay=new THREE.Ray(), intersection=new THREE.Vector3();
  const corners=[[-.7,-.7],[houseWidth+.7,-.7],[houseWidth+.7,houseDepth+.7],[-.7,houseDepth+.7]]
    .map(([x,z])=>new THREE.Vector3(x,0,z));
  const doorstep=new THREE.Vector3(-.68,0,entranceZ);
  function outsideWaypoint(from,end) {
    const points=[from,...corners,end];
    const cost=points.map(()=>Infinity), previous=points.map(()=>-1), seen=new Set();
    cost[0]=0;
    for(let step=0;step<points.length;step++) {
      let i=-1;
      for(let j=0;j<points.length;j++) if(!seen.has(j) && (i<0 || cost[j]<cost[i])) i=j;
      if(i<0 || !Number.isFinite(cost[i])) break;
      if(i===points.length-1) {
        while(previous[i]>0) i=previous[i];
        return points[i];
      }
      seen.add(i);
      for(let j=1;j<points.length;j++) {
        if(seen.has(j)) continue;
        const length=points[i].distanceTo(points[j]);
        routeRay.origin.copy(points[i]);
        routeRay.direction.subVectors(points[j],points[i]).normalize();
        const hit=routeRay.intersectBox(houseFootprint,intersection);
        if(hit && hit.distanceTo(points[i])<length-.015) continue;
        if(cost[i]+length<cost[j]) {
          cost[j]=cost[i]+length;
          previous[j]=i;
        }
      }
    }
    return end;
  }
  function updateEnemies(dt) {
    for (const enemy of enemies) {
      const {group}=enemy;
      const {x,z}=clock<decoyUntil ? decoyPoint : camera.position;
      const indoors=x>-.26 && x<houseWidth+.26 && z>-.26 && z<houseDepth+.26;
      const outside=group.position.x<-.26 || group.position.z<-.26 || group.position.x>houseWidth+.26 || group.position.z>houseDepth+.26;
      let targetX=x,targetZ=z;
      if (!enemy.first && outside) {
        if (!enemy.waypoint || clock>=enemy.nextRoute) {
          const nearDoor=group.position.distanceToSquared(doorstep)<.38;
          const next=indoors && nearDoor ? new THREE.Vector3(.55,0,entranceZ) :
            outsideWaypoint(new THREE.Vector3(group.position.x,0,group.position.z),
              indoors ? doorstep : new THREE.Vector3(x,0,z));
          enemy.waypoint=next;
          enemy.nextRoute=clock+.23;
        }
        targetX=enemy.waypoint.x;
        targetZ=enemy.waypoint.z;
      } else if (!enemy.first && !indoors) {
        targetX=doorstep.x;
        targetZ=entranceZ;
      }
      const dx=targetX-group.position.x,dz=targetZ-group.position.z;
      const distance=Math.hypot(dx,dz);
      const wiringSlow=fenceReinforced && fenceDistance(group.position.x,group.position.z)<.85 ? .52 : 1;
      const ingress=!enemy.first && (group.position.x<yard.west || group.position.x>yard.east ||
        group.position.z<yard.north || group.position.z>yard.south);
      let bossPace=1;
      if(enemy.boss){
        const b=enemy.boss;
        if(clock>=enemy.nextRush && Math.hypot(x-group.position.x,z-group.position.z)<8){
          enemy.rushStart=clock+b.windup;enemy.nextRush=enemy.rushStart+b.rush+4.4;
          mix.cue('warning',group.position);
        }
        if(clock>=enemy.rushStart-b.windup && clock<enemy.rushStart) bossPace=0;
        else if(clock>=enemy.rushStart && clock<enemy.rushStart+b.rush) bossPace=b.speed;
      }
      const pace=bossPace*(enemy.first ? .82 : enemy.stats.speed+Math.min(.52,(wave-1)*.065))*wiringSlow*(ingress ? 1.55 : 1);
      if (clock>=(enemy.stagger||0) && (distance>.75 || (!enemy.first && outside))) {
        const step=Math.min(dt*pace*(clock<(enemy.slowUntil||0) ? .38 : 1),distance);
        if (distance>.001) {
          const nx=group.position.x+dx/distance*step,nz=group.position.z+dz/distance*step;
          if((outside && (nx<-.4 || nz<-.4 || nx>houseWidth+.4 || nz>houseDepth+.4)) || home.canStand(nx,nz)) group.position.set(nx,group.position.y,nz);
          else {
            if(clock>=(enemy.nextIndoor??0)){
              enemy.indoorRoute=home.route(new THREE.Vector2(group.position.x,group.position.z),new THREE.Vector2(targetX,targetZ));
              enemy.nextIndoor=clock+1.2;
            }
            const node=enemy.indoorRoute?.[0];
            if(node){const ax=node.x-group.position.x,az=node.y-group.position.z,span=Math.hypot(ax,az);
              const part=Math.min(1,step/Math.max(span,.001));
              const x=group.position.x+ax*part,z=group.position.z+az*part;
              if(home.canStand(x,z))group.position.set(x,group.position.y,z);
              if(part===1)enemy.indoorRoute.shift();
            }
          }
          group.rotation.y=Math.atan2(dx,dz);
        }
      }
      group.position.y=Math.max(0,1-fenceDistance(group.position.x,group.position.z)/.75)*.92;
      if(enemy.type==='leaper'){
        const arc=Math.max(0,Math.sin(clock*4+group.id))**4;
        if(arc>.12 && !enemy.hopping) mix.cue('hop',group.position,enemy.type);
        enemy.hopping=arc>.12;
        group.position.y+=.58*arc;
      }
      if(!enemy.crossed && group.position.y>.46 && fenceDistance(group.position.x,group.position.z)<.55){
        enemy.crossed=true;fenceHealth=Math.max(0,fenceHealth-6);if(!fenceHealth)fenceReinforced=false;
      }
      if(clock>=nextSound && group.position.distanceToSquared(camera.position)<80){
        nextSound=clock+5+Math.random()*1.5;mix.cue('yowl',group.position,enemy.type);
      }
      for(const other of enemies){
        if(other===enemy)continue;
        const dx=group.position.x-other.group.position.x,dz=group.position.z-other.group.position.z,d=Math.hypot(dx,dz);
        if(d>.001 && d<.48){group.position.x+=dx/d*dt*.5;group.position.z+=dz/d*dt*.5;}
      }
      const parts=group.userData.parts;
      if(parts.tail){
        parts.tail.rotation.y=Math.sin(clock*3+group.id)*.24;
        parts.head.rotation.z=Math.sin(clock*2.5+group.id)*.045;
      }
      enemy.legs.forEach((leg,i)=>{leg.rotation.x=Math.sin(clock*10+i*Math.PI)*.45;});
      enemy.arms.forEach((arm,i)=>{arm.rotation.x=Math.sin(clock*5+i)*.14;});
      if (bossPace>0 && Math.hypot(camera.position.x-group.position.x,camera.position.z-group.position.z)<.88 && jump<.65 && clock>=nextHurt) {
        if (shield) shield--;
        else health=Math.max(0,health-(enemy.first ? 6 : enemy.stats.damage+Math.min(5,wave-1)));
        if(health<=30 && health>0 && clock>hurtAt+1) tell('Can kritik · İyileşmek için V',1);
        if(health<healthMax) injured=true;
        hurtAt=clock;waveDamage++;mix.cue('bop',group.position,enemy.type);
        nextHurt=clock+(wave<=2 ? 1.15 : .82);
        cue('hit');
        if (health===0) {
          if(!charmReady){wake(true);return;}
          charmReady=false;health=30;nextHurt=clock+2;
          cue('pickup');tell('Ay muskası açıldı · 30 can',3);
        }
      }
    }
  }
  const bossHud=hud.querySelector('.raid-boss');
  const bossName=bossHud.querySelector('span'),bossHealth=bossHud.querySelector('progress');
  function renderHud() {
    const leader=enemies.find(enemy=>enemy.boss);
    bossHud.hidden=!leader;
    if(leader){
      const winding=clock>=leader.rushStart-leader.boss.windup && clock<leader.rushStart;
      setText(bossName,leader.boss.name+(winding?' · Atılmaya hazırlanıyor':''));
      bossHealth.max=leader.boss.hp;bossHealth.value=leader.hp;
    }
    hud.dataset.armed=String(armed);hud.dataset.injured=String(injured);
    hud.dataset.wave=String(wave>0);hud.dataset.hurt=String(clock<hurtAt+.35 && home.effects());
    const title=wave ? 'Wave '+wave : 'Kırmızı Ay';
    if (waveLabel.textContent!==title) {
      setText(waveLabel,title);
      pulse(waveLabel.parentElement);
    }
    setText(enemiesLabel,stage==='door' ? 'Kapıda biri var' : stage==='shop' ? 'Hazırlık' :
      (remaining+enemies.length)+' büyülü hayvan kaldı');
    if (clock>=noticeUntil) setText(notice,'');
    setText(hpLabel,String(health));
    healthBar.max=healthMax;healthBar.value=health;
    hpLabel.dataset.low=String(health<=30);
    setText(shieldLabel,shield ? shield+' kalkan' : '');
    setText(weaponLabel,gear[weapon].label);
    setText(ammoLabel,ammo+' / '+reserve);
    setText(reloadHint,reloadUntil ? 'Dolduruluyor…' : ammo===0 ? (reserve ? 'R ile doldur' : 'Mermi kalmadı') :
      gear[weapon].automatic ? 'Otomatik · şarjör / yedek' : 'Tekli · şarjör / yedek');
    setText(creditsLabel,credits+' jeton');
    setText(itemsLabel,`${trapCount} kapan · ${decoys} yem · ${snackCount} atıştırmalık`+(charmReady?' · ☾ Muska':''));
    const station=nearStation();
    let prompt;
    if (station) prompt=stationHints[station.userData.id];
    else if (stage==='door') prompt='Giriş kapısına yaklaş · E ile aç';
    else if (stage==='duel') prompt='Yakında sol tık · Yumruk';
    else if (stage==='supply') prompt='Sundurmadaki ikmal sandığını E ile aç';
    else if (stage==='wave'){
      const actions=[];
      if (fenceHealth<100 && fenceDistance(camera.position.x,camera.position.z)<1.2) actions.push('E · Çiti onar');
      if (health<healthMax && snackCount) actions.push('V · Can yenile');
      if (trapCount) actions.push('F · Kapan');
      if (decoys) actions.push('G · Yem');
      if (!actions.length) actions.push(!ammo && !reserve ? 'B · Yakın saldırı' : 'Sol tık · Ateş', ammo<gear[weapon].magazine && reserve ? 'R · Doldur' : 'Shift · Koş');
      prompt=actions.slice(0,3).join('     ');
    }
    setText(controls,prompt??'');
    hud.dataset.hit=String(clock<hitUntil);
    if (stage==='shop') {
      setText(shopOutput,`${Math.ceil(breakLeft)} sn · ${credits} jeton`);
      shopTime.value=breakLeft;
      for(const [kind,{card:button,cost,status}] of cards) {
        const reason=purchaseProblem(kind);setText(cost,price(kind,wave,levels)+' jeton');
        const detail={ammo:reserve+' yedek mermi',heal:health+'/'+healthMax+' can',shield:shield+'/3 koruma',
          loader:(levels.loader||0)+'/4 kademe',snack:snackCount+' çantada',trap:trapCount+' çantada',
          decoy:decoys+' çantada',fence:'Çit %'+fenceHealth}[kind];
        setText(status,[detail,reason].filter(Boolean).join(' · '));
        button.setAttribute('aria-disabled',String(!!reason));
        button.title=reason;
      }
    }
  }
  function poseWeapon() {
    const outdoors=camera.position.x<0 || camera.position.x>houseWidth ||
      camera.position.z<0 || camera.position.z>houseDepth;
    const swing=1-THREE.MathUtils.smoothstep(clock-punchAt,0,.34);
    fist.visible=!armed || swing>.01;blaster.visible=armed && !fist.visible;
    fist.position.set(.22,-.24+swing*.06,-.38-swing*.29);fist.rotation.x=.1-swing*.25;
    const rifle=weapon!=='pulse';
    flashlight.intensity=((outdoors ? 26 : 12)+(levels.lamp||0)*3)*(waveTheme(wave)==='Tutulma' ? .72 : 1);
    const shotAge=clock-shotAt;
    const fire=sampleMotion(fireMotion,shotAge/(rifle ? .105 : .17));
    const empty=sampleMotion(settleMotion,(clock-emptyAt)/.18)*.13;
    const progress=reloadUntil ? 1-(reloadUntil-clock)/gear[weapon].reload : 0;
    const lower=sampleMotion(reloadMotion,progress/(rifle ? .96 : .86));
    const settle=sampleMotion(settleMotion,(progress-.73)/.27);
    const equip=1-THREE.MathUtils.smoothstep(clock-equipAt,0,.38);
    const sway=1-lower*.8;

    blaster.position.set(
      Math.min(.25,camera.aspect*.25)+Math.sin(walkCycle*.5)*stride*.009*sway-lower*(rifle ? .13 : .145),
      -.22+Math.cos(walkCycle)*stride*.009*sway+lower*(rifle ? .11 : .14)-equip*.27,
      -.56+fire*(rifle ? .071 : .083)-lower*.14+settle*.018,
    );
    blaster.rotation.set(
      (fire+empty)*(rifle ? .13 : .17)-lower*.31+settle*.08-equip*.45,
      lower*(rifle ? -.59 : -.39),
      lower*(rifle ? .48 : .63)-settle*.07,
    );
    if (weapon==='pulse') {
      if (reloadUntil && progress<.82) posePistol('Reload',progress/.82);
      else if (reloadUntil) posePistol('Slide',(progress-.82)/.18);
      else posePistol('Fire',shotAge/.17);
    }
    if (weapon==='burst' && rifleMagazine) {
      const {part,y,zRotation,scale}=rifleMagazine;
      part.position.y=y-lower*.14/scale;
      part.rotation.z=zRotation+lower*.28;
    }
    const flashStrength=1-THREE.MathUtils.smoothstep(shotAge,0,.058);
    flash.visible=flashStrength>0;
    flashMaterial.uniforms.strength.value=flashStrength;
    if (rifle) flash.position.copy(rifleMuzzle);
    else flash.position.set(-.029,.051,-.124);
    flash.rotation.z=shotIndex*.65;
    weaponLight.intensity=.65+2.8*flashStrength;
  }
  function update(dt,keys) {
    if (closed) return;
    mix.update(camera);
    if(paused) return;
    clock+=dt;
    if(stations.supply.visible)stations.supply.position.y=Math.max(0,stations.supply.position.y-dt*2.6);
    for(const mark of groundStains){if(mark.visible){mark.material.opacity=Math.max(0,1-(clock-mark.userData.at)/18);mark.visible=mark.material.opacity>0;}}
    if (!knocked) { mix.knock(doorPoint); knocked=true; }
    for(let i=falling.length-1;i>=0;i--) {
      const {enemy,born,baseY,side}=falling[i];
      const t=THREE.MathUtils.smoothstep(clock-born,0,.52);
      enemy.group.rotation.y+=dt*1.4;
      enemy.group.position.y=baseY+t*.55;
      if(clock-born>.8) {
        enemy.group.scale.setScalar(enemy.stats.size*(1-THREE.MathUtils.smoothstep(clock-born,.8,1.15)));
        if(clock-born>=1.15){scene.remove(enemy.group);enemy.mixer?.stopAllAction();if(!enemyPool.has(enemy.poolKey))enemyPool.set(enemy.poolKey,[]);enemyPool.get(enemy.poolKey).push(enemy);falling.splice(i,1);}
      }
    }
    if(reloadUntil && clock>=reloadUntil) {
      const refill=Math.min(gear[weapon].magazine-ammo,reserve);
      ammo+=refill;
      reserve-=refill;
      reloadUntil=0;
      stopVoice(reloadAudio);
    reloadAudio?.pause();
      reloadAudio=undefined;
    }
    if(gear[weapon].automatic && ammo && (triggerHeld || keys.has('KeyX'))) shoot();
    if (reloadAudio) reloadAudio.volume=volume()*.58;
    if (stage==='shop') {
      breakLeft-=dt;
      if (breakLeft<=0) startWave();
    } else {
      move(dt,keys);
      if (stage!=='door') updateEnemies(dt);
      if (closed) return;
      if (stage==='duel' && !enemies.length) {
        stage='supply';loadWeapon('pulse');callSupply(1);
        tell('Sundurmanın önüne bir yardım sandığı iniyor. Yaklaş ve E’ye bas.',8);
      }
      if (stage==='wave') {
        spawnDelay-=dt;
        if (remaining && spawnDelay<=0 && enemies.length<Math.min(2+wave,12)) {
          spawn();
          remaining--;
          spawnDelay=Math.max(.56,2.45-wave*.31);
        }
        if (!remaining && !enemies.length) startShop();
      }
    }
    for (let i=drops.length-1;i>=0;i--) {
      const {mesh:drop,born,y}=drops[i];
      const age=clock-born;
      drop.position.y=.045+Math.max(0,y-4.8*age*age);
      drop.rotation.set(THREE.MathUtils.smoothstep(age,0,.52)*1.12,age<.52 ? age*5 : 2.6,
        .24+Math.sin(age*13)*Math.max(0,1-age*2)*.35);
      if(age>60){scene.remove(drop);(drops[i].buff?powerPool:dropPool).push(drop);drops.splice(i,1);continue;}
      if (Math.hypot(camera.position.x-drop.position.x,camera.position.z-drop.position.z)<.65) {
        const {buff,rounds}=drops[i];
        if(buff==='clear'){
          for(const foe of [...enemies]){
            if(!foe.boss || (foe.hp-=Math.ceil(foe.boss.hp*.20))<=0) defeat(foe);
          }
          tell('Ay parlaması');
        }
        else if(buff){buffs[buff]=clock+9;tell(({double:'Çift jeton',one:'Tek vuruş',infinite:'Sınırsız mermi'})[buff]+' · 9 sn');}
        else{reserve+=rounds;tell('+'+rounds+' yedek mermi',1.2);}
        scene.remove(drop);(buff?powerPool:dropPool).push(drop);
        drops.splice(i,1);
        cue('pickup');
      }
    }
    for (let i=traps.length-1;i>=0;i--) {
      const trap=traps[i];
      const nearby=enemies.filter(enemy=>enemy.group.position.distanceTo(trap.position)<1.25);
      if (!nearby.length) continue;
      for (const enemy of nearby) {enemy.slowUntil=clock+4;if ((enemy.hp-=3)<=0) defeat(enemy);}
      scene.remove(trap);
      traps.splice(i,1);
      tell('Işık kapanı patladı.');
      cue('hit');
    }
    poseWeapon();
    renderHud();
  }
  function wake(defeated=false) {
    onWake({score,defeated,waves:stage==='shop' ? wave : Math.max(0,wave-1)});
  }
  function setPaused(value) {
    paused=value;
    triggerHeld=false;
    if (paused) {
      motion.stop();
      effects.forEach(clip=>{stopVoice(clip);clip.pause();});
    }
    shop.hidden=paused || stage!=='shop';
  }
  function dispose() {
    flashlight.dispose();
    if (closed) return;
    closed=true;
    mix.dispose();
    effects.forEach(stopVoice);
    scene.removeFromParent();
    stainTint.dispose();wetGround.dispose();
    for(const bucket of enemyPool.values()) for(const entry of bucket)scene.add(entry.group);
    for(const item of [...dropPool,...powerPool])scene.add(item);
    meshWire.color.copy(originalWire);
    meshWire.opacity=originalOpacity;
    for (const enemy of enemies) enemy.mixer?.stopAllAction();
    pistolAnimation?.mixer.stopAllAction();
    effects.forEach(clip=>{
      clip.pause();
      clip.removeAttribute('src');
      clip.load();
      clip.remove();
    });
    hud.hidden=shop.hidden=true;
    const geometries=new Set([geometry,furShape,crystalGeometry,trapBase,trapRing]);
    const materials=new Set([trapMetal,...bossGems,hostileEyes,...furPalette,skin,clothing,dropMaterial,magazineEdge,trapMaterial,hitProxyMaterial,...Object.values(outfits)]);
    scene.traverse(node=>{
      if (node.isMesh || node.isLine || node.isPoints) {
        geometries.add(node.geometry);
        materials.add(node.material);
      }
    });
    geometries.forEach(value=>value.dispose());
    materials.forEach(value=>value.dispose());
  }
  hud.hidden=false;
  shop.hidden=true;
  spawn(true);

  tell('Tak tak tak… Kapıya yaklaş ve E’ye bas.',5);
  poseWeapon();renderHud();
  return {toggleMusic:mix.toggleMusic,nearestThreat,petCue:(kind,pos)=>mix.cue(kind,pos),scene:home.scene,camera,action,shoot,trigger,update,dispose,setPaused,wake};
}
