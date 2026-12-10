import * as THREE from 'three';

export const expansion = 1.25;
export const houseWidth = 11 * expansion;
export const houseDepth = 8.6 * expansion;
export const wallHeight = 2.95;
export const wallThickness = .16;
export const ceilingThickness = .12;
export const entranceZ = 4.38 * expansion;

export function block(width, height, depth, color) {
  return new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    new THREE.MeshStandardMaterial({color, flatShading: true}),
  );
}

function surfaceTexture(wood = false) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d');
  const pixels = context.createImageData(128, 128);
  let seed = 73;
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const roughness = (seed >>> 27) / 31;
    const grain = wood ? Math.sin(y * .75 + Math.sin(x * .039 + y * .11) * 1.6) : 0;
    const value = Math.round(250 - roughness * (wood ? 5 : 9) + grain * 3);
    const offset = (y * 128 + x) * 4;
    pixels.data.set([value, value, value, 255], offset);
  }
  context.putImageData(pixels, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function decorateEntrance(scene) {
  const porch = new THREE.Group();
  porch.position.z = entranceZ;
  scene.add(porch);
  const mat = block(.46, .025, .93, '#947165');
  mat.position.set(-.34, .002, 0);
  mat.receiveShadow = true;
  porch.add(mat);
  for (const z of [-.37, -.31, .31, .37]) {
    const stripe = block(.41, .002, .018, '#e5c9a4');
    stripe.position.set(-.34, .015, z);
    porch.add(stripe);
  }
  const petal = new THREE.IcosahedronGeometry(1, 0);
  const potGeometry = new THREE.CylinderGeometry(.205, .148, .24, 9);
  const soilGeometry = new THREE.CylinderGeometry(.183, .183, .03, 9);
  const sage = new THREE.MeshStandardMaterial({color: '#789573', roughness: .95, flatShading: true});
  const soil = new THREE.MeshStandardMaterial({color: '#7e6059', roughness: 1});
  const ceramic = new THREE.MeshStandardMaterial({color: '#d59b87', roughness: .82, flatShading: true});
  const blooms = ['#f2dba1', '#dba6b4', '#e7b78f'].map(color =>
    new THREE.MeshStandardMaterial({color, roughness: .91, flatShading: true}));
  for (const side of [-1, 1]) {
    const pot = new THREE.Group();
    pot.position.set(-.41, -.1, side * .96);
    porch.add(pot);
    const planter = new THREE.Mesh(potGeometry, ceramic);
    planter.position.y = .12;
    planter.castShadow = true;
    pot.add(planter);
    const fill = new THREE.Mesh(soilGeometry, soil);
    fill.position.y = .23;
    pot.add(fill);
    for (const [index, x, z, height] of [[0, -.09, -.055, .47], [1, .012, .069, .56], [2, .10, -.016, .42]]) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(.01, .015, height - .22, 5), sage);
      stem.position.set(x, (height + .22) / 2, z);
      pot.add(stem);
      const leaf = new THREE.Mesh(petal, sage);
      leaf.position.set(x + .05 * side, height - .09, z);
      leaf.scale.set(.082, .036, .027);
      leaf.rotation.z = .46 * side;
      pot.add(leaf);
      const bloom = new THREE.Mesh(petal, blooms[(index + Number(side > 0)) % blooms.length]);
      bloom.position.set(x, height, z);
      bloom.scale.set(.068, .053, .074);
      pot.add(bloom);
    }
  }
}

export function buildHouse(scene, colors) {
  const walls = [];
  const colliders = [];
  const doors = [];
  const height = wallHeight;
  const thickness = wallThickness;
  const doorwayHeight = 2.12;
  const plaster = surfaceTexture();
  const palettes = {bath: '#e8c9ba', closet: '#e7c6d2', game: '#cbd2ba',
    'bath-closet': '#f1d6cc', 'closet-game': '#d9cfdf'};
  function segment(id, axis, fixed, start, end, bottom = 0) {
    fixed *= expansion;
    start *= expansion;
    end *= expansion;
    const length = end - start;
    const horizontal = axis === 'x';
    const mesh = block(horizontal ? length : thickness, height - bottom,
      horizontal ? thickness : length, colors[id] ?? palettes[id] ?? '#f4ddc7');
    mesh.position.set(horizontal ? (start + end) / 2 : fixed,
      (height + bottom) / 2, horizontal ? fixed : (start + end) / 2);
    mesh.userData.wall = id;
    mesh.userData.paintAxis = axis;
    mesh.material.map = plaster;
    mesh.material.roughness = .95;
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    scene.add(mesh);
    walls.push(mesh);
    if (bottom === 0) {
      colliders.push(new THREE.Box3().setFromObject(mesh));
      const trim = block(horizontal ? length : thickness + .025, .085,
        horizontal ? thickness + .025 : length, '#f2dac8');
      trim.position.copy(mesh.position);
      trim.position.y = .0425;
      scene.add(trim);
    }
  }
  function wall(id, axis, fixed, start, end, opening) {
    if (!opening) {
      segment(id, axis, fixed, start, end);
      return;
    }
    segment(id, axis, fixed, start, opening[0]);
    segment(id, axis, fixed, opening[1], end);
    segment(id, axis, fixed, ...opening, doorwayHeight);
    const [from, to] = opening.map(value => value * expansion);
    const length = to - from;
    const horizontal = axis === 'x';
    const line = fixed * expansion;
    const frame = '#c59883';
    for (const end of [from, to]) {
      const post = block(.045, doorwayHeight, .045, frame);
      post.scale[horizontal ? 'z' : 'x'] = 4.1;
      post.position.set(horizontal ? end : line, doorwayHeight / 2, horizontal ? line : end);
      scene.add(post);
    }
    const lintel = block(horizontal ? length : .188, .075, horizontal ? .188 : length, frame);
    lintel.position.set(horizontal ? (from + to) / 2 : line, doorwayHeight, horizontal ? line : (from + to) / 2);
    scene.add(lintel);
    const hinge = new THREE.Group();
    hinge.position.set(horizontal ? from + .03 : line, 0, horizontal ? line : from + .03);
    const width = length - .06;
    const panel = block(width, doorwayHeight - .10, .064, id === 'west' ? '#ac7974' : '#d5a687');
    panel.position.set(width / 2, doorwayHeight / 2, 0);
    panel.castShadow = true;
    hinge.add(panel);
    for (const y of [.57, 1.49]) {
      const inset = block(width * .72, .65, .071, id === 'west' ? '#ba8a86' : '#e5ba9c');
      inset.position.set(width / 2, y, 0);
      hinge.add(inset);
    }
    for (const side of [-1, 1]) {
      const knob = block(.115, .042, .055, '#b68d58');
      knob.position.set(width - .15, 1.01, side * .055);
      hinge.add(knob);
    }
    const closedAngle = horizontal ? 0 : -Math.PI / 2;
    const openAngle = closedAngle + (id === 'west' ? -Math.PI / 2 : Math.PI / 2);
    hinge.rotation.y = closedAngle;
    hinge.userData.door = {id, closedAngle, openAngle, open: false, angle: closedAngle, bounds: new THREE.Box3()};
    scene.add(hinge);
    hinge.userData.door.bounds.setFromObject(hinge);
    doors.push(hinge);
  }
  wall('north', 'x', 0, 0, 11);
  wall('south', 'x', 8.6, 0, 11);
  wall('west', 'z', 0, 0, 8.6, [3.83, 4.93]);
  wall('east', 'z', 11, 0, 8.6);
  wall('bath-closet', 'z', 4.65, 0, 3.5);
  wall('closet-game', 'z', 6.2, 0, 3.5);
  wall('bath', 'x', 3.5, 0, 4.65, [3.43, 4.35]);
  wall('closet', 'x', 3.5, 4.65, 6.2);
  const closetX = 5.425 * expansion;
  const closetZ = 3.5 * expansion + .08;
  for (const side of [-1,1]) {
    const front = block(.89,2.24,.065,'#c29b81');
    front.position.set(closetX + side*.455,1.12,closetZ+.034);
    front.userData.wall = 'closet';
    scene.add(front);
    walls.push(front);
    const panel = block(.73,1.96,.021,'#d5b69d');
    panel.position.set(0,0,.043);
    front.add(panel);
    const knob = block(.024,.20,.035,'#937054');
    knob.position.set(-side*.33,-.045,.065);
    front.add(knob);
    colliders.push(new THREE.Box3().setFromObject(front));
  }
  wall('game', 'x', 3.5, 6.2, 11, [6.48, 7.4]);

  const floor = block(houseWidth, .18, houseDepth, '#ad795e');
  floor.position.set(houseWidth / 2, -.09, houseDepth / 2);
  floor.receiveShadow = true;
  scene.add(floor);
  const ceiling = block(houseWidth + thickness, ceilingThickness, houseDepth + thickness, '#f7e3d8');
  ceiling.castShadow = true;
  ceiling.position.set(houseWidth / 2, height + ceilingThickness/2, houseDepth / 2);
  scene.add(ceiling);
  const rows = 23;
  const span = houseDepth / rows;
  const shades = ['#c89570', '#d3a180', '#c18d70', '#d8aa87', '#cca07e'];
  const boards = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({roughness: .79, map: surfaceTexture(true)}), rows * 5);
  const board = new THREE.Object3D();
  boards.receiveShadow = true;
  let index = 0;
  for (let row = 0; row < rows; row++) {
    let start = 0;
    for (const end of [2, 5.1, 8.2, 11.3].map(x => x + (row % 3 - 1) * .65).concat(houseWidth)) {
      board.position.set((start + end) / 2, -.0015, (row + .5) * span);
      board.scale.set(end - start - .013, .004, span - .011);
      board.updateMatrix();
      boards.setMatrixAt(index, board.matrix);
      boards.setColorAt(index++, new THREE.Color(shades[(row * 3 + index * 2) % shades.length]));
      start = end;
    }
  }
  scene.add(boards);
  const garden = block(18, .16, 25, '#a6b694');
  garden.position.set(-9.02, -.18, entranceZ);
  garden.receiveShadow = true;
  scene.add(garden);
  for (let step = 0; step < 6; step++) {
    const stone = block(.58, .09, 1.22, step % 2 ? '#d8beb0' : '#e5ccba');
    stone.position.set(-.34 - step * .66, -.054, entranceZ);
    stone.rotation.y=Math.sin(step*2.8)*.075;
    stone.receiveShadow=true;
    scene.add(stone);
  }
  const foliage=new THREE.IcosahedronGeometry(1,1);
  const blade=new THREE.ConeGeometry(1,1,4);
  const tile=new THREE.CylinderGeometry(1,1,1,9);
  const stand=new THREE.Object3D();
  const batch=(geometry,parts) => {
    const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshStandardMaterial({flatShading:true,roughness:.95}),parts.length);
    parts.forEach(([x,y,z,w,h,d,color,tilt=0],index)=>{
      stand.position.set(x,y,z);
      stand.scale.set(w,h,d);
      stand.rotation.set(0,index*.71,tilt);
      stand.updateMatrix();
      mesh.setMatrixAt(index,stand.matrix);
      mesh.setColorAt(index,new THREE.Color(color));
    });
    mesh.receiveShadow=true;
    scene.add(mesh);
  };
  const shrubs=[], grasses=[], beds=[];
  for (const side of [-1,1]) {
    for (let i=0;i<14;i++) {
      const x=-.7-i*.66;
      const z=entranceZ+side*(i<6 ? 1.2+i*.14 : 3.5+Math.sin(i)*.75);
      beds.push([x,-.102,z,.64,.027,.49,i%2 ? '#849b6f' : '#93a879']);
      if (i%3===2) shrubs.push([x,.12,z,.35,.26,.35,i%2 ? '#718f72' : '#7d9d76']);
      for (let k=0;k<3;k++) {
        const px=x+Math.sin(i*2+k*5)*.37;
        const pz=z+Math.cos(i+k*2)*.27;
        const height=.2+.06*((i+k)%3);
        grasses.push([px,height/2-.09,pz,.028,height,.028,k%2 ? '#789b68' : '#8eab72',.25*Math.sin(k+side)]);
        if ((k+i)%3!==0) shrubs.push([px,height-.075,pz,.072,.052,.072,
          ['#e7a8b0','#d2bce5','#f5d193','#fff0d8'][(i+k+side+4)%4]]);
      }
    }
  }
  for (let i=0;i<22;i++) {
    const x=-3.9-i*.51;
    const z=entranceZ+(i%2 ? 1 : -1)*(1.2+Math.abs(Math.sin(i*4.9))*4);
    grasses.push([x,.005,z,.09,.21,.065,i%2 ? '#7d9e6b' : '#94ae74',.28*Math.cos(i)]);
  }
  batch(tile,beds);
  batch(blade,grasses);
  batch(foliage,shrubs);
  decorateEntrance(scene);
  for (const [x, z, height] of [[-4.1, entranceZ - 2.2, 2.7], [-5.8, entranceZ + 1.6, 3.7],
    [-8.7, entranceZ - .6, 3.2], [-9.7, entranceZ + 3.2, 4.1]]) {
    const trunk = block(.22, height * .53, .22, '#968068');
    trunk.position.set(x, height * .265 - .1, z);
    scene.add(trunk);
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(height * .32, 0),
      new THREE.MeshStandardMaterial({color: height > 3.5 ? '#a3af90' : '#c6b99b', flatShading: true}));
    crown.scale.y = 1.27;
    crown.position.set(x, height * .72, z);
    crown.castShadow = true;
    scene.add(crown);
    for (const side of [-1,1]) {
      const bough=new THREE.Mesh(foliage,crown.material);
      bough.position.set(x+side*height*.23,height*(side===1 ? .65 : .79),z+side*.32);
      bough.scale.set(height*.23,height*.27,height*.25);
      bough.castShadow=true;
      scene.add(bough);
    }
  }
  return {walls, colliders, floor, ceiling, doors};
}
