import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

import payload from '../model/scene.gz';

const clamp=v=>Math.min(1,Math.max(0,v));
function ease(t,a,b){const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}
const vec=(...a)=>new T.Vector3(...a);
function light(scene,color,power,position) {
  const key=new T.DirectionalLight(color,power);
  key.position.set(...position);scene.add(key)
}
function finishSurface(m){
  if(m.name==='Carbon braid'){
    m.onBeforeCompile=s=>{
      s.vertexShader='varying vec3 weave;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n weave=position;');
      s.fragmentShader='varying vec3 weave;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 q = vec2(weave.x+weave.z,weave.y+weave.x-weave.z);
        q=vec2(q.x-q.y,q.x+q.y)*2100.;
        float vis=1.-smoothstep(1.0,4.,max(fwidth(q).x,fwidth(q).y));
        float pattern = sin(q.x)*sin(q.y)*.5+sin(q.x*2.)*.13;
        diffuseColor.rgb *= 1. + vis * pattern;
      `);
    };
  }
  m.side=T.FrontSide;
  const finish={
    'Satin titanium':[.91,.27,1.18],'Machined chamfer':[.96,.18,1.14],
    'Anodised rotor':[.92,.22,1.1],'Graphite':[.62,.36,.84],
    'Black powdercoat':[.53,.39,.78],'Blade':[.8,.245,.91],
    'Polished steel':[.98,.16,1.2],'Carbon braid':[.68,.29,.81],
    'Optical coating':[.91,.1,1.38],'Lens edge':[.94,.17,1.18]
  }[m.name];
  if(finish)[m.metalness,m.roughness,m.envMapIntensity]=finish;
  else m.envMapIntensity=.65;
  if(['Graphite','Black powdercoat','Satin titanium','Anodised rotor'].includes(m.name)){
    // Fine surface grain, in model coordinates so highlights follow the metal.
    m.onBeforeCompile=s=>{
      s.vertexShader='varying vec3 coat;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncoat=position;');
      s.fragmentShader='varying vec3 coat;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        vec3 seed=fract(floor(coat*17000.)*vec3(.1031,.1030,.0973));
        seed+=dot(seed,seed.yzx+33.33);
        float grain=fract((seed.x+seed.y)*seed.z)-.5;
        float strength=1.-smoothstep(.00007,.00032,length(fwidth(coat)));
        roughnessFactor+=grain*.096*strength;
        diffuseColor.rgb*=1.+grain*.19*strength;
      `);
    };
  }
}
async function makeStage(){
  const buffer=await new Response(new Blob([payload]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const {scene:model}=await new GLTFLoader().parseAsync(buffer,'');
  const surface=new T.Scene(),pivot=new T.Group();
  model.position.y=.036;
  pivot.add(model);surface.add(pivot);
  const mats=new Set();
  model.traverse(o=>{if(o.isMesh)mats.add(o.material)});
  mats.forEach(finishSurface);
  const attachment=model.getObjectByName('ActionCam');
  const plunger=model.getObjectByName('Plunger');
  const fans=[0,1,2,3].map(i=>model.getObjectByName('Fan'+i));
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance',premultipliedAlpha:true});
  renderer.setClearColor(0,0);
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.88;
  // Bake broad photographic softboxes and narrow reflection strips into the environment.
  const env=new T.Scene(),baker=new T.PMREMGenerator(renderer);
  env.background=new T.Color(.065,.078,.105);
  const panel=(x,y,z,w,h,color,lum,tilt=0)=>{
    const m=new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(lum),side:T.DoubleSide});
    const box=new T.Mesh(new T.PlaneGeometry(w,h),m);
    box.position.set(x,y,z);box.lookAt(0,0,0);box.rotateZ(tilt);env.add(box);
  };
  panel(-3,4,1,5,2.4,0xfff6eb,8,-.28);
  panel(2,3,-4,6,.72,0xe0f0ff,17,.2);
  panel(4,1,1,.65,5,0xc4e3ff,12,-.2);
  panel(-4,0,-2,.48,6,0xe7f6ff,14,.2);
  panel(-2,-1,4,1.5,3,0xeff5ff,2,-.3);
  panel(0,-4,-1,6,.65,0xb5cde7,5);
  const envTarget=baker.fromScene(env,.02);
  surface.environment=envTarget.texture;
  env.children.forEach(o=>{o.geometry.dispose();o.material.dispose()});baker.dispose();
  light(surface,0xfffbf4,1.64,[-3,5,2]);
  light(surface,0xafdaff,3.4,[2,2,-4]);
  light(surface,0xcde5ff,.68,[-2,-1,1]);
  light(surface,0xffead7,.46,[3,-1,1]);
  const canvas=renderer.domElement;
  canvas.setAttribute('aria-hidden','true');
  let oldW,oldH;
  const point=vec(),target=vec();
  function prep(el,w,h){
    if(el!==canvas.parentElement)el.append(canvas);
    if(w!==oldW||h!==oldH){
      oldW=w;oldH=h;
      renderer.setPixelRatio(Math.min(devicePixelRatio||1,2,Math.sqrt(1200000/(w*h))));
      renderer.setSize(w,h,false);
    }
  }
  // The exploded view uses independent Blender assemblies, all distances in metres.
  const moduleByName=name=>model.getObjectByName(name);
  const moving=['PowerPack','GuardRing','LowerDeck','Sleeve','Spar0','Spar1','Motor0','Motor1','Motor2','Motor3'].map(moduleByName);
  const fanBases=fans.map(o=>o.position.clone());
  const sheet=new T.OrthographicCamera(-1,1,1,-1,.01,6);
  const marks=new T.Group();model.add(marks);
  const line=new T.LineDashedMaterial({color:0xd75617,transparent:true,opacity:.55,dashSize:.003,gapSize:.003,depthWrite:false});
  const rails=[];
  const fillLight=new T.DirectionalLight(0xd1eafe,1.2);
  fillLight.position.set(0,-2,2);surface.add(fillLight);
  for(const pos of [...fanBases,vec(0,0,0)]){
    const path=new T.BufferGeometry().setFromPoints([vec(pos.x,pos.x===0 ? .119:.075,pos.z),vec(pos.x,pos.x===0?-.475:-.14,pos.z)]);
    const rail=new T.Line(path,line);
    rail.computeLineDistances();marks.add(rail);rails.push(path);
  }
  function mechanism(el,t,x,y){
    const w=el.clientWidth,h=el.clientHeight,aspect=w/h,phone=aspect<1.23;
    prep(el,w,h);
    surface.environmentRotation.y=-.48+.85*t;
    const k=ease(t,.09,.42)-ease(t,.58,.82);
    const kLeg=ease(t,.025,.34)-ease(t,.64,.85);
    const blades=ease(t,.13,.43)-ease(t,.55,.77);
    // Open the struts sideways; leave the motors and fans coaxial with their own mounts.
    attachment.visible=false;
    moving[0].position.y=.096*k;
    moving[1].position.y=-.099*blades;
    moving[2].position.y=-.132*k;
    moving[3].position.y=-.116*kLeg;
    moving[4].position.set(-.067*kLeg,-.117*kLeg,0);
    moving[5].position.set( .067*kLeg,-.117*kLeg,0);
    plunger.position.y=-.143*kLeg+.026*Math.sin(Math.PI*ease(t,.815,.965));
    fans.forEach((fan,i)=>{
      moving[6+i].position.y=.04*blades;
      fan.position.copy(fanBases[i]);fan.position.y-=.042*blades;
      fan.rotation.y=(1-i%2*2)*(t*15)+i*.51;
    });
    marks.visible=k>.005;line.opacity=k*.66;
    fillLight.visible=true;
    const yaw=-.58+1.6*ease(t,.0,.56)-.98*ease(t,.52,.91)+x;
    const roll=-(phone ? .35:.76)+(phone ? .14:.04)*k;
    pivot.rotation.set(.27+.24*blades+y*.13,yaw,roll,'ZXY');
    pivot.position.set(0,0,0);
    const reach=phone?Math.max(.46,.339/aspect):Math.max(.45,.49/aspect);
    const span=(reach+(phone ? .19:.166)*kLeg);
    target.set(0,-.103-.017*kLeg,0).applyQuaternion(pivot.quaternion);
    sheet.left=-span*.5*aspect;sheet.right=-sheet.left;
    sheet.top=span*.5;sheet.bottom=-sheet.top;
    sheet.position.copy(target).add(point.set(0,0,1.5));
    sheet.lookAt(target);sheet.updateProjectionMatrix();
    renderer.render(surface,sheet);
    el.style.setProperty('--spread',ease(k,.27,.9).toFixed(3));
    const project=(name,v)=>{
      const q=v.applyMatrix4(model.matrixWorld).project(sheet);
      el.style.setProperty('--'+name+'-x',(50+q.x*50).toFixed(2)+'%');
      el.style.setProperty('--'+name+'-y',(50-q.y*50).toFixed(2)+'%');
    };
    project('rod',vec(0,-.30-.143*kLeg,0));
    project('motor',vec(.051,.04*blades,.051));
  }
  function dispose(){
    rails.forEach(r=>r.dispose());line.dispose();mats.forEach(m=>m.dispose());
    model.traverse(o=>o.geometry?.dispose());
    envTarget.dispose();renderer.dispose();canvas.remove();
  }
  return {mechanism,dispose}
}
window.createHopAssembly = makeStage;
