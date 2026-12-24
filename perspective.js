import {
  WebGLRenderer, PCFShadowMap, Scene, PerspectiveCamera, HemisphereLight,
  DirectionalLight, Mesh, MeshStandardMaterial, MeshBasicMaterial, CanvasTexture,
  PlaneGeometry, SRGBColorSpace, Raycaster, Vector2, Vector3, Plane, Group,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { tableEffects, effectStyle } from "./table-effects.js";
import { themedMen } from "./themed-men.js";
import { chessmen } from "./chessmen.js";

// The same perspective projection is applied to the live HTML grid. Its
// 64 buttons, keyboard controls, tutor arrows and promotion dialog stay in use.
const angle = 36, tilt = angle * Math.PI / 180, distance = 20, span = 10.63;
const pos = i => new Vector3(i%8-3.5,0,Math.floor(i/8)-3.5);
function texture(size) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function veneer(map, squares, light, dark) {
  const ctx = map.image.getContext("2d");
  const unit = map.image.width / 9;
  ctx.setTransform(unit,0,0,unit,0,0);
  ctx.fillStyle = "#713a20";
  ctx.fillRect(0,0,9,9);
  let seed = 126;
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 2**32;
  function grain(x,y,w,h) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x,y,w,h);
    ctx.clip();
    for(let i=0;i<135*h;i++){
      const v=y+random()*h, curve=random()*.25;
      ctx.strokeStyle = random()<.45 ? "#fff6cb16" : "#35100117";
      ctx.lineWidth = random()*.011;
      ctx.beginPath();
      ctx.moveTo(x,v);
      ctx.bezierCurveTo(x+w*.38,v+curve,x+w*.55,v-.13,x+w,v+.04);
      ctx.stroke();
    }
    ctx.restore();
  }
  grain(0,0,9,9);
  for(let i=0;i<64;i++){
    const x=i%8+.5, y=Math.floor(i/8)+.5;
    ctx.fillStyle=(i+Math.floor(i/8))%2 ? dark : light;
    ctx.fillRect(x,y,1,1);
    grain(x,y,1,1);
    ctx.strokeStyle="#45210846";
    ctx.lineWidth=.008;
    ctx.strokeRect(x,y,1,1);
  }
  ctx.strokeStyle="#2a110b";
  ctx.lineWidth=.055;
  ctx.strokeRect(.47,.47,8.06,8.06);
  ctx.strokeStyle="#e9b86f";
  ctx.lineWidth=.017;
  ctx.strokeRect(.443,.443,8.114,8.114);
  ctx.strokeRect(.051,.051,8.898,8.898);
  ctx.fillStyle="#ffdfaa";
  ctx.font="bold 60px sans-serif";
  ctx.textAlign="center";
  ctx.textBaseline="middle";
  ctx.scale(1/unit,1/unit);
  for(let i=0;i<8;i++){
    ctx.fillText(squares[i][0].toUpperCase(),unit*(1+i),unit*8.755);
    ctx.fillText(squares[i*8][1],unit*.25,unit*(1+i));
  }
  map.needsUpdate = true;
}

export function perspective(frame, board, lost) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden","true");
  canvas.id = "tableView";
  const gl = canvas.getContext("webgl2",{alpha:true,antialias:true});
  if (!gl) return null;
  const renderer = new WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=PCFShadowMap;
  const scene=new Scene();
  const camera=new PerspectiveCamera(Math.atan(span/(2*distance))*360/Math.PI,1,.1,45);
  camera.position.set(0,distance*Math.cos(tilt),distance*Math.sin(tilt));
  camera.lookAt(0,0,0);
  const sun=new DirectionalLight(0xffefd6,2.04);
  sun.position.set(-5,10,3);
  sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.5,far:26});
  sun.shadow.normalBias=.012;
  sun.shadow.bias=-.00015;
  sun.shadow.radius=3;
  const rim=new DirectionalLight(0xc8e3ff,1.81);
  rim.position.set(4,4,-6);
  scene.add(sun,rim,new HemisphereLight(0xfff6e5,0xe6b09b,1.0));
  function slab(width,height,y,color) {
    const mesh=new Mesh(new RoundedBoxGeometry(width,height,width,3,.064),
      new MeshStandardMaterial({color,roughness:.36}));
    mesh.position.y=y;
    scene.add(mesh);
  }
  slab(9.12,.21,-.117,0x904727);
  slab(9.09,.07,-.215,0xeeb15c);
  slab(9.13,.19,-.324,0x42241b);
  const top = texture(2048);
  const surface = new Mesh(new PlaneGeometry(9,9),new MeshStandardMaterial({map:top,roughness:.64}));
  surface.rotateX(-Math.PI/2);
  surface.receiveShadow=true;
  scene.add(surface);
  const occlusion=texture(128);
  const ctx=occlusion.image.getContext("2d");
  const gradient=ctx.createRadialGradient(64,64,20,64,64,64);
  gradient.addColorStop(0,"#160903cf");
  gradient.addColorStop(.58,"#16090369");
  gradient.addColorStop(1,"#16090300");
  ctx.fillStyle=gradient;
  ctx.fillRect(0,0,128,128);
  const shadow = new Mesh(new PlaneGeometry(1,1),new MeshBasicMaterial({
    map:occlusion,transparent:true,depthWrite:false}));
  shadow.rotateX(-Math.PI/2);
  const sets=new Map(), pieces = new Group();
  scene.add(pieces);
  const overlay = texture(1024);
  const marks=new Mesh(new PlaneGeometry(8,8),new MeshBasicMaterial({
    map:overlay, transparent:true, depthWrite:false}));
  marks.rotateX(-Math.PI/2);
  marks.position.y=.003;
  marks.renderOrder=-1;
  scene.add(marks);
  const contacts = new Map();
  function contact(man) {
    const shade = contacts.get(man);
    shade.position.copy(man.position);
    shade.position.y=.006;
    shade.scale.setScalar(1 - man.position.y*.86);
  }
  let objects = new Map(), palette, active=false, previous, raf, size, motion;
  const ray = new Raycaster(), plane=new Plane(new Vector3(0,1,0),0);
  function point(event) {
    const box=canvas.getBoundingClientRect();
    ray.setFromCamera(new Vector2(2*(event.clientX-box.left)/box.width-1,
      1-2*(event.clientY-box.top)/box.height),camera);
  }
  function render() {
    if(active) renderer.render(scene,camera);
  }
  function resize() {
    if(!active) return;
    const width=frame.getBoundingClientRect().width;
    if(!width || width===size) return;
    size=width;
    renderer.setPixelRatio(Math.min(2,window.devicePixelRatio || 1));
    renderer.setSize(width,width,false);
    board.style.transform=`perspective(${width*distance/span}px) rotateX(${angle}deg) scale(${8/span})`;
    render();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(frame);
  function highlight() {
    const c=overlay.image.getContext("2d");
    c.clearRect(0,0,1024,1024);
    for(let i=0;i<64;i++){
      const el=board.children[i], cl=el.classList, x=i%8*128, y=Math.floor(i/8)*128;
      const color=cl.contains("check") ? "#ff4439" : cl.contains("selected") ? "#15ecc8"
        : cl.contains("take") ? "#ff624a" : cl.contains("suggest") || cl.contains("coachSquare") ||
          cl.contains("focusGoal") || cl.contains("testing") ? "#58deff" : cl.contains("last") ? "#ffe458" : null;
      if(color){
        c.fillStyle=color+"88"; c.fillRect(x,y,128,128);
        c.strokeStyle=color; c.lineWidth=7; c.strokeRect(x+4,y+4,120,120);
      }
      if(cl.contains("dot")){
        c.beginPath(); c.arc(x+64,y+64,20,0,Math.PI*2);
        c.fillStyle="#063638d9"; c.fill();
        c.strokeStyle="#96fff2"; c.lineWidth=4; c.stroke();
      }
    }
    overlay.needsUpdate=true;
  }
  let particles;
  function finish() {
    cancelAnimationFrame(raf);
    if(motion) motion(Infinity);
    motion=null;
  }
  function hide() {
    finish();
    active=false;
    previous=null;
    size=0;
    frame.classList.remove("spatial");
    board.style.removeProperty("transform");
    canvas.remove();
  }
  canvas.addEventListener("webglcontextlost", () => { observer.disconnect(); hide(); lost(); });
  function update(game, squares, last, effects) {
    finish();
    const {theme,pieces:team}=document.body.dataset;
    const standard=team==="ink" || team==="pals";
    const set=standard ? "ink" : team;
    if(!sets.has(set)) sets.set(set,standard ? chessmen() : themedMen(set));
    const models=sets.get(set);
    const before=objects;
    objects=new Map();
    pieces.clear();
    contacts.clear();
    const style=getComputedStyle(frame);
    const colors=document.body.dataset.theme === "wood" ? ["#ebca95","#84482d"]
      : ["--light","--dark"].map(k=>style.getPropertyValue(k).trim());
    const key=squares[0]+colors.join();
    if(key!==palette) { veneer(top,squares,...colors); palette=key; }
    for (const [i,s] of squares.entries()){
      const p=game.get(s);
      if(!p) continue;
      const id=p.color+p.type;
      const man=before.get(s)?.name===set+id ? before.get(s) : models[id].clone();
      man.name=set+id;
      man.userData.square=s;
      man.position.copy(pos(i));
      if(!standard) man.rotation.y=-man.position.x*.041;
      else if(p.type==="n") man.rotation.y=i%8<4 ? Math.PI+.31 : -.31;
      const shade=shadow.clone();
      contacts.set(man,shade);
      contact(man);
      pieces.add(man,shade);
      objects.set(s,man);
    }
    highlight();
    if(!active) {
      frame.prepend(canvas);
      frame.classList.add("spatial");
      active=true;
      resize();
    }
    if(effects && last && previous === last.before && objects.has(last.to)){
      const mover=objects.get(last.to), from=pos(squares.indexOf(last.from)), to=mover.position.clone();
      const victim=before.get(last.isEnPassant() ? last.to[0]+last.from[1] : last.to);
      const short = last.isKingsideCastle();
      const rank = last.from[1];
      const rook = (short || last.isQueensideCastle()) && objects.get((short ? "f" : "d") + rank);
      const rookX = rook && rook.position.x;
      if(victim) pieces.add(victim);
      particles ??= tableEffects(scene,camera);
      const fx=particles(effectStyle(theme,team),last,from,to,victim?.position);
      const start=performance.now();
      motion=ms=>{
        const t=Math.min(1,ms/330);
        if(ms>=fx.duration) fx.clear();
        else fx.paint(ms);
        mover.position.lerpVectors(from,to,t*t*(3-2*t));
        mover.position.y=.55*Math.sin(t*Math.PI);
        if(!standard) {
          mover.rotation.y=-mover.position.x*.041+Math.sin(t*Math.PI)*.34*Math.sign(to.x-from.x);
          mover.rotation.x=-.19*Math.sin(t*Math.PI*2);
        }
        contact(mover);
        if(rook) {
          rook.position.x = rookX + (1-t) * (pos(squares.indexOf((short ? "h" : "a")+rank)).x - rookX);
          contact(rook);
        }
        if(victim){
          victim.scale.setScalar(Math.min(1,Math.max(0,(.78-t)*4)));
          if(t===1) pieces.remove(victim);
        }
      };
      function tick(now){
        const ms=Math.max(0,now-start);
        motion(ms);
        render();
        if(ms<fx.duration) raf=requestAnimationFrame(tick);
        else motion=null;
      }
      tick(start);
    } else render();
    previous=game.fen();
  }
  return {
    update, hide,
    get active(){ return active; },
    pick(event){
      point(event);
      return ray.intersectObjects([...objects.values()],true)[0]?.object.parent.userData.square;
    },
    drag(square,event){
      finish();
      point(event);
      const man=objects.get(square);
      if(!man) return;
      ray.ray.intersectPlane(plane,man.position);
      man.position.y=.26;
      contact(man);
      render();
    },
  };
}
