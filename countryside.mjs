import * as THREE from 'three';
import {block,houseWidth,houseDepth,entranceZ,wallHeight,wallThickness,ceilingThickness} from './house.mjs?v=moon-wardens-1';
const within=THREE.MathUtils.clamp;
function dressGarden(scene,yard) {
  // A single mesh per material/geometry pair keeps the garden cheap to draw.
  const palette = new Map();
  const geos = {
    post:new THREE.BoxGeometry(1,1,1),
    stone:new THREE.IcosahedronGeometry(1,0),
    pad:new THREE.CylinderGeometry(1,1,1,8),
    leaf:new THREE.ConeGeometry(1,1,5)
  };
  // The exposed lip has clipped corners; the square end tucks under the row above.
  const slate=new THREE.Shape();
  slate.moveTo(-.5,-.4);slate.lineTo(-.39,-.5);slate.lineTo(.39,-.5);
  slate.lineTo(.5,-.4);slate.lineTo(.5,.5);slate.lineTo(-.5,.5);slate.closePath();
  geos.tile=new THREE.ExtrudeGeometry(slate,{depth:1,bevelEnabled:false});
  geos.tile.rotateX(-Math.PI/2);
  const transform=new THREE.Object3D();
  function stage(kind,x,y,z,w,h,d,color,yaw=0,pitch=0,roll=0) {
    const list=palette.get(kind) ?? [];
    palette.set(kind,list);
    transform.position.set(x,y,z);
    transform.rotation.set(pitch,yaw,roll);
    transform.scale.set(w,h,d);
    transform.updateMatrix();
    list.push([transform.matrix.clone(),new THREE.Color(color)]);
  }
  // Continuous ridge and closed triangular gables, with the eaves clear of interior walls.
  const wallHalf=(houseDepth+wallThickness)/2;
  const half=houseDepth*.5+.48, rise=2.52;
  const ceilingTop=wallHeight+ceilingThickness;
  const bearing=ceilingTop-.012;
  const deck=.14;
  const pitch=Math.atan2(rise,half);
  const run=Math.hypot(half,rise);
  const ridge=bearing+wallHalf*Math.tan(pitch)+deck/(2*Math.cos(pitch));
  const gableBase=wallHeight+.015, gablePeak=ridge-deck/(2*Math.cos(pitch));
  for (const sign of [-1,1]) {
    const z=houseDepth*.5+sign*half*.5;
    stage('post',houseWidth*.5,ridge-rise*.5,z,houseWidth+.94,deck,run,'#60515e',0,sign*pitch);
    const width=houseWidth+.94, columns=Math.ceil(width/.84), step=width/columns;
    const rows=Math.ceil(run/.55), course=run/rows;
    const shades=['#745767','#805f6e','#775867','#876876','#795f70'];
    for(let row=0;row<rows;row++){
      const t=(row+.5)/rows;
      for(let col=0;col<columns+(row%2);col++){
        const left=Math.max(0,(col-(row%2)*.5)*step);
        const right=Math.min(width,(col+1-(row%2)*.5)*step);
        stage('tile',(left+right)/2-.47,ridge-rise*t+.078,houseDepth*.5+sign*half*t,
          right-left-.012,.042,course*.99,shades[(row*7+col*3+Math.floor(col/3))%shades.length],
          sign<0?Math.PI:0,sign*pitch);
      }
    }
    for(const x of [-.48,houseWidth+.48]){
      stage('post',x,ridge-rise*.5,z,.11,.20,run+.10,'#b59487',0,sign*pitch);
    }
    stage('post',houseWidth*.5,ridge-rise-.06,houseDepth*.5+sign*half,houseWidth+1,.16,.13,'#493b46');
  }
  stage('post',houseWidth*.5,ridge+.065,houseDepth*.5,houseWidth+1,.14,.24,'#524551');
  const gableShape=new THREE.Shape();
  gableShape.moveTo(-wallHalf,0);gableShape.lineTo(wallHalf,0);gableShape.lineTo(wallHalf,bearing-gableBase);gableShape.lineTo(0,gablePeak-gableBase);gableShape.lineTo(-wallHalf,bearing-gableBase);gableShape.closePath();
  const panelGeometry=new THREE.ShapeGeometry(gableShape);
  const siding=new THREE.MeshStandardMaterial({color:'#b59488',side:THREE.DoubleSide,roughness:.93});
  for(const x of [-wallThickness/2-.002,houseWidth+wallThickness/2+.002]){
    const gable=new THREE.Mesh(panelGeometry,siding);
    gable.rotation.y=Math.PI/2;
    gable.position.set(x,gableBase,houseDepth*.5);
    gable.castShadow=gable.receiveShadow=true;
    scene.add(gable);
  }
  for(const x of [-wallThickness/2-.034,houseWidth+wallThickness/2+.034]){
    stage('post',x,(gablePeak+ceilingTop)/2,houseDepth*.5,.07,gablePeak-ceilingTop,.12,'#866b63');
    stage('post',x,ceilingTop-.03,houseDepth*.5,.12,.15,houseDepth+.4,'#866b63');
  }
  stage('post',-.83,2.62,entranceZ,1.95,.14,2.82,'#776578',0,0,.095);
  for(const s of [-1,1]) {
    stage('post',-1.59,1.23,entranceZ+s*1.27,.105,2.49,.105,'#ac9282');
    stage('post',-1.41,2.29,entranceZ+s*1.27,.08,.65,.105,'#846b66',0,0,-.65);
  }
  // Stepping stones curve around the house, leaving a clear corridor on all sides.
  const points=[[-3.8,entranceZ],[-6.3,entranceZ+2.5],[-6.1,houseDepth+2.3],[-2,houseDepth+4],
    [houseWidth*.55,houseDepth+4.6],[houseWidth+3.5,houseDepth+2.8],[houseWidth+4.4,entranceZ],
    [houseWidth+3.1,-3.7],[houseWidth*.45,-4.4],[-3.7,-3.5],[-5.8,1.3],[-3.8,entranceZ]];
  let stoneIndex=0;
  for(let i=1;i<points.length;i++) {
    const [x,z]=points[i-1], [ex,ez]=points[i], length=Math.hypot(ex-x,ez-z);
    const n=Math.ceil(length/.84);
    for(let k=0;k<n;k++) {
      const t=k/n, wobble=Math.sin(stoneIndex++*2.16)*.13;
      stage('pad',x+(ex-x)*t+wobble,-.065,z+(ez-z)*t,.47,.07,.31,
        ['#a99c8f','#baafa2','#c2b4aa'][stoneIndex%3],Math.atan2(ex-x,ez-z)+wobble);
    }
  }
  let seed=31415926;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const beds=[[-2,entranceZ-2.5],[-3.1,entranceZ+2.2],[-6.9,houseDepth+3.1],[-1.5,houseDepth+5.6],
    [houseWidth*.64,houseDepth+5.9],[houseWidth+5.8,houseDepth+2.5],[houseWidth+5.8,entranceZ],
    [houseWidth+4,-4.9],[houseWidth*.5,-5.8],[-3.8,-4.9],[yard.west+1.25,yard.north+1.4],[yard.west+1.3,yard.south-1.6]];
  const petals=['#f0c1c4','#ddc5de','#e9d7ac','#eba99d'];
  beds.forEach(([x,z],j)=>{
    stage('pad',x,-.09,z,.99,.05,.74,'#667758',j);
    for(let i=0;i<14;i++) {
      const a=random()*Math.PI*2,r=Math.sqrt(random());
      const px=x+Math.cos(a)*r*.9,pz=z+Math.sin(a)*r*.7,h=.13+random()*.17;
      stage('leaf',px,h*.25,pz,.08,h,.09,'#708b69',a,0,.19);
      stage('post',px,h*.42,pz,.015,h,.015,'#586f57');
      if(i%3!==1) stage('stone',px,h-.03,pz,.066,.048,.066,petals[j%4],a);
    }
  });
  // Layer low foliage behind each flower bed, leaving the walking path clear.
  for(const [i,[x,z]] of beds.entries()){
    const facing=Math.atan2(z-houseDepth/2,x-houseWidth/2);
    for(let k=-1;k<=1;k++){
      const bx=x+.6*Math.cos(facing)-k*.35*Math.sin(facing);
      const bz=z+.6*Math.sin(facing)+k*.35*Math.cos(facing);
      stage('stone',bx,.12,bz,.37,.28,.32,['#728971','#899771','#718d7e'][(i+k+1)%3],facing+k);
    }
  }
  const lampSites=[[-1.3,entranceZ+1.24],[-6.55,houseDepth+1.5],[houseWidth+4.9,entranceZ+2.4],[2.6,-4.9]];
  for(const [x,z] of lampSites) {
    stage('post',x,.39,z,.1,.96,.1,'#544a50');
    stage('pad',x,.89,z,.17,.075,.17,'#51464a');
    stage('bulb',x,1.07,z,.19,.3,.19,'#ffe2aa');
    for(const sx of [-1,1]) for(const sz of [-1,1])
      stage('post',x+sx*.1,1.07,z+sz*.1,.025,.3,.025,'#55474a');
    stage('leaf',x,1.3,z,.21,.17,.21,'#594a50',.75);
  }
  let glass;
  for(const [kind,instances] of palette) {
    const material=new THREE.MeshStandardMaterial({roughness:.89});
    if(kind==='bulb') {material.emissive.set('#ffb86b');material.emissiveIntensity=.45;glass=material;}
    const batch=new THREE.InstancedMesh(geos[kind]??geos.post,material,instances.length);
    instances.forEach(([matrix,col],i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,col);});
    batch.castShadow=kind==='post';
    batch.receiveShadow=true;
    batch.computeBoundingSphere();
    scene.add(batch);
  }
  // Soft pools of light use one shared radial texture, with a real bulb only by the porch.
  const n=32, pixels=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
    const offset=(y*n+x)*4, d=Math.hypot((x+.5-n*.5)/(n*.5),(y+.5-n*.5)/(n*.5));
    pixels.set([255,197,139,Math.round(255*Math.pow(Math.max(0,1-d),2.8))],offset);
  }
  const texture=new THREE.DataTexture(pixels,n,n,THREE.RGBAFormat);
  texture.magFilter=texture.minFilter=THREE.LinearFilter;
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.needsUpdate=true;
  const glows=new THREE.Group();
  const glowMat=new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,opacity:.52,blending:THREE.AdditiveBlending});
  const glowPlane=new THREE.PlaneGeometry(3.8,3.8);
  for(const [x,z] of lampSites){
    const pool=new THREE.Mesh(glowPlane,glowMat);
    pool.rotation.x=-Math.PI/2;pool.position.set(x,-.023,z);glows.add(pool);
  }
  glows.visible=false;
  scene.add(glows);
  const porch=new THREE.PointLight('#ffd3a2',0,4.1,2);
  porch.position.set(-1.3,1.16,entranceZ+1.24);
  scene.add(porch);
  // Save only global illumination. Furniture and player-placed lights remain independent.
  const sky=scene.children.find(obj=>obj.isHemisphereLight);
  const sun=scene.children.find(obj=>obj.isDirectionalLight);
  const nightScale=.70;
  let restore, elapsed=0;
  function enterNight(){
    if(restore) return;
    restore={background:scene.background,fog:scene.fog,skyColor:sky?.color.clone(),ground:sky?.groundColor.clone(),
      skyPower:sky?.intensity,sunColor:sun?.color.clone(),sunPower:sun?.intensity,sunPosition:sun?.position.clone()};
    scene.background=new THREE.Color('#111422').multiplyScalar(nightScale);
    scene.fog=new THREE.FogExp2(new THREE.Color('#252033').multiplyScalar(nightScale),.024);
    if(sky){sky.color.set('#aebde5');sky.groundColor.set('#5d535e');sky.intensity=.46*nightScale;}
    if(sun){sun.color.set('#ff8883');sun.intensity=.65*nightScale;sun.position.copy(sun.target.position).addScaledVector(new THREE.Vector3(-39,21,entranceZ-3).sub(sun.target.position).normalize(),16);}
    glows.visible=true;glass.emissiveIntensity=.99;porch.intensity=2.25;elapsed=0;
  }
  function leaveNight(){
    if(!restore) return;
    scene.background=restore.background;scene.fog=restore.fog;
    if(sky){sky.color.copy(restore.skyColor);sky.groundColor.copy(restore.ground);sky.intensity=restore.skyPower;}
    if(sun){sun.color.copy(restore.sunColor);sun.intensity=restore.sunPower;sun.position.copy(restore.sunPosition);}
    glows.visible=false;glass.emissiveIntensity=.45;porch.intensity=0;restore=null;
  }
  function update(dt,effects=true) {
    if(!restore) return;
    elapsed+=dt;
    const dip=effects && elapsed%11<.3 ? Math.sin(elapsed*37)*.17 : 0;
    glass.emissiveIntensity=.99+dip;porch.intensity=2.25+dip;
  }
  function setEclipse(active){
    if(!restore)return;
    if(sky)sky.intensity=(active?.16:.46)*nightScale;
    if(sun)sun.intensity=(active?.19:.65)*nightScale;
    scene.fog.density=active?.038:.024;
  }
  return {enterNight,leaveNight,update,setEclipse};
}

export function buildCountryside(scene) {
  const terrain=block(98,.2,90,'#818f77');
  terrain.position.set(3,-.21,entranceZ);
  terrain.receiveShadow=true;
  scene.add(terrain);
  // Continuous foothills, ridgeline and back slope share vertices around the entire valley.
  const segments=144;
  const rings=[[29,-.48,'#818f77'],[33,1.2,'#85957c'],[37,3.5,'#768879'],
    [41,6.1,'#7b807e'],[45,9,'#8e8490'],[49,12,'#a899a6'],[56,5,'#837e91'],[62,-1,'#79798a']];
  const positions=[],colors=[],indices=[];
  for(const [band,[radius,height,tint]] of rings.entries()){
    for(let i=0;i<segments;i++){
      const theta=2*Math.PI*i/segments;
      const fold=.48*Math.cos(5*theta)+.28*Math.sin(9*theta+.7)+.24*Math.cos(17*theta-.3);
      const r=radius+1.4*Math.sin(6*theta+band*.27)+.6*Math.cos(13*theta);
      positions.push(3+r*Math.cos(theta),height>0?height*(1+.67*fold):height,entranceZ+r*Math.sin(theta));
      const color=new THREE.Color(tint).multiplyScalar(.97+.06*Math.sin(theta*8+band*.4));
      colors.push(color.r,color.g,color.b);
      if(band===rings.length-1) continue;
      const here=band*segments+i,next=band*segments+(i+1)%segments;
      indices.push(here,next,here+segments,next,next+segments,here+segments);
    }
  }
  const slopes=new THREE.BufferGeometry();
  slopes.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  slopes.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  slopes.setIndex(indices);slopes.computeVertexNormals();
  const foothills=new THREE.Mesh(slopes,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));
  foothills.receiveShadow=true;scene.add(foothills);
  const yard={west:-14,east:houseWidth+8,north:-8,south:houseDepth+8};
  const treeCount=42;
  const trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.09,.18,1,8),
    new THREE.MeshStandardMaterial({color:'#554756',roughness:1}),treeCount);
  const crowns=new THREE.InstancedMesh(new THREE.ConeGeometry(1,1,10,2),
    new THREE.MeshStandardMaterial({color:'#ffffff',roughness:1,flatShading:true}),treeCount*3);
  const treePose=new THREE.Object3D();
  for (let i=0;i<treeCount;i++) {
    const angle=i*2.39996;
    const x=3+Math.cos(angle)*(18+i%5*2.2);
    const z=entranceZ+Math.sin(angle)*(14+(i%7)*1.65);
    const height=2.8+(i%9)*.39;
    treePose.position.set(x,height*.26-.08,z);
    treePose.rotation.set(.04*Math.sin(i),angle,.04*Math.cos(i));
    treePose.scale.set(1,height*.55,1);
    treePose.updateMatrix();
    trunks.setMatrixAt(i,treePose.matrix);
    for (let tier=0;tier<3;tier++) {
      treePose.position.set(x+.08*Math.sin(i+tier),height*(.52+tier*.16),z);
      const width=height*(.26-tier*.052);
      treePose.scale.set(width,height*.45,width*.89);
      treePose.updateMatrix();
      crowns.setMatrixAt(i*3+tier,treePose.matrix);
      crowns.setColorAt(i*3+tier,new THREE.Color(['#455a55','#53665b','#657469'][(i+tier)%3]));
    }
  }
  scene.add(trunks,crowns);
  const edges=[
    ['x',yard.west,yard.north,yard.south,-1],
    ['z',yard.north,yard.west,yard.east,-1],
    ['x',yard.east,yard.north,yard.south,1],
    ['z',yard.south,yard.west,yard.east,1],
  ];
  function fenceDistance(x,z) {
    let min=Infinity;
    for(const [axis,line,from,to] of edges) {
      const along=axis==='x' ? z : x;
      min=Math.min(min,Math.hypot((axis==='x' ? x : z)-line,along-within(along,from,to)));
    }
    return min;
  }
  const meshWire=new THREE.LineBasicMaterial({color:'#bd95ab',transparent:true,opacity:.46});
  const fenceWire=[];
  const posts=new THREE.InstancedMesh(new THREE.BoxGeometry(.13,.98,.13),
    new THREE.MeshStandardMaterial({color:'#806373'}),edges.reduce((count,[,,from,to])=>count+Math.ceil((to-from)/1.15),0));
  const matrix=new THREE.Matrix4();
  let postIndex=0;
  for(const [axis,line,from,to] of edges) {
    const point=(at,y)=>axis==='x' ? [line,y,at] : [at,y,line];
    for(let at=from;at<to;at+=1.15) posts.setMatrixAt(postIndex++,matrix.makeTranslation(...point(at,.38)));
    for(const y of [.24,.69]) {
      const rail=block(axis==='x' ? .09 : to-from,.077,axis==='x' ? to-from : .09,'#624859');
      rail.position.set(...point((from+to)/2,y));
      scene.add(rail);
    }
    for(let at=from;at<to;at+=.29) {
      const end=Math.min(at+.52,to);
      fenceWire.push(...point(at,.12),...point(end,.84),...point(at,.84),...point(end,.12));
    }
  }
  posts.count=postIndex;
  scene.add(posts);
  scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',
    new THREE.Float32BufferAttribute(fenceWire,3)),meshWire));

  const stones=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),new THREE.MeshStandardMaterial({color:'#a29c9b',roughness:1}),48);
  for(let i=0;i<48;i++) {
    const a=i*2.39996, radius=20+3*Math.sin(i*1.3);
    treePose.position.set(3+Math.cos(a)*radius,.19,entranceZ+Math.sin(a)*radius);
    treePose.rotation.set(i*.18,a,0);
    treePose.scale.set(.55+(i%4)*.13,.33+(i%5)*.08,.62);
    treePose.updateMatrix();
    stones.setMatrixAt(i,treePose.matrix);
  }
  scene.add(stones);
  return {terrain,yard,edges,fenceDistance,meshWire,...dressGarden(scene,yard)};
}

