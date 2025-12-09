/* Simple SPA Navigation + Mood + Timer (client-only) */
const screens = document.querySelectorAll('[data-screen]');
const navButtons = document.querySelectorAll('[data-go]');
const moodCards = document.querySelectorAll('.mood-card');
const moodBanner = document.getElementById('moodBanner');
const greeting = document.getElementById('greeting');
const moodTagline = document.getElementById('moodTagline');
const quoteEl = document.getElementById('quote');
const timerMoodBadge = document.getElementById('timerMoodBadge');
const planSuggestion = document.getElementById('planSuggestion');
const goodVibes = document.getElementById('goodVibes');
const authEmail = document.getElementById('authEmail');
const authPassword = document.getElementById('authPassword');
const authContinue = document.getElementById('authContinue');
const authForm = document.getElementById('authForm');
const themeToggle = document.getElementById('themeToggle');
const streakInline = document.getElementById('streakInline');

// Dashboard widgets
const todoList = document.getElementById('todoList');
const todoInput = document.getElementById('todoInput');
const todoAdd = document.getElementById('todoAdd');
const journalQuick = document.getElementById('journalQuick');
const aiRecommendation = document.getElementById('aiRecommendation');
const musicToggle = document.getElementById('musicToggle');
const buddyToggle = document.getElementById('buddyToggle');
const buddyCard = document.getElementById('buddyCard');
const buddyText = document.getElementById('buddyText');
// AI Chat elements
const chatPanel = document.getElementById('chatPanel');
const chatMessages = document.getElementById('chatMessages');
const chatInput = document.getElementById('chatInput');
const chatSend = document.getElementById('chatSend');

const MOODS = {
  happy: {
    label: 'Happy',
    gradient: 'linear-gradient(135deg,#FFF7C2,#FFD27A)',
    quotes: ['Share your sunshine. The work will follow.','Joy fuels focus.','Let your good mood set the tone.']
  },
  calm: {
    label: 'Calm',
    gradient: 'linear-gradient(135deg,#C6F1FF,#B6E3E9)',
    quotes: ['Slow is smooth. Smooth is fast.','Breathe in clarity.','Quiet mind, steady progress.']
  },
  motivated: {
    label: 'Motivated',
    gradient: 'linear-gradient(135deg,#D0F8D9,#A7F3D0)',
    quotes: ['Momentum loves action.','Start sharp. Stay kind.','You’re closer than you think.']
  },
  tired: {
    label: 'Tired',
    gradient: 'linear-gradient(135deg,#E6E1FF,#D8CCFF)',
    quotes: ['Gentle steps still move you.','Lower the volume, keep the pace.','Kindness to self first, then study.']
  },
  stressed: {
    label: 'Stressed',
    gradient: 'linear-gradient(135deg,#FFD1DC,#FFC2D1)',
    quotes: ['One thing at a time.','You are safe to slow down.','Small wins count.']
  },
  anxious: {
    label: 'Anxious',
    gradient: 'linear-gradient(135deg,#E9ECEF,#DEE2E6)',
    quotes: ['Name it. Breathe. Begin.','Anchor to the next minute.','Gentle focus is enough.']
  }
};

const PLANS = {
  happy: '45 mins creative review + 10 min recap.',
  calm: '30 mins reading + 5 min break.',
  motivated: '60 mins problem solving + 10 min reflection.',
  tired: '20 mins light notes + 5 min stretch.',
  stressed: '25 mins single-task focus + 5 min breathwork.',
  anxious: '15 mins grounding reading + 5 min walk.'
};

const VIBES = {
  happy: ['You’ve got this ☀️','Keep shining ✨','Good energy, great focus 🔆'],
  calm: ['Stay soft, stay steady 🌿','One page at a time 🌊','Quiet mind, clear steps 🫧'],
  motivated: ['Focus mode: ON 🔆','Make it count 💪','Momentum loves you 🚀'],
  tired: ['Gentle pace is still progress 😴','Kindness fuels energy 💜','Low volume, steady steps 🌙'],
  stressed: ['One breath, one task 🫁','You are safe to slow down 🤍','Small wins matter 🎯'],
  anxious: ['Anchor to the moment 🪷','Gentle focus is enough 🤍','You’re doing fine 🫶']
};

let state = {
  screen: 'landing',
  mood: 'calm',
  persona: null,
  duration: 25,
  secondsLeft: 25 * 60,
  timerId: null,
  running: false,
  vibesId: null
};

function transitionTo(targetScreen){
  if(state.screen === targetScreen) return;
  const current = Array.from(screens).find(s=>!s.classList.contains('hidden'));
  const next = Array.from(screens).find(s=>s.getAttribute('data-screen')===targetScreen);
  if(!next) return;
  state.screen = targetScreen;
  if(current){
    current.classList.remove('fade-in');
    current.classList.add('fade-out');
    setTimeout(()=>{
      current.classList.add('hidden');
      current.classList.remove('fade-out');
      next.classList.remove('hidden');
      next.classList.add('fade-in');
    }, 220);
  } else {
    next.classList.remove('hidden');
    next.classList.add('fade-in');
  }
}

function applyMood(){
  const m = MOODS[state.mood];
  if(!m) return;
  // Apply to body to update global CSS variables and background drift
  document.body.setAttribute('data-mood', state.mood);
  if(moodBanner){ moodBanner.style.backgroundImage = m.gradient; }
  if(timerMoodBadge){ timerMoodBadge.textContent = `${m.label} mode`; }
  const greetWord = new Date().getHours() < 12 ? 'Good morning' : (new Date().getHours()<18 ? 'Good afternoon' : 'Good evening');
  if(greeting){
    const tone = personaTone();
    greeting.textContent = `${greetWord} · ${m.label} focus` + (tone ? ` — ${tone}` : '');
  }
  if(moodTagline){ moodTagline.textContent = 'We shaped the vibe to match your energy.'; }
  if(quoteEl){
    const q = m.quotes[Math.floor(Math.random()*m.quotes.length)];
    quoteEl.textContent = `“${q}”`;
  }
  // Plan suggestion
  if(planSuggestion){ planSuggestion.textContent = `Plan: ${personaPlan(state.mood, state.persona)}`; }
  // Restart good vibes rotation
  startVibesRotation();
  // Persist last mood
  localStorage.setItem('sm_lastMood', state.mood);
  // Update AI recommendation
  updateAIRecommendation();
  // Update music engine mood
  if(audio.ctx) setupMoodSound();
  // Personalized greeting (uses stored name if any)
  try{
    const user = JSON.parse(localStorage.getItem('sm_user')||'{}');
    if(user.email){
      const name = (user.name || user.email.split('@')[0] || '').replace(/\W+/g,' ').trim();
      if(name && greeting){
        const greetWord = new Date().getHours() < 12 ? 'Good morning' : (new Date().getHours()<18 ? 'Good afternoon' : 'Good evening');
        greeting.textContent = `${greetWord} ${name} · ${m.label} focus`;
      }
    }
  }catch(e){}
}

navButtons.forEach(btn=>{
  btn.addEventListener('click',()=>{
    const target = btn.getAttribute('data-go');
    if(target){
      transitionTo(target);
      if(target==='dashboard'){ startVibesRotation(); }
      if(target==='stats'){ renderStats(); }
    }
  })
});

moodCards.forEach(card=>{
  card.addEventListener('click',()=>{
    const m = card.getAttribute('data-mood');
    if(m){
      state.mood = m;
      // visual focus on selected card
      moodCards.forEach(c=>c.style.outline='none');
      card.style.outline = '3px solid var(--accent-soft)';
      applyMood();
      // track mood selection event
      const moods = JSON.parse(localStorage.getItem('sm_moods')||'[]');
      moods.push({ mood: state.mood, ts: Date.now() });
      localStorage.setItem('sm_moods', JSON.stringify(moods));
    }
  })
});

// Timer
const display = document.getElementById('timerDisplay');
const btnStart = document.getElementById('btnStart');
const btnPause = document.getElementById('btnPause');
const btnReset = document.getElementById('btnReset');
const chips = document.querySelectorAll('.chip');
const customMinutes = document.getElementById('customMinutes');
const applyCustom = document.getElementById('applyCustom');
const progressRing = document.getElementById('progressRing');
const R_CIRC = 339.292; // circumference from SVG r=54

function renderTime(){
  const m = Math.floor(state.secondsLeft / 60).toString().padStart(2,'0');
  const s = (state.secondsLeft % 60).toString().padStart(2,'0');
  if(display) display.textContent = `${m}:${s}`;
}

function start(){
  if(state.running) return;
  state.running = true;
  state.timerId = setInterval(()=>{
    if(state.secondsLeft>0){
      state.secondsLeft--;
      renderTime();
      renderRing();
    } else {
      pause();
      completeSession();
    }
  }, 1000);
}

function pause(){
  state.running = false;
  if(state.timerId){ clearInterval(state.timerId); state.timerId = null; }
}

function reset(){
  pause();
  state.secondsLeft = state.duration * 60;
  renderTime();
  renderRing(true);
renderTodos();
updateJournalUIs();
renderStats();
// Prepare AI chat greeting silently
aiAutoGreet();

// ========= Persona Selection =========
const personaGrid = document.getElementById('personaGrid');
const personaContinue = document.getElementById('personaContinue');
let selectedPersona = state.persona;
personaGrid && personaGrid.querySelectorAll('.persona-card').forEach(card=>{
  if(card.getAttribute('data-persona')===selectedPersona){ card.classList.add('active'); }
  card.addEventListener('click', ()=>{
    personaGrid.querySelectorAll('.persona-card').forEach(c=>c.classList.remove('active'));
    card.classList.add('active');
    selectedPersona = card.getAttribute('data-persona');
  });
});
personaContinue && personaContinue.addEventListener('click', ()=>{
  if(selectedPersona){ state.persona = selectedPersona; localStorage.setItem('sm_persona', selectedPersona); }
  // go pick mood next
  transitionTo('mood');
  applyMood();
});

function personaPlan(mood, persona){
  const base = PLANS[mood] || '25 mins focus + 5 min break.';
  const map = {
    school:{
      calm:'30 mins reading + 5 min break.',
      stressed:'Take 10 min break, revise slowly.',
      happy:'Light review + 15 min practice.'
    },
    college:{
      motivated:'60 mins project work or problem solving.',
      tired:'20 mins debugging / cleanup.',
      stressed:'Single-task 25 mins; mute distractions.'
    },
    exam:{
      calm:'2 practice tests or 40 mins spaced recall.',
      motivated:'Full mock test + review.',
      anxious:'Short test (15m) + review notes.'
    },
    self:{
      happy:'Explore a new tutorial or topic!',
      calm:'30 mins course or reading.',
      tired:'Watch a short lesson + notes.'
    },
    creative:{
      happy:'Sketch/compose for 30–45 mins.',
      calm:'Practice fundamentals for 25 mins.',
      stressed:'Free-play 15 mins to reset.'
    }
  };
  const per = (persona && map[persona]) || {};
  return per[mood] || base;
}

function personaTone(){
  const tones={
    school:'Hey champ, ready to learn something new?',
    college:'Let’s tackle your next subject like a pro 💪.',
    self:'Curiosity is your superpower 🌈.',
    exam:'Steady practice wins exams 🎯.',
    creative:'Create with joy ✨.'
  };
  return state.persona ? tones[state.persona] || '' : '';
}

// Update AI recommendation to use persona
function updateAIRecommendation(){ if(!aiRecommendation) return; aiRecommendation.textContent = personaPlan(state.mood, state.persona); }

// ========= Subjects =========
const addSubjectBtn = document.getElementById('addSubjectBtn');
const subjectModal = document.getElementById('subjectModal');
const subjectNameInput = document.getElementById('subjectNameInput');
const subjectCategory = document.getElementById('subjectCategory');
const subjectSave = document.getElementById('subjectSave');
const subjectCancel = document.getElementById('subjectCancel');
const subjectsGrid = document.getElementById('subjectsGrid');
let editingSubjectId=null;

function loadSubjects(){ return JSON.parse(localStorage.getItem('sm_subjects')||'[]'); }
function saveSubjects(list){ localStorage.setItem('sm_subjects', JSON.stringify(list)); }
function openSubjectModal(edit=null){ editingSubjectId = edit? edit.id : null; if(subjectModal){ subjectModal.classList.add('show'); } if(edit){ subjectNameInput.value=edit.name; subjectCategory.value=edit.category||'Academic'; } else { subjectNameInput.value=''; subjectCategory.value='Academic'; } }
function closeSubjectModal(){ subjectModal && subjectModal.classList.remove('show'); }
addSubjectBtn && addSubjectBtn.addEventListener('click', ()=> openSubjectModal());
subjectCancel && subjectCancel.addEventListener('click', closeSubjectModal);
subjectSave && subjectSave.addEventListener('click', ()=>{
  const name=(subjectNameInput && subjectNameInput.value||'').trim(); if(!name) return;
  const category = subjectCategory.value||'Academic';
  const list = loadSubjects();
  if(editingSubjectId){ const idx=list.findIndex(s=>s.id===editingSubjectId); if(idx>-1){ list[idx].name=name; list[idx].category=category; } }
  else { list.push({ id: 'sub_'+Date.now(), name, category, sessions: 0, goal: 10 }); }
  saveSubjects(list); closeSubjectModal(); renderSubjects();
});

function renderSubjects(){ if(!subjectsGrid) return; const list = loadSubjects(); subjectsGrid.innerHTML=''; list.forEach(s=>{ const card=document.createElement('div'); card.className='subject-card'; card.setAttribute('data-id', s.id); const progress=Math.min(100, Math.round((s.sessions/(s.goal||10))*100)); card.innerHTML=`
  <div class="subject-top">
    <div class="subject-name">${s.name}</div>
    <div class="subject-actions">
      <button class="edit" title="Rename">✏️</button>
      <button class="del" title="Delete">🗑️</button>
    </div>
  </div>
  <div class="flex items-center justify-between mb-2"><span class="pill">${s.category}</span><span class="text-sm text-neutralInk">${progress}%</span></div>
  <div class="progress-wrap"><div class="progress-bar" style="width:${progress}%;"></div></div>
  `; card.addEventListener('click',(e)=>{ if(e.target.closest('.edit')||e.target.closest('.del')) return; state.currentSubjectId=s.id; highlightCurrentSubject(); }); card.querySelector('.edit').addEventListener('click',()=> openSubjectModal(s)); card.querySelector('.del').addEventListener('click',()=>{ const list=loadSubjects().filter(x=>x.id!==s.id); saveSubjects(list); renderSubjects(); }); subjectsGrid.appendChild(card); }); highlightCurrentSubject(); }

function highlightCurrentSubject(){ if(!subjectsGrid) return; subjectsGrid.querySelectorAll('.subject-card').forEach(el=>{ if(el.getAttribute('data-id')===state.currentSubjectId){ el.style.outline='3px solid var(--accent-soft)'; } else { el.style.outline='none'; } }); }

function incrementSubjectProgress(id){ const list=loadSubjects(); const idx=list.findIndex(s=>s.id===id); if(idx>-1){ list[idx].sessions=(list[idx].sessions||0)+1; saveSubjects(list); renderSubjects(); const pct=Math.min(100, Math.round((list[idx].sessions/(list[idx].goal||10))*100)); if(pct>=100){ launchConfetti(); } } }

// Suggested subjects quick add
document.querySelectorAll('[data-suggest]').forEach(btn=>{ btn.addEventListener('click',()=>{ const name=btn.getAttribute('data-suggest'); const list=loadSubjects(); if(!list.some(s=>s.name===name)){ list.push({ id:'sub_'+Date.now(), name, category:'Academic', sessions:0, goal:10 }); saveSubjects(list); renderSubjects(); } }); });

renderSubjects();

// ========= Community =========
const communityToggle = document.getElementById('communityToggle');
const communityList = document.getElementById('communityList');
function renderCommunity(){ if(!communityList) return; communityList.innerHTML=''; if(localStorage.getItem('sm_comm_off')==='1') { communityList.innerHTML='<div class="text-sm text-neutralInk">Hidden</div>'; return; } const samples=[
  'Ananya completed 3 sessions today 🎉',
  'Arjun is feeling calm and productive 🌿',
  'Mira finished a 60m deep work sprint 💪'
]; samples.forEach(t=>{ const div=document.createElement('div'); div.className='community-card'; div.textContent=t; communityList.appendChild(div); }); }
communityToggle && communityToggle.addEventListener('click', ()=>{ const off = localStorage.getItem('sm_comm_off')==='1'; localStorage.setItem('sm_comm_off', off?'0':'1'); renderCommunity(); });
renderCommunity();
}

btnStart && btnStart.addEventListener('click', start);
btnPause && btnPause.addEventListener('click', pause);
btnReset && btnReset.addEventListener('click', reset);

chips.forEach(ch=>{
  ch.addEventListener('click',()=>{
    chips.forEach(c=>c.classList.remove('active'));
    ch.classList.add('active');
    const d = parseInt(ch.getAttribute('data-duration'),10);
    state.duration = d; state.secondsLeft = d*60; if(customMinutes) customMinutes.value = d; renderTime(); renderRing(true);
  })
});

function startVibesRotation(){
  if(!goodVibes) return;
  if(state.vibesId){ clearInterval(state.vibesId); state.vibesId = null; }
  const list = VIBES[state.mood] || [];
  if(!list.length){ goodVibes.textContent = ''; return; }
  let idx = 0;
  goodVibes.textContent = list[0];
  state.vibesId = setInterval(()=>{
    idx = (idx + 1) % list.length;
    goodVibes.style.opacity = '0';
    setTimeout(()=>{
      goodVibes.textContent = list[idx];
      goodVibes.style.opacity = '1';
    }, 150);
  }, 10000);
}

// Custom duration handlers
applyCustom && applyCustom.addEventListener('click', ()=>{
  const val = Math.max(1, Math.min(180, parseInt(customMinutes.value,10)||25));
  state.duration = val;
  state.secondsLeft = val*60;
  chips.forEach(c=>c.classList.remove('active'));
  renderTime();
  renderRing(true);
});

function renderRing(reset=false){
  if(!progressRing) return;
  if(reset){
    progressRing.style.strokeDashoffset = R_CIRC.toString();
    return;
  }
  const progress = 1 - (state.secondsLeft / (state.duration*60));
  const offset = Math.max(0, Math.min(R_CIRC, R_CIRC * (1 - progress)));
  progressRing.style.strokeDashoffset = offset.toString();
}

// Session completion: record and show modal
const sessionModal = document.getElementById('sessionModal');
const sessionMessage = document.getElementById('sessionMessage');
const modalClose = document.getElementById('modalClose');
const modalStats = document.getElementById('modalStats');
const breakTipEl = document.getElementById('breakTip');
const reflectionInput = document.getElementById('reflectionInput');

function completeSession(){
  // record
  const sessions = JSON.parse(localStorage.getItem('sm_sessions')||'[]');
  const minutes = state.duration;
  const d = new Date();
  const entry = { mood: state.mood, duration: minutes, date: d.toISOString(), subjectId: state.currentSubjectId||null, persona: state.persona||null };
  sessions.push(entry);
  localStorage.setItem('sm_sessions', JSON.stringify(sessions));
  // increment subject progress if selected
  if(state.currentSubjectId){ incrementSubjectProgress(state.currentSubjectId); }
  // reflection queued for save on modal close
  // message
  if(sessionMessage){ sessionMessage.textContent = `Nice! You focused for ${minutes} minutes while feeling ${MOODS[state.mood].label}. Keep going 💪`; }
  // break tip
  const tips = ['Stretch your shoulders','Drink water','Take 3 deep breaths','Look away from screen for 20s','Walk around the room'];
  if(breakTipEl){ breakTipEl.textContent = tips[Math.floor(Math.random()*tips.length)]; }
  // show modal
  if(sessionModal){
    sessionModal.classList.remove('hidden');
    sessionModal.classList.add('flex');
  }
  renderStats();
  // confetti
  launchConfetti();
}

modalClose && modalClose.addEventListener('click',()=>{
  // save reflection if any
  const txt = (reflectionInput && reflectionInput.value || '').trim();
  if(txt){
    const entries = JSON.parse(localStorage.getItem('sm_journal')||'[]');
    entries.unshift({ text: txt, date: new Date().toISOString(), mood: state.mood });
    localStorage.setItem('sm_journal', JSON.stringify(entries.slice(0,100)));
    reflectionInput.value = '';
    updateJournalUIs();
  }
  sessionModal.classList.add('hidden');
  sessionModal.classList.remove('flex');
});
modalStats && modalStats.addEventListener('click',()=>{
  sessionModal.classList.add('hidden');
  sessionModal.classList.remove('flex');
  transitionTo('stats');
});

// Stats rendering
const moodChart = document.getElementById('moodChart');
const timeChart = document.getElementById('timeChart');
const streakDays = document.getElementById('streakDays');
const weekTotal = document.getElementById('weekTotal');
const moodInsights = document.getElementById('moodInsights');
const badges = document.getElementById('badges');
const journalPreview = document.getElementById('journalPreview');

// Journal page
const journalInput = document.getElementById('journalInput');
const journalAdd = document.getElementById('journalAdd');
const journalList = document.getElementById('journalList');

function renderStats(){
  const sessions = JSON.parse(localStorage.getItem('sm_sessions')||'[]');
  // mood distribution counts
  const counts = { happy:0, calm:0, motivated:0, tired:0, stressed:0, anxious:0 };
  sessions.forEach(s=>{ if(counts[s.mood]!==undefined) counts[s.mood]++; });
  drawMoodPie(moodChart, counts);
  // last 7 days time totals
  const days = getLastNDays(7);
  const dayTotals = days.map(d=>0);
  sessions.forEach(s=>{
    const dt = new Date(s.date);
    const key = dt.toDateString();
    days.forEach((d, i)=>{ if(new Date(d).toDateString()===key){ dayTotals[i]+= (s.duration||0); } });
  });
  drawLineChart(timeChart, dayTotals, days.map(d=> new Date(d).toLocaleDateString(undefined,{weekday:'short'}) ));
  // streak: consecutive days up to today
  const uniqueDays = new Set(sessions.map(s=> new Date(s.date).toDateString()));
  let streak = 0; let cursor = new Date();
  for(;;){
    if(uniqueDays.has(cursor.toDateString())){ streak++; cursor.setDate(cursor.getDate()-1); }
    else break;
  }
  if(streakDays){ streakDays.textContent = `${streak} day${streak===1?'':'s'}`; }
  // weekly total = last 7 days
  const total = dayTotals.reduce((a,b)=>a+b,0);
  if(weekTotal){ weekTotal.textContent = `${total}m`; }
  if(streakInline){ streakInline.textContent = `${streak} day${streak===1?'':'s'}`; }
  pulseStreakGlow();
  // insights
  updateMoodInsights(sessions);
  // badges
  renderBadges(sessions, total, streak);
  // journal preview
  updateJournalUIs();
  // ensure chat header greets with streak
  aiAutoGreet();
}

function getLastNDays(n){
  const arr=[]; const d=new Date();
  for(let i=n-1;i>=0;i--){ const x=new Date(); x.setDate(d.getDate()-i); x.setHours(0,0,0,0); arr.push(x.toISOString()); }
  return arr;
}

function drawMoodPie(canvas, counts){
  if(!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0,0,canvas.width,canvas.height);
  const values = Object.values(counts);
  const total = values.reduce((a,b)=>a+b,0) || 1;
  const colors = {
    happy: '#FFD27A', calm:'#B6E3E9', motivated:'#A7F3D0', tired:'#D8CCFF', stressed:'#FFC9D8', anxious:'#E2E6EA'
  };
  let start= -Math.PI/2; const cx=canvas.width/2, cy=canvas.height/2, r=Math.min(cx,cy)-10;
  Object.keys(counts).forEach(key=>{
    const val = counts[key]; const slice = (val/total)*Math.PI*2;
    ctx.beginPath(); ctx.moveTo(cx,cy); ctx.arc(cx,cy,r,start,start+slice); ctx.closePath();
    ctx.fillStyle = colors[key]; ctx.fill();
    start += slice;
  });
}

function drawLineChart(canvas, data, labels){
  if(!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0,0,canvas.width,canvas.height);
  const w=canvas.width, h=canvas.height, pad=32;
  // axes
  ctx.strokeStyle = 'rgba(15,23,42,0.1)'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(pad, h-pad); ctx.lineTo(w-pad, h-pad); ctx.moveTo(pad, h-pad); ctx.lineTo(pad, pad); ctx.stroke();
  const max = Math.max(10, ...data);
  const stepX = (w-2*pad)/(data.length-1||1);
  // line
  ctx.strokeStyle = getComputedStyle(document.body).getPropertyValue('--accent-strong')||'#0b1220';
  ctx.lineWidth = 3; ctx.beginPath();
  data.forEach((v,i)=>{
    const x = pad + i*stepX;
    const y = h-pad - (v/max)*(h-2*pad);
    if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
  });
  ctx.stroke();
  // dots
  ctx.fillStyle = 'white';
  data.forEach((v,i)=>{
    const x = pad + i*stepX;
    const y = h-pad - (v/max)*(h-2*pad);
    ctx.beginPath(); ctx.arc(x,y,3,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle = 'rgba(15,23,42,0.15)'; ctx.stroke();
  });
  // labels
  ctx.fillStyle = '#6b7280'; ctx.font = '12px Inter, sans-serif'; ctx.textAlign='center';
  labels.forEach((lab,i)=>{ const x = pad + i*stepX; ctx.fillText(lab, x, h-pad+16); });
}

// Mock auth
authContinue && authContinue.addEventListener('click', ()=>{
  const email = (authEmail && authEmail.value || '').trim();
  const pwd = (authPassword && authPassword.value || '').trim();
  if(email){ localStorage.setItem('sm_user', JSON.stringify({email})); }
  transitionTo('persona');
});

// Theme toggle
themeToggle && themeToggle.addEventListener('click', ()=>{
  const cur = document.body.getAttribute('data-theme')==='dark' ? 'light' : 'dark';
  if(cur==='dark') document.body.setAttribute('data-theme','dark'); else document.body.removeAttribute('data-theme');
  localStorage.setItem('sm_theme', cur);
});

// Persistence boot
const lastTheme = localStorage.getItem('sm_theme');
if(lastTheme==='dark') document.body.setAttribute('data-theme','dark');

// Contrast & Motion toggles
const contrastToggle = document.getElementById('contrastToggle');
const motionToggle = document.getElementById('motionToggle');
contrastToggle && contrastToggle.addEventListener('click', ()=>{
  const enabled = document.body.getAttribute('data-contrast')==='high';
  if(enabled){ document.body.removeAttribute('data-contrast'); localStorage.setItem('sm_contrast','off'); }
  else { document.body.setAttribute('data-contrast','high'); localStorage.setItem('sm_contrast','on'); }
});
if(localStorage.getItem('sm_contrast')==='on') document.body.setAttribute('data-contrast','high');
motionToggle && motionToggle.addEventListener('click', ()=>{
  const enabled = document.body.getAttribute('data-motion')==='reduced';
  if(enabled){ document.body.removeAttribute('data-motion'); localStorage.setItem('sm_motion','full'); }
  else { document.body.setAttribute('data-motion','reduced'); localStorage.setItem('sm_motion','reduced'); }
});
if(localStorage.getItem('sm_motion')==='reduced') document.body.setAttribute('data-motion','reduced');

// To-do list logic
function loadTodos(){ return JSON.parse(localStorage.getItem('sm_todos')||'[]'); }
function saveTodos(t){ localStorage.setItem('sm_todos', JSON.stringify(t)); }
function renderTodos(){ if(!todoList) return; const t=loadTodos(); todoList.innerHTML=''; t.forEach((it,idx)=>{ const row=document.createElement('div'); row.className='todo-item'+(it.done?' done':''); row.innerHTML=`<button class="todo-check">${it.done?'✓':''}</button><div class="flex-1">${it.text}</div>`; row.querySelector('.todo-check').addEventListener('click',()=>{ t[idx].done=!t[idx].done; saveTodos(t); renderTodos(); }); todoList.appendChild(row); }); }
todoAdd && todoAdd.addEventListener('click',()=>{ const text=(todoInput && todoInput.value||'').trim(); if(!text) return; const t=loadTodos(); t.push({text,done:false,ts:Date.now()}); saveTodos(t); todoInput.value=''; renderTodos(); });

// Journal logic
function loadJournal(){ return JSON.parse(localStorage.getItem('sm_journal')||'[]'); }
function updateJournalUIs(){
  const entries = loadJournal();
  if(journalQuick){ journalQuick.innerHTML = entries.slice(0,3).map(e=>`<div class="p-3 rounded-2xl" style="background: var(--accent-soft);">${e.text} <span class="text-neutralInk">• ${new Date(e.date).toLocaleString()}</span></div>`).join('') || 'Your reflections will appear here after sessions.'; }
  if(journalPreview){ journalPreview.innerHTML = entries.slice(0,3).map(e=>`<div class="p-3 rounded-2xl bg-white shadow-soft">${e.text} <span class="text-neutralInk">• ${new Date(e.date).toLocaleDateString()}</span></div>`).join('') || 'No entries yet.'; }
  if(journalList){ journalList.innerHTML = entries.map(e=>`<div class="p-3 rounded-2xl bg-white shadow-soft">${e.text}<div class="text-neutralInk text-xs">${new Date(e.date).toLocaleString()} • ${MOODS[e.mood||'calm']?.label||''}</div></div>`).join(''); }
}
journalAdd && journalAdd.addEventListener('click',()=>{ const txt=(journalInput && journalInput.value||'').trim(); if(!txt) return; const entries=loadJournal(); entries.unshift({text:txt,date:new Date().toISOString(),mood:state.mood}); localStorage.setItem('sm_journal', JSON.stringify(entries.slice(0,100))); journalInput.value=''; updateJournalUIs(); });

// Mood insights (last 5 sessions)
function updateMoodInsights(sessions){
  if(!moodInsights) return;
  const last = sessions.slice(-5);
  if(!last.length){ moodInsights.textContent = 'Not enough data yet.'; return; }
  const agg={} ; last.forEach(s=>{ agg[s.mood]=(agg[s.mood]||0)+ (s.duration||0); });
  let bestMood=null, bestVal=-1; Object.keys(agg).forEach(m=>{ if(agg[m]>bestVal){ bestVal=agg[m]; bestMood=m; } });
  moodInsights.textContent = `You seem most productive when ${MOODS[bestMood]?.label || 'you feel good'} 🌿 (${bestVal} minutes in last sessions).`;
}

// Badges
function renderBadges(sessions, weekTotalMinutes, streak){
  if(!badges) return;
  const set=new Set();
  const totalMinutesAll = sessions.reduce((a,b)=>a+(b.duration||0),0);
  if(streak>=3) set.add('3-Day Focus Streak 🔥');
  if(totalMinutesAll>=60) set.add('1-Hour Hero 🕐');
  if(streak>=7) set.add('Consistency Champ 🏅');
  badges.innerHTML = Array.from(set).map(b=>`<span class="px-3 py-1 rounded-full" style="background: var(--accent-soft);">${b}</span>`).join('') || 'No badges yet — keep going!';
}

// Streak glow pulse when streak increases
let lastStreakShown=0; function pulseStreakGlow(){ const sessions=JSON.parse(localStorage.getItem('sm_sessions')||'[]'); const uniqueDays=new Set(sessions.map(s=> new Date(s.date).toDateString())); let streak=0; let c=new Date(); for(;;){ if(uniqueDays.has(c.toDateString())){ streak++; c.setDate(c.getDate()-1);} else break; } if(streak>lastStreakShown){ const el=document.querySelector('.streak-glow'); if(el){ el.style.boxShadow='0 0 0 8px rgba(255,200,80,0.35), 0 10px 36px rgba(15,23,42,0.2)'; setTimeout(()=>{ el.style.boxShadow=''; }, 1200);} lastStreakShown=streak; } }

// AI Recommendation text based on mood
function updateAIRecommendation(){ if(!aiRecommendation) return; const map={ happy:'Brainstorm ideas or teach-back a concept.', calm:'Revise notes for 30 minutes.', motivated:'Tackle 60 minutes of practice problems.', tired:'Light review and flashcards for 20 minutes.', stressed:'Make a mind map or do spaced recall.', anxious:'Start with a gentle 15-minute read.' }; aiRecommendation.textContent = map[state.mood] || 'Start small and steady.'; }

// Buddy expandable widget
const buddyAvatar = document.getElementById('buddyAvatar');
const buddyExpand = document.getElementById('buddyExpand');
const buddyCalc = document.getElementById('buddyCalc');
const buddyAI = document.getElementById('buddyAI');
buddyAvatar && buddyAvatar.addEventListener('click', ()=>{ if(!buddyExpand) return; buddyExpand.classList.toggle('show'); });
document.addEventListener('click', (e)=>{ if(buddyExpand && !buddyExpand.contains(e.target) && e.target!==buddyAvatar){ buddyExpand.classList.remove('show'); }});

// Calculator widget
const calc = document.getElementById('calculator');
const calcDisplay = document.getElementById('calcDisplay');
const calcClose = document.getElementById('calcClose');
const calcHeader = document.getElementById('calcHeader');
buddyCalc && buddyCalc.addEventListener('click', ()=>{ if(calc){ calc.classList.add('show'); } buddyExpand && buddyExpand.classList.remove('show'); });
calcClose && calcClose.addEventListener('click', ()=>{ calc && calc.classList.remove('show'); });
document.querySelectorAll('#calculator .calc-btn').forEach(btn=>{
  btn.addEventListener('click',()=>{
    const val = btn.textContent.trim();
    let cur = calcDisplay.textContent.trim();
    if(val==='C'){ calcDisplay.textContent='0'; return; }
    if(val==='='){ try{ const expr=cur.replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-'); calcDisplay.textContent = String(Function('return '+expr)()); }catch{ calcDisplay.textContent='0'; } return; }
    if(cur==='0' && /[0-9]/.test(val)){ calcDisplay.textContent=val; }
    else { calcDisplay.textContent = cur + val; }
  });
});
// Dragging
let drag=false, sx=0, sy=0, ox=0, oy=0;
if(calcHeader && calc){
  calcHeader.addEventListener('mousedown',(e)=>{ drag=true; sx=e.clientX; sy=e.clientY; const rect=calc.getBoundingClientRect(); ox=rect.right; oy=rect.bottom; document.body.style.userSelect='none'; });
  window.addEventListener('mousemove',(e)=>{ if(!drag) return; const dx=e.clientX-sx; const dy=e.clientY-sy; calc.style.right = (window.innerWidth-ox - dx) + 'px'; calc.style.bottom = (window.innerHeight-oy - dy) + 'px'; });
  window.addEventListener('mouseup',()=>{ drag=false; document.body.style.userSelect=''; });
}

// Ask AI navigation
buddyAI && buddyAI.addEventListener('click', ()=>{ buddyExpand && buddyExpand.classList.remove('show'); transitionTo('ai'); aiChatGreet(); });

// Focus Music (WebAudio minimal ambient)
const audio = { ctx:null, master:null, osc:null, noise:null, running:false };
function setupAudio(){ if(audio.ctx) return; const ctx = new (window.AudioContext||window.webkitAudioContext)(); const master = ctx.createGain(); master.gain.value=0.04; master.connect(ctx.destination); audio.ctx=ctx; audio.master=master; }
function setupMoodSound(){ if(!audio.ctx) return; // clear old
  if(audio.osc){ audio.osc.stop(); audio.osc.disconnect(); audio.osc=null; }
  if(audio.noise){ audio.noise.disconnect(); audio.noise=null; }
  // base pad
  const osc = audio.ctx.createOscillator(); const gain = audio.ctx.createGain(); gain.gain.value=0.02; osc.connect(gain).connect(audio.master);
  const m = state.mood;
  const freqMap={ happy:320, calm:240, motivated:360, tired:180, stressed:200, anxious:220 };
  osc.type='sine'; osc.frequency.value = freqMap[m]||240; osc.start(); audio.osc=osc;
  // gentle noise for rain in calm
  if(m==='calm'){
    const noiseBuf = audio.ctx.createBuffer(1, audio.ctx.sampleRate*2, audio.ctx.sampleRate);
    const data = noiseBuf.getChannelData(0); for(let i=0;i<data.length;i++){ data[i]= (Math.random()*2-1)*0.02; }
    const src = audio.ctx.createBufferSource(); src.buffer=noiseBuf; src.loop=true; const filt=audio.ctx.createBiquadFilter(); filt.type='lowpass'; filt.frequency.value=1200; src.connect(filt).connect(audio.master); src.start(); audio.noise=src;
  }
}
musicToggle && musicToggle.addEventListener('click', async ()=>{
  if(!audio.ctx) setupAudio();
  if(!audio.running){ await audio.ctx.resume(); setupMoodSound(); audio.running=true; musicToggle.textContent='Disable Ambient'; localStorage.setItem('sm_music','on'); }
  else { audio.running=false; musicToggle.textContent='Enable Ambient'; if(audio.osc){ audio.osc.stop(); audio.osc.disconnect(); audio.osc=null; } if(audio.noise){ audio.noise.disconnect(); audio.noise=null; } localStorage.setItem('sm_music','off'); }
});
// restore music pref
if(localStorage.getItem('sm_music')==='on' && musicToggle){ musicToggle.click(); }

// Confetti (simple)
const confettiCanvas = document.getElementById('confettiCanvas');
function launchConfetti(){ if(!confettiCanvas) return; const ctx = confettiCanvas.getContext('2d'); const W = confettiCanvas.width=window.innerWidth; const H = confettiCanvas.height=window.innerHeight; const parts = Array.from({length:120},()=>({ x:Math.random()*W, y:-20, r:3+Math.random()*4, c:`hsl(${Math.random()*360},80%,70%)`, vY:2+Math.random()*3, vX:-1+Math.random()*2, a:Math.random()*Math.PI })); let t=0; function tick(){ ctx.clearRect(0,0,W,H); parts.forEach(p=>{ p.y+=p.vY; p.x+=p.vX; p.a+=0.05; ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.a); ctx.fillStyle=p.c; ctx.fillRect(-p.r,-p.r,p.r*2,p.r*2); ctx.restore(); }); t++; if(t<120){ requestAnimationFrame(tick);} else { ctx.clearRect(0,0,W,H); } } tick(); }

// ==== AI Chat (MoodMate) ====
function appendChat(role, text){ if(!chatMessages) return; const row=document.createElement('div'); row.className='chat-row '+(role==='ai'?'from-ai':'from-user'); const bubble=document.createElement('div'); bubble.className='bubble'; bubble.textContent=text; row.appendChild(bubble); chatMessages.appendChild(row); chatMessages.scrollTop=chatMessages.scrollHeight; }
function appendTyping(){ if(!chatMessages) return null; const row=document.createElement('div'); row.className='chat-row from-ai'; const dot=document.createElement('div'); dot.className='typing'; row.appendChild(dot); chatMessages.appendChild(row); chatMessages.scrollTop=chatMessages.scrollHeight; return row; }
function aiRespond(userMsg){
  const typing = appendTyping();
  setTimeout(()=>{
    if(typing) typing.remove();
    const responses={
      calm:["You’re calm — perfect for gentle focus. Try 30 mins reading 🌿.","Breathe, begin, and keep it light today."],
      motivated:["Momentum is on your side 🚀. Do a 60-min deep work session.","Let’s crush a problem set!"],
      tired:["Low energy is okay. Do 15-20 mins of light review 🌙.","Kindness first, then small steps."],
      stressed:["One thing at a time 🫁. Pick a single task for 25 mins.","Short, focused sprints help when overwhelmed."] ,
      happy:["Channel that sunshine ☀️. Create a quick mindmap!","Share your joy by teaching a concept."],
      anxious:["Anchor to the next minute 🪷. Start with a 10-min read.","Gentle focus is enough."]
    };
    const list = responses[state.mood] || ["Start small, start now."];
    const reply = list[Math.floor(Math.random()*list.length)];
    appendChat('ai', reply);
  }, 700);
}
function aiAutoGreet(force=false){ if(!chatPanel || !chatMessages) return; if(chatMessages.childElementCount && !force) return; chatMessages.innerHTML='';
  const user = JSON.parse(localStorage.getItem('sm_user')||'{}');
  const name = user.name || (user.email? user.email.split('@')[0]: 'friend');
  appendChat('ai', `Hey ${name} 👋 Feeling ${MOODS[state.mood].label}? I’m here to help.`);
  setTimeout(()=>appendChat('ai', updateAIRecommendation.name? updateAIRecommendation(): 'Let’s plan a calm session.'), 500);
}
// AI Chat Mode screen handlers
const aiChatMessages = document.getElementById('aiChatMessages');
const aiChatInput = document.getElementById('aiChatInput');
const aiChatSend = document.getElementById('aiChatSend');
function appendAIChat(role, text){ if(!aiChatMessages) return; const row=document.createElement('div'); row.className='chat-row '+(role==='ai'?'from-ai':'from-user'); const bubble=document.createElement('div'); bubble.className='bubble'; bubble.textContent=text; row.appendChild(bubble); aiChatMessages.appendChild(row); aiChatMessages.scrollTop=aiChatMessages.scrollHeight; }
function typingAI(){ const row=document.createElement('div'); row.className='chat-row from-ai'; const dot=document.createElement('div'); dot.className='typing'; row.appendChild(dot); aiChatMessages.appendChild(row); aiChatMessages.scrollTop=aiChatMessages.scrollHeight; return row; }
function aiChatGreet(){ if(!aiChatMessages) return; aiChatMessages.innerHTML=''; const user = JSON.parse(localStorage.getItem('sm_user')||'{}'); const name = user.name || (user.email? user.email.split('@')[0]: 'friend'); appendAIChat('ai', `Welcome to AI Chat Mode, ${name} ✨`); setTimeout(()=>appendAIChat('ai', `I adapt to your ${MOODS[state.mood].label} mood. Ask me anything.`), 600); }
aiChatSend && aiChatSend.addEventListener('click', ()=>{ const msg=(aiChatInput && aiChatInput.value||'').trim(); if(!msg) return; appendAIChat('user', msg); aiChatInput.value=''; const t=typingAI(); setTimeout(()=>{ t.remove(); appendAIChat('ai', `Noted. Since you feel ${MOODS[state.mood].label}, try: ${ (PLANS[state.mood]||'a short, kind session.') }`); }, 700); });
aiChatInput && aiChatInput.addEventListener('keydown',(e)=>{ if(e.key==='Enter'){ e.preventDefault(); aiChatSend.click(); }});
chatSend && chatSend.addEventListener('click', ()=>{ const msg=(chatInput && chatInput.value||'').trim(); if(!msg) return; appendChat('user', msg); chatInput.value=''; aiRespond(msg); });
chatInput && chatInput.addEventListener('keydown', (e)=>{ if(e.key==='Enter'){ e.preventDefault(); chatSend.click(); }});

// Initialize
// load last mood if present
const lastMood = localStorage.getItem('sm_lastMood');
if(lastMood && MOODS[lastMood]){ state.mood = lastMood; }
// load persona if present
state.persona = localStorage.getItem('sm_persona') || null;
applyMood();
renderTime();
// set initial visible screen to landing with fade in
const first = Array.from(screens).find(s=>!s.classList.contains('hidden'));
first && first.classList.add('fade-in');
// prepare ring initial
renderRing(true);
