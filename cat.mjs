import * as THREE from 'three';

const fur = '#d99860';
const cream = '#ffe2bb';
const stripe = '#b9774c';

function createEnvelope() {
  const envelope = new THREE.Group();
  envelope.position.set(0, .209, .082);
  envelope.rotation.set(-.32, 0, -.12);
  const paper = new THREE.Mesh(new THREE.BoxGeometry(.222, .144, .016),
    new THREE.MeshStandardMaterial({color:'#ffe8d2', roughness:.88, emissive:'#7d5647', emissiveIntensity:.24}));
  paper.castShadow = true;
  envelope.add(paper);

  const flap = new THREE.Shape();
  flap.moveTo(-.105, .066);
  flap.lineTo(0, -.025);
  flap.lineTo(.105, .066);
  flap.closePath();
  const fold = new THREE.Mesh(new THREE.ShapeGeometry(flap),
    new THREE.MeshStandardMaterial({color:'#edb6b8', roughness:.91, emissive:'#744650', emissiveIntensity:.22}));
  fold.position.z = .009;
  envelope.add(fold);

  const heart = new THREE.Shape();
  heart.moveTo(0, -.022);
  heart.bezierCurveTo(-.011, -.013, -.031, .004, -.025, .016);
  heart.bezierCurveTo(-.019, .029, -.006, .022, 0, .013);
  heart.bezierCurveTo(.006, .022, .019, .029, .025, .016);
  heart.bezierCurveTo(.031, .004, .011, -.013, 0, -.022);
  const seal = new THREE.Mesh(new THREE.ShapeGeometry(heart, 5),
    new THREE.MeshStandardMaterial({color:'#ac516e', roughness:.72, emissive:'#8a3f56', emissiveIntensity:.25}));
  seal.position.set(0, -.013, .010);
  envelope.add(seal);
  return envelope;
}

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
  const ears = [];
  for (const sign of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(sign * .103, .103, -.014);
    ear.rotation.z = -sign * .32;
    head.add(ear);
    ears.push(ear);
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
  let stride = 0;
  let tailSwing = .24;
  let leap = 0;
  let delivery = false;
  let envelope;
  const poseBounds = new THREE.Box3();
  const catOrigin = new THREE.Vector3();
  function animate(dt, time, walking, resting, happy, eating=false, petting=0, pose='head', play='', grounded=true) {
    const damp = (value,target,speed) => THREE.MathUtils.damp(value,target,speed,dt);
    const scared=play==='flee';
    stride = damp(stride,walking ? (scared?1.36:1) : 0,10);
    gait += dt * (8 + stride * 8);
    const belly = pose === 'belly' ? petting : 0;
    leap = damp(leap,play === 'pounce' ? Math.pow(Math.max(0,Math.sin(time*8)),1.5) : 0,18);
    body.rotation.z = damp(body.rotation.z,belly * 2.85,10);
    const roll=body.rotation.z;
    body.position.x=.16*Math.sin(roll);
    body.position.y = stride * (1-Math.cos(2*gait)) * .012 + Math.sin(time*2.2)*.005 +
      leap*.16 + .24*(1-Math.cos(roll));
    body.rotation.x = damp(body.rotation.x,play==='watch' ? .13 : -leap*.24,12);
    body.scale.y = damp(body.scale.y,resting ? .73 : 1,6);
    for (const [index, foot] of feet.entries()) {
      const phase = index === 0 || index === 3 ? 0 : Math.PI;
      const target = stride*Math.sin(gait+phase)*.56 + belly*(index%2 ? .68 : -.58) - leap*.62;
      foot.rotation.x = damp(foot.rotation.x,target,19);
    }
    tailSwing = damp(tailSwing,happy || play ? .43 : .21,5);
    tail.rotation.z = Math.sin(time*2.6)*tailSwing;
    tail.rotation.x = damp(tail.rotation.x,scared ? -.63 : resting ? .42 : -stride*.13,8);
    head.rotation.z = damp(head.rotation.z,Math.sin(time*2)*(happy ? .1 : .03)+petting*.13,9);
    const headTilt=delivery ? -.2 + Math.sin(time*2)*.035 : eating ? .54+Math.sin(time*10)*.075 : resting ? .13 :
      play==='watch' ? .22 : belly*.22-petting*(pose==='chin' ? .59 : .18);
    head.rotation.x = damp(head.rotation.x,headTilt,11);
    if (delivery) {
      envelope.rotation.x = -.32 + Math.sin(time*1.8)*.035;
      envelope.rotation.z = -.12 + Math.sin(time*2.1)*.028;
    }
    for (const [index,ear] of ears.entries()) {
      const sign=index ? 1 : -1;
      ear.rotation.z=-sign*(scared?.98:.32) + Math.sin(time*3+index)*.035 + sign*petting*.16;
    }
    const blink = THREE.MathUtils.smoothstep(Math.abs(time % 4.3 - .14),0,.145);
    for (const eye of eyes) eye.scale.y = damp(eye.scale.y,resting || happy ? .22 : .13+.87*blink,24);
    if (grounded && roll > .004) {
      const ground = group.getWorldPosition(catOrigin).y;
      poseBounds.setFromObject(body,true);
      body.position.y += Math.max(0,ground+.007-poseBounds.min.y);
    }
  }
  return {group, animate, setDelivery(active) {
    if (delivery === active) return;
    delivery = active;
    if (delivery) {
      envelope = createEnvelope();
      head.add(envelope);
    } else {
      head.remove(envelope);
      for (const part of envelope.children) {
        part.geometry.dispose();
        part.material.dispose();
      }
      envelope = null;
    }
  }, petAnchor(pose, target) {
    if (pose==='belly') return body.localToWorld(target.set(0,.127,0));
    return head.localToWorld(target.set(0,pose==='chin' ? -.085 : .13,.09));
  }};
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
      if (!samples.has(kind)) samples.set(kind,fetch(new URL(kind==='purr' ? 'purr.mp3?v=10' : kind+'.mp3',import.meta.url)).then(response => {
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
  return audioContext;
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
let knockBuffer;
export function doorKnock(relativePosition,index) {
  if (!soundVolume || !audioContext) return true;
  if (audioContext.state!=='running') return false;
  if (!knockBuffer) {
    const rate=audioContext.sampleRate;
    knockBuffer=audioContext.createBuffer(1,Math.ceil(rate*.19),rate);
    const data=knockBuffer.getChannelData(0);
    let grain=0;
    for(let i=0;i<data.length;i++) {
      const t=i/rate;
      grain=.64*grain+.36*(Math.random()*2-1);
      const impact=grain*Math.exp(-t*170);
      const wood=.42*Math.sin(2*Math.PI*157*t)*Math.exp(-t*28)+
        .24*Math.sin(2*Math.PI*390*t)*Math.exp(-t*44);
      data[i]=(impact+wood)*Math.min(1,t/.0018);
    }
  }
  const knock=audioContext.createBufferSource();
  knock.buffer=knockBuffer;
  knock.playbackRate.value=[1,.95,1.04,.98,1.03,.94][index];
  const pan=audioContext.createPanner();
  pan.panningModel='HRTF';
  pan.refDistance=2.8;
  pan.rolloffFactor=.5;
  pan.positionX.value=relativePosition.x;
  pan.positionY.value=relativePosition.y;
  pan.positionZ.value=relativePosition.z;
  knock.connect(pan).connect(master);
  knock.onended=()=>{knock.disconnect();pan.disconnect();};
  knock.start();
  return true;
}
export function doorbellSound() {
  if (audioContext?.state !== 'running' || soundVolume === 0) return;
  const firstNote = audioContext.currentTime;
  [659.25, 554.37].forEach((pitch, index) => {
    const start = firstNote + index*.245;
    const duration = index === 0 ? .47 : .58;
    for (const [ratio, volume] of [[1,.115], [2.01,.022]]) {
      const tone = audioContext.createOscillator();
      const envelope = audioContext.createGain();
      tone.frequency.value = pitch*ratio;
      envelope.gain.setValueAtTime(.0001,start);
      envelope.gain.exponentialRampToValueAtTime(volume,start+.022);
      envelope.gain.exponentialRampToValueAtTime(.0001,start+duration);
      tone.connect(envelope).connect(master);
      tone.onended = () => {
        tone.disconnect();
        envelope.disconnect();
      };
      tone.start(start);
      tone.stop(start+duration);
    }
  });
}
export function dreamCue(kind) {
  if (audioContext?.state!=='running' || !soundVolume) return;
  const notes = {
    knock: [[84,.02,.14,.16],[70,.24,.14,.14],[79,.43,.13,.13]],
    shot: [[173,0,.075,.105]],
    hit: [[61,0,.19,.13]],
    pickup: [[510,0,.1,.045],[680,.09,.14,.04]],
    ambience: [[55,0,2.7,.045],[82.41,.48,1.9,.024],[58.27,2.3,2.3,.038]],
  }[kind];
  if (!notes) return;
  for (const [pitch,offset,length,level] of notes) {
    const start=audioContext.currentTime+offset;
    const tone=audioContext.createOscillator();
    const gain=audioContext.createGain();
    tone.type=kind==='shot' ? 'triangle' : 'sine';
    tone.frequency.setValueAtTime(pitch,start);
    if (kind==='shot') tone.frequency.exponentialRampToValueAtTime(69,start+length);
    gain.gain.setValueAtTime(.0001,start);
    gain.gain.exponentialRampToValueAtTime(level,start+Math.min(length/4,.12));
    gain.gain.exponentialRampToValueAtTime(.0001,start+length);
    tone.connect(gain).connect(master);
    tone.start(start);
    tone.stop(start+length);
    tone.onended=()=>{tone.disconnect();gain.disconnect();};
  }
}
export function footstep(onRug=false) {
  lastStep=nextVariant(6,lastStep);
  const level=(onRug ? .25 : .39) + Math.random()*.07;
  return playSample('step',lastStep*.34,.24,level,onRug?.95:.98+Math.random()*.05);
}
const purrVariants = {
  pet: [0, 3, 4, 7, 8, 9],
  rest: [1, 4, 5, 6, 9],
  meal: [2, 3, 6, 8],
  greet: [0, 2, 5, 7],
};
export function purr(situation='pet',distance=0) {
  const choices = purrVariants[situation] ?? purrVariants.pet;
  lastPurr = choices[nextVariant(choices.length, choices.indexOf(lastPurr))];
  const level = situation==='greet' ? .28 : .53;
  return playSample('purr',lastPurr*5,4.5,level/(1+distance*.45));
}
export function playMusicBox() { houseSound('music'); }

export function stopMusicBox() { sounds.get('music')?.pause(); }
