import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {block} from './house.mjs';
import {registerImportedModels, importedFurniture} from './kenney.mjs?v=lights-1';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

let linenTexture;
function linen() {
  if (linenTexture) return linenTexture;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fffdfa';
  ctx.fillRect(0,0,32,32);
  for (let i=0;i<32;i+=4) {
    ctx.fillStyle = '#e8e4df';
    ctx.fillRect(i,0,1,32);
    ctx.fillStyle = '#f1ece6';
    ctx.fillRect(0,i,32,1);
  }
  linenTexture = new THREE.CanvasTexture(canvas);
  linenTexture.wrapS = linenTexture.wrapT = THREE.RepeatWrapping;
  linenTexture.repeat.set(8,8);
  linenTexture.colorSpace = THREE.SRGBColorSpace;
  linenTexture.anisotropy = 4;
  return linenTexture;
}

export const catalog = {
  redSpiderLily: 'Kırmızı Örümcek Zambağı',
  lilyMini: 'Kırmızı Zambak · Mini Saksı',
  lilyBowl: 'Kırmızı Zambak · Yayvan Aranjman',
  lilyGarden: 'Kırmızı Zambak · Bahçe Saksısı',
  lilyTallVase: 'Kırmızı Zambak · Uzun Cam Vazo',
  lilyMilkVase: 'Kırmızı Zambak · Pembe Seramik Vazo',
  lilyGift: 'Kırmızı Zambak · Kurdeleli Hediye Buketi',
  lilyPaper: 'Kırmızı Zambak · Yatay Kâğıt Buket',
  lilyAccent: 'Kırmızı Zambak · Tek Dal Vazo',
  catBowl:'Kedi mama kabı', catCushion:'Kedi uyku minderi',
  sunsetArt:'Gün batımı tablosu', moonArt:'Ay ışığı tablosu', cloudShelf:'Bulut rafı', pictureLedge:'Çerçeve rafı',
  roseCurtain:'Gül kurusu perde', sageCurtain:'Adaçayı perde',
  wovenRug:'Örgü yolluk', flowerRug:'Papatya halı', heartPillow:'Kalp minder', starPillow:'Yıldız minder',
  cactus:'Çiçekli kaktüs', monstera:'Monstera saksısı', hangingPlant:'Sarkan sarmaşık', tulipVase:'Lale vazosu',
  foxToy:'Peluş tilki', sealToy:'Peluş fok', bunnyFigure:'Seramik tavşan', bearFigure:'Ahşap ayıcık',
  amberCandle:'Amber kokulu mum', petalCandle:'Çiçek biçimli mum', wickerBasket:'Kulplu hasır sepet', fabricBasket:'Kumaş saklama sepeti',
  photoArch:'Kemer fotoğraf çerçevesi', photoWide:'Yatay fotoğraf çerçevesi', alarmClock:'Çalar saat', wallClock:'Yuvarlak duvar saati',
  cookieJar:'Kurabiye kavanozu', honeyJar:'Bal kavanozu', floralCup:'Papatyalı fincan', stripedCup:'Çizgili kupa',
  vinyl:'Plak ve kılıfı', magazine:'Dergi yığını', ceramicBird:'Seramik kuş', ceramicCat:'Seramik kedi',
  paperLantern:'Kâğıt fener', pearlLamp:'İnci masa lambası',
  botanical:'Botanik tablo', wallShelf:'Ahşap duvar rafı', drape:'Keten perde paneli',
  wallTv:'Dev duvar televizyonu', gamingPc:'RGB oyuncu bilgisayarı', controller:'Oyun kumandası',
  upperCabinet:'Asma mutfak dolabı', kitchenCabinet:'Alt mutfak dolabı', keyboard:'Oyuncu klavyesi',
  cloudBed:'Bulut yatak', meadowBed:'Papatyalı karyola', moonLight:'Hilal gece lambası',
  houseLight:'Pencereli fener', tulipLight:'Lale lambası', musicBox:'Balerin müzik kutusu', teaSet:'İki kişilik çay takımı',
  mushroom:'Mantar abajur', lantern:'Pirinç fener', globe:'Bal küresi', candle:'Cam mumluk', reading:'Okuma lambası', blossom:'Çiçek abajur',
  frame:'Masa çerçevesi', tray:'Takı tepsisi', mirror:'Boy aynası', shoeBench:'Ayakkabı bankı', scarf:'Atkı standı',
  bouquet:'Papatya demeti', clock:'Masa saati', bowl:'Seramik kâse', bookends:'Kitap dayanağı', box:'Hatıra kutusu',
  ceiling: 'Opal tavan lambası', miniFridge: 'Gamer mini buzdolabı', speaker: 'Masa hoparlörü',
  wardrobe: 'Çift kapılı gardırop', rack: 'Elbise askılığı', folded: 'Katlanmış kazaklar',
  hamper: 'Çamaşır sepeti', slipper: 'Ev terlikleri',
  bed: 'Çift kişilik yatak', sofa: 'Adaçayı kanepe', counter: 'Mutfak tezgâhı', lamp: 'Lambader',
  table: 'Sehpa', plant: 'Saksı', tv: 'Büyük televizyon', tub: 'Jakuzi',
  fridge: 'Retro buzdolabı', stove: 'Fırınlı ocak', sink: 'Evye', island: 'Mutfak adası',
  kettle: 'Su ısıtıcısı', mug: 'Pembe kupa', toaster: 'Tost makinesi', cutting: 'Kesme tahtası',
  dining: 'Yemek masası', chair: 'Ahşap sandalye', nightstand: 'Komodin', dresser: 'Şifonyer',
  rug: 'Yuvarlak halı', teddy: 'Peluş ayı', bunny: 'Peluş tavşan', cushion: 'Kadife minder',
  books: 'Kitap yığını', vase: 'Çiçekli vazo', basket: 'Hasır sepet', desk: 'Gamer masası',
  monitor: 'Monitör', console: 'PlayStation tarzı konsol', stool: 'Tabure', pouf: 'Puf', media: 'TV ünitesi',
};

export const wallMountHeights = {wallTv:1.39,upperCabinet:.64,botanical:.71,wallShelf:.28,drape:1.54,
  sunsetArt:.78,moonArt:.78,cloudShelf:.34,pictureLedge:.24,roseCurtain:1.54,sageCurtain:1.54,wallClock:.47,hangingPlant:.69};
export const floorTextiles = new Set(['rug','wovenRug','flowerRug']);
const photoFrames = new Map();
for (const [size,label,shortEdge] of [['small','Küçük',.29],['medium','Orta',.50],['large','Büyük',.76]]) {
  for (const [direction,orientation] of [['portrait','dikey'],['landscape','yatay']]) {
    const id=`photo-frame-${size}-${direction}`;
    const longEdge=shortEdge*1.36;
    const frame=direction==='portrait' ? {width:shortEdge,height:longEdge} : {width:longEdge,height:shortEdge};
    photoFrames.set(id,frame);
    wallMountHeights[id]=frame.height;
    catalog[id]=`${label} ${orientation} fotoğraf çerçevesi`;
  }
}

const collections = {
  vase:'Seramik vazo', bouquet:'Mevsim demeti', succulent:'Mini saksı', tree:'Salon bitkisi',
  rug:'Desenli halı', runner:'Dokuma yolluk', pillow:'Nakışlı minder', pouf:'Kumaş puf',
  print:'Manzara baskısı', tapestry:'Duvar dokuması', shelf:'Dekor rafı', mirror:'Duvar aynası',
  lamp:'Abajur', candle:'Masa mumluğu', clock:'Masa saati', frame:'Fotoğraf çerçevesi',
  cup:'Seramik kupa', jar:'Saklama kavanozu', tray:'Sunum tepsisi', books:'Kitap seti',
  basket:'Örgü sepet', fox:'Peluş tilki', rabbit:'Peluş tavşan', bird:'Seramik kuş',
  sculpture:'Masa heykelciği', box:'Anı sandığı',
};
const editions = [
  ['Kumsal','#d6b492','#efe0bc','#947a61'],['Lavanta','#ab9ab9','#ded1e6','#79728b'],
  ['Adaçayı','#a3b197','#d9dfc9','#74896c'],['Kayısı','#dca78a','#f4d4a6','#a97c66'],
  ['Gül','#c49aa6','#ecc6cb','#9d7484'],['Gök mavisi','#9bafc4','#cedde6','#6c859e'],
  ['Bal','#d3b276','#f1ddb0','#aa8257'],['Gece','#8a87a4','#c8bad7','#64647e'],
];
const collectionModels = new Map();
export const colorFamilies = new Map();
export const itemColorFamily = new Map();
for (const [type,label] of Object.entries(collections)) for (const [index,edition] of editions.entries()) {
  const id=`collection-${type}-${index}`;
  catalog[id]=`${label} · ${edition[0]}`;
  collectionModels.set(id,{type,index,edition});
  if (!colorFamilies.has(type)) colorFamilies.set(type,{label,variants:[]});
  colorFamilies.get(type).variants.push({id,name:edition[0],color:edition[1]});
  itemColorFamily.set(id,type);
  const mount={print:.64,tapestry:.78,shelf:.27,mirror:.65}[type];
  if (mount) wallMountHeights[id]=mount;
  if (type==='rug' || type==='runner') floorTextiles.add(id);
}

export const categories = {
  'Oturma alanı': ['sofa', 'table', 'tv', 'wallTv', 'media', 'rug', 'pouf', 'console'],
  'Yatak odası': ['bed','cloudBed','meadowBed', 'nightstand', 'cushion'],
  'Giyinme odası': ['wardrobe', 'rack', 'dresser', 'mirror', 'shoeBench', 'scarf', 'folded', 'hamper', 'slipper', 'tray'],
  'Mutfak': ['counter','kitchenCabinet','upperCabinet', 'fridge', 'stove', 'sink', 'island', 'kettle', 'mug', 'toaster', 'cutting', 'dining', 'chair', 'stool'],
  'Aydınlatma': ['ceiling','lamp','reading','mushroom','lantern','globe','candle','blossom','moonLight','houseLight','tulipLight'],
  'Dekorasyon': ['botanical','wallShelf','drape','teddy','bunny','plant','books','vase','basket','frame','bouquet','clock','bowl','bookends','box','musicBox','teaSet'],
  'Gamer odası': ['gamingPc','console','controller','keyboard','wallTv','miniFridge', 'speaker', 'desk', 'monitor'],
  'Banyo': ['tub'],
};

const handcraftedModels = [
  ['lavanta-gece-lambasi','Lavanta yapraklı gece lambası','c .096 .108 .036 0 .018 0 w|b .023 .25 .026 0 .145 0 g|o .091 .067 .077 0 .27 0 l|o .048 .041 .046 0 .245 .038 y|o .051 .018 .026 -.03 .13 .01 g .4'],
  ['duvar-bal-petegi','Bal peteği duvar apliği','b .27 .27 .052 0 .135 .026 w|o .092 .092 .044 0 .135 .062 y|o .041 .041 .024 -.071 .19 .081 p|o .038 .038 .024 .071 .08 .081 c'],
  ['tarcin-masa-lambasi','Tarçın şapkalı çalışma lambası','c .095 .125 .033 0 .017 0 w|c .021 .024 .31 0 .17 0 d|c .087 .152 .13 0 .36 0 r|o .101 .025 .10 0 .29 0 y'],
  ['duvar-kavisli-bahce','Kemerli duvar bitkiliği','b .48 .058 .19 0 .056 .10 w|r .22 .018 0 .18 .034 l|c .061 .044 .105 -.108 .132 .11 p|c .064 .046 .114 .10 .138 .11 c|o .035 .095 .04 -.12 .218 .105 g -.31|o .044 .076 .033 .10 .22 .11 g .35'],
  ['duvar-mektup-askisi','Mektup ve anahtar askısı','b .36 .23 .034 0 .115 .028 w|b .30 .10 .055 0 .13 .063 l|b .094 .107 .012 -.061 .18 .070 c .16|b .089 .101 .014 .052 .17 .082 p -.12|r .024 .006 -.092 .044 .067 y|r .025 .006 .079 .04 .067 y'],
  ['duvar-kir-cicekleri','Kır çiçekleri duvar tablosu','b .38 .45 .034 0 .225 .022 w|b .335 .407 .012 0 .225 .045 c|b .012 .205 .008 -.047 .194 .055 g .12|b .011 .179 .009 .075 .181 .055 g -.25|o .042 .033 .008 -.061 .307 .058 p|o .033 .030 .008 .103 .27 .058 y|o .029 .048 .009 -.03 .195 .058 g .45'],
  ['sakura-servis','Sakura çay tepsisi','b .40 .031 .24 0 .017 0 p|c .058 .045 .079 -.083 .068 .013 c|c .045 .045 .007 -.083 .109 .013 w|r .025 .006 -.019 .072 .013 p|c .071 .061 .025 .091 .043 -.011 w|o .027 .014 .026 .092 .064 -.011 r'],
  ['kiraz-kase','Seramik kiraz kâsesi','c .114 .071 .064 0 .035 0 l|o .026 .024 .026 -.039 .074 .019 r|o .023 .023 .023 .012 .080 -.034 r|o .025 .025 .025 .051 .079 .027 r|b .009 .046 .008 .045 .107 .027 g -.23'],
  ['bal-kahvalti','Ballı kahvaltı tabağı','c .147 .121 .020 0 .012 0 c|b .119 .038 .115 -.046 .041 .013 w .05|b .098 .008 .092 -.046 .065 .013 y .05|o .034 .027 .035 .077 .048 -.011 p|o .024 .021 .022 .073 .054 .054 r'],
  ['biskuvi-kutusu','Pötikareli bisküvi kutusu','b .229 .118 .169 0 .06 0 g|b .236 .028 .178 0 .131 0 c|b .026 .007 .173 -.05 .149 0 p|b .026 .007 .173 .030 .149 0 p|b .23 .008 .026 0 .151 -.045 p|b .23 .008 .026 0 .151 .039 p|b .092 .034 .008 0 .059 .087 c'],
  ['mini-stereo','Pastel mini stereo','b .33 .146 .12 0 .076 0 u|o .053 .053 .022 -.102 .075 .064 l|o .053 .053 .022 .102 .075 .064 l|b .087 .031 .012 0 .097 .062 g|o .018 .018 .011 0 .052 .065 y'],
  ['masa-oyun-konsolu','Pembe avuç içi oyun konsolu','b .233 .028 .117 0 .018 0 p|b .106 .006 .083 0 .034 0 u|b .081 .004 .060 0 .039 0 g|b .034 .006 .009 -.075 .037 .012 c|b .009 .006 .034 -.075 .038 .012 c|o .010 .004 .010 .072 .038 .032 r|o .010 .004 .010 .092 .038 .012 r'],
  ['mantarlı-teraryum','Mantar minyatürlü teraryum','c .130 .141 .045 0 .024 0 w|o .114 .067 .112 0 .070 0 g|c .016 .021 .075 -.043 .115 .005 c|o .056 .025 .052 -.043 .16 .005 r|c .014 .019 .053 .058 .095 .030 c|o .041 .023 .04 .058 .129 .030 y|r .11 .009 0 .086 0 w 0 1.57'],
  ['lavanta-yastigi','İşlemeli lavanta yastığı','b .394 .105 .329 0 .056 0 l|b .008 .009 .158 0 .109 0 g|o .041 .011 .016 -.027 .112 -.041 p|o .042 .011 .017 .026 .112 -.011 p|o .034 .011 .017 -.024 .112 .016 p|o .034 .011 .017 .024 .112 .046 c'],
  ['pelus-kiraz','Kurdeleli kiraz peluşu','o .105 .108 .087 -.082 .105 0 r|o .102 .105 .083 .083 .105 .012 p|b .024 .157 .025 -.040 .231 0 g -.32|b .024 .157 .025 .047 .230 .008 g .35|o .071 .025 .026 .03 .293 .013 g .34|o .036 .019 .028 -.02 .223 .075 c .51|o .035 .018 .024 .037 .223 .075 c -.45'],
  ['pelus-yarasa','Lila yarasa peluşu','o .115 .117 .088 0 .119 0 l|o .104 .078 .078 0 .255 .032 u|o .037 .061 .029 -.073 .308 .023 u .32|o .038 .062 .029 .071 .308 .022 u -.34|o .095 .041 .036 -.141 .155 0 l -.48|o .095 .041 .035 .141 .151 0 l .49|o .019 .020 .009 -.034 .262 .104 c|o .019 .020 .009 .036 .262 .104 c|o .024 .010 .012 0 .226 .104 p'],
  ['pelus-yavru-kedi','Pembe atkılı yavru kedi peluşu','o .091 .112 .094 0 .109 0 c|o .101 .084 .076 0 .25 .041 c|o .031 .049 .028 -.067 .307 .012 c .28|o .031 .049 .028 .067 .307 .012 c -.28|o .049 .027 .053 -.058 .033 .064 c|o .049 .027 .053 .058 .033 .064 c|o .014 .014 .01 -.036 .257 .112 u|o .014 .014 .01 .036 .257 .112 u|o .025 .025 .013 0 .18 .086 p|o .031 .065 .021 .036 .143 .073 p -.23'],
  ['guz-puf','Bal rengi düğmeli puf','o .29 .19 .29 0 .22 0 y|o .13 .025 .13 0 .401 0 c|o .025 .013 .025 0 .426 0 w|c .226 .218 .059 0 .034 0 w'],
  ['kavisli-yan-masa','Kemer ayaklı yan sehpa','b .50 .067 .395 0 .536 0 w|b .054 .49 .296 -.192 .252 0 l|b .054 .49 .296 .192 .252 0 l|r .18 .031 0 .30 .129 l'],
  ['oturma-kosesi-banki','Çiçek minderli okuma bankı','b 1.12 .093 .42 0 .422 0 w|b .14 .37 .34 -.413 .19 0 w|b .14 .37 .34 .413 .19 0 w|b 1.01 .105 .39 0 .517 0 g|o .146 .035 .062 -.31 .572 .08 p|o .038 .027 .037 -.354 .579 .08 y'],
  ['kilim-yildiz','Yıldızlı gece kilimi','b 1.42 .023 .86 0 .013 0 u|b 1.31 .008 .76 0 .030 0 l|b .221 .008 .044 0 .041 0 y .0|b .052 .009 .223 0 .041 0 y|o .043 .007 .035 -.441 .042 -.224 c|o .044 .007 .034 .441 .042 .224 c'],
  ['kedi-pati-paspas','Pati desenli antre paspası','b .81 .025 .52 0 .014 0 w|b .723 .007 .441 0 .032 0 c|o .102 .007 .071 0 .041 .071 p|o .029 .007 .033 -.105 .041 -.033 p|o .030 .007 .035 -.035 .041 -.075 p|o .030 .007 .035 .035 .041 -.075 p|o .029 .007 .033 .105 .041 -.033 p'],
  ['emaye-demlik','Emaye demlik','o .16 .12 .14 0 .11 0 g|c .09 .075 .04 0 .21 0 c|o .025 .022 .022 0 .24 0 w|r .071 .013 -.145 .14 0 g|b .113 .033 .045 .15 .135 0 g -0.35'],
  ['cam-sise','Mantarlı cam şişe','c .065 .071 .20 0 .10 0 g|c .029 .058 .079 0 .238 0 g|c .030 .029 .045 0 .299 0 w|b .067 .057 .012 0 .113 .066 c'],
  ['baharat-ran','Baharat dizisi','b .35 .035 .16 0 .02 0 w|c .044 .044 .128 -.11 .095 0 p|c .044 .044 .10 0 .085 0 g|c .044 .044 .14 .11 .10 0 y'],
  ['dokum-tava','Döküm tava','c .15 .13 .037 0 .021 0 d|c .122 .122 .011 0 .04 0 w|b .25 .027 .052 .24 .043 0 d'],
  ['firin-kabi','Fırın kabı','b .31 .094 .24 0 .048 0 p|b .254 .012 .187 0 .098 0 c|b .068 .031 .079 -.184 .069 0 p|b .068 .031 .079 .184 .069 0 p'],
  ['kahve-degirmeni','El kahve değirmeni','b .15 .16 .14 0 .08 0 w|c .065 .065 .059 0 .181 0 d|b .125 .016 .018 .03 .216 0 d|o .022 .024 .022 .09 .238 0 w'],
  ['narenciye-sikacagi','Narenciye sıkacağı','c .145 .104 .049 0 .025 0 y|c .027 .083 .083 0 .086 0 c|b .081 .026 .048 .141 .031 0 y'],
  ['ekmek-sepeti','Ekmek sepeti','o .18 .047 .107 0 .045 0 w|o .066 .049 .116 -.075 .095 0 y|o .051 .056 .101 .076 .095 0 w|b .092 .007 .019 -.075 .14 0 c'],
  ['corba-kasesi','Kapaklı çorba kâsesi','c .117 .078 .085 0 .046 0 l|o .116 .036 .116 0 .101 0 l|o .027 .024 .027 0 .142 0 c|r .031 .009 .113 .083 0 l'],
  ['tatli-standi','Ayaklı tatlı standı','c .074 .10 .035 0 .019 0 p|c .024 .041 .105 0 .077 0 p|c .149 .142 .028 0 .142 0 c|o .127 .105 .127 0 .253 0 p'],
  ['cicek-gece','Çan çiçeği lambası','c .08 .11 .029 0 .016 0 w|b .02 .29 .021 0 .15 0 g|c .063 .12 .097 .061 .294 0 p|o .044 .039 .044 .061 .247 0 y'],
  ['kristal-kure','Kristal küre ışığı','c .077 .10 .05 0 .026 0 d|o .10 .10 .10 0 .153 0 l|o .045 .045 .045 .025 .166 .045 c'],
  ['piknik-feneri','Piknik feneri','c .077 .085 .046 0 .023 0 g|c .063 .063 .164 0 .133 0 y|c .063 .091 .041 0 .231 0 g|r .062 .011 0 .264 0 d'],
  ['mimar-lamba','Mafsallı masa lambası','c .087 .099 .025 0 .013 0 c|b .018 .17 .021 -.019 .097 0 d .29|b .018 .134 .021 .003 .211 0 d -.67|c .041 .085 .053 .064 .228 0 y'],
  ['konik-lamba','Konik taş abajur','c .049 .083 .118 0 .06 0 w|c .075 .139 .13 0 .182 0 c|o .055 .028 .055 0 .113 0 y'],
  ['mantoluk','Ayaklı mantoluk','c .132 .168 .044 0 .022 0 w|c .029 .035 1.56 0 .80 0 w|b .35 .041 .042 0 1.40 0 w .26|b .30 .041 .042 0 1.15 0 g -.23'],
  ['kavis-bank','Kavisli pencere bankı','b 1.03 .11 .39 0 .45 0 p|b .084 .39 .29 -.40 .20 0 w -.13|b .084 .39 .29 .40 .20 0 w .13|b .78 .083 .047 0 .25 0 w'],
  ['merdiven-raf','Merdiven kitaplığı','b .065 1.35 .052 -.26 .66 .12 w .11|b .065 1.35 .052 .26 .66 .12 w -.11|b .54 .063 .34 0 .37 0 c|b .51 .063 .28 0 .72 -.031 c|b .46 .065 .24 0 1.04 -.063 c'],
  ['oval-komodin','Oval komodin','o .30 .25 .17 0 .26 0 g|b .41 .145 .064 0 .30 .144 g|b .078 .025 .03 0 .30 .184 w|b .39 .08 .22 0 .044 0 w'],
  ['servis-arabasi','Tekerlekli servis arabası','b .69 .071 .38 0 .69 0 g|b .69 .071 .38 0 .31 0 g|b .048 .67 .29 -.285 .36 0 w|b .048 .67 .29 .285 .36 0 w|o .066 .066 .039 -.28 .067 .16 d|o .066 .066 .039 .28 .067 .16 d'],
  ['katlanir-paravan','Üç kanatlı paravan','b .36 1.54 .045 -.37 .77 0 w|b .36 1.54 .045 0 .77 .09 p|b .36 1.54 .045 .37 .77 0 w|b .26 1.26 .031 -.37 .79 .029 c|b .26 1.26 .031 .37 .79 .029 c'],
  ['kavis-koltuk','Kavisli tekli koltuk','o .29 .21 .29 0 .34 0 l|o .28 .33 .105 0 .54 -.185 l|o .105 .13 .24 -.2 .42 0 p|o .105 .13 .24 .2 .42 0 p|c .22 .18 .067 0 .034 0 w'],
  ['kilim-tabure','Kilim tabure','b .41 .083 .35 0 .435 0 y|b .36 .011 .056 0 .484 .066 p|b .36 .011 .056 0 .484 -.066 g|b .051 .39 .068 -.149 .2 0 w -.14|b .051 .39 .068 .149 .2 0 w .14'],
  ['satrancli-sehpa','Satranç tablası sehpa','b .63 .077 .61 0 .43 0 w|b .17 .02 .17 -.125 .48 -.125 c|b .17 .02 .17 .125 .48 .125 c|b .17 .02 .17 -.125 .48 .125 d|b .17 .02 .17 .125 .48 -.125 d|c .11 .16 .39 0 .195 0 w'],
  ['futon','Yuvarlak yer yatağı','o .72 .12 .66 0 .12 0 l|o .63 .055 .60 0 .216 0 c|o .21 .067 .125 -.26 .26 -.33 p|o .21 .067 .125 .26 .26 -.33 p'],
  ['hobi-orgu','Örgü sepeti ve yumaklar','c .19 .149 .13 0 .068 0 w|o .071 .062 .068 -.08 .156 0 p|o .058 .060 .061 .062 .15 .03 l|b .012 .24 .012 -.026 .20 .07 y .52|b .012 .22 .012 .033 .20 .02 y -.43'],
  ['hobi-suluboya','Suluboya paleti','o .153 .017 .111 0 .02 0 w|o .025 .012 .021 -.09 .039 .012 p|o .025 .012 .021 -.025 .044 -.066 l|o .025 .012 .021 .055 .044 -.056 g|o .025 .012 .021 .105 .041 .026 y|b .17 .019 .020 0 .031 .084 d'],
  ['hobi-dikis','Dikiş kutusu','b .25 .085 .18 0 .045 0 l|b .255 .027 .18 0 .104 0 p|c .024 .024 .05 -.056 .146 0 y|b .095 .013 .017 .061 .128 .019 d'],
  ['hobi-kanvas','Masa üstü şövale','b .27 .28 .037 0 .295 -.025 c|b .026 .38 .027 -.093 .183 0 w -.16|b .026 .38 .027 .093 .183 0 w .16|b .24 .026 .066 0 .142 0 w|o .058 .075 .009 .045 .323 0 p'],
  ['hobi-teleskop','Masa teleskobu','b .018 .25 .025 -.085 .127 0 w -.48|b .018 .25 .025 .085 .127 0 w .48|b .27 .061 .061 0 .245 0 l -.31|o .044 .049 .047 .128 .286 0 d'],
  ['nota-standi','Nota sehpası','b .39 .27 .041 0 .97 0 d|b .32 .22 .018 0 .99 .032 c|b .29 .041 .066 0 .83 .041 w|c .024 .034 .85 0 .43 0 d|c .092 .146 .034 0 .018 0 d'],
  ['hobi-daktilo','Mekanik daktilo','b .32 .09 .23 0 .047 0 g|b .26 .11 .052 0 .099 -.068 d|b .22 .13 .012 0 .168 -.08 c|b .247 .022 .039 0 .103 .052 y|b .216 .022 .028 0 .101 .10 p'],
  ['hobi-kamera','Analog fotoğraf makinesi','b .23 .13 .078 0 .077 0 d|b .22 .029 .082 0 .151 0 w|o .061 .061 .047 .023 .088 .052 d|o .043 .043 .011 .023 .088 .097 l|b .043 .028 .019 -.055 .168 .001 c'],
  ['hobi-radyo','Portatif ahşap radyo','b .289 .162 .092 0 .085 0 w|o .062 .062 .008 -.062 .084 .048 d|b .084 .031 .009 .065 .111 .048 c|o .019 .019 .011 .081 .059 .052 g|b .013 .15 .014 .096 .221 -.027 d -.36'],
  ['hobi-pikap','Kapaklı pikap','b .34 .061 .27 0 .033 0 w|c .123 .123 .011 -.03 .071 0 d|c .037 .037 .006 -.03 .078 0 p|b .116 .014 .016 .112 .086 -.015 y .42|b .32 .153 .016 0 .127 -.137 l'],
  ['bambu-merdiven','Bambu havlu merdiveni','b .045 1.20 .051 -.223 .60 0 w|b .045 1.20 .051 .223 .60 0 w|b .437 .035 .041 0 .30 0 w|b .437 .035 .041 0 .61 0 w|b .437 .035 .041 0 .92 0 w|b .249 .30 .044 .029 .779 .026 g'],
  ['fircali-bardak','Diş fırçası bardağı','c .067 .053 .105 0 .055 0 g|b .015 .166 .014 -.025 .137 0 p .19|b .013 .169 .012 .024 .142 0 l -.16|b .028 .033 .021 .038 .231 0 c'],
  ['sabunluk','Çakıl sabunluk','o .115 .029 .076 0 .030 0 g|b .121 .039 .073 .015 .073 0 p'],
  ['pompa','Cam sabun pompası','b .093 .127 .071 0 .068 0 p|c .024 .023 .043 0 .15 0 w|b .083 .018 .032 .018 .179 0 w|b .060 .046 .008 0 .069 .037 c'],
  ['banyo-kutulari','Pamuk ve çubuk kutuları','c .058 .058 .111 -.066 .057 0 c|c .055 .055 .085 .065 .044 0 p|c .060 .062 .024 -.066 .126 0 w|c .060 .061 .021 .065 .095 0 w'],
  ['hasir-camasir','Kapaklı çamaşır sepeti','c .24 .17 .37 0 .185 0 w|c .246 .241 .042 0 .394 0 c|b .078 .039 .041 0 .428 0 w|b .125 .026 .035 .213 .3 0 d'],
  ['harman-havlu','Rulo havlu demeti','o .072 .068 .118 -.079 .073 0 c|o .072 .068 .118 .080 .073 0 p|o .070 .064 .118 0 .175 -.026 g|b .029 .18 .018 0 .107 .117 w'],
  ['banyo-tabure','Banyo ayak taburesi','b .39 .07 .29 0 .185 0 w|b .055 .15 .16 -.145 .08 0 w -.14|b .055 .15 .16 .145 .08 0 w .14|b .27 .012 .027 0 .228 .075 c'],
  ['koku-tas','Banyo koku taşı','o .056 .074 .054 0 .075 0 l|b .009 .15 .009 -.021 .17 .021 w .28|b .009 .18 .009 .025 .175 -.019 w -.33|b .009 .14 .009 -.031 .16 -.022 w -.48'],
  ['banyo-kovasi','Küçük metal kova','c .115 .078 .15 0 .076 0 g|c .115 .115 .014 0 .153 0 w|r .088 .013 0 .179 0 d|c .100 .100 .008 0 .158 0 d'],
  ['marti','Ahşap martı','o .13 .036 .057 0 .125 0 c|o .049 .047 .04 .105 .154 0 c|b .059 .014 .021 .15 .148 0 y|b .021 .106 .024 0 .064 0 d|b .15 .022 .091 0 .012 0 w'],
  ['kirpi','Küçük kirpi','o .11 .073 .103 0 .08 0 w|o .059 .041 .048 0 .061 .084 c|o .017 .017 .021 0 .064 .127 d|o .030 .040 .031 -.059 .12 -.016 d|o .032 .039 .035 .052 .13 -.023 d'],
  ['kaplumbaga','Seramik kaplumbağa','o .098 .058 .112 0 .07 -.024 g|o .047 .035 .044 0 .046 .107 g|o .037 .025 .047 -.082 .031 -.036 w|o .037 .025 .047 .082 .031 -.036 w|o .064 .022 .073 0 .12 -.028 y'],
  ['kelebek','Masa kelebeği','b .106 .025 .087 0 .014 0 w|b .012 .166 .012 0 .091 0 d|o .079 .062 .015 -.061 .196 0 p|o .079 .062 .015 .061 .196 0 l|o .018 .061 .019 0 .194 .015 d'],
  ['koyun','Peluş kuzu','o .123 .088 .113 0 .115 0 c|o .07 .079 .065 0 .174 .092 w|o .041 .027 .029 -.055 .205 .081 w|o .041 .027 .029 .055 .205 .081 w|o .034 .049 .038 -.064 .049 .041 c|o .034 .049 .038 .064 .049 .041 c'],
  ['penguen','Peluş penguen','o .096 .12 .084 0 .135 0 d|o .056 .071 .032 0 .113 .059 c|o .067 .064 .06 0 .247 .018 d|o .032 .018 .037 0 .227 .083 y|o .040 .024 .065 -.044 .023 .035 y|o .040 .024 .065 .044 .023 .035 y'],
  ['zurafa','Ahşap zürafa','o .072 .058 .10 0 .126 0 y|b .042 .215 .047 0 .237 .054 y -.14|o .051 .047 .071 0 .36 .088 y|b .022 .14 .022 -.044 .072 .06 w|b .022 .14 .022 .044 .072 -.06 w'],
  ['salyangoz','Seramik salyangoz','o .14 .036 .05 0 .047 0 p|o .083 .077 .052 -.026 .122 0 l|r .035 .009 -.026 .123 .052 c|o .043 .053 .042 .105 .075 0 p|b .009 .059 .009 .107 .127 -.018 p -.19'],
  ['balina','Masa balinası','o .15 .075 .071 0 .081 0 l|o .10 .033 .064 .023 .04 .012 c|o .069 .019 .05 -.135 .09 -.042 l|o .069 .019 .05 -.145 .09 .042 l|o .012 .012 .012 .093 .094 .057 d'],
  ['ejderha','Minik peluş ejderha','o .102 .10 .084 0 .111 0 g|o .092 .074 .088 0 .234 .043 g|o .046 .036 .057 0 .216 .109 y|o .045 .075 .021 -.082 .142 -.036 l|o .045 .075 .021 .082 .142 -.036 l|o .043 .043 .11 0 .063 -.106 g'],
  ['gong','Masa gongu','b .30 .026 .09 0 .014 0 w|b .023 .27 .026 -.133 .142 0 d|b .023 .27 .026 .133 .142 0 d|b .29 .023 .026 0 .274 0 d|o .105 .105 .019 0 .153 0 y'],
  ['marakas','Marakas çifti','o .061 .056 .069 -.066 .073 0 p|o .061 .056 .069 .064 .071 .028 g|b .027 .036 .16 -.074 .045 -.09 w|b .027 .036 .16 .075 .045 -.06 w'],
  ['minik-org','Masa klavyesi','b .43 .05 .17 0 .027 0 w|b .365 .021 .105 0 .060 -.016 c|b .026 .018 .061 -.109 .079 -.036 d|b .026 .018 .061 0 .079 -.036 d|b .026 .018 .061 .112 .079 -.036 d'],
  ['ahsap-flut','Ahşap flüt','b .34 .029 .035 0 .019 0 w|o .014 .008 .014 -.09 .037 0 d|o .014 .008 .014 0 .037 0 d|o .014 .008 .014 .09 .037 0 d|b .03 .013 .04 -.153 .028 0 y'],
  ['gramofon','Küçük gramofon','b .24 .12 .22 0 .062 0 w|c .088 .088 .009 0 .126 0 d|b .028 .12 .031 .071 .18 -.064 y|c .11 .038 .098 .071 .269 -.024 y'],
  ['bej-canta','Kanvas omuz çantası','b .29 .21 .082 0 .107 0 c|b .27 .107 .022 0 .154 .049 w|r .097 .014 0 .228 0 w|b .032 .035 .016 0 .134 .068 y'],
  ['deri-bavul','Deri bavul','b .36 .28 .13 0 .142 0 w|b .028 .275 .135 -.106 .14 0 d|b .028 .275 .135 .106 .14 0 d|r .052 .012 0 .288 0 d'],
  ['sirt-cantasi','Yumuşak sırt çantası','b .235 .29 .133 0 .149 0 g|b .19 .123 .049 0 .091 .082 c|r .052 .011 0 .279 0 d|b .029 .22 .026 -.081 .145 -.084 g|b .029 .22 .026 .081 .145 -.084 g'],
  ['katli-semsiye','Askılı katlı şemsiye','b .042 .29 .044 0 .159 0 l|b .059 .15 .059 0 .148 0 p|r .033 .009 0 .326 0 w|b .021 .069 .019 0 .042 0 d'],
  ['sapka-standi','Şapka standı','c .117 .131 .035 0 .019 0 w|c .026 .032 .37 0 .203 0 w|c .16 .17 .027 0 .404 0 y|o .094 .066 .09 0 .447 0 y'],
  ['anahtar-kasesi','Yaprak anahtarlık tepsisi','o .151 .024 .079 0 .026 0 g|b .145 .011 .015 .006 .048 0 c|b .104 .013 .018 .033 .059 .015 y .14|r .029 .009 -.03 .059 .008 y'],
  ['kurdele-kutusu','Kurdeleli hediye kutusu','b .211 .16 .19 0 .081 0 p|b .218 .037 .194 0 .173 0 c|b .056 .20 .194 0 .104 0 l|o .049 .021 .033 -.041 .207 0 l|o .049 .021 .033 .041 .207 0 l'],
  ['cam-kubbe','Cam vitrin kubbesi','c .109 .112 .03 0 .015 0 w|r .09 .012 0 .093 0 c|o .038 .047 .038 0 .095 0 p|o .074 .041 .073 0 .151 0 l'],
  ['mum-sofasi','Üç kollu şamdan','c .092 .113 .041 0 .021 0 y|c .022 .031 .19 0 .121 0 y|b .228 .019 .024 0 .183 0 y|c .018 .023 .08 -.102 .23 0 c|c .018 .023 .08 .102 .23 0 c|c .020 .023 .09 0 .262 0 p'],
  ['kutu-oyunu','Masa oyunu kutusu','b .31 .065 .25 0 .035 0 g|b .23 .008 .17 0 .073 0 c|o .035 .009 .035 -.068 .08 .03 p|o .035 .009 .035 .055 .08 -.038 l'],
  ['kubik-saat','Çevirmeli masa saati','b .248 .122 .082 0 .067 0 w|b .208 .084 .014 0 .073 .048 d|b .012 .072 .008 0 .073 .058 c|b .043 .014 .01 -.052 .079 .059 y|b .043 .014 .01 .052 .067 .059 y'],
  ['mektup-kutusu','Mektup arşiv kutusu','b .20 .19 .262 0 .098 0 l|b .21 .035 .27 0 .203 0 c|b .105 .029 .011 0 .13 .135 w'],
  ['posta-terazisi','Cep terazisi','b .158 .093 .14 0 .05 0 p|o .038 .035 .009 0 .062 .075 c|c .077 .059 .03 0 .115 0 d|c .098 .095 .014 0 .137 0 w'],
  ['mektup-tutucu','Mektup tutucu','b .23 .024 .14 0 .013 0 w|r .073 .012 0 .077 -.046 y|r .067 .012 0 .070 .035 y|b .15 .096 .01 0 .081 -.014 c'],
  ['takvim','Üçgen masa takvimi','b .22 .016 .14 0 .009 0 w|b .202 .16 .024 0 .091 .042 c|b .202 .16 .024 0 .091 -.042 g|b .19 .031 .031 0 .177 0 p|b .135 .014 .009 0 .093 .057 d'],
  ['sulama-kabi','Uzun ağızlı sulama kabı','c .12 .09 .13 0 .068 0 g|b .14 .035 .034 .145 .11 0 g -.37|r .055 .011 -.105 .114 0 g|c .045 .044 .013 0 .142 0 c'],
  ['bahce-makasi','Bahçe makası','b .17 .013 .034 -.028 .025 -.026 d .18|b .16 .013 .034 .015 .025 .022 d -.29|r .033 .010 -.083 .028 -.048 g|r .032 .010 -.068 .029 .056 p'],
  ['fide-tabagi','Dört fideli saksı tepsisi','b .275 .036 .23 0 .02 0 w|c .052 .037 .052 -.063 .064 -.049 p|c .052 .037 .052 .063 .064 -.049 l|c .052 .037 .052 -.063 .064 .049 y|c .052 .037 .052 .063 .064 .049 c|o .044 .039 .04 .054 .123 .049 g'],
  ['kumlu-teraryum','Altıgen teraryum','c .117 .114 .049 0 .029 0 w|o .069 .048 .067 0 .082 0 g|o .043 .068 .042 -.05 .111 .013 g|r .123 .011 0 .117 0 y|r .074 .009 0 .204 0 y'],
  ['bonsai','Eğimli bonsai','b .258 .074 .139 0 .039 0 w|b .05 .25 .046 -.018 .186 0 w .35|o .13 .051 .076 .074 .305 0 g|o .101 .046 .083 -.078 .248 .014 g|o .066 .032 .057 .009 .355 .018 g'],
  ['kolonya','Süs kolonya şişesi','b .094 .16 .069 0 .083 0 l|c .023 .029 .031 0 .177 0 w|c .032 .029 .03 0 .209 0 y|b .077 .070 .008 0 .091 .038 c'],
  ['pudra','Kapaklı pudra kutusu','c .093 .098 .043 0 .023 0 p|c .097 .097 .024 0 .056 0 y|o .055 .006 .055 0 .073 0 c'],
  ['tırnak-seti','Oje seti','b .057 .070 .055 -.067 .037 0 p|b .057 .070 .055 0 .037 0 l|b .057 .070 .055 .067 .037 0 g|c .016 .017 .065 -.067 .104 0 d|c .016 .017 .065 0 .104 0 d|c .016 .017 .065 .067 .104 0 d'],
  ['yuzuk-standi','Kedi kulaklı takılık','o .10 .025 .091 0 .022 0 p|o .042 .063 .036 0 .089 0 c|b .025 .055 .023 -.022 .149 0 c .28|b .025 .055 .023 .022 .149 0 c -.28|r .024 .009 0 .083 .041 y'],
  ['el-ayna','Saplı el aynası','o .087 .018 .12 0 .024 .021 p|o .071 .008 .101 0 .045 .021 l|b .038 .024 .123 0 .023 -.145 p'],
  ['duvar-gunes','Güneş duvar süsü','o .152 .152 .019 0 .25 .038 y|r .183 .013 0 .25 .047 w|b .027 .089 .033 0 .466 .05 y|b .027 .089 .033 0 .035 .05 y|b .083 .028 .033 .22 .25 .05 y|b .083 .028 .033 -.22 .25 .05 y'],
  ['duvar-evler','Renkli evler panosu','b .59 .35 .041 0 .175 .023 w|b .14 .188 .024 -.173 .15 .052 p|b .13 .219 .024 -.004 .158 .052 g|b .14 .158 .024 .172 .143 .052 l|b .036 .073 .012 .171 .112 .071 c'],
  ['duvar-bulut','Bulut duvar çerçevesi','o .143 .098 .024 -.115 .18 .04 c|o .152 .151 .025 .007 .205 .04 c|o .132 .092 .025 .135 .168 .04 c|o .023 .038 .018 .159 .045 .05 l'],
  ['duvar-dokuma','Püsküllü duvar süsü','b .48 .025 .038 0 .49 .04 w|b .347 .28 .026 0 .315 .043 c|b .29 .037 .017 0 .31 .067 g|b .258 .032 .018 0 .25 .065 p|b .026 .136 .021 -.111 .151 .049 w|b .026 .16 .021 0 .147 .049 w|b .026 .136 .021 .111 .151 .049 w'],
  ['duvar-posta','Duvar posta rafı','b .43 .23 .032 0 .117 .021 w|b .434 .082 .025 0 .067 .143 g|b .435 .039 .15 0 .025 .08 w|b .208 .118 .018 .032 .154 .105 c'],
  ['kedi-tunel','Kedi oyun tüneli','r .18 .048 0 .222 -.18 p|r .18 .035 0 .222 .18 l|b .37 .047 .47 0 .049 0 p|b .061 .26 .37 -.15 .175 0 p|b .061 .26 .37 .15 .175 0 p'],
  ['kedi-tirmalama','Sisal tırmalama direği','b .45 .063 .36 0 .034 0 w|c .071 .073 .535 0 .297 0 y|c .084 .088 .028 0 .568 0 w|r .073 .009 0 .215 0 c|r .074 .009 0 .335 0 c|r .074 .009 0 .45 0 c'],
  ['kedi-sepet','Kedi sepet yatağı','c .29 .244 .113 0 .056 0 w|c .265 .253 .039 0 .127 0 p|r .275 .024 0 .149 0 w'],
  ['kedi-olta','Tüylü kedi oltası','b .02 .46 .022 0 .235 0 w .48|b .008 .132 .009 -.101 .347 0 d|o .043 .071 .023 -.108 .262 0 l|o .035 .053 .016 -.139 .269 0 p'],
  ['kedi-baligi','Peluş kedi balığı','o .129 .036 .063 0 .043 0 l|o .052 .018 .031 -.105 .029 -.043 l|o .052 .018 .031 -.105 .029 .043 l|o .014 .013 .011 .082 .068 .025 d'],
  ['kus-evi','Ahşap kuş evi','b .23 .24 .19 0 .124 0 w|b .175 .034 .216 -.068 .268 0 g .45|b .175 .034 .216 .069 .268 0 g -.45|o .05 .05 .013 0 .164 .102 d|b .024 .022 .084 0 .084 .133 w'],
  ['mini-ev','Seramik minyatür ev','b .18 .17 .143 0 .088 0 c|b .122 .029 .159 -.041 .185 0 p .62|b .122 .029 .159 .044 .185 0 p -.58|b .042 .087 .012 -.041 .053 .079 l'],
  ['yel-degirmeni','Masa yel değirmeni','c .062 .096 .21 0 .111 0 w|o .066 .047 .066 0 .233 0 p|b .024 .21 .02 0 .25 .077 c .57|b .024 .21 .02 0 .25 .082 c -1.0|o .025 .025 .015 0 .25 .097 y'],
  ['deniz-feneri','Deniz feneri maketi','c .05 .078 .28 0 .143 0 c|c .063 .061 .047 0 .244 0 p|c .069 .061 .049 0 .308 0 y|c .024 .072 .055 0 .359 0 d|c .091 .100 .031 0 .016 0 w'],
  ['model-tekne','Yelkenli tekne maketi','o .153 .052 .048 0 .055 0 w|b .014 .248 .015 0 .172 0 d|b .124 .128 .014 .045 .18 0 c -.40|b .079 .101 .013 -.048 .156 0 l .31'],
  ['cilekli-pasta','Çilekli kat pasta','c .167 .161 .024 0 .012 0 c|c .132 .132 .137 0 .092 0 c|c .135 .135 .018 0 .086 0 p|c .136 .136 .027 0 .161 0 p|o .028 .028 .027 .071 .204 .028 r|o .028 .028 .027 -.054 .206 .048 r|o .028 .029 .026 -.010 .207 -.068 r|o .04 .022 .04 .016 .188 .013 c'],
  ['limonlu-cheesecake','Limonlu cheesecake','c .153 .148 .023 0 .012 0 c|c .129 .128 .038 0 .038 0 w|c .128 .128 .074 0 .093 0 c|c .131 .131 .016 0 .138 0 y|o .039 .010 .039 .047 .158 .028 y|o .024 .015 .012 .008 .156 -.024 g'],
  ['kedili-kurabiye','Kedi kurabiyesi tabağı','o .168 .021 .106 0 .026 0 c|o .061 .013 .051 -.069 .054 .027 w|o .061 .013 .051 .068 .055 -.024 w|o .021 .013 .021 -.103 .055 -.009 w|o .021 .013 .021 -.037 .055 -.009 w|o .021 .013 .021 .037 .055 -.064 w|o .021 .013 .021 .098 .055 -.064 w|o .011 .007 .010 -.086 .070 .024 r|o .011 .007 .010 -.051 .070 .024 r'],
  ['lavanta-cupcake','Lavantalı cupcake','c .060 .042 .068 0 .035 0 l|o .065 .044 .063 0 .083 0 c|o .047 .036 .046 0 .127 0 l|o .029 .028 .029 0 .153 0 p|o .014 .011 .014 0 .183 0 r'],
  ['kakaolu-tiramisu','Kakaolu tiramisu','b .195 .026 .155 0 .014 0 c|b .146 .045 .117 0 .045 0 w|b .147 .024 .118 0 .079 0 c|b .149 .035 .121 0 .106 0 w|b .151 .025 .124 0 .137 0 c|b .155 .012 .128 0 .152 0 d'],
  ['pembe-donut','Pembe şekerli donut','c .135 .130 .022 0 .012 0 c|r .077 .033 0 .071 0 w 0 1.57|r .077 .027 0 .086 0 p 0 1.57|o .012 .008 .007 .055 .112 .056 y|o .010 .007 .009 -.067 .111 .026 c|o .012 .008 .007 -.026 .114 -.075 l'],
  ['dondurma-kulahi','Külahlı çilekli dondurma','c .052 .062 .023 0 .012 0 w|c .044 .019 .096 0 .071 0 y|o .058 .054 .054 0 .144 0 p|o .036 .033 .036 -.013 .198 .007 c|o .013 .013 .014 -.013 .234 .007 r'],
  ['elma-sekeri','Elma şekeri ikilisi','b .205 .024 .132 0 .014 0 c|o .054 .056 .050 -.047 .075 .022 r|o .051 .056 .05 .054 .074 -.024 r|b .010 .087 .010 -.047 .133 .022 w .14|b .010 .085 .010 .053 .135 -.025 w -.12'],
  ['bal-petek','Bal peteği tabağı','o .136 .018 .103 0 .024 0 c|b .073 .026 .078 -.048 .047 .014 y|b .075 .029 .071 .035 .048 -.020 y|c .019 .024 .05 .099 .047 .026 w|b .068 .012 .014 .105 .064 .026 w'],
  ['cilek-sutu','Pipetli çilek sütü','c .055 .046 .121 0 .061 0 p|c .058 .058 .013 0 .126 0 c|b .009 .111 .010 .016 .155 .005 p -.24|o .019 .023 .011 0 .067 .052 r|o .014 .007 .007 0 .092 .051 g'],
  ['pankek','Yaban mersinli pankek','c .144 .139 .024 0 .013 0 c|c .104 .101 .018 0 .033 0 w|c .104 .102 .018 0 .053 0 y|c .104 .102 .018 0 .073 0 w|c .107 .107 .017 0 .092 0 y|b .036 .011 .031 .018 .108 .004 c|o .016 .016 .016 -.044 .114 .014 l|o .015 .015 .015 -.056 .119 -.015 l|o .014 .014 .014 -.025 .111 -.037 l'],
  ['kase-marshmallow','Marshmallow kâsesi','c .106 .074 .061 0 .031 0 l|c .105 .105 .015 0 .066 0 p|b .041 .033 .037 -.054 .086 .023 c .16|b .038 .041 .035 .015 .094 .047 p -.22|b .037 .035 .036 .052 .088 -.025 c|b .038 .039 .040 -.019 .092 -.034 l'],
  ['pelus-ari','Minik peluş arı','o .103 .076 .074 0 .087 0 y|o .049 .064 .070 -.032 .09 .010 d|o .049 .060 .060 .029 .092 .002 d|o .055 .049 .044 0 .100 .071 y|o .043 .051 .020 -.047 .156 -.020 c|o .043 .051 .020 .047 .156 -.020 c|o .01 .011 .01 -.021 .114 .105 d|o .01 .011 .01 .021 .114 .105 d'],
  ['pelus-kurba','Peluş kurbağa','o .104 .076 .083 0 .073 0 g|o .108 .061 .071 0 .134 .026 g|o .039 .041 .033 -.056 .188 .051 g|o .039 .041 .033 .056 .188 .051 g|o .013 .016 .010 -.054 .195 .077 d|o .013 .016 .010 .054 .195 .077 d|o .045 .023 .040 -.073 .029 .067 y|o .045 .023 .040 .073 .029 .067 y'],
  ['pelus-ayi-ekmek','Tost ayıcığı peluşu','b .181 .144 .074 0 .08 0 w|b .145 .111 .013 0 .081 .042 c|o .042 .037 .024 -.062 .15 .016 w|o .042 .037 .024 .062 .15 .016 w|o .010 .011 .008 -.027 .091 .052 d|o .010 .011 .008 .027 .091 .052 d|o .019 .012 .008 0 .066 .055 p'],
  ['fiyonk-minder','Fiyonk minder','o .106 .049 .088 -.075 .057 0 p|o .106 .049 .088 .075 .057 0 p|b .073 .088 .099 0 .054 0 l'],
  ['bulut-gece-lamba','Uyuyan bulut lambası','b .246 .033 .085 0 .019 0 w|o .065 .057 .040 -.074 .106 0 y|o .078 .073 .044 .010 .131 0 y|o .062 .051 .041 .082 .098 0 y|b .023 .007 .006 -.036 .112 .041 d|b .023 .007 .006 .040 .112 .043 d'],
  ['ay-tavsan-lamba','Ay tavşanı gece lambası','c .098 .108 .029 0 .014 0 w|o .093 .103 .050 0 .149 0 y|o .029 .049 .026 -.041 .258 0 y|o .026 .056 .024 .035 .265 0 y|o .011 .010 .008 -.028 .166 .046 d|o .011 .010 .008 .028 .166 .046 d'],
  ['kedi-pati-tabak','Kedi patisi tepsisi','o .112 .020 .096 0 .024 -.008 p|o .043 .014 .038 -.077 .035 .055 p|o .043 .014 .037 -.026 .035 .092 p|o .043 .014 .037 .026 .035 .092 p|o .043 .014 .038 .077 .035 .055 p|o .069 .008 .055 0 .048 -.010 c'],
  ['kedi-patik','Kedi patikli terlikler','o .049 .021 .114 -.059 .024 0 l|o .049 .021 .114 .059 .024 0 l|o .046 .04 .055 -.059 .049 .053 p|o .046 .04 .055 .059 .049 .053 p|o .014 .018 .013 -.081 .084 .074 c|o .014 .018 .013 .081 .084 .074 c'],
  ['kaktus-pelerin','Fiyonklu mini kaktüs','c .061 .048 .083 0 .044 0 p|o .045 .063 .044 0 .146 0 g|o .029 .037 .030 .043 .144 0 g|o .021 .016 .013 -.018 .194 .023 r|o .021 .016 .013 .017 .194 .023 r|o .010 .011 .012 0 .193 .032 y'],
  ['duvar-kalp-kurdele','Kurdeleli kalp süsü','o .086 .079 .020 -.052 .238 .039 p|o .086 .079 .020 .052 .238 .039 p|o .089 .093 .020 0 .178 .039 p|b .019 .166 .019 -.029 .107 .064 l .37|b .019 .145 .019 .034 .115 .064 l -.37'],
  ['balon-saksisi','Minik balon demeti','c .064 .071 .083 0 .042 0 w|b .008 .237 .008 -.047 .155 0 c .15|b .008 .262 .008 .050 .173 0 c -.19|b .009 .290 .009 0 .181 .018 c|o .063 .072 .058 -.068 .311 0 p|o .06 .067 .055 .074 .324 0 l|o .056 .070 .054 0 .373 .026 y'],
  ['yildiz-mobil','Sallanan yıldız süsü','b .28 .024 .037 0 .385 .043 w|b .009 .160 .010 -.088 .295 .045 c|b .009 .230 .010 .073 .254 .045 c|o .041 .062 .014 -.088 .211 .05 y|o .054 .018 .014 -.088 .211 .052 y|o .041 .062 .014 .073 .127 .05 y|o .054 .018 .014 .073 .127 .052 y'],
  ['okuma-bank','Yastıklı okuma bankı','b 1.15 .11 .43 0 .44 0 w|b 1.08 .091 .39 0 .529 0 g|b .062 .39 .34 -.48 .20 0 w|b .062 .39 .34 .48 .20 0 w|o .176 .14 .061 -.37 .641 -.135 p|o .161 .12 .052 .28 .623 -.132 c'],
  ['piknik-hasiri','Piknik hasırı','b 1.34 .024 .92 0 .012 0 w|b 1.30 .012 .86 0 .025 0 c|b 1.25 .008 .046 0 .034 -.36 p|b 1.25 .008 .046 0 .034 .36 p|b .036 .008 .70 -.57 .034 0 g|b .036 .008 .70 .57 .034 0 g'],
  ['yaprak-hali','Büyük yaprak halı','o .37 .014 .70 0 .016 0 g|o .28 .010 .53 -.052 .031 -.09 g|b .025 .009 1.09 .024 .036 0 c|b .21 .007 .021 -.075 .037 -.22 c .15|b .21 .007 .021 .111 .037 .045 c -.13|b .20 .007 .021 -.065 .037 .24 c .13'],
  ['kedi-sepet-dekor','Peluşlu saklama kutusu','b .34 .14 .24 0 .073 0 w|b .317 .043 .219 0 .147 0 p|o .082 .088 .065 .05 .21 0 c|o .039 .059 .031 .009 .292 .008 c|o .039 .059 .031 .091 .292 .008 c|o .013 .013 .009 .03 .224 .059 d|o .013 .013 .009 .07 .224 .059 d'],
  ['dikiş-sepeti','Kumaş rulosu sepeti','b .39 .12 .24 0 .063 0 w|c .059 .059 .22 -.093 .135 .037 p 0 1.57|c .052 .052 .23 .001 .146 .022 l 0 1.57|c .056 .056 .215 .098 .128 -.015 g 0 1.57|r .053 .012 .175 .115 .002 w'],
  ['bahar-perde','Çiçekli keten perde','b .82 .042 .050 0 1.30 .060 w|b .103 1.24 .058 -.29 .643 .105 c|b .111 1.22 .064 -.194 .641 .096 c|b .099 1.16 .076 -.102 .615 .106 p|b .106 1.24 .061 .291 .645 .106 c|b .108 1.20 .064 .194 .633 .097 c|b .10 1.17 .078 .100 .622 .104 p'],
  ['duvar-hatiralar','Hatıra fotoğrafları panosu','b .67 .45 .035 0 .227 .023 w|b .619 .40 .015 0 .227 .043 c|b .14 .15 .009 -.17 .275 .055 l .12|b .154 .127 .009 .022 .171 .057 p -.13|b .117 .151 .009 .194 .281 .055 g .10|b .04 .017 .016 -.177 .346 .066 y|b .04 .017 .016 .195 .348 .066 y'],
  ['duvar-botanika','Kurutulmuş çiçek üçlemesi','b .21 .31 .033 -.242 .157 .019 w|b .21 .36 .034 0 .183 .019 w|b .21 .28 .033 .242 .145 .019 w|b .176 .27 .010 -.242 .157 .041 c|b .176 .32 .010 0 .183 .041 c|b .176 .24 .010 .242 .145 .041 c|o .041 .073 .010 -.242 .159 .052 p|o .045 .089 .010 0 .188 .052 g|o .039 .052 .010 .242 .142 .052 y'],
  ['duvar-iki-kanca','Anahtar askısı ve rafı','b .40 .19 .036 0 .098 .022 w|b .42 .042 .14 0 .041 .087 g|r .032 .011 -.099 .094 .082 y|r .032 .011 .101 .094 .082 y|b .105 .023 .017 -.099 .065 .092 y .35'],
  ['pirinc-mantar','Pirinç mantar masa lambası','c .094 .115 .036 0 .019 0 w|c .034 .041 .16 0 .105 0 w|o .15 .066 .15 0 .217 0 w|o .115 .028 .115 0 .179 0 y'],
  ['kagit-ay','Hilal kâğıt lamba','c .079 .097 .029 0 .015 0 p|r .101 .025 0 .155 .002 y -.33|o .052 .058 .031 .075 .213 .039 c|o .029 .033 .029 -.078 .074 .009 y'],
  ['bahar-sukulent','Üç sukulentli pencere tepsisi','b .37 .029 .15 0 .017 0 w|c .052 .035 .069 -.11 .074 0 p|c .053 .036 .071 0 .075 0 c|c .051 .034 .069 .11 .074 0 l|o .046 .044 .038 -.11 .133 0 g|o .040 .061 .038 0 .142 0 g|o .044 .041 .039 .11 .132 0 g'],
  ['kir-cicegi-vazosu','Kır çiçekli sürahi','c .062 .089 .17 0 .086 0 w|r .045 .010 .076 .111 0 w|b .014 .16 .013 -.046 .205 .019 g .30|b .012 .19 .012 .036 .222 -.019 g -.22|o .042 .043 .034 -.059 .295 .021 p|o .039 .039 .034 .048 .32 -.018 c|o .029 .029 .028 .003 .264 .041 y'],
  ['orkide-saksi','Pembe orkide saksısı','c .071 .058 .096 0 .049 0 l|b .012 .273 .013 -.023 .176 0 g .14|b .012 .23 .012 .025 .152 -.010 g -.12|o .043 .026 .013 -.054 .289 .019 p|o .040 .031 .012 .048 .266 .013 p|o .026 .018 .013 .018 .223 .021 p|o .012 .016 .009 -.053 .290 .031 c'],
  ['kitap-anahtar','Ayraçlı açık günlük','b .278 .024 .22 0 .013 0 g|b .122 .023 .197 -.063 .036 0 c -.13|b .122 .023 .197 .063 .036 0 c .13|b .019 .008 .222 .012 .040 .016 p|b .085 .004 .012 -.066 .049 .023 w|b .084 .004 .012 .068 .049 .047 w'],
  ['mektup-zarf-seti','Mühürlü mektup ve zarf','b .187 .017 .13 0 .01 0 w|b .186 .015 .129 .035 .028 -.016 c -.09|o .035 .009 .026 .057 .040 .008 r|b .067 .006 .036 -.016 .039 -.024 p'],
  ['mozaik-kase','Mozaik seramik kâse','c .113 .073 .061 0 .031 0 p|c .105 .105 .012 0 .063 0 c|o .023 .008 .016 -.055 .073 .016 g|o .024 .008 .016 .053 .073 -.013 y|o .019 .007 .014 -.009 .073 -.055 l|o .022 .007 .017 .009 .072 .052 r'],
  ['porselen-kavanoz','Mavi desenli porselen testisi','c .075 .080 .142 0 .072 0 c|c .044 .071 .061 0 .169 0 c|c .045 .045 .024 0 .199 0 l|r .047 .010 .073 .119 0 l|o .017 .022 .008 -.036 .087 .067 l|o .017 .022 .008 .036 .105 .067 l'],
  ['cay-kutusu','Bölmeli ahşap çay kutusu','b .29 .059 .20 0 .031 0 w|b .286 .018 .192 0 .108 -.075 w .14|b .268 .013 .174 0 .063 0 c|b .071 .022 .070 -.081 .075 0 g|b .071 .022 .070 0 .075 0 p|b .071 .022 .070 .081 .075 0 y'],
  ['pelus-kunduz','Atkılı peluş kunduz','o .107 .099 .086 0 .104 0 w|o .083 .072 .069 0 .231 .034 w|o .06 .04 .046 0 .207 .092 c|o .031 .032 .029 -.056 .285 .030 w|o .031 .032 .029 .056 .285 .030 w|b .135 .027 .137 0 .162 0 g|o .052 .023 .102 0 .052 -.116 d|b .042 .043 .013 0 .19 .124 c'],
  ['pelus-kizil-panda','Atkılı kızıl panda peluşu','o .104 .096 .081 0 .107 0 r|o .095 .071 .074 0 .233 .031 w|o .042 .043 .033 -.057 .287 .011 w|o .042 .043 .033 .057 .287 .011 w|o .057 .039 .043 0 .222 .091 c|b .131 .028 .126 0 .155 .022 l|o .063 .043 .14 .079 .079 -.095 r|o .038 .040 .038 .10 .085 -.172 y'],
  ['cam-baloncuk','Cam baloncuk heykeli','c .085 .090 .033 0 .017 0 w|o .055 .057 .050 -.034 .085 0 l|o .058 .057 .050 .042 .128 -.009 p|o .053 .054 .050 -.015 .179 0 g|o .030 .031 .028 .029 .228 .015 y'],
  ['oyuncak-tren','Ahşap oyuncak tren','b .243 .079 .10 0 .071 0 g|b .089 .091 .083 -.054 .143 0 p|o .060 .051 .048 .069 .122 0 y|c .019 .027 .066 .073 .188 0 w|o .038 .038 .019 -.062 .042 .062 d|o .038 .038 .019 .075 .042 .062 d|o .038 .038 .019 -.062 .042 -.062 d|o .038 .038 .019 .075 .042 -.062 d'],
  ['pervaz-kedisi','Pervazda uyuyan kedi figürü','o .143 .048 .078 0 .050 0 c|o .064 .051 .059 .103 .069 .032 w|o .021 .026 .019 .076 .102 .037 w|o .021 .026 .019 .132 .101 .025 w|o .074 .029 .044 -.103 .053 .041 w|b .02 .006 .009 .125 .075 .084 d'],
  ['ay-tavsani-pelus','Ay Tavşanı peluşu','o .109 .10 .079 0 .104 0 u|o .095 .071 .073 0 .232 .021 u|o .034 .099 .028 -.054 .337 .017 u .30|o .030 .069 .024 .070 .309 .008 u -.59|o .019 .071 .01 -.068 .344 .038 p .30|o .056 .040 .026 0 .215 .084 l|o .012 .012 .009 -.033 .239 .087 c|o .012 .012 .009 .033 .239 .087 c|o .044 .029 .043 -.068 .034 .063 p|o .044 .029 .043 .068 .034 .063 p'],
  ['ay-tavsani-lamba','Ay Tavşanı hilal lambası','c .099 .114 .033 0 .018 0 u|r .122 .025 0 .172 .014 y .72|o .045 .040 .038 .062 .112 .041 u|o .025 .027 .025 .073 .162 .05 l|o .011 .039 .012 .066 .197 .047 p .23'],
  ['ay-tavsani-hali','Ay Tavşanı gece halısı','o .56 .016 .46 0 .016 0 u|o .51 .006 .41 0 .032 0 l|o .21 .008 .18 -.056 .042 .005 y|o .18 .011 .15 .037 .045 -.032 l|o .031 .007 .032 -.29 .04 -.19 c|o .024 .007 .027 .28 .04 .18 p'],
  ['ay-tavsani-minder','Ay Tavşanı yıldızlı minderi','b .31 .092 .25 0 .047 0 u|o .102 .012 .072 0 .096 0 l|o .022 .009 .028 -.061 .104 -.029 y|o .024 .008 .021 .043 .105 .026 p|o .015 .008 .017 .081 .104 -.042 y'],
  ['duvar-ay-tavsani','Ay Tavşanı gece panosu','b .44 .39 .043 0 .198 .024 u|b .393 .344 .011 0 .198 .050 l|o .083 .085 .017 -.087 .277 .060 y|o .069 .065 .017 -.05 .294 .070 l|o .069 .061 .013 .062 .152 .062 u|o .023 .064 .013 .026 .229 .066 u .19|o .021 .051 .013 .103 .222 .067 u -.40'],
  ['ay-tavsani-kupa','Ay Tavşanı gece kupası','c .074 .052 .114 0 .059 0 u|c .065 .065 .006 0 .116 0 w|r .035 .009 .074 .064 0 l|o .023 .027 .009 0 .065 .072 y|o .018 .022 .009 .010 .070 .079 u'],
  ['ay-tavsani-kutu','Ay Tavşanı yıldız kutusu','b .229 .121 .17 0 .061 0 u|b .244 .023 .186 0 .124 0 l|o .042 .01 .021 0 .142 0 y|o .021 .011 .042 0 .142 0 y|b .027 .021 .014 0 .083 .094 p'],
  ['ay-tavsani-fener','Ay Tavşanı gece feneri','c .085 .105 .037 0 .02 0 u|c .058 .064 .144 0 .109 0 y|c .088 .067 .038 0 .202 0 u|r .043 .008 0 .228 0 l|b .018 .139 .022 -.062 .118 .022 u|b .018 .139 .022 .062 .118 .022 u'],
];
const handcraftedById = new Map();
const lightModels = new Set(["cicek-gece","kristal-kure","piknik-feneri","mimar-lamba","konik-lamba","mum-sofasi","deniz-feneri","bulut-gece-lamba","ay-tavsan-lamba","pirinc-mantar","kagit-ay","ay-tavsani-lamba","ay-tavsani-fener",
  "lavanta-gece-lambasi","duvar-bal-petegi","tarcin-masa-lambasi"]);
const handcraftedColors = {g:'#9bae94',p:'#d2a2ab',l:'#b2a8c5',y:'#e0bc7f',w:'#b48c6c',c:'#ead9bd',d:'#695956',r:'#bd687d',u:'#554865'};
for (const [slug,name,recipe] of handcraftedModels) {
  const id = 'crafted-' + slug;
  catalog[id] = name;
  handcraftedById.set(id,{slug,parts:recipe.split('|').map(part => part.split(' '))});
  if (slug.startsWith('duvar-') || slug==='sarma-yaprak' || slug==='yildiz-mobil') wallMountHeights[id] = .53;
  if (slug==='bahar-perde') wallMountHeights[id] = 1.32;
  if (['piknik-hasiri','yaprak-hali','ay-tavsani-hali','kilim-yildiz','kedi-pati-paspas'].includes(slug)) floorTextiles.add(id);
}

export const lightingKinds = new Set([
  'ceiling','lamp','reading','blossom','globe','candle','lantern','mushroom',
  'amberCandle','petalCandle','paperLantern','pearlLamp','moonLight','houseLight','tulipLight',
  ...[...lightModels].map(slug => 'crafted-'+slug),
  ...[...collectionModels].filter(([,model]) => ['lamp','candle'].includes(model.type)).map(([id]) => id),
]);
registerImportedModels(catalog, wallMountHeights, floorTextiles, lightingKinds);

// Lycoris radiata: six reflexed tepals and long, arched red filaments.
const lilyPotProfile=[[0,0],[.074,0],[.083,.012],[.089,.06],[.104,.114],[.118,.122],
  [.118,.141],[.102,.145],[.096,.128],[.089,.105],[.072,.023],[0,.023]];
const lilyPot=new THREE.LatheGeometry(lilyPotProfile.map(([x,y])=>new THREE.Vector2(x,y)),48);
const lilyPetalRows=28,lilyPetalCols=8;
const lilyPetalPositions=[],lilyPetalColors=[],lilyPetalIndex=[];
for(let i=0;i<=lilyPetalRows;i++){
  const t=i/lilyPetalRows;
  const width=.0025+.012*Math.sin(Math.PI*t)**.78;
  for(let j=0;j<=lilyPetalCols;j++){
    const cross=j/lilyPetalCols*2-1;
    const r=.153*t+.012*Math.sin(t*Math.PI);
    const arch=.073*Math.sin(Math.PI*t*1.24)-.020*t;
    const ripple=.0095*Math.sin(t*33+cross*.9)*cross**2*Math.sin(Math.PI*t)**.5;
    const curl=.0045*cross**2*Math.sin(t*Math.PI)-.006*cross*t*t;
    lilyPetalPositions.push(cross*width+.017*Math.sin(Math.PI*t)*t,arch+ripple+curl,r);
    const color=new THREE.Color('#781226');
    const midrib=Math.exp(-cross*cross*22);
    color.lerp(new THREE.Color('#e2183c'),.44+.34*Math.sin(t*Math.PI)+.18*midrib);
    color.lerp(new THREE.Color('#ff818b'),Math.abs(cross)**7*(.18+.10*Math.sin(t*28))); 
    lilyPetalColors.push(color.r,color.g,color.b);
    const a=i*(lilyPetalCols+1)+j;
    if(i<lilyPetalRows&&j<lilyPetalCols)lilyPetalIndex.push(a,a+lilyPetalCols+1,a+1,a+1,a+lilyPetalCols+1,a+lilyPetalCols+2);
  }
}
const petal=new THREE.BufferGeometry();
petal.setAttribute('position',new THREE.Float32BufferAttribute(lilyPetalPositions,3));
petal.setAttribute('color',new THREE.Float32BufferAttribute(lilyPetalColors,3));
petal.setIndex(lilyPetalIndex);petal.computeVertexNormals();
const petalMaterial=new THREE.MeshPhysicalMaterial({vertexColors:true,side:THREE.DoubleSide,color:'#fff7f7',
  roughness:.55,clearcoat:.27,clearcoatRoughness:.53,emissive:'#5b0016',emissiveIntensity:.14});
const stemMaterial=new THREE.MeshStandardMaterial({color:'#42614b',roughness:.82});
const antherMaterial=new THREE.MeshStandardMaterial({color:'#fbc195',emissive:'#fbc195',emissiveIntensity:.08});
const filamentMaterial=new THREE.MeshStandardMaterial({color:'#e14462',emissive:'#e14462',emissiveIntensity:.09});
const potRim=new THREE.TorusGeometry(.108,.008,8,40);
const lilyStyles={
  redSpiderLily:{},
  lilyMini:{tone:'#b37b9c',width:.79,stemScale:.67,count:2,size:.76},
  lilyBowl:{tone:'#614377',width:1.85,vaseHeight:.6,spread:1.9,stemScale:.62,count:5},
  lilyGarden:{tone:'#342b42',width:1.55,vaseHeight:1.52,spread:1.44,stemScale:1.23,count:6,size:1.22},
  lilyTallVase:{tone:'#9b729f',profile:[[0,0],[.064,0],[.094,.025],[.098,.084],[.060,.16],[.050,.22],[.057,.25],[.050,.25],[.043,.22],[.049,.16],[.087,.080],[0,.022]],base:.237,stemScale:1.03,count:4,glass:true},
  lilyMilkVase:{tone:'#d696ae',profile:[[0,0],[.074,0],[.112,.055],[.115,.104],[.089,.164],[.070,.182],[.078,.204],[.071,.207],[.060,.177],[.080,.161],[.103,.09],[0,.025]],base:.19,stemScale:.79,count:5},
  lilyGift:{tone:'#e5adc3',base:.05,spread:1.38,count:6,wrap:true},
  lilyPaper:{tone:'#c7a1d5',base:.04,spread:1.65,count:5,wrap:true,layFlat:true},
  lilyAccent:{tone:'#544d79',width:.55,vaseHeight:1.38,stemScale:1.25,count:1,size:.92},
};
function makeLilyPot(style){
  const {tone='#422a47',width=1,vaseHeight=1,base=.119*vaseHeight,
    spread=1,stemScale=1,count=3,size=1,profile,wrap,layFlat,glass}=style;
  const group=new THREE.Group();
  if(wrap){
    const paper=new THREE.MeshPhysicalMaterial({color:tone,side:THREE.DoubleSide,roughness:.88});
    const lining=new THREE.MeshStandardMaterial({color:'#f5e1eb',side:THREE.DoubleSide,roughness:.94});
    for(const [angle,height,material] of [[.20,.249,paper],[-.35,.205,lining]]){
      const paperCone=new THREE.Mesh(new THREE.CylinderGeometry(height*.46,.024,height,8,1,true,angle,Math.PI*1.64),material);
      paperCone.userData.lilyColorSurface=material===paper;
      paperCone.position.y=height/2;paperCone.rotation.set(.075,angle,.045);group.add(paperCone);
    }
    const bandMaterial=new THREE.MeshStandardMaterial({color:'#8b3157',roughness:.51});
    const band=new THREE.Mesh(new THREE.TorusGeometry(.040,.008,7,24),bandMaterial);
    band.rotation.x=Math.PI/2;band.position.y=.069;group.add(band);
    for(const side of [-1,1]){
      const bow=new THREE.Mesh(new THREE.SphereGeometry(1,12,7),bandMaterial);
      bow.scale.set(.043,.019,.011);bow.position.set(side*.038,.084,.041);bow.rotation.z=side*.35;group.add(bow);
      const tail=new THREE.Mesh(new THREE.BoxGeometry(.017,.068,.005),bandMaterial);
      tail.position.set(side*.024,.049,.044);tail.rotation.z=side*.24;group.add(tail);
    }
  } else {
    const geometry=profile?new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y)),48):lilyPot;
    const vase=new THREE.Mesh(geometry,new THREE.MeshPhysicalMaterial({color:tone,roughness:glass?.15:.32,
      clearcoat:.56,clearcoatRoughness:.28,metalness:glass?.18:.04,transparent:!!glass,opacity:glass?.78:1}));
    vase.userData.lilyPot=true;
    vase.userData.lilyColorSurface=true;
    vase.scale.set(width,vaseHeight,width);group.add(vase);
    if(!profile){
      const trim=new THREE.MeshStandardMaterial({color:'#b787a0',roughness:.31,metalness:.58});
      const rim=new THREE.Mesh(potRim,trim);
      rim.rotation.x=Math.PI/2;rim.scale.setScalar(width);rim.position.y=.136*vaseHeight;group.add(rim);
      const soil=new THREE.Mesh(new THREE.CylinderGeometry(.097*width,.086*width,.013,24),
        new THREE.MeshStandardMaterial({color:'#322330',roughness:1}));
      soil.position.y=base;group.add(soil);
    }
  }
  const groups=new Map();
  const batch=(geo,mat,matrix)=>{
    const parts=groups.get(mat)??[];
    if(matrix)geo.applyMatrix4(matrix);
    if(!geo.index)geo.setIndex(Array.from({length:geo.getAttribute('position').count},(_,n)=>n));
    for(const k of Object.keys(geo.attributes))if(k!=='position'&&k!=='normal'&&!(mat===petalMaterial&&k==='color'))geo.deleteAttribute(k);
    parts.push(geo);groups.set(mat,parts);
  };
  const stems=[[.009,.52,-.019],[-.085,.38,.024],[.088,.422,.014],[-.052,.469,-.071],[.045,.35,.09],[.066,.49,-.113]].slice(0,count);
  for(const [i,[dx,h,dz]] of stems.entries()){
    const start=new THREE.Vector3(dx*.14,base,dz*.5);
    const top=new THREE.Vector3(dx*spread,base+(h-.119)*stemScale,dz*spread);
    const bend=start.clone().lerp(top,.70);
    bend.x*=.74;
    const stem=new THREE.CatmullRomCurve3([start,bend,top]);
    batch(new THREE.TubeGeometry(stem,10,.005,6,false),stemMaterial);
    for(let j=0;j<6;j++){
      const angle=j*Math.PI/3+i*.37;
      const rotation=new THREE.Matrix4().makeRotationY(angle);
      batch(petal.clone(),petalMaterial,rotation.clone().setPosition(top));
      const filamentLength=.168+.016*Math.sin(i+j*1.7);
      const tip=new THREE.Vector3(.016,.102+.014*Math.cos(j*2.1),filamentLength+.028).applyMatrix4(rotation).add(top);
      const middle=new THREE.Vector3(.005,.079,.086).applyMatrix4(rotation).add(top);
      const wing=new THREE.Vector3(.008,.126,filamentLength*.87).applyMatrix4(rotation).add(top);
      const fil=new THREE.CatmullRomCurve3([top,middle,wing,tip]);
      batch(new THREE.TubeGeometry(fil,19,.0012,5,false),filamentMaterial);
      const anther=new THREE.SphereGeometry(.0043,9,6);
      anther.scale(.46,1.32,.79);anther.translate(tip.x,tip.y,tip.z);
      batch(anther,antherMaterial);
    }
  }
  for(const sign of [-1,1]){
    const points=[],colors=[],indices=[];
    for(let i=0;i<=12;i++){
      const t=i/12,w=.021*Math.sin(t*Math.PI)**.9;
      for(let j=-1;j<=1;j++){
        points.push(sign*(.19*t)+w*j,base+(.253*t-.16*t*t)*stemScale,.04+.079*t+Math.abs(j)*w*.43);
        const color=new THREE.Color(j===0?'#879968':'#345746');
        colors.push(color.r,color.g,color.b);
      }
      if(i<12){const a=i*3;indices.push(a,a+3,a+1,a+1,a+3,a+4,a+1,a+4,a+2,a+2,a+4,a+5);}
    }
    const leaf=new THREE.BufferGeometry();
    leaf.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    leaf.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    leaf.setIndex(indices);leaf.computeVertexNormals();
    const material=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.64});
    const mesh=new THREE.Mesh(leaf,material);group.add(mesh);
  }
  for(const [mat,parts] of groups){
    const geo=mergeGeometries(parts);
    parts.forEach(part=>part.dispose());
    const mesh=new THREE.Mesh(geo,mat);
    mesh.castShadow=mat===petalMaterial;mesh.receiveShadow=true;group.add(mesh);
  }
  const plant=new THREE.Group();
  if(layFlat) group.rotation.x=Math.PI*.47;
  group.scale.setScalar(size);plant.add(group);
  const bounds=new THREE.Box3().setFromObject(plant,true);
  const center=bounds.getCenter(new THREE.Vector3());
  group.position.set(layFlat?-center.x:0,-bounds.min.y,layFlat?-center.z:0);
  return plant;
}
const lilyColors=[
  ['dusty-rose','Toz pembe','#c58f9f'],
  ['lavender','Lavanta','#b6a1d6'],
  ['rose','Pastel pembe','#edb8ce'],
  ['plum','Koyu mor','#674470'],
  ['ink','Gece siyahı','#302633'],
  ['pearl','İnci beyazı','#eae0ee'],
  ['sage','Adaçayı','#8da797'],
  ['blue','Buz mavisi','#a1bfd8'],
];
const lilyColorVariants=new Map();
for(const [kind,defaultName] of [
  ['redSpiderLily','Erik moru'],['lilyMini','Gül kurusu'],['lilyBowl','Menekşe'],
  ['lilyGarden','Koyu erik'],['lilyTallVase','Dumanlı lila'],['lilyMilkVase','Gül pembesi'],
  ['lilyAccent','Gece mavisi'],['lilyGift','Pudra pembesi'],['lilyPaper','Leylak'],
]){
  const label=catalog[kind];
  const variants=[{id:kind,name:defaultName,color:lilyStyles[kind].tone??'#422a47'}];
  itemColorFamily.set(kind,kind);
  for(const [suffix,name,color] of lilyColors){
    const id=kind+'-'+suffix;
    catalog[id]=label+' · '+name;
    lilyColorVariants.set(id,{kind,color});
    itemColorFamily.set(id,kind);
    variants.push({id,name,color});
  }
  colorFamilies.set(kind,{label,variants});
}
const lilyTemplates=new Map();
export function redSpiderLily(tint,kind='redSpiderLily'){
  if(!lilyTemplates.has(kind))lilyTemplates.set(kind,makeLilyPot(lilyStyles[kind]));
  const plant=lilyTemplates.get(kind).clone(true);
  plant.traverse(part=>{
    if(!part.isMesh) return;
    part.geometry=part.geometry.clone();
    part.material=part.material.clone();
    if(tint && part.userData.lilyColorSurface) part.material.color.set(tint);
  });
  return plant;
}

export function furniture(kind) {
  const lilyColor=lilyColorVariants.get(kind);
  if(lilyColor) return redSpiderLily(lilyColor.color,lilyColor.kind);
  if(Object.hasOwn(lilyStyles,kind))return redSpiderLily(undefined,kind);
  const imported = importedFurniture(kind);
  if (imported) return imported;
  const group = new THREE.Group();
  function part(w, h, d, color, x, y, z) {
    const mesh = block(w, h, d, color);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  }
  function rounded(w,h,d,color,x,y,z,radius=.06) {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w,h,d,1,radius),
      new THREE.MeshStandardMaterial({color,roughness:.83}));
    mesh.position.set(x,y,z);
    group.add(mesh);
    return mesh;
  }
  function soft(radius, color, x, y, z, sx = 1, sy = 1, sz = 1) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 7),
      new THREE.MeshStandardMaterial({color, flatShading: true, roughness: .94}));
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    group.add(mesh);
    return mesh;
  }
  function cylinder(top, bottom, height, color, x, y, z) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, 12),
      new THREE.MeshStandardMaterial({color, roughness: .82}));
    mesh.position.set(x, y, z);
    group.add(mesh);
  }
  function tabletop(w, d, h) {
    part(w, .085, d, '#bd8765', 0, h, 0);
    for (const x of [-w * .42, w * .42]) for (const z of [-d * .37, d * .37]) {
      part(.075, h - .04, .075, '#95654e', x, (h - .04) / 2, z);
    }
  }
  const pictureFrame=photoFrames.get(kind);
  if (pictureFrame) {
    const {width,height}=pictureFrame;
    rounded(width,height,.046,'#ac8162',0,height/2,.027,.016);
    rounded(width*.916,height*.923,.018,'#f2e2cb',0,height/2,.054,.009);
    const photo = part(width*.79,height*.80,.008,'#cab3a8',0,height/2,.068);
    group.userData.photoSurface=photo;
    group.userData.photoAspect=width*.79/(height*.80);
    const defaultArt=new THREE.Group();
    const ornaments=[
      soft(width*.105,'#edc69e',width*.16,height*.65,.076,1,1,.08),
      soft(width*.29,'#a5ae94',-width*.10,height*.41,.079,1,.44,.04),
      soft(width*.26,'#c89c97',width*.11,height*.33,.082,1,.38,.04),
    ];
    for (const ornament of ornaments) defaultArt.add(ornament);
    group.userData.defaultArt=defaultArt;
    group.add(defaultArt);
    return group;
  }
  const crafted = handcraftedById.get(kind);
  if (crafted) {
    for (const [shape,...values] of crafted.parts) {
      const dimensions=shape==='r' ? [values[0],values[1],0,...values.slice(2)] : values;
      const [w,h,d,x,y,z] = dimensions.slice(0,6).map(Number);
      const color = handcraftedColors[dimensions[6]];
      const tilt = Number(dimensions[7] ?? 0);
      const previous = group.children.length;
      if (shape==='b') rounded(w,h,d,color,x,y,z,Math.min(w,h,d)*.24);
      else if (shape==='o') soft(1,color,x,y,z,w,h,d);
      else if (shape==='c') cylinder(w,h,d,color,x,y,z);
      else {
        const arc=crafted.slug==='ay-tavsani-lamba' || crafted.slug==='kagit-ay' ? Math.PI*1.48 : Math.PI*2;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(w,h,6,16,arc),
          new THREE.MeshStandardMaterial({color,roughness:.85}));
        ring.position.set(x,y,z);
        group.add(ring);
      }
      const part = group.children[previous];
      part.rotation.set(Number(dimensions[8] ?? 0),0,tilt);
      if (lightModels.has(crafted.slug) && dimensions[6]==='y') {
        part.material.emissive.set('#ffd49d');
        part.material.emissiveIntensity=.5;
      }
    }
    const bounds = new THREE.Box3().setFromObject(group);
    for (const part of group.children) part.position.y -= bounds.min.y;
    if (lightModels.has(crafted.slug)) {
      const lamp = new THREE.PointLight('#ffd39c',7.5,3.6,2);
      lamp.position.set(0,bounds.max.y-bounds.min.y+.08,.1);
      group.add(lamp);
    }
    return group;
  }
  const editionModel = collectionModels.get(kind);
  if (editionModel) {
    const {type,index,edition:[,base,light,dark]}=editionModel;
    const silhouette=index%4;
    const accents=3+index%3;
    const cloth=mesh => {mesh.material.map=linen();return mesh;};
    const ring=(radius,tube,color,x,y,z,arc=Math.PI*2) => {
      const mesh=new THREE.Mesh(new THREE.TorusGeometry(radius,tube,6,16,arc),
        new THREE.MeshStandardMaterial({color,roughness:.82}));
      mesh.position.set(x,y,z);
      group.add(mesh);
      return mesh;
    };
    const petals=(radius,y,z,color) => {
      for(let i=0;i<accents;i++) {
        const a=i*Math.PI*2/accents;
        soft(radius,color,Math.cos(a)*radius,y+Math.sin(a)*radius,z,1,.85,.38);
      }
    };
    switch(type) {
      case 'vase':
      case 'bouquet': {
        const width=.082+silhouette*.014;
        const height=.19+silhouette*.045;
        cylinder(width*.75,width*.79,height,base,0,height/2,0);
        soft(width,base,0,height*.42,0,1,1.13,1);
        cylinder(width*.76,width*.69,.028,light,0,height,0);
        cylinder(width*.52,width*.52,.006,dark,0,height+.017,0);
        if(type==='bouquet') for(let i=0;i<accents;i++) {
          const x=Math.sin(i*2.4)*.11,z=Math.cos(i*2.4)*.067;
          const y=height+.09+i*.033;
          part(.009,y-height+.04,.009,'#7c9776',x,(y+height-.04)/2,z).rotation.z=-x*2;
          soft(.049,i%2?base:light,x,y,z,.87,1,.87);
        }
        break;
      }
      case 'succulent':
      case 'tree': {
        const large=type==='tree', scale=large?2.25:1;
        cylinder(.123*scale,.095*scale,.16*scale,base,0,.08*scale,0);
        cylinder(.13*scale,.13*scale,.026,light,0,.16*scale,0);
        cylinder(.108*scale,.108*scale,.01,'#786757',0,.178*scale,0);
        if(large) cylinder(.026,.033,.72,'#91735a',0,.59,0);
        for(let i=0;i<accents+2;i++) {
          const a=i*2.4, r=(.038+i*.012)*scale;
          const leaf=soft((large?.13:.063)*(1+silhouette*.1),i%2?'#91aa80':'#76966d',
            Math.sin(a)*r,(large?.68:.22)+i*(large?.056:.011),Math.cos(a)*r,.62,1,.42);
          leaf.rotation.set(Math.cos(a)*.65,a,Math.sin(a)*.65);
        }
        break;
      }
      case 'rug':
      case 'runner': {
        const runner=type==='runner', width=runner?1.92:1.43, depth=runner?.54:1.04;
        cloth(rounded(width,.028,depth,base,0,.014,0,.013));
        if(silhouette%2) {
          for(let i=-2;i<=2;i++) cloth(rounded(.075,.006,depth*.83,i%2?dark:light,i*width*.17,.03,0,.003));
        } else {
          for(const z of [-depth*.38,depth*.38]) part(width*.84,.006,.026,light,0,.03,z);
          for(let i=-2;i<=2;i++) soft(.073,light,i*width*.14,.034,0,1,.045,1);
        }
        for(const x of [-width/2,width/2]) for(let i=-4;i<=4;i++) part(.081,.009,.017,light,x,.006,i*depth*.089);
        break;
      }
      case 'pillow':
      case 'pouf': {
        const pouf=type==='pouf',w=pouf?.59:.43,h=pouf?.33:.105,d=pouf?.56:.34;
        cloth(rounded(w,h,d,base,0,h/2,0,pouf?.10:.049));
        if(pouf) cylinder(.26,.245,.029,dark,0,.014,0);
        for(let i=0;i<accents;i++) {
          const x=(i-(accents-1)/2)*w*.14;
          soft(.028,light,x,h+.005,Math.sin(i*1.7)*d*.17,1,.23,.76);
        }
        break;
      }
      case 'print':
      case 'tapestry':
      case 'mirror': {
        const size = type==='tapestry' ? .73 : .61;
        const w=.42+silhouette*.072;
        rounded(w,size,.038,dark,0,size/2,.025,.016);
        rounded(w-.047,size-.052,.011,type==='mirror'?'#c2cbd0':base,0,size/2,.049,.005);
        if(type==='mirror') {
          part(w*.30,.013,.006,'#e8e7e0',.025,size*.72,.059).rotation.z=.74;
          part(w*.16,.009,.006,'#e8e7e0',.066,size*.61,.061).rotation.z=.74;
        } else if(type==='print') {
          soft(.08,light,w*.19,size*.70,.061,1,1,.07);
          soft(w*.34,dark,-w*.11,size*.35,.063,1,.48,.08);
          soft(w*.29,light,w*.13,size*.23,.067,1,.33,.08);
        } else {
          for(let i=-2;i<=2;i++) part(w*.12,.10+(.17-Math.abs(i)*.06),.011,light,i*w*.15,size*.40,.061);
          for(let i=-4;i<=4;i++) part(.012,.048,.014,light,i*w*.09,.035,.062);
        }
        break;
      }
      case 'shelf':
        rounded(.62+silhouette*.10,.064,.24,base,0,.205,.129,.026);
        for(const x of [-.23,.23]) {
          rounded(.053,.187,.047,dark,x,.10,.028,.018);
          part(.044,.134,.043,light,x,.121,.079).rotation.x=.62;
        }
        break;
      case 'lamp':
      case 'candle': {
        const lamp=type==='lamp', h=lamp?.29+silhouette*.075:.12;
        cylinder(.104,.119,.044,dark,0,.023,0);
        cylinder(lamp?.028:.078,lamp?.04:.087,h,base,0,h/2,0);
        const glow=soft(lamp?.14:.035,light,0,h,0,1,lamp?.72+silhouette*.14:1.36,1);
        glow.material.emissive.set(light);
        if(lamp && silhouette%2) for(const level of [-.044,.044]) {
          ring(.115,.009,base,0,h+level,0).rotation.x=Math.PI/2;
        }
        const bulb=new THREE.PointLight(light,lamp?8:3,lamp?4:2.4,2);
        bulb.position.y=h+.10;
        group.add(bulb);
        break;
      }
      case 'clock':
      case 'frame': {
        const clock=type==='clock', w=.20+silhouette*.028;
        rounded(w,.20,.062,base,0,.102,0,.027);
        rounded(w-.039,.159,.013,light,0,.105,.039,.014);
        if(clock) {
          part(.01,.065,.009,dark,0,.126,.048).rotation.z=-index*.18;
          part(.047,.01,.009,dark,.017,.105,.049);
        } else {
          soft(.032,base,.043,.136,.052,1,1,.10);
          soft(.067,dark,-.018,.063,.053,1,.36,.10);
        }
        rounded(w*.66,.038,.11,base,0,.021,-.02,.018);
        break;
      }
      case 'cup':
      case 'jar': {
        const jar=type==='jar',r=jar?.105:.071,h=(jar?.17:.092)+silhouette*.019;
        cylinder(r,r*.75,h,base,0,h/2,0);
        cylinder(r*.85,r*.85,.007,jar?dark:'#92765d',0,h,0);
        if(jar) cylinder(r*1.02,r*1.02,.026,light,0,h+.015,0);
        else ring(.035,.010,light,r,.063,0);
        for(const y of [h*.29,h*.55]) cylinder(r*.91,r*.91,.006,light,0,y,0);
        break;
      }
      case 'tray':
      case 'box': {
        const box=type==='box',w=.26+silhouette*.058,h=box?.15:.032;
        rounded(w,h,.24,base,0,h/2,0,.016);
        if(box) {
          rounded(w+.013,.032,.251,light,0,h,0,.012);
          part(.036,.026,.011,dark,0,.114,.124);
        } else for(const x of [-w*.45,w*.45]) rounded(.025,.043,.19,dark,x,.034,0,.012);
        break;
      }
      case 'books':
        for(let i=0;i<accents;i++) {
          const book=rounded(.28-i*.013,.028,.18,[base,light,dark][i%3],0,.014+i*.029,0,.009);
          book.rotation.y=(i%2?1:-1)*silhouette*.07;
          part(.17,.012,.007,light,0,.014+i*.029,.091);
        }
        break;
      case 'basket':
        cylinder(.198,.159,.235,base,0,.117,0);
        for(let i=1;i<=4;i++) ring(.16+i*.009,.011,i%2?light:dark,0,i*.051,0).rotation.x=Math.PI/2;
        cylinder(.173,.173,.006,dark,0,.236,0);
        for(const x of [-.162,.162]) ring(.050,.011,light,x,.233,0,Math.PI).rotation.y=Math.PI/2;
        break;
      case 'fox':
      case 'rabbit':
      case 'bird': {
        const bird=type==='bird',rabbit=type==='rabbit';
        cloth(soft(.13,base,0,.115,0,1,.87,bird?1.24:1));
        soft(.105,base,0,.255,.047);
        soft(.064,light,0,.224,.125,1,.62,.48);
        for(const x of [-.049,.049]) {
          soft(.013,dark,x,.268,.135);
          if(!bird) {
            soft(.046,base,x*1.4,.335+rabbit*.03,.043,.64,rabbit?1.75:1.07,.55).rotation.z=-x*5;
            soft(.047,light,x*1.55,.041,.066,1,.75,1.1);
          } else soft(.075,light,x*1.5,.114,0,.45,.67,1);
        }
        soft(.022,bird?'#d4a36c':dark,0,.235,.155,.91,.63,1.16);
        break;
      }
      case 'sculpture':
        cylinder(.096,.102,.032,dark,0,.017,0);
        if(silhouette%2) petals(.044,.15,0,base);
        else ring(.073,.027,base,0,.14,0,Math.PI*1.76).rotation.z=index*.43;
        soft(.043,light,0,.126,.018);
        break;
    }
    return group;
  }
  switch (kind) {
    case 'catBowl': {
      cylinder(.165,.125,.067,'#be929e',0,.034,0);
      cylinder(.159,.159,.014,'#efc4c5',0,.067,0);
      cylinder(.124,.124,.009,'#997d78',0,.076,0);
      const feed = new THREE.Group();
      for (let index=0;index<13;index++) {
        const radius=.028+index*.006;
        const piece=soft(.013,index%2?'#9f6c4f':'#b68560',Math.cos(index*2.4)*radius,.088,Math.sin(index*2.4)*radius,1,.57,.84);
        feed.add(piece);
      }
      feed.visible=false;
      group.add(feed);
      group.userData.feed=feed;
      break;
    }
    case 'catCushion':
      rounded(.65,.10,.54,'#b8aece',0,.052,0,.048).material.map=linen();
      soft(.255,'#ddc8d9',0,.085,0,1,.23,.78).material.map=linen();
      break;
    case 'sunsetArt':
    case 'moonArt': {
      const night=kind==='moonArt';
      rounded(.66,.78,.052,'#bb9679',0,.39,.027,.021);
      part(.59,.70,.012,night?'#8b8cba':'#e3b7ab',0,.39,.06);
      soft(.116,night?'#fff1c5':'#f5d19a',.09,.49,.07,1,1,.08);
      soft(.24,night?'#747c9d':'#a6a58a',-.09,.27,.074,1,.43,.07);
      soft(.22,night?'#586c86':'#bf958d',.075,.195,.08,1,.31,.06);
      if(night) for(const [x,y] of [[-.18,.56],[-.12,.44],[.21,.63]]) soft(.02,'#fff1cf',x,y,.075,1,1,.2);
      break;
    }
    case 'cloudShelf':
    case 'pictureLedge':
      rounded(.77,.065,.22,'#ca9d78',0,.20,.12,.026);
      if(kind==='cloudShelf') {
        for(const [x,r] of [[-.23,.115],[-.075,.158],[.106,.137],[.251,.095]])
          soft(r,'#eee0d8',x,.16,.03,1,1,.23);
      } else {
        rounded(.77,.046,.026,'#dfb58c',0,.24,.216,.012);
        rounded(.77,.084,.026,'#ad856a',0,.123,.022,.012);
      }
      break;
    case 'roseCurtain':
    case 'sageCurtain':
      rounded(.88,.046,.046,'#ac8d72',0,1.50,.09,.02);
      for(let i=0;i<9;i++) {
        const rose=kind==='roseCurtain';
        const fold=rounded(.10,1.43,.066,rose?(i%2?'#c79da7':'#dfb7bc'):(i%2?'#a1ad96':'#c0c9ae'),
          (i-4)*.081,.747,.108+i%2*.025,.027);
        fold.material.map=linen();
      }
      break;
    case 'wovenRug':
      rounded(1.67,.023,.67,'#c3a990',0,.012,0,.011).material.map=linen();
      for(const z of [-.27,.27]) part(1.57,.004,.031,'#eee0c8',0,.025,z);
      for(const x of [-.83,.83]) for(let i=-5;i<=5;i++) part(.095,.009,.018,'#e6ceb2',x,.006,i*.048);
      break;
    case 'flowerRug':
      for(let i=0;i<8;i++) {
        soft(.324,'#d9b6b9',Math.cos(i*Math.PI/4)*.32,.013,Math.sin(i*Math.PI/4)*.32,1,.042,1).material.map=linen();
      }
      cylinder(.29,.29,.029,'#e6c68d',0,.015,0);
      break;
    case 'heartPillow':
    case 'starPillow': {
      const heart=kind==='heartPillow';
      const shape=new THREE.Shape();
      if(heart) {
        shape.moveTo(0,-.19);shape.bezierCurveTo(-.36,.04,-.19,.28,0,.135);
        shape.bezierCurveTo(.19,.28,.36,.04,0,-.19);
      } else {
        for(let i=0;i<10;i++) {
          const angle=Math.PI/2+i*Math.PI/5,r=i%2?.106:.225;
          const x=Math.cos(angle)*r,y=Math.sin(angle)*r;
          if(i===0) shape.moveTo(x,y); else shape.lineTo(x,y);
        }
        shape.closePath();
      }
      const pillow=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.067,curveSegments:7,bevelSize:.024,bevelThickness:.026,bevelSegments:2}),
        new THREE.MeshStandardMaterial({color:heart?'#ca91a3':'#e9ca8f',roughness:.94,map:linen()}));
      pillow.rotation.x=-Math.PI/2;pillow.position.y=.028;group.add(pillow);
      break;
    }
    case 'cactus':
      cylinder(.126,.093,.16,'#cc9c85',0,.08,0);
      cylinder(.11,.11,.012,'#856854',0,.162,0);
      soft(.112,'#839b73',0,.266,0,.76,1.12,.72);
      soft(.06,'#a3ae82',-.082,.234,0,.66,1,.6).rotation.z=.38;
      for(let i=0;i<5;i++) soft(.026,'#ecb4b3',Math.cos(i*1.257)*.024,.391,Math.sin(i*1.257)*.024,1,.5,1);
      break;
    case 'monstera':
    case 'hangingPlant': {
      const hanging=kind==='hangingPlant';
      cylinder(.15,.11,.18,'#c4a295',0,hanging?.53:.09,hanging?.15:0);
      for(let i=0;i<7;i++) {
        const a=i*2.4,x=Math.sin(a)*.17,z=hanging?.19+Math.cos(a)*.068:Math.cos(a)*.16;
        const y=hanging?.52-i*.07:.27+i*.055;
        if(!hanging) part(.012,y-.13,.012,'#83986e',x*.4,(y+.13)/2,z*.4).rotation.z=-x*2;
        const leaf=soft(hanging?.087:.135,i%2?'#7f9b71':'#a5b28a',x,y,z,.73,1,.24);
        leaf.rotation.set(.7,a,-.36+i*.12);
      }
      break;
    }
    case 'tulipVase':
      cylinder(.066,.107,.21,'#bba9c2',0,.105,0);
      for(let i=0;i<5;i++) {
        const x=Math.sin(i*2.4)*.084,z=Math.cos(i*2.4)*.06,y=.35+i*.022;
        part(.009,y-.16,.009,'#809571',x,(y+.16)/2,z);
        soft(.053,['#e2a3b2','#ebc18c','#c9acd4'][i%3],x,y,z,.75,1.12,.75);
      }
      break;
    case 'foxToy':
    case 'sealToy':
    case 'bunnyFigure':
    case 'bearFigure': {
      const fox=kind==='foxToy',seal=kind==='sealToy',bunny=kind==='bunnyFigure';
      const color=fox?'#cf9569':seal?'#a6afc5':bunny?'#e3c5cd':'#bc986f';
      soft(.17,color,0,.14,0,1.02,.81,seal?1.62:1);
      soft(.13,color,0,seal?.21:.33,.11);
      soft(.083,'#f3ddc8',0,seal?.19:.30,.208,1,.68,.54);
      for(const x of [-.06,.06]) {
        soft(.018,'#51434b',x,seal?.237:.359,.216);
        if(!seal) soft(.05,color,x*1.35,.43,.09,.65,bunny?1.93:fox?1.4:.88,.67).rotation.z=-x*4;
        soft(.065,color,x*1.65,.055,.13,.88,.66,1.14);
      }
      soft(.021,'#785357',0,seal?.218:.325,.251,1,.7,.64);
      if(fox) soft(.14,'#d9a475',.14,.115,-.10,.60,.55,1.18).rotation.y=.63;
      break;
    }
    case 'amberCandle':
    case 'petalCandle':
    case 'paperLantern':
    case 'pearlLamp': {
      const candle=kind==='amberCandle'||kind==='petalCandle';
      const bloom=kind==='petalCandle',paper=kind==='paperLantern';
      const y=candle?.12:paper?.28:.242;
      cylinder(.104,.125,.035,'#bd9b80',0,.018,0);
      if(bloom) for(let i=0;i<6;i++) soft(.063,'#e6b7bd',Math.cos(i*1.047)*.055,.066,Math.sin(i*1.047)*.055,1,.66,1);
      else if(candle) cylinder(.09,.084,.10,'#be8967',0,.07,0);
      else cylinder(.022,.026,y,'#a98469',0,y/2,0);
      const glow=soft(candle?.033:.13,paper?'#f0d1af':'#ffe2bd',0,y,0,1,paper?1.18:candle?1.35:1,1);
      glow.material.emissive.set('#ffcc8e');
      if(paper) for(const level of [-.08,0,.08]) cylinder(.117,.117,.007,'#e0b99c',0,y+level,0);
      const bulb=new THREE.PointLight('#ffcd90',candle?3:8,candle?2.4:4,2);
      bulb.position.y=y+.11;group.add(bulb);
      break;
    }
    case 'wickerBasket':
    case 'fabricBasket': {
      const woven=kind==='wickerBasket';
      cylinder(.21,.166,.26,woven?'#bb9670':'#bbadb7',0,.13,0);
      cylinder(.217,.217,.022,woven?'#e1bd90':'#e1c7cd',0,.262,0);
      cylinder(.185,.185,.009,'#91776c',0,.274,0);
      for(const x of [-.17,.17]) {
        const handle=new THREE.Mesh(new THREE.TorusGeometry(.06,.013,6,14,Math.PI),new THREE.MeshStandardMaterial({color:'#b08769'}));
        handle.position.set(x,.274,0);handle.rotation.y=Math.PI/2;group.add(handle);
      }
      break;
    }
    case 'photoArch':
    case 'photoWide': {
      const arch=kind==='photoArch',w=arch?.21:.32;
      rounded(w,.21,.041,'#b69176',0,.105,0,.022);
      if(arch) soft(.104,'#b69176',0,.20,.001,1,.8,.21);
      rounded(w-.037,.166,.012,'#ead6c3',0,.108,.027,.018);
      soft(.043,'#dd9d9e',.035,.132,.038,1,1,.10);
      soft(.075,'#a0ac98',-.030,.08,.04,1,.45,.10);
      rounded(.093,.045,.14,'#b69176',0,.023,-.047,.02);
      break;
    }
    case 'alarmClock':
    case 'wallClock': {
      const wall=kind==='wallClock',r=wall?.22:.105,y=wall?.235:.128,z=wall?.04:0;
      soft(r,wall?'#bc9b7d':'#c398ad',0,y,z,1,1,.29);
      soft(r*.86,'#fae9ce',0,y,z+r*.27,1,1,.055);
      part(.012,r*.66,.009,'#756153',0,y+r*.22,z+r*.33);
      part(r*.46,.012,.009,'#756153',r*.19,y,z+r*.33);
      if(!wall) for(const x of [-.072,.072]) {
        soft(.038,'#ddae8f',x,.222,0,1,.62,1);soft(.025,'#a98575',x,.02,0);
      }
      break;
    }
    case 'cookieJar':
    case 'honeyJar': {
      const honey=kind==='honeyJar';
      cylinder(.10,.084,.17,honey?'#cd9a64':'#cc9fa4',0,.085,0);
      cylinder(.106,.105,.029,honey?'#a28b6c':'#d9bca3',0,.183,0);
      part(.096,.064,.012,'#f1dcc0',0,.109,.095);
      soft(.024,honey?'#dda761':'#c09175',0,.108,.103,1,1,.20);
      break;
    }
    case 'floralCup':
    case 'stripedCup': {
      const floral=kind==='floralCup';
      cylinder(.08,.055,.11,floral?'#e9c6ce':'#a9bdac',0,.055,0);
      cylinder(.070,.070,.008,'#a18165',0,.107,0);
      const handle=new THREE.Mesh(new THREE.TorusGeometry(.032,.009,7,14),new THREE.MeshStandardMaterial({color:'#dfc3b5'}));
      handle.position.set(.081,.063,0);group.add(handle);
      if(floral) for(let i=0;i<5;i++) soft(.012,'#fbecd2',Math.cos(i*1.257)*.014,.058+Math.sin(i*1.257)*.014,.073,1,1,.26);
      else for(const y of [.038,.070]) cylinder(.069+y*.14,.069+y*.14,.007,'#eee2cc',0,y,0);
      break;
    }
    case 'vinyl':
      rounded(.31,.015,.31,'#a7a3ba',0,.008,0,.007);
      cylinder(.136,.136,.008,'#4f4959',.067,.021,.044);
      cylinder(.045,.045,.004,'#d6a0a9',.067,.027,.044);
      break;
    case 'magazine':
      for(let i=0;i<4;i++) rounded(.28,.022,.205,['#b99a83','#b9c0a8','#c6a3ba','#e5c0a7'][i],0,.011+i*.022,0,.009).rotation.y=i*.10;
      break;
    case 'ceramicBird':
    case 'ceramicCat': {
      const bird=kind==='ceramicBird';
      soft(.092,bird?'#9fafa5':'#d5b4ba',0,.075,0,1,.81,bird?1.32:1);
      soft(.065,bird?'#b6c2b3':'#e4c5ca',0,.153,.036);
      for(const x of [-.024,.024]) {
        soft(.01,'#66535b',x,.163,.091);
        if(!bird) soft(.027,'#d5b4ba',x*1.6,.208,.022,.65,1.34,.64);
      }
      if(bird) soft(.029,'#d9ab79',0,.145,.101,.65,.46,1);
      break;
    }
    case 'botanical':
      rounded(.55,.71,.045,'#b48a67',0,.355,.024,.018);
      rounded(.50,.65,.012,'#faf0db',0,.355,.051,.008);
      part(.015,.36,.007,'#82926f',0,.34,.062).rotation.z=-.16;
      for (let i=0;i<6;i++) {
        const side = i%2 ? -1 : 1;
        soft(.075,i%2?'#a4ae8d':'#829971',side*.068,.23+i*.055,.069,1,.36,.12).rotation.z=side*.66;
      }
      break;
    case 'wallShelf':
      rounded(.96,.075,.28,'#bf9773',0,.235,.145,.027);
      for(const x of [-.32,.32]) {
        rounded(.06,.22,.047,'#a77a5b',x,.12,.028,.018);
        rounded(.049,.24,.052,'#a77a5b',x,.13,.11,.018).rotation.x=.70;
      }
      break;
    case 'drape':
      rounded(.76,.044,.048,'#a38368',0,1.51,.097,.019);
      for(let i=0;i<9;i++) {
        const fold=rounded(.093,1.45,.072,i%2?'#d6bab1':'#ebd2c4',(i-4)*.078,.75,.103+i%2*.024,.032);
        fold.material.map=linen();
      }
      break;
    case 'wallTv':
      part(2.48,1.39,.065,'#262631',0,.695,.035);
      part(2.40,1.31,.016,'#424958',0,.695,.075);
      part(.029,.014,.008,'#d4af8e',1.12,.035,.078);
      break;
    case 'gamingPc':
      part(.26,.49,.44,'#30313e',0,.245,0);
      part(.23,.44,.018,'#484659',0,.245,.224);
      for (const [i,color] of ['#dd9ab9','#b5b2eb','#9dd2d1'].entries()) {
        const fan = soft(.068,color,0,.105+i*.135,.236,1,1,.14);
        fan.material.emissive.set(color); fan.material.emissiveIntensity=.45;
      }
      break;
    case 'keyboard':
      part(.46,.037,.155,'#5c4f60',0,.019,0);
      for (let row=0;row<3;row++) for (let key=0;key<10;key++)
        part(.035,.012,.031,row===0?'#aeb6d5':'#d5b9c7',(key-4.5)*.042,.043,(row-1)*.042);
      break;
    case 'controller':
      soft(.105,'#dcd7e9',0,.039,0,1.1,.37,.63);
      for(const x of [-.066,.066]) soft(.054,'#dcd7e9',x,.031,.035,.72,.55,1);
      for(const x of [-.038,.038]) cylinder(.014,.018,.018,'#645b70',x,.080,-.01);
      break;
    case 'kitchenCabinet':
    case 'upperCabinet': {
      const upper=kind==='upperCabinet', height=upper?.64:.88, depth=upper?.30:.59;
      const center=upper ? depth/2 : 0;
      part(.82,height,depth,'#bb9a83',0,height/2,center);
      for(const x of [-.20,.20]) {
        part(.383,height-.08,.022,'#bdc2ae',x,height/2,center+depth/2+.01);
        part(.11,.021,.024,'#93745b',x,height*.68,center+depth/2+.032);
      }
      break;
    }
    case 'cloudBed':
    case 'meadowBed': {
      const cloud = kind === 'cloudBed';
      const wood = cloud ? '#c6aab1' : '#ac8969';
      rounded(1.90,.27,2.19,wood,0,.20,0);
      for (const x of [-.83,.83]) for(const z of [-.98,.98]) cylinder(.06,.05,.12,wood,x,.06,z);
      rounded(1.86,.21,2.13,'#faf1de',0,.43,0);
      rounded(1.89,.10,1.39,cloud?'#b5b3d7':'#b0c5a1',0,.55,.37).userData.fabric=true;
      part(1.89,.028,.16,cloud?'#d9d6e9':'#e0e5cf',0,.612,-.245);
      for (const x of [-.47,.47]) soft(.38,'#fff0df',x,.59,-.64,1.09,.24,.62);
      if (cloud) {
        part(1.96,.61,.12,wood,0,.46,-1.07);
        for (const [x,r] of [[-.65,.32],[-.31,.39],[.08,.47],[.49,.38],[.76,.24]]) {
          soft(r,'#dfc8d1',x,.78,-1.065,1,1,.24);
        }
        for (const x of [-.65,0,.65]) for(const z of [.12,.64]) {
          soft(.073,'#f8e5be',x,.608,z,1,.16,.45);
          soft(.073,'#f8e5be',x,.609,z,.45,.16,1);
        }
      } else {
        for(const x of [-.91,.91]) {
          part(.085,1.08,.085,wood,x,.54,-1.06);
          soft(.078,'#d5ad85',x,1.09,-1.06);
        }
        for (let i=-3;i<=3;i++) part(.12,.58,.065,wood,i*.23,.68,-1.06);
        part(1.91,.083,.11,wood,0,.96,-1.06);
        for(const x of [-.62,0,.62]) for(const z of [.12,.68]) {
          for(let p=0;p<5;p++) soft(.04,'#faf0d7',x+.046*Math.cos(p*1.257),.606,z+.046*Math.sin(p*1.257),1,.18,1);
          soft(.026,'#dfb464',x,.616,z,1,.22,1);
        }
      }
      break;
    }
    case 'moonLight':
    case 'houseLight':
    case 'tulipLight': {
      cylinder(.13,.15,.046,'#b99576',0,.023,0);
      let glowing;
      if(kind==='moonLight') {
        const arc = new THREE.Mesh(new THREE.TorusGeometry(.13,.037,8,24,Math.PI*1.52),
          new THREE.MeshStandardMaterial({color:'#ffe5ad'}));
        arc.rotation.z=.76; arc.position.y=.19; group.add(arc); glowing=arc;
      } else if(kind==='houseLight') {
        glowing=part(.19,.21,.16,'#ffdfaa',0,.146,0);
        for(const x of [-.093,0,.093]) part(.015,.21,.175,'#bc9076',x,.146,0);
        part(.20,.018,.175,'#bc9076',0,.145,0);
        const roof=new THREE.Mesh(new THREE.ConeGeometry(.18,.15,4),new THREE.MeshStandardMaterial({color:'#c88e86'}));
        roof.rotation.y=Math.PI/4; roof.position.y=.319; group.add(roof);
      } else {
        cylinder(.014,.019,.26,'#94a680',0,.15,0);
        soft(.075,'#99aa87',-.046,.18,0,.66,1,.32).rotation.z=.55;
        for(let p=0;p<5;p++) soft(.073,'#e8b6bd',Math.cos(p*1.257)*.049,.32,Math.sin(p*1.257)*.049,.72,1.25,.72);
        glowing=soft(.047,'#ffdd96',0,.36,0);
      }
      glowing.material.emissive.set('#ffcd86');
      const bulb=new THREE.PointLight('#ffcf94',7,4,2);
      bulb.position.y=.42; group.add(bulb);
      break;
    }
    case 'teaSet':
      part(.39,.021,.24,'#bd997c',0,.011,0);
      for (const x of [-.095,.095]) {
        cylinder(.062,.044,.072,'#e7cbc3',x,.057,0);
        cylinder(.051,.051,.005,'#b28361',x,.095,0);
        soft(.029,'#e7cbc3',x+.061,.064,0,1,.78,.36);
      }
      break;
    case 'musicBox':
      cylinder(.105,.10,.065,'#c79b9e',0,.034,0);
      cylinder(.072,.079,.018,'#e4c69d',0,.077,0);
      part(.013,.08,.012,'#ddbea5',0,.12,0);
      cylinder(.018,.065,.043,'#dbb4c9',0,.167,0);
      soft(.027,'#c7a4bb',0,.192,0,.7,1,.7);
      soft(.023,'#efcfb8',0,.238,0);
      soft(.014,'#916e62',0,.258,-.006);
      break;
    case 'reading':
    case 'blossom':
    case 'globe':
    case 'candle':
    case 'lantern':
    case 'mushroom': {
      const heights = {reading:1.32, blossom:.39, globe:.18, candle:.11, lantern:.27, mushroom:.30};
      const powers = {reading:16, blossom:8, globe:6, candle:2.8, lantern:9, mushroom:7};
      const h = heights[kind];
      cylinder(.12,.14,.045,'#ab8565',0,.023,0);
      cylinder(.032,.045,h,'#bb9775',0,h/2,0);
      const shade = soft(kind === 'candle' ? .058 : .145,'#ffe2b1',0,h,0,1,kind==='mushroom'?.57:1,1);
      shade.material.emissive.set('#ffbc71');
      if (kind==='lantern') {
        for (const x of [-.12,.12]) for (const z of [-.09,.09]) part(.019,.32,.019,'#967454',x,.19,z);
        cylinder(.085,.165,.08,'#a07c57',0,.38,0);
      }
      if (kind==='blossom') for (let i=0;i<6;i++) {
        soft(.077,'#edb7ad',Math.cos(i*Math.PI/3)*.1,h-.046,Math.sin(i*Math.PI/3)*.1,1,.76,1);
      }
      const light=new THREE.PointLight('#ffd198',powers[kind],kind==='reading'?7:4,2);
      light.position.y=h+.12;
      group.add(light);
      break;
    }
    case 'mirror':
      part(.53,1.56,.075,'#bc906e',0,.83,0);
      part(.46,1.46,.012,'#b9ccd0',0,.83,.044).material.metalness=.24;
      part(.58,.065,.34,'#a57d62',0,.033,0); break;
    case 'shoeBench':
      tabletop(.85,.37,.46);
      part(.78,.04,.31,'#ba9072',0,.14,0);
      part(.79,.066,.35,'#c0a5ae',0,.53,0); break;
    case 'scarf':
      part(.26,.04,.19,'#b39075',0,.02,0);
      part(.025,.56,.025,'#a18468',0,.28,0);
      part(.35,.025,.025,'#a18468',0,.55,0);
      for(const x of [-.09,.09]) part(.09,.29,.034,x<0?'#c89aaa':'#a1b0a6',x,.41,.008);
      break;
    case 'frame':
      part(.25,.20,.042,'#ad8567',0,.10,0);
      part(.21,.16,.009,'#e5cfb3',0,.10,.025);
      soft(.041,'#e5ab90',.045,.13,.032,1,1,.15);
      soft(.084,'#a4b39a',-.034,.064,.032,1,.44,.12); break;
    case 'tray':
    case 'bowl':
      cylinder(.145,.10,kind==='tray'?.026:.096,'#b7999c',0,kind==='tray'?.013:.048,0);
      cylinder(.126,.126,.004,'#edcdb8',0,kind==='tray'?.027:.097,0); break;
    case 'clock':
      part(.22,.18,.095,'#9b8176',0,.10,0);
      soft(.078,'#f5e3c5',0,.105,.047,1,1,.10);
      part(.009,.057,.008,'#715951',0,.128,.058);
      part(.048,.009,.008,'#715951',.02,.10,.058); break;
    case 'bookends':
      for(const x of [-.15,.15]) part(.035,.21,.15,'#bc9896',x,.105,0);
      for(const [i,c] of ['#939f94','#d2ae93','#ac9baa'].entries()) part(.067,.18+i*.013,.13,c,(i-1)*.075,.09+i*.0065,0);
      break;
    case 'box':
      part(.32,.13,.23,'#bf9d86',0,.065,0);
      part(.33,.035,.24,'#d5b3a4',0,.146,0);
      part(.04,.03,.011,'#e1c389',0,.108,.119); break;
    case 'bouquet':
      cylinder(.055,.08,.19,'#bac9c4',0,.095,0);
      for(let i=0;i<5;i++) {
        const x=Math.sin(i*2.4)*.087,z=Math.cos(i*2.4)*.065,y=.29+i*.018;
        part(.009,y-.15,.009,'#8e9f75',x,(y+.15)/2,z);
        for(let j=0;j<5;j++) soft(.023,'#f9e9d1',x+Math.cos(j*1.257)*.023,y+Math.sin(j*1.257)*.023,z,1,1,.5);
        soft(.017,'#deb673',x,y,z+.01);
      }
      break;
    case 'ceiling': {
      cylinder(.205, .19, .05, '#ab8966', 0, .225, 0);
      const glass = soft(.20, '#ffebcd', 0, .125, 0, 1, .59, 1);
      glass.material.emissive.set('#ffd6a0');
      glass.material.emissiveIntensity = .6;
      const bulb = new THREE.PointLight('#ffe1ad', 46, 11, 2);
      bulb.position.y = -.035;
      group.add(bulb);
      break;
    }
    case 'miniFridge':
      part(.49, .70, .48, '#687d81', 0, .35, 0);
      part(.465, .635, .045, '#aed0c5', 0, .365, .244);
      part(.12, .032, .035, '#d8c4a0', -.13, .57, .281);
      part(.085, .073, .008, '#dc9da7', .12, .45, .27).rotation.z = .17;
      break;
    case 'speaker':
      part(.195, .30, .18, '#775d52', 0, .15, 0);
      for (const [y, r] of [[.105, .066], [.217, .036]]) soft(r, '#393741', 0, y, .09, 1, 1, .19);
      break;
    case 'wardrobe':
      rounded(1.1,1.94,.56,'#aa8064',0,.97,0);
      for (const x of [-.27,.27]) {
        rounded(.524,1.85,.037,'#dabb96',x,.98,.29,.016);
        rounded(.446,1.66,.022,'#e4c6a7',x,.98,.313,.009);
        part(.026, .19, .035, '#8c6c54', x * .25, .99, .324);
      }
      break;
    case 'rack':
      for (const x of [-.49,.49]) {
        part(.056, 1.5, .055, '#b49171', x, .75, 0);
        part(.105,.055,.47,'#b49171',x,.028,0);
      }
      part(1.04,.045,.045,'#af997e',0,1.50,0);
      for (const [i, color] of ['#afa691','#cb98a6','#a5b5be'].entries()) {
        const x = -.3 + i * .30;
        part(.022,.13,.018,'#967a60',x,1.44,0);
        part(.15,.54,.35,color,x,1.095,0);
        part(.17,.13,.43,color,x,1.31,0);
      }
      break;
    case 'folded':
      for (const [i,color] of ['#a7ae96','#e9c5ae','#bca7c0'].entries())
        part(.34,.054,.25,color,0,.027+i*.054,0).rotation.y = i*.04;
      break;
    case 'hamper':
      cylinder(.23,.185,.51,'#b6997d',0,.255,0);
      cylinder(.244,.24,.045,'#d9c3a4',0,.525,0);
      break;
    case 'slipper':
      for (const x of [-.085,.085]) {
        soft(.115,'#c5a3aa',x,.027,0,.62,.23,1.18);
        soft(.092,'#ead3d2',x,.052,-.035,.73,.53,.80);
      }
      break;
    case 'bed':
      rounded(1.99, .29, 2.26, '#9d6e59', 0, .145, 0);
      rounded(1.93, .23, 2.18, '#fff0dc', 0, .405, 0);
      rounded(1.97, .075, 1.48, '#b58199', 0, .548, .34).userData.fabric = true;
      for (const x of [-.48, .48]) soft(.38, '#fff4e6', x, .6, -.68, 1, .25, .64);
      for (let stripe = -3; stripe <= 3; stripe++) {
        part(.012, .01, 1.44, '#d8a6ba', stripe * .25, .59, .34);
      }
      part(2.02, 1.02, .13, '#bd8d80', 0, .51, -1.095);
      break;
    case 'sofa':
      rounded(1.9,.31,.83,'#929c80',0,.225,0);
      for (const x of [-.68,.68]) for (const z of [-.28,.28]) cylinder(.055,.042,.13,'#a47b60',x,.065,z);
      for (const x of [-.39,.39]) {
        rounded(.76,.14,.64,'#bac3a4',x,.44,.045);
        rounded(.76,.48,.19,'#a9b596',x,.62,-.30).rotation.x = -.13;
      }
      for (const x of [-.85,.85]) rounded(.20,.34,.80,'#98a485',x,.51,0);
      rounded(.30,.31,.12,'#d3a8aa',-.57,.64,-.17).rotation.z=.28;
      rounded(.29,.28,.12,'#ebd5b4',.54,.63,-.16).rotation.z=-.25;
      break;
    case 'counter':
      part(1.18, .88, .65, '#a97d60', 0, .44, 0);
      part(1.23, .06, .7, '#eadbc2', 0, .91, 0);
      part(.36, .035, .03, '#58443c', 0, .7, .337);
      break;
    case 'lamp': {
      part(.32, .045, .32, '#67534c', 0, .0225, 0);
      part(.045, 1.35, .045, '#67534c', 0, .68, 0);
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(.13, .24, .26, 8),
        new THREE.MeshStandardMaterial({color: '#ffe2ab', emissive: '#ffbb68', emissiveIntensity: .45}));
      shade.position.y = 1.42;
      group.add(shade);
      const light = new THREE.PointLight('#ffca86', 14, 6, 2);
      light.position.y = 1.24;
      group.add(light);
      break;
    }
    case 'table':
      rounded(.87,.079,.58,'#c69972',0,.43,0,.04);
      for (const x of [-.35, .35]) for (const z of [-.21, .21]) {
        part(.065, .4, .065, '#87543c', x, .2, z);
      }
      break;
    case 'plant':
      cylinder(.17,.112,.26,'#cb9a86',0,.13,0);
      cylinder(.177,.166,.045,'#e0b39d',0,.245,0);
      cylinder(.143,.143,.014,'#725f51',0,.263,0);
      for (let i=0;i<7;i++) {
        const angle=i*2.4, x=Math.cos(angle)*.15, z=Math.sin(angle)*.15, height=.43+i*.027;
        const stem = part(.013,height-.24,.013,'#74906b',x*.31,(height+.24)/2,z*.31);
        stem.rotation.z=-x*3;
        stem.rotation.x=z*3;
        const leaf=soft(.127,['#769865','#91a879','#aab88a'][i%3],x,height,z,.55,1,.25);
        leaf.rotation.set(z*5,angle,-x*5);
      }
      break;
    case 'tv':
      part(1.17, .07, .42, '#594741', 0, .035, 0);
      part(.19, .26, .15, '#594741', 0, .15, 0);
      part(1.68, .965, .085, '#292637', 0, .7, 0);
      part(1.60, .89, .012, '#41455d', 0, .71, .046);
      part(.035, .012, .015, '#edac93', .72, .245, .049);
      break;
    case 'fridge':
      part(.75, 1.77, .72, '#afd2c1', 0, .885, 0);
      part(.73, 1.21, .075, '#c1e0d0', 0, .64, .365);
      part(.73, .45, .075, '#c1e0d0', 0, 1.51, .365);
      for (const y of [.92, 1.5]) part(.055, .21, .055, '#edc398', -.25, y, .428);
      break;
    case 'stove':
      part(.7, .92, .65, '#e6d7cd', 0, .46, 0);
      part(.69, .055, .64, '#544b55', 0, .935, 0);
      part(.54, .44, .04, '#60516a', 0, .38, .33);
      part(.42, .044, .055, '#b47772', 0, .64, .36);
      for (const x of [-.155, .155]) for (const z of [-.15, .15]) {
        cylinder(.09, .09, .018, '#938495', x, .97, z);
      }
      break;
    case 'sink':
    case 'island':
      part(kind === 'sink' ? .87 : 1.48, .87, .70, '#ad8b79', 0, .435, 0);
      part(kind === 'sink' ? .92 : 1.65, .07, .77, '#f7e4cf', 0, .905, 0);
      if (kind === 'sink') {
        part(.55, .024, .40, '#859ca3', 0, .95, 0);
        part(.054, .235, .054, '#bac5bf', 0, 1.04, -.23);
        part(.054, .054, .21, '#bac5bf', 0, 1.15, -.16);
      }
      break;
    case 'kettle':
      cylinder(.083, .14, .225, '#d28c9d', 0, .113, 0);
      cylinder(.06, .083, .034, '#f5c7ca', 0, .237, 0);
      part(.085, .07, .07, '#d28c9d', .12, .15, 0);
      part(.037, .15, .082, '#705466', -.13, .13, 0);
      break;
    case 'mug':
      cylinder(.075, .061, .10, '#df9eb3', 0, .05, 0);
      cylinder(.06, .06, .004, '#886155', 0, .101, 0);
      part(.052, .052, .022, '#df9eb3', .075, .061, 0);
      break;
    case 'toaster':
      part(.24, .165, .15, '#bd9bb7', 0, .0825, 0);
      for (const z of [-.036, .036]) part(.16, .006, .019, '#51465b', 0, .168, z);
      break;
    case 'cutting':
      part(.31, .026, .2, '#c89766', 0, .013, 0);
      part(.075, .026, .06, '#c89766', .18, .013, 0);
      break;
    case 'dining': tabletop(1.48, .85, .75); break;
    case 'media':
      rounded(1.9,.40,.52,'#b98565',0,.28,0);
      rounded(1.94,.05,.55,'#dcb08c',0,.505,0,.024);
      for (const x of [-.6, 0, .6]) {
        part(.56, .30, .025, '#d2a582', x, .28, .272);
        part(.11, .027, .025, '#88604f', x, .33, .297);
      }
      for (const x of [-.8, .8]) for (const z of [-.18, .18]) {
        part(.075, .085, .075, '#91654f', x, .0425, z);
      }
      break;
    case 'desk':
      tabletop(1.53, .73, .76);
      part(1.34, .045, .022, '#b48bd4', 0, .704, .364);
      break;
    case 'chair':
    case 'stool':
      tabletop(.45, .44, kind === 'stool' ? .6 : .43);
      rounded(.42,.081,.40,'#d2a6a8',0,kind==='stool'?.66:.49,0,.035).material.map=linen();
      if (kind === 'chair') rounded(.43,.42,.08,'#bd8765',0,.65,-.18,.038);
      break;
    case 'nightstand':
    case 'dresser': {
      const width = kind === 'nightstand' ? .52 : 1.22;
      const height = kind === 'nightstand' ? .53 : .94;
      part(width, height, .45, '#c29273', 0, height / 2, 0);
      for (const fraction of [.24, .50, .76]) {
        part(width * .93, height * .23, .022, '#e0b79a', 0, height * fraction, .227);
        part(.11, .028, .028, '#9b6656', 0, height * fraction, .252);
      }
      break;
    }
    case 'rug':
      cylinder(.84,.84,.026,'#bc8aa8',0,.013,0);
      cylinder(.78,.78,.005,'#dec4c4',0,.027,0);
      cylinder(.75,.75,.005,'#b78fa7',0,.031,0);
      break;
    case 'pouf': cylinder(.35, .32, .38, '#c691b2', 0, .19, 0); break;
    case 'cushion': soft(.24, '#bc8ba9', 0, .079, 0, 1.17, .32, .87); break;
    case 'teddy':
    case 'bunny': {
      const color = kind === 'teddy' ? '#bb865e' : '#dfc4d3';
      soft(.19, color, 0, .195, 0, .9, 1, .73);
      soft(.171, color, 0, .424, .027, 1, .93, .87);
      soft(.09, '#f0d2bd', 0, .397, .151, 1, .69, .54);
      soft(.024, '#67505d', 0, .423, .196);
      for (const x of [-.115, .115]) {
        soft(.067, color, x, kind === 'teddy' ? .549 : .60, .01, .8, kind === 'teddy' ? 1 : 2.2, .62);
        soft(.038, '#e4a9ab', x, kind === 'teddy' ? .553 : .61, .045, .8, kind === 'teddy' ? .85 : 2.15, .4);
        soft(.017, '#49373f', x * .58, .46, .139);
        soft(.086, color, x, .079, .108, .93, .8, 1.19);
      }
      break;
    }
    case 'books':
      for (const [index, color] of ['#ad879b', '#91a799', '#dbad86'].entries()) {
        part(.24 - index * .027, .037, .165, color, 0, .0185 + index * .037, 0).rotation.y = index * .17;
      }
      break;
    case 'vase':
      cylinder(.072, .12, .23, '#d2acbf', 0, .115, 0);
      for (const x of [-.075, 0, .075]) {
        part(.014, .17, .014, '#759673', x * .55, .293, 0).rotation.z = -x * 5;
        soft(.049, x ? '#eeb5bd' : '#f7dab1', x, .39 + (x ? 0 : .055), 0);
      }
      break;
    case 'basket':
      cylinder(.235, .18, .28, '#b88c61', 0, .14, 0);
      for (const y of [.07, .14, .21, .279]) cylinder(.18 + y * .21, .18 + y * .21, .014, '#d9b685', 0, y, 0);
      break;
    case 'monitor':
      part(.28, .04, .22, '#67576a', 0, .02, 0);
      part(.08, .185, .08, '#67576a', 0, .12, 0);
      part(.64, .41, .05, '#514a5e', 0, .33, 0);
      part(.60, .365, .008, '#7e799b', 0, .34, .028);
      break;
    case 'console':
      part(.28,.38,.14,'#34303e',0,.19,0);
      for(const x of [-.123,.123])
        part(.043,.40,.16,'#ede3eb',x,.205,0).rotation.z=x*.52;
      part(.012,.29,.008,'#a7b6e5',.094,.21,.074);
      break;
    case 'tub':
      part(1.5, .24, 1.05, '#e6ded8', 0, .12, 0);
      for (const x of [-.69, .69]) part(.12, .3, 1.05, '#f5ece5', x, .39, 0);
      for (const z of [-.465, .465]) part(1.26, .3, .12, '#f5ece5', 0, .39, z);
      break;
  }
  if (['bed','cloudBed','meadowBed','sofa','rug','cushion','pouf'].includes(kind)) {
    group.traverse(node => {
      if (node.isMesh && (node.userData.fabric || ['sofa','rug','cushion','pouf'].includes(kind))) node.material.map = linen();
    });
  }
  return group;
}
