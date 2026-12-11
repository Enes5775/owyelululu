export const weapons = {
  pulse:{label:'Glock',magazine:15,damage:1,cooldown:.24,reload:1.1,unlock:0},
  burst:{automatic:true,label:'AK-47',magazine:24,damage:3,cooldown:.125,reload:1.65,unlock:5},
};
export const catalog=[
  ['burst','Silah ve mühimmat','AK-47','Otomatik · 24 mermi · 5. dalgaya girerken açılır',25,'➶'],
  ['ammo','Silah ve mühimmat','Mermi kutusu','Yedek mühimmata hemen 18 mermi ekler',4,'▥'],
  ['loader','Silah ve mühimmat','Seri dolum','Her kademede şarjörü daha hızlı değiştir',8,'↻'],
  ['heal','Hayatta kalma','İlk yardım','Hemen 36 can yeniler',5,'♥'],
  ['snack','Hayatta kalma','Cep atıştırmalığı','Yanında taşı · Dalga sırasında V ile 22 can yenile',4,'⋈'],
  ['shield','Hayatta kalma','Koruma kalkanı','2 darbelik koruma ekler · En fazla 3 yük',8,'⬟'],
  ['charm','Hayatta kalma','Ay muskası','Canın bittiğinde 30 canla toparlan · Rüyada bir kez',22,'☾'],
  ['trap','Alan savunması','Işık kapanı','F ile kur · Yakındaki rakunları 4 sn yavaşlatır',5,'✧'],
  ['decoy','Alan savunması','Yankı yemi','G ile bırak · Sürüyü 8 sn o noktaya çek',5,'♪'],
  ['fence','Alan savunması','Çit takviyesi','Çitin dayanıklılığını tamamen yeniler',5,'◇'],
];
export const products=Object.fromEntries(catalog.map(([id,section,title,description,base,icon])=>[id,{section,title,description,base,icon}]));
export function price(id,wave,levels={}) {
  const base=products[id].base;
  if (id==='burst') return base;
  const factor=id==='loader' ? .65 : 0;
  const inflation=.095*Math.max(0,wave-1)+.035*Math.min(12,Math.max(0,wave-4));
  return Math.ceil(base*(1+Math.min(3.2,inflation)+factor*(levels[id]||0)));
}
export function waveCount(wave){return Math.min(1+wave*2+Math.floor(wave/3),32);}
const wardens=[
  {name:'Gül Dikeni',color:'#ef98ae',windup:1.35,rush:1.25,speed:2.5},
  {name:'Buz Yelesi',color:'#9ddceb',windup:1.1,rush:1.8,speed:2.1},
  {name:'Tutulma Tacı',color:'#d7acff',windup:1.6,rush:1.15,speed:3.1}
];
export function bossForWave(wave){
  if(wave<10 || wave%10!==0) return null;
  const cycle=wave/10-1, variant=cycle%wardens.length;
  return {...wardens[variant],variant,hp:5*(62+Math.min(120,cycle*16))};
}
export function waveTheme(wave){return wave%10===0?bossForWave(wave)?.name:wave%5===0?'Hızlı sürü':wave%7===0?'Tutulma':'';}
export function enemyKind(wave,order) {
  if(wave%10===0 && order===waveCount(wave)) return 'warden';
  if(wave%5===0 && order%3!==0) return 'runner';
  if(wave>=7 && order%5===0) return 'leaper';
  if(wave>=3 && order%4===1) return 'tank';
  return wave>=2 && order%3===2 ? 'runner' : 'walker';
}
export const bounty={walker:1,runner:2,tank:2,leaper:2,warden:7};
export function ammoDropChance(type,lowAmmo) {
  if(type==='warden') return 1;
  if(lowAmmo) return type==='tank' ? .94 : .84;
  return type==='tank' ? .84 : .56;
}
export function waveBonus(wave){return Math.min(2,1+Math.floor(wave/5));}

