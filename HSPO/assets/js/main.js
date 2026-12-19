// The project page presents one recorded example and the aggregate benchmark results.
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const { contexts, bounds, vds, fine, scores } = window.HSPO_DATA;
  const maximum = Math.log1p(Math.max(...vds));
  const explanations = [
    'Masking the image sharply lowers this probability at the first reading.',
    'The model has already written 22. Either image now gives nearly the same probability.',
    'During addition, the preceding text makes the digit predictable even without the diagram.'
  ];

  function drawExample() {
    const points = vds.map((value, i) => `${3 * (i + .5)},${(108 - 100 * Math.log1p(value) / maximum).toFixed(3)}`).join(' ');
    byId('preview-signal').innerHTML = [
      '<path class="chart-grid" d="M0 34H918M0 72H918"/>',
      `<polygon class="signal-area" points="0,112 ${points} 918,112"/>`,
      `<polyline points="${points}" stroke-width="1.8" vector-effect="non-scaling-stroke" fill="none" stroke-linejoin="round"/>`
    ].join('');
    bounds.slice(1).forEach((end, i) => {
      const length = end - bounds[i];
      const segment = document.createElement('div');
      segment.style.flex = String(length);
      const label = document.createElement('span');
      label.textContent = i + 1;
      segment.append(label);
      byId('segments').append(segment);
      const preview = document.createElement('span');
      preview.style.flex = String(length);
      byId('preview-horizons').append(preview);
    });
    byId('fine').innerHTML = [...fine].map((selected, i) => selected === '1' ? `<rect x="${i}" width="1" height="24"/>` : '').join('');
  }

  function inspectToken(index) {
    const horizon = bounds.findIndex(end => end > index);
    const marker = byId('preview-locator');
    marker.style.left = `${100 * (index + .5) / vds.length}%`;
    marker.style.setProperty('--signal-y', `${100 * (108 - 100 * Math.log1p(vds[index]) / maximum) / 112}%`);
    [...byId('preview-horizons').children].forEach((segment, i) => segment.classList.toggle('active', i === horizon - 1));
    byId('token-scrubber').value = index + 1;
    byId('token-scrubber').setAttribute('aria-valuetext', `Token ${index + 1}, horizon ${horizon}, visual dependency score ${vds[index].toFixed(3)}`);
    byId('signal-readout').textContent = `Token ${index + 1} · Horizon ${horizon} · VDS ${vds[index].toFixed(3)}`;
  }

  function chooseStage(stage) {
    document.querySelectorAll('[data-stage]').forEach(button => button.setAttribute('aria-pressed', String(+button.dataset.stage === stage)));
    const context = contexts[stage];
    inspectToken(context.idx);
    const horizon = bounds.findIndex(end => end > context.idx);
    [...byId('segments').children].forEach((segment, i) => segment.classList.toggle('active', i === horizon - 1));
    for (const [name, logProbability] of [['clear', context.original], ['mask', context.masked]]) {
      const probability = 100 * Math.exp(logProbability);
      byId(`${name}-bar`).style.width = `${probability}%`;
      byId(`${name}-value`).textContent = `${probability.toFixed(3)}%`;
    }
    byId('observation').textContent = explanations[stage];
  }

  const scaleDescriptions = {
    horizon: 'Neighboring predictions share a policy update within each visual horizon. Together, the horizons cover the full response.',
    token: 'The token branch adds individual refinement at 123 visually dependent positions in this example.',
    both: 'HSPO combines full-response horizon coverage with selective token refinement.'
  };
  function chooseScale(scale) {
    document.querySelectorAll('[data-scale]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.scale === scale)));
    byId('scales-demo').dataset.mode = scale;
    byId('scale-description').textContent = scaleDescriptions[scale];
  }

  let currentSize = '7B';
  let currentMetric = 'overall';
  const metrics = { overall: { index: 12, label: 'Overall' }, math: { index: 6, label: 'Math' }, general: { index: 11, label: 'General' } };
  const methodSources = {
    Base: { label: 'Qwen2.5-VL', url: 'https://qwenlm.github.io/blog/qwen2.5-vl/', title: 'Qwen2.5-VL — starting model before this RL training' },
    GRPO: { label: 'GRPO', url: 'https://arxiv.org/abs/2402.03300', title: 'Group Relative Policy Optimization — DeepSeekMath' },
    GSPO: { label: 'GSPO', url: 'https://qwen.ai/blog?id=gspo', title: 'Group Sequence Policy Optimization — official project blog' },
    SAPO: { label: 'SAPO', url: 'https://qwen.ai/blog?id=sapo', title: 'Soft Adaptive Policy Optimization — official project blog' },
    DAPO: { label: 'DAPO', url: 'https://dapo-sia.github.io/', title: 'Decoupled Clip and Dynamic sAmpling Policy Optimization — project page' },
    VPPO: { label: 'VPPO', url: 'https://github.com/huaixuheqing/VPPO-RL', title: 'Visually-Perceptive Policy Optimization — official project' }
  };
  const format = number => number.toFixed(1);
  function renderResults() {
    const rows = scores[currentSize];
    const metric = metrics[currentMetric];
    const value = rows.HSPO[metric.index];
    document.querySelectorAll('[data-size]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.size === currentSize)));
    document.querySelectorAll('[data-metric]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.metric === currentMetric)));
    byId('result-model').textContent = `Qwen2.5-VL-${currentSize} · HSPO`;
    byId('result-value').innerHTML = `${format(value)}<span>%</span>`;
    byId('result-label').textContent = `${metric.label} accuracy@8`;
    byId('gain-base').textContent = `+${format(value - rows.Base[metric.index])} pts`;
    byId('gain-vppo').textContent = `+${format(value - rows.VPPO[metric.index])} pts`;
    byId('starting-model-note').textContent = `Starting model: Qwen2.5-VL-${currentSize} before this RL training.`;
    byId('results-chart-title').textContent = `${currentSize} ${metric.label.toLowerCase()} accuracy by method (%)`;
    byId('results-bars').innerHTML = Object.entries(rows)
      .sort(([, a], [, b]) => b[metric.index] - a[metric.index])
      .map(([method, values]) => {
        const source = methodSources[method];
        const label = source
          ? `<a class="bar-method" href="${source.url}" target="_blank" rel="noopener" title="${source.title}"${method === 'Base' ? ' aria-describedby="starting-model-note"' : ''}>${source.label}</a>`
          : `<span class="bar-method">${method}</span>`;
        return `<li class="result-bar-row${method === 'HSPO' ? ' is-hspo' : ''}">${label}<span class="bar-track" aria-hidden="true"><i class="bar-fill" style="width:${values[metric.index]}%"></i></span><span class="bar-value">${format(values[metric.index])}%</span></li>`;
      })
      .join('');
  }

  drawExample();
  chooseStage(0);
  renderResults();
  document.querySelectorAll('[data-stage]').forEach(button => button.addEventListener('click', () => chooseStage(+button.dataset.stage)));
  document.querySelectorAll('[data-scale]').forEach(button => button.addEventListener('click', () => chooseScale(button.dataset.scale)));
  document.querySelectorAll('[data-size]').forEach(button => button.addEventListener('click', () => { currentSize = button.dataset.size; renderResults(); }));
  document.querySelectorAll('[data-metric]').forEach(button => button.addEventListener('click', () => { currentMetric = button.dataset.metric; renderResults(); }));
  document.querySelectorAll('[data-image]').forEach(button => button.addEventListener('click', () => {
    const image = button.dataset.image;
    document.querySelectorAll('[data-image]').forEach(control => control.setAttribute('aria-pressed', String(control.dataset.image === image)));
    byId('image-original').hidden = image !== 'original';
    byId('image-masked').hidden = image !== 'masked';
  }));
  byId('token-scrubber').addEventListener('input', event => inspectToken(+event.target.value - 1));
})();
