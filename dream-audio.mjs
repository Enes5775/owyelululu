const recordings = {
  ...Object.fromEntries(['hop','bop','twinkle'].map(kind=>[kind,[0,1,2].map(i=>kind+'-'+i+'.wav')])),
  warning:['cat-hiss'], yowl:['cat-yowl'],
  step:['step'], swing:['paper'], hiss:['cat-hiss'], meow:['cat-meow'],
};
const levels = {warning:.54,yowl:.56,hop:.24,bop:.29,twinkle:.34,step:.22,swing:.17,hiss:.28,meow:.3};
const banks = new WeakMap();
let musicFile;

async function checkedFetch(url) {
  const response=await fetch(new URL(url,import.meta.url));
  if (!response.ok) throw Error('Ses dosyası yüklenemedi: '+url+' ('+response.status+')');
  return response;
}
function fetchMusic() {
  if (!musicFile) musicFile=checkedFetch('./red-moon-music.mp3?v=fa0ac9fc91bb')
    .then(response=>response.blob()).catch(error=>{musicFile=null;throw error;});
  return musicFile;
}
function getBank(context) {
  let bank=banks.get(context);
  if (!bank) { bank=new Map(); banks.set(context,bank); }
  return bank;
}
function fetchSample(context,name) {
  const bank=getBank(context);
  if (!bank.has(name)) {
    const url=(name==='step' || name==='paper' ? './' : './dream-audio/')+(name.endsWith('.wav')?name:name+'.mp3');
    bank.set(name,checkedFetch(url).then(response=>response.arrayBuffer()).then(bytes=>context.decodeAudioData(bytes))
      .catch(error=>{bank.delete(name);throw error;}));
  }
  return bank.get(name);
}
export function prepareDreamAudio(context) {
  const pending=[fetchMusic()];
  if (context) for(const name of new Set(['knock-a','knock-b',...Object.values(recordings).flat()])) pending.push(fetchSample(context,name));
  return Promise.allSettled(pending);
}

export function createDreamAudio({context,volume,musicVolume=volume,animalVolume=()=>1}) {
  const music=new Audio();
  music.id='red-moon-track';
  music.hidden=true;
  music.loop=true;
  music.preload='auto';
  music.volume=0;
  document.body.append(music);
  let objectURL,closed=false,fadeComplete=false,knockRequested=false;
  let lastCamera,scratch,requestingPlay=false;
  const active=new Set(),previous=new Map(),lastTime=new Map();
  const master=context?.createGain();
  if (master) { master.gain.value=volume(); master.connect(context.destination); }
  let musicStopped=false;
  function toggleMusic(){
    musicStopped=!musicStopped;
    if(musicStopped) music.pause();
    else tryMusic();
    return musicStopped;
  }
  function tryMusic() {
    if (closed || musicStopped || !music.paused || !objectURL || requestingPlay || music.readyState<3) return;
    if (context?.state==='suspended') context.resume().catch(()=>{});
    requestingPlay=true;
    music.play().catch(error=>{if(error.name!=='NotAllowedError' && !closed) console.warn(error);})
      .finally(()=>{requestingPlay=false;});
  }
  music.addEventListener('canplaythrough',tryMusic);
  document.addEventListener('pointerdown',tryMusic);
  document.addEventListener('keydown',tryMusic);
  fetchMusic().then(blob=>{
    if (closed) return;
    objectURL=URL.createObjectURL(blob);
    music.src=objectURL;
    music.load();
  }).catch(console.warn);
  function localize(voice) {
    if (!lastCamera || !voice.point) return;
    scratch.copy(voice.point).applyMatrix4(lastCamera.matrixWorldInverse);
    voice.pan.positionX.value=scratch.x;
    voice.pan.positionY.value=scratch.y;
    voice.pan.positionZ.value=scratch.z;
  }
  function play(buffer,point,gain,rate,delay=0,offset=0,length=buffer.duration-offset) {
    if (closed || !context || context.state==='closed' || active.size>=8) return;
    const source=context.createBufferSource(), level=context.createGain();
    source.buffer=buffer;
    source.playbackRate.value=rate;
    level.gain.value=gain;
    source.connect(level);
    let pan;
    if (point) {
      pan=context.createPanner();
      pan.panningModel='HRTF'; pan.distanceModel='inverse'; pan.refDistance=2.5; pan.rolloffFactor=.7;
      level.connect(pan).connect(master);
    } else level.connect(master);
    const voice={source,level,pan,point};
    localize(voice);
    active.add(voice);
    source.onended=()=>{
      active.delete(voice);
      source.disconnect(); level.disconnect(); pan?.disconnect();
    };
    source.start(context.currentTime+delay,offset,Math.min(length,buffer.duration-offset));
  }
  function update(camera) {
    if (closed) return;
    if (!fadeComplete && music.currentTime>=4) fadeComplete=true;
    music.volume=Math.min(1,Math.max(0,musicVolume()*.342*(fadeComplete ? 1 : music.currentTime/4)));
    if (!context) return;
    master.gain.value=volume();
    lastCamera=camera;
    scratch??=camera.position.clone();
    camera.updateWorldMatrix(true,false);
    for (const voice of active) localize(voice);
  }
  async function knock(point) {
    if (closed || !context || knockRequested) return;
    knockRequested=true;
    try {
      const [a,b]=await Promise.all(['knock-a','knock-b'].map(name=>fetchSample(context,name)));
      const fixed=point.clone();
      play(a,fixed,.78,1);
      play(b,fixed,.83,.98,1.08);
    } catch(error) { console.warn(error); }
  }
  async function cue(kind,point,type='walker') {
    if (closed || !context || !recordings[kind] || active.size>=6) return;
    const now=context.currentTime;
    const spacing={warning:2.5,yowl:5,hop:.8,bop:.35,twinkle:.48,step:.23,hiss:3.5,meow:4};
    if (now-(lastTime.get(kind)??-100)<(spacing[kind]??.10)) return;
    if (point && lastCamera && lastCamera.position.distanceToSquared(point)>32*32) return;
    lastTime.set(kind,now);
    const names=recordings[kind];
    const options=names.length>1 ? names.filter(name=>name!==previous.get(kind)) : names;
    const name=options[Math.floor(Math.random()*options.length)];
    previous.set(kind,name);
    let rate=({tank:.76,warden:.8,runner:1.16,leaper:1.09})[type]??1;
    rate*=.94+Math.random()*.12;
    try {
      const buffer=await fetchSample(context,name);
      if (context.currentTime-now>.32 || active.size>=6 || closed) return;
      let offset=0, length=buffer.duration;
      if (kind==='warning') { offset=2.27; length=.65; }
      if (kind==='step') {
        const last=previous.get('step-index')??0;
        const i=(last+1+Math.floor(Math.random()*5))%6;
        previous.set('step-index',i);
        offset=i*.34; length=.24;
      }
      if (kind==='swing') { offset=Math.random()*.09; length=.14; rate*=1.25; }
      const animal=['warning','yowl','hop','twinkle','bop'].includes(kind);
      play(buffer,point,levels[kind]*(animal?animalVolume():1),rate,0,offset,length);
    } catch(error) { console.warn(error); }
  }
  function dispose() {
    if (closed) return;
    closed=true;
    music.removeEventListener('canplaythrough',tryMusic);
    document.removeEventListener('pointerdown',tryMusic);
    document.removeEventListener('keydown',tryMusic);
    music.pause(); music.removeAttribute('src'); music.load(); music.remove();
    if(objectURL) URL.revokeObjectURL(objectURL);
    for(const voice of active) voice.source.stop();
    master?.disconnect();
  }
  return {update,knock,cue,dispose,toggleMusic};
}
