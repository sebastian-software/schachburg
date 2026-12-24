import {
  BoxGeometry, ExtrudeGeometry, Group, LatheGeometry, Mesh, MeshStandardMaterial,
  Shape, SphereGeometry, Vector2,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Turned profiles in board units (radius, height). Assemble one geometry
// per finish so repeated pieces share their buffers and materials.
export function chessmen() {
  const brass = new MeshStandardMaterial({ color:0xd9a14c, roughness:.29, metalness:.36 });
  const ivory = new MeshStandardMaterial({ color:0xffefd2, roughness:.27 });
  const ebony = new MeshStandardMaterial({ color:0x25212b, roughness:.28 });
  const models = {};
  for (const type of "pnbrqk") {
    const body = [], trim = [];
    function turn(points, parts = body) {
      parts.push(new LatheGeometry(points.map(([r,y]) => new Vector2(r,y)), 40));
    }
    function bead(x,y,z,r,parts = body) {
      parts.push(new SphereGeometry(r,20,14).translate(x,y,z));
    }
    const size = {p:.79,n:.94,b:.93,r:.96,q:1,k:1.04}[type];
    turn([[0,0],[.32,0],[.35,.014],[.36,.042],[.36,.06],[.35,.073],
      [.35,.096],[.36,.108],[.35,.14],[.32,.17],[.26,.19],[.24,.21],[.24,.23],[0,.23]]);
    turn([[.348,.073],[.356,.078],[.356,.091],[.348,.096]],trim);
    if (type === "r") {
      turn([[.24,.23],[.21,.26],[.19,.44],[.2,.65],[.24,.68],[.28,.71],
        [.28,.81],[.167,.81],[.167,.745],[0,.745]]);
      turn([[.235,.66],[.255,.675],[.255,.69],[.24,.7]],trim);
      for (let i=0; i<6; i++)
        body.push(new RoundedBoxGeometry(.16,.135,.11,1,.014).translate(0,.854,.221).rotateY(i*Math.PI/3));
    } else if (type === "n") {
      turn([[.24,.23],[.275,.25],[.265,.28],[0,.28]]);
      const horse = new Shape();
      horse.moveTo(-.236,.28);
      horse.bezierCurveTo(-.21,.46,.045,.505,.052,.692);
      horse.lineTo(-.17,.605);
      horse.quadraticCurveTo(-.31,.53,-.34,.687);
      horse.lineTo(-.197,.913);
      horse.lineTo(-.157,1.005);
      horse.lineTo(-.078,.99);
      horse.lineTo(.027,1.09);
      horse.lineTo(.035,.979);
      horse.bezierCurveTo(.27,.905,.288,.55,.215,.28);
      horse.closePath();
      body.push(new ExtrudeGeometry(horse,{depth:.168,bevelSegments:4,bevelThickness:.062,
        bevelSize:.038,curveSegments:12}).translate(0,0,-.084));
      for (const side of [-1,1]) {
        bead(-.119,.875,side*.144,.034,trim);
        for (let i=0;i<5;i++)
          body.push(new SphereGeometry(.055,12,10).scale(.8,1.32,.8)
            .translate(.109+.121*Math.sin(i*.39), .927-.086*i, side*.078));
      }
    } else {
      const collar = {p:.56,b:.66,q:.77,k:.83}[type];
      turn([[.24,.23],[.216,.256],[.17,.286],[.14,.33],[.112,collar-.132],
        [.13,collar-.085],[.188,collar-.046],[.223,collar-.035],[.225,collar-.006],
        [.185,collar+.018],[.129,collar+.028],[0,collar+.028]]);
      if(type === "p") bead(0,.75,0,.205);
      if(type === "b"){
        turn([[.126,.683],[.19,.756],[.21,.834],[.19,.914],[.125,.988],
          [.048,1.069],[0,1.09]]);
        bead(0,1.104,0,.056);
        // Diagonal gold inlay on the mitre.
        trim.push(new BoxGeometry(.04,.31,.043).rotateZ(-.64).rotateX(-.56).translate(.028,.943,.15));
      }
      if(type === "q"){
        turn([[.129,.798],[.16,.85],[.204,.939],[.245,1.015],[.178,.984],[0,.974]]);
        bead(0,1.01,0,.125);
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4;
          body.push(new BoxGeometry(.06,.172,.058).rotateX(.42).translate(0,1.028,.222).rotateY(a));
          bead(.257*Math.sin(a),1.115,.257*Math.cos(a),.045,trim);
        }
        bead(0,1.163,0,.048,trim);
      }
      if(type === "k"){
        turn([[.129,.858],[.172,.906],[.222,.983],[.22,1.038],[.193,1.087],[.09,1.126],[0,1.13]]);
        trim.push(new RoundedBoxGeometry(.096,.336,.097,2,.014).translate(0,1.238,0),
          new RoundedBoxGeometry(.304,.095,.098,2,.014).translate(0,1.284,0));
      }
    }
    const combine = parts => mergeGeometries(parts.map(g=>g.index ? g.toNonIndexed() : g)).scale(size,size,size);
    const wood = combine(body), metal = combine(trim);
    for(const side of ["w","b"]){
      const group = new Group();
      for(const mesh of [new Mesh(wood,side === "w" ? ivory : ebony), new Mesh(metal,brass)]){
        mesh.castShadow = mesh.receiveShadow = true;
        group.add(mesh);
      }
      models[side+type] = group;
    }
  }
  return models;
}
