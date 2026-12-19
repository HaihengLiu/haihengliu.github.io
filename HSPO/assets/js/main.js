// Interactive figures and result tables for the HSPO project page.
// Loaded with `defer` after data.js, so the DOM and window.HSPO_DATA are ready.
(() => {
'use strict';
const byId = id => document.getElementById(id);
const {contexts, bounds, vds, fine, scores} = window.HSPO_DATA;
const explanations = [
  'Masking the image sharply lowers the probability of this digit when the model reads the top base.',
  'The model has already written 22. The digit is now highly probable with either image.',
  'During addition, the probability stays close to 100% even with the diagram masked.'
];
const interpretation = [
  'The second digit has the highest VDS in this response. The fine branch selects it for an individual update.',
  'The digits of 22 receive no individual refinement here. They share a horizon with the addition that follows.',
  'All ten tokens of “22 + 37 = 59” fall outside the fine selection. Their shared horizon still covers the entire sum.'
];

function drawTrace() {
  const maximum = Math.log1p(Math.max(...vds));
  const points = vds.map((d,i) => (i+.5)+','+(60 - 57*Math.log1p(d)/maximum).toFixed(3)).join(' ');
  byId('vds').innerHTML = '<polyline points="'+points+'" stroke="#08766e" stroke-width="1.65" vector-effect="non-scaling-stroke" fill="none" stroke-linejoin="round"/>';
  byId('fine').innerHTML = [...fine].map((selected,i) => selected==='1' ?
    '<rect x="'+i+'" width="1" height="24" fill="#d47839"/>' : '').join('');
  bounds.slice(1).forEach((end,i) => {
    const length = end - bounds[i];
    const box = document.createElement('div');
    box.style.width = (100*length/vds.length)+'%';
    const number = document.createElement('span');
    number.textContent = i+1;
    box.append(number);
    byId('segments').append(box);
  });
}
function chooseStage(s) {
  document.querySelectorAll('[data-stage]').forEach(el => el.setAttribute('aria-pressed',String(+el.dataset.stage===s)));
  const c = contexts[s];
  const horizon = bounds.findIndex(end=>end>c.idx);
  for (const [name,lp] of [['clear',c.original],['mask',c.masked]]) {
    const pct = 100*Math.exp(lp);
    byId(name+'-bar').style.width = pct+'%';
    byId(name+'-value').textContent = pct.toFixed(3)+'%';
  }
  byId('observation').textContent = explanations[s];
  byId('locator').style.left = (100*(c.idx+.5)/vds.length)+'%';
  [...byId('segments').children].forEach((box,i)=> box.classList.toggle('active',i===horizon-1));
  const prefix = document.createElement('b');
  prefix.textContent = 'Token '+(c.idx+1)+' · Horizon '+horizon+' ('+(bounds[horizon]-bounds[horizon-1])+' tokens). ';
  byId('where').replaceChildren(prefix, interpretation[s]);
}
const percentage = new Intl.NumberFormat('en-US',{minimumFractionDigits:1,maximumFractionDigits:1});
const tasks = ['MathVerse','DynaMath','MMK12','Geo3K','MathVision','WeMath','LogicVista','MMMU-Pro','EMMA','CharXiv'];
function scoreRow(name,values,highlight=false) {
  return '<tr'+(highlight?' class="key"':'')+'><th scope="row">'+name+'</th>'+
    values.map(n=>'<td>'+percentage.format(n)+'</td>').join('')+'</tr>';
}
function chooseSize(size) {
  document.querySelectorAll('[data-size]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.size===size)));
  const rows = scores[size];
  const methods = Object.keys(rows);
  const overall = rows.HSPO[12];
  const delta = (overall-rows.VPPO[12]).toFixed(1);
  const change = (overall-rows.Base[12]).toFixed(1);
  byId('result-text').innerHTML = 'On Qwen2.5-VL-'+size+', HSPO reaches <strong>'+overall.toFixed(1)+'%</strong> average accuracy across ten benchmarks. This is <strong>'+delta+' percentage points</strong> above VPPO and '+change+' points above the starting model.';
  byId('results-table').setAttribute('aria-label',size+' mean accuracy by benchmark group');
  byId('results-table').tBodies[0].innerHTML = methods.map(name=>{
    const r = rows[name];
    return scoreRow(name==='Base'?'Base model':name,[r[6],r[11],r[12]],name==='HSPO');
  }).join('');
  byId('benchmark-label').textContent = 'Accuracy by benchmark · '+size+' (%)';
  byId('benchmarks').setAttribute('aria-label',size+' individual benchmark accuracy');
  byId('benchmarks').tHead.rows[0].innerHTML = ['Benchmark',...methods].map(label=>'<th scope="col">'+label+'</th>').join('');
  byId('benchmarks').tBodies[0].innerHTML = tasks.map((task,i)=>scoreRow(task,methods.map(name=>rows[name][i+(i>=6?1:0)]))).join('');
}
drawTrace();
chooseStage(0);
chooseSize('7B');
document.querySelectorAll('[data-stage]').forEach(b=>b.addEventListener('click',()=>chooseStage(+b.dataset.stage)));
document.querySelectorAll('[data-size]').forEach(b=>b.addEventListener('click',()=>chooseSize(b.dataset.size)));
})();
