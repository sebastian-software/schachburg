import {
  BufferGeometry, CanvasTexture, Float32BufferAttribute, Group, LatheGeometry,
  Mesh, MeshStandardMaterial, SphereGeometry, SRGBColorSpace, Vector2,
} from "three";
import { piece } from "./art.js";

// Replay our SVG primitives onto a local texture. Resolve gradients, CSS
// variables and inherited colours in the same document as the 2D board.
const resolution=56, pixels=resolution*4;
function artwork(type,color,set) {
  const box=document.createElement("div");
  box.hidden=true;
  box.innerHTML=piece({type,color},set);
  document.body.append(box);
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=pixels;
  const c=canvas.getContext("2d");
  c.scale(pixels/104,pixels/104);
  c.translate(2,2);
  function paint(value,style) {
    if(!value.startsWith("url(")) return value;
    const gradient=c.createLinearGradient(22,8,50,94);
    const side=value.includes("#w") ? "w" : "b";
    [0,.6,1].forEach((stop,i)=>gradient.addColorStop(stop,style.getPropertyValue("--"+side+(i+1)).trim()));
    return gradient;
  }
  function draw(node) {
    const style=getComputedStyle(node);
    if(style.opacity==="0") return;
    c.save();
    const transform=node.transform.baseVal.consolidate()?.matrix;
    if(transform) c.transform(transform.a,transform.b,transform.c,transform.d,transform.e,transform.f);
    if(node.localName==="g"){
      for(const child of node.children) draw(child);
    } else {
      const n=k=>Number(node.getAttribute(k));
      let path=new Path2D();
      if(node.localName==="path") path=new Path2D(node.getAttribute("d"));
      else if(node.localName==="rect") path.roundRect(n("x"),n("y"),n("width"),n("height"),n("rx"));
      else path.ellipse(n("cx"),n("cy"),n("rx")||n("r"),n("ry")||n("r"),0,0,Math.PI*2);
      if(style.fill!=="none"){
        c.fillStyle=paint(style.fill,style);
        c.fill(path);
      }
      if(style.stroke!=="none"){
        c.lineWidth=parseFloat(style.strokeWidth);
        c.strokeStyle=paint(style.stroke,style);
        c.lineJoin=style.strokeLinejoin;
        c.lineCap=style.strokeLinecap;
        c.stroke(path);
      }
    }
    c.restore();
  }
  try {
    for(const child of box.firstElementChild.children) draw(child);
  } finally { box.remove(); }
  return canvas;
}

// Inflate both sides of the silhouette. Distance from the edge controls
// thickness, with a rounder profile for the football and soft toy faces.
function sculpt(canvas,ball) {
  if(ball){
    const sphere=new SphereGeometry(.31,40,28);
    const {position,uv}=sphere.attributes;
    for(let i=0;i<position.count;i++)
      uv.setXY(i,.5+position.getX(i)*1.13,.5+position.getY(i)*1.13);
    return sphere.rotateX(-.82).translate(0,.42,0);
  }
  const n=resolution;
  const data=canvas.getContext("2d").getImageData(0,0,pixels,pixels).data;
  const depth=new Float32Array(n*n);
  let bottom=0;
  for(let i=0;i<depth.length;i++){
    const x=i%n, y=Math.floor(i/n);
    if(x>0 && y>0 && x<n-1 && y<n-1 && data[((y*4+2)*pixels+x*4+2)*4+3]>100){
      depth[i]=n;
      bottom=y;
    }
  }
  for(const step of [1,-1]){
    for(let i=step===1 ? 0 : depth.length-1;i>=0 && i<depth.length;i+=step){
      if(!depth[i]) continue;
      depth[i]=Math.min(depth[i],1+depth[i-step],1+depth[i-n*step],
        Math.SQRT2+depth[i-n*step-1],Math.SQRT2+depth[i-n*step+1]);
    }
  }
  const positions=[], uvs=[], indices=[];
  // Close the seam at the silhouette, with a dark enamel edge. Cutting
  // both halves with an alpha test would leave a gap at oblique angles.
  const ctx=canvas.getContext("2d");
  ctx.resetTransform();
  ctx.globalCompositeOperation="destination-over";
  ctx.fillStyle="#22182f";
  ctx.fillRect(0,0,pixels,pixels);
  const scale=.96;
  for(const sign of [1,-1]){
    const offset=positions.length/3;
    for(let i=0;i<depth.length;i++){
      const x=i%n, y=Math.floor(i/n), u=(x+.5)/n, v=(y+.5)/n;
      const d=depth[i];
      let sx=0, sy=0, weight=0;
      if(!d){
        for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++){
          if(depth[i+dy*n+dx]){
            sx+=dx; sy+=dy; weight++;
          }
        }
        sx*=.6/(weight||1);
        sy*=.6/(weight||1);
      }
      const z=.21*Math.sqrt(1-Math.exp(-d/8));
      positions.push((u-.5+sx/n)*scale,(bottom-y-sy)*scale/n,sign*z*scale);
      uvs.push(u,1-v);
      if(x===0 || y===0 || !(d||depth[i-1]||depth[i-n]||depth[i-n-1])) continue;
      const a=i+offset;
      if(sign===1) indices.push(a,a-n,a-1,a-1,a-n,a-n-1);
      else indices.push(a,a-1,a-n,a-1,a-n-1,a-n);
    }
  }
  const g=new BufferGeometry();
  g.setAttribute("position",new Float32BufferAttribute(positions,3));
  g.setAttribute("uv",new Float32BufferAttribute(uvs,2));
  g.setIndex(indices);
  g.computeVertexNormals();
  g.rotateX(-.74);
  let foot=Infinity;
  for(const i of indices) foot=Math.min(foot,g.attributes.position.getY(i));
  g.translate(0,.12-foot,.25);
  return g;
}

export function themedMen(set) {
  const models={};
  const turn=points=>new LatheGeometry(points.map(([r,y])=>new Vector2(r,y)),36);
  const base=turn([[0,0],[.34,0],[.37,.03],[.37,.1],[.33,.15],[0,.15]]);
  const band=turn([[.37,.05],[.375,.054],[.375,.079],[.37,.083]]);
  const brass=new MeshStandardMaterial({color:0xffb835,metalness:.48,roughness:.3});
  for(const color of ["w","b"]){
    const enamel=new MeshStandardMaterial({color:color==="w" ? 0xfff1db : 0x182043,roughness:.33});
    for(const type of "prnbqk"){
      const canvas=artwork(type,color,set);
      const map=new CanvasTexture(canvas);
      map.colorSpace=SRGBColorSpace;
      const body=new Mesh(sculpt(canvas,set==="team" && type==="p"),
        new MeshStandardMaterial({map,roughness:.49}));
      const group=new Group();
      for(const mesh of [new Mesh(base,enamel),new Mesh(band,brass),body]){
        mesh.castShadow=mesh.receiveShadow=true;
        if(mesh!==body && type==="p") mesh.scale.setScalar(.85);
        group.add(mesh);
      }
      models[color+type]=group;
    }
  }
  return models;
}
