const $=sel=>document.querySelector(sel)
const $$=sel=>Array.from(document.querySelectorAll(sel))
let en=true, example=1, calibrated=true, result=0, method=0, multi=true
const say=(zh,english)=>en?english:zh
const icon=n=>'<svg aria-hidden="true"><use href="#'+n+'"/></svg>'
const pic=(n,alt)=>'<img src="assets/'+n+'.webp" alt="'+alt+'">'
const modal=$('#modal'), media=$('#media')
const blocks=$$('[data-zh]').map(el=>[el,el.textContent])
function waves(){
  $$('.wave').forEach(el=>{
    if(el.childElementCount)return
    for(let i=0;i<46;i++){
      const b=document.createElement('i')
      b.style.setProperty('--bar',Math.round(9+91*Math.pow(Math.sin(Math.PI*i/46),.5)*(.55+.42*Math.sin(1.9*i))*(.71+.28*Math.cos(i*.51+1)))+'%')
      el.appendChild(b)
    }
  })
}
function openMedia(html){
  if($('#sample'))$('#sample').pause()
  media.innerHTML=html;modal.showModal()
}
modal.addEventListener('click',e=>{if(e.target===modal)modal.close()})
$('#closeModal').onclick=()=>modal.close()
modal.addEventListener('close',()=>media.replaceChildren())
$('#watch').onclick=()=>openMedia('<video autoplay playsinline controls poster="assets/poster.jpg" src="assets/film.mp4?v=88fb894316"></video>')
document.addEventListener('click',e=>{
  const fig=e.target.closest('[data-fig]')
  if(fig)openMedia('<img src="assets/'+fig.dataset.fig+'" alt="'+fig.textContent.trim()+'">')
  if(!e.target.closest('#menuButton'))setMenu(false)
})
function setMenu(v){$('#navlinks').classList.toggle('show',v);$('#menuButton').setAttribute('aria-expanded',String(v))}
$('#menuButton').onclick=()=>setMenu(!$('#navlinks').classList.contains('show'))
document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)})
function tabs(el,titles,active,onChoose){
  const root=$(el)
  root.innerHTML=titles.map((s,i)=>'<button aria-pressed="'+(i===active)+'">'+s+'</button>').join('')
  Array.from(root.children).forEach((b,i)=>b.onclick=()=>{
    Array.from(root.children).forEach((btn,j)=>btn.setAttribute('aria-pressed',String(i===j)))
    onChoose(i)
  })
}
function renderExample(){
  const labels=[say('语音查询','Speech'),say('输入图片','Input image'),say('输入图片','Input image'),say('输入文本','Input text')]
  const request=[say('找图片','Find images'),say('找音频','Find audio'),say('找文字','Find text'),say('找视频','Find videos')][example]
  const wrong=example===0&&!calibrated
  const wave='<span class="wave"></span>'
  const input=[wave+'“'+say('小狗在叫','A dog barking')+'”',pic('violin',say('小提琴演奏者','Violinist')),pic('bus',say('一辆红色公交车','Red bus')),say('“有人正在切蔬菜”','“A person slicing vegetables”')][example]
  const output=[wrong?wave+say('另一段音频','Another audio clip'):pic('dog1',say('一只正在叫的小狗','A barking dog')),wave+'<button class="playSound">'+icon('play')+'<span>'+say('试听琴声','Play sample')+'</span></button><audio preload="none" id="sample" src="assets/violin.mp3"></audio>',say('一辆红色公交车正沿着城市街道行驶。','A red bus is driving along a city street.'),pic('slice',say('切蔬菜的视频截图','Two stills from videos of vegetables being sliced'))][example]
  const kind=[wrong?say('音频','Audio'):say('图片','Image'),say('音频','Audio'),say('文字描述','Caption'),say('视频缩略图','Video thumbnails')][example]
  const resultNote=wrong?say('内容相关，模态错误','Wrong modality'):say('内容与模态匹配','Content and modality match')
  $('#stage').innerHTML='<div class="view"><div><div class="cap">'+labels[example]+'</div><div class="capture">'+input+'</div></div><div class="request">'+request+'</div><div><div class="cap">'+kind+'<span class="'+(wrong?'bad':'good')+'">'+resultNote+'</span></div><div class="capture '+(wrong?'cbad':example===3?'clip':'')+'">'+output+'</div></div></div>'+(example===0?'<button role="switch" class="choice" aria-checked="'+calibrated+'"><span class="switch"></span>'+say('查询校准','Query calibration')+'</button>':'')
  waves()
  if(example===0)$('.choice').onclick=()=>{calibrated=!calibrated;renderExample();$('.choice').focus({preventScroll:true})}
  if(example===1){
    const a=$('#sample'),b=$('.playSound')
    b.onclick=()=>{if(a.paused)a.play().catch(()=>b.textContent=say('音频加载失败','Audio unavailable'));else a.pause()}
    a.onplay=()=>{b.innerHTML='Ⅱ '+say('暂停','Pause')}
    a.onpause=()=>{b.innerHTML=icon('play')+say('试听琴声','Play sample')}
  }
}
const graph=(rows,unit,scale)=>'<div class="chart">'+rows.map(([name,v,hi],i)=>'<div class="chartline '+(hi?'active':'')+'"><span>'+name+'</span><b>'+v+'</b></div><div class="track"><i style="--w:'+parseFloat(v)*100/scale+'%"></i></div>').join('')+'<div class="unit">'+unit+'</div></div>'
function renderRecipe(){
  let title,body,graphic
  if(method===0){
    title=say('一个查询，多个正确匹配','One query, several valid matches')
    body=say('分类批次里有两张狗的照片，候选列表里就可能出现两次“狗”。只认配对标签会把另一个正确标签当作负例。多正例对比学习把同一任务、同一目标的所有匹配一起计入损失。','Two photos in a classification batch can both have the label “dog”. Counting only the paired label makes the other a false negative. Multi-positive contrastive learning rewards the total probability assigned to all valid matches for that task.')
    const title2=multi?say('两份标签都是正例','Both copies count as positives'):say('只认原配对，遗漏了两个有效匹配','Pairing alone misses two valid matches')
    const tile=(s,i)=>'<div class="pcase">'+pic(s,i===0?'Dog A':'Dog B')+'</div>'
    const badge='<div class="target">'+say('狗','dog')+'</div>'
    const slash=multi?'<path class="cross" d="M0 25L100 75M0 75L100 25"/>':''
    graphic='<div class="matchGraphic"><div class="toggle"><button data-mode="one" aria-pressed="'+(!multi)+'">'+say('单正例','Single positive')+'</button><button data-mode="multi" aria-pressed="'+multi+'">'+say('多正例','Multi-positive')+'</button></div><div class="pairs"><div>'+tile('beagle',0)+tile('dog1',1)+'</div><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 25H100M0 75H100"/>'+slash+'</svg><div>'+badge+badge+'</div></div><div class="explain">'+title2+'</div></div>'
  }else if(method===1){
    title=say('一次更新只使用一个数据源','One source per optimizer step')
    body=say('每一步，所有设备都从同一个数据源抽取样本，组成大小为 64 的全局批次。这样就能在任务内部对比候选，同时在不同训练步之间兼顾多种来源。','At each step, all devices draw from the same scheduled source. The 64 examples in a global batch share a retrieval task. The schedule rotates across datasets so the encoder learns from all four modalities.')
    const batches=['MSVD','AudioCaps','ColPali'].map((label,i)=>'<div><div class="matrix">'+Array.from({length:64},(_,j)=>'<i style="--n:'+j+'"></i>').join('')+'</div><b>'+label+'</b></div>').join('')
    graphic='<div class="batchGraphic"><div class="gridBatch">'+batches+'</div><div class="explain">'+say('示意批次 · 每个方格表示一条训练样本','Illustrative batches · one square per training example')+'</div></div>'
  }else{
    title=say('按数据源分配采样预算','Balance exposure across datasets')
    body=say('训练混合了八类公开数据。对图像分类数据，按类别轮流采样。对 PixMo-Docs，每个页面只选一个问题，避免标注密集的页面占用过多训练预算。','The mix covers eight families of public data. For image classification, the sampler cycles through classes. For PixMo-Docs, it picks one question per page so heavily annotated pages do not dominate training.')
    const share=[['图像','Image',27.1],['视频','Video',16.9],['视觉文档','VisDoc',15.8],['文本','Text',13.1],['工具','Tools',9.6],['音频','Audio',8.8],['记忆','Memory',4.9],['界面','GUI',3.8]]
    graphic='<div class="mix">'+share.map(([zh,eng,v])=>'<div><span>'+say(zh,eng)+'</span><i><em style="width:'+v/30*100+'%"></em></i><b>'+v.toFixed(1)+'%</b></div>').join('')+'<p class="explain">'+say('各类样本占比，包含重复采样 · 论文表 6','Share of training examples, including repeats · Table 6')+'</p></div>'
  }
  $('#recipe').innerHTML='<div class="recipeCopy"><h3>'+title+'</h3><p>'+body+'</p></div>'+graphic
  $$('[data-mode]').forEach(btn=>btn.onclick=()=>{const mode=btn.dataset.mode;multi=mode==='multi';renderRecipe();$('[data-mode="'+mode+'"]').focus({preventScroll:true})})
}

function renderChart(){
  const data=[
    [say('190 项任务，7B 平均分 54.7','54.7 across 190 MMEB-V3 tasks'),say('在论文主表的 12 个基线配置中，最高总分为 49.9。Omni2Vec-7B 在视觉文档、音频、文本和智能体四类任务上得分最高。图中列出部分对比模型。','Omni2Vec-7B averaged 54.7, ahead of all 12 baselines in the paper’s main comparison. Omni2Vec-7B led on visual documents, audio, text and agent tasks. The chart shows selected models.'),'table.webp',say('查看完整对比表','View full table'),graph([['Omni2Vec-7B','54.7',1],['Omni2Vec-3B','52.6',1],['Qwen3-VL-Embedding (8B)','49.9'],['AuroLA-Omni (7B)','48.2'],['E5-Omni (7B)','47.1']],say('MMEB-V3 · 全部 190 项任务的平均分，缺失项记为 0。','MMEB-V3 · Mean across all 190 tasks. Missing tasks count as zero.'),60)],
    [say('多训练 39,498 步，7B 再涨 3.44 分','7B adds 3.44 points in 39,498 more steps'),say('两种规模使用相同的数据顺序。第 10,000 步到最后一步，7B 从 51.25 提升到 54.69，3B 从 50.38 提升到 52.56。后期每步的平均收益逐渐减小。','Both runs used the same data order. From step 10,000 to 49,498, 7B rose from 51.25 to 54.69 and 3B from 50.38 to 52.56. Gains per step slowed later in training.'),'scaling.webp',say('查看完整训练曲线','View training curves'),graph([['7B · 49,498','54.69',1],['7B · 10,000','51.25'],['3B · 49,498','52.56',1],['3B · 10,000','50.38']],say('MMEB-V3 · 按模型规模和优化步数对比。','MMEB-V3 · Model size and optimizer updates.'),60)],
    [say('同等预算下，纯 KL 蒸馏提升 3.27 个百分点','KL alone gains 3.27 percentage points'),say('从同一 Qwen2.5-Omni-7B 基座出发，使用相同的 40 万视频文本对训练一轮。纯 KL 蒸馏在 18 项视频任务中的 15 项优于 InfoNCE。','Starting from Qwen2.5-Omni-7B, each student trained for one epoch on the same 400,000 video–text pairs. KL alone beat InfoNCE on 15 of 18 tasks.'),'kl.webp',say('查看分项结果','View task groups'),graph([['KL only','47.64%',1],['InfoNCE + KL','46.50%'],['InfoNCE','44.37%']],say('Video18 · 18 项任务的 Hit@1 宏平均。','Video18 · Macro-average Hit@1 over 18 tasks.'),50)],
    [say('可选的查询校准','Optional query calibration'),say('在 OmniSET 上，只校准查询向量就能调整目标模态，候选索引无需变动。Joint@1 要求第一条结果的语义和模态都正确，Mod@1 只检查返回的模态。','A query adjustment steers results toward a requested modality while the index stays fixed. Joint@1 requires both content and modality to match at rank one. Mod@1 checks the requested modality alone.'),'examples.webp',say('查看论文示例','View examples'),graph([['Joint@1 · '+say('冻结基座','Frozen base'),'0.70%'],['Joint@1 · '+say('查询校准','Calibrated'),'77.64%',1],['Mod@1 · '+say('冻结基座','Frozen base'),'0.83%'],['Mod@1 · '+say('查询校准','Calibrated'),'99.42%',1]],say('固定 LDA 方向，校准强度 α = 0.7。','Fixed LDA directions with α = 0.7.'),100)],
  ][result]
  $('#chart').innerHTML='<div class="nugget"><h3>'+data[0]+'</h3><p>'+data[1]+'</p><button class="zoom" data-fig="'+data[2]+'">'+icon('open')+data[3]+'</button></div>'+data[4]
}
function render(){
  document.documentElement.lang=en?'en':'zh-CN'
  blocks.forEach(([el,eng])=>el.textContent=en?eng:el.dataset.zh)
  $('#lang span').textContent=en?'中文':'EN'
  $('#lang').setAttribute('aria-label',en?'切换至中文':'Switch to English')
  tabs('#cases',[icon('audio')+say('语音找图','Speech to image'),icon('photo')+say('以图找声音','Image to audio'),icon('type')+say('以图找文字','Image to text'),icon('video')+say('文字找视频','Text to video')],example,i=>{example=i;renderExample()})
  tabs('#measures',['MMEB-V3',say('数据扩展','Data scaling'),say('知识蒸馏','Distillation'),'OmniSET'],result,i=>{result=i;renderChart()})
  tabs('#methods',[say('多正例对比学习','Multi-positive loss'),say('同源批次','Single-source batches'),say('数据配比','Data mixture')],method,i=>{method=i;renderRecipe()})
  renderExample();renderChart();renderRecipe()
}
$('#lang').onclick=()=>{en=!en;render()}
$$('[data-copy]').forEach(b=>b.onclick=async()=>{
  const target=$('#'+b.dataset.copy),s=b.querySelector('span'),before=s.textContent
  try{await navigator.clipboard.writeText(target.textContent);s.textContent=say('已复制','Copied')}
  catch{
    const range=document.createRange();range.selectNodeContents(target)
    getSelection().removeAllRanges();getSelection().addRange(range)
    s.textContent=document.execCommand('copy')?say('已复制','Copied'):say('已选中，请复制','Selected for copy')
  }
  b.disabled=true;setTimeout(()=>{s.textContent=before;b.disabled=false},1700)
})
render()
function cloud(){
  const canvas=$('#cloud'),ctx=canvas.getContext('2d'),pi=Math.PI
  let seed=16
  const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647}
  const sin=Math.sin,cos=Math.cos
  const particles=[]
  for(let i=0;i<17300;i++){
    const u=rnd()*2*pi,v=rnd()*2*pi
    const extra=i<2300?rnd()*103:rnd()*7
    particles.push([u,v,extra,.55+rnd()**2*1.27])
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let visible=true,last=-250
  new IntersectionObserver(es=>{visible=es[0].isIntersecting}).observe(canvas)
  function draw(now){
    if(!reduced)requestAnimationFrame(draw)
    if(!visible||now-last<64)return
    last=now
    const t=now*.00022
    ctx.setTransform(2,0,0,2,725,595)
    ctx.clearRect(-365,-300,730,600)
    for(let i=0;i<3;i++){
      ctx.strokeStyle=['#407cff52','#6f7bff30','#6084fb44'][i]
      ctx.lineWidth=.7;ctx.beginPath()
      ctx.ellipse(0,0,277-i*13,103+i*10,[-.39,.69,-1.06][i]+Math.sin(t)*.04,0,2*pi);ctx.stroke()
      const u=t*(i%2?1:-1)+i*2
      ctx.save();ctx.rotate([-.39,.69,-1.06][i]+Math.sin(t)*.04)
      ctx.beginPath();ctx.arc((277-i*13)*cos(u),(103+i*10)*sin(u),3.6+i*.77,0,2*pi);ctx.fillStyle=i%2?'#896bff':'#2e64ff';ctx.fill();ctx.restore()
    }
    let index=0
    for(const [a,b,e,r] of particles){
      const u=a+t*.14,v=b+t*.22+u*1.7
      const tube=58+17*sin(3*u+1.4*t)+11*cos(3*v+u*2-t)+e
      const w=135+tube*cos(v)+17*sin(3*u+t)
      const x=w*cos(u),z=w*sin(u),y=z*.74+tube*sin(v)*.64+21*sin(u*2-t)
      const px=x*.88+y*.475,py=y*.88-x*.475
      const c=cos(u+.9)*.5+.5,depth=(sin(v)*.5+.5)*.57+.43
      ctx.fillStyle=c<.18?'#844bff':c<.33?'#5a36fe':c<.73?'#104aff':c<.89?'#006def':'#009ffa'
      ctx.globalAlpha=(index++<2300?.55:.9)*depth
      ctx.fillRect(px,py,r*1.18,r*1.18)
    }
    ctx.globalAlpha=1
  }
  draw(0)
}
cloud()
