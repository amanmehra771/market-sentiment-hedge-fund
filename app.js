const POSITIVE = ['up','gain','beat','strong','bullish','soars','surge','rally','outperform','upgrade'];
const NEGATIVE = ['down','fall','weak','loss','bearish','plunge','drop','miss','downgrade','slump'];
const NEUTRAL = ['steady','flat','unchanged','maintain','neutral','stable'];


const KEY = 'mst_history_v1';


const symbolEl = document.getElementById('symbol');
const headlineEl = document.getElementById('headline');
const analyzeBtn = document.getElementById('analyzeBtn');
const addSampleBtn = document.getElementById('addSampleBtn');
const historyList = document.getElementById('historyList');
const resultsEl = document.getElementById('results');
const titleSummary = document.getElementById('titleSummary');
const metaSymbol = document.getElementById('metaSymbol');
const metaScore = document.getElementById('metaScore');
const metaCategory = document.getElementById('metaCategory');
const exportBtn = document.getElementById('exportBtn');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');


let sentChart = null;
let chartLabels = [];
let chartData = [];


function normalize(s){
  return (s||'').toLowerCase();
}
function countMatches(text, list){
  const t = normalize(text);
  let count = 0;
  for(const w of list){
    
    const re = new RegExp('\\b' + w + '\\b','gi');
    const m = t.match(re);
    if(m) count += m.length;
  }
  return count;
}
function computeScore(headline){
  
  const p = countMatches(headline, POSITIVE);
  const n = countMatches(headline, NEGATIVE);
  const score = p - n;
  return score; 
}
function toCategory(score){
  if(score > 0) return 'Bullish';
  if(score < 0) return 'Bearish';
  return 'Neutral';
}


function loadHistory(){
  try{
    const raw = localStorage.getItem(KEY);
    if(!raw) return [];
    return JSON.parse(raw);
  }catch(e){ return [];}
}
function saveHistory(arr){
  localStorage.setItem(KEY, JSON.stringify(arr));
}


function renderHistory(){
  const hist = loadHistory();
  if(hist.length === 0){
    historyList.innerHTML = '<div class="muted">No saved searches yet</div>';
    return;
  }
  historyList.innerHTML = '';
  for(const item of hist.slice().reverse()){
    const div = document.createElement('div');
    div.className = 'item';
    div.innerHTML = `<div>
      <div style="font-weight:600">${escapeHtml(item.symbol||'—')}</div>
      <div class="meta">${new Date(item.time).toLocaleString()}</div>
    </div>
    <div class="meta">${toCategory(item.score)} • ${item.score}</div>`;
    div.addEventListener('click', ()=>{ showDetails(item); });
    historyList.appendChild(div);
  }
}

function renderResult(item){
  
  const card = document.createElement('div');
  card.className = 'result-card';
  const cat = toCategory(item.score);
  card.innerHTML = `<div><strong>${escapeHtml(item.headline)}</strong>
    <span class="score">${item.score}</span></div>
    <div class="meta">${escapeHtml(item.symbol||'—')} • ${cat}</div>`;
  resultsEl.prepend(card);
}

function showDetails(item){
  titleSummary.textContent = `Analysis — ${item.symbol||'—'}`;
  metaSymbol.textContent = item.symbol||'—';
  metaScore.textContent = item.score;
  metaCategory.textContent = toCategory(item.score);
  
  pushChartPoint(item.symbol || 'X', item.score);
}

function escapeHtml(s){
  return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
}


function initChart(){
  const ctx = document.getElementById('sentChart').getContext('2d');
  sentChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: chartLabels,
      datasets: [{
        label: 'Sentiment score',
        data: chartData,
        borderWidth: 1
      }]
    },
    options: {
      scales: {
        y: { beginAtZero: true }
      },
      plugins: {
        legend: { display: false }
      }
    }
  });
}
function pushChartPoint(label, value){
  chartLabels.push(label);
  chartData.push(value);
  
  if(chartLabels.length > 10){ chartLabels.shift(); chartData.shift(); }
  sentChart.update();
}


function analyzeAndSave(){
  const sym = symbolEl.value.trim() || '—';
  const headline = headlineEl.value.trim();
  if(!headline){
    alert('Please paste a headline or short paragraph for analysis.');
    return;
  }
  const score = computeScore(headline);
  const item = { symbol: sym, headline, score, time: Date.now() };

  
  renderResult(item);
  showDetails(item);

  
  const hist = loadHistory();
  hist.push(item);
  saveHistory(hist);
  renderHistory();

  
  headlineEl.value = '';
}


function exportJSON(){
  const data = loadHistory();
  const blob = new Blob([JSON.stringify(data, null, 2)], {type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'mst_history.json';
  a.click();
}


function addSampleHeadlines(){
  const samples = [
    {symbol:'AAPL', headline:'Apple shares rally after strong earnings beat'},
    {symbol:'TSLA', headline:'Tesla stock plunges after production miss'},
    {symbol:'GOOG', headline:'Alphabet steady as ad revenue grows slightly'},
    {symbol:'BTC', headline:'Bitcoin surges as institutional demand ramps up'},
    {symbol:'AMZN', headline:'Amazon faces weak guidance, stock down'}
  ];
  let hist = loadHistory();
  for(const s of samples){
    const score = computeScore(s.headline);
    const item = {...s, score, time: Date.now()};
    hist.push(item);
    renderResult(item);
    pushChartPoint(s.symbol, score);
  }
  saveHistory(hist);
  renderHistory();
}


document.addEventListener('DOMContentLoaded', ()=>{
  renderHistory();
  initChart();
  
  const hist = loadHistory();
  for(const h of hist.slice(-10)){
    chartLabels.push(h.symbol || 'X');
    chartData.push(h.score || 0);
  }
  sentChart.update();
});

analyzeBtn.addEventListener('click', analyzeAndSave);
addSampleBtn.addEventListener('click', addSampleHeadlines);
exportBtn.addEventListener('click', exportJSON);
clearHistoryBtn.addEventListener('click', ()=>{
  if(!confirm('Clear all saved history?')) return;
  localStorage.removeItem(KEY);
  chartLabels = []; chartData = []; sentChart.data.labels = []; sentChart.data.datasets[0].data = []; sentChart.update();
  renderHistory();
  resultsEl.innerHTML = '';
  titleSummary.textContent = 'No analysis yet';
  metaSymbol.textContent = '—';
  metaScore.textContent = '—';
  metaCategory.textContent = '—';
});
