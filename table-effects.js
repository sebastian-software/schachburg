import {
  BufferAttribute, BufferGeometry, CanvasTexture, Color, Mesh, MeshBasicMaterial,
  Vector3, DoubleSide,
} from "three";

const tau = Math.PI * 2;
const styles = {
  wood: ["spark", "#ffae32", "#fff4b8", "#ffd673"],
  lake: ["bubble", "#42d5ff", "#baffff", "#fff"],
  moss: ["leaf", "#ebfc7d", "#8bdd45", "#fff6b8"],
  jungle: ["leaf", "#59ff95", "#ffc53d", "#c5ff42"],
  stadium: ["paper", "#fff", "#31ff99", "#ffdf42"],
  aurora: ["star", "#ff77cd", "#ffef80", "#7fffff", "#bd88ff"],
  festival: ["paper", "#ff467d", "#42ebff", "#ffdf37", "#805bff", "#73ff58"],
  berry: ["spark", "#ffe4ff", "#d485ff", "#ff7dab"],
  gold: ["spark", "#ffbf24", "#fff9c9", "#ff931f"],
};
const teams = { magic:"aurora", team:"stadium", monkeys:"jungle", festival:"festival", berry:"berry", gold:"gold" };

export function effectStyle(theme, pieces) {
  return teams[pieces] || theme;
}

// Equal angular spacing for a crown, four files/ranks for rooks, diagonals
// for bishops and eight L-shaped directions for knights.
const bursts = {p:12, n:24, b:24, r:28, q:42};
function burstAngle(type, i) {
  if(type === "r" || type === "b") return (i%4 + (type==="b" ? .5 : 0))*tau/4;
  if(type === "n") return i%4*tau/4 + (i%8<4 ? 1 : -1)*Math.atan(.5);
  return i*tau/bursts[type];
}

// Draw white silhouettes once. All particles share one atlas and draw call.
const shapes = {
  star:"M64 13 Q69 58 115 64 Q69 70 64 115 Q59 70 13 64 Q59 58 64 13",
  spark:"M64 14 L78 64 64 114 50 64Z",
  paper:"M38 22 H90 V106 H38Z",
  leaf:"M25 105 Q8 28 106 20 Q105 109 33 108 L82 46Z",
  bubble:"M64 21 A43 43 0 1 1 63.99 21 M64 29 A35 35 0 1 0 64.01 29 M37 51 Q42 37 58 36 Q53 50 37 51",
  sole:"M45 79 C42 52 23 22 58 16 Q99 12 82 72Z M46 87 H80 V101 Q66 123 46 105Z",
  ring:"M64 9 A55 55 0 1 1 63.99 9 M64 13 A51 51 0 1 0 64.01 13",
};
const names=Object.keys(shapes);
function atlas() {
  const canvas=document.createElement("canvas");
  canvas.width=128*names.length;
  canvas.height=128;
  const c=canvas.getContext("2d");
  c.fillStyle=c.shadowColor="#fff";
  for(const name of names) {
    c.shadowBlur=14;
    const path=new Path2D(shapes[name]);
    c.fill(path,"evenodd");
    c.shadowBlur=4;
    c.fill(path,"evenodd");
    c.translate(128,0);
  }
  return new CanvasTexture(canvas);
}

export function tableEffects(scene, camera) {
  // Allow a second stamp for glints or sole outlines on every particle.
  const capacity=2*(42+32)+1;
  const geometry=new BufferGeometry();
  function buffer(name, width) {
    const attr=new BufferAttribute(new Float32Array(capacity*4*width),width);
    geometry.setAttribute(name,attr);
    return attr;
  }
  const position=buffer("position",3), tint=buffer("color",4), uv=buffer("uv",2);
  const indices=[];
  for(let i=0;i<capacity*4;i+=4) indices.push(i,i+1,i+2,i,i+2,i+3);
  geometry.setIndex(indices);
  const mesh=new Mesh(geometry,new MeshBasicMaterial({
    map:atlas(),vertexColors:true,transparent:true,depthWrite:false,side:DoubleSide,forceSinglePass:true,
  }));
  mesh.frustumCulled=false;
  mesh.visible=false;
  mesh.renderOrder=2;
  scene.add(mesh);
  const up=new Vector3(0,1,0).applyQuaternion(camera.quaternion);
  const rgb=new Color();
  let count;
  function stamp(shape,color,x,y,z,size,angle,alpha,flat=false) {
    const s=Math.sin(angle)*size/2, c=Math.cos(angle)*size/2;
    const index=names.indexOf(shape);
    rgb.set(color);
    for(let k=0;k<4;k++){
      const u=k===1||k===2 ? 1 : -1, v=k<2 ? -1 : 1;
      const h=u*s+v*c;
      position.setXYZ(count,x+u*c-v*s,y+(flat ? 0 : h*up.y),z+(flat ? -h : h*up.z));
      tint.setXYZW(count,rgb.r,rgb.g,rgb.b,alpha);
      uv.setXY(count,(index+(u+1)/2)/names.length,(v+1)/2);
      count++;
    }
  }

  function draw(shape,color,x,y,z,size,angle,alpha,flat) {
    if(shape==="sole") stamp(shape,"#125234",x,y-.002,z,size*1.25,angle,alpha,flat);
    stamp(shape,color,x,y,z,size,angle,alpha,flat);
    if(shape==="star") stamp(shape,"#fff",x,y,z,size*.5,angle,alpha);
  }

  return (style, move, from, to, victim) => {
    const animation=particlePlan(style,move,from,to,victim);
    return {
      duration:animation.duration,
      paint(ms) {
        count=0;
        animation.emit(ms,draw);
        mesh.visible=count>0;
        if(!count) return;
        geometry.setDrawRange(0,count/4*6);
        position.needsUpdate=tint.needsUpdate=uv.needsUpdate=true;
      },
      clear(){ mesh.visible=false; },
    };
  };
}

// Sample absolute time so a slow frame never queues up extra particles.
export function particlePlan(style,move,from,to,victim) {
  const [shape,...colors]=styles[style] || styles.wood;
  const dx=to.x-from.x, dz=to.z-from.z, length=Math.hypot(dx,dz);
  const steps=style==="stadium" && move.piece==="b";
  const marks=Math.min(32,Math.ceil(length*(steps ? 2.6 : 8)));
  const type=move.captured;
  const amount=bursts[type];
  const radius=type==="q" ? 1.65 : type==="p" ? .85 : 1.28;
  const life=type==="q" ? 760 : 580;
  return {
    duration:victim ? 210+life : 610,
    emit(ms,stamp) {
      for(let i=0;i<marks;i++){
        const t=(i+.5)/marks;
        // Inverse smoothstep keeps the trail behind the accelerating piece.
        const release=.5-Math.sin(Math.asin(1-2*t)/3);
        const age=(ms-release*330)/280;
        if(age<0 || age>=1) continue;
        const side=steps ? (i%2 ? .11 : -.11) : Math.sin(i*2.4)*.12;
        const x=from.x+dx*t+side*dz/length, z=from.z+dz*t-side*dx/length;
        const color=colors[i%colors.length];
        if(steps) stamp("sole","#faffba",x,.014,z,.47,Math.atan2(-dx,-dz),1-age,true);
        else stamp(shape,color,x,.13+.55*Math.sin(t*Math.PI)+age*.22,z,
          (.16+(i%3)*.07)*(1-age),i+age*3,1-age*age);
      }
      const t=(ms-210)/life;
      if(victim && t>=0 && t<1){
        const {x,z}=victim;
        const reach=radius*(1-(1-t)**3);
        if(t<.65) stamp("ring",colors[0],x,.018,z,reach*2.45,0,1-t/.65,true);
        for(let i=0;i<amount;i++){
          const angle=burstAngle(type,i);
          const variation=(i*17%31)/31;
          const r=reach*(type==="q" ? .85+.15*Math.cos(angle*7) : .6+.55*variation);
          const height=type==="q" ? 1.25+.5*Math.cos(angle*7) : .35+variation*.9;
          const y=.42*(1-t)+height*4*t*(1-t);
          stamp(shape,colors[i%colors.length],x+r*Math.cos(angle),y,z+r*Math.sin(angle),
            (.24+.22*variation)*(1-t*t),angle+4*t,1-t*t);
        }
      }
    },
  };
}
