import {useEffect,useRef,useState} from 'react';
import {Box,Crosshair,Grid2X2,Layers,Maximize,MousePointer2,Play,RotateCcw,RotateCw,ScanLine,SquareSplitHorizontal,Waves} from 'lucide-react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

function dimensions(vals) {return vals?.map(value=>Number(value).toLocaleString('en-US',{maximumFractionDigits:2})).join(' × ');}
const presets={
  assembled:{explode:0,opacity:1,cut:false,flow:false,dimensions:false},
  exploded:{explode:66,opacity:1,cut:false,flow:false,dimensions:false},
  optics:{explode:0,opacity:.18,cut:false,flow:true,dimensions:false},
  section:{explode:0,opacity:1,cut:true,flow:false,dimensions:true},
};
const initial={preset:'assembled',turntable:false,channel:'both',explode:0,opacity:1,cut:false,cutAt:52,speed:1,layer:'All',selected:null,playing:false,flow:false,dimensions:false};

export default function Viewer({id}) {
  const viewport=useRef(null);
  const panel=useRef(null);
  const pinned=useRef(null);
  const isSipSense=id==='sipsense';
  const dimensionTag=useRef(null);
  const setting=useRef(initial);
  const actions=useRef(null);
  const [state,setState]=useState(initial);
  const [manifest,setManifest]=useState(null);
  const [status,setStatus]=useState('loading');
  const pick=key=>setState(s=>({...s,selected:s.selected===key?null:key}));
  const toggle=key=>setState(s=>({...s,[key]:!s[key]}));
  const edit=(key,value)=>setState(s=>({...s,[key]:value}));
  const applyPreset=key=>{
    setState(s=>({...s,...presets[key],preset:key,layer:'All',playing:false,turntable:false}));
    actions.current?.view('orbit',key==='exploded'?1.35:1);
  };
  const resetView=()=>{
    setState(initial);
    actions.current?.view('orbit');
  };
  setting.current=state;
  const selected=manifest?.parts.find(p=>p.id===state.selected);
  useEffect(()=>{
    const node=viewport.current;
    setStatus('loading');
    setManifest(null);
    setState(initial);
    const abort=new AbortController();
    let active=true, cleanup=()=>{};
    const manifestPath=`/cad/${id}/manifest.json`;
    (async()=>{
      const response=await fetch(manifestPath,{signal:abort.signal});
      if(!response.ok||!response.headers.get('Content-Type')?.includes('json')) throw Error('Assembly manifest unavailable.');
      const manifest=await response.json();
      if(!active) return;
      setManifest(manifest);
      const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});
      renderer.setPixelRatio(Math.min(devicePixelRatio,2));
      renderer.outputColorSpace=THREE.SRGBColorSpace;
      renderer.localClippingEnabled=true;
      renderer.toneMapping=THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure=1.02;
      renderer.domElement.setAttribute('aria-label',`${manifest.name} 3D viewport`);
      node.prepend(renderer.domElement);
      const scene=new THREE.Scene();
      const camera=new THREE.PerspectiveCamera(38,1,.0001,200);
      const controls=new OrbitControls(camera,renderer.domElement);
      controls.enableDamping=true;
      controls.dampingFactor=.13;
      controls.minDistance=.03;
      const north=new THREE.HemisphereLight('#e4faf5','#365869',1.3);
      const key=new THREE.DirectionalLight('#fff8ed',2.65);
      const fill=new THREE.DirectionalLight('#8dffea',1.9);
      key.position.set(2,4,5);
      fill.position.set(-4,3,-5);
      scene.add(north,key,fill);
      const root=new THREE.Group();
      scene.add(root);
      const clip=new THREE.Plane(new THREE.Vector3(-1,0,0),0);
      const annotation=new THREE.Vector3();
      const follow=new THREE.Vector3();
      const disposeMaterials=new Set();
      const disposeGeometry=new Set();
      const objects=new Map();
      let frame=0, press, playTime=0, last=0, timelineSpeed=0, flowPhase=0;
      let currentExplode=0;
      let targetMove=null;
      const setSize=()=>{
        const rect=node.getBoundingClientRect();
        if(!rect.width||!rect.height) return;
        renderer.setSize(rect.width,rect.height,false);
        camera.aspect=rect.width/rect.height;
        camera.updateProjectionMatrix();
      };
      const resize=new ResizeObserver(setSize);
      resize.observe(node);
      const box=new THREE.Box3();
      const picker=new THREE.Raycaster(), cursor=new THREE.Vector2();
      const showObjects=id=>[...objects.values()].filter(item=>!id||item.part.id===id);
      const onDown=e=>{press=[e.clientX,e.clientY];};
      const onUp=e=>{
        if(e.button!==0||!press||Math.hypot(press[0]-e.clientX,press[1]-e.clientY)>5) return;
        const b=renderer.domElement.getBoundingClientRect();
        cursor.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);
        picker.setFromCamera(cursor,camera);
        const current=setting.current;
        const hit=picker.intersectObjects(showObjects().filter(o=>o.node.visible).flatMap(o=>o.meshes),false).find(h=>!current.cut||clip.distanceToPoint(h.point)>=0);
        if(hit) pick(hit.object.userData.partId);
      };
      renderer.domElement.addEventListener('pointerdown',onDown);
      renderer.domElement.addEventListener('pointerup',onUp);
      cleanup=()=>{
        resize.disconnect();
        cancelAnimationFrame(frame);
        controls.dispose();
        renderer.domElement.removeEventListener('pointerdown',onDown);
        renderer.domElement.removeEventListener('pointerup',onUp);
        for(const m of disposeMaterials) m.dispose();
        for(const g of disposeGeometry) g.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
      const {scene:model}=await new GLTFLoader().loadAsync(`/cad/${id}/assembly.glb`);
      if(!active) {
        model.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
        return;
      }
      root.add(model);
      const minMax=box.setFromObject(root).clone();
      const initialCenter=minMax.getCenter(new THREE.Vector3());
      const extent=minMax.getSize(new THREE.Vector3());
      const unit=Math.max(extent.x,extent.y,extent.z);
      const restDistance=unit*(extent.y>extent.x?2.75:2.05);
      const cameraHome=new THREE.Vector3(1.05,isSipSense?1.55:.78,1.35).normalize().multiplyScalar(restDistance).add(initialCenter);
      camera.near=Math.max(unit/1000,.0001);
      camera.far=unit*35;
      camera.position.copy(cameraHome);
      camera.updateProjectionMatrix();
      controls.maxDistance=unit*8;
      controls.minDistance=unit*.22;
      controls.target.copy(initialCenter);
      controls.update();
      for(const part of manifest.parts){
        const n=model.getObjectByName(part.id);
        if(!n) continue;
        const meshes=[];
        const center=box.setFromObject(n).getCenter(new THREE.Vector3());
        const p=n.position.clone();
        n.traverse(o=>{
          if(!o.isMesh) return;
          const source=o.material;
          o.material=source.clone();
          o.userData.partId=part.id;
          meshes.push(o);
          disposeGeometry.add(o.geometry);
          disposeMaterials.add(source);
          disposeMaterials.add(o.material);
        });
        objects.set(part.id,{node:n,meshes,original:p,center,part});
      }
      const helper=new THREE.Box3Helper(minMax,'#87e5cf');
      helper.material.transparent=true;
      helper.material.opacity=.66;
      helper.visible=false;
      scene.add(helper);
      disposeMaterials.add(helper.material);disposeGeometry.add(helper.geometry);
      const coverParts=new Set(manifest.coverParts??['hood','badge']);
      const paths=Object.entries(manifest.signalRoutes??{both:manifest.signalRoute??['reference-card','tcs34725','pico','usb-port']}).map(([channel,ids])=>{
        const route=ids.map(key=>objects.get(key)).filter(Boolean);
        const hue=channel==='reference'?'#64dfef':channel==='enzyme'?'#ff849e':'#f8df87';
        const light=new THREE.Mesh(new THREE.SphereGeometry(unit*.014,12,10),new THREE.MeshBasicMaterial({color:hue,depthTest:false}));
        const tube=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:hue,transparent:true,opacity:.83,depthTest:false}));
        light.visible=tube.visible=false;
        light.renderOrder=tube.renderOrder=2;
        scene.add(light,tube);
        for(const item of [light,tube]){
          disposeMaterials.add(item.material);
          disposeGeometry.add(item.geometry);
        }
        const positions=new Float32Array(route.length*3);
        tube.geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
        return {channel,route,light,tube,positions};
      });
      const viewOffset={
        orbit:cameraHome.clone().sub(initialCenter).normalize(),top:new THREE.Vector3(0,1,.001).normalize(),
        front:new THREE.Vector3(0,0,1),side:new THREE.Vector3(1,0,0),
      };
      actions.current={
        view:(view,scale=1)=>{
          const distance=restDistance*scale;
          targetMove={target:initialCenter.clone(),camera:viewOffset[view].clone().multiplyScalar(distance).add(initialCenter)};
        },
        focus:id=>{
          const o=objects.get(id);
          if(!o) return;
          const center=box.setFromObject(o.node).getCenter(new THREE.Vector3());
          targetMove={target:center,camera:camera.position.clone().sub(controls.target).setLength(restDistance*.70).add(center)};
        },
        fullscreen:()=>{const parent=panel.current;if(document.fullscreenElement) document.exitFullscreen?.().catch(()=>{});else parent?.requestFullscreen?.().catch(()=>{});},
      };
      const draw=now=>{
        if(!active) return;
        const seconds=Math.min(.05,(now-(last||now))/1000);
        last=now;
        const st=setting.current;
        const smooth=Math.min(1,seconds*14);
        if(st.playing){
          playTime+=seconds*st.speed;
          timelineSpeed=Math.max(0,1-playTime/3.2);
          if(playTime>=3.2){playTime=0;setState(s=>({...s,playing:false,explode:0}));}
        }else{playTime=0;timelineSpeed=0;}
        currentExplode+=((st.playing?100*timelineSpeed:st.explode)-currentExplode)*smooth;
        const focused=objects.get(st.selected);
        clip.constant=minMax.min.x+st.cutAt/100*extent.x;
        helper.visible=st.dimensions;
        const setup=[];
        for(const obj of objects.values()){
          const relevant=st.layer==='All'||obj.part.layer===st.layer;
          obj.node.visible=relevant;
          if(!relevant) continue;
          const playOffset=st.playing?Math.max(0,Math.min(1,timelineSpeed*1.4-setup.length*.013))*100:currentExplode;
          setup.push(obj);
          const distance=unit*.0037*playOffset;
          follow.fromArray(obj.part.explode).multiplyScalar(distance).add(obj.original);
          obj.node.position.lerp(follow, smooth);
          for(const m of obj.meshes){
            const mat=m.material;
            const cover=coverParts.has(obj.part.id);
            const opacity=cover?st.opacity:1;
            const clipping=st.cut?[clip]:null;
            if(m.material.clippingPlanes?.length!==(clipping?.length??undefined)) {
              mat.clippingPlanes=clipping;
              mat.needsUpdate=true;
            }
            mat.opacity=opacity;
            mat.transparent=opacity<.999;
            mat.depthWrite=opacity>.8;
            mat.side=st.cut?THREE.DoubleSide:THREE.FrontSide;
            mat.emissive?.set(obj===focused?'#46ad91':'#000000');
            mat.emissiveIntensity=obj===focused?.35:0;
          }
        }
        flowPhase+=seconds*st.speed*.75;
        for(const {channel,route,light,tube,positions} of paths){
          const show=st.flow&&(st.channel==='both'||channel===st.channel)&&route.length>=2&&route.every(part=>part.node.visible);
          light.visible=tube.visible=show;
          if(!show) continue;
          for(let i=0;i<route.length;i++){
            const part=route[i];
            follow.copy(part.center).sub(part.original).add(part.node.position).toArray(positions,i*3);
          }
          tube.geometry.attributes.position.needsUpdate=true;
          tube.geometry.computeBoundingSphere();
          const phase=flowPhase%(route.length-1);
          const index=Math.floor(phase)*3;
          light.position.fromArray(positions,index).lerp(follow.fromArray(positions,index+3),phase%1);
        }
        controls.autoRotate=st.turntable&&!targetMove;
        controls.autoRotateSpeed=1.4*st.speed;
        if(targetMove){
          controls.target.lerp(targetMove.target,smooth);
          camera.position.lerp(targetMove.camera,smooth);
          if(camera.position.distanceTo(targetMove.camera)<unit*.001) targetMove=null;
        }
        controls.update(seconds);
        function labelAt(el,vec){
          annotation.copy(vec).project(camera);
          const show=Math.abs(annotation.x)<.96&&Math.abs(annotation.y)<.96&&annotation.z<1;
          if(el){
            el.hidden=!show;
            el.style.left=`${(annotation.x+1)*50}%`;
            el.style.top=`${(1-annotation.y)*50}%`;
          }
        }
        if(focused&&focused.node.visible) labelAt(pinned.current,focused.center.clone().sub(focused.original).add(focused.node.position));
        else if(pinned.current) pinned.current.hidden=true;
        if(st.dimensions) labelAt(dimensionTag.current,new THREE.Vector3(minMax.max.x,minMax.max.y,minMax.max.z));
        else if(dimensionTag.current) dimensionTag.current.hidden=true;
        renderer.render(scene,camera);
        frame=requestAnimationFrame(draw);
      };
      setStatus('ready');
      frame=requestAnimationFrame(draw);
    })().catch(error=>{
      if(active&&error.name!=='AbortError') {
        cleanup();cleanup=()=>{};
        setStatus('fallback');
      }
    });
    return ()=>{active=false;abort.abort();actions.current=null;cleanup();};
  },[id]);
  const layers=[...new Set(manifest?.parts.map(p=>p.layer))];
  const hasChannels=Boolean(manifest?.signalRoutes?.enzyme&&manifest?.signalRoutes?.reference);
  const activePreset=presets[state.preset];
  const presetMatches=Object.keys(activePreset).every(key=>activePreset[key]===state[key]);
  const layerCode={'Enclosure':'L1','Electronics':'L2','Cartridge':'L3','Structure':'L4','Optics':'L5'};
  const bridgeCode=id=>id==='dock-bridge'?'L6':(layerCode[manifest?.parts.find(q=>q.id===id)?.layer]??'');
  const parts=manifest?.parts.filter(p=>state.layer==='All'||p.layer===state.layer)??[];
  return <section ref={panel} className={`panel model-panel ${isSipSense?'sipsense-viewer':''}`} aria-label="3D assembly visualizer">
    <header className="viewer-head"><div><div className="eyebrow">Digital assembly{isSipSense&&manifest?.designRevision?` · Rev ${manifest.designRevision}`:null}</div><h3>{isSipSense?'SipSense dock':(manifest?.name??'Engineering assembly')}</h3></div><div className="viewer-icons">
      <button className="icon" type="button" title="Reset camera" aria-label="Reset camera" onClick={resetView}><RotateCcw size={17}/></button>
      <button className="icon" type="button" title="Fullscreen viewer" aria-label="Fullscreen viewer" onClick={()=>actions.current?.fullscreen()}><Maximize size={17}/></button>
    </div></header>
    {isSipSense&&<div className="viewer-presets switchrow" role="group" aria-label="Assembly presets">
      {Object.entries({assembled:'Assembled',exploded:'Exploded',optics:'Optical paths',section:'Cutaway'}).map(([key,label])=>
        <button type="button" key={key} aria-pressed={presetMatches&&state.preset===key}
          className={presetMatches&&state.preset===key?'active':''} onClick={()=>applyPreset(key)}>{label}</button>)}
    </div>}
    <div className="viewer-grid">
      <div>
        <div className="viewer-viewport" ref={viewport}>
          {status==='loading'&&<span className="viewer-message">Loading assembly…</span>}
          {status==='fallback'&&<div className="viewer-message fallback"><img alt={`${manifest?.name??'Instrument'} CAD render`} src={`/previews/${id}.webp`}/><p>The interactive model requires supported WebGL. The STEP and GLB downloads remain available.</p></div>}
          <span className="viewport-pin" ref={pinned} hidden>{selected?.name}</span>
          <span className="viewport-pin dim" ref={dimensionTag} hidden>{dimensions(manifest?.dimensionsMm)} mm</span>
          {isSipSense&&status==='ready'&&<div className="viewer-cameras switchrow" role="group" aria-label="Camera views">
            {Object.entries({orbit:'Orbit',top:'Top',front:'Front',side:'Side'}).map(([key,label])=>
              <button key={key} type="button" onClick={()=>{edit('turntable',false);actions.current?.view(key);}}>{label}</button>)}
          </div>}
          <span className="viewer-hint">Drag orbit · Scroll zoom · Right-drag pan</span>
        </div>
        <div className="viewer-bar switchrow">
          <button type="button" aria-pressed={state.playing} onClick={()=>toggle('playing')}><Play size={16}/>{state.playing?'Pause assembly':'Play assembly'}</button>
          <button type="button" aria-pressed={state.cut} onClick={()=>toggle('cut')}><SquareSplitHorizontal size={16}/> Section</button>
          <button type="button" aria-pressed={state.dimensions} onClick={()=>toggle('dimensions')}><Grid2X2 size={16}/> Dimensions</button>
          {isSipSense&&<button type="button" aria-pressed={state.turntable} onClick={()=>toggle('turntable')}><RotateCw size={16}/> Turntable</button>}
          {!id.startsWith('display-')&&<button type="button" aria-pressed={state.flow} onClick={()=>toggle('flow')}><Waves size={16}/> Signal flow</button>}
        </div>
      </div>
      <aside className="viewer-controls">
        <label className="slider"><span>Explosion<output>{state.explode}%</output></span><input aria-label="Explosion distance" type="range" min="0" max="100" value={state.explode} onChange={e=>edit('explode',+e.target.value)}/></label>
        <label className="slider"><span>Enclosure opacity<output>{Math.round(state.opacity*100)}%</output></span><input aria-label="Enclosure opacity" type="range" min=".12" max="1" step=".01" value={state.opacity} onChange={e=>edit('opacity',+e.target.value)}/></label>
        <label className="slider"><span>Animation speed<output>{state.speed.toFixed(1)}×</output></span><input aria-label="Animation speed" type="range" min=".2" max="2" step=".1" value={state.speed} onChange={e=>edit('speed',+e.target.value)}/></label>
        <label className="slider"><span>Assembly layer<output>{state.layer}</output></span><input aria-label="Assembly layer" aria-valuetext={state.layer} type="range" min="0" max={layers.length} value={layers.indexOf(state.layer)+1} onChange={e=>{const index=+e.target.value;setState(s=>({...s,selected:null,layer:layers[index-1]??'All'}));}}/></label>
        {state.cut&&<label className="slider"><span>Cut position<output>{state.cutAt}%</output></span><input aria-label="Cut position" type="range" min="0" max="100" value={state.cutAt} onChange={e=>edit('cutAt',+e.target.value)}/></label>}
        <label className="select-field"><span><Layers size={14}/> Select component</span><select aria-label="Select component" value={state.selected??''} onChange={e=>edit('selected',e.target.value||null)}><option value="">Choose a component</option>{parts.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select></label>
        {isSipSense&&parts.length>0&&<div className="viewer-parts" role="group" aria-label="Assembly components">
          {parts.map(part=><button type="button" key={part.id} aria-pressed={state.selected===part.id}
            onClick={()=>pick(part.id)}><i style={{background:part.hue}}/><span style={{flex:1}}>{part.name}</span><span className='viewer-layer-badge'>{part.id==='dock-bridge'?'L6':(layerCode[part.layer]??'')}</span></button>)}
        </div>}
        {hasChannels&&state.flow&&<div className="viewer-channels">
          <label className="select-field"><span>Signal channel</span><select value={state.channel} onChange={e=>edit('channel',e.target.value)}>
            <option value="both">Both channels</option><option value="enzyme">Enzyme channel</option><option value="reference">Reference channel</option>
          </select></label>
          <p className="caption"><span>Enzyme</span> · <span>Reference</span> · simulated signal flow</p>
        </div>}
        {selected?<div className="viewer-selection"><div className="panel-title"><h3>{selected.name}</h3><button type="button" className="icon" title="Focus component" aria-label="Focus component" onClick={()=>actions.current?.focus(selected.id)}><Crosshair size={16}/></button></div><p>{selected.function}</p><dl><div><dt>Dimensions</dt><dd>{dimensions(selected.dimensionsMm)} mm</dd></div><div><dt>Material</dt><dd>{selected.material}</dd></div><div><dt>Estimated component cost</dt><dd>{selected.costUsd>0?`$${selected.costUsd.toFixed(2)}`:'Included or modeled reference'}</dd></div></dl></div>:<p className="caption viewer-select-hint"><MousePointer2 size={15}/> Select a visible part or use the component menu.</p>}
      </aside>
    </div>
    <footer className="viewer-status"><span><Box size={15}/> {dimensions(manifest?.dimensionsMm)??'—'} mm</span>{isSipSense&&manifest&&<span>{manifest.parts.length} parts · {manifest.parts.filter(part=>part.printable).length} printable · PLA</span>}<span><ScanLine size={15}/> {manifest?.status??'Digital assembly'}</span></footer>
  </section>;
}
