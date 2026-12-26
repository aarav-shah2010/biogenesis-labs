const epsilon=1e-6;
const featuresToSignal = {
  glucotrace:x=>x[0],
  ferriscope:x=>(x[0]-x[1])/(Math.abs(x[2])>epsilon?x[2]:epsilon),
  nephroratio:x=>Math.log(Math.max(epsilon,x[0]-x[2])/Math.max(epsilon,x[1]-x[3])),
  lactapatch:x=>x[0],
  triagearray:x=>[x[0]-x[4],x[1]-x[4]],
  histaguard:x=>x[0]-x[2],
  tearprism:x=>x[0]-x[3],
};
const dot=(weights,x)=>weights[0]+x.reduce((sum,value,index)=>sum+weights[index+1]*value,0);
export function inferSynthetic(model,config,x) {
  if(x.length!==model.feature_names.length||x.some((v,i)=>{
    const [min,max]=config.feature_ranges[model.feature_names[i]];
    return !Number.isFinite(v)||v<min||v>max;
  })) return null;
  const signal=featuresToSignal[model.id](x);
  const {physics,task,weights,dummy}=model;
  if(task==='multi')return {ridge:weights.map(row=>dot(row,x)),conventional:physics.params.outputs.map((p,i)=>p.a*signal[i]+p.b),dummy};
  if(task==='binary'){
    const score=dot(weights,x);
    return {ridge:Number(score>=model.threshold),conventional:Number(signal>=physics.params.threshold),dummy,score};
  }
  const {a,b}=physics.params;
  return {ridge:dot(weights,x),conventional:a*signal+b,dummy};
}
