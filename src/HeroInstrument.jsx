import {useEffect,useRef,useState} from 'react';

export default function HeroInstrument({id='glucotrace', interactive=false}) {
  const host=useRef(null);
  const [ready,setReady]=useState(false);
  useEffect(()=>{
    if(!host.current) return;
    const node=host.current;
    let active=true, dispose=()=>{};
    setReady(false);
    (async()=>{
      const [THREE,{GLTFLoader}]=await Promise.all([import('three'),import('three/addons/loaders/GLTFLoader.js')]);
      if (!active) return;
      const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});
      renderer.setPixelRatio(Math.min(devicePixelRatio,2));
      renderer.outputColorSpace=THREE.SRGBColorSpace;
      renderer.toneMapping=THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure=1.03;
      node.appendChild(renderer.domElement);
      const scene=new THREE.Scene();
      const camera=new THREE.PerspectiveCamera(32,1,.01,6000);
      scene.add(new THREE.HemisphereLight('#efffff','#24414a',1.3));
      const key=new THREE.DirectionalLight('#ffffff',2.6);
      key.position.set(0,5,4);
      scene.add(key);
      const back=new THREE.DirectionalLight('#8dffeb',2.25);
      back.position.set(-4,2,-4);
      scene.add(back);
      const fill=new THREE.DirectionalLight('#a6aafa',0.7);
      fill.position.set(4,-1,3);
      scene.add(fill);
      const pivot=new THREE.Group();
      scene.add(pivot);
      let frame=0, model, phase=0, speed=0;
      const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
      const resize=new ResizeObserver(()=>{
        const {width,height}=node.getBoundingClientRect();
        if(width<1 || height<1) return;
        renderer.setSize(width,height,false);
        camera.aspect=width/height;
        camera.updateProjectionMatrix();
        renderer.render(scene,camera);
      });
      resize.observe(node);
      const draw=()=>{
        if(!active) return;
        if(interactive&&!still) {
          phase+=.012;
          speed+=(.0008-speed)*.03;
          pivot.rotation.y+=speed;
          pivot.position.y=Math.sin(phase)*.025;
        }
        renderer.render(scene,camera);
        if(interactive&&!still) frame=requestAnimationFrame(draw);
      };
      dispose=()=>{
        resize.disconnect();
        cancelAnimationFrame(frame);
        if(model) model.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material]) m.dispose();}});
        renderer.dispose();
        renderer.domElement.remove();
      };
      const glb=await new GLTFLoader().loadAsync(`/cad/${id}/assembly.glb`);
      if(!active) return;
      model=glb.scene;
      const unit=new THREE.Box3().setFromObject(model);
      const size=unit.getSize(new THREE.Vector3());
      const center=unit.getCenter(new THREE.Vector3());
      const factor=3.00/Math.max(size.x,size.y,size.z);
      model.scale.multiplyScalar(factor);
      model.position.sub(center.multiplyScalar(factor));
      if(interactive && id==='glucotrace') {
        const lift={hood:.024,badge:.024,bridge:.012,tcs34725:.012,'photodiode-package':.012,'rail-deck':.006};
        for(const [name,offset] of Object.entries(lift)){
          const part=model.getObjectByName(name);
          if(part)part.position.y+=offset;
        }
      }
      pivot.add(model);
      camera.position.set(3.4,2.9,4.6);
      camera.lookAt(0,0,0);
      setReady(true);
      draw();
    })().catch(()=>{dispose();dispose=()=>{};});
    return ()=>{active=false;dispose();};
  },[id,interactive]);
  return <div className={`hero-model ${ready?'has-model':''}`} role="img" aria-label={`${id} engineering assembly preview`} ref={host}><img src={`/previews/${id}.webp`} alt="" onError={e=>e.currentTarget.hidden=true}/></div>;
}
