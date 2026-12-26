export const channels = {
  glucotrace:[{name:'Glucose', knee:.57, rate:3.5, bias:1, mode:'enzyme'}],
  ferriscope:[{name:'Ferritin', knee:.38, rate:2.9, bias:1.20, mode:'binding'}],
  nephroratio:[{name:'Albumin',knee:.63,rate:4.3,bias:.83,mode:'binding'},{name:'Creatinine',knee:.88,rate:3.0,bias:.36,mode:'enzyme'}],
  lactapatch:[{name:'Lactate',knee:.50,rate:2.7,bias:1.14,mode:'transport'}],
  triagearray:[{name:'CRP',knee:.42,rate:3.4,bias:1.26,mode:'binding'},{name:'Procalcitonin',knee:.61,rate:2.4,bias:.72,mode:'binding'}],
  histaguard:[{name:'Histamine',knee:.59,rate:2.9,bias:1.66,mode:'enzyme'}],
  tearprism:[{name:'MMP-9',knee:.47,rate:2.4,bias:1.38,mode:'binding'}],
};
export const twinDefaults = {target:50, second:56, noise:8, temperature:25, light:10, drift:6, interference:8, calibration:94, time:100};
const clamp = (x,low,high) => Math.max(low,Math.min(high,x));
const noiseAt = (i,seed) => Math.sin(i*12.9898 + seed*78.233)*.6 + Math.sin(i*6.41 + seed*1.15)*.4;
const mean = values => values.reduce((a,b)=>a+b,0)/values.length;
const deviation = values => {
  const center = mean(values);
  return Math.sqrt(mean(values.map(v=>(v-center)**2)));
};
export function simulate(id, settings) {
  const {target,second,noise,temperature,light,drift,interference,calibration,time} = settings;
  const end = time/100;
  const driftInput = (drift - 6)*.0024;
  const interferenceInput = interference*.0019;
  const lightInput = light*.0032;
  const tempInput = (temperature - 25)*.014;
  const modeled = channels[id].map((ch,index) => {
    const c = (index ? second : target)/100;
    const delay = ch.mode === 'transport' ? .20 : ch.mode === 'binding' ? .085 : .035;
    const rate = ch.rate*Math.exp(tempInput);
    const response = t => c/(c+ch.knee)*(1-Math.exp(-rate*Math.max(0,t-delay)));
    const latest = 47;
    const raw = [], processed = [];
    for (let i=0;i<=latest;i++) {
      const t = i/latest * end;
      const ref = 1 + .20*lightInput + driftInput*t;
      const reading = response(t)*ref + .040 + driftInput*t + lightInput + ch.bias*interferenceInput + noiseAt(i,2+index)*noise*.00175;
      const referenceCorrected = (reading-.04-driftInput*t-lightInput-ch.bias*interferenceInput)/ref;
      const compensation = (calibration/100)*referenceCorrected + (1-calibration/100)*(reading-.04);
      raw.push(clamp(reading,0,1));
      processed.push(compensation);
    }
    const elapsed = Math.max(0,end-delay);
    const inverse = (s,factor) => {
      const f = clamp(s/Math.max(.001,factor),0,1);
      const estimate = (f >= .995 ? 2 : ch.knee*f/(1-f));
      return estimate*100;
    };
    const estimate = values => inverse(mean(values.slice(-5)), 1-Math.exp(-rate*Math.max(0,end*(1-2/latest)-delay)));
    const base = inverse(mean(raw.slice(-5))-.04,1-Math.exp(-ch.rate*Math.max(0,end*(1-2/latest)-delay)));
    const value = estimate(processed);
    const uncertainty = Math.max(1.5, deviation(processed.slice(-7))*120 + (100-calibration)*.13 + interference*ch.bias*.10 + (1-end)*8);
    const flags = [
      ...(elapsed < .22 ? ['Insufficient reaction time'] : []),
      ...(raw.slice(-5).some(v=>v>=.985) ? ['Optical clipping'] : []),
      ...(calibration<45 ? ['Calibration confidence below model limit'] : []),
      ...(temperature<14||temperature>38 ? ['Temperature outside modeled envelope'] : []),
      ...(interference>62 ? ['Interference outside modeled envelope'] : []),
      ...(noise>45 ? ['Noise outside modeled envelope'] : []),
      ...(id==='nephroratio' && index===1 && (value < 12 || c < .12) ? ['Creatinine-equivalent channel below simulation guard'] : []),
    ];
    const flagsAreFatal = flags.length > 0;
    return {...ch, raw, processed, value, base, uncertainty, trueValue:c*100, error:value-c*100, valid:!flagsAreFatal, flags};
  });
  const valid = modeled.every(x=>x.valid);
  let ratio = null;
  if (id==='nephroratio' && valid) {
    const [a,b] = modeled;
    ratio = {value:a.value/b.value, trueValue:a.trueValue/b.trueValue, uncertainty:Math.hypot(a.uncertainty/b.value,a.value*b.uncertainty/(b.value*b.value))};
  }
  return {modeled,valid,ratio};
}
