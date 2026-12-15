import * as T from 'three';
import study from './study.jpg';
import atlas from './materials.jpg';

// Sample individual printed images and the exterior from the original artwork.
const crops: Record<string,number[]> = {
  calendar:[596,148,705,305],class:[392,213,527,275],family:[1101,105,1173,148],
  trip:[758,250,842,300],plot:[410,139,513,196],trend:[751,151,850,214],
  hist:[389,284,461,338],network:[498,293,566,339],pass:[880,277,906,316],
  memo:[523,140,569,190],yellow:[795,316,840,352],poster:[761,254,841,297]
};
export async function makeTextures(){
  const [photo,materials] = await Promise.all([study,atlas].map(async url=>{
    const im=new Image(); im.src=url; await im.decode();return im;
  }));
  const maps=new Map<string,T.Texture>();
  function paint(name:string,w=512,h=512){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const texture=new T.CanvasTexture(c);
    texture.colorSpace=T.SRGBColorSpace;
    texture.anisotropy=8;
    texture.wrapS=texture.wrapT=T.RepeatWrapping;
    maps.set(name,texture);
    return c.getContext('2d')!;
  }
  for(const [name,rect] of Object.entries(crops)){
    const [x=0,y=0,u=1,v=1]=rect;
    const s=photo!.width/1200;
    const ctx=paint(name);
    ctx.drawImage(photo!,x*s,y*s,(u-x)*s,(v-y)*s,0,0,512,512);
  }
  const half=materials!.width/2;
  ['oak','wall','floor','rug'].forEach((key,i)=>{
    const ctx=paint(key,768,768);
    ctx.drawImage(materials!,i%2*half+5,Math.floor(i/2)*half+5,half-10,half-10,0,0,768,768);
    maps.get(key)!.wrapS=maps.get(key)!.wrapT=T.MirroredRepeatWrapping;
  });
  const peg=paint('peg',1024,512);
  peg.fillStyle='#b8a48c';peg.fillRect(0,0,1024,512);
  for(let x=10;x<1024;x+=18)for(let y=10;y<512;y+=20){
    peg.fillStyle='#e3c9ac';peg.fillRect(x,y+1,3,7);
    peg.fillStyle='#352920';peg.fillRect(x,y,3,7);
  }
  const books=paint('books');
  ['S. LEM','DIUNA   I','DIUNA   II','HALF-REAL','SCIENCE','SOCIOLOGY'].forEach((name,i)=>{
    const x=i*86;
    books.fillStyle=['#956038','#76332e','#77342a','#193347','#a48861','#302521'][i]!;
    books.fillRect(x,0,86,512);
    const gradient=books.createLinearGradient(x,0,x+86,0);
    gradient.addColorStop(0,'#000c');gradient.addColorStop(.24,'#ffeaca25');gradient.addColorStop(1,'#0009');
    books.fillStyle=gradient;books.fillRect(x,0,86,512);
    books.fillStyle='#d3b88a';books.fillRect(x+10,435,66,2);books.fillRect(x+10,439,66,2);
    books.save();books.translate(x+33,38);books.rotate(Math.PI/2);books.font='bold 33px Georgia';books.fillText(name,0,0);books.restore();
  });
  const book=paint('notebook');
  book.fillStyle='#97382c';book.fillRect(0,0,512,512);
  book.fillStyle='#431f17';book.fillRect(21,0,6,512);
  book.fillStyle='#d8c29a';book.fillRect(117,83,295,86);
  book.fillStyle='#413024';book.font='italic 31px Georgia';book.fillText('M. Wrona   /   2026',132,136);
  const keys=paint('keys');
  keys.fillStyle='#535156';keys.fillRect(0,0,512,512);
  keys.fillStyle='#191920';
  for(let i=0;i<15;i++)for(let j=0;j<6;j++)keys.fillRect(i*34,j*85,30,74);
  const paper=paint('exam');
  paper.fillStyle='#efeada';paper.fillRect(0,0,512,512);
  paper.fillStyle='#343233';paper.font='bold 25px Georgia';paper.fillText('Mathematics   /   Final exam',38,61);
  for(let i=0;i<31;i++){
    paper.fillStyle=i%6===0?'#393536':'#777475';paper.fillRect(39,94+i*12,i%6===0?191:407-(i*71)%99,3);
  }
  paper.fillStyle='#ac2d21';paper.font='italic 42px Georgia';paper.fillText('17 / 20',342,429);
  const disk=paint('disk',512,216);disk.fillStyle='#ddc996';disk.fillRect(0,0,512,216);disk.fillStyle='#26313e';disk.font='bold 80px Georgia';disk.fillText('BACKUP',60,138);
  const usb=paint('usb');usb.fillStyle='#ccc';usb.fillRect(0,0,512,512);usb.fillStyle='#222';usb.font='bold 145px Arial';usb.fillText('65 W',70,290);
  for(const f of ['on','mobile']){
    const c=paint(f);
    c.fillStyle='#23394c';c.fillRect(0,0,512,512);
    c.fillStyle='#eeeeeb';c.font='bold 22px Arial';c.fillText(f==='on'?'MARTA WRONA    /    LOCAL DRAFTS':'0%       USB power',35,66);
    if(f==='on'){
      c.fillRect(33,100,446,364);
      c.fillStyle='#283649';c.font='bold 33px Georgia';c.fillText('After the hint',66,165);
      for(let j=0;j<9;j++)c.fillRect(67,200+20*j,360-(j*11)%56,6);
    }
  }
  return maps;
}
