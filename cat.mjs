import * as THREE from 'three';

const fur = '#d99860';
const cream = '#ffe2bb';
const stripe = '#b9774c';

export function createCat() {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  function oval(parent, color, position, size) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(.5, 12, 8),
      new THREE.MeshStandardMaterial({color, roughness: .94, flatShading: true}));
    mesh.position.set(...position);
    mesh.scale.set(...size);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }
  oval(body, fur, [0, .28, -.015], [.32, .27, .47]);
  oval(body, cream, [0, .26, .16], [.19, .20, .17]);
  for (const x of [-.133, .133]) for (const z of [-.09, .03]) {
    const mark = oval(body, stripe, [x, .315, z], [.046, .12, .045]);
    mark.rotation.z = x * 3;
  }
  const feet = [];
  for (const x of [-.10, .10]) for (const z of [-.155, .135]) {
    const leg = new THREE.Group();
    leg.position.set(x, .235, z);
    body.add(leg);
    oval(leg, fur, [0, -.091, 0], [.085, .185, .094]);
    oval(leg, cream, [0, -.185, .027], [.109, .085, .131]);
    feet.push(leg);
  }
  const head = new THREE.Group();
  head.position.set(0, .414, .19);
  body.add(head);
  oval(head, fur, [0, 0, 0], [.32, .275, .265]);
  oval(head, cream, [0, -.048, .105], [.189, .107, .098]);
  const eyes = [];
  for (const sign of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(sign * .103, .103, -.014);
    ear.rotation.z = -sign * .32;
    head.add(ear);
    const outer = new THREE.Mesh(new THREE.ConeGeometry(.065, .143, 4),
      new THREE.MeshStandardMaterial({color: fur, flatShading: true}));
    outer.position.y = .037;
    ear.add(outer);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(.041, .096, 4),
      new THREE.MeshStandardMaterial({color: '#eab0a9', flatShading: true}));
    inner.position.set(0, .027, .023);
    ear.add(inner);
    const eye = new THREE.Group();
    eye.position.set(sign * .076, .02, .113);
    head.add(eye);
    oval(eye, '#443033', [0, 0, 0], [.055, .065, .028]);
    oval(eye, '#fff2d8', [-.009, .013, .011], [.015, .015, .010]);
    eyes.push(eye);
    oval(head, '#dfa098', [sign * .099, -.036, .106], [.038, .020, .020]);
    for (const y of [-.022, -.045]) {
      const whisker = oval(head, '#fff0d2', [sign * .139, y, .122], [.115, .006, .007]);
      whisker.rotation.z = sign * (y + .032) * 10;
    }
  }
  oval(head, '#9e6266', [0, -.027, .155], [.046, .026, .024]);
  for (const x of [-.036, 0, .036]) {
    oval(head, stripe, [x, .085, .098], [.019, .069, .024]).rotation.z = -x * 8;
  }
  const tail = new THREE.Group();
  tail.position.set(0, .265, -.21);
  body.add(tail);
  oval(tail, fur, [0, .107, -.066], [.073, .29, .072]).rotation.x = -.48;
  oval(tail, stripe, [0, .221, -.124], [.072, .092, .068]).rotation.x = -.55;

  let gait = 0;
  function animate(dt, time, walking, resting, happy, eating=false, petting=0) {
    gait += dt * (walking ? 16 : 4);
    body.position.y = walking ? Math.abs(Math.sin(gait)) * .025 : Math.sin(time * 2.2) * .008;
    body.scale.y = THREE.MathUtils.lerp(body.scale.y, resting ? .73 : 1, Math.min(1, dt * 6));
    for (const [index, foot] of feet.entries()) {
      const phase = index === 0 || index === 3 ? 0 : Math.PI;
      const target = walking ? Math.sin(gait + phase) * .55 : 0;
      foot.rotation.x = THREE.MathUtils.lerp(foot.rotation.x, target, Math.min(1, dt * 16));
    }
    tail.rotation.z = Math.sin(time * 2.6) * (happy ? .48 : .24);
    head.rotation.z = Math.sin(time * 2) * (happy ? .13 : .028) + petting*.16;
    head.rotation.x = eating ? .58 + Math.sin(time*10)*.095 : resting ? .13 : -petting*.23;
    const blink = time % 4.3;
    const openness = .13 + .87 * Math.min(1, Math.abs(blink - .14) / .13);
    for (const eye of eyes) eye.scale.y = resting || happy ? .22 : openness;
  }
  return {group, animate};
}

const sounds = new Map();
const samples = new Map();
let audioContext;
let master;
let lastStep = -1;
let lastPurr = -1;
let purrSource;
let soundVolume = 1;
export function setSampleVolumes(step,purr) { sampleVolumes.step=step; sampleVolumes.purr=purr; }
const sampleVolumes = {step:.75,purr:.8};
export function setSoundVolume(value) {
  soundVolume = value;
  if (master) master.gain.setTargetAtTime(value, audioContext.currentTime, .04);
  for (const clip of sounds.values()) clip.volume = Number(clip.dataset.level)*value;
}
export function enableSound() {
  const Context = window.AudioContext ?? window.webkitAudioContext;
  if (Context) {
    if (!audioContext) {
      audioContext = new Context();
      master = audioContext.createGain();
      master.gain.value = soundVolume;
      master.connect(audioContext.destination);
    }
    audioContext.resume().catch(() => {});
    for (const kind of ['step','purr','door']) {
      if (!samples.has(kind)) samples.set(kind,fetch(new URL(kind+'.mp3',import.meta.url)).then(response => {
        if (!response.ok) throw new Error(response.status);
        return response.arrayBuffer();
      }).then(bytes => audioContext.decodeAudioData(bytes)).catch(error => {
        console.warn('Ses varyasyonları yüklenemedi',kind,error);
        return null;
      }));
    }
  }
  for (const [kind,volume,file = kind + '.mp3'] of [
    ['paper',.32],['place',.32],['ui',.09,'place.mp3'],['music',.38,'music-box.mp3'],
  ]) {
    if (sounds.has(kind)) continue;
    const clip = new Audio(new URL(file, import.meta.url));
    clip.volume = volume;
    clip.dataset.level = volume;
    clip.preload = 'auto';
    sounds.set(kind,clip);
  }
}
export function houseSound(kind) {
  const clip = sounds.get(kind);
  if (!clip || (!clip.paused && (kind === 'purr' || kind === 'music'))) return;
  clip.currentTime = 0;
  clip.volume = Number(clip.dataset.level)*soundVolume;
  clip.play().catch(() => {});
}
function nextVariant(count,last) {
  if (last < 0) return Math.floor(Math.random()*count);
  return (last + 1 + Math.floor(Math.random()*(count-1))) % count;
}
async function playSample(kind,offset,length,gain,rate=1) {
  if (audioContext?.state !== 'running' || soundVolume===0) return;
  const buffer = await samples.get(kind);
  if (!buffer || offset>=buffer.duration || (kind==='purr' && purrSource)) return;
  const player=audioContext.createBufferSource();
  const level=audioContext.createGain();
  player.buffer=buffer;
  player.playbackRate.value=rate;
  level.gain.value=gain*(sampleVolumes[kind] ?? 1);
  player.connect(level).connect(master);
  player.onended=() => {
    if (purrSource===player) purrSource=null;
    player.disconnect();
    level.disconnect();
  };
  if (kind==='purr') purrSource=player;
  player.start(0,offset,Math.min(length,buffer.duration-offset));
}
export function doorSound(open) { return playSample('door',open?0:1.3,open?1.08:.98,open?.31:.26); }
export function footstep(onRug=false) {
  lastStep=nextVariant(6,lastStep);
  const level=(onRug ? .25 : .39) + Math.random()*.07;
  return playSample('step',lastStep*.34,.24,level,onRug?.95:.98+Math.random()*.05);
}
export function purr(situation='pet',distance=0) {
  const wanted = situation==='rest' ? 1 : situation==='meal' ? 2 : 0;
  lastPurr = wanted===lastPurr ? nextVariant(3,lastPurr) : wanted;
  const level = situation==='greet' ? .28 : .53;
  return playSample('purr',lastPurr*5,4.5,level/(1+distance*.45));
}
export function playMusicBox() { houseSound('music'); }
