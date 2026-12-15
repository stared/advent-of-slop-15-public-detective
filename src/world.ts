import * as T from 'three';

export type V = [number, number, number];
export type Part = {
  geo: T.BufferGeometry;
  proxy: T.BufferGeometry;
  finish: string;
  id: string;
};
export function buildRoom() {
  const parts: Part[] = [];
  let id = '', seed = 8917;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const pick = (a: string[]) => a[Math.floor(rand()*a.length)]!;
  const add = (geo:T.BufferGeometry, finish:string, proxy=geo) => {
    parts.push({geo,proxy,finish,id});
    return geo;
  };
  function box(x:number,y:number,z:number,w:number,h:number,d:number, finish:string, yaw=0, tilt=0, roll=0) {
    const s = z < 1 && y<2.1 && y>.55 ? .018 : .055;
    const transform = (g:T.BufferGeometry) => g.rotateZ(roll).rotateX(tilt).rotateY(yaw).translate(x,y,z);
    const soft=finish==='tweed'||finish==='leather'||finish==='cushion';
    const radius=soft?Math.min(.052,w*.26,h*.26,d*.26):
      Math.min(.006,w*.14,h*.14,d*.14);
    const bevel=radius>=.0013&&Math.max(w,h,d)<2.3&&finish!=='peg';
    const edge=soft?3:1;
    const steps=(size:number)=>Math.ceil(size/s)+(bevel?edge*2:0);
    const counts=[steps(w),steps(h),steps(d)] as const;
    const g=new T.BoxGeometry(w,h,d,...counts);
    if(bevel){
      const half=[w/2,h/2,d/2] as const;
      const pos=g.attributes.position!,normal=g.attributes.normal!;
      const center=new T.Vector3(),v=new T.Vector3();
      for(let i=0;i<pos.count;i++){
        v.fromBufferAttribute(pos,i);
        for(let axis=0;axis<3;axis++){
          const extent=half[axis]!,n=counts[axis]!;
          const val=v.getComponent(axis);
          const step=Math.round((extent-Math.abs(val))*n/(2*extent));
          const inner=extent-radius;
          const mag=step<edge?extent-radius*step/edge:inner*(1-2*(step-edge)/(n-edge*2));
          v.setComponent(axis,Math.sign(val)*mag);
          center.setComponent(axis,Math.sign(val)*Math.min(inner,mag));
        }
        v.sub(center).normalize();
        normal.setXYZ(i,v.x,v.y,v.z);
        // Soft upholstery bows out between seams.
        const bulge=soft ? radius*.39*(1-(center.x/half[0])**2)*(1-(center.y/half[1])**2)*(1-(center.z/half[2])**2) : 0;
        v.multiplyScalar(radius+bulge).add(center);
        pos.setXYZ(i,v.x,v.y,v.z);
      }
    }
    if(soft){
      // A square shadow proxy would enclose the rolled edges in black.
      return add(transform(g),finish);
    }
    const inset=bevel?radius*.72:0;
    return add(transform(g),finish,transform(new T.BoxGeometry(w-inset,h-inset,d-inset)));
  }
  function card(x:number,y:number,z:number,w:number,h:number,finish:string,yaw=0,tilt=0,roll=0) {
    return add(new T.PlaneGeometry(w,h,Math.ceil(w/.015),Math.ceil(h/.015)).rotateZ(roll).rotateX(tilt).rotateY(yaw).translate(x,y,z),finish);
  }
  const up = -Math.PI/2;
  function cyl(x:number,y:number,z:number,r:number,h:number,f:string,b=r) {
    return add(new T.CylinderGeometry(r,b,h,24,Math.ceil(h/.04)).translate(x,y,z),f);
  }
  function ball(x:number,y:number,z:number,r:number,f:string,sy=1,sz=1) {
    return add(new T.SphereGeometry(r,14,9).scale(1,sy,sz).translate(x,y,z),f);
  }
  function rod(a:V,b:V,r:number,f:string) {
    const p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p);
    const g=new T.CylinderGeometry(r,r,v.length(),8);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));
    add(g.translate(...p.lerp(q,.5).toArray()),f);
  }
  const iron='#292829', brass='#b18852', trim='#b4a991', ink='#1c2026', white='#e9dfc9';
  const colors=['#994734','#513b30','#294956','#989285','#443632','#4f554a','#6e2631','#af8852'];
  // World units are metres. The desk wall is z = 0.
  box(0,-.045,2.2,4.4,.09,4.5,'floor');
  box(.1,.005,2.35,2.5,.009,2.99,'rug',.045);
  box(0,2.9,2.2,4.5,.1,4.6,'plaster');
  box(.55,1.425,-.06,3.3,2.85,.12,'wall');
  box(0,1.425,4.46,4.4,2.85,.12,'wall');
  box(2.26,1.425,2.2,.12,2.85,4.4,'wall');
  box(-2.26,1.425,3.18,.12,2.85,2.44,'wall');
  for(const yy of [.36,2.665]){
    box(-1.65,yy,-.05,1.1,yy<1?.72:.37,.1,'wall');
    box(-2.25,yy,.98,.1,yy<1?.72:.37,1.96,'wall');
  }
  for(const y of [.73,2.47]){
    box(-1.65,y,.02,1.12,.08,.14,trim);
    box(-2.18,y,.98,.14,.08,2,trim);
  }
  for(const x of [-2.17,-1.13]) box(x,1.6,.02,.08,1.78,.14,trim);
  for(const z of [.99,1.94]) box(-2.18,1.6,z,.14,1.78,.07,trim);
  box(-1.65,2.07,.03,1.03,.04,.09,trim);
  box(-2.19,2.07,.98,.09,.04,2,trim);
  box(-1.65,.755,.12,1.11,.05,.33,'oak');
  box(-2.1,.755,1.15,.28,.05,1.78,'oak');
  // Window seals, handles and the brass latch.
  for(const x of [-2.108,-1.192]) box(x,1.598,.07,.012,1.698,.018,iron);
  for(const y of [.8,2.035,2.104,2.411])box(-1.65,y,.064,.94,.011,.014,iron);
  box(-1.144,1.42,.105,.041,.092,.032,trim);
  rod([-1.144,1.42,.114],[-1.144,1.42,.181],.012,iron);
  rod([-1.144,1.42,.18],[-1.144,1.29,.18],.014,trim);
  for(const x of [-2.098,-1.19])for(const y of [.831,2.38])box(x,y,.083,.01,.031,.026,brass);
  for(let i=0;i<26;i++){
    box(-2.07+i*.036,.375,.104,.029,.55,.125,trim);
    box(-2.09,.375,.42+i*.052,.12,.55,.042,trim);
  }
  for(const y of [.15,.59]) box(-1.62,y,.07,1,.045,.07,trim);
  for(const x of [-2.18,2.18]) box(x,.063,2.2,.045,.126,4.4,'oak');
  box(0,.063,.025,4.4,.126,.05,'oak');
  box(-1.89,.063,4.37,.62,.126,.05,'oak');
  box(.89,.063,4.37,2.62,.126,.05,'oak');
  // Desk and cabinet.
  box(.015,.75,.41,2.14,.06,.82,'oak');
  for(const z of [.1,.73]) box(-.965,.36,z,.052,.72,.052,iron);
  box(-.965,.035,.42,.05,.06,.68,iron);
  box(.812,.37,.398,.48,.7,.664,'oak');
  for(let i=0;i<3;i++){
    box(.812,.14+i*.193,.741,.462,.18,.025,'oak');
    box(.812,.19+i*.193,.765,.115,.014,.025,iron);
  }
  // Upper drawer extends in front of the cabinet. Its contents travel with it.
  id='drawer';
  box(.812,.646,.742,.464,.119,.026,'oak');
  box(.812,.65,.768,.14,.021,.04,brass);
  box(.812,.59,.46,.437,.015,.554,iron);
  for(const x of [.6,1.024])box(x,.641,.46,.014,.112,.55,'oak');
  id='adapter';
  box(.8,.628,.551,.123,.057,.091,'#e1ddc8');
  for(const x of [.79,.81]) rod([x,.62,.595],[x,.62,.627],.003,trim);
  card(.8,.657,.551,.085,.054,'usb',0,up);
  id='';
  // Pegboard and shelf.
  box(.012,1.507,.05,1.72,.922,.045,'peg');
  box(.008,2.03,.147,1.95,.056,.294,'oak');
  box(.01,1.995,.222,1.73,.014,.025,'strip');
  function pin(x:number,y:number,w:number,h:number,f:string,angle=0) {
    const page=new T.PlaneGeometry(w,h,26,32);
    const pos=page.attributes.position!,uv=page.attributes.uv!;
    for(let i=0;i<pos.count;i++){
      const u=uv.getX(i),v=uv.getY(i);
      const curl=(u**5+(1-u)**6)*.024*((1-v)**6+.17*v**5);
      pos.setZ(i,curl+.002*Math.sin(13*u+5*v)+.008*(1-v)**5);
    }
    page.computeVertexNormals();
    add(page.rotateZ(angle).translate(x,y,.083),f);
    ball(x,y+h/2-.012,.091,.009,brass);
  }
  box(.09,1.54,.076,.373,.55,.006,white);
  for(let i=0;i<22;i++) add(new T.TorusGeometry(.009,.0014,6,12).rotateY(Math.PI/2).translate(-.078+i*.016,1.816,.085),iron);
  id='paper0';pin(.09,1.543,.376,.55,'calendar');id='';
  id='paper1';pin(-.538,1.46,.46,.239,'class',-.035);id='';
  id='plot';pin(-.56,1.76,.39,.244,'plot',.045);
  id='hist';pin(-.526,1.18,.34,.19,'hist',.04);
  id='';pin(-.23,1.743,.18,.178,'memo',-.067);
  id='trend';pin(.563,1.746,.408,.25,'trend',-.033);
  id='';pin(.572,1.409,.35,.19,'trip',.06);
  pin(.445,1.17,.145,.153,'yellow',-.1);
  id='network';pin(-.226,1.216,.201,.217,'network',-.05);
  id='';for(const x of [.724,.816])rod([x,1.598,.096],[.78,1.308,.115],.006,'#233753');
  card(.779,1.233,.12,.126,.164,'pass',0,0,-.04);
  // Adjustable task light.
  cyl(-.798,.795,.32,.115,.03,iron);
  for(const q of [-.018,.018]){
    rod([-.795+q,.82,.32],[-.93+q,1.133,.203],.009,iron);
    rod([-.93+q,1.133,.203],[-.635+q,1.341,.42],.009,iron);
  }
  ball(-.93,1.133,.203,.027,brass);
  for(const a of [[-.797,.838,.32],[-.93,1.133,.203],[-.635,1.341,.42]] as V[]){
    const [x,y,z]=a;
    rod([x-.039,y,z],[x+.039,y,z],.015,brass);
    ball(x+.044,y,z,.013,iron);ball(x-.044,y,z,.013,iron);
  }
  for(const u of [-.013,.013]){
    const coil:T.Vector3[]=[];
    for(let i=0;i<130;i++){
      const a=i/129;
      coil.push(new T.Vector3(-.777+u-.067*a+.005*Math.cos(i),.833+.147*a,.338-.044*a+.005*Math.sin(i)));
    }
    add(new T.TubeGeometry(new T.CatmullRomCurve3(coil),130,.0012,4),'#a2967c');
  }
  cyl(-.635,1.306,.42,.042,.092,iron,.125);
  cyl(-.635,1.256,.42,.115,.008,'strip');
  cyl(-.635,1.26,.42,.128,.012,brass);
  // Lamp joints, rubber feet and a braided flex.
  for(const a of [[-.795,.838,.32],[-.642,1.334,.42]] as V[])ball(...a,.026,brass);
  for(const x of [-.835,-.766])rod([x,.807,.32],[x,.838,.32],.009,iron);
  rod([-.865,.799,.313],[-.951,.788,.208],.004,ink);
  rod([-.951,.788,.208],[-.944,.783,.036],.004,ink);
  // Ceramic, pencils, papers, work computer.
  cyl(-.445,.842,.235,.047,.124,'#938571',.041);
  for(let i=0;i<12;i++){
    const x=-.444+rand()*.05-.025;
    rod([x,.87,.23],[x+rand()*.09-.045,.957+rand()*.09,.2+rand()*.073],.005,pick(colors));
  }
  // Hollow mug, with a stain where the last portion evaporated.
  add(new T.CylinderGeometry(.05,.043,.116,32,5,true).translate(-.264,.838,.397),'mug');
  const inside=new T.CylinderGeometry(.044,.037,.106,32,7,true);
  const corners=inside.index!.array;
  for(let i=0;i<corners.length;i+=3){
    const first=corners[i]!;corners[i]=corners[i+1]!;corners[i+1]=first;
  }
  const normals=inside.attributes.normal!;
  for(let i=0;i<normals.count;i++)normals.setXYZ(i,-normals.getX(i),-normals.getY(i),-normals.getZ(i));
  add(inside.translate(-.264,.844,.397),'#d0bfa1');
  cyl(-.264,.79,.397,.038,.003,'#856342');
  add(new T.TorusGeometry(.04,.0012,6,36).rotateX(Math.PI/2+.033).translate(-.264,.837,.397),'#76553a');
  add(new T.TorusGeometry(.046,.004,8,36).rotateX(Math.PI/2).translate(-.264,.897,.397),white);

  add(new T.TorusGeometry(.046,.0014,6,36).rotateX(Math.PI/2).translate(-.326,.7814,.474),'#49291b');
  add(new T.TorusGeometry(.033,.008,8,24).translate(-.21,.84,.397),white);
  id='paper4';
  for(let i=0;i<3;i++) {
    const x=-.89+i*.044,z=.536+i*.04;
    box(x,.782+i*.002,z,.13,.002,.181,white,-.24+i*.2);
    card(x,.7832+i*.002,z,.12,.17,i===2?'memo':'exam',-.24+i*.2,up);
  }
  id='';
  rod([-.725,.787,.718],[-.655,.787,.486],.005,'#82432e');
  rod([-.737,.787,.71],[-.697,.787,.512],.005,'#af8151');
  id='paper2';
  box(-.115,.802,.614,.234,.035,.296,'#c9b698',-.1);
  for(const y of [.784,.822])box(-.115,y,.614,.241,.006,.304,'#77291b',-.1);
  box(-.232,.803,.603,.012,.042,.301,'#611f19',-.1);
  card(-.115,.8252,.614,.23,.297,'notebook',-.1,up);
  id='phone';
  box(-.515,.789,.63,.084,.016,.166,ink,.18);
  card(-.515,.798,.63,.078,.157,'phoneScreen',.18,up);
  box(-.515,.799,.56,.018,.002,.003,iron,.18);
  id='laptop';
  box(.332,.791,.341,.425,.022,.283,'#747679');
  card(.332,.803,.304,.403,.164,'keys',0,up);
  for(let i=0;i<14;i++){
    box(.134,.795,.216+i*.008,.009,.004,.004,iron);
  }
  box(.332,.804,.421,.13,.002,.083,'#565458');
  box(.332,.936,.19,.425,.275,.015,ink,0,-.13);
  card(.332,.936,.2,.4,.244,'computer',0,-.13);
  id='';
  ball(.651,.803,.337,.043,iron,.54,1.43);
  id='paper3';
  for(let i=0;i<6;i++) {
    const x=.587+i*.022,y=.781+i*.003;
    const a=rand()*.4-.2;
    box(x,y,.602,.29,.003,.316,white,a);
    card(x,y+.0016,.602,.285,.313,'exam',a,up);
  }
  id='paper4';
  cyl(-1.505,.925,.158,.046,.265,'#788d94');
  cyl(-1.505,1.077,.158,.019,.042,'#90a4ae',.046);
  cyl(-1.505,1.11,.158,.021,.025,'#1e395d');
  for(let i=0;i<7;i++)cyl(-1.505,.826+i*.031,.158,.049,.006,'#93a9af');
  cyl(-1.505,.926,.158,.0505,.081,'label').translate(1.505,-.926,-.158).rotateY(Math.PI).translate(-1.505,.926,.158);
  card(-1.758,.782,.16,.244,.193,'exam',.053,up);
  id='';
  // Bookcase. The framed photo rests on the board above the gamepad.
  function books(x:number,y:number,z:number,n:number){
    for(let i=0;i<n;i++){
      const w=.026+rand()*.041,h=.211+rand()*.11,d=.169+rand()*.063;
      const color=pick(colors);
      box(x+w/2,y+h/2,z,w,h,d,color);
      box(x+w/2,y+h*.17,z+d/2+.001,w*.91,.003,.002,brass);
      box(x+w/2,y+h*.79,z+d/2+.001,w*.68,.01,.002,trim);
      x+=w+.003;
    }
  }
  for(const x of [1.144,2.1])box(x,1.26,.224,.042,2.52,.438,'oak');
  box(1.62,1.25,.04,.96,2.5,.04,'oak');
  for(let i=0;i<7;i++)box(1.62,.075+i*.402,.226,.92,.032,.42,'oak');
  for(let i=0;i<2;i++)for(let j=0;j<10;j++){
    const x=1.219+j*.088;
    box(x,.258+i*.402,.246,.08,.33,.31,pick([trim,'#493f39','#494745']));
    box(x,.297+i*.402,.403,.054,.144,.003,white);
    card(x,.297+i*.402,.406,.052,.141,'binder'+(j%5));
    ball(x,.159+i*.402,.404,.012,ink,1,.4);
  }
  books(1.18,.895,.236,16);
  books(1.18,1.699,.235,8);
  books(1.18,2.101,.235,16);
  id='shelf';
  books(1.18,1.297,.214,9);
  card(1.388,1.45,.346,.407,.308,'books');
  box(1.851,1.348,.243,.337,.102,.282,'#685341');
  for(const side of [-1,1]){
    const x=1.846+side*.069;
    ball(x,1.45,.32,.041,white,1.15,1.29);
    ball(x,1.461,.352,.023,ink,1,.62);
    ball(x,1.461,.369,.014,iron,1,.62);
    box(x,1.501,.31,.05,.011,.036,ink);
  }
  box(1.846,1.465,.314,.144,.061,.061,white);
  box(1.846,1.467,.346,.046,.026,.008,iron);
  for(const x of [1.83,1.864])ball(x,1.445,.358,.01,ink);
  for(const x of [1.902,1.929])ball(x,1.476,.361,.006,'#7d4333');
  for(const x of [1.817,1.901,1.978]){
    const y=x===1.901?1.622:1.55;
    ball(x,y,.161,.029,x===1.901?iron:'#8f4129');
    if(x!==1.901)rod([x,y,.161],[1.901,1.622,.161],.005,trim);
  }
  id='paper5';
  box(1.839,1.836,.312,.384,.273,.041,'oak');
  card(1.839,1.836,.334,.347,.236,'family');
  id='';
  function plant(x:number,y:number,z:number,size:number){
    cyl(x,y+.094*size,z,.111*size,.188*size,'#824632',.081*size);
    cyl(x,y+.186*size,z,.12*size,.036*size,'#9b5535');
    cyl(x,y+.205*size,z,.107*size,.005,'#322314');
    for(let i=0;i<10;i++){
      let a:V=[x,y+.2*size,z];
      const phi=rand()*6.28, h=.05+.12*rand();
      for(let j=0;j<5;j++){
        const b:V=[a[0]+Math.cos(phi)*size*.046,a[1]+(h-j*.066)*size,a[2]+Math.sin(phi)*size*.043];
        rod(a,b,.0025*size,'#604027');
        if(j>1)ball(b[0],b[1]-.041*size,b[2],.013*size,pick(['#594329','#865a31','#382518']),3.4,.51);
        a=b;
      }
    }
  }
  plant(-.76,2.058,.159,.84);
  plant(.749,2.058,.164,.77);
  plant(-2.01,.78,.524,1.14);
  for(let i=0;i<5;i++) box(-.407,2.074+i*.033,.132,.284,.032,.21,pick(colors),rand()*.16);
  box(.291,2.161,.136,.384,.205,.241,'#786049');
  box(.291,2.257,.136,.392,.035,.25,'#927152');
  box(.291,2.173,.261,.11,.026,.004,iron);

  // Pushed-aside desk chair.
  cyl(-.988,.266,1.363,.035,.425,iron);
  for(let i=0;i<5;i++){
    const a=6.28*i/5;
    const x=-.988+Math.cos(a)*.281,z=1.363+Math.sin(a)*.281;
    rod([-.988,.136,1.363],[x,.073,z],.024,iron);ball(x,.044,z,.042,ink);
  }
  box(-.988,.477,1.363,.486,.086,.467,'tweed',.4);
  box(-.903,.776,1.584,.492,.531,.067,'tweed',.4,.1);
  box(-.994,.91,1.613,.216,.335,.092,'rug',.4,.1);
  for(let i=0;i<23;i++){
    const x=-1.074+i*.0085;
    rod([x,.767,1.682-i*.0037],[x+.009,.698+.022*Math.sin(i),1.69-i*.0037],.0025,'#c5ac83');
  }
  for(const x of [-1.238,-.771]) {
    rod([x,.48,1.351],[x,.659,1.351],.018,iron);
    box(x,.669,1.351,.061,.041,.269,iron,.4);
  }
  // Opposite wall, sofa and entrance.
  id='door';
  box(-1.007,1.069,4.355,1.108,2.102,.071,'oak');
  for(const x of [-1.554,-.46])box(x,1.08,4.282,.072,2.16,.11,trim);
  box(-1.007,2.145,4.278,1.16,.078,.115,trim);
  for(const y of [.57,1.548])box(-1.01,y,4.309,.815,.817,.032,'oak');
  box(-.62,1.008,4.277,.062,.212,.025,iron);
  box(-.62,1.011,4.259,.053,.197,.016,brass);
  ball(-.619,.973,4.249,.011,iron,1.5,.4);
  rod([-.619,1.049,4.265],[-.619,1.049,4.201],.021,brass);
  rod([-.619,1.049,4.2],[-.765,1.049,4.2],.013,brass);
  for(const y of [.22,1.08,1.92])cyl(-1.505,y,4.283,.017,.115,iron);
  id='';
  box(1.795,.256,2.797,.794,.46,2.174,'tweed');
  box(2.086,.675,2.797,.211,.778,2.18,'tweed');
  for(let i=0;i<3;i++){
    box(1.713,.51,2.149+i*.65,.671,.15,.633,'tweed');
    box(1.933,.81,2.149+i*.65,.176,.498,.634,'tweed',0,0,-.15);
  }
  for(const z of [1.788,3.83])box(1.78,.566,z,.814,.397,.169,'tweed');
  for(const z of [2.26,3.272]){
    box(2.149,1.788,z,.052,.802,.81,'oak');
    card(2.119,1.788,z,.715,.703,z<3?'trip':'peaks',-Math.PI/2);
  }
  box(-2.005,.452,3.21,.379,.899,1.56,'oak');
  for(let i=0;i<4;i++)box(-1.799,.46,2.63+i*.38,.026,.789,.36,'oak');
  plant(-1.996,.901,3.62,1.3);
  box(-2.16,1.714,3.117,.043,.909,.79,iron);
  card(-2.132,1.714,3.117,.697,.826,'poster',Math.PI/2);
  // The drive and the family album occupy the low cabinet by the entrance.
  id='paper5';
  box(-1.986,.93,2.911,.282,.054,.352,'leather');
  card(-1.983,.958,2.911,.166,.134,'family',-Math.PI/2,up);
  id='';
  for(let i=0;i<4;i++) {
    box(-1.96,.911+.005*i,3.223,.281,.005,.19,white,.05*i);
  }
  id='drive';
  box(-1.922,.94,3.238,.154,.038,.102,'#35505b',.15);
  card(-1.922,.96,3.238,.104,.057,'disk',-Math.PI/2,up);
  id='';
  rod([-1.9,.931,3.285],[-1.935,.917,3.418],.004,ink);
  rod([-1.935,.917,3.418],[-2.045,.91,3.474],.004,ink);
  box(-2.056,.91,3.478,.04,.013,.018,iron);
  // Coat rail, satchel and reading light by the door.
  box(.453,1.81,4.35,1.175,.088,.08,'oak');
  for(let i=0;i<5;i++) {
    const x=-.032+i*.246;
    rod([x,1.81,4.325],[x,1.84,4.21],.011,brass);
    ball(x,1.841,4.209,.018,brass);
  }
  id='satchel';
  for(const x of [.264,.665])rod([x,1.287,4.234],[.46,1.844,4.2],.013,'#784a36');
  box(.465,1.145,4.22,.441,.326,.124,'leather');
  box(.465,1.215,4.148,.45,.171,.025,'leather');
  for(const x of [.316,.614])box(x,1.133,4.122,.023,.174,.02,brass);
  id='switch';
  box(-.263,1.286,4.308,.115,.115,.045,trim);
  box(-.263,1.286,4.267,.083,.086,.041,white,0,-.17);
  id='';
  cyl(1.217,.032,4.06,.213,.049,iron);
  cyl(1.217,.845,4.06,.016,1.632,brass);
  cyl(1.217,1.673,4.06,.153,.326,'shade',.225);
  // Wrinkles and cushions along the sofa.
  for(const [z,yaw] of [[2.10,.28],[3.49,-.18]] as const)box(1.712,.796,z,.203,.423,.451,'cushion',yaw,0,-.29);
  for(const [y,r] of [[1.51,.224],[1.835,.154]] as const)
    add(new T.TorusGeometry(r,.004,6,40).rotateX(Math.PI/2).translate(1.217,y,4.06),brass);
  id='shelf';
  for(let i=0;i<4;i++){
    const a=i*.133,y=.618+i*.034;
    const cover=pick(colors);
    box(1.706,y,2.789,.262,.029,.198,'#cab597',a);
    for(const dy of [-.015,.015])box(1.706,y+dy,2.789,.27,.003,.203,cover,a);
    box(1.706-.134*Math.cos(a),y,2.789+.134*Math.sin(a),.006,.032,.203,cover,a);
  }
  id='';
  // Folded wool blanket running over the arm and hanging down to the floor.
  const path = new T.CatmullRomCurve3([
    [1.737,.631],[1.484,.639],[1.341,.594],[1.302,.426],[1.287,.223],[1.275,.097]
  ].map(([x,y])=>new T.Vector3(x,y,0)));
  const throwGeo=new T.PlaneGeometry(1,1,44,40);
  const pts=throwGeo.attributes.position!;
  for(let j=0;j<=40;j++)for(let i=0;i<=44;i++){
    const u=i/44,v=j/40;
    const p=path.getPoint(v),t=path.getTangent(v);
    const fold=.017*Math.cos(21*u+v*1.6)+.006*Math.sin(u*48-v*3)+.011*Math.sin(u*10+2*v);
    pts.setXYZ(j*45+i,p.x+t.y*fold,p.y-t.x*fold+.022*Math.sin(u*9)*v**6,2.298+u*.36+.052*v);
  }
  throwGeo.computeVertexNormals();
  add(throwGeo,'wool');
  for(const z of [2.767,2.877,3.527,3.637]){
    box(-1.776,.57,z,.043,.114,.015,brass);
    box(-1.793,.57,z,.017,.133,.029,iron);
  }
  // Old radiator circuit, brass valves, sill and winter debris.
  for(const y of [.161,.572]){
    rod([-2.062,y,.119],[-2.062,y,1.792],.019,trim);
    rod([-2.062,y,.12],[-1.126,y,.12],.02,trim);
    cyl(-1.118,y,.12,.028,.064,brass);
  }
  cyl(-1.116,.28,.118,.016,.543,trim);
  rod([-1.116,.567,.125],[-1.116,.567,.23],.021,iron);
  rod([-1.116,.567,.202],[-1.116,.567,.269],.034,white);
  for(let i=0;i<48;i++){
    const x=-1.248-.79*rand(),z=.06+.208*rand();
    if(x>-1.9&&x< -1.6)continue;
    add(new T.SphereGeometry(.012,6,4).scale(.53,.095,1.27).rotateY(i*1.7).translate(x,.782,z),pick(['#7b542c','#514333','#633516']));
  }
  // Ceiling perimeter and brass pendant.
  for(const x of [-2.156,2.156])box(x,2.791,2.22,.09,.079,4.39,trim);
  for(const z of [.041,4.357])box(.52,2.791,z,3.362,.079,.084,trim);
  cyl(0,2.8,2.4,.093,.062,iron);
  cyl(0,2.599,2.4,.006,.405,iron);
  cyl(0,2.35,2.4,.057,.12,brass,.237);
  ball(0,2.286,2.4,.06,trim);
  // A pair of envelope corners protruding from the notebook.
  id='paper2';
  for(let i=0;i<2;i++){
    box(-.066,.804+i*.009,.605,.21,.003,.138,white,.13+i*.08);
  }
  id='';
  // Window-side trim and patina.
  for (const x of [-2.114,-1.194])box(x,1.428,.079,.011,1.198,.011,trim);
  return parts;
}
