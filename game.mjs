import {PlayerMotion} from './movement.mjs';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {buildHouse, block, expansion, houseWidth, houseDepth, entranceZ} from './house.mjs?v=moon-wardens-1';
import {catalog, furniture, wallMountHeights, floorTextiles, colorFamilies, itemColorFamily, lightingKinds, redSpiderLily} from './furniture.mjs?v=red-lilies-colors-2';
import {createCat, purr, enableSound, houseSound, playMusicBox, stopMusicBox, setSoundVolume, setSampleVolumes, footstep, doorSound, doorbellSound, doorKnock, dreamCue} from './cat.mjs?v=eclipse-8';
import {createRedMoon} from './red-moon.mjs?v=gothic-story-1';
import {buildCountryside} from './countryside.mjs';
import {prepareDreamAudio} from './dream-audio.mjs';


const $ = selector => document.querySelector(selector);
const canvas = $('#view');
const renderer = new THREE.WebGLRenderer({canvas, antialias: true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#c6b5ce');
const bounce = new THREE.HemisphereLight('#ffedcd', '#b69783', 0);
scene.add(bounce);
const daylight = new THREE.DirectionalLight('#ffe0c6', 1.45);
daylight.position.set(-7, 5, 6.5);
daylight.target.position.set(6, 0, 5.6);
daylight.castShadow = true;
daylight.shadow.mapSize.set(1024, 1024);
Object.assign(daylight.shadow.camera, {left: -10, right: 10, top: 10, bottom: -10, far: 25});
daylight.shadow.normalBias = .03;
daylight.shadow.radius = 3;
scene.add(daylight, daylight.target);
const camera = new THREE.PerspectiveCamera(68, 1, .045, 110);
camera.rotation.order = 'YXZ';
camera.position.set(.94, 1.59, entranceZ);
let crouched=false;
const petHand = new THREE.Group();
const skin = new THREE.MeshStandardMaterial({color:'#dfad8e',roughness:.88});
const sleeve = new THREE.MeshStandardMaterial({color:'#aaa1c5',roughness:.96});
function handPart(radius,length,material,x,y,z) {
  const part=new THREE.Mesh(new THREE.CapsuleGeometry(radius,length,3,7),material);
  part.position.set(x,y,z);
  part.rotation.x=Math.PI/2;
  petHand.add(part);
}
handPart(.052,.115,sleeve,0,0,.122);
handPart(.038,.029,skin,0,.004,.026);
for (let i=0;i<4;i++) handPart(.011,.035+(i%3)*.005,skin,(i-1.5)*.019,.004,-.032);
handPart(.012,.024,skin,-.039,-.006,.007);
petHand.visible=false;
camera.add(petHand);
let petAnimationStart=-Infinity;
const petLocal=new THREE.Vector3();
camera.rotation.y = -1.88;
scene.add(camera);

const saveKey = 'cozy-home-v1';
function load() {
  try { return JSON.parse(localStorage.getItem(saveKey)) ?? {}; }
  catch { return {}; }
}
const saved = load();
let dreamUsed=saved.redMoonStarted===true;
const musicLevel=$('#music-volume'), nightEffects=$('#night-effects');
musicLevel.value=saved.musicLevel ?? 100;
nightEffects.checked=saved.nightEffects!==false;
musicLevel.onchange=nightEffects.onchange=()=>save();
const stepVolume=$('#step-volume'), catVolume=$('#cat-volume');
stepVolume.value=saved.stepVolume ?? 75;
catVolume.value=saved.catVolume ?? 80;
function syncSampleVolumes() { setSampleVolumes(Number(stepVolume.value)/100,Number(catVolume.value)/100); }
syncSampleVolumes();
stepVolume.oninput=catVolume.oninput=() => {syncSampleVolumes();save();};
const mood = $('#mood'), volume = $('#volume');
const graphics = $('#graphics');
graphics.value = ['light','medium','quality'].includes(saved.graphics) ? saved.graphics : 'quality';
mood.value = ['day','dusk','night'].includes(saved.mood) ? saved.mood : 'day';
volume.value = saved.volume ?? 80;
setSoundVolume(Number(volume.value)/100);
const raidAnimalVolume=$('#raid-volume-animals');
raidAnimalVolume.value=saved.raidAnimalVolume??100;
function syncRaidVolume(){
  $('#raid-volume-master').value=volume.value;
  $('#raid-volume-music').value=musicLevel.value;
  for(const slider of document.querySelectorAll('.raid-audio input')){
    slider.nextElementSibling.value=slider.value+'%';
  }
}
for(const slider of document.querySelectorAll('.raid-audio input')){
  slider.oninput=()=>{
    if(slider.id==='raid-volume-master'){volume.value=slider.value;setSoundVolume(Number(volume.value)/100);}
    if(slider.id==='raid-volume-music') musicLevel.value=slider.value;
    syncRaidVolume();
  };
  slider.onchange=()=>save();
}
syncRaidVolume();
const tools = {
  clean:{name:'Temizlik',icon:'✦',description:'Kutuları ve atıkları topla.'},
  place:{name:'Dekor',icon:'▦',description:'Envanterden seçtiğin eşyayı yerleştir.'},
  lights:{name:'Işık',icon:'☼',description:'E ile ışık kataloğunu aç ve lambaları ayrı ayrı ayarla.'},
  paint:{name:'Boya',icon:'◒',description:'Duvar, lamba ve kumaş rengini değiştir.'},
  move:{name:'Taşı',icon:'✥',description:'Yerleştirilmiş bir eşyayı taşı.'},
  remove:{name:'Kaldır',icon:'↶',description:'Eşyayı sahneden kaldır. Z ile geri alabilirsin.'},
  pet:{name:'Kedi',icon:'♥',description:'Kediye yaklaş ve onu sev.'},
};
const isEntry = id => Object.hasOwn(tools,id) || Object.hasOwn(catalog,id);
const oldSlots = saved.hotbarVersion >= 1 && Array.isArray(saved.slots) ? saved.slots :
  ['clean','place','paint','move','remove','pet'];
const slots = (saved.hotbarVersion >= 2 ? oldSlots : [...oldSlots.slice(0,2),'lights',...oldSlots.slice(2,6)])
  .slice(0,7).map(id => isEntry(id) ? id : null);
while (slots.length < 7) slots.push(null);
slots[2]='lights';
let selectedSlot = slots.indexOf('clean');
let overlay = 'settings';
const colors = saved.colors ?? {};
const {walls, colliders, floor, ceiling, doors} = buildHouse(scene, colors);
const exterior=buildCountryside(scene);
const entranceDoor = doors.find(hinge => hinge.userData.door.id === 'west');
const paintedStrokes = Array.isArray(saved.paintedStrokes) ? saved.paintedStrokes : [];
const dirtPositions = [[1.9, 6.2], [3.4, 4.8], [7.4, 6.7], [9.3, 4.9], [1.5, 1.5],
  null, [8.2, 2.1], [9.8, 1.1], [1.6, 7.1], [2.75, 6.85], [4.5, 5.1],
  [6.25, 6.2], [8.65, 7.8], [9.45, 6.3], [2.55, 2.45], [1.05, 2.8],
  null, [7.8, 1.25], [9.15, 2.75], [10.15, 1.95]];
// Retain the original IDs so old save files still refer to the same trash.
const trashTotal = dirtPositions.filter(Boolean).length;
const cleaned = new Set((saved.cleaned ?? []).filter(id => Number.isInteger(id) && dirtPositions[id]));
const dirt = [];
for (const [id, position] of dirtPositions.entries()) {
  if (!position || cleaned.has(id)) continue;
  const [x,z]=position;
  const spot = new THREE.Group();
  spot.userData.dirt = id;
  const piece=(w,h,d,color,x,y,z) => {
    const mesh=block(w,h,d,color);
    mesh.position.set(x,y,z);
    mesh.castShadow=true;
    spot.add(mesh);
    return mesh;
  };
  if (id % 3 === 1) {
    const paper = new THREE.Mesh(new THREE.DodecahedronGeometry(.12, 0),
      new THREE.MeshStandardMaterial({color: id % 2 ? '#f5e5ce' : '#ecc6d1', flatShading: true}));
    paper.scale.set(1.2, .42, .86);
    paper.position.y = .053;
    paper.rotation.y = id * 1.4;
    paper.castShadow=true;
    spot.add(paper);
    piece(.135,.013,.106,'#ded5c2',.10,.017,-.028).rotation.y=.7;
    piece(.073,.004,.009,'#9a8991',.104,.026,-.028).rotation.y=.7;
    spot.userData.trashName='Buruşuk kâğıdı topla';
  } else if (id % 3 === 2) {
    const wrap=piece(.21,.037,.125,id%2?'#c48ca8':'#9cae83',0,.027,0);
    wrap.rotation.y=.42;
    for(const x of [-.109,.109]) piece(.021,.012,.134,'#e2cdb5',x,.032,-x*.38).rotation.y=.42;
    piece(.083,.006,.056,'#eed5bc',.007,.047,-.004).rotation.y=.42;
    piece(.062,.009,.055,'#b59b9f',.137,.013,.086).rotation.y=-.49;
    spot.userData.trashName='Ambalajı topla';
  } else {
    piece(.23,.018,.174,'#a98364',0,.012,0);
    for(const x of [-.109,.109]) piece(.014,.088,.171,'#c19b75',x,.051,0);
    for(const z of [-.079,.079]) piece(.214,.087,.014,'#c8a17a',0,.05,z);
    piece(.23,.011,.092,'#dfbd97',0,.107,-.119).rotation.x=.27;
    piece(.23,.011,.081,'#d3ab82',0,.107,.105).rotation.x=-.32;
    piece(.068,.034,.004,'#e7d2b9',.041,.055,.087);
    spot.userData.trashName='Karton kutuyu topla';
  }
  spot.position.set(x * expansion, 0, z * expansion);
  dirt.push(spot);
  scene.add(spot);
}
const items = [];
function tintItem(mesh, tint) {
  if (!/^#[0-9a-f]{6}$/i.test(tint)) return false;
  let changed = false;
  mesh.traverse(part => {
    if (part.isPointLight) { part.color.set(tint); changed = true; }
    if (part.isMesh && (part.userData.glows || part.material.emissive.getHex())) {
      part.userData.glows = true;
      part.material.emissive.set(tint);
      part.material.color.set(tint).lerp(new THREE.Color('#fff4df'),.42);
      changed = true;
    }
    if (part.userData.fabric) { part.material.color.set(tint); changed = true; }
  });
  if (changed) mesh.userData.tint = tint;
  return changed;
}
function setFramePhoto(mesh, photo) {
  const surface=mesh.userData.photoSurface;
  if (!surface) return;
  mesh.userData.photo=photo;
  surface.material.map?.dispose();
  surface.material.map=null;
  surface.material.color.set('#cab3a8');
  surface.material.needsUpdate=true;
  mesh.userData.defaultArt.visible=true;
  if (!photo) return;
  const image=new Image();
  image.onload=() => {
    if (mesh.userData.photo!==photo || !items.some(entry=>entry.mesh===mesh)) return;
    const texture=new THREE.Texture(image);
    texture.colorSpace=THREE.SRGBColorSpace;
    texture.needsUpdate=true;
    surface.material.map=texture;
    surface.material.color.set('#ffffff');
    surface.material.needsUpdate=true;
    mesh.userData.defaultArt.visible=false;
  };
  image.src=photo;
}
function addItem(kind, position, angle, tint, strength = .8, food = false, photo) {
  const mesh = furniture(kind);
  mesh.userData.kind = kind;
  if (mesh.userData.feed) mesh.userData.feed.visible = food;
  if (mesh.children.some(part => part.isPointLight)) mesh.userData.strength = strength;
  tintItem(mesh, tint);
  mesh.position.fromArray(position);
  mesh.rotation.y = angle;
  mesh.traverse(part => {
    if (!part.isMesh) return;
    part.castShadow = !floorTextiles.has(kind);
    part.receiveShadow = true;
  });
  scene.add(mesh);
  const entry = {mesh, bounds: new THREE.Box3().setFromObject(mesh)};
  items.push(entry);
  if (photo && mesh.userData.photoSurface) setFramePhoto(mesh,photo);
  return entry;
}
function savedPosition([x, y, z]) {
  const scale = saved.layout === 2 ? 1 : expansion;
  return [x * scale, y, z * scale];
}
for (const item of saved.items ?? []) {
  if (item.kind === 'ceiling' && Math.abs(item.position[0] - 6.76) < .001 && Math.abs(item.position[2] - 2.1) < .001) continue;
  if (Object.hasOwn(catalog, item.kind)) addItem(item.kind, savedPosition(item.position), item.angle, item.tint,
    item.strength ?? (saved.brightness ?? 80)/100,item.food,item.photo);
}
if (!saved.installedLights) {
  for (const [x,z] of [[2.8,2.1],[10.6,2.1],[3.3,7.5],[9.8,7.5]]) {
    addItem('ceiling', [x, 2.695, z], 0);
  }
}
if (!saved.layout) {
  addItem('rug',[10.0,0,8.6],0);
  addItem('plant',[12.9,0,9.9],-.25);
  addItem('botanical',[13.66,1.04,8.52],-Math.PI/2);
}
const moodSkies=new Map();
function skyForMood(name,horizon){
  if(moodSkies.has(name)) return moodSkies.get(name);
  const canvas=document.createElement('canvas');
  canvas.width=512; canvas.height=256;
  const ctx=canvas.getContext('2d');
  const gradient=ctx.createLinearGradient(0,0,0,256);
  gradient.addColorStop(0,({day:'#6ea9d6',dusk:'#796d9e',night:'#10132c'})[name]);
  gradient.addColorStop(.49,horizon);
  gradient.addColorStop(1,name==='night'?'#30273d':'#b89bab');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,512,256);
  const sky=new THREE.CanvasTexture(canvas);
  sky.mapping=THREE.EquirectangularReflectionMapping;sky.colorSpace=THREE.SRGBColorSpace;
  moodSkies.set(name,sky);return sky;
}
// Keep the renderer's point-light count stable as furniture is placed or removed.
const spareBulbs=[];
let bulbCapacity=0;
function reserveBulbSlots(count) {
  bulbCapacity=Math.max(bulbCapacity,8,Math.ceil(count/8)*8);
  const needed=bulbCapacity-count;
  while(spareBulbs.length<needed){
    const bulb=new THREE.PointLight(0,0,.01);
    spareBulbs.push(bulb);scene.add(bulb);
  }
  while(spareBulbs.length>needed) scene.remove(spareBulbs.pop());
}
function updateLighting() {
  let bulbCount=0;
  for (const {mesh} of items) {
    if (!mesh.children.some(part => part.isPointLight)) continue;
    const amount = mesh.userData.strength;
    mesh.traverse(part => {
      if (part.isPointLight) {
        bulbCount++;
        part.userData.fullPower ??= part.intensity;
        part.intensity = part.userData.fullPower * amount;
      }
      if (part.isMesh && part.material.emissive.getHex()) part.material.emissiveIntensity = .65 * amount;
    });
  }
  reserveBulbSlots(bulbCount);
  const [sky,sun,ambient,key] = {
    day:['#ded0d5','#ffe1b6',.69,.98], dusk:['#c499a8','#ffd0a0',.35,.57], night:['#221f37','#b8c9f4',.055,.24],
  }[mood.value];
  bounce.intensity = ambient;
  daylight.intensity = key;
  daylight.color.set(sun);
  scene.background=skyForMood(mood.value,sky);
}
updateLighting();
mood.onchange = () => { updateLighting(); save(); };
volume.oninput = () => { setSoundVolume(Number(volume.value)/100); save(); };
function applyQuality() {
  const quality = graphics.value === 'quality';
  renderer.setPixelRatio(Math.min(devicePixelRatio,quality ? 1.6 : graphics.value==='medium' ? 1.2 : .85));
  renderer.shadowMap.enabled = quality;
}
applyQuality();
graphics.onchange = () => { applyQuality(); resize(); save(); };

const cat = createCat();
let opening = new THREE.Scene();
opening.background=new THREE.Color('#251a35');
opening.fog=new THREE.FogExp2('#2d2040',.14);
const openingCamera=new THREE.PerspectiveCamera(34,1,.03,28);
const openingKey=new THREE.DirectionalLight('#ffe4ed',2.4);
openingKey.position.set(-2.2,4,3.5);
openingKey.castShadow=true;
openingKey.shadow.mapSize.set(1024,1024);
Object.assign(openingKey.shadow.camera,{left:-1.75,right:1.75,top:1.65,bottom:-1.65,near:.5,far:8});
openingKey.shadow.normalBias=.013;
openingKey.shadow.bias=-.0002;
const openingRim=new THREE.DirectionalLight('#bfb0ff',1.9);
openingRim.position.set(1.6,2.4,-1.8);
opening.add(openingKey,openingRim,new THREE.HemisphereLight('#e7c0ff','#6b3e67',1.15));

const stageMaterials=new Map();
function studioMat(tint,glow=0){
  const key=tint+':'+glow;
  if(!stageMaterials.has(key))stageMaterials.set(key,new THREE.MeshStandardMaterial({
    color:tint,roughness:.84,emissive:tint,emissiveIntensity:glow,
  }));
  return stageMaterials.get(key);
}
function studioMesh(geo,tint,x,y,z,glow=0,parent=opening){
  const mesh=new THREE.Mesh(geo,studioMat(tint,glow));
  mesh.position.set(x,y,z);mesh.castShadow=!glow;mesh.receiveShadow=true;
  parent.add(mesh);return mesh;
}
const studioBox=(w,h,d,tint,x,y,z,parent)=>studioMesh(new THREE.BoxGeometry(w,h,d),tint,x,y,z,0,parent);
const studioRound=(a,b,h,tint,x,y,z,parent)=>studioMesh(new THREE.CylinderGeometry(a,b,h,24),tint,x,y,z,0,parent);
function stageSymbol(kind,tint,size,x,y,z,glow=0){
  const outline=new THREE.Shape();
  if(kind==='heart'){
    outline.moveTo(0,-.53);
    outline.bezierCurveTo(-1,.17,-.45,.7,0,.33);
    outline.bezierCurveTo(.45,.7,1,.17,0,-.53);
  } else {
    for(let i=0;i<10;i++){
      const a=Math.PI/2+i*Math.PI/5,r=i%2?.22:.51;
      outline[i===0?'moveTo':'lineTo'](Math.cos(a)*r,Math.sin(a)*r);
    }
    outline.closePath();
  }
  const mesh=studioMesh(new THREE.ExtrudeGeometry(outline,{depth:.07,bevelEnabled:false}),tint,x,y,z,glow);
  mesh.scale.setScalar(size);return mesh;
}
studioBox(30,.12,30,'#342645',0,-.06,0);
studioBox(5,2.95,.125,'#493456',0,1.47,-1.12);
studioBox(5,.075,.14,'#86668d',0,.07,-1.045);
for(const x of [-1.85,-1.23,-.62,0,.62,1.23,1.85]){
  studioBox(.021,2.7,.032,'#664b72',x,1.5,-1.046);
}
const carpet=studioRound(1.20,1.20,.018,'#6b4c82',0,.012,.035);
carpet.scale.z=.76;
const carpetTop=studioRound(1.14,1.14,.012,'#a56c9f',0,.023,.035);
carpetTop.scale.z=.76;

// Shared radial contact shading, kept on the floor so it costs no extra shadow pass.
const contactPixels=new Uint8Array(32*32*4);
for(let i=0;i<1024;i++){
  const x=(i%32+.5)/16-1,z=(Math.floor(i/32)+.5)/16-1;
  contactPixels[i*4+3]=Math.round(190*Math.max(0,1-x*x-z*z)**3);
}
const contactTexture=new THREE.DataTexture(contactPixels,32,32);
contactTexture.needsUpdate=true;
contactTexture.magFilter=THREE.LinearFilter;
const contactMaterial=new THREE.MeshBasicMaterial({map:contactTexture,color:'#211327',transparent:true,depthWrite:false,opacity:.48});
const contactPlane=new THREE.PlaneGeometry(1,1);
for(const [x,y,z,w,d] of [[0,.031,.17,.99,.78],[-.96,.005,-.35,1.14,.69],[1.05,.006,-.18,.38,.33]]){
  const shade=new THREE.Mesh(contactPlane,contactMaterial);
  shade.rotation.x=-Math.PI/2;shade.position.set(x,y,z);shade.scale.set(w,d,1);
  opening.add(shade);
}

const chair=new THREE.Group();
chair.position.set(0,.032,.15);chair.rotation.y=.13;
opening.add(chair);
const chairOval=(tint,x,y,z,w,h,d)=>{
  const mesh=studioMesh(new THREE.SphereGeometry(1,32,20),tint,x,y,z,0,chair);
  mesh.scale.set(w,h,d);return mesh;
};
for(const x of [-.24,.24])for(const z of [-.17,.18]){
  const leg=studioBox(.067,.26,.066,'#262034',x,.135,z,chair);
  leg.rotation.z=x*.40;
}
chairOval('#2d183d',0,.69,-.222,.37,.44,.107);
chairOval('#9d6aa9',0,.68,-.151,.316,.386,.085);
chairOval('#643f76',0,.315,.024,.365,.093,.296);
chairOval('#c38ab9',0,.369,.050,.322,.060,.256);
for(const side of [-1,1]){
  chairOval('#412957',side*.33,.46,.033,.062,.077,.26);
  studioBox(.053,.17,.054,'#60416d',side*.33,.366,.171,chair);
  chairOval('#e5b3d8',side*.33,.505,.035,.044,.034,.219);
}

const brass=new THREE.MeshStandardMaterial({color:'#b787a0',roughness:.31,metalness:.58});
function stageTrim(points,radius,parent=opening,material=brass){
  const curve=new THREE.CatmullRomCurve3(points.map(([x,y,z])=>new THREE.Vector3(x,y,z)));
  const trim=new THREE.Mesh(new THREE.TubeGeometry(curve,36,radius,5,false),material);
  parent.add(trim);return trim;
}
const rounded=(w,h,d,tint,x,y,z,radius=.027)=>studioMesh(
  new RoundedBoxGeometry(w,h,d,3,radius),tint,x,y,z);
const upholstery=studioMat('#d198bc');
stageTrim(Array.from({length:32},(_,i)=>{
  const a=2*Math.PI*i/31;
  return [.305*Math.cos(a),.68+.366*Math.sin(a),-.104];
}),.008,chair,upholstery);
for(const x of [-.13,0,.13])for(const y of [.59,.73,.87]){
  const distance=(x/.316)**2+((y-.68)/.386)**2;
  const tuft=studioMesh(new THREE.SphereGeometry(.013,12,8),'#664173',x,y,-.15+.085*Math.sqrt(1-distance),0,chair);
  tuft.scale.z=.40;
}
stageTrim(Array.from({length:29},(_,i)=>{
  const a=2*Math.PI*i/28;
  return [.324*Math.cos(a),.375,.05+.251*Math.sin(a)];
}),.008,chair,upholstery);

// Two open shelves, a cabinet, a moon window and potted plants frame the chair.
rounded(.81,.47,.39,'#4f365e',-.96,.242,-.36);
rounded(.87,.055,.45,'#a77fab',-.96,.495,-.36);
for(const y of [.165,.332]){
  rounded(.70,.123,.046,'#734b82',-.96,y,-.145);
  stageTrim([[-1.021,y+.012,-.115],[-1.008,y-.014,-.084],[-.96,y-.022,-.077],[-.912,y-.014,-.084],[-.899,y+.012,-.115]],.009);
  for(const x of [-1.02,-.90]) studioMesh(new THREE.SphereGeometry(.013,12,8),'#f0b2d0',x,y+.011,-.118);
}
rounded(.77,.055,.26,'#9874a2',.87,.76,-.89);
rounded(.72,.05,.24,'#9874a2',.87,1.15,-.9);
for(const x of [.58,1.16])for(const y of [.66,1.05]){
  studioBox(.045,.15,.09,'#3b284a',x,y,-.97);
}
for(const [i,tint] of ['#b686b3','#543665','#c59dd4','#795286'].entries()){
  const book=studioBox(.07,.13+i*.016,.13,tint,.60+i*.084, .85+i*.008,-.9);
  if(i===3)book.rotation.z=-.18;
}
const windowFrame=studioMesh(new THREE.TorusGeometry(.247,.026,8,44),'#a27aa7',-.75,1.10,-1.006);
windowFrame.scale.y=1.20;
const windowGlass=studioMesh(new THREE.CircleGeometry(.238,44),'#9988d0',-.75,1.10,-1.009,.30);
windowGlass.scale.y=1.20;
studioBox(.014,.529,.024,'#6c4c7d',-.75,1.10,-.987);
studioBox(.47,.014,.024,'#6c4c7d',-.75,1.10,-.987);
const moon=studioMesh(new THREE.CircleGeometry(.069,24),'#f4d7ff',-.82,1.187,-.984,.42);
moon.castShadow=false;
for(const [x,y,z,scale,tint] of [[-1.12,.526,-.415,.73,'#503354'],[1.14,.027,-.11,1.32,'#2e203a'],
  [1.115,.79,-.94,.43,'#864767']]){
  const lily=redSpiderLily(tint);
  lily.position.set(x,y,z);lily.scale.setScalar(scale);
  opening.add(lily);
}

const bowCenter=studioMesh(new THREE.SphereGeometry(.055,12,8),'#e8a6ce',.80,1.23,-.88);
for(const side of [-1,1]){
  const ribbon=studioMesh(new THREE.SphereGeometry(1,12,8),'#b978ac',.80+side*.072,1.23,-.89);
  ribbon.scale.set(.084,.045,.037);ribbon.rotation.z=side*.28;
  const tail=studioBox(.034,.089,.016,'#c88ebc',.80+side*.030,1.171,-.876);
  tail.rotation.z=side*.38;
}
stageSymbol('star','#edc8ef',.15,1.03,1.40,-.99,.18);
stageSymbol('heart','#e5a3cd',.15,-.42,1.47,-.99);
stageSymbol('star','#f5cde8',.105,-1.06,.61,-.322);
const lampShade=studioMesh(new THREE.CylinderGeometry(.082,.137,.128,18),'#f0b9dc',-.72,.837,-.42,.26);
studioRound(.023,.027,.271,'#936f9a',-.72,.645,-.42);
studioRound(.10,.11,.026,'#694872',-.72,.53,-.42);

const stageParticles=[];
for(let i=0;i<9;i++){
  const x=(i%5-2)*.53+Math.sin(i*6)*.16;
  const y=.58+((i*3)%8)*.112;
  const z=-.73+(i%3)*.27;
  const mesh=stageSymbol(i%3===0?'heart':'star',i%3===0?'#f6a3c9':'#cfb4f2',i%3===0?.058:.046,x,y,z,.53);
  stageParticles.push({mesh,x,y,z,size:mesh.scale.x,phase:i*2.31});
}

const openingOrnament=new THREE.Group();
openingOrnament.position.set(0,.446,.23);
opening.add(openingOrnament);
function animateOpening(timestamp){
  const t=reducedMotion?0:timestamp*.001;
  // Move the complete plush just like a real stuffed toy. Everything keeps its shape.
  openingOrnament.position.y=.446+(1-Math.cos(t*2.08))*.003;
  openingOrnament.rotation.set(0,.16+Math.sin(t*.84)*.10,Math.sin(t*.72)*.026);
  for(const {mesh,x,y,z,size,phase} of stageParticles){
    mesh.position.set(x+Math.sin(t*.49+phase)*.045,y+Math.sin(t*.65+phase)*.060,z);
    mesh.rotation.y=Math.sin(t*.63+phase)*.43;
    mesh.scale.setScalar(size*(.90+.12*Math.sin(t*1.35+phase)));
  }
  lampShade.material.emissiveIntensity=.26+Math.sin(t*.93)*.024;
  bowCenter.rotation.z=Math.sin(t*.84)*.06;
}
async function loadOpeningPlush(){
  const [{FBXLoader},texture]=await Promise.all([
    import('three/addons/loaders/FBXLoader.js'),
    new THREE.TextureLoader().loadAsync(new URL('./assets/kuromi/plush.webp',import.meta.url).href),
  ]);
  try {
    const plush=await new FBXLoader().loadAsync(new URL('./assets/kuromi/plush.fbx',import.meta.url).href);
    const bounds=new THREE.Box3().setFromObject(plush);
    const span=bounds.getSize(new THREE.Vector3());
    const center=bounds.getCenter(new THREE.Vector3());
    if(!opening || !Number.isFinite(span.y) || span.y<=0){
      plush.traverse(part=>{if(part.isMesh){part.geometry.dispose();for(const m of [].concat(part.material))m.dispose();}});
      texture.dispose();
      return;
    }
    texture.colorSpace=THREE.SRGBColorSpace;
    const scale=.74/span.y;
    plush.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
    plush.scale.setScalar(scale);
    const fur=new THREE.MeshStandardMaterial({map:texture,roughness:.86});
    plush.traverse(part=>{
      if(!part.isMesh) return;
      for(const m of [].concat(part.material))m.dispose();
      part.material=fur;part.castShadow=true;part.receiveShadow=true;
    });
    openingOrnament.add(plush);
  } catch(error){
    texture.dispose();
    throw error;
  }
}
loadOpeningPlush().catch(error=>console.warn('Kuromi modeli yüklenemedi.',error));
let catArrived = true;
cat.group.position.fromArray(Array.isArray(saved.cat) ? savedPosition(saved.cat) : [1.65,0,entranceZ+1]);
scene.add(cat.group);

const proposalDelay = 5 * 60;
const courierX = -1.6;
const proposal = {
  stage: ['door','received'].includes(saved.proposal?.stage) ? saved.proposal.stage : 'waiting',
  seconds: Number.isFinite(saved.proposal?.seconds) ? Math.max(0,saved.proposal.seconds) : 0,
};
const letterDialog = $('#proposal-letter');
const letterSlot = $('#proposal-slot');
letterSlot.hidden = proposal.stage !== 'received';
let courier;
let courierExit = 0;
let returnToPlayAfterLetter = false;
let held = null;
function save() {
  updateJournal();
  const data = {
    redMoonStarted:dreamUsed,raidAnimalVolume:Number(raidAnimalVolume.value),musicLevel:Number(musicLevel.value),nightEffects:nightEffects.checked,
    layout: 2, installedLights: true, colors, paintedStrokes, cleaned: [...cleaned], proposal,
    slots, hotbarVersion:2, blueprint:selectedItem, mood:mood.value, volume:Number(volume.value), graphics:graphics.value,
    cat: catArrived ? (carryingCat ? catBeforeCarry : sleepingCat?.position.toArray() ?? cat.group.position.toArray()) : null,
    meals:catMeals, stepVolume:Number(stepVolume.value), catVolume:Number(catVolume.value),
    items: items.map(({mesh}) => ({
      kind: mesh.userData.kind, position: mesh.position.toArray(), angle: mesh.rotation.y,
      tint: mesh.userData.tint, strength: mesh.userData.strength, food:mesh.userData.feed?.visible, photo:mesh.userData.photo,
    })),
  };
  try { localStorage.setItem(saveKey, JSON.stringify(data)); return true; }
  catch { $('#status').textContent = 'Bu tarayıcı ilerlemeyi kaydedemedi.'; return false; }
}

function updateJournal() {
  const has = (kinds, region = () => true) => items.some(({mesh}) =>
    kinds.includes(mesh.userData.kind) && region(mesh.position));
  const gameRoom = p => p.x > 6.2 * expansion && p.z < 3.5 * expansion;
  const common = p => p.z > 3.5 * expansion;
  const tasks = [
    ['Taşınma kutularını ve kâğıtları topla', dirt.length === 0],
    ['Bir duvara evinizin rengini ver', Object.keys(colors).length > 0 || paintedStrokes.length > 0],
    ['Mutfakta tezgâh, evye ve ocak için yer aç', ['counter','sink','stove'].every(k => has([k],common))],
    ['Ortak alana yatağı ve sevdiğiniz bir peluşu yerleştir', has(['bed','cloudBed','meadowBed'],common) && has(['teddy','bunny'],common)],
    ['Yerleşik dolabın önünü bir sepet, bank veya boy aynasıyla düzenle', has(['hamper','shoeBench','mirror'],p =>
      Math.abs(p.x - 5.425 * expansion) < 1.5 && p.z > 3.5 * expansion && p.z < 3.5 * expansion + 2.4)],
    ['Gamer odasına masa, monitör ve mini buzdolabı yerleştir', ['desk','monitor','miniFridge'].every(k => has([k],gameRoom))],
    ['Oturma köşesine kanepe ve sıcak bir lambader koy', has(['sofa'],common) && has(['lamp'],common)],
  ];
  const complete = tasks.filter(([,done]) => done).length;
  $('#journal-count').textContent = complete === tasks.length ? 'Evimiz hazır ♥' : `${complete}/${tasks.length}`;
  $('#tasks').replaceChildren(...tasks.map(([label,done]) => {
    const row = document.createElement('li');
    row.textContent = (done ? '✓ ' : '○ ') + label;
    row.classList.toggle('done', done);
    return row;
  }));
}
updateJournal();

const keySet = new Set();
const mobile = matchMedia('(pointer: coarse)').matches;
let playing = false;
let raid = null;
let raidShop = false;
let raidPaused = false;
const dreamDelayMs = 5 * 60 * 1000; // Measured from navigation, including time spent in menus.
let manualDreamPending=false;
let sleepingCat,followRoute=[],nextFollow=0,catScared=false;
function doorFullyClosed() {
  const door=entranceDoor.userData.door;
  return !door.open && Math.abs(entranceDoor.rotation.y-door.closedAngle)<.004;
}
function startDream() {
  if (raid || opening || !doorFullyClosed()) return;
  const wasUsed=dreamUsed;
  dreamUsed=true;
  if (!save()) { dreamUsed=wasUsed; return; }
  testDreamButton.hidden=false;
  manualDreamPending=false;
  sleepingCat={parent:cat.group.parent,position:cat.group.position.clone(),rotation:cat.group.rotation.clone()};
  scene.attach(cat.group);
  if(carryingCat) cat.group.position.set(camera.position.x,0,camera.position.z);
  followRoute=[];nextFollow=0;catScared=false;
  stopMusicBox();
  exterior.enterNight();
  finishBrush();
  keySet.clear();
  motion.stop();
  camera.visible=false;
  if (ghost) ghost.visible=false;
  placementOutline.visible=false;
  raid=createRedMoon({
    home:{scene,camera,doors,colliders,walls,items,exterior,toggleDoor,
      canStand:catCanStand, route:routeToPlayer,
      effects:()=>nightEffects.checked, animalVolume:()=>Number(raidAnimalVolume.value)/100, musicVolume:()=>Number(volume.value)*Number(musicLevel.value)/10000,
      blocksFurniture:box=>items.some(({mesh,bounds})=>!floorTextiles.has(mesh.userData.kind) && overlaps(box,bounds))},
    audio:enableSound(),
    knock:doorKnock,
    aspect:camera.aspect,
    hud:$('#red-moon-hud'),
    shop:$('#red-moon-shop'),
    volume:()=>Number(volume.value)/100,
    cue:dreamCue,
    onShop:open=>{
      raidShop=open;
      keySet.clear();
      lastMousePoint=null;
      document.body.classList.toggle('red-moon-shop',open);
      if (open && document.pointerLockElement===canvas) document.exitPointerLock();
      if (!open && document.pointerLockElement!==canvas && !mobile) resume();
    },
    onWake:({score,waves,defeated})=>{
      raid.dispose();
      raid=null;
      exterior.leaveNight();
      sleepingCat.parent.add(cat.group);cat.group.position.copy(sleepingCat.position);cat.group.rotation.copy(sleepingCat.rotation);
      sleepingCat=null;followRoute=[];nextFollow=0;
      camera.visible=true;
      raidShop=false;
      raidPaused=false;
      $('#red-moon-pause').hidden=true;
      keySet.clear();
      lastMousePoint=null;
      document.body.classList.remove('red-moon','red-moon-shop','red-moon-paused');
      message(`Oh, rüyaymış! · ${waves} tamamlanan dalga · ${score} hayvan büyüden kurtuldu`);
      if (defeated) {
        pause();
        $('#result-waves').textContent=String(waves);
        $('#result-score').textContent=String(score);
        $('#dream-result').showModal();
      } else if (document.pointerLockElement!==canvas && !mobile) resume();
    },
  });
  $('#red-moon-music').textContent='Müziği durdur';
  document.body.classList.add('red-moon');
  if (!playing) resume();
}
function setDreamPaused(value) {
  if (!raid || raidPaused===value) return;
  raidPaused=value;
  if(value) syncRaidVolume();
  raid.setPaused(value);
  keySet.clear();
  lastMousePoint=null;
  document.body.classList.toggle('red-moon-paused',value);
  $('#red-moon-pause').hidden=!value;
  if (value) {
    if (document.pointerLockElement===canvas) document.exitPointerLock();
    $('#red-moon-resume').focus();
  } else if (!raidShop && !mobile) resume();
}
let mode = 'clean';
let selectedItem = Object.hasOwn(catalog,saved.blueprint) ? saved.blueprint : null;
let angle = 0;
let ghost;
let valid = false;
let notice = '';
let noticeUntil = 0;
const hints = {
  clean: 'Kutuyu, kâğıdı veya ambalajı hedefleyip topla.',
  paint: 'Rengi seç, sonra bir lambaya, yatağa veya duvara bakıp uygula.',
  place: 'Bir yüzeye bak ve eşyayı yerleştir.',
  lights: 'E ile ışık kataloğunu aç. Bir lambayı hedeflersen onun ayarları da görünür.',
  move: 'Eşyaya bakıp al, sonra yeni yerine bırak.',
  remove: 'Kaldırmak istediğin eşyaya bak ve uygula.',
  pet: 'C ile kediyi çağır. Kediye bakıp tıklayarak sev. G ile kucağına al ya da yere bırak.',
};
const palette = {'Bal':'#ffd398','Gül':'#e7a7b4','Lavanta':'#bbafe6','Adaçayı':'#b5d2ae','Gökyüzü':'#a6d2e4','Kayısı':'#f5b79c','Krem':'#fff0d0','Gece mavisi':'#7d92c8'};
for (const [name,color] of Object.entries(palette)) {
  const chip = document.createElement('button');
  chip.title = name;
  chip.setAttribute('aria-label',name);
  chip.style.backgroundColor = color;
  chip.onclick = () => { $('#color').value = color; $('#color').dispatchEvent(new Event('input')); };
  $('#swatches').append(chip);
}
$('#color').oninput = () => {
  for (const chip of $('#swatches').children) chip.setAttribute('aria-pressed',String(palette[chip.title] === $('#color').value));
};
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
function message(value) {
  notice = value;
  noticeUntil = performance.now() + 2800;
}
function showLetter() {
  if (proposal.stage !== 'received' || letterDialog.open) return;
  returnToPlayAfterLetter = playing;
  pause();
  letterDialog.showModal();
  houseSound('paper');
}
function closeLetter() {
  if (!letterDialog.open) return;
  letterDialog.close();
  if (returnToPlayAfterLetter) {
    returnToPlayAfterLetter = false;
    resume();
  }
}
letterSlot.onclick = showLetter;
$('#proposal-letter-close').onclick = event => {
  event.preventDefault();
  closeLetter();
};
letterDialog.addEventListener('cancel', event => {
  event.preventDefault();
  closeLetter();
});

const visitorLook = new THREE.Vector3();
function visitorAction() {
  if (proposal.stage !== 'door' || !entranceDoor) return '';
  const {x,z}=camera.position;
  const dx = courierX-x;
  const dz = entranceZ-z;
  if (Math.hypot(x,dz) > 2.05) return '';
  camera.getWorldDirection(visitorLook);
  if ((visitorLook.x*dx + visitorLook.z*dz) < Math.hypot(dx,dz)*Math.hypot(visitorLook.x,visitorLook.z)*.62) return '';
  const door=entranceDoor.userData.door;
  if (!door.open) return 'door';
  return Math.abs(entranceDoor.rotation.y-door.closedAngle) > 1.05 ? 'letter' : '';
}
function interactWithVisitor(allowDoor = true) {
  const action = visitorAction();
  if (action==='door' && allowDoor) {
    toggleDoor(entranceDoor);
    return true;
  }
  if (action!=='letter' || !courier) return false;
  proposal.stage = 'received';
  proposal.seconds = 0;
  courierExit = .001;
  courier.setDelivery(false);
  letterSlot.hidden = false;
  sparkle(courier.group.position.clone().add(new THREE.Vector3(0,.45,0)), '#f6b9d2');
  save();
  showLetter();
  return true;
}
function updateProposal(dt, playSeconds, timestamp) {
  if (playing && (proposal.stage==='waiting' || (proposal.stage==='received' && !catArrived))) {
    proposal.seconds = Math.min(proposalDelay, proposal.seconds + playSeconds);
    if (proposal.seconds >= proposalDelay) {
      if (proposal.stage==='waiting') {
        proposal.stage='door';
        proposal.seconds=0;
        doorbellSound();
        message('Ding dong! Giriş kapısında biri var.');
        save();
      } else if (timestamp >= catNextDecision) {
        const positions = [[1.45,entranceZ], [1.8,entranceZ+1.35], [3.1,entranceZ+.7],
          [2.5,entranceZ-.65], [4.1,entranceZ+1.4]];
        const spot = positions.find(([x,z]) => catCanStand(x,z));
        catNextDecision=timestamp+2000;
        if (spot) {
          catArrived = true;
          cat.group.position.set(spot[0],0,spot[1]);
          cat.group.rotation.y = Math.PI / 2;
          scene.add(cat.group);
          message('Minik dostun geri döndü. ♥');
          purr('greet',catDistance());
          save();
        }
      }
    }
  }
  if (proposal.stage==='door' && !courier && !opening) {
    courier=createCat();
    courier.group.position.set(courierX,0,entranceZ);
    courier.group.rotation.y=Math.PI/2;
    courier.setDelivery(true);
    scene.add(courier.group);
  }
  if (!courier) return;
  if (courierExit) {
    courierExit+=dt;
    const turn=THREE.MathUtils.smoothstep(courierExit,0,.45);
    courier.group.rotation.y=Math.PI/2-Math.PI*turn;
    courier.group.position.x=courierX-1.4*Math.max(0,courierExit-.22);
    if (courierExit>1.95) {
      scene.remove(courier.group);
      disposeItem(courier.group);
      courier=null;
      return;
    }
  }
  courier.animate(dt,timestamp/1000,courierExit>.22,false,false);
}
function updateCleaning() {
  const remaining = dirt.length;
  $('#clean-count').textContent = `${cleaned.size}/${trashTotal}`;
  $('#clean-progress').max = trashTotal;
  $('#clean-progress').value = cleaned.size;
  $('#clean-remaining').textContent = remaining ? `${remaining} kaldı` : 'Tertemiz';
}
updateCleaning();

const burstGeometry = new THREE.SphereGeometry(.028, 6, 4);
const bursts = [];
function sparkle(point, color) {
  if (reducedMotion || bursts.length >= 12) return;
  const material = new THREE.MeshBasicMaterial({color, transparent: true, depthWrite: false});
  const group = new THREE.Group();
  group.position.copy(point);
  for (let index = 0; index < 7; index++) group.add(new THREE.Mesh(burstGeometry, material));
  scene.add(group);
  bursts.push({group, material, age: 0});
}
function updateFeedback(dt) {
  for (let index = bursts.length - 1; index >= 0; index--) {
    const {group, material, age} = bursts[index];
    const progress = Math.min(1, (age + dt) / .66);
    const drift = 1-(1-progress)**3;
    bursts[index].age += dt;
    group.children.forEach((mesh, part) => {
      const angle = part * Math.PI * 2 / group.children.length;
      mesh.position.set(Math.cos(angle) * drift * .25, Math.sin(drift * 2.1) * .24,
        Math.sin(angle) * drift * .25);
      mesh.scale.setScalar(1 - progress * .85);
    });
    material.opacity = (1 - progress)**1.6;
    if (progress < 1) continue;
    scene.remove(group);
    material.dispose();
    bursts.splice(index, 1);
  }
}
function refreshHint() {
  const controls = mobile ? 'Bakmak için ekranda sürükle.' : mode === 'pet' ? `E kedi menüsü · Sol tık ${selectedToy ? catToys[selectedToy][0] : petChoices[petPose]} · C çağır · G kucağa al / bırak` :
    'WASD hareket · Fareyle bak · E etkileşim · Shift koş · C eğil · Space zıpla · Tab envanter · Esc ayarlar';
  const tool = tools[mode]?.name ?? 'Boş el';
  const instruction = mode === 'place' && !selectedItem ? 'Tab ile bir eşya seç' : (hints[mode] ?? 'Bir araç veya eşya seç.');
  $('#equipped').textContent = mode === 'place' && selectedItem ? `Dekor · ${catalog[selectedItem]}` : tool;
  $('#hint').textContent = playing ? `${tool} · ${controls}` : instruction;
}
const thumbnails = new Map();
let catalogRenderer;
function thumbnail(kind) {
  if (thumbnails.has(kind)) return thumbnails.get(kind);
  const studio = new THREE.Scene();
  studio.background = new THREE.Color('#e6cdbb');
  studio.add(new THREE.HemisphereLight('#fff9e9','#c39f96',2.0));
  const sun = new THREE.DirectionalLight('#fff0d9',2.2);
  sun.position.set(-2,4,3);
  studio.add(sun);
  const prop = furniture(kind);
  studio.add(prop);
  const bounds = new THREE.Box3().setFromObject(prop);
  try {
    if (!catalogRenderer) {
      catalogRenderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
      catalogRenderer.setSize(160,110,false);
      catalogRenderer.toneMapping=THREE.ACESFilmicToneMapping;
    }
    if (bounds.isEmpty()) throw new Error('Model sınırı boş');
    const center = bounds.getCenter(new THREE.Vector3());
    const size=bounds.getSize(new THREE.Vector3());
    const extent = Math.max(.04,size.length()*.49);
    const lowProfile=size.y<Math.max(size.x,size.z)*.32;
    const portrait = new THREE.OrthographicCamera(-1,1,1,-1,.01,20);
    portrait.position.copy(center).add(new THREE.Vector3(1,lowProfile?2.05:.83,1.65)
      .normalize().multiplyScalar(extent*2+2));
    portrait.lookAt(center);
    portrait.updateMatrixWorld();
    let width=0,height=0;
    for (const x of [bounds.min.x,bounds.max.x]) for (const y of [bounds.min.y,bounds.max.y])
      for (const z of [bounds.min.z,bounds.max.z]) {
        const point=new THREE.Vector3(x,y,z).applyMatrix4(portrait.matrixWorldInverse);
        width=Math.max(width,Math.abs(point.x));
        height=Math.max(height,Math.abs(point.y));
      }
    const halfHeight=Math.max(height,width*110/160,.025)*1.14;
    portrait.left=-halfHeight*160/110;
    portrait.right=halfHeight*160/110;
    portrait.top=halfHeight;
    portrait.bottom=-halfHeight;
    portrait.updateProjectionMatrix();
    catalogRenderer.render(studio,portrait);
    const url=catalogRenderer.domElement.toDataURL('image/png');
    if (!url.startsWith('data:image/png')) throw new Error('Önizleme oluşturulamadı');
    thumbnails.set(kind,url);
    return url;
  } catch (error) {
    console.warn('Dekor önizlemesi yüklenemedi',kind,error);
    return null;
  } finally {
    studio.traverse(part => {
      if (part.isMesh) {part.geometry.dispose(); part.material.dispose();}
      if (part.isLight) part.dispose();
    });
  }
}
const preferredVariants = new Map();
const variantDialog = $('#variant-dialog');
function selectCatalogItem(kind) {
  if (overlay==='lights') return selectLightModel(kind);
  if ($('#assign-slot').value !== '' && overlay==='inventory') {
    assignSlot(Number($('#assign-slot').value),kind);
    return;
  }
  $('#item-search').blur();
  equip(kind,slots.indexOf(kind));
  save();
  resume();
}
function openVariants(family,selected) {
  $('#variant-title').textContent=family.label+' · Renkler';
  $('#variant-list').replaceChildren(...family.variants.map(({id,name,color}) => {
    const option=document.createElement('button');
    const swatch=document.createElement('span');
    swatch.style.backgroundColor=color;
    swatch.setAttribute('aria-hidden','true');
    option.append(swatch,document.createTextNode(name));
    option.setAttribute('aria-pressed',String(id===selected));
    option.onclick=() => {
      preferredVariants.set(itemColorFamily.get(id),id);
      variantDialog.close();
      selectCatalogItem(id);
      renderCatalog();
    };
    return option;
  }));
  variantDialog.showModal();
}
function renderCatalog() {
  const query = $('#item-search').value.trim().toLocaleLowerCase('tr');
  const all = overlay==='lights' ? [...lightingKinds].filter(id => Object.hasOwn(catalog,id)) :
    overlay==='decor' ? Object.keys(catalog) : [...Object.keys(tools),...Object.keys(catalog)];
  const matches = all.filter(id => entryName(id).toLocaleLowerCase('tr').includes(query));
  const cards = new Map();
  for (const id of matches) {
    const familyId=overlay==='lights' ? null : itemColorFamily.get(id);
    const key=familyId ? 'family:'+familyId : id;
    if (!cards.has(key)) cards.set(key,id);
    if (familyId && (preferredVariants.get(familyId) ?? selectedItem)===id) cards.set(key,id);
  }
  const entries = [...cards.values()].map(kind => {
    const button = document.createElement('button');
    const family = overlay==='lights' ? null : colorFamilies.get(itemColorFamily.get(kind));
    button.textContent = family?.label ?? entryName(kind);
    if (tools[kind]) button.prepend(entryIcon(kind));
    else {
      const image=document.createElement('img');
      image.alt='';
      image.draggable=false;
      image.className='preview-pending';
      pendingPreviews.set(image,kind);
      button.prepend(image);
    }
    if (tools[kind]) {
      const detail = document.createElement('small');
      detail.textContent = tools[kind].description;
      button.append(detail);
    }
    button.draggable = true;
    button.ondragstart = event => {
      event.dataTransfer.effectAllowed='copy';
      event.dataTransfer.setData('application/x-home-entry',kind);
    };
    button.setAttribute('aria-pressed', String(kind === (overlay==='lights' ? lightDraft?.kind : selectedItem)));
    button.onclick = () => selectCatalogItem(kind);
    if (!family) return button;
    const showColors=event => {event.preventDefault();openVariants(family,kind);};
    button.oncontextmenu=showColors;
    const wrapper=document.createElement('div');
    wrapper.className='variant-card';
    const colorsButton=document.createElement('button');
    colorsButton.className='variant-trigger';
    colorsButton.textContent=family.variants.length+' renk';
    colorsButton.setAttribute('aria-label',family.label+' renk seçenekleri');
    colorsButton.onclick=showColors;
    wrapper.append(button,colorsButton);
    return wrapper;
  });
  const grid=$('#catalog-grid');
  grid.replaceChildren(...entries);
  grid.scrollTop=0;
  previewQueue.clear();
  for (const image of grid.querySelectorAll('img')) {
    const cached=thumbnails.get(pendingPreviews.get(image));
    if (cached) {
      image.src=cached;
      image.classList.remove('preview-pending');
    } else previewQueue.add(image);
  }
  queuePreviews();
  if (!entries.length) $('#catalog-grid').textContent = 'Bu isimde eşya bulunamadı.';
}
const pendingPreviews = new WeakMap();
const previewQueue = new Set();
let previewFrame = 0;
function queuePreviews() {
  if (previewQueue.size && !previewFrame) previewFrame=requestAnimationFrame(processPreviews);
}
function processPreviews() {
  previewFrame = 0;
  if (playing || !['decor','inventory','lights'].includes(overlay)) return;
  const grid=$('#catalog-grid');
  const viewport=grid.getBoundingClientRect();
  const onScreen=[];
  for (const image of previewQueue) {
    if (!image.isConnected) {previewQueue.delete(image);continue;}
    const rect=image.getBoundingClientRect();
    if (rect.bottom>=viewport.top-90 && rect.top<=viewport.bottom+90) onScreen.push(image);
  }
  let rendered = 0;
  for (const image of onScreen) {
    previewQueue.delete(image);
    if (!image.isConnected) continue;
    const url=thumbnail(pendingPreviews.get(image));
    if (url) image.src=url;
    else image.replaceWith(previewFallback());
    image.classList.remove('preview-pending');
    if (++rendered >= 2) break;
  }
  if (onScreen.length > rendered) queuePreviews();
}
$('#catalog-grid').addEventListener('scroll',queuePreviews,{passive:true});
window.addEventListener('resize',queuePreviews);
function previewFallback() {
  const fallback=document.createElement('span');
  fallback.className='preview-fallback';
  fallback.textContent='3D modeli seç';
  return fallback;
}
$('#item-search').oninput = renderCatalog;
$('#moon-collection').onclick = () => {
  const search=$('#item-search');
  search.value=search.value==='Ay Tavşanı' ? '' : 'Ay Tavşanı';
  renderCatalog();
};
renderCatalog();
function assignSlot(index,kind) {
  if (!isEntry(kind) || !Number.isInteger(index) || index<0 || index>=slots.length || index===2 || kind==='lights') return;
  slots[index] = kind;
  if (selectedSlot===index) selectedSlot=-1;
  renderSlots();
  save();
  message(entryName(kind) + ' · Yuva ' + (index+1));
  houseSound('ui');
}
function selectSlot(index) {
  if (!playing) return;
  if (index===selectedSlot && mode===slots[index]) return;
  equip(slots[index],index);
  save();
}
function equip(id,index=-1) {
  if (id !== 'pet') clearToy();
  selectedSlot=index;
  if (id && Object.hasOwn(catalog,id)) {
    selectedItem=id;
    setMode('place');
  } else setMode(id ?? 'empty');
}
function entryName(id) { return tools[id]?.name ?? catalog[id] ?? 'Boş yuva'; }
function entryIcon(id) {
  if (id && Object.hasOwn(catalog,id)) {
    const image=document.createElement('img');
    const url=thumbnail(id);
    if (!url) return previewFallback();
    image.src=url;
    image.alt='';
    image.draggable=false;
    return image;
  }
  const icon=document.createElement('i');
  icon.textContent=tools[id]?.icon ?? '·';
  icon.setAttribute('aria-hidden','true');
  return icon;
}
const slotPicker = $('#assign-slot');
for (let i=0;i<slots.length;i++) if (i!==2) slotPicker.add(new Option(String(i+1),String(i)));
slotPicker.onchange = () => {
  $('#return-slot').disabled = slotPicker.value==='' || !slots[Number(slotPicker.value)];
};
function clearSlot(index) {
  if (index===2 || !slots[index]) return;
  slots[index]=null;
  if (selectedSlot===index) selectedSlot=-1;
  renderSlots();
  save();
  message('Yuva boşaltıldı. Eşya envanterde duruyor.');
}
$('#return-slot').onclick=() => clearSlot(Number(slotPicker.value));
$('#inventory-return').ondragover=event => event.preventDefault();
$('#inventory-return').ondrop=event => {
  event.preventDefault();
  const index=event.dataTransfer.getData('application/x-home-slot');
  if (/^[0-6]$/.test(index)) clearSlot(Number(index));
};
function renderSlots() {
  $('#hotbar').replaceChildren(...slots.map((kind,index) => {
    const button = document.createElement('button');
    const key = document.createElement('kbd');
    key.textContent = index+1;
    const label=document.createElement('span');
    label.textContent=entryName(kind);
    button.append(key,entryIcon(kind),label);
    button.title=entryName(kind);
    button.dataset.empty=String(!kind);
    button.setAttribute('aria-pressed',String(index===selectedSlot));
    button.onclick = () => {
      if (playing) selectSlot(index);
      else {slotPicker.value=String(index);slotPicker.onchange();}
    };
    button.draggable=!!kind && index!==2;
    button.ondragstart=event => {
      event.dataTransfer.effectAllowed='move';
      event.dataTransfer.setData('application/x-home-slot',String(index));
    };
    button.ondragover = event => event.preventDefault();
    button.ondrop = event => {
      event.preventDefault();
      const source=event.dataTransfer.getData('application/x-home-slot');
      if (/^[0-6]$/.test(source)) {
        const from=Number(source);
        if (from===2 || index===2) return;
        [slots[from],slots[index]]=[slots[index],slots[from]];
        if (selectedSlot===from) selectedSlot=index;
        else if (selectedSlot===index) selectedSlot=from;
        renderSlots();
        save();
      } else assignSlot(index,event.dataTransfer.getData('application/x-home-entry'));
    };
    return button;
  }));
  slotPicker.onchange();
}
function clearGhost() {
  if (!ghost) return;
  placementOutline.visible=false;
  scene.remove(ghost);
  ghost.traverse(node => {
    if (!node.isMesh) return;
    node.geometry.dispose();
    node.material.dispose();
  });
  ghost = null;
}
function updateGhost() {
  clearGhost();
  const kind = mode === 'lights' ? lightDraft?.kind : mode === 'place' ? selectedItem : held?.mesh.userData.kind;
  if (!kind) return;
  ghost = furniture(kind);
  ghost.userData.baseY=new THREE.Box3().setFromObject(ghost).min.y;
  const lights = [];
  ghost.traverse(node => {
    if (node.isLight) lights.push(node);
    if (!node.isMesh) return;
    node.material.transparent = true;
    node.material.opacity = .60;
    node.material.depthWrite = false;
  });
  for (const light of lights) ghost.remove(light);
  ghost.visible = false;
  scene.add(ghost);
}
function setMode(next) {
  finishBrush();
  document.body.classList.remove('brush-ready');
  held = null;
  mode = next;
  angle = 0;
  $('#paint-option').hidden = mode !== 'paint';
  $('#align-option').hidden = mode !== 'place' && mode !== 'move';
  updateGhost();
  refreshHint();
  renderSlots();
}

const ray = new THREE.Raycaster();
ray.far = 4.8;
const aimCenter = new THREE.Vector2();
const targetBounds = new THREE.Box3();
const playerBounds = new THREE.Box3();
const placementOutline=new THREE.Box3Helper(targetBounds,0xf2adbb);
placementOutline.material.depthTest=false;
placementOutline.renderOrder=8;
placementOutline.visible=false;
scene.add(placementOutline);
let placementHint='';
let snapHeld = false;
let snappedPlacement = false;
const freePreviewColor = new THREE.Color('#334532');
const snappedPreviewColor = new THREE.Color('#4d4159');
const blockedPreviewColor = new THREE.Color('#8b2727');
function hits(objects) {
  scene.updateMatrixWorld();
  camera.updateMatrixWorld();
  ray.setFromCamera(aimCenter, camera);
  return ray.intersectObjects(objects, true);
}
function rootOf(mesh) {
  while (mesh.parent && mesh.parent !== scene) mesh = mesh.parent;
  return mesh;
}
function visibleTargets(extra = []) {
  return [floor, ...walls, ...doors, ...items.filter(item => item !== held).map(({mesh}) => mesh), ...extra];
}
const wallPaintSurfaces = new Map();
const wallPaintFaces = new Map();
for (const [index,wall] of walls.entries()) {
  const axis=wall.userData.paintAxis;
  if (!axis) continue;
  const size=wall.geometry.parameters;
  for(const sign of [-1,1]) {
    const face=axis==='x' ? (sign===1?4:5) : (sign===1?0:1);
    wallPaintFaces.set(index+':'+face,{wall,sign,axis,width:axis==='x'?size.width:size.depth,height:size.height});
  }
}
function getPaintSurface(key) {
  if (wallPaintSurfaces.has(key)) return wallPaintSurfaces.get(key);
  const face=wallPaintFaces.get(key);
  if (!face) return null;
  const {wall,axis,sign,width,height}=face;
  const canvas=document.createElement('canvas');
  canvas.width=Math.ceil(width*95);
  canvas.height=Math.ceil(height*95);
  const ctx=canvas.getContext('2d');
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  const panel=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshStandardMaterial({
    map:texture,transparent:true,alphaTest:.04,depthWrite:false,roughness:.95,
  }));
  panel.position.copy(wall.position);
  panel.receiveShadow=true;
  const box=wall.geometry.parameters;
  if (axis==='x') {
    panel.position.z+=sign*(box.depth/2+.002);
    panel.rotation.y=sign===1?0:Math.PI;
  } else {
    panel.position.x+=sign*(box.width/2+.002);
    panel.rotation.y=sign*Math.PI/2;
  }
  scene.add(panel);
  const surface={ctx,canvas,texture,panel,width,height};
  wallPaintSurfaces.set(key,surface);
  return surface;
}
function drawPaint(surface,color,brush,from,to) {
  const {ctx,canvas,texture,width}=surface;
  const thickness=brush/width*canvas.width;
  const x=to[0]*canvas.width,y=to[1]*canvas.height;
  ctx.fillStyle=ctx.strokeStyle=color;
  ctx.lineCap='round';
  ctx.lineJoin='round';
  ctx.lineWidth=thickness;
  ctx.beginPath();
  if (from) {
    ctx.moveTo(from[0]*canvas.width,from[1]*canvas.height);
    ctx.lineTo(x,y);
    ctx.stroke();
  } else {
    ctx.arc(x,y,thickness/2,0,Math.PI*2);
    ctx.fill();
  }
  texture.needsUpdate=true;
}
function redrawPaint(keys) {
  for (const key of keys) {
    const surface=getPaintSurface(key);
    if (!surface) continue;
    surface.ctx.clearRect(0,0,surface.canvas.width,surface.canvas.height);
    for (const stroke of paintedStrokes) for (const run of stroke.runs) {
      if (run.key!==key) continue;
      run.points.forEach((point,index) => drawPaint(surface,stroke.color,stroke.brush,run.points[index-1],point));
    }
    surface.texture.needsUpdate=true;
  }
}
redrawPaint(new Set(paintedStrokes.flatMap(stroke => stroke.runs.map(run => run.key))));
let brushStroke;
let brushRun;
function paintWallHit(hit) {
  const axis=hit?.object.userData.paintAxis;
  const normal=hit?.face.normal;
  const component=axis==='x' ? normal?.z : normal?.x;
  if (!axis || Math.abs(component)<.9) return null;
  const face=axis==='x' ? (component>0?4:5) : (component>0?0:1);
  const key=walls.indexOf(hit.object)+':'+face;
  return wallPaintFaces.has(key) ? key : null;
}
function traceBrush(hit) {
  const key=paintWallHit(hit);
  if (!key || hit.distance>3.4) {brushRun=null;return;}
  const surface=getPaintSurface(key);
  surface.panel.updateMatrixWorld();
  const local=surface.panel.worldToLocal(hit.point.clone());
  const point=[.5+local.x/surface.width,.5-local.y/surface.height];
  if (brushRun?.key!==key) {
    brushRun={key,points:[]};
    brushStroke.runs.push(brushRun);
  }
  const previous=brushRun.points.at(-1);
  if (previous && Math.hypot((previous[0]-point[0])*surface.width,(previous[1]-point[1])*surface.height)<.015) return;
  brushRun.points.push(point);
  drawPaint(surface,brushStroke.color,brushStroke.brush,previous,point);
}
function startBrush(hit) {
  finishBrush();
  brushStroke={color:$('#color').value,brush:Number($('#brush-size').value)/100,runs:[]};
  document.body.style.setProperty('--brush-color',brushStroke.color);
  document.body.classList.add('brushing');
  traceBrush(hit);
}
function finishBrush() {
  if (!brushStroke) return;
  const finished=brushStroke;
  brushStroke=null;
  brushRun=null;
  document.body.classList.remove('brushing');
  if (!finished.runs.length) return;
  paintedStrokes.push(finished);
  remember('Fırça darbesi',() => {
    paintedStrokes.pop();
    redrawPaint(new Set(finished.runs.map(run => run.key)));
  });
  save();
}
setMode(selectedSlot < 0 ? 'empty' : 'clean');
function inside(bounds) {
  const yard=exterior.yard;
  const outdoors=bounds.max.x<=0 || bounds.min.x>=houseWidth || bounds.max.z<=0 || bounds.min.z>=houseDepth;
  if(outdoors) return bounds.min.x>=yard.west+.2 && bounds.max.x<=yard.east-.2 &&
    bounds.min.z>=yard.north+.2 && bounds.max.z<=yard.south-.2;
  return bounds.min.x >= .08 && bounds.max.x <= houseWidth - .08 &&
    bounds.min.z >= .08 && bounds.max.z <= houseDepth - .08 && bounds.max.y <= 2.95;
}
function overlaps(a, b) {
  const margin = .002;
  return a.max.x > b.min.x + margin && a.min.x < b.max.x - margin &&
    a.max.y > b.min.y + margin && a.min.y < b.max.y - margin &&
    a.max.z > b.min.z + margin && a.min.z < b.max.z - margin;
}
function blocksFurniturePlacement(a, b) {
  if (!overlaps(a, b)) return false;
  // An item can enter halfway across the narrower footprint along either axis.
  return ['x','z'].every(axis => {
    const shared = Math.min(a.max[axis], b.max[axis]) - Math.max(a.min[axis], b.min[axis]);
    const narrower = Math.min(a.max[axis] - a.min[axis], b.max[axis] - b.min[axis]);
    return shared > narrower * .5 + .002;
  });
}
const supportNormalMatrix = new THREE.Matrix3();
const supportNormal = new THREE.Vector3();
function isTopSurface(hit) {
  return supportNormal.copy(hit.face.normal)
    .applyNormalMatrix(supportNormalMatrix.getNormalMatrix(hit.object.matrixWorld)).y >= .55;
}
function checkPlacement(dt) {
  if (!ghost) return;
  snappedPlacement = false;
  const kind = held?.mesh.userData.kind ?? (mode==='lights' ? lightDraft?.kind : selectedItem);
  const overhead = kind === 'ceiling';
  const height = wallMountHeights[kind];
  const mounted = !!height;
  const ground = mesh => mesh === floor || mesh === exterior.terrain;
  const surfaceHits = hits(visibleTargets(overhead ? [ceiling] : [exterior.terrain]));
  let hit = surfaceHits[0];
  const mountSurface = hit && walls.includes(hit.object) && Math.abs(hit.face.normal.y) < .1;
  if (!mounted && !overhead && hit && !isTopSurface(hit) &&
      items.some(item => item.mesh === rootOf(hit.object))) {
    const roomSurface = surfaceHits.find(({object}) =>
      ground(object) || walls.includes(object) || doors.includes(rootOf(object)));
    if (ground(roomSurface?.object)) hit = roomSurface;
  }
  const support = hit && items.find(item => item.mesh === rootOf(hit.object));
  const stacked = !mounted && !overhead && !!support && isTopSurface(hit);
  const supported=!!(hit && (mounted ? mountSurface : overhead ? hit.object===ceiling : ground(hit.object) || stacked));
  ghost.visible=true;
  valid = false;
  if (!supported) {
    const ahead=camera.getWorldDirection(new THREE.Vector3());
    ahead.y=0;
    if (ahead.lengthSq()<.01) ahead.set(0,0,-1);
    ghost.position.copy(camera.position).addScaledVector(ahead.normalize(),2.05);
    ghost.position.y=overhead?2.695:mounted?1.05:-ghost.userData.baseY;
    ghost.position.x=THREE.MathUtils.clamp(ghost.position.x,exterior.yard.west+.22,exterior.yard.east-.22);
    ghost.position.z=THREE.MathUtils.clamp(ghost.position.z,exterior.yard.north+.22,exterior.yard.south-.22);
    ghost.rotation.y=mounted?camera.rotation.y:angle;
    targetBounds.setFromObject(ghost);
    placementHint=mounted?'Monte etmek için duvara bak':overhead?'Monte etmek için tavana bak':
      'Yerleştirmek için zemine veya bir eşyanın üstüne bak';
    showPlacement(dt);
    return;
  }
  ghost.position.copy(hit.point);
  if ($('#align').checked && (ground(hit.object) || hit.object === ceiling)) {
    ghost.position.x = Math.round(ghost.position.x * 10) / 10;
    ghost.position.z = Math.round(ghost.position.z * 10) / 10;
  }
  if (overhead) ghost.position.y = 2.695;
  if (mounted) {
    const normal = hit.face.normal;
    ghost.rotation.y = Math.atan2(normal.x,normal.z);
    ghost.position.addScaledVector(normal,.009);
    ghost.position.y = THREE.MathUtils.clamp(hit.point.y - height/2,.32,2.9-height);
  } else {
    ghost.rotation.y = angle;
    if (!overhead) ghost.position.y-=ghost.userData.baseY;
  }
  targetBounds.setFromObject(ghost);
  const {x, z} = camera.position;
  playerBounds.min.set(x - .24, 0, z - .24);
  playerBounds.max.set(x + .24, 1.8, z + .24);
  const obstacle = () => {
    if (!inside(targetBounds)) return 'Kenardan biraz uzaklaş';
    if (overlaps(targetBounds,playerBounds)) return 'Bir adım geri çekil';
    if (colliders.some(box => overlaps(targetBounds,box))) return 'Duvara çarpıyor';
    if (doors.some(door => overlaps(targetBounds,door.userData.door.bounds))) return 'Kapının önünden uzaklaştır';
    if (items.some(item => item !== held && (!stacked || item !== support) &&
        blocksFurniturePlacement(targetBounds,item.bounds))) {
      return 'Eşyalar fazla iç içe';
    }
    return '';
  };
  if (snapHeld && (ground(hit.object) || mounted)) {
    const position = ghost.position.clone();
    const axes = mounted ? [Math.abs(hit.face.normal.x) > .5 ? 'z' : 'x'] : ['x','z'];
    const candidates = [];
    for (const item of items) {
      if (item === held || floorTextiles.has(item.mesh.userData.kind)) continue;
      if (Math.abs(item.bounds.min.y - targetBounds.min.y) > .12) continue;
      for (const axis of axes) {
        const other = axis === 'x' ? 'z' : 'x';
        if (item.bounds.max[other] < targetBounds.min[other] - .14 || item.bounds.min[other] > targetBounds.max[other] + .14) continue;
        for (const shift of [item.bounds.max[axis] - targetBounds.min[axis],item.bounds.min[axis] - targetBounds.max[axis]]) {
          if (Math.abs(shift) < .24) candidates.push({axis,other,shift,item});
        }
      }
    }
    candidates.sort((a,b) => Math.abs(a.shift) - Math.abs(b.shift));
    for (const {axis,other,shift,item} of candidates) {
      ghost.position.copy(position);
      ghost.position[axis] += shift;
      const align = item.bounds.min[other] - targetBounds.min[other];
      if (!mounted && Math.abs(align) < .13) ghost.position[other] += align;
      targetBounds.setFromObject(ghost);
      if (!obstacle()) {
        snappedPlacement = true;
        break;
      }
      ghost.position.copy(position);
      targetBounds.setFromObject(ghost);
    }
  }
  placementHint=obstacle();
  valid=!placementHint;
  showPlacement(dt);
}
function showPlacement(dt) {
  placementOutline.visible=!valid || snappedPlacement;
  placementOutline.material.color.copy(valid ? snappedPreviewColor : blockedPreviewColor);
  ghost.traverse(node => {
    if (!node.isMesh) return;
    const color=valid ? (snappedPlacement ? snappedPreviewColor : freePreviewColor) : blockedPreviewColor;
    node.material.emissive.lerp(color,reducedMotion || !dt ? 1 : 1-Math.exp(-19*dt));
  });
}
let carryingCat = false;
let catBeforeCarry;
let catHappyUntil = 0;
let catRestUntil = 0;
let catNextDecision = 0;
let catGoal;
let catRoute = [];
let catSpeed = 0;
let nextGreeting = 0;
let catMeals = saved.meals ?? 0;
let mealTarget;
let eatingUntil = 0;
let fedUntil = 0;
let napTarget;
let petPose = 'head';
let selectedToy = null;
let toySession = null;
const petChoices = {head:'Kafasını okşa', chin:'Gıdısını kaşı', belly:'Göbeğini sev'};
const catToys = {
  ball: ['Keçe top', '#e8a4b7', 'roll'],
  feather: ['Tüy oltası', '#d7a4eb', 'flutter'],
  laser: ['Lazer', '#ff435e', 'laser'],
};
function renderCatMenu() {
  const render = (parent, entries, selected, select) => {
    parent.replaceChildren(...entries.map(([id,label]) => {
      const button=document.createElement('button');
      button.type='button';
      button.textContent=label;
      button.setAttribute('aria-pressed',String(id===selected));
      button.onclick=() => { select(id); renderCatMenu(); };
      return button;
    }));
  };
  render($('#cat-pets'), Object.entries(petChoices), selectedToy ? null : petPose, id => {
    petPose=id;
    selectedToy=null;
    clearToy();
  });
  render($('#cat-toys'), Object.entries(catToys).map(([id,[label]]) => [id,label]), selectedToy, id => {
    clearToy();
    selectedToy=id;
  });
}
function clearToy() {
  if (!toySession) return;
  scene.remove(toySession.mesh);
  disposeItem(toySession.mesh);
  toySession=null;
  catGoal=null;
  catRoute=[];
}
function playWithToy() {
  if (!catArrived) return message('Kedi eve geldiğinde beraber oynayabilirsiniz.');
  if (carryingCat) return message('Oynamak için önce kediyi yere bırak.');
  const [label,color,style]=catToys[selectedToy];
  if (toySession?.style===style && style!=='roll') {
    clearToy();
    return message('Oyun bitti. ♥');
  }
  const hit=hits(visibleTargets())[0];
  if (hit?.object!==floor || !catCanStand(hit.point.x,hit.point.z)) return message('Oyuncak için boş zemine bak.');
  const position=cat.group.position;
  const start=new THREE.Vector2(position.x,position.z);
  const target=new THREE.Vector2(hit.point.x,hit.point.z);
  const route=routeToPlayer(start,target);
  if (!route.length && start.distanceTo(target)>.38) return message('Kedi oyuncağa ulaşamıyor.');
  clearToy();
  const group=new THREE.Group();
  const part=(geometry,tint,x,y,z,sx=1,sy=1,sz=1) => {
    const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:tint,roughness:.85,flatShading:true}));
    mesh.castShadow=true;
    mesh.position.set(x,y,z);
    mesh.scale.set(sx,sy,sz);
    group.add(mesh);
    return mesh;
  };
  const round=() => new THREE.SphereGeometry(.10,10,7);
  if (style==='laser') {
    const dot=new THREE.Mesh(new THREE.CircleGeometry(.039,20),
      new THREE.MeshBasicMaterial({color, toneMapped:false}));
    dot.rotation.x=-Math.PI/2;
    group.add(dot);
  } else if (style==='flutter') {
    part(new THREE.CylinderGeometry(.012,.014,.29,7),'#b18365',0,0,.04).rotation.x=Math.PI/2;
    for (const side of [-1,1]) {
      part(round(),color,side*.042,.025,-.155,.38,.24,.95).rotation.y=side*.55;
    }
  } else {
    part(round(),color,0,0,0);
    part(new THREE.TorusGeometry(.092,.007,5,15),'#ffe3ee',0,0,0).rotation.x=Math.PI/2;
  }
  group.position.copy(hit.point);
  group.position.y=.10;
  scene.add(group);
  const now=performance.now();
  const rollFrom=target.clone();
  if (style==='roll') {
    const towardPlayer=new THREE.Vector2(camera.position.x,camera.position.z).sub(target).clampLength(0,.9);
    for (const fraction of [.25,.5,.75,1]) {
      const point=target.clone().addScaledVector(towardPlayer,fraction);
      if (!catCanStand(point.x,point.y)) break;
      rollFrom.copy(point);
    }
  }
  toySession={mesh:group, target, rollFrom, style, start:now,
    end:now+(style==='roll' ? 11000 : 24000), nextTrack:now, caught:false};
  group.position.set(rollFrom.x,.10,rollFrom.y);
  catRoute=route;
  catGoal=catRoute.shift();
  catHappyUntil=catRestUntil=eatingUntil=0;
  mealTarget=napTarget=null;
  position.y=0;
  catNextDecision=toySession.end+1800;
  if (style==='roll') houseSound('paper');
  message(style==='roll' ? 'Keçe topu yuvarladın!' : label+' açık. Zeminde gezdir, bitirmek için tekrar tıkla.');
}
function updateToy(timestamp,dt) {
  if (!toySession) return '';
  const {mesh,target,rollFrom,style,start,end}=toySession;
  if (timestamp>=end || carryingCat) {
    clearToy();
    return '';
  }
  const time=(timestamp-start)/1000;
  if (style!=='roll' && timestamp>=toySession.nextTrack) {
    toySession.nextTrack=timestamp+145;
    const hit=hits(visibleTargets())[0];
    mesh.visible=hit?.object===floor && catCanStand(hit.point.x,hit.point.z);
    if (!mesh.visible) {
      catGoal=null;
      catRoute=[];
      return 'watch';
    }
    if (Math.hypot(target.x-hit.point.x,target.y-hit.point.z)>.26) {
      target.set(hit.point.x,hit.point.z);
      rollFrom.copy(target);
      const position=cat.group.position;
      catRoute=routeToPlayer(new THREE.Vector2(position.x,position.z),target);
      catGoal=catRoute.shift();
    }
  }
  if (!mesh.visible) return 'watch';
  const near=Math.hypot(cat.group.position.x-target.x,cat.group.position.z-target.y)<.55;
  const roll=1-Math.pow(1-Math.min(time/1.1,1),2);
  mesh.position.x=style==='roll' ? THREE.MathUtils.lerp(rollFrom.x,target.x,roll) :
    THREE.MathUtils.damp(mesh.position.x,target.x,24,dt);
  mesh.position.z=style==='roll' ? THREE.MathUtils.lerp(rollFrom.y,target.y,roll) :
    THREE.MathUtils.damp(mesh.position.z,target.y,24,dt);
  mesh.rotation.x = style==='roll' ? roll*9+Number(near)*Math.sin(time*10)*.48 : Math.sin(time*6)*.6;
  mesh.rotation.y = Math.sin(time*5)*.55;
  mesh.position.y=.10+Math.abs(Math.sin(time*8))*(style==='flutter' ? .23 : near ? .11 : .035*(1-roll));
  if (style==='laser') {
    mesh.position.y=.012;
    mesh.rotation.set(0,0,0);
    mesh.scale.setScalar(1+Math.sin(time*11)*.12);
  }
  if (!near) return 'watch';
  if (Math.hypot(target.x-cat.group.position.x,target.y-cat.group.position.z)>.07) {
    faceCat(target.x-cat.group.position.x,target.y-cat.group.position.z,dt,10);
  }
  if (style==='roll' && roll===1 && !toySession.caught) {
    toySession.caught=true;
    toySession.end=timestamp+1800;
    sparkle(mesh.position,'#ffbdd5');
    purr('greet',catDistance());
    message('Topu patisiyle yakaladı!');
  }
  return Math.sin(time*3)>.05 ? 'pounce' : 'watch';
}

function catDistance() {
  return carryingCat ? 0 : cat.group.position.distanceTo(camera.position);
}

function approachCatItem(item, radius) {
  const position = cat.group.position;
  const start = new THREE.Vector2(position.x,position.z);
  const spot = item.mesh.position;
  const directions = radius ? [[radius,0],[-radius,0],[0,radius],[0,-radius]] : [[0,0]];
  for (const [dx,dz] of directions) {
    const target = new THREE.Vector2(spot.x+dx,spot.z+dz);
    if (!catCanStand(target.x,target.y)) continue;
    if (start.distanceTo(target)<.34) return true;
    const route = routeToPlayer(start,target);
    if (!route.length) continue;
    catRoute=route;
    catGoal=catRoute.shift();
    return true;
  }
  return false;
}

function callCat() {
  if (!catArrived) return message('Kedi henüz eve uğramadı.');
  if (carryingCat) return message('Kedi zaten kucağında.');
  const position = cat.group.position;
  const direction = new THREE.Vector2(camera.position.x - position.x, camera.position.z - position.z);
  const distance = direction.length();
  if (distance > 10) return message('Kedinin duyabilmesi için biraz yaklaş.');
  clearToy();
  catRestUntil = 0;
  cat.group.position.y=0;
  napTarget=null;
  mealTarget=null;
  eatingUntil=0;
  catHappyUntil = 0;
  catNextDecision = performance.now() + 11000;
  const start = new THREE.Vector2(position.x, position.z);
  const target = start.clone().add(direction.setLength(Math.max(0, distance - .75)));
  catRoute = routeToPlayer(start, target);
  catGoal = catRoute.shift();
  message(catGoal || distance <= .8 ? 'Pisi pisi…' : 'Kedinin yolu kapalı.');
}

function petCat() {
  if (!catArrived) return message('Henüz bir ziyaretçin yok.');
  const hit = carryingCat ? null : hits(visibleTargets([cat.group]))[0];
  if (!carryingCat && (!hit || rootOf(hit.object) !== cat.group || hit.distance > 2.4)) {
    return message('Kediye yaklaş, ona bak ve tıkla.');
  }
  clearToy();
  mealTarget=napTarget=null;
  eatingUntil=catRestUntil=0;
  catHappyUntil = performance.now() + 3600;
  catGoal = null;
  catRoute = [];
  catNextDecision = catHappyUntil + 900;
  petAnimationStart=performance.now();
  purr('pet',catDistance());
  if (hit) sparkle(hit.point, '#f4a9ae');
  message({head:'Başını eline yasladı. ♥',chin:'Çenesini kaldırdı. Mır mır…',belly:'Patilerini toplayıp sırtüstü döndü. ♥'}[petPose]);
}
function animatePetHand(timestamp) {
  const time=(timestamp-petAnimationStart)/1000;
  petHand.visible=!reducedMotion && time>=0 && time<2.5 && playing;
  if(!petHand.visible) return;
  const reach=Math.min(1,time/.36,(2.5-time)/.38);
  const easing=reach*reach*(3-2*reach);
  if (carryingCat) petLocal.set(.30,-.32,-.66);
  else camera.worldToLocal(cat.petAnchor(petPose,petLocal));
  petLocal.z=THREE.MathUtils.clamp(petLocal.z,-1.15,-.44);
  petLocal.x=THREE.MathUtils.clamp(petLocal.x+.07,.045,.43);
  petLocal.y=THREE.MathUtils.clamp(petLocal.y,-.34,.16);
  const stroke=Math.sin(time*(petPose==='chin' ? 14 : 8))*.028*easing;
  petHand.position.set(THREE.MathUtils.lerp(.46,petLocal.x,easing),
    THREE.MathUtils.lerp(-.57,petLocal.y,easing)+stroke,
    THREE.MathUtils.lerp(-.44,petLocal.z,easing)+stroke*(petPose==='belly' ? 2 : .68));
  petHand.rotation.set(.13+stroke*4,-.23,.13);
}
function faceCat(dx,dz,dt,speed) {
  const current=cat.group.rotation.y;
  const delta=THREE.MathUtils.euclideanModulo(Math.atan2(dx,dz)-current+Math.PI,Math.PI*2)-Math.PI;
  cat.group.rotation.y=current+delta*(1-Math.exp(-speed*dt));
}

function catCanStand(x, z) {
  const {yard}=exterior;
  if (x<yard.west+.25 || x>yard.east-.25 || z<yard.north+.25 || z>yard.south-.25) return false;
  catBounds.min.set(x - .17, .035, z - .17);
  catBounds.max.set(x + .17, .58, z + .17);
  return !colliders.some(box => overlaps(catBounds, box)) &&
    !doors.some(door => overlaps(catBounds, door.userData.door.bounds)) &&
    !items.some(({mesh,bounds}) => mesh.userData.kind!=='catCushion' && !floorTextiles.has(mesh.userData.kind) && overlaps(catBounds, bounds));
}
const catBounds = new THREE.Box3();
function routeToPlayer(start, target) {
  const spacing = .36;
  const queue = [{x: 0, z: 0, parent: null}];
  const seen = new Set(['0,0']);
  const neighbors = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let index = 0; index < queue.length && index<1750; index++) {
    const node = queue[index];
    const x = start.x + node.x * spacing;
    const z = start.y + node.z * spacing;
    if (Math.hypot(x - target.x, z - target.y) <= spacing) {
      const route = [];
      for (let step = node; step.parent; step = step.parent) {
        route.push(new THREE.Vector2(start.x + step.x * spacing, start.y + step.z * spacing));
      }
      return route.reverse();
    }
    for (const [dx, dz] of neighbors) {
      const nextX = node.x + dx;
      const nextZ = node.z + dz;
      const key = `${nextX},${nextZ}`;
      if (seen.has(key)) continue;
      if (!catCanStand(x + dx * spacing, z + dz * spacing) ||
          !catCanStand(x + dx * spacing / 2, z + dz * spacing / 2)) continue;
      seen.add(key);
      queue.push({x: nextX, z: nextZ, parent: node});
    }
  }
  return [];
}
function followCompanion(dt, timestamp, target, threat) {
  const p=cat.group.position;
  const fleeing=threat && p.distanceToSquared(threat)<(catScared?32:14);
  if(Boolean(fleeing)!==catScared){catScared=Boolean(fleeing);nextFollow=0;raid?.petCue(fleeing?'hiss':'meow',p);}
  const far=Math.hypot(p.x-target.x,p.z-target.z)>1.05;
  if(timestamp>=nextFollow && (far || fleeing)) {
    nextFollow=timestamp+650;
    let dx=fleeing?p.x-threat.x:target.x-p.x,dz=fleeing?p.z-threat.z:target.z-p.z;
    const len=Math.hypot(dx,dz)||1;
    const step=fleeing ? 2.6 : Math.max(0,Math.min(len-.85,3));
    const choices=fleeing?[0,.8,-.8,1.6,-1.6]:[0];
    for(const angle of choices){
      const x=p.x+(dx*Math.cos(angle)-dz*Math.sin(angle))/len*step;
      const z=p.z+(dx*Math.sin(angle)+dz*Math.cos(angle))/len*step;
      const goal=new THREE.Vector2(x,z);
      if (!fleeing && !catCanStand(x,z)) goal.set(target.x,target.z);
      if(!fleeing && (p.x<0)!==(target.x<0) && Math.abs(p.z-entranceZ)>.55) goal.set(p.x<0 ? -.65 : .65,entranceZ);
      if(!catCanStand(goal.x,goal.y))continue;
      followRoute=routeToPlayer(new THREE.Vector2(p.x,p.z),goal);
      if(followRoute.length)break;
    }
  }
  const next=followRoute[0];let moving=false;
  if(next && (far || fleeing)){
    const dx=next.x-p.x,dz=next.y-p.z,len=Math.hypot(dx,dz);
    const scale=Math.min(1,dt*(fleeing?2.8:1.85)/Math.max(.001,len));
    const x=p.x+dx*scale,z=p.z+dz*scale;
    if(catCanStand(x,z)){p.set(x,0,z);faceCat(dx,dz,dt,11);moving=true;if(scale===1)followRoute.shift();}
    else {followRoute=[];}
  }
  cat.animate(dt,timestamp/1000,moving,!moving,false,false,0,'head',fleeing?'flee':'',true);
}
function updateCat(dt, timestamp) {
  if (!catArrived) return;
  const position = cat.group.position;
  const happy = timestamp < catHappyUntil;
  if(playing && !carryingCat && !happy && !toySession && !mealTarget && !eatingUntil && position.distanceToSquared(camera.position)>9){followCompanion(dt,timestamp,camera.position,null);return;}
  if (mealTarget && (!items.includes(mealTarget) || !mealTarget.mesh.userData.feed.visible)) {
    eatingUntil=0;mealTarget=null;catGoal=null;catRoute=[];
  }
  if (napTarget && !items.includes(napTarget)) {
    napTarget=null;catRestUntil=0;position.y=0;catGoal=null;catRoute=[];
  }
  if (eatingUntil && timestamp>=eatingUntil && mealTarget) {
    mealTarget.mesh.userData.feed.visible=false;
    mealTarget=null;
    eatingUntil=0;
    fedUntil=timestamp+75000;
    catMeals++;
    purr('meal',catDistance());
    message('Kedi mamasını bitirdi. ♥');
    save();
  }
  if (playing && !carryingCat && !catGoal && !eatingUntil && timestamp>=catRestUntil) {
    position.y=0;
    if (mealTarget) {
      const bowl=mealTarget.mesh.position;
      if (Math.hypot(position.x-bowl.x,position.z-bowl.z)<.89) {
        cat.group.rotation.y=Math.atan2(bowl.x-position.x,bowl.z-position.z);
        eatingUntil=timestamp+3500;
        napTarget=null;
      } else mealTarget=null;
    }
    if (napTarget && !mealTarget) {
      const bed=napTarget.mesh.position;
      if (Math.hypot(position.x-bed.x,position.z-bed.z)<.39) {
        position.set(bed.x,.11,bed.z);
        catRestUntil=timestamp+14000;
        catNextDecision=catRestUntil+1800;
        if (catDistance()<3) purr('rest',catDistance());
      }
      napTarget=null;
    }
  }
  let walking = false;
  if (playing && !toySession && !happy && !carryingCat && !catGoal && !eatingUntil && timestamp >= catNextDecision) {
    const bowl=items.find(item => item.mesh.userData.feed?.visible);
    const cushion=items.find(item => item.mesh.userData.kind==='catCushion');
    if (bowl && timestamp>=fedUntil && approachCatItem(bowl,.52)) {
      mealTarget=bowl;
      catNextDecision=timestamp+7500;
      return;
    }
    if (cushion && Math.random()<.42 && approachCatItem(cushion,0)) {
      napTarget=cushion;
      catNextDecision=timestamp+7500;
      return;
    }
    const direction = new THREE.Vector2(camera.position.x - position.x, camera.position.z - position.z);
    const distance = direction.length();
    if (distance > .84 && distance < 5 + Math.min(catMeals,4)*.55) {
      direction.setLength(Math.min(distance - .67, 2));
      catGoal = new THREE.Vector2(position.x, position.z).add(direction);
    } else if (Math.random() < .52) {
      catGoal = new THREE.Vector2(position.x + (Math.random() - .5) * 4,
        position.z + (Math.random() - .5) * 4);
    } else {
      catRestUntil = timestamp + 2800;
    }
    catNextDecision = timestamp + 3600 + Math.random() * 2300;
  }
  if (playing && catGoal && !happy && !carryingCat) {
    const dx = catGoal.x - position.x;
    const dz = catGoal.y - position.z;
    const distance = Math.hypot(dx, dz);
    const speed = toySession ? 1.52 : .86;
    catSpeed = THREE.MathUtils.damp(catSpeed,catRoute.length ? speed : Math.min(speed,distance*6),9,dt);
    const step = Math.min(distance, dt * catSpeed);
    if (distance > .06) {
      const nextX = position.x + dx / distance * step;
      const nextZ = position.z + dz / distance * step;
      if (catCanStand(nextX, nextZ) && (toySession || Math.hypot(nextX - camera.position.x, nextZ - camera.position.z) > .52)) {
        faceCat(dx,dz,dt,10);
        position.set(nextX, 0, nextZ);
        walking = true;
      }
    }
    if (walking && !toySession && !mealTarget && !napTarget && timestamp >= nextGreeting && Math.hypot(position.x-camera.position.x,position.z-camera.position.z) < .92) {
      purr('greet',catDistance());
      nextGreeting = timestamp + 55000;
      catHappyUntil = timestamp + 2400;
      catGoal = null;
      catRoute = [];
    }
    if (!walking) {
      catGoal = distance <= .06 ? catRoute.shift() : null;
      if (!catGoal) catRoute = [];
    }
  }
  const petTime=(timestamp-petAnimationStart)/1000;
  if (!walking) catSpeed=THREE.MathUtils.damp(catSpeed,0,13,dt);
  const petting=petTime>=0 && petTime<2.5
    ? THREE.MathUtils.smoothstep(Math.min(petTime,2.5-petTime),0,.52) : 0;
  const toyPose = playing ? updateToy(timestamp,dt) : '';
  cat.animate(dt, timestamp / 1000, walking, !carryingCat && timestamp < catRestUntil,
    happy || carryingCat, !!eatingUntil,petting,petPose,toyPose,!carryingCat);
}

function toggleCat() {
  if (!catArrived) return message('Henüz bir ziyaretçin yok.');
  if (carryingCat) {
    const hit = hits(visibleTargets())[0];
    if (!hit || hit.object !== floor || hit.point.x < .3 || hit.point.x > houseWidth - .3 ||
        hit.point.z < .3 || hit.point.z > houseDepth - .3 ||
        colliders.some(box => {
          const nearest = box.clampPoint(hit.point, new THREE.Vector3());
          return nearest.distanceTo(hit.point) < .27;
        })) return message('Kediyi bırakmak için boş bir zemine bak.');
    if (!catCanStand(hit.point.x, hit.point.z)) return message('Kediyi bırakmak için boş bir zemine bak.');
    scene.add(cat.group);
    cat.group.position.copy(hit.point);
    cat.group.rotation.set(0, camera.rotation.y, 0);
    carryingCat = false;
    message('Minik misafir patilerini yere bastı.');
    save();
    return;
  }
  const hit = hits(visibleTargets([cat.group]))[0];
  if (hit && rootOf(hit.object) === cat.group && hit.distance < 2.4) {
    catBeforeCarry = cat.group.position.toArray();
    catGoal = null;
    catRoute = [];
    mealTarget=null;napTarget=null;eatingUntil=0;catRestUntil=0;
    carryingCat = true;
    camera.add(cat.group);
    cat.group.position.set(.36, -.55, -.68);
    cat.group.rotation.set(-.14, Math.PI - .38, .05);
    message('Kedi kucağında. Bırakmak için zemine bak.');
  }
}
const history = [];
function remember(label, revert, discard) {
  history.push({label,revert,discard});
  if (history.length > 25) history.shift().discard?.();
  showUndo();
}
function showUndo() {
  $('#undo').disabled = !history.length;
  $('#undo').textContent = history.length ? 'Geri al · ' + history.at(-1).label + ' (Z)' : 'Geri al · Z';
}
function undo() {
  const last = history.at(-1);
  if (!last) return message('Geri alınacak bir düzenleme yok.');
  if (last.revert() === false) return message('Eşyanın önceki yerinden biraz uzaklaş veya kapıyı kapat.');
  history.pop();
  held = null;
  updateGhost();
  updateLighting();
  updateCleaning();
  save();
  showUndo();
  message(last.label + ' geri alındı.');
}
$('#undo').onclick = undo;
function disposeItem(mesh) {
  mesh.userData.photoSurface?.material.map?.dispose();
  mesh.traverse(node => {
    if (node.isLight) node.dispose();
    if (!node.isMesh) return;
    node.geometry.dispose();
    node.material.dispose();
  });
}
function canRestore(bounds, kind) {
  updatePlayerBounds(camera.position.x,camera.position.z);
  return (floorTextiles.has(kind) || !overlaps(playerBounds,bounds)) &&
    !doors.some(door => overlaps(door.userData.door.bounds,bounds));
}
function act() {
  if (!playing) return;
  if (raid) return raid.shoot();
  if (interactWithVisitor(false)) return;
  if (mode==='paint') {
    const hit=hits(visibleTargets())[0];
    if (paintWallHit(hit) && hit.distance<=3.4) {startBrush(hit);finishBrush();return;}
  }
  if (mode==='empty') return message('Bir araç seç veya Tab ile envanteri aç.');
  if (mode==='place' && !selectedItem) return openCatalog();
  if (mode==='lights' && !ghost) return interactWithTarget();
  if (mode === 'pet') return selectedToy ? playWithToy() : petCat();
  if (ghost) {
    checkPlacement();
    if (!valid) return message(placementHint);
    sparkle(ghost.position, '#f3d6a0');
    houseSound('place');
    if (held) {
      const item = held;
      const previous = item.mesh.position.clone();
      const rotation = item.mesh.rotation.y;
      const bounds = item.bounds.clone();
      remember('Taşıma', () => {
        if (!canRestore(bounds,item.mesh.userData.kind)) return false;
        item.mesh.position.copy(previous);
        item.mesh.rotation.y = rotation;
        item.bounds.copy(bounds);
      });
      held.mesh.position.copy(ghost.position);
      held.mesh.rotation.y = ghost.rotation.y;
      held.bounds.setFromObject(held.mesh);
      held = null;
      updateGhost();
    } else {
      const draft = mode==='lights' ? lightDraft : null;
      const placed = addItem(draft?.kind ?? selectedItem, ghost.position.toArray(), ghost.rotation.y,draft?.tint,draft?.strength);
      remember('Yerleştirme', () => {
        scene.remove(placed.mesh);
        items.splice(items.indexOf(placed),1);
        disposeItem(placed.mesh);
      });
    }
    updateLighting();
    save();
    return;
  }
  const hit = hits(visibleTargets(dirt))[0];
  if (!hit) return;
  const root = rootOf(hit.object);
  const entry = items.find(item => item.mesh === root);
  const previousTint = entry?.mesh.userData.tint;
  const materialColors = [];
  if (mode === 'paint' && entry) entry.mesh.traverse(part => {
    for (const color of [part.color,part.material?.color,part.material?.emissive]) {
      if (color) materialColors.push([color,color.clone()]);
    }
  });
  if (mode === 'clean' && root.userData.dirt !== undefined) {
    remember('Toplama', () => { cleaned.delete(root.userData.dirt); dirt.push(root); scene.add(root); });
    cleaned.add(root.userData.dirt);
    dirt.splice(dirt.indexOf(root), 1);
    scene.remove(root);
    houseSound('paper');
    sparkle(hit.point, '#ffeac0');
    updateCleaning();
    if (!reducedMotion) $('#clean-summary').animate(
      [{transform: 'scale(1)'}, {transform: 'scale(1.06)'}, {transform: 'scale(1)'}], 340);
    message(dirt.length ? 'Bir köşe daha tertemiz!' : 'Bütün ev tertemiz!');
  } else if (mode === 'paint' && entry && tintItem(entry.mesh, $('#color').value)) {
    remember('Eşya rengi', () => {
      for (const [color,original] of materialColors) color.copy(original);
      entry.mesh.userData.tint = previousTint;
    });
    updateLighting();
    sparkle(hit.point,$('#color').value);
    message(catalog[entry.mesh.userData.kind] + ' için renk kaydedildi.');
  } else if (mode === 'paint' && root.userData.wall) {
    return message('Fırçayı kullanmak için duvarın geniş yüzüne yaklaş.');
  } else if (mode === 'move' && entry) {
    if (supportsItem(entry)) return message('Önce üzerindeki eşyaları al.');
    held = entry;
    angle = entry.mesh.rotation.y;
    updateGhost();
    message('Taşımak için yeni bir yüzeye bak.');
  } else if (mode === 'remove' && entry) {
    if (supportsItem(entry)) return message('Önce üzerindeki eşyaları al.');
    scene.remove(entry.mesh);
    items.splice(items.indexOf(entry), 1);
    updateLighting();
    remember('Kaldırma', () => {
      if (!canRestore(entry.bounds,entry.mesh.userData.kind)) return false;
      items.push(entry);
      scene.add(entry.mesh);
    }, () => disposeItem(entry.mesh));
  }
  save();
}

function supportsItem(entry) {
  const {min, max} = entry.bounds;
  return items.some(({bounds}) => bounds !== entry.bounds &&
    Math.abs(bounds.min.y - max.y) < .012 && bounds.min.x < max.x &&
    bounds.max.x > min.x && bounds.min.z < max.z && bounds.max.z > min.z);
}

function pause() {
  requestingMouse = false;
  setPlaying(false);
  if (document.pointerLockElement === canvas) document.exitPointerLock();
}

function toggleDoor(hinge,viewer=camera) {
  const door = hinge.userData.door;
  const next = door.open ? door.closedAngle : door.openAngle;
  const current = hinge.rotation.y;
  updatePlayerBounds(viewer.position.x, viewer.position.z);
  let obstructed = false;
  for (let step = 1; step <= 8; step++) {
    hinge.rotation.y = THREE.MathUtils.lerp(current, next, step / 8);
    targetBounds.setFromObject(hinge);
    if (overlaps(targetBounds, playerBounds) ||
        items.some(item => overlaps(targetBounds, item.bounds))) {
      obstructed = true;
      break;
    }
  }
  hinge.rotation.y = current;
  if (obstructed) return message('Kapıyı oynatmak için biraz yer aç.');
  door.open = !door.open;
  door.angle = next;
  doorSound(door.open);
}

function interact() {
  if (interactWithVisitor()) return;
  const hit = hits(visibleTargets())[0];
  const hinge = hit && rootOf(hit.object);
  if (hinge?.userData.photoSurface && hit.distance<2.4) return openPhotoFrame(hinge);
  if (hinge?.userData.feed && hit.distance < 2.4) {
    if (hinge.userData.feed.visible) return message('Mama kabı dolu.');
    hinge.userData.feed.visible=true;
    catNextDecision=0;
    houseSound('paper');
    save();
    return message('Mama kabını doldurdun.');
  }
  if (hinge?.userData.kind === 'musicBox' && hit.distance < 2.4) {
    playMusicBox();
    message('Müzik kutusu çalıyor ♫');
    return;
  }
  const door = hinge?.userData.door;
  if (door && hit.distance < 2.4) return toggleDoor(hinge);
  const catHit = catArrived && !carryingCat ? hits(visibleTargets([cat.group]))[0] : null;
  if (catHit && rootOf(catHit.object) === cat.group && catHit.distance < 2.4) return petCat();
  message('Etkileşim için kapıya, lambaya, kediye veya müzik kutusuna yaklaş.');
}

function setPlaying(value) {
  playing = value;
  lastMousePoint = null;
  document.body.classList.toggle('playing', value);
  if (!value) {
    lookTarget.set(camera.rotation.x,camera.rotation.y);
    snapHeld = false;
    queuePreviews();
    finishBrush();
    document.body.classList.remove('brush-ready');
    keySet.clear();
    motion.stop();
  }
  refreshHint();
}
function toggleCrouch() {
  if (!playing) return;
  crouched=!crouched;
  document.body.classList.toggle('crouched',crouched);
  $('#crouch').setAttribute('aria-pressed',String(crouched));
  $('#crouch').textContent=crouched?'Ayağa kalk':'Eğil';
  message(crouched?'Eğildin. C ile ayağa kalk.':'Ayağa kalktın.');
}
$('#crouch').onclick=toggleCrouch;
let requestingMouse = false;
let ignoreLockWarp = false;
let lastMousePoint = null;
function mouseLockFailed() {
  if (!requestingMouse) return;
  requestingMouse = false;
  setPlaying(true);
}
function resume() {
  document.activeElement?.blur();
  if (mobile || document.pointerLockElement === canvas) {
    setPlaying(true);
    return;
  }
  if (requestingMouse) return;
  requestingMouse = true;
  try { canvas.requestPointerLock()?.catch(mouseLockFailed); }
  catch { mouseLockFailed(); }
}
document.addEventListener('pointerlockchange', () => {
  lastMousePoint = null;
  ignoreLockWarp = true;
  document.body.classList.toggle('mouse-locked', document.pointerLockElement === canvas);
  if (document.pointerLockElement === canvas) {
    if (requestingMouse) {
      requestingMouse = false;
      setPlaying(true);
    } else if (!playing) document.exitPointerLock();
  } else if (playing && !mobile) {
    if (raid && !raidShop) setDreamPaused(true);
    else if (!raid) openSettings();
  }
});
document.addEventListener('pointerlockerror', mouseLockFailed);
const dreamResult=$('#dream-result');
dreamResult.addEventListener('cancel',event=>event.preventDefault());
$('#result-resume').onclick=()=>{
  dreamResult.close();
  resume();
};
$('#start').onclick = () => {
  if (!opening) return;
  opening.traverse(part => {
    if (part.isMesh) { part.geometry.dispose(); part.material.map?.dispose(); part.material.dispose(); }
    if (part.isLight) part.dispose();
  });
  opening = null;
  prepareDreamAudio(enableSound());
  houseSound('ui');
  $('#intro').hidden = true;
  document.body.classList.add('started');
  resume();
};
$('#start').disabled = false;
$('#loading').hidden = true;
$('#resume').onclick = resume;
$('#menu').onclick = openSettings;
const testDreamButton=$('#try-red-moon');
testDreamButton.hidden=!dreamUsed;
testDreamButton.onclick=()=>{
  if (!dreamUsed) return;
  if (doorFullyClosed()) startDream();
  else { manualDreamPending=true; resume(); message('Rüyayı başlatmak için giriş kapısını kapat.'); }
};
$('#red-moon-music').onclick=event=>{
  if(raid) event.currentTarget.textContent=raid.toggleMusic()?'Müziği devam ettir':'Müziği durdur';
};
$('#red-moon-resume').onclick = () => setDreamPaused(false);
$('#red-moon-wake').onclick = () => raid?.wake();
$('#red-moon-reload').onclick = () => raid?.action('KeyR');
$('#red-moon-trap').onclick = () => raid?.action('KeyF');
$('#action').onclick = act;
$('#interact').onclick = interactWithTarget;
$('#carry').onclick = toggleCat;
$('#call-cat').onclick = callCat;
$('#turn').onclick = () => { angle += Math.PI / 4; };
const lookTarget = new THREE.Vector2(camera.rotation.x,camera.rotation.y);
function look(dx, dy) {
  if (raid) {
    if (raidShop || raidPaused) return;
    raid.camera.rotation.y-=dx*.0027;
    raid.camera.rotation.x=THREE.MathUtils.clamp(raid.camera.rotation.x-dy*.0027,-1.49,1.49);
    return;
  }
  lookTarget.y -= dx * .0027;
  lookTarget.x = THREE.MathUtils.clamp(lookTarget.x - dy * .0027, -1.49, 1.49);
}
document.addEventListener('mousemove', event => {
  if (!playing || mobile) return;
  if (document.pointerLockElement === canvas) {
    if (ignoreLockWarp) { ignoreLockWarp=false; return; }
    if (Math.abs(event.movementX)>innerWidth/2 || Math.abs(event.movementY)>innerHeight/2) return;
    look(event.movementX, event.movementY);
    return;
  }
  if (raidShop || raidPaused || event.target!==canvas) { lastMousePoint=null; return; }
  if (lastMousePoint) look(event.clientX - lastMousePoint.x, event.clientY - lastMousePoint.y);
  lastMousePoint = {x:event.clientX, y:event.clientY};
});
document.documentElement.addEventListener('mouseleave', () => { lastMousePoint = null; });
window.addEventListener('blur', () => { lastMousePoint = null; });
let touchLook;
canvas.addEventListener('pointerdown', event => {
  if (!playing || event.button !== 0) return;
  if (event.pointerType === 'touch') {
    touchLook = {id:event.pointerId, x:event.clientX, y:event.clientY};
    canvas.setPointerCapture(event.pointerId);
    return;
  }
  if (raid) return raid.trigger(true);
  if (mode==='paint' && visitorAction()!=='letter') {
    const hit=hits(visibleTargets())[0];
    if (paintWallHit(hit) && hit.distance<=3.4) {startBrush(hit);return;}
  }
  act();
});
canvas.addEventListener('pointermove', event => {
  if (!playing || touchLook?.id !== event.pointerId) return;
  look(event.clientX - touchLook.x, event.clientY - touchLook.y);
  touchLook.x = event.clientX;
  touchLook.y = event.clientY;
});
canvas.addEventListener('lostpointercapture', event => {
  if (touchLook?.id === event.pointerId) touchLook = null;
});
window.addEventListener('pointerup',finishBrush);
window.addEventListener('pointerup',event=>{if(event.button===0) raid?.trigger(false);});
window.addEventListener('pointercancel',finishBrush);
window.addEventListener('pointercancel',()=>raid?.trigger(false));
window.addEventListener('blur',finishBrush);
window.addEventListener('blur',()=>raid?.trigger(false));
canvas.addEventListener('mousedown', event => {
  if (playing && ghost && event.button === 2) snapHeld = true;
});
window.addEventListener('mouseup', event => {
  if (event.button === 2) snapHeld = false;
});
window.addEventListener('blur', () => { snapHeld = false; });
window.addEventListener('pointercancel', () => { snapHeld = false; });
canvas.addEventListener('contextmenu', event => event.preventDefault());
let catalogLight;
let lightDraft;
let editingFrame;
let photoRequest=0;
function openPhotoFrame(frame) {
  editingFrame=frame;
  photoRequest++;
  $('#photo-file').value='';
  $('#photo-frame-name').textContent=catalog[frame.userData.kind];
  $('#photo-message').textContent='Fotoğraf çerçeveye ortalanarak sığdırılır.';
  $('#remove-photo').disabled=!frame.userData.photo;
  openOverlay('photo');
}
function changePhoto(frame,photo) {
  const previous=frame.userData.photo;
  setFramePhoto(frame,photo);
  if (!save()) {
    setFramePhoto(frame,previous);
    $('#photo-message').textContent='Tarayıcıda yeterli kayıt alanı yok.';
    return;
  }
  remember('Çerçeve fotoğrafı',()=>setFramePhoto(frame,previous));
  $('#remove-photo').disabled=!photo;
  $('#photo-message').textContent=photo?'Fotoğraf çerçeveye eklendi.':'Fotoğraf çerçeveden çıkarıldı.';
}
$('#photo-file').onchange=async event => {
  const file=event.target.files[0];
  const frame=editingFrame;
  if (!file || !frame) return;
  const request=++photoRequest;
  try {
    if (file.size>15*1024*1024 || !/^image\/(jpeg|png|webp|avif)$/.test(file.type)) {
      $('#photo-message').textContent='15 MB altında JPG, PNG, WebP veya AVIF seç.';
      return;
    }
    const bitmap=await createImageBitmap(file);
    try {
      if (request!==photoRequest || overlay!=='photo' || playing || !items.some(entry=>entry.mesh===frame)) return;
      const aspect=frame.userData.photoAspect;
      const canvas=document.createElement('canvas');
      canvas.width=Math.round(400*Math.min(1,aspect));
      canvas.height=Math.round(400*Math.min(1,1/aspect));
      const scale=Math.max(canvas.width/bitmap.width,canvas.height/bitmap.height);
      const w=bitmap.width*scale,h=bitmap.height*scale;
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='#f2e2cb';
      ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(bitmap,(canvas.width-w)/2,(canvas.height-h)/2,w,h);
      changePhoto(frame,canvas.toDataURL('image/jpeg',.78));
    } finally { bitmap.close(); }
  } catch {
    if (request===photoRequest) $('#photo-message').textContent='Fotoğraf açılamadı. Başka bir dosya seç.';
  } finally { if (request===photoRequest) event.target.value=''; }
};
$('#remove-photo').onclick=() => {
  photoRequest++;
  if (editingFrame?.userData.photo) changePhoto(editingFrame,undefined);
};
const catalogQueries=new Map();
function openOverlay(next) {
  const catalogs=['inventory','decor','lights'];
  const search=$('#item-search');
  if(catalogs.includes(overlay)) catalogQueries.set(overlay,search.value);
  if(catalogs.includes(next)) search.value=catalogQueries.get(next)??'';
  overlay=next;
  document.body.dataset.overlay=next;
  $('#panel-title').textContent = {inventory:'Envanter',decor:'Dekor',lights:'Işık kataloğu',paint:'Boya',settings:'Ayarlar',photo:'Fotoğraf çerçevesi',cat:'Kediyle vakit geçir'}[next];
  if (['inventory','decor','lights'].includes(next)) renderCatalog();
  pause();
}
function openCatalog() {
  $('#target-light').hidden=true;
  openOverlay('inventory');
}
function openSettings() {
  $('#target-light').hidden=true;
  openOverlay('settings');
}
$('#mouse-menu').onclick=openSettings;
document.body.dataset.overlay=overlay;
function interactWithTarget() {
  if (raid) return raid.action('KeyE');
  if (interactWithVisitor()) return;
  const nearest=hits(visibleTargets())[0];
  const door=nearest && rootOf(nearest.object);
  if (door?.userData.door && nearest.distance<2.4) return toggleDoor(door);
  if (mode==='lights') {
    const hit=hits(visibleTargets())[0];
    const target=hit && rootOf(hit.object);
    catalogLight=hit?.distance<=2.4 && target.children.some(part => part.isPointLight) ? target : null;
    lightDraft=null;
    updateGhost();
    $('#item-search').value='';
    if (catalogLight) {
      const color=catalogLight.children.find(part => part.isPointLight).color;
      showLightSettings(catalogLight.userData.kind,'#'+color.getHexString(),catalogLight.userData.strength,false);
    } else $('#target-light').hidden=true;
    return openOverlay('lights');
  }
  if (mode==='pet') {
    renderCatMenu();
    return openOverlay('cat');
  }
  if (mode==='place' || mode==='paint') {
    const hit=hits(visibleTargets())[0];
    const target=hit && rootOf(hit.object);
    if (target?.userData.photoSurface && hit.distance<2.4) return openPhotoFrame(target);
  }
  if (mode==='place') return openOverlay('decor');
  if (mode!=='paint') return interact();
  openOverlay('paint');
}
function showLightSettings(kind,tint,strength,draft) {
  $('#target-light').hidden=false;
  $('#target-light-name').textContent=catalog[kind];
  $('#target-tint').value=tint;
  $('#lamp-strength').value=Math.round(strength*100);
  $('#place-light').hidden=!draft;
}
function selectLightModel(kind) {
  if (lightDraft?.kind===kind) return;
  const model=furniture(kind);
  const light=model.children.find(part => part.isPointLight);
  if (!light) { disposeItem(model); return; }
  lightDraft={kind,tint:'#'+light.color.getHexString(),strength:.8};
  catalogLight=null;
  disposeItem(model);
  showLightSettings(kind,lightDraft.tint,lightDraft.strength,true);
  for (const card of $('#catalog-grid').querySelectorAll('button[aria-pressed]')) {
    card.setAttribute('aria-pressed',String(card.textContent===catalog[kind]));
  }
}
$('#place-light').onclick=() => {
  if (!lightDraft) return;
  updateGhost();
  resume();
};
$('#target-tint').onchange = event => {
  if (lightDraft && overlay==='lights') {
    lightDraft.tint=event.target.value;
    return;
  }
  if (!catalogLight || !items.some(item => item.mesh === catalogLight)) return;
  tintItem(catalogLight,event.target.value);
  updateLighting();
  save();
};
$('#lamp-strength').oninput = event => {
  if (event.target.value==='') return;
  const strength=THREE.MathUtils.clamp(Number(event.target.value),0,100)/100;
  if (lightDraft && overlay==='lights') {
    lightDraft.strength=strength;
    return;
  }
  if (!catalogLight || !items.some(item => item.mesh===catalogLight)) return;
  catalogLight.userData.strength=strength;
  updateLighting();
  save();
};
$('#lamp-strength').onchange = event => {
  const strength=lightDraft?.strength ?? catalogLight?.userData.strength;
  if (strength!==undefined) event.target.value=Math.round(strength*100);
};
document.addEventListener('keydown', event => {
  if (variantDialog.open || dreamResult.open) return;
  if (!document.body.classList.contains('started')) return;
  if (raid) {
    if (event.code==='Escape' && !event.repeat) {
      if (document.pointerLockElement!==canvas) setDreamPaused(!raidPaused);
      return;
    }
    if (raidPaused) return;
    if (raidShop && !['Digit1','Digit2','Digit3','Enter'].includes(event.code)) return;
    if (event.code==='Space' || event.code==='Tab') event.preventDefault();
    if (!event.repeat && !(event.code==='Enter' && event.target.closest?.('button'))) raid.action(event.code);
    keySet.add(event.code);
    return;
  }
  const letterKey=/^(Digit|Numpad)8$/.test(event.code);
  if (letterDialog.open) {
    if (!event.repeat && (event.code==='Escape' || letterKey)) {
      event.preventDefault();
      closeLetter();
    }
    return;
  }
  if (letterKey && !event.repeat && proposal.stage==='received' &&
      !event.target.closest?.('input,textarea,select,[contenteditable]')) {
    event.preventDefault();
    showLetter();
    return;
  }
  if (!event.repeat && event.code === 'Tab' && !event.shiftKey) {
    event.preventDefault();
    if (!playing && overlay === 'inventory') { document.activeElement?.blur(); resume(); }
    else openCatalog();
    return;
  }
  if (event.code === 'Escape' && !event.repeat) {
    if (document.pointerLockElement === canvas) return;
    if (playing || overlay!=='settings') openSettings();
    else { document.activeElement?.blur(); resume(); }
    return;
  }
  if (!playing && ['inventory','decor','lights'].includes(overlay)) {
    const search=$('#item-search');
    if ((event.ctrlKey || event.metaKey) && event.code==='KeyF') {
      event.preventDefault();search.focus();search.select();return;
    }
    if (event.target===search && event.code==='ArrowDown') {
      event.preventDefault();
      $('#catalog-grid button')?.focus();
      return;
    }
  }
  if (event.target === $('#item-search')) return;
  if (playing && event.code === 'KeyZ' && !event.repeat) { undo(); return; }
  if (!playing) return;
  if ((event.code==='ControlLeft' || event.code==='ControlRight' || event.code==='KeyC') && !event.repeat) {
    toggleCrouch();
    return;
  }
  if (event.code === 'KeyE' && !event.repeat) { interactWithTarget(); return; }
  if (event.code === 'KeyF' && !event.repeat) interact();
  if (event.code === 'KeyG' && !event.repeat) toggleCat();
  if (event.code === 'KeyK' && !event.repeat) callCat();
  if (event.code === 'Space' && !event.repeat) {
    event.preventDefault();
    motion.jump();
  }
  keySet.add(event.code);
  if (event.code === 'KeyQ' && !event.repeat) {
    openSettings();
  }
  if (!event.repeat && /^(Digit|Numpad)[1-7]$/.test(event.code)) selectSlot(Number(event.code.at(-1))-1);
  const toolKey = {KeyT:'clean',KeyB:'paint',KeyV:'move',KeyX:'remove'}[event.code];
  if (toolKey && !event.repeat) {
    equip(toolKey,slots.indexOf(toolKey));
  }
  if (event.code === 'KeyR') angle += (event.shiftKey ? -1 : 1) * Math.PI / 36;
});
document.addEventListener('keyup', event => keySet.delete(event.code));
window.addEventListener('blur', () => keySet.clear());
window.addEventListener('pagehide', save);
for (const button of document.querySelectorAll('[data-key]')) {
  button.onpointerdown = event => {
    button.setPointerCapture(event.pointerId);
    keySet.add(button.dataset.key);
  };
  button.onlostpointercapture = () => keySet.delete(button.dataset.key);
}
function updatePlayerBounds(x, z) {
  playerBounds.min.set(x - .22, 0, z - .22);
  playerBounds.max.set(x + .22, 1.8, z + .22);
}
function blocked(x, z) {
  const {yard}=exterior;
  if (x<yard.west+.23 || x>yard.east-.23 || z<yard.north+.23 || z>yard.south-.23) return true;
  updatePlayerBounds(x, z);
  return colliders.some(box => overlaps(playerBounds, box)) ||
    doors.some(door => overlaps(playerBounds, door.userData.door.bounds)) ||
    items.some(({mesh, bounds}) => !floorTextiles.has(mesh.userData.kind) && overlaps(playerBounds, bounds));
}
let footTravel = 0;
const motion=new PlayerMotion();
function walk(dt) {
  motion.step(dt,keySet,camera.rotation.y,crouched,2.35,4.6,4.45);
  const nextX=camera.position.x+motion.x*dt;
  const nextZ=camera.position.z+motion.z*dt;
  const oldX=camera.position.x;
  const oldZ = camera.position.z;
  if (!blocked(nextX, camera.position.z)) camera.position.x = nextX;
  if (!blocked(camera.position.x, nextZ)) camera.position.z = nextZ;
  if (!motion.height) footTravel += Math.hypot(camera.position.x - oldX, camera.position.z - oldZ);
  if (footTravel >= .82) {
    footTravel -= .82;
    const rug = items.some(({mesh,bounds}) => floorTextiles.has(mesh.userData.kind) &&
      camera.position.x>=bounds.min.x && camera.position.x<=bounds.max.x &&
      camera.position.z>=bounds.min.z && camera.position.z<=bounds.max.z);
    footstep(rug);
  }
}
function resize() {
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  camera.aspect = canvas.clientWidth / canvas.clientHeight;
  camera.updateProjectionMatrix();
  if (raid) {
    raid.camera.aspect=camera.aspect;
    raid.camera.updateProjectionMatrix();
  }
  openingCamera.aspect = camera.aspect;
  openingCamera.position.set(.58, 1.33, 3.20).multiplyScalar(Math.max(1, .65 / camera.aspect));
  openingCamera.lookAt(0,.64,0);
  openingCamera.updateProjectionMatrix();
}
let nextFocusUpdate = 0;
function updateFocus(timestamp) {
  if (!playing || timestamp < nextFocusUpdate) return;
  nextFocusUpdate = timestamp + 130;
  const visitor=visitorAction();
  let text = visitor==='letter' ? 'E · Mektubu al' : visitor==='door' ? 'E · Giriş kapısını aç' : '';
  if (!text && ghost) {
    if (ghost.visible) text = valid
      ? snappedPlacement ? 'Hizalandı · Sol tık yerleştir' : 'Sol tık yerleştir · R döndür · Sağ tıkı tut: yapıştır'
      : placementHint;
  } else if (!text) {
    const extras = catArrived && !carryingCat ? [...dirt,cat.group] : dirt;
    const hit = hits(visibleTargets(extras))[0];
    if (hit) {
      const root = rootOf(hit.object);
      if (root.userData.door && hit.distance < 2.4) text = root.userData.door.open ? 'E · Kapıyı kapat' : 'E · Kapıyı aç';
      else if (root === cat.group && hit.distance < 2.4) text = 'E · Kediyi sev';
      else if (root.userData.dirt !== undefined) text = mode === 'clean' ? 'Sol tık · '+root.userData.trashName : 'Temizlik aracını seç';
      else if (root.userData.kind) {
        if (root.userData.photoSurface && hit.distance < 2.4) text = 'E · Fotoğrafı düzenle';
        else if (root.userData.feed && hit.distance < 2.4) text = root.userData.feed.visible ? 'Mama kabı dolu' : 'E · Mama koy';
        else if (root.userData.kind === 'musicBox' && hit.distance < 2.4) text = 'E · Müzik kutusunu çal';
        else if (hit.distance < 2.4 && root.children.some(part => part.isPointLight)) text = mode==='lights' ? 'E · Bu ışığı ayarla' : '3 → E · Işığı ayarla';
        else text = catalog[root.userData.kind];
      }
      else if (mode === 'paint' && paintWallHit(hit) && hit.distance<=3.4) text = 'Sol tıkı basılı tut · Fırçayı gezdir';
    }
  }
  const label = $('#focus-label');
  if (label.textContent !== text) label.textContent = text;
  label.hidden = !text;
  document.body.classList.toggle('brush-ready',text==='Sol tıkı basılı tut · Fırçayı gezdir');
  if (mode==='paint') document.body.style.setProperty('--brush-color',$('#color').value);
}
window.addEventListener('resize', resize);
resize();
const timer = new THREE.Timer();
timer.connect(document);
renderer.setAnimationLoop(timestamp => {
  timer.update(timestamp);
  const frameSeconds = timer.getDelta();
  const dt = Math.min(frameSeconds, .05);
  for (const hinge of doors) {
    const door = hinge.userData.door;
    if (hinge.rotation.y === door.angle) continue;
    const delta = door.angle - hinge.rotation.y;
    hinge.rotation.y = Math.abs(delta)<.003 ? door.angle :
      THREE.MathUtils.damp(hinge.rotation.y,door.angle,9,dt);
    door.bounds.setFromObject(hinge);
  }
  if (playing && !raid) {
    camera.rotation.x=reducedMotion ? lookTarget.x : THREE.MathUtils.damp(camera.rotation.x,lookTarget.x,58,dt);
    camera.rotation.y=reducedMotion ? lookTarget.y : THREE.MathUtils.damp(camera.rotation.y,lookTarget.y,58,dt);
    walk(dt);
    camera.position.y=THREE.MathUtils.lerp(camera.position.y,(crouched?.99:1.59)+motion.height,
      reducedMotion ? 1 : 1-Math.exp(-12*dt));
    checkPlacement(dt);
    if (manualDreamPending && doorFullyClosed()) startDream();
    else if (!dreamUsed && proposal.stage!=='door' && performance.now() >= dreamDelayMs && doorFullyClosed()) {
      startDream();
    }
  }
  if (raid) {
    if (!raidPaused) exterior.update(dt,nightEffects.checked);
    raid.update(dt,keySet);
    if (raid) {
      if(!raidPaused && !raidShop)followCompanion(dt,timestamp,raid.camera.position,raid.nearestThreat(cat.group.position));
      renderer.render(raid.scene,raid.camera);
      return;
    }
  }
  updateProposal(dt,Math.min(frameSeconds,.25),timestamp);
  updateCat(dt, timestamp);
  updateFeedback(dt);
  animatePetHand(timestamp);
  if (playing && brushStroke) traceBrush(hits(visibleTargets())[0]);
  updateFocus(timestamp);
  const status = performance.now() < noticeUntil ? notice :
    proposal.stage==='door' ? (entranceDoor?.userData.door.open ? 'Minik misafir girişte bekliyor' : 'Kapı çaldı · Girişe bak ve E’ye bas') :
      catArrived ? (carryingCat ? 'Kedi kucağında' : 'Kedi evde') : '';
  if ($('#status').textContent !== status) $('#status').textContent = status;
  if (opening) {
    animateOpening(timestamp);
    renderer.render(opening,openingCamera);
  } else renderer.render(scene, camera);
});
