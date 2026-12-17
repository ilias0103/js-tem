(()=> {
const bank=window.QUESTION_BANK||[];
const $=id=>document.getElementById(id);
const favorites=new Set(JSON.parse(localStorage.getItem('jsqr-favs')||'[]'));
let recent=JSON.parse(localStorage.getItem('jsqr-recent')||'[]');
let filter='all',topic='all',query='',active=null,activeKeyword=null;
const topics=[...new Set(bank.map(q=>q.topic))];

const norm=s=>(s||'').toLocaleLowerCase('ru').replace(/ё/g,'е');
// Priority is intentional: a question is claimed by the first matching
// technical keyword. Only questions without a technical match go to
// common Russian question words. Thus no question appears under two buttons.
const technicalTerms = ["OpenAPI","Next.js","TypeScript","JavaScript","Node.js","GraphQL","NestJS","Mongoose","MongoDB","middleware","bcrypt","await","Promise","async","fetch","HTTP","API","Express","REST","JWT","пароль","токен","кеш","роль","массив"];
const fallbackTerms = ["почему","для чего","зачем","какова","каков","какая","какое","какие","какую","какой","как","что","чем","когда","если","после","при","через","в каком"];
const keywordGroups = new Map();
[...technicalTerms,...fallbackTerms].forEach(term=>keywordGroups.set(term,[]));
bank.forEach(item=>{
 const text=norm(item.question);
 const owner=[...technicalTerms,...fallbackTerms].find(term=>text.includes(norm(term)));
 if(owner) keywordGroups.get(owner).push(item.id);
});
function renderKeywordButtons(){
 const grid=$('keywordGrid'); grid.innerHTML='';
 [...keywordGroups.entries()].filter(([,ids])=>ids.length).forEach(([term,ids])=>{
  const b=document.createElement('button');
  b.type='button'; b.className='keyword-btn'; b.dataset.term=term;
  b.setAttribute('aria-label',`${term}: ${ids.length} вопросов`);
  const label=document.createElement('span'); label.className='keyword-label'; label.textContent=term;
  const count=document.createElement('small'); count.className='keyword-count'; count.textContent=ids.length;
  b.append(label,count);
  b.classList.toggle('active',activeKeyword===term);
  b.onclick=()=>{
   activeKeyword=activeKeyword===term?null:term;
   query=''; $('search').value=''; filter='all'; topic='all';
   renderTopics(); setActiveButtons(); updateKeywordButtons(); renderList();
   if(activeKeyword) $('questionList').scrollIntoView({behavior:'smooth',block:'start'});
   else $('keywordGrid').scrollIntoView({behavior:'smooth',block:'start'});
  };
  grid.append(b);
 });
}

function save(){localStorage.setItem('jsqr-favs',JSON.stringify([...favorites]));localStorage.setItem('jsqr-recent',JSON.stringify(recent.slice(0,20)));counts()}
function counts(){$('allCount').textContent=bank.length;$('favCount').textContent=favorites.size;$('recentCount').textContent=recent.length}
function renderTopics(){
 const box=$('topics');box.innerHTML='';
 [['all','Все темы'],...topics.map(t=>[t,t])].forEach(([v,label])=>{
  const b=document.createElement('button');b.textContent=label;b.className=topic===v?'active':'';
  b.onclick=()=>{topic=v;activeKeyword=null;updateKeywordButtons();renderTopics();renderList()};box.append(b)
 });
}
function filtered(){
 return bank.filter(q=>{
  if(filter==='favorites'&&!favorites.has(q.id))return false;
  if(filter==='recent'&&!recent.includes(q.id))return false;
  if(topic!=='all'&&q.topic!==topic)return false;
  if(activeKeyword){
   const ids=keywordGroups.get(activeKeyword)||[];
   if(!ids.includes(q.id))return false;
  }
  const questionText=norm(q.question);
  if(query&&!questionText.includes(norm(query)))return false;
  return true;
 });
}
function renderList(){
 const list=$('questionList');list.innerHTML='';
 const rows=filtered();$('resultCount').textContent=`${rows.length} из ${bank.length}`;
 $('empty').classList.toggle('hidden',rows.length!==0);
 $('listTitle').textContent=filter==='favorites'?'Избранное':filter==='recent'?'Недавние':query?'Результаты поиска':'Все вопросы';
 rows.forEach(q=>{
  const card=document.createElement('article');card.className='question-card';
  const num=document.createElement('div');num.className='qnum';num.textContent=q.id;
  const content=document.createElement('div');content.className='qcontent';
  const title=document.createElement('div');title.className='qtext';title.textContent=q.question;
  const sub=document.createElement('div');sub.className='qtopic';sub.textContent=q.topic;
  content.append(title,sub);
  const right=document.createElement('div');right.className='qright';
  const fav=document.createElement('button');fav.className='mini-fav'+(favorites.has(q.id)?' on':'');fav.textContent=favorites.has(q.id)?'★':'☆';fav.setAttribute('aria-label','В избранное');
  fav.onclick=e=>{e.stopPropagation();toggleFav(q.id);fav.textContent=favorites.has(q.id)?'★':'☆';fav.classList.toggle('on',favorites.has(q.id))};
  const arrow=document.createElement('span');arrow.className='open-arrow';arrow.textContent='›';right.append(fav,arrow);
  card.append(num,content,right);card.onclick=()=>openQuestion(q.id);list.append(card);
 });
}
function toggleFav(id){favorites.has(id)?favorites.delete(id):favorites.add(id);save();renderList();if(active===id)updateFavButton()}
function updateFavButton(){const b=$('detailFav');b.textContent=favorites.has(active)?'★':'☆';b.classList.toggle('on',favorites.has(active))}
function openQuestion(id){
 const q=bank.find(x=>x.id===id);if(!q)return;active=id;
 recent=[id,...recent.filter(x=>x!==id)].slice(0,20);save();
 $('detailNumber').textContent=`Вопрос №${q.id}`;$('detailTopic').textContent=q.topic;
 $('detailQuestion').textContent=q.question;$('detailAnswer').textContent=q.answer;
 updateFavButton();$('detail').classList.remove('hidden');document.body.style.overflow='hidden';
}
function close(){ $('detail').classList.add('hidden');document.body.style.overflow='';active=null;renderList();$('keywordGrid').scrollIntoView({behavior:'smooth',block:'start'})}
function move(delta){const i=bank.findIndex(q=>q.id===active);const q=bank[Math.max(0,Math.min(bank.length-1,i+delta))];if(q)openQuestion(q.id)}
$('search').addEventListener('input',e=>{query=e.target.value.trim();activeKeyword=null;updateKeywordButtons();filter='all';setActiveButtons();renderList()});
$('clearSearch').onclick=()=>{$('search').value='';query='';activeKeyword=null;updateKeywordButtons();renderList();$('search').focus()};
function updateKeywordButtons(){document.querySelectorAll('.keyword-btn').forEach(b=>b.classList.toggle('active',activeKeyword===b.dataset.term));$('clearKeyword').classList.toggle('hidden',!activeKeyword&&!query)}
$('clearKeyword').onclick=()=>{$('search').value='';query='';activeKeyword=null;filter='all';topic='all';renderTopics();setActiveButtons();updateKeywordButtons();renderList();$('keywordGrid').scrollIntoView({behavior:'smooth',block:'start'})};
$('topicToggle').onclick=()=>{$('topics').classList.toggle('hidden');$('topicToggle').textContent=$('topics').classList.contains('hidden')?'Темы ▾':'Темы ▴'};
function setFilter(f){filter=f;topic='all';query='';activeKeyword=null;$('search').value='';updateKeywordButtons();renderTopics();setActiveButtons();renderList()}
function setActiveButtons(){document.querySelectorAll('[data-filter]').forEach(b=>b.classList.toggle('active',b.dataset.filter===filter));document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('selected',b.dataset.filter===filter))}
document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>setFilter(b.dataset.filter));
$('jumpBtn').onclick=()=>{const n=Number($('jumpInput').value);if(n>=1&&n<=bank.length)openQuestion(n);else $('jumpInput').focus()};
$('jumpInput').addEventListener('keydown',e=>{if(e.key==='Enter')$('jumpBtn').click()});
$('detailFav').onclick=()=>toggleFav(active);$('prevBtn').onclick=()=>move(-1);$('nextBtn').onclick=()=>move(1);
$('closeDetail').onclick=close;$('closeDetailBtn').onclick=close;
$('topBtn').onclick=()=>window.scrollTo({top:0,behavior:'smooth'});
$('themeBtn').onclick=()=>{document.documentElement.classList.toggle('light');localStorage.setItem('jsqr-light',document.documentElement.classList.contains('light')?'1':'0')};
if(localStorage.getItem('jsqr-light')==='1')document.documentElement.classList.add('light');
document.addEventListener('keydown',e=>{if(e.key==='Escape')close();if(!$('detail').classList.contains('hidden')){if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1)}});
counts();renderTopics();renderKeywordButtons();renderList();
})();