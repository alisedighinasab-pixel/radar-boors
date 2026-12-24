const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const fa=n=>n==null||Number.isNaN(n)?'—':Number(n).toLocaleString('fa-IR');
const fa2=n=>n==null?'—':Number(n).toLocaleString('fa-IR',{maximumFractionDigits:2});
const mode=()=>$('#testMode').checked?'test':'real';
let radarData={by_buyer_power:[],by_opportunity:[]}, radarKind='power';
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),3500)}
async function api(p,o){const base=window.RADAR_API_BASE||localStorage.radarApiBase||'';const r=await fetch(base+p,o);if(!r.ok)throw new Error(await r.text());return r.json()}
function showPage(id){$$('.page').forEach(p=>p.classList.toggle('active',p.id==='page-'+id));$$('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===id));window.scrollTo({top:0})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-page]');if(b)showPage(b.dataset.page)});
try{$('#jalaliDate').textContent=new Intl.DateTimeFormat('fa-IR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date())}catch(e){}
setInterval(()=>{$('#marketClock').textContent=new Date().toLocaleTimeString('fa-IR')},1000);
$('#themeBtn').onclick=()=>{document.body.classList.toggle('dark');localStorage.radarTheme=document.body.classList.contains('dark')?'dark':'light'};
if(localStorage.radarTheme==='dark')document.body.classList.add('dark');
if('serviceWorker' in navigator)navigator.serviceWorker.register('/static/sw.js').catch(()=>{});

function sourceHTML(list){
  if(!list.length)return '<p class="muted">هنوز تلاشی برای دریافت ثبت نشده است. آدرس API مجاز را در تنظیمات وارد کنید.</p>';
  return '<div class="table-wrap"><table><tr><th>منبع</th><th>وضعیت</th><th>آخرین دریافت</th><th>تأخیر</th><th>جزئیات/محدودیت</th></tr>'+
   list.map(s=>`<tr><td>${s.name}</td><td><span class="badge">${s.status||'—'}</span></td><td>${s.last_fetch?new Date(s.last_fetch).toLocaleString('fa-IR'):'—'}</td><td>${s.latency_ms?fa(s.latency_ms)+' ms':'—'}</td><td>${s.detail||'—'}</td></tr>`).join('')+'</table></div>';
}
function miniRows(rows,kind){
  if(!rows.length)return '<p class="muted">داده‌ای نیست. در حالت واقعی، منبع را تنظیم کنید؛ در حالت تست دکمهٔ «ساخت دادهٔ تست» را بزنید.</p>';
  return rows.slice(0,6).map(r=>`<div style="display:flex;justify-content:space-between;border-bottom:1px solid var(--line);padding:7px 0"><span><b>${r.symbol}</b> ${r.is_test?'<span class="badge test">آزمایشی</span>':''}</span><span>${kind==='power'?fa2(r.buyer_power):fa2(r.opportunity?.score)} ${kind==='power'?'قدرت خریدار':'امتیاز فرصت'}</span></div>`).join('');
}
function filteredRows(){
  let rows=radarKind==='power'?radarData.by_buyer_power:radarData.by_opportunity;
  const mp=parseFloat($('#fPower').value||0), mv=parseFloat($('#fValue').value||0)*1e9;
  return rows.filter(r=>(r.buyer_power==null||r.buyer_power>=mp)&&(r.value==null||r.value>=mv)&&(!$('#fNoLock').checked||!r.buy_queue_locked));
}
function renderRadar(){
  const rows=filteredRows();
  $('#tabPower').classList.toggle('active',radarKind==='power');$('#tabOpp').classList.toggle('active',radarKind==='opp');
  if(!rows.length){$('#radarTable').innerHTML='<p class="muted">نتیجه‌ای با فیلترهای فعلی نیست یا دادهٔ واقعی هنوز دریافت نشده است.</p>';return}
  $('#radarTable').innerHTML=`<div class="table-wrap"><table style="table-layout:fixed"><tr><th>نماد</th><th>آخرین قیمت</th><th>قدرت خریدار</th><th>ورود پول حقیقی (ریال)</th><th>حجم/میانگین۲۰</th><th>فاصله تا سقف ٪</th><th>امتیاز هوشمند</th><th>فرصت ورود</th></tr>`+
   rows.map(r=>`<tr><td><b>${r.symbol}</b> ${r.is_test?'<span class="badge test">تست</span>':''}${r.buy_queue_locked?'<span class="badge">صف خرید قفل</span>':''}<br><small class="muted">${(r.opportunity?.reasons||[]).join('؛ ')||r.reason_unreliable||''}</small></td><td>${fa(r.last_price)}</td><td class="${r.buyer_power>=2?'good':''}">${fa2(r.buyer_power)}<br><small>${r.reliable?'معتبر':'کم‌اتکا'}</small></td><td class="${r.net_real_money>=0?'good':'bad'}">${fa(r.net_real_money)}</td><td>${fa2(r.volume_ratio20)}</td><td>${fa2(r.gap_to_ceiling_pct)}</td><td>${fa2(r.smart_money?.score)}<br><small>${fa2(r.smart_money?.components?.money_inflow)} ورود پول</small></td><td><b>${fa2(r.opportunity?.score)}</b><br><small class="warn">${(r.opportunity?.risks||[]).join('؛ ')}</small></td></tr>`).join('')+'</table></div>';
}
async function loadAll(){
  try{
    const src=await api('/api/sources');
    $('#sourceTable').innerHTML=sourceHTML(src.sources); const st=$('#sourceTable2'); if(st)st.innerHTML=sourceHTML(src.sources);
    $('#marketState').textContent=src.market.open?`بازار باز است — ${src.market.reason}`:`بازار بسته است — ${src.market.reason} (ساعت واقعی از تقویم و تنظیمات شما خوانده می‌شود، نه ثابت ۹ تا ۱۳)`;
    const data=await api('/api/radar?mode='+mode()); radarData=data;
    $('#statCards').innerHTML=[
      ['نمادهای پوشش‌شده',fa(data.by_buyer_power.length)],['حالت داده',mode()==='test'?'آزمایشی (برچسب‌دار)':'واقعی'],
      ['قوی‌ترین قدرت خریدار',data.by_buyer_power[0]?fa2(data.by_buyer_power[0].buyer_power):'—'],
      ['بهترین فرصت ورود',data.by_opportunity[0]?data.by_opportunity[0].symbol+' · '+fa2(data.by_opportunity[0].opportunity.score):'—']
    ].map(x=>`<div class="card"><small>${x[0]}</small><b>${x[1]}</b></div>`).join('');
    $('#topPower').innerHTML=miniRows(data.by_buyer_power,'power'); $('#topOpp').innerHTML=miniRows(data.by_opportunity,'opp');
    renderRadar();
    const al=await api('/api/alerts');
    $('#alertsList').innerHTML=al.length?al.map(a=>`<div style="border-bottom:1px solid var(--line);padding:10px 0"><b>${a.symbol}</b> <span class="muted">${new Date(a.ts).toLocaleString('fa-IR')}</span><br>${a.message}</div>`).join(''):'<p class="muted">هنوز هشداری ثبت نشده است.</p>';
  }catch(e){toast('خطا در دریافت داده: '+e.message)}
}
$('#tabPower').onclick=()=>{radarKind='power';renderRadar()};
$('#tabOpp').onclick=()=>{radarKind='opp';renderRadar()};
$('#applyFilters').onclick=renderRadar;
$('#q').addEventListener('input',e=>{const v=e.target.value.trim();if(v.length>1){$('#fundSymbol').value=v;$('#chartSymbol').value=v}});
$('#seedBtn').onclick=async()=>{await api('/api/seed-test',{method:'POST'});$('#testMode').checked=true;toast('دادهٔ آزمایشی برچسب‌دار ساخته شد؛ رادار با فرمول واقعی محاسبه شده است.');loadAll()};
$('#testMode').onchange=loadAll;
$('#fundBtn').onclick=async()=>{
  const sym=$('#fundSymbol').value.trim(); if(!sym)return toast('نماد را وارد کنید');
  try{const d=await api(`/api/symbol/${encodeURIComponent(sym)}?mode=${mode()}`);
    $('#fundOut').innerHTML=d.reports.length?d.reports.map(r=>`<div class="scen-box"><b>${r.title}</b><br><span class="muted">${r.period} · انتشار ${r.published} · ${r.audited||''} ${r.consolidated?'تلفیقی':'جداگانه'} ${r.is_correction?'· اصلاحیه':''}</span><pre style="white-space:pre-wrap">${JSON.stringify(r.metrics,null,1)}</pre></div>`).join('')
    :`<p class="bad">گزارش بنیادی برای این نماد در پایگاه‌داده نیست.</p><p class="muted">${d.fundamentals_status}. برای فعال‌سازی: کلید API کدال/منبع مجاز را روی سرور تنظیم کنید؛ هر عدد باید به گزارش و دورهٔ مالی لینک شود و دادهٔ مبهم برای بازبینی علامت بخورد.</p>`+
     (d.snapshot?`<p>تابلو: آخرین قیمت ${fa(d.snapshot.last_price)} · قدرت خریدار ${fa2(d.snapshot.buyer_power)} · ورود پول ${fa(d.snapshot.net_real_money)} ریال</p>`:'<p class="muted">تابلو هم در دسترس نیست.</p>');
  }catch(e){toast(e.message)}
};
$('#scenBtn').onclick=async()=>{
  const body={base_eps:+$('#sEps').value,base_pe:+$('#sPe').value,industry_type:$('#sType').value,fx_change_pct:+$('#sFx').value,inflation_pct:+$('#sInf').value,interest_pct:+$('#sInt').value,commodity_change_pct:+$('#sComm').value,commodity_exposure:+$('#sExp').value,sales_growth_pct:+$('#sSales').value};
  const d=await api('/api/scenarios',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const names={pessimistic:'بدبینانه',base:'پایه',optimistic:'خوش‌بینانه'};
  $('#scenOut').innerHTML='<div class="scen-grid">'+Object.entries(d.scenarios).map(([k,v])=>`<div class="scen-box"><h2>سناریوی ${names[k]}</h2>`+Object.entries(v).map(([h,x])=>`<div>${h}: EPS ${fa(x.eps)} ریال · ارزش ${fa(x.value_range[0])} تا ${fa(x.value_range[1])}</div>`).join('')+'</div>').join('')+`</div><p class="muted">ضریب مواجهه با ارز: ${d.fx_exposure_coefficient}. فرض‌ها: ${JSON.stringify(d.assumptions)}<br><b>${d.disclaimer}</b> عوامل ابطال: تغییر مقررات صادرات/انرژی، نرخ ارز مرتبط، قیمت جهانی و نرخ بهره؛ در صورت کمبود داده عدد دقیق ساخته نمی‌شود.</p>`;
};
function drawChart(candles,inds){
  const cv=$('#chart'),ctx=cv.getContext('2d');const W=cv.clientWidth||800,H=360;cv.width=W;cv.height=H;ctx.clearRect(0,0,W,H);
  if(!candles.length){ctx.fillStyle=getComputedStyle(document.body).color;ctx.font='16px Vazirmatn';ctx.fillText('دادهٔ کندلی موجود نیست؛ دادهٔ ناموجود ساخته نمی‌شود.',20,H/2);return}
  const view=candles;const min=Math.min(...view.map(c=>c.low)),max=Math.max(...view.map(c=>c.high));
  const y=v=>H-30-(v-min)/(max-min||1)*(H-60), xw=W/view.length;
  // support/resistance: recent swing extremes
  const recent=view.slice(-40), res=Math.max(...recent.map(c=>c.high)), sup=Math.min(...recent.map(c=>c.low));
  ctx.setLineDash([6,4]);ctx.strokeStyle='#dc2626';ctx.beginPath();ctx.moveTo(0,y(res));ctx.lineTo(W,y(res));ctx.stroke();
  ctx.strokeStyle='#059669';ctx.beginPath();ctx.moveTo(0,y(sup));ctx.lineTo(W,y(sup));ctx.stroke();ctx.setLineDash([]);
  view.forEach((c,i)=>{const x=i*xw+xw/2,up=c.close>=c.open;ctx.strokeStyle=up?'#059669':'#dc2626';ctx.fillStyle=ctx.strokeStyle;
    ctx.beginPath();ctx.moveTo(x,y(c.high));ctx.lineTo(x,y(c.low));ctx.stroke();ctx.fillRect(x-xw*0.3,y(Math.max(c.open,c.close)),xw*0.6,Math.max(1,Math.abs(y(c.open)-y(c.close))))});
  const line=(arr,color,dash)=>{if(!arr)return;ctx.strokeStyle=color;ctx.setLineDash(dash||[]);ctx.beginPath();let started=false;arr.forEach((v,i)=>{if(v==null)return;const x=i*xw+xw/2;if(!started){ctx.moveTo(x,y(v));started=true}else ctx.lineTo(x,y(v))});ctx.stroke();ctx.setLineDash([])};
  $$('.ind').forEach(cb=>{if(cb.checked&&inds[cb.value])line(inds[cb.value],cb.value.includes('bb')?'#7c3aed':cb.value==='vwap'?'#d97706':'#2563eb')});
  ctx.fillStyle=getComputedStyle(document.body).color;ctx.font='11px Vazirmatn';
  ctx.fillText('مقاومت اخیر '+fa(res),8,y(res)-4);ctx.fillText('حمایت اخیر '+fa(sup),8,y(sup)+14);
}
$('#chartBtn').onclick=async()=>{
  const sym=$('#chartSymbol').value.trim()||'آلفا۱'; const tf=$('#tf').value;
  try{const d=await api(`/api/ohlc/${encodeURIComponent(sym)}?mode=${mode()}&timeframe=${tf}`);
    if(tf==='1h'){$('#chart').getContext('2d').clearRect(0,0,800,360);toast(d.note||'داده یک‌ساعته موجود نیست');$('#indSummary').textContent=d.note;return}
    drawChart(d.candles,d.indicators);
    const last=k=>{const a=d.indicators[k]||[];const v=[...a].reverse().find(x=>x!=null);return v==null?'—':fa2(v)};
    $('#indSummary').textContent=`خلاصه آخرین مقادیر — RSI14: ${last('rsi14')} · MACD: ${last('macd')} · ATR14: ${last('atr14')} · ADX14: ${last('adx14')} · MFI14: ${last('mfi14')} · OBV: ${last('obv')} · VWAP: ${last('vwap')} ${d.note||''} (تعدیل: ${$('#adj').checked?'تعدیل‌شده':'تعدیل‌نشده'})`;
  }catch(e){toast(e.message)}
};
function renderWatch(){const w=JSON.parse(localStorage.watch||'[]');$('#watchList').innerHTML=w.length?w.map((x,i)=>`<div style="border-bottom:1px solid var(--line);padding:8px 0"><b>${x.symbol}</b> · حداقل قدرت ${x.power} · تکرار هر ${x.cool} دقیقه <button class="btn ghost" onclick="removeWatch(${i})">حذف</button></div>`).join(''):'<p class="muted">دیده‌بان خالی است.</p>'}
window.removeWatch=i=>{const w=JSON.parse(localStorage.watch||'[]');w.splice(i,1);localStorage.watch=JSON.stringify(w);renderWatch()};
$('#watchBtn').onclick=async()=>{
  const sym=$('#wSymbol').value.trim();if(!sym)return toast('نماد را وارد کنید');
  const w=JSON.parse(localStorage.watch||'[]');w.push({symbol:sym,power:+$('#wPower').value,cool:+$('#wCool').value});localStorage.watch=JSON.stringify(w);renderWatch();
  await api('/api/alerts/rules',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({symbol:sym,min_power:+$('#wPower').value,cooldown_min:+$('#wCool').value})});
  toast('هشدار ساخته شد؛ با مکث (cooldown) از تکرار بی‌دلیل جلوگیری می‌شود.');
};
$('#pushBtn').onclick=async()=>{
  if(!('Notification' in window))return toast('مرورگر اعلان پشتیبانی نمی‌کند');
  const p=await Notification.requestPermission(); if(p!=='granted')return toast('اجازهٔ اعلان داده نشد');
  try{const reg=await navigator.serviceWorker.ready;const sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:window.VAPID_PUBLIC_KEY||undefined}).catch(()=>null);
    if(sub)await api('/api/push/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(sub)});
    toast('اشتراک اعلان مرورگر ثبت شد. ارسال پس‌زمینه نیازمند VAPID روی سرور است.');}catch(e){toast('ثبت اشتراک ناموفق: '+e.message)}
};
$('#saveCfg').onclick=async()=>{
  const data={poll_seconds:+$('#cfgPoll').value,market_open:$('#cfgOpen').value,market_close:$('#cfgClose').value,tsetmc_url:$('#cfgTsetmc').value,holidays:$('#cfgHolidays').value.split(',').map(x=>x.trim()).filter(Boolean),mode:mode()};
  await api('/api/settings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({data})});
  toast('تنظیمات ذخیره شد. در استقرار واقعی ساعت بازار و تعطیلات را از تقویم بازار به‌روز نگه دارید.');loadAll();
};
renderWatch(); loadAll(); setTimeout(loadAll,30000);
