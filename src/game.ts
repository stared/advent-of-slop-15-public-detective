import { objects } from './objects';
import { finishes, reflectionShader } from './reflections';
import { makeRegister } from './register';
import { winter } from './weather';
import { sound } from './sound';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildRoom } from './world';
import { makeTextures } from './surfaces';
import skyline from './warsaw.jpg';
import lighting from './light.bin?url';

export type Action = { label: string; use: () => void; read?: boolean };
export type Controls = {
  actions: Record<string, Action>;
  hasAdapter: boolean;
  hasDrive: boolean;
  calendar: boolean;
  letters: boolean;
  backup: boolean;
  sealed: boolean;
  crossed: Set<string>;
  signed: boolean;
  update: () => void;
  guidance: () => string;
  deliver: () => void;
  mount: () => void;
  supply: (target: string, powered: boolean) => void;
};

export async function play(view: HTMLElement, state: Controls) {
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  const canvas = renderer.domElement;
  canvas.setAttribute(
    'aria-label',
    'Marta’s study. Walk with WASD, click empty space for mouse look, Escape releases the mouse, investigate with E or click.',
  );
  canvas.tabIndex = 0;
  view.prepend(canvas);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(54, 1, 0.025, 20);
  camera.position.set(-0.04, 1.51, 2.61);
  camera.rotation.order = 'YXZ';
  camera.rotation.x = -0.135;
  const [images, light] = await Promise.all([
    makeTextures(),
    fetch(lighting)
      .then((r) => r.arrayBuffer())
      .then((b) => new Uint8Array(b)),
  ]);
  const sky = await new T.TextureLoader().loadAsync(skyline);
  sky.colorSpace = T.SRGBColorSpace;
  sky.wrapS = T.MirroredRepeatWrapping;
  sky.repeat.set(3.92, 1);
  sky.offset.x = 0.18;
  // Preserve the skyline at eye level and continue the lower storeys below the sill.
  sky.wrapT = T.MirroredRepeatWrapping;
  const city = new T.CylinderGeometry(11, 11, 33, 80, 30, true);
  const cityUV = city.attributes.uv!;
  for (let i = 0; i < cityUV.count; i++) {
    const v = (cityUV.getY(i) - 0.5) * 3 + 0.5;
    cityUV.setY(i, v < 0 ? -0.23 * Math.tanh(-v / 0.28) : Math.min(v, 1.13));
  }
  const panorama = new T.Mesh(city, new T.MeshBasicMaterial({ map: sky, side: T.BackSide, color: 0xd9eeff }));
  panorama.position.set(0, 2.38, 2.25);
  scene.add(panorama);
  scene.background = new T.Color('#687b8f');
  const motes = new Float32Array(3000);
  for (let i = 0; i < motes.length; i += 3) {
    motes[i] = Math.random() * 4 - 2;
    motes[i + 1] = Math.random() * 2.75;
    motes[i + 2] = Math.random() * 4;
  }
  const dust = new T.Points(
    new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(motes, 3)),
    new T.PointsMaterial({
      color: 0xe9dbbc,
      size: 0.003,
      opacity: 0.23,
      transparent: true,
      depthWrite: false,
    }),
  );
  scene.add(dust);
  const weather = winter(scene, images.get('glass')!);
  const parts = buildRoom();
  const groups = new Map<string, T.BufferGeometry[]>();
  const targets: Record<string, T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>[]> = {};
  const screens: Record<string, T.MeshLambertMaterial> = {};
  const circuit = { value: 1 };
  const bulbs: T.MeshLambertMaterial[] = [];
  let mains = true;
  let offset = 0;
  for (const { geo, finish, id } of parts) {
    const c = geo.attributes.position!.count,
      pixels = new Float32Array(c * 3),
      lit = new Float32Array(c * 3),
      albedo = new Float32Array(c * 3);
    const tint = new T.Color(finish.startsWith('#') ? finish : finish === 'plaster' ? '#ddd5c5' : '#ffffff');
    const fixed = finish === 'strip';
    const color = tint.toArray();
    const isColor = finish.startsWith('#');
    const uv = geo.attributes.uv!,
      p = geo.attributes.position!,
      n = geo.attributes.normal!;
    for (let i = 0; i < c; i++) {
      for (let j = 0; j < 3; j++) {
        const ambient = (light[offset + j]! / 127.5) ** 2;
        const lamps = (light[offset + 3 + j]! / 127.5) ** 2;
        const lift = id === 'adapter' ? 0.5 : id === 'drawer' ? 0.15 : id === 'drive' ? 0.18 : 0;
        albedo[i * 3 + j] = color[j]!;
        pixels[i * 3 + j] = fixed ? 0.04 : ambient + lift * 0.43;
        lit[i * 3 + j] = fixed ? 0.5 : lamps + lift;
      }
      offset += 6;
      if (['wall', 'floor', 'oak', 'rug'].includes(finish)) {
        const u = Math.abs(n.getX(i)) > 0.7 ? p.getZ(i) : p.getX(i);
        const v = Math.abs(n.getY(i)) > 0.7 ? p.getZ(i) : p.getY(i);
        const scale = finish === 'oak' ? 1.1 : finish === 'wall' ? 2.4 : 2.1;
        uv.setXY(i, u / scale, v / scale);
      }
    }
    geo.setAttribute('lampColor', new T.BufferAttribute(lit, 3));
    geo.setAttribute('daylight', new T.BufferAttribute(pixels, 3));
    geo.setAttribute('color', new T.BufferAttribute(albedo, 3));
    const key = id + ':' + (isColor ? 'solid' : finish);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(geo);
  }
  if (offset !== light.length) throw new Error('Room geometry changed. Rebuild lighting.');
  for (const [key, geos] of groups) {
    const [id = '', finish = ''] = key.split(':');
    const material = new T.MeshLambertMaterial({ map: images.get(finish) ?? null, vertexColors: true });
    if (finish === 'wool') material.side = T.DoubleSide;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.circuit = circuit;
      shader.uniforms.polish = { value: finishes[finish] ?? 0 };
      shader.uniforms.wear = { value: images.get('grime')! };
      shader.vertexShader =
        'varying vec3 vRoom; attribute vec3 lampColor,daylight; varying vec2 vSurface; uniform float circuit; varying vec3 vBaked;\n' +
        shader.vertexShader.replace(
          '#include <color_vertex>',
          '#include <color_vertex>\n vRoom=(modelMatrix*vec4(position,1.)).xyz; vBaked=daylight+lampColor*circuit; vSurface=position.xy+position.z*vec2(.31,.77);',
        );
      // Baked irradiance modulates indirect light only. The flashlight has its own shadows.
      shader.fragmentShader =
        reflectionShader +
        'varying vec3 vBaked; varying vec2 vSurface; uniform sampler2D wear;\n' +
        shader.fragmentShader.replace(
          '#include <lights_fragment_end>',
          '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= vBaked; reflectedLight.directDiffuse /= 1.+1.35*reflectedLight.directDiffuse;',
        );
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        float abrasion = texture2D(wear,vSurface*1.6).r;
        float flecks = texture2D(wear,vSurface*5.7).r;
        float patina = smoothstep(.33,.86,abrasion*.7+flecks*.3);
        outgoingLight *= .87+.34*abrasion;
        outgoingLight += vec3(.38,.34,.275)*patina*(.06+.29*min(vBaked,vec3(1.0)));
        if(polish>0.)outgoingLight+=glint(inverseTransformDirection(normal,viewMatrix),abrasion);
        #include <opaque_fragment>
      `,
      );
    };
    if (finish === 'crest') material.alphaTest = 0.5;
    if (finish === 'pet') {
      material.userData.pet = true;
      material.transparent = true;
      material.side = T.DoubleSide;
      material.depthWrite = false;
      material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
          vec3 eye=normalize(vViewPosition);
          vec3 ray=reflect(-eye,normal);
          float rim=pow(1.-abs(dot(eye,normal)),2.);
          float pane=smoothstep(.55,.95,-ray.x)*smoothstep(-.4,.15,ray.y);
          float glint=pow(max(0.,dot(ray,normalize(vec3(.71,.34,.68)))),36.);
          float strip=pow(max(0.,1.-abs(ray.x+.76)),28.);
          float shine=.55*pane+.72*glint+.56*strip;
          outgoingLight=mix(vec3(.064,.31,.36),vec3(.02,.115,.16),rim)
             +vec3(.75,.95,1.)*shine+emissive;
          diffuseColor.a=min(.92,.165+.56*rim+.64*shine);
          #include <opaque_fragment>
        `,
        );
      };
    }
    if (finish === 'strip' || finish === 'shade') {
      bulbs.push(material);
      material.emissive.setRGB(1, 0.42, 0.12);
    }
    if (finish === 'computer' || finish === 'phoneScreen') {
      material.color.set('#11141a');
      screens[id] = material;
    }
    const geometry = mergeGeometries(geos)!;
    const mesh = new T.Mesh(geometry, material);
    geometry.computeBoundingSphere();
    mesh.name = id;
    mesh.castShadow = mesh.receiveShadow = finish !== 'pet';
    if (finish === 'pet') mesh.renderOrder = 2;
    scene.add(mesh);
    if (id) (targets[id] ??= []).push(mesh);
  }
  const inspect = objects(targets);
  state.actions.bottle = {
    label: 'Cisowianka · 1.5 L',
    use() {
      this.read = true;
      inspect('bottle');
    },
  };
  state.actions.gamepad = {
    label: 'Spare controller',
    use() {
      this.read = true;
      inspect('gamepad');
    },
  };

  const register = makeRegister(state);
  scene.add(register.sheet);
  targets.paper0!.push(register.sheet);
  scene.add(new T.AmbientLight(0xffffff, Math.PI));
  const beam = new T.SpotLight(0xffefd8, 13, 6, 0.393, 0.82);
  beam.castShadow = true;
  beam.shadow.camera.near = 0.04;
  beam.shadow.mapSize.set(1024, 1024);
  beam.shadow.bias = -0.0002;
  beam.shadow.normalBias = 0.002;
  beam.position.set(0.13, -0.09, 0);
  beam.target.position.set(0, 0, -2);
  camera.add(beam, beam.target);
  scene.add(camera);
  beam.visible = false;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const glow = document.createElement('canvas');
  glow.width = glow.height = 128;
  const ctx = glow.getContext('2d')!,
    gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, '#ffd991a0');
  gradient.addColorStop(0.24, '#ffb25a46');
  gradient.addColorStop(1, '#ff8e3500');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const flare = new T.Sprite(
    new T.SpriteMaterial({ map: new T.CanvasTexture(glow), blending: T.AdditiveBlending, depthWrite: false }),
  );
  flare.position.set(-0.64, 1.25, 0.56);
  flare.scale.set(0.73, 0.41, 1);
  scene.add(flare);
  // Blended contact shadows where small props meet the desk.
  const shade = document.createElement('canvas');
  shade.width = shade.height = 128;
  const sh = shade.getContext('2d')!,
    fade = sh.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, '#000d');
  fade.addColorStop(0.42, '#0009');
  fade.addColorStop(1, '#0000');
  sh.fillStyle = fade;
  sh.fillRect(0, 0, 128, 128);
  const contact = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(shade),
    transparent: true,
    depthWrite: false,
  });
  for (const [x, z, w, d] of [
    [-0.258, 0.392, 0.25, 0.19],
    [-0.44, 0.24, 0.21, 0.21],
    [-0.8, 0.32, 0.4, 0.4],
    [-0.515, 0.63, 0.18, 0.31],
    [-0.11, 0.61, 0.48, 0.41],
    [0.36, 0.34, 0.72, 0.52],
    [0.668, 0.598, 0.64, 0.412],
    [0.65, 0.34, 0.16, 0.22],
  ] as const) {
    const shadow = new T.Mesh(new T.PlaneGeometry(w, d), contact);
    shadow.position.set(x, 0.78035, z);
    shadow.rotation.x = -Math.PI / 2;
    scene.add(shadow);
  }
  const driveShadow = new T.Mesh(new T.PlaneGeometry(0.246, 0.161), contact);
  driveShadow.rotation.x = -Math.PI / 2;
  driveShadow.position.set(-1.922, 0.929, 3.238);
  scene.add(driveShadow);
  const cables: Record<string, T.Mesh> = {};
  for (const id of ['phone', 'laptop']) {
    const coords =
      id === 'phone'
        ? [
            [-0.5, 0.792, 0.71],
            [-0.48, 0.788, 0.77],
            [-0.65, 0.788, 0.813],
            [-0.67, 0.68, 0.85],
            [-0.655, 0.14, 0.76],
            [-0.69, 0.06, 0.24],
          ]
        : [
            [0.122, 0.793, 0.35],
            [0.06, 0.788, 0.317],
            [0.034, 0.786, 0.08],
            [0.032, 0.79, 0.022],
          ];
    const geo = new T.TubeGeometry(
      new T.CatmullRomCurve3(coords.map((p) => new T.Vector3(...p))),
      48,
      0.0045,
      6,
    );
    const cable = new T.Mesh(geo, new T.MeshLambertMaterial({ color: '#211c19' }));
    cable.visible = false;
    scene.add(cable);
    cables[id] = cable;
  }
  const screenGlow = new T.PointLight(0xb9dbff, 0, 0.68);
  screenGlow.position.set(0.332, 0.913, 0.331);
  scene.add(screenGlow);
  state.supply = (id, on) => {
    if (id === 'laptop') screenGlow.intensity = on ? 0.031 : 0;
    if (id === 'laptop') sound?.power(on);
    else sound?.click();
    const mat = screens[id]!;
    mat.emissiveMap = on ? images.get(id === 'phone' ? 'mobile' : 'on')! : null;
    mat.emissive.set(on ? 0xffffff : 0);
    mat.needsUpdate = true;
    cables[id]!.visible = on;
  };
  state.mount = () => {
    driveShadow.visible = true;
    driveShadow.position.set(0.645, 0.781, 0.173);
    sound?.drive();
    for (const obj of targets.drive!) {
      obj.position.set(2.567, -0.131, -3.065);
      obj.visible = true;
    }
    const cable = new T.Mesh(
      new T.TubeGeometry(
        new T.CatmullRomCurve3([
          new T.Vector3(0.536, 0.793, 0.236),
          new T.Vector3(0.573, 0.797, 0.239),
          new T.Vector3(0.629, 0.797, 0.213),
        ]),
        18,
        0.003,
        6,
      ),
      new T.MeshLambertMaterial({ color: '#1e1814' }),
    );
    scene.add(cable);
  };
  state.actions.drive = {
    label: 'Backup drive',
    use() {
      lift('drive');
      driveShadow.visible = false;
      state.hasDrive = true;
      sound?.click();
      targets.drive!.forEach((m) => (m.visible = false));
      message('Backup drive picked up · Connect it at the laptop');
    },
  };
  const hint = view.querySelector<HTMLElement>('.hint')!;
  const help = view.querySelector<HTMLButtonElement>('.help')!;
  const instructions = view.querySelector<HTMLElement>('.instructions')!;
  const controls = instructions.innerHTML;
  help.onclick = () => {
    const expanded = !instructions.hidden && help.getAttribute('aria-expanded') === 'true';
    help.setAttribute('aria-expanded', String(!expanded));
    instructions.hidden = expanded;
    instructions.innerHTML =
      controls + '<br>R or ← → turn over · E take · Esc put down<br>' + state.guidance();
    timeout = 0;
  };
  let timeout = 0,
    notice = '';
  function message(text: string) {
    notice = text;
    timeout = performance.now() + 2600;
  }
  const letter = new T.Mesh(
    new T.BoxGeometry(0.21, 0.003, 0.104),
    new T.MeshLambertMaterial({ color: '#c0bba9' }),
  );
  const flap = document.createElement('canvas');
  flap.width = 512;
  flap.height = 256;
  const paper = flap.getContext('2d')!;
  const fold = paper.createLinearGradient(0, 0, 0, 256);
  fold.addColorStop(0, '#d7cdb6');
  fold.addColorStop(0.58, '#fcf3dc');
  fold.addColorStop(0.59, '#998e79');
  fold.addColorStop(0.63, '#e1dac6');
  fold.addColorStop(1, '#eee4c9');
  paper.fillStyle = fold;
  paper.fillRect(0, 0, 512, 256);
  paper.fillStyle = '#283957';
  paper.font = '600 51px Caveat';
  paper.fillText('4B   /   Marking unit 06', 45, 92);
  const texture = new T.CanvasTexture(flap);
  texture.colorSpace = T.SRGBColorSpace;
  const face = new T.Mesh(
    new T.PlaneGeometry(0.21, 0.104),
    new T.MeshLambertMaterial({ map: texture, color: '#cfc8ba' }),
  );
  face.rotation.x = -Math.PI / 2;
  face.rotation.z = Math.PI;
  face.position.y = 0.0016;
  letter.add(face);
  letter.rotation.y = -0.065;
  letter.visible = false;
  letter.position.set(-1.01, 0.036, 3.911);
  scene.add(letter);
  const spillCanvas = document.createElement('canvas');
  spillCanvas.width = 256;
  spillCanvas.height = 256;
  const spillCtx = spillCanvas.getContext('2d')!;
  const spillData = spillCtx.createImageData(256, 256);
  for (let i = 0; i < 256 * 256; i++) {
    const d = Math.abs((i % 256) - 128) / 128;
    const depth = Math.floor(i / 256) / 255;
    spillData.data.set([255, 159, 61, 226 * depth ** 2 * Math.min(1, (1 - d) * 6)], i * 4);
  }
  spillCtx.putImageData(spillData, 0, 0);
  const spill = new T.Mesh(
    new T.PlaneGeometry(1.09, 1.35),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(spillCanvas),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  spill.rotation.x = -Math.PI / 2;
  spill.position.set(-1.007, 0.014, 3.664);
  scene.add(spill);
  const gap = new T.Mesh(
    new T.PlaneGeometry(0.984, 0.018),
    new T.MeshBasicMaterial({ color: 0xffc689, transparent: true, opacity: 0 }),
  );
  gap.rotation.y = Math.PI;
  gap.position.set(-1.007, 0.009, 4.297);
  scene.add(gap);
  const hall = new T.PointLight(0xff9d55, 0, 1.6);
  hall.position.set(-1.01, 0.052, 4.19);
  scene.add(hall);
  state.actions.switch = {
    label: 'Turn room lights off',
    use() {
      mains = !mains;
      this.label = mains ? 'Turn room lights off' : 'Turn room lights on';
      sound?.switch(mains);
    },
  };
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let delivered = false,
    elapsed = 0,
    reply = false,
    lightInHall = false,
    lookDown = false;
  let footfall = false;
  let startedSlide = false;
  state.actions.door = {
    label: 'Knock',
    use() {
      if (delivered && elapsed < 6.5) return;
      if (!state.sealed || delivered) {
        sound?.knock();
        return;
      }
      delivered = true;
      state.deliver();
      lookDown = !reduceMotion;
      elapsed = lookDown ? -0.82 : 0;
      view.classList.add('delivering');
      this.label = 'Knock';
      this.read = true;
    },
  };
  let drawer = false,
    extend = 0;
  state.actions.drawer = {
    label: 'Open drawer',
    use() {
      if (!drawer && camera.position.x > 0.34 && camera.position.z < 1.38) {
        message('Step back to open the drawer');
        return;
      }
      drawer = !drawer;
      sound?.drawer(drawer);
      this.label = drawer ? 'Close drawer' : 'Open drawer';
      if (drawer && !state.hasAdapter) message('Laptop charger');
    },
  };
  state.actions.adapter = {
    label: 'Laptop charger',
    use() {
      lift('adapter');
      state.hasAdapter = true;
      sound?.click();
      targets.adapter!.forEach((m) => (m.visible = false));
      drawer = false;
      state.actions.drawer!.label = 'Open drawer';
      message('65 W charger picked up');
    },
  };
  const ray = new T.Raycaster();
  const cursor = new T.Vector2();
  const pressed = new Set<string>();
  const stick = new T.Vector2();
  const pad = view.querySelector<HTMLElement>('.pad')!;
  let selected = '',
    yaw = 0,
    pitch = -0.135,
    walk = 0;
  let drag: { id: number; x: number; y: number; amount: number } | undefined;
  const blockers = parts.map(({ proxy, id }) => {
    const mesh = new T.Mesh(proxy);
    mesh.name = id;
    proxy.computeBoundingBox();
    return mesh;
  });
  const drawerParts = blockers.filter((m) => m.name === 'adapter' || m.name === 'drawer');
  // Clear a line to the object before reaching for it. Steering always cancels an approach.
  const approach = {
    id: '',
    origin: new T.Vector3(),
    destination: new T.Vector3(),
    yaw: 0,
    pitch: 0,
    turn: 0,
    tilt: 0,
    elapsed: 0,
    duration: 1,
  };
  function approachItem(id: string, target: T.Vector3) {
    const from = camera.position;
    const dest = target.clone();
    dest.y = from.y;
    dest.lerp(from, Math.min(1, 0.79 / from.distanceTo(dest)));
    if (id === 'door') dest.set(-1.01, from.y, 3.43);
    for (let i = 1; i <= 16; i++) {
      const p = from.clone().lerp(dest, i / 16);
      if (!clear(p.x, p.z)) {
        message('Move around the furniture to reach it.');
        return;
      }
    }
    const turn = Math.atan2(dest.x - target.x, dest.z - target.z) - yaw;
    approach.origin.copy(from);
    approach.destination.copy(dest);
    Object.assign(approach, {
      id,
      elapsed: 0,
      yaw,
      pitch,
      duration: Math.max(0.35, dest.distanceTo(from) / 1.32),
      turn: Math.atan2(Math.sin(turn), Math.cos(turn)),
      tilt:
        (id === 'door'
          ? -0.53
          : Math.atan2(target.y - dest.y, Math.hypot(target.x - dest.x, target.z - dest.z))) - pitch,
    });
    cursor.set(0, 0);
  }
  let lifted: T.Group | undefined,
    liftTime = 0;
  const liftFrom = new T.Vector3();
  function lift(id: string) {
    if (reduceMotion) return;
    const g = new T.Group();
    g.position.set(
      id === 'drive' ? -1.922 : 0.8,
      id === 'drive' ? 0.94 : 0.628,
      id === 'drive' ? 3.238 : 0.551 + extend,
    );
    liftFrom.copy(g.position);
    for (const obj of targets[id]!) {
      const copy = obj.clone();
      copy.position.sub(g.position);
      g.add(copy);
    }
    scene.add(g);
    liftTime = 0;
    lifted = g;
  }
  function updateLift(dt: number) {
    if (!lifted) return;
    liftTime += dt;
    const loc = new T.Vector3(0.08, -0.05, -0.38);
    loc.y -= 0.53 * T.MathUtils.smoothstep(liftTime, 0.56, 0.94);
    loc.applyMatrix4(camera.matrixWorld);
    const f = T.MathUtils.smoothstep(liftTime, 0, 0.49);
    lifted.position.lerpVectors(liftFrom, loc, f);
    lifted.position.y += 0.125 * Math.sin(Math.PI * f);
    lifted.quaternion
      .identity()
      .slerp(
        camera.quaternion.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(1.11, 0.16, -0.14))),
        f,
      );
    if (liftTime > 0.94) {
      scene.remove(lifted);
      lifted = undefined;
    }
  }
  const reachPoint = new T.Vector3(),
    probe = new T.Vector2();
  const touch = matchMedia('(pointer:coarse)').matches;
  function trace(position: T.Vector2) {
    ray.setFromCamera(position, camera);
    ray.far = 4.8;
    return ray
      .intersectObjects(blockers, false)
      .find(
        (h) =>
          (h.object.name !== 'paper3' || !state.sealed) &&
          (h.object.name !== 'adapter' || !state.hasAdapter) &&
          (h.object.name !== 'drive' || !state.hasDrive),
      );
  }
  function pick() {
    const direct = trace(cursor);
    if (direct?.object.name && direct.object.name !== 'drawer') return direct;
    // Small targets get a little tolerance, but only when their centre is actually visible.
    for (const id of ['adapter', 'drive', 'phone', 'switch']) {
      if ((id === 'adapter' && (!drawer || state.hasAdapter)) || (id === 'drive' && state.hasDrive)) continue;
      const mesh = targets[id]![0]!;
      reachPoint.copy(mesh.geometry.boundingSphere!.center).add(mesh.position).project(camera);
      if (reachPoint.z > 1 || reachPoint.z < 0) continue;
      const px = ((cursor.x - reachPoint.x) * innerWidth) / 2,
        py = ((cursor.y - reachPoint.y) * innerHeight) / 2;
      if (Math.hypot(px, py) > (touch ? 36 : 20)) continue;
      const hit = trace(probe.set(reachPoint.x, reachPoint.y));
      if (hit?.object.name === id) return hit;
    }
    return direct;
  }
  function use() {
    const hit = pick();
    const id = hit?.object.name;
    approach.id = '';
    timeout = 0;
    help.setAttribute('aria-expanded', 'false');
    instructions.hidden = true;
    if (id && state.actions[id]) {
      if (!reduceMotion && id === 'door' && state.sealed && !delivered) {
        approachItem(id, new T.Vector3(-1.01, 0.024, 4.3));
      } else {
        if (id === 'adapter' || id === 'drive') {
          inspect(id, () => {
            if (!reduceMotion && hit.distance > 1.46) approachItem(id, hit.point);
            else state.actions[id]!.use();
          });
        } else state.actions[id].use();
        const opened = document.querySelector<HTMLDialogElement>('dialog[open]');
        if (opened && locked()) {
          document.exitPointerLock();
          opened.addEventListener(
            'close',
            () => {
              if (document.hasFocus() && !modal()) mouseLook();
            },
            { once: true },
          );
        }
        if (opened && !reduceMotion) {
          const x = cursor.x * innerWidth * 0.42,
            y = -cursor.y * innerHeight * 0.42;
          opened.animate(
            [
              {
                opacity: 0.32,
                transform: `translate(${x}px,${y}px) perspective(840px) rotateX(${Math.max(0, -cursor.y) * 52}deg) scale(.22)`,
              },
              { opacity: 1, transform: 'none' },
            ],
            { duration: 280, easing: 'cubic-bezier(.16,.76,.32,1)' },
          );
        }
      }
    }
  }
  const scan = view.querySelector<HTMLButtonElement>('.scan')!;
  let scanTime = 0;
  function illuminate() {
    sound?.click();
    scanTime = performance.now() + 3600;
    instructions.hidden = true;
  }
  scan.onclick = illuminate;
  function lightSwitch() {
    sound?.click();
    beam.visible = !beam.visible;
    lightButton.setAttribute('aria-pressed', String(beam.visible));
  }
  const lightButton = view.querySelector<HTMLButtonElement>('.light')!;
  lightButton.onclick = lightSwitch;
  function modal() {
    return !!document.querySelector('dialog[open]');
  }
  window.addEventListener('keydown', (e) => {
    if (modal() || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (!e.repeat) {
      if (k === 'e' || (k === 'enter' && document.activeElement?.tagName !== 'BUTTON')) use();
      if (k === 'f') lightSwitch();
      if (k === 'l' && !locked()) mouseLook();
      if (k === 'h') help.click();
      if (k === ' ' && document.activeElement?.tagName !== 'BUTTON') {
        e.preventDefault();
        illuminate();
      }
      if (k === 'escape') approach.id = '';
    }
    if (['w', 'a', 's', 'd', 'arrowright', 'arrowleft', 'arrowup', 'arrowdown'].includes(k)) {
      e.preventDefault();
      approach.id = '';
      lookDown = false;
      pressed.add(k);
      cursor.set(0, 0);
      instructions.hidden = true;
    }
  });
  window.addEventListener('keyup', (e) => pressed.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => {
    pressed.clear();
    stick.set(0, 0);
  });
  const locked = () => document.pointerLockElement === canvas;
  function mouseLook() {
    canvas.focus();
    if (!canvas.requestPointerLock) {
      message('Drag the room or use the arrow keys');
      return;
    }
    canvas.requestPointerLock()?.catch(() => message('Click empty space to resume mouse look'));
  }
  document.addEventListener('pointerlockchange', () => {
    drag = undefined;
    cursor.set(0, 0);
    view.classList.toggle('aiming', locked());
    instructions.hidden = true;
    if (locked()) message('Click to inspect · Esc releases mouse');
    else timeout = 0;
  });
  document.addEventListener('mousemove', (e) => {
    if (!locked() || modal() || (!e.movementX && !e.movementY)) return;
    approach.id = '';
    lookDown = false;
    yaw -= e.movementX * 0.0026;
    pitch -= e.movementY * 0.0026;
    cursor.set(0, 0);
  });
  function at(e: PointerEvent) {
    cursor.set((2 * e.clientX) / innerWidth - 1, 1 - (2 * e.clientY) / innerHeight);
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || locked()) return;
    canvas.setPointerCapture(e.pointerId);
    at(e);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, amount: 0 };
  };
  canvas.onpointermove = (e) => {
    if (locked()) return;
    if (!drag) {
      at(e);
      return;
    }
    if (drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    // Measure the initial drag from pointer-down, even for many subpixel events.
    if (drag.amount <= 5) drag.amount = Math.hypot(dx, dy);
    if (drag.amount > 5) {
      drag.x = e.clientX;
      drag.y = e.clientY;
      approach.id = '';
      lookDown = false;
      yaw += dx * 0.004;
      pitch += dy * 0.004;
      cursor.set(0, 0);
      instructions.hidden = true;
    }
  };
  canvas.onpointerup = (e) => {
    if (locked()) {
      if (e.button === 0) use();
      return;
    }
    if (drag?.id === e.pointerId && drag.amount <= 5) {
      at(e);
      if (e.pointerType === 'mouse' && !pick()?.object.name) mouseLook();
      else use();
    }
    drag = undefined;
  };
  canvas.onpointercancel = () => (drag = undefined);
  canvas.onpointerleave = () => {
    if (!drag) cursor.set(0, 0);
  };
  function joystick(e: PointerEvent) {
    approach.id = '';
    lookDown = false;
    const r = pad.getBoundingClientRect();
    stick
      .set(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1)
      .clampLength(0, 1);
    pad.style.setProperty('--dx', stick.x * 28 + 'px');
    pad.style.setProperty('--dy', stick.y * 28 + 'px');
  }
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId);
    joystick(e);
    instructions.hidden = true;
  };
  pad.onpointermove = (e) => {
    if (pad.hasPointerCapture(e.pointerId)) joystick(e);
  };
  pad.onlostpointercapture = () => {
    stick.set(0, 0);
    pad.removeAttribute('style');
  };
  function resize() {
    camera.aspect = innerWidth / innerHeight;
    camera.fov = camera.aspect < 1 ? 72 : 54;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(1.7, devicePixelRatio));
    renderer.setSize(innerWidth, innerHeight);
    if (modal()) renderer.render(scene, camera);
  }
  resize();
  window.addEventListener('resize', resize);
  function clear(x: number, z: number) {
    return (
      Math.abs(x) < 1.9 &&
      z > 0.69 &&
      z < 4.08 &&
      !(x < 1.285 && x > -1.27 && z < 1.045) &&
      !(x > 0.35 && x < 1.28 && z < 1.38 && extend > 0.08) &&
      !(x > 1.17 && z > 1.47) &&
      !(x < -1.55 && z > 2.2) &&
      Math.hypot(x + 0.99, z - 1.36) > 0.55
    );
  }
  let prev = performance.now(),
    kneel = 0;
  function frame(now: number) {
    const dt = Math.min(0.06, (now - prev) / 1000);
    prev = now;
    if (modal()) {
      pressed.clear();
      approach.id = '';
      return;
    }
    const k = (s: string) => Number(pressed.has(s));
    yaw += dt * 1.72 * (k('arrowleft') - k('arrowright'));
    pitch = T.MathUtils.clamp(pitch + dt * 1.45 * (k('arrowup') - k('arrowdown')), -1.38, 1.25);
    if (lookDown && elapsed < 0) {
      const blend = 1 - Math.exp(-dt * 5.7);
      const z = camera.position.z;
      const desired = Math.atan2(camera.position.x + 1.01, z - 4.18);
      const delta = desired - yaw;
      yaw += Math.atan2(Math.sin(delta), Math.cos(delta)) * blend;
      pitch += (-Math.atan2(0.62, Math.hypot(camera.position.x + 1.01, 4.18 - z)) - pitch) * blend;
    }

    const move = new T.Vector2(k('d') - k('a') + stick.x, k('s') - k('w') + stick.y).clampLength(0, 1);
    move.rotateAround(new T.Vector2(), -yaw).multiplyScalar(dt * 1.57);
    const pos = camera.position;
    const oldX = pos.x,
      oldZ = pos.z;
    if (approach.id) {
      approach.elapsed += dt;
      const t = T.MathUtils.smoothstep(approach.elapsed, 0, approach.duration);
      pos.lerpVectors(approach.origin, approach.destination, t);
      yaw = approach.yaw + approach.turn * t;
      pitch = approach.pitch + approach.tilt * t;
      if (t >= 1) {
        state.actions[approach.id]!.use();
        approach.id = '';
      }
    }
    camera.rotation.set(pitch, yaw, 0, 'YXZ');

    if (clear(pos.x + move.x, pos.z)) pos.x += move.x;
    if (clear(pos.x, pos.z + move.y)) pos.z += move.y;
    const previousStep = Math.floor(walk / 0.59);
    walk += Math.hypot(pos.x - oldX, pos.z - oldZ);
    if (Math.floor(walk / 0.59) > previousStep)
      sound?.step(pos.x > -1.1 && pos.x < 1.3 && pos.z > 0.88 && pos.z < 3.86);
    kneel = T.MathUtils.damp(kneel, lookDown && elapsed < 6.7 ? 1 : 0, 6, dt);
    pos.y = reduceMotion ? 1.51 : 1.51 - 0.89 * kneel + 0.009 * Math.sin((walk * Math.PI) / 0.59);
    sound?.move(pos.x, pos.z, yaw);
    camera.updateMatrixWorld();
    extend = T.MathUtils.damp(extend, drawer ? 0.403 : 0, 11, dt);
    for (const obj of [...drawerParts, ...targets.drawer!, ...targets.adapter!]) {
      obj.position.z = extend;
      obj.updateMatrixWorld();
    }
    if (delivered) {
      elapsed += dt;
      if (elapsed >= 7.32 && elapsed - dt < 7.32) view.classList.remove('delivering');
      if (elapsed >= 0 && !startedSlide) {
        letter.visible = true;
        startedSlide = true;
        sound?.scrape();
      }
      if (!footfall && elapsed > 1.82) {
        footfall = true;
        sound?.step(false);
      }
      // The leading edge disappears first. Leave the trailing edge still for a beat.
      const slide = T.MathUtils.smoothstep(elapsed, 0, 0.94);
      letter.position.z = 3.655 + 0.633 * slide + 0.243 * T.MathUtils.smoothstep(elapsed, 3.24, 3.78);
      letter.position.x = -1.01 - 0.132 * (1 - slide);
      letter.rotation.y = -0.034 - 0.11 * (1 - slide);
      letter.position.y = Math.max(0.006, 0.144 - elapsed * 0.31);
      if (!lightInHall && elapsed > 2.45) {
        lightInHall = true;
        sound?.click();
      }
      if (!reply && elapsed > 3.18) {
        reply = true;
        sound?.scrape();
      }
      if (elapsed > 3.8) letter.visible = false;
      if (elapsed > 5.28 && elapsed - dt <= 5.28) sound?.knock(true);
      const light = T.MathUtils.smoothstep(elapsed, 2.44, 2.68);
      const occlusion =
        T.MathUtils.smoothstep(elapsed, 2.77, 3.14) - T.MathUtils.smoothstep(elapsed, 3.8, 4.44);
      hall.position.x = -1.01 - 0.174 * occlusion;
      hall.intensity = light * (0.092 - 0.078 * occlusion);
      gap.material.opacity = light;
      spill.material.opacity =
        light * (0.48 - 0.31 * occlusion + 0.38 * T.MathUtils.smoothstep(elapsed, 3.8, 4.7));
    }
    const power = T.MathUtils.damp(circuit.value, mains ? 1 : 0, 35, dt);
    circuit.value = power;
    flare.material.opacity = power;
    for (const bulb of bulbs) bulb.emissiveIntensity = power;
    register.update(dt, power, reduceMotion);
    updateLift(dt);
    selected = approach.id || pick()?.object.name || '';
    const scanStrength = T.MathUtils.smoothstep(scanTime - now, 0, 650);
    if (scan.getAttribute('aria-pressed') !== String(scanStrength > 0))
      scan.setAttribute('aria-pressed', String(scanStrength > 0));
    canvas.style.cursor = locked() ? 'none' : drag ? 'grabbing' : selected ? 'pointer' : 'crosshair';
    if (
      !lifted &&
      now < timeout &&
      selected &&
      selected !== 'drawer' &&
      selected !== 'adapter' &&
      selected !== 'door'
    )
      timeout = 0;
    const caption =
      delivered && elapsed < 8.5
        ? ''
        : help.getAttribute('aria-expanded') === 'true' && !instructions.hidden
          ? ''
          : now < timeout
            ? notice
            : (state.actions[selected]?.label ?? '');
    if (hint.textContent !== caption) hint.textContent = caption;
    for (const [id, meshes] of Object.entries(targets)) {
      const hot = id === selected && !(delivered && elapsed < 8.5);
      const intensity = hot
        ? id === 'door'
          ? 0.024
          : 0.115
        : state.actions[id]?.read
          ? 0
          : id === 'drive' || id === 'adapter'
            ? 0.13 + 0.07 * Math.sin(now * 0.003)
            : 0.004 + 0.004 * Math.sin(now * 0.002);
      for (const m of meshes) {
        if (id === 'paper3') m.visible = !state.sealed;
        if (m.material.emissiveMap) continue;
        if (id === 'drive' && state.hasDrive) {
          m.material.emissive.set(0);
          continue;
        }
        const base = id === 'door' && hot && m.geometry.boundingSphere!.radius < 0.2 ? 0.27 : intensity;
        const glow = base + scanStrength * (id === 'door' ? 0.036 : state.actions[id]?.read ? 0.05 : 0.18);
        m.material.emissive.setRGB(glow, glow * 0.61, glow * 0.2);
      }
    }
    weather(dt, now);
    dust.position.y = 0.054 * Math.sin(now * 0.00032);
    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(frame);
  canvas.dataset.ready = 'true';
}
