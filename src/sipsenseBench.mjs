const header = 'sample_id,phase,condition,known_mg_dl,active_start,active_end,blank_start,blank_end';
const phases = new Set(['calibration', 'validation']);
const conditions = new Set(['clear', 'colored']);
const csvNumber = /^-?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;

export const benchTemplate = header + '\n';
export const exampleBench = benchTemplate + [
  'cal-0,calibration,clear,0,0.010,0.010,0.010,0.010',
  'cal-2,calibration,clear,2,0.010,0.090,0.010,0.010',
  'cal-5,calibration,clear,5,0.010,0.210,0.010,0.010',
  'val-clear,validation,clear,2,0.011,0.095,0.010,0.011',
  'val-orange,validation,colored,2,0.110,0.225,0.110,0.145',
  'val-colored-zero,validation,colored,0,0.110,0.146,0.110,0.145',
  'val-high,validation,colored,5,0.110,0.355,0.110,0.145',
].join('\n') + '\n';

export function parseBench(csv) {
  const [first, ...lines] = csv.trim().replace(/^\uFEFF/, '').split(/\r?\n/);
  if (first.split(',').map(cell => cell.trim()).join(',') !== header) {
    throw new Error('Use the eight column headings in the CSV template.');
  }
  const ids = new Set();
  return lines.flatMap((line, index) => {
    if (!line.trim()) return [];
    const [id, phase, condition, ...numbers] = line.split(',').map(cell => cell.trim());
    if (!/^[\w.-]+$/.test(id) || ids.has(id) || !phases.has(phase) ||
        !conditions.has(condition) || numbers.length !== 5 ||
        numbers.some(cell => !csvNumber.test(cell) || !Number.isFinite(Number(cell))) ||
        Number(numbers[0]) < 0) {
      throw new Error(`Check row ${index + 2}. Use a unique sample ID, an allowed phase and condition, and five numeric readings.`);
    }
    ids.add(id);
    const [known, activeStart, activeEnd, blankStart, blankEnd] = numbers.map(Number);
    const active = activeEnd - activeStart;
    const corrected = active - (blankEnd - blankStart);
    if (!Number.isFinite(active) || !Number.isFinite(corrected)) {
      throw new Error(`Readings on row ${index + 2} are outside the supported numeric range.`);
    }
    return [{id, phase, condition, known, active, corrected}];
  });
}

function fit(rows, key) {
  const count = rows.length;
  const signalMean = rows.reduce((sum, row) => sum + row[key], 0) / count;
  const knownMean = rows.reduce((sum, row) => sum + row.known, 0) / count;
  const covariance = rows.reduce((sum, row) => sum + (row[key] - signalMean) * (row.known - knownMean), 0);
  const variance = rows.reduce((sum, row) => sum + (row.known - knownMean) ** 2, 0);
  const slope = covariance / variance;
  if (!Number.isFinite(slope) || slope <= 0) throw new Error('Both calibration curves need a positive glucose response.');
  return {slope, intercept:signalMean - slope * knownMean};
}

export function compareBench(rows) {
  const calibration = rows.filter(row => row.phase === 'calibration');
  const validation = rows.filter(row => row.phase === 'validation');
  if (new Set(calibration.map(row => row.known)).size < 3 || !calibration.some(row => row.known === 0)) {
    throw new Error('Calibration needs a zero standard and at least two different nonzero standards.');
  }
  if (!calibration.every(row => row.condition === 'clear')) throw new Error('Use clear standards for calibration and save colored challenges for validation.');
  if (!validation.length) throw new Error('Add at least one independently prepared validation sample.');
  const max = Math.max(...calibration.map(row => row.known));
  if (validation.some(row => row.known > max)) throw new Error('Keep the known validation concentrations within the calibration range.');
  const activeFit = fit(calibration, 'active');
  const correctedFit = fit(calibration, 'corrected');
  const predict = (signal, curve) => (signal - curve.intercept) / curve.slope;
  const pairs = validation.map(row => ({
    ...row,
    activeEstimate: predict(row.active, activeFit),
    correctedEstimate: predict(row.corrected, correctedFit),
  }));
  const groups = [...conditions].flatMap(condition => {
    const group = pairs.filter(row => row.condition === condition);
    if (!group.length) return [];
    const mae = key => group.reduce((sum, row) => sum + Math.abs(row[key] - row.known), 0) / group.length;
    return [{condition, count: group.length, active:mae('activeEstimate'), corrected:mae('correctedEstimate')}];
  });
  return {pairs, groups, calibrationCount:calibration.length, max};
}
