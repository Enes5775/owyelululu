import * as THREE from 'three';
import {buildHouse, block, expansion, houseWidth, houseDepth, entranceZ} from './house.mjs';
import {catalog, furniture, wallMountHeights, floorTextiles, colorFamilies, itemColorFamily} from './furniture.mjs';
import {createCat, purr, enableSound, houseSound, playMusicBox, setSoundVolume, setSampleVolumes, footstep, doorSound} from './cat.mjs';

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
const camera = new THREE.PerspectiveCamera(68, 1, .045, 65);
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
const petPoint=new THREE.Vector3();
const petLocal=new THREE.Vector3();
camera.rotation.y = -1.88;
scene.add(camera);

const saveKey = 'cozy-home-v1';
function load() {
  try { return JSON.parse(localStorage.getItem(saveKey)) ?? {}; }
  catch { return {}; }
}
const saved = load();
const stepVolume=$('#step-volume'), catVolume=$('#cat-volume');
stepVolume.value=saved.stepVolume ?? 75;
catVolume.value=saved.catVolume ?? 80;
function syncSampleVolumes() { setSampleVolumes(Number(stepVolume.value)/100,Number(catVolume.value)/100); }
syncSampleVolumes();
stepVolume.oninput=catVolume.oninput=() => {syncSampleVolumes();save();};
const mood = $('#mood'), sensitivity = $('#sensitivity'), volume = $('#volume');
const graphics = $('#graphics');
graphics.value = saved.graphics === 'light' ? 'light' : 'quality';
mood.value = ['day','dusk','night'].includes(saved.mood) ? saved.mood : 'day';
sensitivity.value = saved.sensitivity ?? 100;
volume.value = saved.volume ?? 80;
setSoundVolume(Number(volume.value)/100);
const tools = {
  clean:{name:'Temizlik',icon:'✦',description:'Kutuları ve atıkları topla.'},
  place:{name:'Dekor',icon:'▦',description:'Envanterden seçtiğin eşyayı yerleştir.'},
  paint:{name:'Boya',icon:'◒',description:'Duvar, lamba ve kumaş rengini değiştir.'},
  move:{name:'Taşı',icon:'✥',description:'Yerleştirilmiş bir eşyayı taşı.'},
  remove:{name:'Kaldır',icon:'↶',description:'Eşyayı sahneden kaldır. Z ile geri alabilirsin.'},
  pet:{name:'Kedi',icon:'♥',description:'Kediye yaklaş ve onu sev.'},
};
const isEntry = id => Object.hasOwn(tools,id) || Object.hasOwn(catalog,id);
const slots = saved.hotbarVersion >= 1 ? Array.from({length:6},(_,i) => isEntry(saved.slots?.[i]) ? saved.slots[i] : null) :
  ['clean','place','paint','move','remove','pet'];
let selectedSlot = slots.indexOf('clean');
let overlay = 'settings';
const colors = saved.colors ?? {};
const {walls, colliders, floor, ceiling, doors} = buildHouse(scene, colors);
const paintedStrokes = Array.isArray(saved.paintedStrokes) ? saved.paintedStrokes : [];
const dirtPositions = [[1.9, 6.2], [3.4, 4.8], [7.4, 6.7], [9.3, 4.9], [1.5, 1.5],
  [5.4, 1.7], [8.2, 2.1], [9.8, 1.1], [1.6, 7.1], [2.75, 6.85], [4.5, 5.1],
  [6.25, 6.2], [8.65, 7.8], [9.45, 6.3], [2.55, 2.45], [1.05, 2.8],
  [5.45, .8], [7.8, 1.25], [9.15, 2.75], [10.15, 1.95]];
const cleaned = new Set(saved.cleaned ?? []);
const dirt = [];
for (const [id, [x, z]] of dirtPositions.entries()) {
  if (cleaned.has(id)) continue;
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
function updateLighting() {
  for (const {mesh} of items) {
    if (!mesh.children.some(part => part.isPointLight)) continue;
    const amount = mesh.userData.strength;
    mesh.traverse(part => {
      if (part.isPointLight) {
        part.userData.fullPower ??= part.intensity;
        part.intensity = part.userData.fullPower * amount;
      }
      if (part.isMesh && part.material.emissive.getHex()) part.material.emissiveIntensity = .65 * amount;
    });
  }
  const [sky,sun,ambient,key] = {
    day:['#ded0d5','#ffe1b6',.69,.98], dusk:['#c499a8','#ffd0a0',.35,.57], night:['#221f37','#c2caff',0,0],
  }[mood.value];
  bounce.intensity = ambient;
  daylight.intensity = key;
  daylight.color.set(sun);
  scene.background.set(sky);
}
updateLighting();
mood.onchange = () => { updateLighting(); save(); };
sensitivity.onchange = save;
volume.oninput = () => { setSoundVolume(Number(volume.value)/100); save(); };
function applyQuality() {
  const quality = graphics.value === 'quality';
  renderer.setPixelRatio(Math.min(devicePixelRatio,quality ? 1.6 : 1));
  renderer.shadowMap.enabled = quality;
}
applyQuality();
graphics.onchange = () => { applyQuality(); resize(); save(); };

const cat = createCat();
let opening = new THREE.Scene();
opening.background = new THREE.Color('#cfaba4');
opening.fog = new THREE.FogExp2('#cfaba4', .095);
const openingCamera = new THREE.PerspectiveCamera(34, 1, .03, 40);
const openingCat = createCat();
openingCat.group.position.set(-.23, .027, .23);
openingCat.group.rotation.y = .4;
opening.add(openingCat.group, new THREE.HemisphereLight('#fff3da','#bb8e86',2.2));
const openingSun = new THREE.DirectionalLight('#ffe1b7',2.4);
openingSun.position.set(-2,4,3);
openingSun.castShadow = true;
opening.add(openingSun);
const studioFloor = block(40,.12,40,'#cba69b');
studioFloor.position.y = -.06;
studioFloor.receiveShadow = true;
opening.add(studioFloor);
for (const [kind,x,y,z] of [['rug',0,0,.03],['nightstand',.42,0,-.35],['mushroom',.45,.53,-.35],['books',.3,.53,-.19],['plant',-.64,0,-.47],['teddy',.31,.027,.40]]) {
  const prop = furniture(kind);
  prop.position.set(x,y,z);
  prop.traverse(part => { if (part.isMesh) {part.castShadow = true; part.receiveShadow = true;} });
  opening.add(prop);
}
let catArrived = !!saved.cat;
if (catArrived) {
  cat.group.position.fromArray(savedPosition(saved.cat));
  scene.add(cat.group);
}

let elapsed = saved.elapsed ?? 0;
let held = null;
function save() {
  updateJournal();
  const data = {
    layout: 2, installedLights: true, colors, paintedStrokes, cleaned: [...cleaned], elapsed,
    slots, hotbarVersion:1, blueprint:selectedItem, mood:mood.value, sensitivity:Number(sensitivity.value), volume:Number(volume.value), graphics:graphics.value,
    cat: catArrived ? (carryingCat ? catBeforeCarry : cat.group.position.toArray()) : null,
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
function updateCleaning() {
  const remaining = dirtPositions.length - cleaned.size;
  $('#clean-count').textContent = `${cleaned.size}/${dirtPositions.length}`;
  $('#clean-progress').max = dirtPositions.length;
  $('#clean-progress').value = cleaned.size;
  $('#clean-remaining').textContent = remaining ? `${remaining} kaldı` : 'Tertemiz';
}
updateCleaning();

const burstGeometry = new THREE.SphereGeometry(.028, 6, 4);
const bursts = [];
function sparkle(point, color) {
  if (reducedMotion) return;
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
    const progress = Math.min(1, (age + dt) / .55);
    bursts[index].age += dt;
    group.children.forEach((mesh, part) => {
      const angle = part * Math.PI * 2 / group.children.length;
      mesh.position.set(Math.cos(angle) * progress * .29, Math.sin(progress * 2.1) * .24,
        Math.sin(angle) * progress * .29);
      mesh.scale.setScalar(1 - progress * .85);
    });
    material.opacity = 1 - progress;
    if (progress < 1) continue;
    scene.remove(group);
    material.dispose();
    bursts.splice(index, 1);
  }
}
function refreshHint() {
  const controls = mobile ? 'Bakmak için sürükle.' : mode === 'pet' ? 'C çağır · Sol tık sev · G kucağa al / bırak' :
    'WASD hareket · E etkileşim · Ctrl eğil · Tab envanter';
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
  const all = overlay==='decor' ? Object.keys(catalog) : [...Object.keys(tools),...Object.keys(catalog)];
  const matches = all.filter(id => entryName(id).toLocaleLowerCase('tr').includes(query));
  const cards = new Map();
  for (const id of matches) {
    const familyId=itemColorFamily.get(id);
    const key=familyId ? 'family:'+familyId : id;
    if (!cards.has(key)) cards.set(key,id);
    if (familyId && (preferredVariants.get(familyId) ?? selectedItem)===id) cards.set(key,id);
  }
  const entries = [...cards.values()].map(kind => {
    const button = document.createElement('button');
    const family = colorFamilies.get(itemColorFamily.get(kind));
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
    button.setAttribute('aria-pressed', String(kind === selectedItem));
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
  if (previewQueue.size && !previewFrame) previewFrame=requestAnimationFrame(processPreviews);
  if (!entries.length) $('#catalog-grid').textContent = 'Bu isimde eşya bulunamadı.';
}
const pendingPreviews = new WeakMap();
const previewQueue = new Set();
let previewFrame = 0;
function processPreviews() {
  previewFrame = 0;
  if (playing || (overlay!=='decor' && overlay!=='inventory')) return;
  const grid=$('#catalog-grid');
  const viewport=grid.getBoundingClientRect();
  const onScreen=[];
  for (const image of previewQueue) {
    if (!image.isConnected) {previewQueue.delete(image);continue;}
    const rect=image.getBoundingClientRect();
    if (rect.bottom>=viewport.top-90 && rect.top<=viewport.bottom+90) onScreen.push(image);
  }
  const batch=onScreen.length ? onScreen : previewQueue;
  let rendered = 0;
  for (const image of batch) {
    previewQueue.delete(image);
    if (!image.isConnected) continue;
    const url=thumbnail(pendingPreviews.get(image));
    if (url) image.src=url;
    else image.replaceWith(previewFallback());
    image.classList.remove('preview-pending');
    if (++rendered >= 2) break;
  }
  if (previewQueue.size) previewFrame=requestAnimationFrame(processPreviews);
}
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
  if (!isEntry(kind) || !Number.isInteger(index) || index<0 || index>=slots.length) return;
  slots[index] = kind;
  if (selectedSlot===index) selectedSlot=-1;
  renderSlots();
  save();
  message(entryName(kind) + ' · Yuva ' + (index+1));
  houseSound('ui');
}
function selectSlot(index) {
  if (!playing) return;
  if (index===selectedSlot) return;
  equip(slots[index],index);
  save();
}
function equip(id,index=-1) {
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
for (let i=0;i<slots.length;i++) slotPicker.add(new Option(String(i+1),String(i)));
slotPicker.onchange = () => {
  $('#return-slot').disabled = slotPicker.value==='' || !slots[Number(slotPicker.value)];
};
function clearSlot(index) {
  if (!slots[index]) return;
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
  if (/^[0-5]$/.test(index)) clearSlot(Number(index));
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
    button.draggable=!!kind;
    button.ondragstart=event => {
      event.dataTransfer.effectAllowed='move';
      event.dataTransfer.setData('application/x-home-slot',String(index));
    };
    button.ondragover = event => event.preventDefault();
    button.ondrop = event => {
      event.preventDefault();
      const source=event.dataTransfer.getData('application/x-home-slot');
      if (/^[0-5]$/.test(source)) {
        const from=Number(source);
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
  const kind = mode === 'place' ? selectedItem : held?.mesh.userData.kind;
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
const center = new THREE.Vector2();
const targetBounds = new THREE.Box3();
const playerBounds = new THREE.Box3();
const placementOutline=new THREE.Box3Helper(targetBounds,0xf2adbb);
placementOutline.material.depthTest=false;
placementOutline.renderOrder=8;
placementOutline.visible=false;
scene.add(placementOutline);
let placementHint='';
function hits(objects) {
  scene.updateMatrixWorld();
  camera.updateMatrixWorld();
  ray.setFromCamera(center, camera);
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
  return bounds.min.x >= .08 && bounds.max.x <= houseWidth - .08 &&
    bounds.min.z >= .08 && bounds.max.z <= houseDepth - .08 && bounds.max.y <= 2.95;
}
function overlaps(a, b) {
  const margin = .002;
  return a.max.x > b.min.x + margin && a.min.x < b.max.x - margin &&
    a.max.y > b.min.y + margin && a.min.y < b.max.y - margin &&
    a.max.z > b.min.z + margin && a.min.z < b.max.z - margin;
}
function checkPlacement() {
  if (!ghost) return;
  const kind = held?.mesh.userData.kind ?? selectedItem;
  const overhead = kind === 'ceiling';
  const height = wallMountHeights[kind];
  const mounted = !!height;
  const hit = hits(visibleTargets(overhead ? [ceiling] : []))[0];
  const mountSurface = hit && walls.includes(hit.object) && Math.abs(hit.face.normal.y) < .1;
  const floorOnly=kind==='catBowl' || kind==='catCushion';
  const supported=!!(hit && (mounted ? mountSurface : overhead ? hit.object===ceiling :
    floorOnly ? hit.object===floor : hit.face.normal.y>.75));
  ghost.visible=true;
  valid = false;
  if (!supported) {
    const ahead=camera.getWorldDirection(new THREE.Vector3());
    ahead.y=0;
    if (ahead.lengthSq()<.01) ahead.set(0,0,-1);
    ghost.position.copy(camera.position).addScaledVector(ahead.normalize(),2.05);
    ghost.position.y=overhead?2.695:mounted?1.05:-ghost.userData.baseY;
    ghost.position.x=THREE.MathUtils.clamp(ghost.position.x,.22,houseWidth-.22);
    ghost.position.z=THREE.MathUtils.clamp(ghost.position.z,.22,houseDepth-.22);
    ghost.rotation.y=mounted?camera.rotation.y:angle;
    targetBounds.setFromObject(ghost);
    placementHint=mounted?'Monte etmek için duvara bak':overhead?'Monte etmek için tavana bak':
      floorOnly?'Yere bak':'Yerleştirmek için zemine veya bir eşyanın üstüne bak';
    showPlacement();
    return;
  }
  ghost.position.copy(hit.point);
  if ($('#align').checked && (hit.object === floor || hit.object === ceiling)) {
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
    if (items.some(item => item!==held && overlaps(targetBounds,item.bounds))) return 'Başka bir eşyaya çarpıyor';
    return '';
  };
  if (hit.object === floor || kind === 'upperCabinet') {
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
      if (!obstacle()) break;
      ghost.position.copy(position);
      targetBounds.setFromObject(ghost);
    }
  }
  placementHint=obstacle();
  valid=!placementHint;
  showPlacement();
}
function showPlacement() {
  placementOutline.visible=!valid;
  ghost.traverse(node => {
    if (node.isMesh) node.material.emissive.set(valid ? '#243b24' : '#8b2727');
  });
}
let carryingCat = false;
let catBeforeCarry;
let catHappyUntil = 0;
let catRestUntil = 0;
let catNextDecision = 0;
let catGoal;
let catRoute = [];
let nextGreeting = 0;
let catMeals = saved.meals ?? 0;
let mealTarget;
let eatingUntil = 0;
let fedUntil = 0;
let napTarget;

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
  catHappyUntil = performance.now() + 2800;
  catGoal = null;
  catRoute = [];
  catNextDecision = catHappyUntil + 900;
  petAnimationStart=performance.now();
  if (hit) petPoint.copy(hit.point).add(new THREE.Vector3(0,.05,0));
  purr('pet',catDistance());
  if (hit) sparkle(hit.point, '#f4a9ae');
  message('Mır mır…');
}
function animatePetHand(timestamp) {
  const time=(timestamp-petAnimationStart)/1000;
  petHand.visible=!reducedMotion && time>=0 && time<1.32 && playing;
  if(!petHand.visible) return;
  const reach=Math.min(1,time/.24,(1.32-time)/.28);
  const easing=reach*reach*(3-2*reach);
  if (carryingCat) petLocal.set(.30,-.32,-.66);
  else camera.worldToLocal(petLocal.copy(petPoint));
  petLocal.z=THREE.MathUtils.clamp(petLocal.z,-1.15,-.44);
  petLocal.x=THREE.MathUtils.clamp(petLocal.x+.07,.045,.43);
  petLocal.y=THREE.MathUtils.clamp(petLocal.y,-.34,.16);
  const stroke=Math.sin(time*13)*.036*easing;
  petHand.position.set(THREE.MathUtils.lerp(.46,petLocal.x,easing),
    THREE.MathUtils.lerp(-.57,petLocal.y,easing)+stroke,
    THREE.MathUtils.lerp(-.44,petLocal.z,easing)+stroke*.68);
  petHand.rotation.set(.13+stroke*4,-.23,.13);
}

function catCanStand(x, z) {
  if (x < .27 || z < .27 || x > houseWidth - .27 || z > houseDepth - .27) return false;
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
  for (let index = 0; index < queue.length; index++) {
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
function updateCat(dt, timestamp) {
  if (!catArrived) return;
  const position = cat.group.position;
  const happy = timestamp < catHappyUntil;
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
  if (playing && !happy && !carryingCat && !catGoal && !eatingUntil && timestamp >= catNextDecision) {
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
    const step = Math.min(distance, dt * .86);
    if (distance > .06) {
      const nextX = position.x + dx / distance * step;
      const nextZ = position.z + dz / distance * step;
      if (catCanStand(nextX, nextZ) && Math.hypot(nextX - camera.position.x, nextZ - camera.position.z) > .52) {
        const yaw = Math.atan2(dx, dz);
        const difference = THREE.MathUtils.euclideanModulo(yaw - cat.group.rotation.y + Math.PI, Math.PI * 2) - Math.PI;
        cat.group.rotation.y += difference * Math.min(1, dt * 8);
        position.set(nextX, 0, nextZ);
        walking = true;
      }
    }
    if (walking && !mealTarget && !napTarget && timestamp >= nextGreeting && Math.hypot(position.x-camera.position.x,position.z-camera.position.z) < .92) {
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
  const petting=petTime>=0 && petTime<1.32 ? Math.sin(Math.PI*petTime/1.32) : 0;
  cat.animate(dt, timestamp / 1000, walking, !carryingCat && timestamp < catRestUntil, happy || carryingCat, !!eatingUntil,petting);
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
  if (mode==='paint') {
    const hit=hits(visibleTargets())[0];
    if (paintWallHit(hit) && hit.distance<=3.4) {startBrush(hit);finishBrush();return;}
  }
  if (mode==='empty') return message('Bir araç seç veya Tab ile envanteri aç.');
  if (mode==='place' && !selectedItem) return openCatalog();
  if (mode === 'pet') return petCat();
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
      const placed = addItem(selectedItem, ghost.position.toArray(), ghost.rotation.y);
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
  wantsPlay=false;
  setPlaying(false);
  if (document.pointerLockElement === canvas) document.exitPointerLock();
}

function interact() {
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
  if (door && hit.distance < 2.4) {
    const next = door.closedAngle + (door.open ? 0 : Math.PI / 2);
    const current = hinge.rotation.y;
    updatePlayerBounds(camera.position.x, camera.position.z);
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
    return;
  }
  const catHit = catArrived && !carryingCat ? hits(visibleTargets([cat.group]))[0] : null;
  if (catHit && rootOf(catHit.object) === cat.group && catHit.distance < 2.4) return petCat();
  message('Etkileşim için kapıya, lambaya, kediye veya müzik kutusuna yaklaş.');
}

function setPlaying(value) {
  playing = value;
  document.body.classList.toggle('playing', value);
  if (!value) {
    if (previewQueue.size && !previewFrame) previewFrame=requestAnimationFrame(processPreviews);
    finishBrush();
    document.body.classList.remove('brush-ready');
    keySet.clear();
    walkVelocity.set(0,0);
  }
  refreshHint();
}
function toggleCrouch() {
  if (!playing) return;
  crouched=!crouched;
  document.body.classList.toggle('crouched',crouched);
  $('#crouch').setAttribute('aria-pressed',String(crouched));
  $('#crouch').textContent=crouched?'Ayağa kalk':'Eğil';
  message(crouched?'Eğildin. Ctrl ile ayağa kalk.':'Ayağa kalktın.');
}
$('#crouch').onclick=toggleCrouch;
let wantsPlay=false;
function resume() {
  wantsPlay=true;
  document.activeElement?.blur();
  setPlaying(true);
  if (mobile || !canvas.requestPointerLock || document.pointerLockElement===canvas) return;
  try { canvas.requestPointerLock()?.catch(() => {}); }
  catch { /* Mouse look remains available with right-drag. */ }
}
$('#start').onclick = () => {
  opening.traverse(part => {
    if (part.isMesh) { part.geometry.dispose(); part.material.dispose(); }
    if (part.isLight) part.dispose();
  });
  opening = null;
  enableSound();
  houseSound('ui');
  $('#intro').hidden = true;
  document.body.classList.add('started');
  resume();
};
$('#start').disabled = false;
$('#loading').hidden = true;
$('#resume').onclick = resume;
$('#menu').onclick = openSettings;
$('#action').onclick = act;
$('#interact').onclick = interactWithTarget;
$('#carry').onclick = toggleCat;
$('#call-cat').onclick = callCat;
$('#turn').onclick = () => { angle += Math.PI / 4; };
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement===canvas) {
    if (!wantsPlay) document.exitPointerLock();
  } else if (wantsPlay) openSettings();
});
function look(dx, dy) {
  const factor = .0027 * Number(sensitivity.value)/100;
  camera.rotation.y -= dx * factor;
  camera.rotation.x = THREE.MathUtils.clamp(camera.rotation.x - dy * factor, -1.49, 1.49);
}
document.addEventListener('mousemove', event => {
  if (playing && !mobile && (document.pointerLockElement === canvas || event.buttons === 2)) {
    look(event.movementX, event.movementY);
  }
});
let drag;
canvas.addEventListener('pointerdown', event => {
  if (!playing) return;
  if (event.pointerType === 'touch') {
    drag = {id: event.pointerId, x: event.clientX, y: event.clientY};
    canvas.setPointerCapture(event.pointerId);
  } else if (event.button === 0) {
    if (mode==='paint') {
      const hit=hits(visibleTargets())[0];
      if (paintWallHit(hit) && hit.distance<=3.4) {startBrush(hit);return;}
    }
    act();
  }
});
window.addEventListener('pointerup',finishBrush);
window.addEventListener('blur',finishBrush);
canvas.addEventListener('pointermove', event => {
  if (!drag || drag.id !== event.pointerId) return;
  look(event.clientX - drag.x, event.clientY - drag.y);
  drag.x = event.clientX;
  drag.y = event.clientY;
});
canvas.addEventListener('lostpointercapture', () => { drag = null; });
canvas.addEventListener('contextmenu', event => event.preventDefault());
let catalogLight;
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
function openOverlay(next) {
  overlay=next;
  document.body.dataset.overlay=next;
  $('#panel-title').textContent = {inventory:'Envanter',decor:'Dekor',paint:'Boya',settings:'Ayarlar',photo:'Fotoğraf çerçevesi'}[next];
  if (next==='inventory' || next==='decor') renderCatalog();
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
document.body.dataset.overlay=overlay;
function interactWithTarget() {
  if (mode==='place' || mode==='paint') {
    const hit=hits(visibleTargets())[0];
    const target=hit && rootOf(hit.object);
    if (target?.userData.photoSurface && hit.distance<2.4) return openPhotoFrame(target);
  }
  if (mode==='place') return openOverlay('decor');
  if (mode!=='paint') return interact();
  const hit = hits(visibleTargets())[0];
  const target = hit && rootOf(hit.object);
  const light = hit && hit.distance <= 2.4 && target.children.find(part => part.isPointLight);
  catalogLight = light ? target : null;
  $('#target-light').hidden = !light;
  if (light) {
    $('#target-light-name').textContent = catalog[target.userData.kind];
    $('#target-tint').value = '#' + light.color.getHexString();
    const strength = Math.round(target.userData.strength*100);
    $('#lamp-strength').value = strength;
    $('#lamp-strength-value').textContent = strength+'%';
  }
  openOverlay('paint');
}
$('#target-tint').onchange = event => {
  if (!catalogLight || !items.some(item => item.mesh === catalogLight)) return;
  tintItem(catalogLight,event.target.value);
  updateLighting();
  save();
};
$('#lamp-strength').oninput = event => {
  if (!catalogLight || !items.some(item => item.mesh===catalogLight)) return;
  catalogLight.userData.strength=Number(event.target.value)/100;
  $('#lamp-strength-value').textContent=event.target.value+'%';
  updateLighting();
  save();
};
document.addEventListener('keydown', event => {
  if (variantDialog.open) return;
  if (!document.body.classList.contains('started')) return;
  if (!event.repeat && event.code === 'Tab' && !event.shiftKey) {
    event.preventDefault();
    if (!playing && overlay === 'inventory') { document.activeElement?.blur(); resume(); }
    else openCatalog();
    return;
  }
  if (event.code === 'Escape' && !event.repeat) {
    if (playing || overlay!=='settings') openSettings();
    else { document.activeElement?.blur(); resume(); }
    return;
  }
  if (event.target === $('#item-search')) return;
  if (playing && event.code === 'KeyZ' && !event.repeat) { undo(); return; }
  if (!playing) return;
  if ((event.code==='ControlLeft' || event.code==='ControlRight' || event.code==='KeyK') && !event.repeat) {
    toggleCrouch();
    return;
  }
  if (event.code === 'KeyE' && !event.repeat) { interactWithTarget(); return; }
  if (event.code === 'KeyF' && !event.repeat) interact();
  if (event.code === 'KeyG' && !event.repeat) toggleCat();
  if (event.code === 'KeyC' && !event.repeat) callCat();
  if (event.code === 'Space' && !event.repeat) {
    event.preventDefault();
    act();
  }
  keySet.add(event.code);
  if (event.code === 'KeyQ' && !event.repeat) {
    openSettings();
  }
  if (!event.repeat && /^(Digit|Numpad)[1-6]$/.test(event.code)) selectSlot(Number(event.code.at(-1))-1);
  const toolKey = {KeyT:'clean',KeyB:'paint',KeyV:'move',KeyX:'remove'}[event.code];
  if (toolKey && !event.repeat) {
    equip(toolKey,slots.indexOf(toolKey));
  }
  if (event.code === 'KeyR') angle += (event.shiftKey ? -1 : 1) * Math.PI / 36;
  if (event.code.startsWith('Arrow')) {
    event.preventDefault();
    if (!event.repeat) {
      const horizontal = Number(event.code==='ArrowRight')-Number(event.code==='ArrowLeft');
      const vertical = Number(event.code==='ArrowDown')-Number(event.code==='ArrowUp');
      look(horizontal*32,vertical*32);
    }
  }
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
  if (x < .23 || x > houseWidth - .23 || z < .23 || z > houseDepth - .23) return true;
  updatePlayerBounds(x, z);
  return colliders.some(box => overlaps(playerBounds, box)) ||
    doors.some(door => overlaps(playerBounds, door.userData.door.bounds)) ||
    items.some(({mesh, bounds}) => !floorTextiles.has(mesh.userData.kind) && overlaps(playerBounds, bounds));
}
let footTravel = 0;
const walkVelocity = new THREE.Vector2();
function walk(dt) {
  const forward = Number(keySet.has('KeyW')) - Number(keySet.has('KeyS'));
  const side = Number(keySet.has('KeyD')) - Number(keySet.has('KeyA'));
  const yaw = camera.rotation.y;
  const speed = (crouched?1.28:2.35) / Math.max(1,Math.hypot(forward,side));
  const ease = 1-Math.exp(-18*dt);
  walkVelocity.x = THREE.MathUtils.lerp(walkVelocity.x,(side*Math.cos(yaw)-forward*Math.sin(yaw))*speed,ease);
  walkVelocity.y = THREE.MathUtils.lerp(walkVelocity.y,(-side*Math.sin(yaw)-forward*Math.cos(yaw))*speed,ease);
  const nextX = camera.position.x + walkVelocity.x*dt;
  const nextZ = camera.position.z + walkVelocity.y*dt;
  const oldX = camera.position.x;
  const oldZ = camera.position.z;
  if (!blocked(nextX, camera.position.z)) camera.position.x = nextX;
  if (!blocked(camera.position.x, nextZ)) camera.position.z = nextZ;
  footTravel += Math.hypot(camera.position.x - oldX, camera.position.z - oldZ);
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
  openingCamera.aspect = camera.aspect;
  openingCamera.position.set(1.35, 1.06, 2.10).multiplyScalar(Math.max(1, .92 / camera.aspect));
  openingCamera.lookAt(0,.34,0);
  openingCamera.updateProjectionMatrix();
}
let nextFocusUpdate = 0;
function updateFocus(timestamp) {
  if (!playing || timestamp < nextFocusUpdate) return;
  nextFocusUpdate = timestamp + 130;
  let text = '';
  if (ghost) {
    if (ghost.visible) text = valid ? 'Yerleştir · R döndür' : placementHint;
  } else {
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
        else if (hit.distance < 2.4 && root.children.some(part => part.isPointLight)) text = 'E · Işık rengini ayarla';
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
  const dt = Math.min(timer.getDelta(), .05);
  for (const hinge of doors) {
    const door = hinge.userData.door;
    if (hinge.rotation.y === door.angle) continue;
    const delta = door.angle - hinge.rotation.y;
    hinge.rotation.y += Math.sign(delta) * Math.min(Math.abs(delta), 4.5 * dt);
    door.bounds.setFromObject(hinge);
  }
  if (playing) {
    camera.position.y=THREE.MathUtils.lerp(camera.position.y,crouched?.99:1.59,
      reducedMotion ? 1 : 1-Math.exp(-12*dt));
    const turn = Number(keySet.has('ArrowRight')) - Number(keySet.has('ArrowLeft'));
    camera.rotation.y -= turn * dt * 1.8;
    const tilt = Number(keySet.has('ArrowUp')) - Number(keySet.has('ArrowDown'));
    camera.rotation.x = THREE.MathUtils.clamp(camera.rotation.x + tilt * dt * 1.35, -1.49, 1.49);
    walk(dt);
    checkPlacement();
    if (!catArrived) elapsed += dt;
    if (!catArrived && elapsed >= 95) {
      catArrived = true;
      const positions = [[1.45, entranceZ], [1.8, entranceZ + 1.35], [3.1, entranceZ + .7]];
      const [x, z] = positions.find(([x, z]) => !blocked(x, z)) ?? positions[0];
      cat.group.position.set(x, 0, z);
      cat.group.rotation.y = Math.PI / 2;
      scene.add(cat.group);
      message('Kapıda minik bir misafir var!');
      save();
    }
  }
  updateCat(dt, timestamp);
  updateFeedback(dt);
  animatePetHand(timestamp);
  if (playing && brushStroke) traceBrush(hits(visibleTargets())[0]);
  updateFocus(timestamp);
  const status = performance.now() < noticeUntil ? notice :
    (catArrived ? (carryingCat ? 'Kedi kucağında' : 'Kedi evde') : '');
  if ($('#status').textContent !== status) $('#status').textContent = status;
  if (opening) {
    openingCat.animate(dt,timestamp / 1000,false,false,false);
    renderer.render(opening,openingCamera);
  } else renderer.render(scene, camera);
});
