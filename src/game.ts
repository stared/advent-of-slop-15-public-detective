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
  calendar:boolean;
  letters:boolean;
  backup:boolean;
  sealed:boolean;
  update:()=>void;
  guidance:()=>string;
  deliver:()=>void;
  mount: () => void;
  supply: (target: string, powered: boolean) => void;
};

export async function play(view: HTMLElement, state: Controls) {
  const renderer = new T.WebGLRenderer({antialias:true, powerPreference:'high-performance'});
  const canvas=renderer.domElement;
  canvas.setAttribute('aria-label','Marta’s study. Walk with WASD, turn with arrow keys or drag, investigate with E or click.');
  canvas.tabIndex=0;
  view.prepend(canvas);
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(54,1,.025,20);
  camera.position.set(-.04,1.51,2.61);
  camera.rotation.order='YXZ';
  camera.rotation.x=-.135;
  const [images,light]=await Promise.all([makeTextures(),fetch(lighting).then(r=>r.arrayBuffer()).then(b=>new Uint8Array(b))]);
  const sky=await new T.TextureLoader().loadAsync(skyline);
  sky.colorSpace=T.SRGBColorSpace;
  sky.wrapS=T.MirroredRepeatWrapping;
  sky.repeat.set(3.92,1);
  sky.offset.x=.18;
  const panorama=new T.Mesh(new T.CylinderGeometry(11,11,11,80,1,true),new T.MeshBasicMaterial({map:sky,side:T.BackSide,color:0xd9eeff}));
  panorama.position.set(0,2.38,2.25);scene.add(panorama);
  scene.background=new T.Color('#687b8f');
  const motes=new Float32Array(3000);
  for(let i=0;i<motes.length;i+=3){
    motes[i]=Math.random()*4-2;motes[i+1]=Math.random()*2.75;motes[i+2]=Math.random()*4;
  }
  const dust=new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(motes,3)),
    new T.PointsMaterial({color:0xe9dbbc,size:.003,opacity:.23,transparent:true,depthWrite:false}));
  scene.add(dust);
  const parts=buildRoom();
  const groups=new Map<string,T.BufferGeometry[]>();
  const targets: Record<string,T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>[]>={};
  const screens:Record<string,T.MeshLambertMaterial>={};
  let offset=0;
  for(const {geo,finish,id} of parts){
    const c=geo.attributes.position!.count, pixels=new Float32Array(c*3);
    const tint=new T.Color(finish.startsWith('#')?finish:finish==='plaster'?'#ddd5c5':'#ffffff');
    const fixed=finish==='strip';
    const isColor=finish.startsWith('#');
    const uv=geo.attributes.uv!,p=geo.attributes.position!,n=geo.attributes.normal!;
    for(let i=0;i<c;i++){
      for(let j=0;j<3;j++){
        const fixedLight=(light[offset++]!/127.5)**2;
        const irradiance=id==='adapter'?.65:id==='drawer'?fixedLight+.19:id==='drive'?fixedLight+.55:fixedLight;
        pixels[i*3+j]=(fixed?1:irradiance)*[tint.r,tint.g,tint.b][j]!;
      }
      if(['wall','floor','oak','rug'].includes(finish)){
        const u=Math.abs(n.getX(i))>.7?p.getZ(i):p.getX(i);
        const v=Math.abs(n.getY(i))>.7?p.getZ(i):p.getY(i);
        const scale=finish==='oak'?1.1:finish==='wall'?2.4:2.1;
        uv.setXY(i,u/scale,v/scale);
      }
    }
    geo.setAttribute('color',new T.BufferAttribute(pixels,3));
    const key=id+':'+(isColor?'solid':finish);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key)!.push(geo);
  }
  if(offset!==light.length)throw new Error('Room geometry changed. Rebuild lighting.');
  for(const [key,geos] of groups){
    const [id='',finish='']=key.split(':');
    const material=new T.MeshLambertMaterial({map:images.get(finish)??null,vertexColors:true});
    if(finish==='strip')material.emissive.setRGB(1,.62,.22);
    if(finish==='computer'||finish==='phoneScreen'){
      material.color.set('#11141a');screens[id]=material;
    }
    const geometry=mergeGeometries(geos)!;
    const mesh=new T.Mesh(geometry,material);
    geometry.computeBoundingSphere();
    mesh.name=id;
    mesh.castShadow=mesh.receiveShadow=true;
    scene.add(mesh);
    if(id)(targets[id]??=[]).push(mesh);
  }
  scene.add(new T.AmbientLight(0xffffff,Math.PI));
  const beam=new T.SpotLight(0xffefd8,8,6,.45,.72);
  beam.castShadow=true;
  beam.shadow.mapSize.set(1024,1024);beam.shadow.bias=-.0002;beam.shadow.normalBias=.002;
  beam.position.set(.13,-.09,0);beam.target.position.set(0,0,-2);
  camera.add(beam,beam.target);scene.add(camera);
  beam.visible=false;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  const glow=document.createElement('canvas');
  glow.width=glow.height=128;
  const ctx=glow.getContext('2d')!,gradient=ctx.createRadialGradient(64,64,0,64,64,64);
  gradient.addColorStop(0,'#ffd991a0');gradient.addColorStop(.24,'#ffb25a46');gradient.addColorStop(1,'#ff8e3500');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
  const flare=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(glow),blending:T.AdditiveBlending,depthWrite:false}));
  flare.position.set(-.64,1.25,.56);flare.scale.set(.73,.41,1);scene.add(flare);
  // Blended contact shadows where small props meet the desk.
  const shade=document.createElement('canvas');
  shade.width=shade.height=128;
  const sh=shade.getContext('2d')!,fade=sh.createRadialGradient(64,64,0,64,64,64);
  fade.addColorStop(0,'#000d');fade.addColorStop(.42,'#0009');fade.addColorStop(1,'#0000');
  sh.fillStyle=fade;sh.fillRect(0,0,128,128);
  const contact=new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false});
  for(const [x,z,w,d] of [[-.258,.392,.25,.19],[-.44,.24,.21,.21],[-.8,.32,.4,.4],[-.515,.63,.18,.31],[-.11,.61,.48,.41],[.36,.34,.72,.52],[.668,.598,.64,.412],[.65,.34,.16,.22]] as const) {
    const shadow=new T.Mesh(new T.PlaneGeometry(w,d),contact);
    shadow.position.set(x,.78035,z);shadow.rotation.x=-Math.PI/2;scene.add(shadow);
  }
  const cables:Record<string,T.Mesh>={};
  for(const id of ['phone','laptop']){
    const coords=id==='phone'?[[-.5,.792,.71],[-.48,.788,.77],[-.65,.788,.813],[-.67,.68,.85],[-.655,.14,.76],[-.69,.06,.24]]:[[.122,.793,.35],[.06,.788,.317],[.034,.786,.08],[.032,.79,.022]];
    const geo=new T.TubeGeometry(new T.CatmullRomCurve3(coords.map(p=>new T.Vector3(...p))),48,.0045,6);
    const cable=new T.Mesh(geo,new T.MeshLambertMaterial({color:'#211c19'}));
    cable.visible=false;scene.add(cable);cables[id]=cable;
  }
  state.supply=(id,on)=>{
    const mat=screens[id]!;
    mat.emissiveMap=on?images.get(id==='phone'?'mobile':'on')!:null;
    mat.emissive.set(on?0xffffff:0);mat.needsUpdate=true;
    cables[id]!.visible=on;
  };
  state.mount=()=>{
    for(const obj of targets.drive!){
      obj.position.set(2.567,-.131,-3.065);obj.visible=true;
    }
    const cable=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([
      new T.Vector3(.536,.793,.236),new T.Vector3(.573,.797,.239),new T.Vector3(.629,.797,.213)
    ]),18,.003,6),new T.MeshLambertMaterial({color:'#1e1814'}));
    scene.add(cable);
  };
  state.actions.drive={label:'Pick up backup drive',use(){
    state.hasDrive=true;
    targets.drive!.forEach(m=>m.visible=false);
    message('Backup drive picked up · Connect it at the laptop');
  }};
  const hint=view.querySelector<HTMLElement>('.hint')!;
  const help=view.querySelector<HTMLButtonElement>('.help')!;
  const instructions=view.querySelector<HTMLElement>('.instructions')!;
  const controls=instructions.innerHTML;
  help.onclick=()=>{
    const expanded=help.getAttribute('aria-expanded')==='true';
    help.setAttribute('aria-expanded',String(!expanded));
    instructions.hidden=expanded;
    instructions.innerHTML=controls+'<br>'+state.guidance();
    timeout=0;
  };
  let timeout=0,notice='';
  function message(text:string) {
    notice=text;timeout=performance.now()+2600;
  }
  const letter=new T.Mesh(new T.BoxGeometry(.222,.004,.119),new T.MeshLambertMaterial({color:'#fff8eb'}));
  letter.visible=false;letter.position.set(-1.01,.036,3.911);scene.add(letter);
  let delivered=false;
  state.actions.door={label:'Study door',use(){
    if(!state.sealed||delivered){message(delivered?'':'There is a narrow gap beneath the door.');return;}
    delivered=true;letter.visible=true;state.deliver();
    this.label='Study door';this.read=true;
  }};
  let drawer=false, extend=0;
  state.actions.drawer={label:'Open drawer',use(){
    if(!drawer&&camera.position.x>.34&&camera.position.z<1.38){
      message('Step back to open the drawer');return;
    }
    drawer=!drawer;
    this.label=drawer?'Close drawer':'Open drawer';
    if(drawer&&!state.hasAdapter)message('A charger. Take it from the drawer.');
  }};
  state.actions.adapter={label:'Take laptop charger',use(){
    state.hasAdapter=true;
    targets.adapter!.forEach(m=>m.visible=false);
    drawer=false;state.actions.drawer!.label='Open drawer';
    message('65 W charger picked up');
  }};
  const ray=new T.Raycaster();
  const cursor=new T.Vector2();
  const pressed=new Set<string>();
  const stick=new T.Vector2();
  const pad=view.querySelector<HTMLElement>('.pad')!;
  let selected='',yaw=0,pitch=-.135,walk=0;
  let drag:{id:number;x:number;y:number;amount:number}|undefined;
  const blockers=parts.map(({proxy,id})=>{
    const mesh=new T.Mesh(proxy);mesh.name=id;
    proxy.computeBoundingBox();
    return mesh;
  });
  const drawerParts=blockers.filter(m=>m.name==='adapter'||m.name==='drawer');
  function aim(){
    ray.setFromCamera(cursor,camera);ray.far=3.45;
    const hits=ray.intersectObjects(blockers,false);
    return hits.find(h=>(h.object.name!=='adapter'||!state.hasAdapter)&&(h.object.name!=='drive'||!state.hasDrive))?.object.name??'';
  }
  function use(){
    const id=aim();
    if(id && state.actions[id]){
      timeout=0;
      help.setAttribute('aria-expanded','false');
      instructions.hidden=true;
      state.actions[id].use();
    }
  }
  function lightSwitch(){
    beam.visible=!beam.visible; message(beam.visible?'Inspection light on':'Inspection light off');
  }
  view.querySelector<HTMLButtonElement>('.light')!.onclick=lightSwitch;
  function modal(){return !!document.querySelector('dialog[open]')}
  window.addEventListener('keydown',e=>{
    if(modal()||e.metaKey||e.ctrlKey||e.altKey)return;
    const k=e.key.toLowerCase();
    if(!e.repeat){
      if(k==='e'||(k==='enter'&&document.activeElement?.tagName!=='BUTTON'))use();
      if(k==='f')lightSwitch();
      if(k==='h')help.click();
    }
    if(['w','a','s','d','arrowright','arrowleft','arrowup','arrowdown'].includes(k)){
      e.preventDefault();pressed.add(k);cursor.set(0,0);instructions.hidden=true;
    }
  });
  window.addEventListener('keyup',e=>pressed.delete(e.key.toLowerCase()));
  window.addEventListener('blur',()=>{pressed.clear();stick.set(0,0)});
  function at(e:PointerEvent){cursor.set(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight)}
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);at(e);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,amount:0};
  };
  canvas.onpointermove=e=>{
    if(!drag){at(e);return}
    if(drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    drag.x=e.clientX;drag.y=e.clientY;
    drag.amount+=Math.abs(dx)+Math.abs(dy);
    if(drag.amount>5){
      yaw-=dx*.004;pitch-=dy*.004;
      cursor.set(0,0);instructions.hidden=true;
    }
  };
  canvas.onpointerup=e=>{
    if(drag?.id===e.pointerId && drag.amount<=5){at(e);use()}
    drag=undefined;
  };
  canvas.onpointercancel=()=>drag=undefined;
  function joystick(e:PointerEvent){
    const r=pad.getBoundingClientRect();
    stick.set((e.clientX-r.left)/r.width*2-1,(e.clientY-r.top)/r.height*2-1).clampLength(0,1);
    pad.style.setProperty('--dx',stick.x*28+'px');pad.style.setProperty('--dy',stick.y*28+'px');
  }
  pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);joystick(e);instructions.hidden=true};
  pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))joystick(e)};
  pad.onlostpointercapture=()=>{stick.set(0,0);pad.removeAttribute('style')};
  function resize(){
    camera.aspect=innerWidth/innerHeight;
    camera.fov=camera.aspect<1?72:54;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(1.7,devicePixelRatio));
    renderer.setSize(innerWidth,innerHeight);
  }
  resize();window.addEventListener('resize',resize);
  function clear(x:number,z:number){
    return Math.abs(x)<1.9 && z>.69 && z<4.08 &&
      !(x<1.285&&x>-1.27&&z<1.045) &&
      !(x>.35&&x<1.28&&z<1.38&&extend>.08)&&
      !(x>1.17&&z>1.47) && !(x< -1.55 && z>2.2) &&
      Math.hypot(x+.99,z-1.36)>.55;
  }
  let prev=performance.now();
  function frame(now:number){
    const dt=Math.min(.06,(now-prev)/1000);prev=now;
    if(modal()){pressed.clear();return}
    const k=(s:string)=>Number(pressed.has(s));
    yaw+=dt*1.72*(k('arrowleft')-k('arrowright'));
    pitch=T.MathUtils.clamp(pitch+dt*1.45*(k('arrowup')-k('arrowdown')),-1.38,1.25);
    camera.rotation.set(pitch,yaw,0,'YXZ');
    const move=new T.Vector2(k('d')-k('a')+stick.x,k('s')-k('w')+stick.y).clampLength(0,1);
    move.rotateAround(new T.Vector2(),-yaw).multiplyScalar(dt*1.57);
    const pos=camera.position;
    if(clear(pos.x+move.x,pos.z))pos.x+=move.x;
    if(clear(pos.x,pos.z+move.y))pos.z+=move.y;
    walk+=move.length();pos.y=1.51+.009*Math.sin(walk*8);
    camera.updateMatrixWorld();
    extend=T.MathUtils.damp(extend,drawer?.403:0,11,dt);
    for(const obj of [...drawerParts,...targets.drawer!,...targets.adapter!]){
      obj.position.z=extend;obj.updateMatrixWorld();
    }
    if(delivered&&letter.position.z<4.52){
      letter.position.z+=dt*.32;
      letter.position.y=Math.max(.006,letter.position.y-dt*.17);
    }
    selected=aim();
    canvas.style.cursor=drag?'grabbing':selected?'pointer':'grab';
    if(now<timeout&&selected&&selected!=='drawer'&&selected!=='adapter'&&selected!=='door')timeout=0;
    hint.textContent=help.getAttribute('aria-expanded')==='true'&&!instructions.hidden?'':now<timeout?notice:state.actions[selected]?.label??'';
    for(const [id,meshes] of Object.entries(targets)){
      const hot=id===selected;
      const intensity=hot?(id==='door'?.024:.115):state.actions[id]?.read?0:id==='drive'||id==='adapter'?.13+.07*Math.sin(now*.003):.004+.004*Math.sin(now*.002);
      for(const m of meshes){
        if(m.material.emissiveMap)continue;
        if(id==='drive'&&state.hasDrive){m.material.emissive.set(0);continue;}
        const glow=id==='door'&&hot&&m.geometry.boundingSphere?.radius!<.2?.27:intensity;
        m.material.emissive.setRGB(glow,glow*.61,glow*.20);
      }
    }
    dust.position.y=.054*Math.sin(now*.00032);
    renderer.render(scene,camera);
  }
  renderer.setAnimationLoop(frame);
}
