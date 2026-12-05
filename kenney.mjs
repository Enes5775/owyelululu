import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const models = [
  ['mintbunny', 'Pembe kulaklı peluş tavşan', .36],
  ['mintbear', 'Kurdeleli peluş ayı', .34],
  ['mintunicorn', 'Pastel peluş tekboynuz', .37],
  ['mintcocoa', 'Marshmallow’lu pembe kupa', .17],
  ['mintcanopy', 'Perdeli dört direkli yatak', 2.30],
  ['mintbed', 'Yumuşak örtülü yatak', 2.10],
  ['benchcushionlow', 'Alçak minderli bank', 1.18],
  ['bookcaseopen', 'Açık raflı uzun kitaplık', 1.7],
  ['bookcaseclosedwide', 'Geniş kapalı büfe', 1.45],
  ['cabinetbed', 'Sade yatak yanı dolabı', .58],
  ['cabinetbeddrawertable', 'Çekmeceli yatak yanı sehpası', .59],
  ['chaircushion', 'Yumuşak minderli yemek sandalyesi', .88],
  ['chairmoderncushion', 'Modern kumaş sandalye', .88],
  ['cardboardboxclosed', 'Kapalı hediye kolisi', .39],
  ['pillow', 'Kısa dekor minderi', .39],
  ['pillowblue', 'Gökyüzü mavisi minder', .39],
  ['pillowbluelong', 'Uzun mavi bolster', .48],
  ['lampsquaretable', 'Kare başlıklı masa abajuru', .39, 'light'],
  ['loungechair', 'Rahat salon koltuğu', .96],
  ['loungedesignchair', 'Ahşap kollu berjer', .94],
  ['loungesofalong', 'Uzun salon kanepesi', 2.21],
  ['tablecloth', 'Uzun örtülü masa', 1.36],
  ['tablecoffeeglass', 'Cam yüzeyli orta sehpa', 1.07],
  ['tablecoffeesquare', 'Kare ahşap sehpa', .87],
  ['rugrectangle', 'Dikdörtgen dokuma halı', 1.58, 'rug'],
  ['rugsquare', 'Kare salon halısı', 1.36, 'rug'],
  ['foodcakebirthday', 'Mumlu doğum günü pastası', .29],
  ['foodcake', 'Katlı kutlama pastası', .31],
  ['foodcupcake', 'Kremalı cupcake', .09],
  ['foodmuffin', 'Kabarık muffin', .09],
  ['fooddonutsprinkles', 'Renkli şekerli donut', .10],
  ['fooddonutchocolate', 'Çikolata kaplı donut', .10],
  ['foodcookiechocolate', 'Çikolata parçalı kurabiye', .08],
  ['foodcookie', 'Tereyağlı kurabiye', .08],
  ['foodgingerbread', 'Zencefilli kurabiye', .11],
  ['foodcroissant', 'Tereyağlı kruvasan', .15],
  ['foodwaffle', 'Kahvaltı waffle’ı', .17],
  ['foodpancakes', 'Pankek kulesi', .18],
  ['foodpie', 'Kafes hamurlu turta', .25],
  ['foodpudding', 'Karamelli puding', .13],
  ['foodsundae', 'Dondurma kupası', .19],
  ['foodicecreamcup', 'Kâsede dondurma', .14],
  ['foodicecream', 'Külah dondurma', .17],
  ['foodpopsiclechocolate', 'Çikolatalı çubuk dondurma', .15],
  ['foodlollypop', 'Renkli lolipop', .14],
  ['foodchocolatewrapper', 'Paketli çikolata', .14],
  ['foodstrawberry', 'Minik çilek', .06],
  ['foodcherries', 'İkiz kiraz', .08],
  ['foodgrapes', 'Üzüm salkımı', .16],
  ['foodhoney', 'Bal kavanozu süsü', .13],
  ['foodcupsaucer', 'Fincan tabağı', .15],
  ['foodcuptea', 'Demli çay fincanı', .14],
  ['foodcupcoffee', 'Sabah kahvesi fincanı', .14],
  ['foodmug', 'Geniş seramik kupa', .13],
  ['foodfrappe', 'Kremalı soğuk kahve', .20],
  ['foodglass', 'Su bardağı', .15],
  ['foodbowlcereal', 'Kahvaltılık gevrek kâsesi', .18],
  ['foodbowlsoup', 'Çorba kâsesi', .18],
  ['foodplatedinner', 'Servis tabağı', .26],
  ['foodcartonsmall', 'Minik içecek kutusu', .12],
  ['foodmortarpestle', 'Havan ve tokmağı', .16],
  ['foodrollingpin', 'Hamur merdanesi', .34],
  ['foodwhisk', 'Yumurta çırpıcısı', .26],
  ['foodcuttingboardround', 'Yuvarlak kesme tahtası', .27],
  ['foodpotlid', 'Kapaklı mutfak tenceresi', .26],
  ['foodfryingpan', 'Kahvaltı tavası', .35],
  ['foodloafround', 'Yuvarlak fırın ekmeği', .23],
  ['foodpizzabox', 'Pizza kutusu', .31],
  ['foodriceball', 'Pirinç atıştırmalığı', .09],
  ['foodpumpkinbasic', 'Dekoratif balkabağı', .21],
  ['bathroomcabinetdrawer', 'Çekmeceli banyo dolabı', .78],
  ['bathroommirror', 'Banyo aynası', .64, 'wall'],
  ['bathroomsinksquare', 'Köşeli lavabo', .88],
  ['bathtub', 'Serbest duran küvet', 1.66],
  ['bear', 'Minik peluş ayıcık', .32],
  ['bedbunk', 'Ahşap ranza', 1.98],
  ['beddouble', 'Ahşap çift kişilik yatak', 2.12],
  ['bedsingle', 'Misafir yatağı', 1.95],
  ['benchcushion', 'Minderli antre bankı', 1.28],
  ['bookcasecloseddoors', 'Kapaklı kitaplık', 1.62],
  ['bookcaseopenlow', 'Alçak açık kitaplık', 1.12],
  ['books', 'Üst üste kitaplar', .24],
  ['cabinettelevisiondoors', 'Kapaklı TV sehpası', 1.55],
  ['cardboardboxopen', 'Açık taşınma kutusu', .42],
  ['chairdesk', 'Tekerlekli çalışma sandalyesi', 1.05],
  ['chairmodernframecushion', 'Çerçeveli minderli sandalye', .88],
  ['chairrounded', 'Yuvarlak sırtlı sandalye', .85],
  ['coatrackstanding', 'Ayaklı portmanto', 1.75],
  ['computerkeyboard', 'Masa klavyesi', .44],
  ['computermouse', 'Bilgisayar faresi', .13],
  ['computerscreen', 'Çalışma monitörü', .54],
  ['deskcorner', 'Köşe çalışma masası', 1.46],
  ['dryer', 'Çamaşır kurutucu', .85],
  ['hoodmodern', 'Modern davlumbaz', .68, 'wall'],
  ['kitchenbar', 'Kahvaltı barı', 1.25],
  ['kitchenblender', 'Tezgâh blenderı', .42],
  ['kitchencabinetcornerround', 'Yuvarlak köşe mutfak dolabı', .89],
  ['kitchencabinetdrawer', 'Çekmeceli tezgâh modülü', .89],
  ['kitchencabinetupperdouble', 'Çift kapaklı üst dolap', .98, 'wall'],
  ['kitchencoffeemachine', 'Tezgâh kahve makinesi', .36],
  ['kitchenfridgelarge', 'Geniş aile buzdolabı', 1.87],
  ['kitchenmicrowave', 'Tezgâh mikrodalgası', .49],
  ['kitchensink', 'Ahşap evye modülü', .89],
  ['kitchenstoveelectric', 'Elektrikli ocaklı fırın', .89],
  ['lamproundfloor', 'Yuvarlak başlıklı lambader', 1.55, 'light'],
  ['lamproundtable', 'Yuvarlak abajur', .42, 'light'],
  ['lampsquarefloor', 'Kare başlıklı lambader', 1.5, 'light'],
  ['lampwall', 'Duvar apliği', .31, 'walllight'],
  ['laptop', 'Dizüstü bilgisayar', .35],
  ['loungechairrelax', 'Uzanma koltuğu', 1.46],
  ['loungedesignsofa', 'Ahşap kollu kanepe', 1.83],
  ['loungesofacorner', 'Köşe kanepesi', 2.15],
  ['loungesofaottoman', 'Kanepe pufu', .65],
  ['pillowlong', 'Uzun dekor yastığı', .49],
  ['plantsmall1', 'Minik saksı bitkisi', .25],
  ['plantsmall2', 'Masa sukulenti', .23],
  ['plantsmall3', 'Pencere önü bitkisi', .28],
  ['pottedplant', 'Büyük yapraklı saksı', .92],
  ['radio', 'Masa radyosu', .31],
  ['rugdoormat', 'Antre paspası', .72, 'rug'],
  ['ruground', 'Yuvarlak dokuma halı', 1.42, 'rug'],
  ['rugrounded', 'Oval köşeli halı', 1.65, 'rug'],
  ['showerround', 'Oval duş kabini', 2.04],
  ['sidetabledrawers', 'Çekmeceli yan sehpa', .65],
  ['speaker', 'Ayaklı hoparlör', .92],
  ['speakersmall', 'Mini hoparlör', .22],
  ['stoolbarsquare', 'Kare bar taburesi', .78],
  ['tablecoffeeglasssquare', 'Kare cam sehpa', .88],
  ['tablecrosscloth', 'Örtülü yemek masası', 1.45],
  ['tableround', 'Yuvarlak yemek masası', 1.12],
  ['televisionantenna', 'Antenli nostaljik TV', .59],
  ['televisionvintage', 'Ahşap retro televizyon', .72],
  ['toaster', 'Ekmek kızartma makinesi', .31],
  ['toiletsquare', 'Kare tasarım klozet', .77],
  ['washerdryerstacked', 'Çamaşır ve kurutma kulesi', 1.7],
];

const loader = new GLTFLoader();
const assets = new Map();

await Promise.all(models.map(async ([key, label, dimension, style]) => {
  try {
    const url = new URL(`./models/${key}.glb`, import.meta.url).href;
    const {scene} = await loader.loadAsync(url);
    const bounds = new THREE.Box3().setFromObject(scene);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const scale = dimension / Math.max(size.x, size.y, size.z);
    if (!Number.isFinite(scale) || scale <= 0) throw new Error('Geçersiz model boyutu');
    assets.set(catalogId(key), {scene, scale, center, bottom: bounds.min.y, height: size.y * scale, style});
  } catch (error) {
    console.warn(`Model yüklenemedi: ${label}`, error);
  }
}));

function catalogId(key) {
  return key.startsWith('mint') ? `decor-${key}` : `kenney-${key}`;
}

export function registerImportedModels(catalog, wallMountHeights, floorTextiles, lightingKinds) {
  for (const [key, label, , style] of models) {
    const id = catalogId(key);
    if (!assets.has(id)) continue;
    catalog[id] = label;
    if (style === 'light' || style === 'walllight') lightingKinds.add(id);
    if (style === 'wall' || style === 'walllight') wallMountHeights[id] = style === 'walllight' ? 1.49 : 1.35;
    if (style === 'rug') floorTextiles.add(id);
  }
}

export function importedFurniture(id) {
  const model = assets.get(id);
  if (!model) return null;
  const {scene, scale, center, bottom, height, style} = model;
  const group = new THREE.Group();
  const prop = scene.clone(true);
  prop.scale.setScalar(scale);
  prop.position.set(-center.x * scale, -bottom * scale, -center.z * scale);
  prop.traverse(node => {
    if (!node.isMesh) return;
    node.geometry = node.geometry.clone();
    node.material = node.material.clone();
  });
  group.add(prop);
  if (style === 'light' || style === 'walllight') {
    const light = new THREE.PointLight('#ffd39c', 8, 4.5, 2);
    light.position.set(0, height * .83, style === 'walllight' ? .12 : 0);
    group.add(light);
  }
  return group;
}
