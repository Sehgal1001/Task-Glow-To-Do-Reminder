const $ = (id) => document.getElementById(id);
const STORAGE_KEY = 'taskglow.tasks.v1';
let tasks = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
let currentFilter = 'all';
let toastTimer;
let notified = new Set();

const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};
$('todayLabel').textContent = new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'});
$('taskDate').value = todayISO();

function save(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); render(); }
function showToast(message){
  const t=$('toast'); t.textContent=message; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>t.classList.remove('show'),2600);
}
function escapeHTML(value=''){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function taskDateTime(task){return task.date ? new Date(`${task.date}T${task.time || '09:00'}`) : null;}
function isOverdue(task){const dt=taskDateTime(task);return !task.completed && dt && dt < new Date();}
function priorityRank(p){return ({high:0,medium:1,low:2})[p] ?? 3;}

$('taskForm').addEventListener('submit',e=>{
  e.preventDefault();
  const title=$('taskTitle').value.trim();
  if(!title) return;
  const date=$('taskDate').value, time=$('taskTime').value;
  const reminder=$('taskReminder').checked && Boolean(date && time);
  const task={id:crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),title,notes:$('taskNotes').value.trim(),date,time,priority:$('taskPriority').value,category:$('taskCategory').value,reminder,completed:false,createdAt:Date.now()};
  tasks.unshift(task); save(); e.target.reset(); $('taskDate').value=todayISO(); $('taskPriority').value='medium'; $('taskReminder').checked=true;
  showToast('Task added. One step closer! ✨');
  if(reminder && Notification.permission==='default') showToast('Enable browser notifications with the bell icon.');
});

$('taskList').addEventListener('click',e=>{
  const btn=e.target.closest('[data-action]'); if(!btn)return;
  const item=btn.closest('.task-item'); const task=tasks.find(t=>t.id===item.dataset.id); if(!task)return;
  const action=btn.dataset.action;
  if(action==='toggle'){task.completed=!task.completed; if(task.completed) showToast('Nicely done! 🎉');}
  if(action==='delete'){tasks=tasks.filter(t=>t.id!==task.id); showToast('Task deleted.');}
  if(action==='edit'){
    const next=prompt('Edit task title:',task.title);
    if(next!==null && next.trim()){task.title=next.trim();showToast('Task updated.');}
  }
  save();
});
document.querySelectorAll('.tab').forEach(tab=>tab.addEventListener('click',()=>{
  document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));tab.classList.add('active');currentFilter=tab.dataset.filter;render();
}));
$('searchInput').addEventListener('input',render); $('sortSelect').addEventListener('change',render);
$('themeToggle').addEventListener('click',()=>{document.body.classList.toggle('light');localStorage.setItem('taskglow.light',document.body.classList.contains('light'));});
if(localStorage.getItem('taskglow.light')==='true')document.body.classList.add('light');
$('fontSelect').addEventListener('change',e=>{document.documentElement.style.setProperty('--font',`'${e.target.value}'`);localStorage.setItem('taskglow.font',e.target.value);});
$('accentSelect').addEventListener('change',e=>{document.body.dataset.mood=e.target.value;localStorage.setItem('taskglow.mood',e.target.value);});
$('soundToggle').checked=localStorage.getItem('taskglow.sound')!=='false';
$('soundToggle').addEventListener('change',e=>localStorage.setItem('taskglow.sound',e.target.checked));
$('showCompletedToggle').addEventListener('change',render);
const savedFont=localStorage.getItem('taskglow.font');if(savedFont){$('fontSelect').value=savedFont;document.documentElement.style.setProperty('--font',`'${savedFont}'`);}
const savedMood=localStorage.getItem('taskglow.mood');if(savedMood){$('accentSelect').value=savedMood;document.body.dataset.mood=savedMood;}

$('notifyToggle').addEventListener('click',async()=>{
  if(!('Notification' in window)){showToast('This browser does not support notifications.');return;}
  const permission=await Notification.requestPermission();
  showToast(permission==='granted'?'Notifications enabled! 🔔': 'Notification permission was not granted.');
});
$('exportBtn').addEventListener('click',()=>{
  const blob=new Blob([JSON.stringify(tasks,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='taskglow-tasks.json';a.click();URL.revokeObjectURL(url);showToast('Your tasks have been exported.');
});
$('clearCompletedBtn').addEventListener('click',()=>{
  const count=tasks.filter(t=>t.completed).length;if(!count){showToast('No completed tasks to clear.');return;}
  if(confirm(`Delete ${count} completed task(s)?`)){tasks=tasks.filter(t=>!t.completed);save();showToast('Completed tasks cleared.');}
});

function render(){
  const query=$('searchInput').value.trim().toLowerCase(),sort=$('sortSelect').value;
  let list=tasks.filter(t=>{
    if(currentFilter==='active'&&t.completed)return false;
    if(currentFilter==='completed'&&!t.completed)return false;
    if(! $('showCompletedToggle').checked && t.completed)return false;
    return `${t.title} ${t.notes} ${t.category}`.toLowerCase().includes(query);
  });
  list.sort((a,b)=>{
    if(sort==='dateAsc'||sort==='dateDesc'){const av=taskDateTime(a)?.getTime()??Infinity,bv=taskDateTime(b)?.getTime()??Infinity;return sort==='dateAsc'?av-bv:bv-av;}
    if(sort==='priority')return priorityRank(a.priority)-priorityRank(b.priority);
    if(sort==='alphabetical')return a.title.localeCompare(b.title);
    return b.createdAt-a.createdAt;
  });
  $('taskList').innerHTML=list.map(t=>{
    const dt=taskDateTime(t),dateLabel=dt?dt.toLocaleString(undefined,{month:'short',day:'numeric',hour:t.time?'numeric':undefined,minute:t.time?'2-digit':undefined}):'No due date';
    const overdue=isOverdue(t);
    return `<article class="task-item ${t.completed?'completed':''}" data-id="${escapeHTML(t.id)}">
      <input class="task-check" type="checkbox" data-action="toggle" ${t.completed?'checked':''} aria-label="Mark ${escapeHTML(t.title)} complete">
      <div class="task-content"><div class="task-title">${escapeHTML(t.title)}</div>${t.notes?`<div class="task-notes">${escapeHTML(t.notes)}</div>`:''}
      <div class="task-meta"><span class="chip ${t.priority}">${t.priority} priority</span><span class="chip">${escapeHTML(t.category)}</span><span class="chip ${overdue?'overdue':''}">${overdue?'Overdue · ':''}${escapeHTML(dateLabel)}</span>${t.reminder?'<span class="chip">◷ Reminder</span>':''}</div></div>
      <div class="task-actions"><button class="mini-btn" data-action="edit" title="Edit title" aria-label="Edit task">✎</button><button class="mini-btn" data-action="delete" title="Delete task" aria-label="Delete task">×</button></div>
    </article>`;
  }).join('');
  $('emptyState').style.display=list.length?'none':'block';
  $('visibleCount').textContent=list.length;
  const done=tasks.filter(t=>t.completed).length,today=tasks.filter(t=>t.date===todayISO()&&!t.completed).length,overdueCount=tasks.filter(isOverdue).length;
  $('totalCount').textContent=tasks.length;$('doneCount').textContent=done;$('todayCount').textContent=today;$('overdueCount').textContent=overdueCount;
  const pct=tasks.length?Math.round(done/tasks.length*100):0;$('progressBar').style.width=pct+'%';$('progressText').textContent=pct+'% completed';$('progressFraction').textContent=`${done} / ${tasks.length}`;
}
function playTone(){
  if(!$('soundToggle').checked)return;
  try{const ctx=new (window.AudioContext||window.webkitAudioContext)(),osc=ctx.createOscillator(),gain=ctx.createGain();osc.connect(gain);gain.connect(ctx.destination);osc.frequency.value=740;gain.gain.setValueAtTime(.0001,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.12,ctx.currentTime+.03);gain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+.45);osc.start();osc.stop(ctx.currentTime+.46);osc.onended=()=>ctx.close();}catch(e){}
}
function checkReminders(){
  if(!('Notification' in window)||Notification.permission!=='granted')return;
  const now=Date.now();
  tasks.forEach(t=>{
    if(!t.reminder||t.completed||!t.date||!t.time)return;
    const due=taskDateTime(t),key=t.id+'-'+t.date+'-'+t.time;
    if(due && now>=due.getTime() && now<due.getTime()+60000 && !notified.has(key)){
      notified.add(key);new Notification('TaskGlow reminder',{body:t.title,tag:key});playTone();showToast('Reminder: '+t.title);
    }
  });
}
setInterval(checkReminders,15000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkReminders();});
render();
