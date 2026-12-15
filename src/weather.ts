import * as T from 'three';

export function winter(scene:T.Scene, glass:T.Texture) {
  // A veil on the actual panes gives the snow and the rest of the city different depths.
  const windowMaterial=new T.MeshBasicMaterial({color:'#c6ddec',transparent:true,opacity:.59,alphaMap:glass,depthWrite:false});
  for(const [x,z,width,angle] of [[-1.65,.016,1.08,0],[-2.176,.506,.995,Math.PI/2],[-2.176,1.46,.94,Math.PI/2]] as const) {
    const pane=new T.Mesh(new T.PlaneGeometry(width,1.73),windowMaterial);
    pane.position.set(x,1.6,z);pane.rotation.y=angle;scene.add(pane);
  }
  const flakes=new Float32Array(4200);
  for(let i=0;i<flakes.length;i+=3){
    flakes[i]=-Math.random()*5;
    flakes[i+1]=Math.random()*6;
    flakes[i+2]=flakes[i]!< -2.35 ? Math.random()*6-3 : -Math.random()*4-.2;
  }
  const positions=new T.BufferAttribute(flakes,3);
  const snow=new T.Points(new T.BufferGeometry().setAttribute('position',positions),
    new T.PointsMaterial({color:0xe9f1fb,size:.012,opacity:.54,transparent:true,depthWrite:false}));
  scene.add(snow);
  return (dt:number,now:number)=>{
    for(let i=0;i<flakes.length;i+=3) {
      flakes[i+1]=((flakes[i+1]!+6)-dt*(.24+.15*(i%8)))%6;
    }
    positions.needsUpdate=true;
    snow.position.x=.115*Math.sin(now*.0011);
  };
}
