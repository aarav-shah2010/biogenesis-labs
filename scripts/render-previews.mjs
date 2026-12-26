import {access,mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {identity} from '../data/assessment.mjs';

const browser=await chromium.launch({
  headless:true,
  executablePath:process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader'],
});
const url=process.env.STUDIO_URL||'http://127.0.0.1:4176';
const ids=identity.map(c=>c.id).concat(['display-glucotrace','display-nephroratio']);
const folder=new URL('../public/previews/',import.meta.url);
await mkdir(folder,{recursive:true});
try{
  const page=await browser.newPage();
  await page.goto(url);
  for(const id of ids){
    const data=await page.evaluate(async id=>{
      const THREE=await import('/node_modules/three/build/three.module.js');
      const {GLTFLoader}=await import('/node_modules/three/examples/jsm/loaders/GLTFLoader.js');
      const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
      renderer.setSize(720,470,false);
      renderer.outputColorSpace=THREE.SRGBColorSpace;
      renderer.toneMapping=THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure=1.00;
      const scene=new THREE.Scene();
      scene.add(new THREE.HemisphereLight('#efffff','#314852',1.25));
      for(const [color,power,x,y,z] of [['#fffcf3',2.65,0,3,1],['#86fff1',1.85,-4,3,-4],['#7eb3ff',.55,2,-.5,3]]){
        const light=new THREE.DirectionalLight(color,power);
        light.position.set(x,y,z);
        scene.add(light);
      }
      const {scene:model}=await new GLTFLoader().loadAsync('/cad/'+id+'/assembly.glb');
      const bounds=new THREE.Box3().setFromObject(model);
      const size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
      const factor=3.55/Math.max(...size.toArray());
      model.scale.multiplyScalar(factor);
      model.position.sub(center.multiplyScalar(factor));
      scene.add(model);
      const camera=new THREE.PerspectiveCamera(29,720/470,.01,100);
      camera.position.set(4.1,3.3,5.35);
      camera.lookAt(0,0,0);
      renderer.render(scene,camera);
      const preview=renderer.domElement.toDataURL('image/webp',.91).split(',')[1];
      model.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
      renderer.dispose(); renderer.forceContextLoss();
      return preview;
    },id);
    const target=new URL(id+'.webp',folder);
    await writeFile(target,Buffer.from(data,'base64'));
    await access(target);
    console.log('Rendered',id);
  }
}finally{await browser.close();}
