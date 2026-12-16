(() => {
'use strict';
const REPO='https://raw.githubusercontent.com/chanjimmy494-commits/links-adventure-forest-test/main/';
const MAP_ZIP=REPO+'alttp-light-world-4x-16384.zip';
const HERO_ROOTS={north:REPO+'Links_Adventure_GitHub_Upload_Part_03/sprites/hero/run/',south:REPO+'Links_Adventure_GitHub_Upload_Part_03/sprites/hero/run/',east:REPO+'Links_Adventure_GitHub_Upload_Part_02/sprites/hero/run/',west:REPO+'Links_Adventure_GitHub_Upload_Part_03/sprites/hero/run/'};
const MAP_SIZE=16384, TILE=32, GRID=MAP_SIZE/TILE, STORAGE_KEY='links-adventure-collision-v1';
const canvas=document.getElementById('view'),ctx=canvas.getContext('2d');
const loading=document.getElementById('loading'),notice=document.getElementById('notice'),stats=document.getElementById('stats');
let mapImage=null,heroFrames={},camera={x:MAP_SIZE/2,y:MAP_SIZE/2,zoom:1},hero={x:MAP_SIZE/2,y:MAP_SIZE/2,face:'south',moving:false,frame:0};
let solids=new Set(),editing=false,painting=false,paintValue=1,lastTime=0,keys=new Set(),touchDirs=new Set();
const dirs=['north','south','east','west'];
function say(s){notice.textContent=s}
function resize(){const r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);canvas.width=Math.max(1,Math.round(r.width*d));canvas.height=Math.max(1,Math.round(r.height*d));ctx.setTransform(d,0,0,d,0,0)}
new ResizeObserver(resize).observe(canvas);resize();
function u16(v,o){return v.getUint16(o,true)} function u32(v,o){return v.getUint32(o,true)}
async function unzipFirstPng(buffer){
 const bytes=new Uint8Array(buffer),dv=new DataView(buffer);let eocd=-1;
 for(let p=bytes.length-22;p>=Math.max(0,bytes.length-65558);p--){if(u32(dv,p)===0x06054b50){eocd=p;break}}
 if(eocd<0)throw Error('The uploaded ZIP has no end-of-directory record.');
 const count=u16(dv,eocd+10),central=u32(dv,eocd+16);let chosen=null;
 let p=central;
 for(let i=0;i<count;i++){
  if(u32(dv,p)!==0x02014b50)throw Error('Invalid ZIP central directory.');
  const method=u16(dv,p+10),compressed=u32(dv,p+20),nameLen=u16(dv,p+28),extraLen=u16(dv,p+30),commentLen=u16(dv,p+32),local=u32(dv,p+42);
  const name=new TextDecoder().decode(bytes.slice(p+46,p+46+nameLen));
  if(name.toLowerCase().endsWith('.png')&&!name.endsWith('/')){chosen={name,method,compressed,local};break}
  p+=46+nameLen+extraLen+commentLen;
 }
 if(!chosen)throw Error('No PNG image was found inside the uploaded ZIP.');
 const lp=chosen.local;if(u32(dv,lp)!==0x04034b50)throw Error('Invalid ZIP local file header.');
 const start=lp+30+u16(dv,lp+26)+u16(dv,lp+28),compressedBytes=bytes.slice(start,start+chosen.compressed);
 let raw;
 if(chosen.method===0)raw=compressedBytes;
 else if(chosen.method===8){if(!('DecompressionStream'in window))throw Error('This browser does not support ZIP deflate decompression.');const stream=new Blob([compressedBytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));raw=new Uint8Array(await new Response(stream).arrayBuffer())}
 else throw Error('Unsupported ZIP compression method: '+chosen.method);
 const blob=new Blob([raw],{type:'image/png'});const image=await createImageBitmap(blob);
 if(image.width!==MAP_SIZE||image.height!==MAP_SIZE)throw Error('Expected a 16,384 × 16,384 PNG; found '+image.width+' × '+image.height+'.');
 return {image,name:chosen.name};
}
async function loadImage(url){return new Promise((resolve,reject)=>{const im=new Image();im.crossOrigin='anonymous';im.onload=()=>resolve(im);im.onerror=()=>reject(Error('Could not load Hero sprite: '+url));im.src=url})}
async function init(){
 try{
  say('Downloading and decoding the map archive…');
  const response=await fetch(MAP_ZIP);if(!response.ok)throw Error('Map archive request failed ('+response.status+').');
  const {image,name}=await unzipFirstPng(await response.arrayBuffer());mapImage=image;
  say('Map loaded: '+name+'. Loading Hero of Legend animations…');
  for(const d of dirs){heroFrames[d]=[];for(let i=0;i<8;i++){const file=String(i).padStart(3,'0')+'.png';try{heroFrames[d].push(await loadImage(HERO_ROOTS[d]+d+'/'+file))}catch(e){if(i===0)throw e;break}}}
  const saved=localStorage.getItem(STORAGE_KEY);if(saved){const data=JSON.parse(saved);if(data.tileSize===TILE&&Array.isArray(data.solid))solids=new Set(data.solid)}
  loading.remove();say('Ready. Collision layer is editable; press E to begin painting.');requestAnimationFrame(loop);
 }catch(e){loading.textContent='Unable to load prototype: '+e.message;say('Check that the repository assets are publicly readable.');console.error(e)}
}
function worldAt(sx,sy){const r=canvas.getBoundingClientRect(),w=r.width,h=r.height;return{x:camera.x+(sx-w/2)/camera.zoom,y:camera.y+(sy-h/2)/camera.zoom}}
function blocked(x,y){const tx=Math.floor(x/TILE),ty=Math.floor(y/TILE);if(tx<0||ty<0||tx>=GRID||ty>=GRID)return true;return solids.has(ty*GRID+tx)}
function canMove(x,y){const r=13;return !blocked(x-r,y-r)&&!blocked(x+r,y-r)&&!blocked(x-r,y+r)&&!blocked(x+r,y+r)}
function move(dt){
 const dx=(keys.has('ArrowRight')||keys.has('d')||touchDirs.has('east')?1:0)-(keys.has('ArrowLeft')||keys.has('a')||touchDirs.has('west')?1:0);
 const dy=(keys.has('ArrowDown')||keys.has('s')||touchDirs.has('south')?1:0)-(keys.has('ArrowUp')||keys.has('w')||touchDirs.has('north')?1:0);
 hero.moving=!!(dx||dy);if(!hero.moving)return;
 const n=Math.hypot(dx,dy),vx=dx/n,vy=dy/n,speed=190*dt;
 if(Math.abs(dx)>Math.abs(dy))hero.face=dx>0?'east':'west';else hero.face=dy>0?'south':'north';
 const nx=hero.x+vx*speed,ny=hero.y+vy*speed;
 if(canMove(nx,hero.y))hero.x=nx;if(canMove(hero.x,ny))hero.y=ny;
 hero.frame=(hero.frame+dt*9)%Math.max(1,heroFrames[hero.face].length);
}
function draw(){
 const r=canvas.getBoundingClientRect(),w=r.width,h=r.height;
 ctx.clearRect(0,0,w,h);if(!mapImage)return;
 const sw=w/camera.zoom,sh=h/camera.zoom,sx=Math.max(0,Math.min(MAP_SIZE-sw,camera.x-sw/2)),sy=Math.max(0,Math.min(MAP_SIZE-sh,camera.y-sh/2));
 ctx.imageSmoothingEnabled=false;ctx.drawImage(mapImage,sx,sy,sw,sh,0,0,w,h);
 if(editing){
  const x0=Math.floor(sx/TILE),y0=Math.floor(sy/TILE),x1=Math.min(GRID,Math.ceil((sx+sw)/TILE)),y1=Math.min(GRID,Math.ceil((sy+sh)/TILE));
  ctx.fillStyle='rgba(225,55,55,.42)';
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(solids.has(y*GRID+x))ctx.fillRect((x*TILE-sx)*camera.zoom,(y*TILE-sy)*camera.zoom,TILE*camera.zoom,TILE*camera.zoom);
  ctx.strokeStyle='rgba(255,255,255,.14)';ctx.lineWidth=1;
  if(camera.zoom>=1){ctx.beginPath();for(let x=x0;x<=x1;x++){let px=(x*TILE-sx)*camera.zoom;ctx.moveTo(px,0);ctx.lineTo(px,h)}for(let y=y0;y<=y1;y++){let py=(y*TILE-sy)*camera.zoom;ctx.moveTo(0,py);ctx.lineTo(w,py)}ctx.stroke()}
 }
 const spriteList=heroFrames[hero.face]||[],sprite=spriteList[Math.floor(hero.frame)%Math.max(1,spriteList.length)];
 const px=(hero.x-sx)*camera.zoom,py=(hero.y-sy)*camera.zoom;
 if(sprite)ctx.drawImage(sprite,px-22*camera.zoom,py-30*camera.zoom,44*camera.zoom,60*camera.zoom);
 else{ctx.fillStyle='#f2d46d';ctx.beginPath();ctx.arc(px,py,12,0,Math.PI*2);ctx.fill()}
 stats.textContent='World: '+Math.round(hero.x)+', '+Math.round(hero.y)+'\nCamera zoom: '+camera.zoom.toFixed(2)+'×\nSolid cells: '+solids.size+' / '+(GRID*GRID)+'\nEditing: '+(editing?'ON':'OFF');
}
function loop(t){const dt=Math.min(.05,(t-lastTime)/1000||0);lastTime=t;move(dt);camera.x=hero.x;camera.y=hero.y;draw();requestAnimationFrame(loop)}
function paintAt(clientX,clientY){if(!editing||!painting)return;const r=canvas.getBoundingClientRect(),p=worldAt(clientX-r.left,clientY-r.top),tx=Math.floor(p.x/TILE),ty=Math.floor(p.y/TILE);if(tx<0||ty<0||tx>=GRID||ty>=GRID)return;const id=ty*GRID+tx;if(paintValue)solids.add(id);else solids.delete(id)}
function toggleEdit(){editing=!editing;document.getElementById('edit').classList.toggle('active',editing);document.getElementById('edit').textContent=editing?'Disable collision editing (E)':'Enable collision editing (E)';say(editing?'Editing: left drag adds solid cells; right drag erases.':'Movement mode.')}
document.getElementById('edit').onclick=toggleEdit;
document.getElementById('save').onclick=()=>{localStorage.setItem(STORAGE_KEY,JSON.stringify({version:1,tileSize:TILE,mapSize:MAP_SIZE,solid:[...solids]}));say('Collision layer saved in this browser.');};
document.getElementById('export').onclick=()=>{const data={version:1,mapSize:MAP_SIZE,tileSize:TILE,gridSize:GRID,solid:[...solids]};const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));a.href=url;a.download='collision.json';a.click();URL.revokeObjectURL(url);say('Exported collision.json.');};
document.getElementById('reset').onclick=()=>{if(confirm('Clear every painted solid cell?')){solids.clear();localStorage.removeItem(STORAGE_KEY);say('Collision layer cleared.');}};
window.addEventListener('keydown',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();if(k==='e'&&!e.repeat)toggleEdit();keys.add(k)});
window.addEventListener('keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key));
window.addEventListener('blur',()=>{keys.clear();touchDirs.clear()});
document.querySelectorAll('[data-touch-dir]').forEach(button=>{const dir=button.dataset.touchDir;const release=()=>touchDirs.delete(dir);button.addEventListener('pointerdown',e=>{e.preventDefault();touchDirs.add(dir);button.setPointerCapture(e.pointerId)});button.addEventListener('pointerup',release);button.addEventListener('pointercancel',release);button.addEventListener('lostpointercapture',release);});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{if(!editing)return;painting=true;paintValue=e.button===2?0:1;canvas.setPointerCapture(e.pointerId);paintAt(e.clientX,e.clientY)});
canvas.addEventListener('pointermove',e=>paintAt(e.clientX,e.clientY));
canvas.addEventListener('pointerup',()=>painting=false);canvas.addEventListener('pointercancel',()=>painting=false);
canvas.addEventListener('wheel',e=>{e.preventDefault();const factor=e.deltaY<0?1.15:1/1.15;camera.zoom=Math.max(.25,Math.min(4,camera.zoom*factor))},{passive:false});
init();
})();