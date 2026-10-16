(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const STORAGE_KEY = 'wishfold.cards.v1';
  const RECOVERY_KEY = 'wishfold.recovery.v1';
  const occasions = [ ['birthday', 'Birthday'], ['congratulations', 'Congratulations'], ['thank-you', 'Thank you'], ['wedding', 'Wedding'], ['love', 'Love'], ['just-because', 'Just because'] ];
  const designs = [
    { id: 'sunshine', name: 'Another trip around the sun', occasion: 'birthday', greeting: 'Happy birthday!', message: 'Here’s to more laughter, a little adventure, and all the lovely things waiting for you.', bg: '#f8d957', ink: '#293eac', accent: '#ec7299', frame: '#f1e9db', colors: ['#f8d957','#ec7299','#293eac'] },
    { id: 'wonderful', name: 'On to wonderful things', occasion: 'congratulations', greeting: 'Look at you go!', message: 'You did the thing. And I couldn’t be happier for you. Here’s to everything that comes next.', bg: '#2b4bce', ink: '#fff2b2', accent: '#c2dc80', frame: '#e7eaf0', colors: ['#2b4bce','#c2dc80','#fff2b2'] },
    { id: 'bloom', name: 'Thanks a bunch', occasion: 'thank-you', greeting: 'Thanks a bunch.', message: 'For your kindness, your time, and all the little things you do. It means more than you know.', bg: '#e4d9ee', ink: '#673b73', accent: '#f07537', frame: '#eee7ed', colors: ['#e4d9ee','#f07537','#673b73'] },
    { id: 'everafter', name: 'A beautiful beginning', occasion: 'wedding', greeting: 'To a beautiful beginning.', message: 'May your days be full of little adventures, big dreams, and a love that keeps on growing.', bg: '#edf0e2', ink: '#405b43', accent: '#c5a665', frame: '#e5e9df', colors: ['#edf0e2','#405b43','#c5a665'] },
    { id: 'always', name: 'You, always', occasion: 'love', greeting: 'You, always.', message: 'My favorite person. My favorite place to be. So lucky I get to do this life with you.', bg: '#f6a08f', ink: '#982b38', accent: '#e44d58', frame: '#f3e2dd', colors: ['#f6a08f','#e44d58','#982b38'] },
    { id: 'hello', name: 'Just a little hello', occasion: 'just-because', greeting: 'Just a little hello.', message: 'No special occasion. Just a small reminder that you’re on my mind, and I’m glad you’re in my life.', bg: '#c5dded', ink: '#234d85', accent: '#f2783d', frame: '#e4ebed', colors: ['#c5dded','#f2783d','#234d85'] }
  ];
  const defaultCard = design => ({ id: null, design: design.id, occasion: design.occasion, recipient: '', greeting: design.greeting, message: '', sender: '', updatedAt: null });
  let cards = [], current = null, baseline = '', dirty = false, activeView = 'studio', pendingAction = null, filter = 'all', toastTimer, exportBusy = false, storageProblem = false;
  const fields = ['occasion','recipient','greeting','message','sender'];
  const designById = id => designs.find(design => design.id === id) || designs[0];
  const occasionLabel = id => occasions.find(item => item[0] === id)?.[1] || 'A little note';
  const snapshot = card => JSON.stringify([card.design, card.occasion, card.recipient, card.greeting, card.message, card.sender]);
  const makeId = () => window.crypto?.randomUUID ? crypto.randomUUID() : 'card-' + Date.now() + '-' + Math.random().toString(36).slice(2);
  const validCard = card => card && typeof card === 'object' && typeof card.id === 'string' && card.id.length < 120 && designs.some(d => d.id === card.design) && occasions.some(o => o[0] === card.occasion) && ['recipient','greeting','message','sender'].every(key => typeof card[key] === 'string' && card[key].length <= (key === 'message' ? 650 : key === 'greeting' ? 80 : 60)) && typeof card.updatedAt === 'string' && Number.isFinite(Date.parse(card.updatedAt));
  function notify(message, error = false) {
    clearTimeout(toastTimer); const toast = $('#toast'); toast.textContent = message; toast.classList.toggle('is-error', error); toast.hidden = false;
    if (error && $('#confirm-dialog').open) $('#confirm-description').textContent = message;
    toastTimer = setTimeout(() => { toast.hidden = true; }, 5000);
  }
  function loadCards() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY); if (!raw) return;
      const parsed = JSON.parse(raw); if (!Array.isArray(parsed) || !parsed.every(validCard)) throw new Error('invalid');
      cards = parsed.sort((a,b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
    } catch (error) { storageProblem = true; notify('Saved cards could not be read. Browser storage may be unavailable. Downloads still work.', true); }
  }
  function rememberEdits() {
    if (!current) return;
    try {
      if (dirty) localStorage.setItem(RECOVERY_KEY, JSON.stringify({ card: current, baseline }));
      else localStorage.removeItem(RECOVERY_KEY);
    } catch (error) { /* Save explicitly reports storage errors; the navigation guard remains active. */ }
  }
  function updateStatus() {
    $('#save-status').textContent = dirty ? 'Unsaved changes' : current?.id ? 'Draft saved' : 'New card';
    $('#save-status').classList.toggle('is-unsaved', dirty);
  }
  function renderPreview() {
    drawCard($('#preview-canvas'), current);
    const description = [occasionLabel(current.occasion) + ' card', current.recipient && 'To ' + current.recipient, current.greeting, current.message, current.sender && 'From ' + current.sender].filter(Boolean).join('. ');
    $('#preview-canvas').setAttribute('aria-label', description);
    $('#message-count').textContent = current.message.length + ' / 650';
    $('#chosen-design').textContent = designById(current.design).name;
    document.querySelectorAll('.design-option').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.design === current.design)));
    updateStatus();
  }
  function readForm() {
    fields.forEach(key => { current[key] = $('#' + key).value; }); dirty = snapshot(current) !== baseline; renderPreview(); rememberEdits();
  }
  function clearErrors() { ['recipient','greeting','sender'].forEach(key => { $('#' + key).removeAttribute('aria-invalid'); $('#' + key + '-error').hidden = true; }); }
  function populateForm() { fields.forEach(key => { $('#' + key).value = current[key]; }); clearErrors(); renderPreview(); }
  function setView(view) {
    activeView = view;
    ['studio','saved','editor'].forEach(name => { $('#' + name + '-view').hidden = name !== view; });
    document.querySelectorAll('.side-nav .nav-item').forEach(link => { if (link.hash === '#' + view) link.setAttribute('aria-current','page'); else link.removeAttribute('aria-current'); });
    if (view !== 'editor') renderSaved();
    window.scrollTo({ top: 0, behavior: 'instant' });
    $('#' + view + '-title').focus({ preventScroll: true });
  }
  function guard(action) {
    if (activeView !== 'editor' || !dirty) { action(); return; }
    pendingAction = action; $('#confirm-description').textContent = 'You have unsaved changes. Save your draft before you go, or discard this round of edits.'; $('#confirm-dialog').showModal(); $('#keep-editing').focus();
  }
  function openCard(designId, savedCard) {
    guard(() => {
      current = savedCard ? { ...savedCard } : defaultCard(designById(designId));
      baseline = snapshot(current); dirty = false; rememberEdits(); populateForm(); setView('editor');
    });
  }
  function saveCard(showToast = true) {
    if (!current) return false;
    const saved = { ...current, id: current.id || makeId(), updatedAt: new Date().toISOString() };
    const nextCards = [saved, ...cards.filter(card => card.id !== saved.id)];
    try {
      if (storageProblem) { notify('Browser storage is unavailable or contains unreadable cards. Download a PNG to keep this card.', true); return false; }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextCards));
      cards = nextCards; current = { ...saved }; baseline = snapshot(current); dirty = false; rememberEdits(); updateStatus(); renderSaved();
      if (showToast) notify('A little thought, safely saved. Your draft is ready whenever you are.');
      return true;
    } catch (error) { notify('Your draft could not be saved. Browser storage may be full or disabled. Your edits are still here.', true); return false; }
  }
  function validateExport() {
    clearErrors(); let firstInvalid;
    ['recipient','greeting','sender'].forEach(key => {
      if (!current[key].trim()) {
        const input = $('#' + key); input.setAttribute('aria-invalid','true');
        const error = $('#' + key + '-error'); error.textContent = key === 'greeting' ? 'Add a greeting to finish your card.' : key === 'recipient' ? 'Who is this lovely card for?' : 'Add your name so they know who it’s from.'; error.hidden = false;
        if (!firstInvalid) firstInvalid = input;
      }
    });
    if (firstInvalid) { firstInvalid.focus(); notify('A few little details are missing. Check the highlighted fields.', true); return false; }
    return true;
  }
  async function downloadCard() {
    if (exportBusy || !validateExport()) return;
    exportBusy = true; const button = $('#download-button'); button.disabled = true; const originalLabel = button.innerHTML; button.textContent = 'Preparing your PNG…';
    try {
      await document.fonts.ready;
      renderPreview();
      const blob = await new Promise((resolve, reject) => $('#preview-canvas').toBlob(value => value ? resolve(value) : reject(new Error('PNG unavailable')), 'image/png'));
      const url = URL.createObjectURL(blob); const link = document.createElement('a');
      const safeName = current.recipient.trim().normalize('NFKD').replace(/[^a-z0-9\u0400-\u04ff\u10a0-\u10ff]+/gi, '-').replace(/^-|-$/g, '').slice(0,60) || 'someone-special';
      link.href = url; link.download = 'wishfold-' + current.occasion + '-for-' + safeName + '.png'; document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
      notify('Your card is downloaded. A little good feeling, ready to share.');
    } catch (error) { notify('The PNG could not be created. Please try downloading again.', true); }
    finally { exportBusy = false; button.disabled = false; button.innerHTML = originalLabel; }
  }
  function emptyState(container) {
    const empty = document.createElement('div'); empty.className = 'empty-state';
    empty.innerHTML = '<div class="empty-illustration" aria-hidden="true"><span>♡</span></div><div class="empty-copy"><h3>A little space for your thoughtful things.</h3><p>Save your first card and it’ll be waiting right here.</p></div><button type="button" class="text-button">Make your first card <span aria-hidden="true">↗</span></button>';
    empty.querySelector('button').addEventListener('click', () => openCard('sunshine')); container.append(empty);
  }
  function renderSaved() {
    $('#saved-count').textContent = cards.length; $('#view-all-link').hidden = cards.length === 0;
    [ ['#home-saved', cards.slice(0,3)], ['#all-saved', cards] ].forEach(([selector, items]) => {
      const container = $(selector); container.replaceChildren();
      if (!items.length) { emptyState(container); return; }
      const grid = document.createElement('div'); grid.className = 'saved-grid';
      items.forEach(card => {
        const article = document.createElement('article'); article.className = 'saved-card';
        const open = document.createElement('button'); open.type = 'button'; open.className = 'saved-art'; open.style.background = designById(card.design).frame;
        open.setAttribute('aria-label', 'Edit ' + (card.greeting || 'Untitled card') + (card.recipient ? ' for ' + card.recipient : ''));
        const canvas = document.createElement('canvas'); canvas.width = 600; canvas.height = 750; canvas.setAttribute('aria-hidden','true'); drawCard(canvas, card); open.append(canvas); open.addEventListener('click', () => openCard(card.design, card));
        const meta = document.createElement('div'); meta.className = 'saved-meta';
        const title = document.createElement('h3'); title.textContent = card.recipient ? 'For ' + card.recipient : 'Your unfinished little note';
        const date = document.createElement('p'); date.className = 'saved-date'; date.textContent = occasionLabel(card.occasion) + ' · Saved ' + new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(card.updatedAt));
        const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'text-button'; edit.textContent = 'Continue editing ↗'; edit.addEventListener('click', () => openCard(card.design, card));
        meta.append(title,date,edit); article.append(open,meta); grid.append(article);
      }); container.append(grid);
    });
  }
  function renderGallery() {
    const grid = $('#design-grid'); grid.replaceChildren();
    designs.filter(design => filter === 'all' || design.occasion === filter).forEach(design => {
      const article = document.createElement('article'); article.className = 'design-tile';
      const button = document.createElement('button'); button.type = 'button'; button.className = 'design-select'; button.setAttribute('aria-label', 'Personalize ' + design.name + ', ' + occasionLabel(design.occasion));
      const art = document.createElement('div'); art.className = 'art-frame'; art.style.backgroundColor = design.frame;
      const canvas = document.createElement('canvas'); canvas.className = 'card-art'; canvas.width = 600; canvas.height = 750; canvas.setAttribute('aria-hidden','true');
      drawCard(canvas, { ...defaultCard(design), recipient: 'Someone wonderful', message: '', sender: 'With love' }, true); art.append(canvas);
      const meta = document.createElement('div'); meta.className = 'design-meta';
      const row = document.createElement('div'); row.className = 'design-title-row';
      const title = document.createElement('h3'); title.textContent = design.name;
      const arrow = document.createElement('span'); arrow.className = 'design-arrow'; arrow.setAttribute('aria-hidden','true'); arrow.textContent = '↗'; row.append(title,arrow);
      const occasion = document.createElement('p'); occasion.className = 'design-occasion'; occasion.textContent = occasionLabel(design.occasion);
      const dots = document.createElement('span'); dots.className = 'color-dots'; dots.setAttribute('aria-hidden','true'); design.colors.forEach(color => { const dot = document.createElement('i'); dot.style.backgroundColor = color; dots.append(dot); });
      meta.append(row,occasion,dots); button.append(art,meta); button.addEventListener('click', () => openCard(design.id)); article.append(button); grid.append(article);
    });
  }
  // Every preview, thumbnail, and download uses this same self-contained renderer.
  // Coordinates are in a 1000 × 1250 paper space; exports are 1800 × 2250.
  function drawCard(canvas, card, gallery = false) {
    const ctx = canvas.getContext('2d'); const design = designById(card.design);
    ctx.save(); ctx.scale(canvas.width / 1000, canvas.height / 1250);
    ctx.fillStyle = design.bg; ctx.fillRect(0,0,1000,1250);
    const ellipse = (x,y,rx,ry,color,rotation=0) => { ctx.save(); ctx.translate(x,y); ctx.rotate(rotation); ctx.fillStyle=color; ctx.beginPath(); ctx.ellipse(0,0,rx,ry,0,0,Math.PI*2); ctx.fill(); ctx.restore(); };
    const line = (points,color,width=3) => {ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();};
    const star = (x,y,r,color,points=8) => {ctx.fillStyle=color;ctx.beginPath();for(let i=0;i<points*2;i++){const a=i*Math.PI/points-Math.PI/2;const radius=i%2?r*.35:r;const px=x+Math.cos(a)*radius,py=y+Math.sin(a)*radius;i?ctx.lineTo(px,py):ctx.moveTo(px,py);}ctx.closePath();ctx.fill();};
    const heart = (x,y,size,color,rotation=0) => {ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.scale(size/100,size/100);ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,33);ctx.bezierCurveTo(-100,-25,-37,-82,0,-40);ctx.bezierCurveTo(37,-82,100,-25,0,33);ctx.fill();ctx.restore();};
    const flower = (x,y,r,color,center,petals=7) => {for(let i=0;i<petals;i++){const a=i*2*Math.PI/petals;ellipse(x+Math.cos(a)*r*.58,y+Math.sin(a)*r*.58,r*.47,r*.26,color,a);}ellipse(x,y,r*.25,r*.25,center);};
    const leaf = (x,y,r,rotation,color) => ellipse(x,y,r,r*.32,color,rotation);
    if (design.id === 'sunshine') {
      // Scalloped sunshine and a small row of hand-drawn candles.
      for(let x=-30;x<1050;x+=100){ellipse(x,0,70,62,'#ec7299');ellipse(x,1250,70,62,'#ec7299');}
      star(150,190,38,design.ink);star(850,210,25,design.ink);star(100,780,22,'#e77355');star(900,700,34,'#e77355');
      [[370,1150,-.08],[500,1135,.04],[630,1150,.09]].forEach(([x,y,angle],i)=>{ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.fillStyle=i===1?'#ec7299':design.ink;ctx.fillRect(-18,-60,36,105);ctx.strokeStyle='#fff1b8';ctx.lineWidth=5;for(let j=-55;j<40;j+=20){ctx.beginPath();ctx.moveTo(-18,j);ctx.lineTo(18,j+16);ctx.stroke();}line([[0,-65],[0,-79]],design.ink,3);ellipse(0,-97,10,20,'#ee794a',.15);ctx.restore();});
    } else if (design.id === 'wonderful') {
      ctx.fillStyle='#c2dc80';ctx.beginPath();ctx.moveTo(0,0);for(let x=0;x<=1000;x+=20)ctx.lineTo(x,85+Math.sin(x/70)*25);ctx.lineTo(1000,0);ctx.fill();
      ctx.beginPath();ctx.moveTo(0,1250);for(let x=0;x<=1000;x+=20)ctx.lineTo(x,1160+Math.sin(x/70)*25);ctx.lineTo(1000,1250);ctx.fill();
      star(180,210,75,'#fff2b2',12);star(820,1120,78,'#c2dc80',12);star(880,300,25,'#f7a5c2');star(105,900,27,'#f7a5c2');
      line([[60,540],[90,580],[60,620],[90,660]],'#c2dc80',9);line([[920,670],[950,710],[920,750],[950,790]],'#c2dc80',9);
      [[710,170],[300,1080],[900,945]].forEach(([x,y])=>ellipse(x,y,9,9,'#f7a5c2'));
    } else if (design.id === 'bloom') {
      [[80,1160,150,-.4],[220,1255,120,.3],[920,1200,145,-.1]].forEach(([x,y,r,a])=>{line([[x,y],[x+Math.sin(a)*80,1250]],'#56744d',8);leaf(x+40,y+100,55,-.5,'#56744d');flower(x,y,r,'#f07537','#673b73',7);});
      flower(820,100,95,'#f6a8c5','#e77a39',6);flower(160,170,52,'#673b73','#f8cb67',6);
      star(90,630,20,'#f07537');star(880,780,24,'#673b73');
    } else if (design.id === 'everafter') {
      ctx.strokeStyle='#c5a665';ctx.lineWidth=2;ctx.strokeRect(49,49,902,1152);ctx.strokeRect(62,62,876,1126);
      const branch=(flip)=>{ctx.save();if(flip){ctx.translate(1000,1250);ctx.rotate(Math.PI);}ctx.strokeStyle='#648264';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(110,320);ctx.bezierCurveTo(80,165,180,80,380,110);ctx.stroke();[[120,260,-1],[125,205,-.1],[160,155,-.9],[205,125,-.1],[265,113,-.7],[325,110,.2]].forEach(([x,y,a],i)=>{leaf(x+(i%2?20:-10),y,40,a,'#648264');});flower(170,115,38,'#faf6e9','#c5a665',6);ctx.restore();};branch(false);branch(true);
      ellipse(470,186,34,34,'#c5a665');ellipse(470,186,28,28,design.bg);ellipse(520,186,34,34,'#c5a665');ellipse(520,186,28,28,design.bg);
    } else if (design.id === 'always') {
      ctx.strokeStyle='#cf5258';ctx.lineWidth=3;ctx.strokeRect(48,48,904,1154);
      heart(175,175,115,'#e44d58',-.25);heart(840,1090,135,'#e44d58',.25);heart(810,170,50,'#fff0d2',.22);heart(165,1070,50,'#fff0d2',-.25);
      star(880,500,25,'#fff0d2',4);star(110,670,21,'#fff0d2',4);
      ctx.strokeStyle=design.ink;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(380,1110);ctx.bezierCurveTo(450,1075,530,1145,610,1100);ctx.stroke();
    } else {
      // Three orange tulips, like a tiny bouquet dropped through the letterbox.
      ctx.fillStyle='#f5edcf';ctx.fillRect(0,0,1000,40);ctx.fillRect(0,1210,1000,40);
      [[300,1160,-.2],[500,1115,.05],[690,1155,.2]].forEach(([x,y,a])=>{ctx.save();ctx.translate(x,y);ctx.rotate(a);line([[0,0],[0,170]],'#486a50',7);leaf(-27,95,53,.75,'#486a50');leaf(27,130,50,-.75,'#486a50');ctx.fillStyle='#f2783d';ctx.beginPath();ctx.moveTo(-58,-55);ctx.quadraticCurveTo(-72,40,0,40);ctx.quadraticCurveTo(72,40,58,-55);ctx.lineTo(24,-23);ctx.lineTo(0,-65);ctx.lineTo(-24,-23);ctx.closePath();ctx.fill();ctx.restore();});
      star(175,190,35,'#f2783d',4);star(840,240,22,design.ink,4);line([[410,160],[460,125],[510,160],[560,125],[610,160]],design.ink,4);
    }
    // A quiet paper texture, drawn locally without any external images or fonts.
    ctx.fillStyle=design.ink;ctx.globalAlpha=.045;let seed=29;for(let i=0;i<900;i++){seed=(seed*16807)%2147483647;const x=seed%1000;seed=(seed*16807)%2147483647;ctx.fillRect(x,seed%1250,1.2,1.2);}ctx.globalAlpha=1;
    ctx.fillStyle=design.ink;ctx.textAlign='center';ctx.textBaseline='top';
    const font=(size,serif=false,italic=false)=> `${italic?'italic ':''}${serif?'400':'500'} ${size}px ${serif?'Georgia, "Times New Roman", serif':'Arial, sans-serif'}`;
    const wrap=(text,maxWidth)=>{
      const lines=[];
      text.split('\n').forEach(paragraph=>{
        if (!paragraph.trim()){lines.push('');return;}
        let lineText='';
        paragraph.trim().split(/\s+/u).forEach(word=>{
          if(ctx.measureText(word).width>maxWidth){
            if(lineText){lines.push(lineText);lineText='';}
            for(const character of Array.from(word)){if(ctx.measureText(lineText+character).width>maxWidth && lineText){lines.push(lineText);lineText=character;}else lineText+=character;}
          } else if(ctx.measureText(lineText?lineText+' '+word:word).width>maxWidth){lines.push(lineText);lineText=word;}
          else lineText+=(lineText?' ':'')+word;
        });
        if(lineText)lines.push(lineText);
      });return lines;
    };
    const block=(text,top,height,maxSize,minSize,width,serif=false,italic=false)=>{
      if(!text)return;
      // Keep even line-break-heavy messages inside their allotted space.
      // If needed, reflow line breaks as spaces without removing any words.
      let size=maxSize, lines=[];do{ctx.font=font(size,serif,italic);lines=wrap(text,width);if(lines.length*size*1.22<=height)break;size-=1;}while(size>minSize);
      ctx.font=font(size,serif,italic);lines=wrap(text,width);
      if(lines.length*size*1.22>height){text=text.replace(/\s+/gu,' ').trim();size=maxSize;ctx.font=font(size,serif,italic);lines=wrap(text,width);}
      while(lines.length*size*1.22>height && size>10){size-=1;ctx.font=font(size,serif,italic);lines=wrap(text,width);}
      const step=size*1.22; const start=top+(height-lines.length*step)/2;
      lines.forEach((text,i)=>ctx.fillText(text,500,start+i*step));
    };
    const recipient=gallery?'':card.recipient.trim();
    if(recipient)block('To '+recipient,245,75,27,18,700,false);
    block(card.greeting.trim() || 'Your lovely words here',gallery?320:335,gallery?470:240,gallery?112:92,36,740,true,design.id==='everafter');
    if(!gallery){
      const message=card.message.trim();
      if(message)block(message,600,350,34,16,725,true);
      else { ctx.globalAlpha=.6;line([[460,680],[540,680]],design.ink,2);ctx.globalAlpha=1; }
      if(card.sender.trim())block('From '+card.sender.trim(),965,65,27,18,680,true,true);
    } else {
      ctx.font=font(18);ctx.fillText('A LITTLE SOMETHING, JUST FOR YOU',500,825);
    }
    ctx.restore();
  }
  occasions.forEach(([value,label])=>{const option=document.createElement('option');option.value=value;option.textContent=label;$('#occasion').append(option);});
  [ ['all','All occasions'], ...occasions ].forEach(([value,label])=>{const button=document.createElement('button');button.type='button';button.className='filter-chip';button.textContent=label;button.setAttribute('aria-pressed',String(value===filter));button.addEventListener('click',()=>{filter=value;document.querySelectorAll('.filter-chip').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));renderGallery();});$('.filter-bar').append(button);});
  designs.forEach(design=>{const button=document.createElement('button');button.type='button';button.className='design-option';button.dataset.design=design.id;button.setAttribute('aria-label',design.name);button.title=design.name;button.setAttribute('aria-pressed','false');const swatch=document.createElement('span');swatch.className='design-swatch';swatch.style.backgroundColor=design.bg;swatch.style.color=design.ink;swatch.textContent=design.id==='always'?'♥':design.id==='bloom'?'✿':design.id==='everafter'?'❧':design.id==='wonderful'?'✷':design.id==='hello'?'✳':'☀';button.append(swatch);button.addEventListener('click',()=>{current.design=design.id;dirty=snapshot(current)!==baseline;renderPreview();rememberEdits();});$('#design-picker').append(button);});
  document.querySelectorAll('[data-create]').forEach(button=>button.addEventListener('click',()=>openCard(designs.find(design=>design.occasion===filter)?.id || 'sunshine')));
  document.querySelectorAll('a[href="#studio"],a[href="#saved"]').forEach(link=>link.addEventListener('click',event=>{event.preventDefault();const destination=link.hash.slice(1);guard(()=>{dirty=false;rememberEdits();setView(destination);});}));
  $('#back-button').addEventListener('click',()=>guard(()=>{dirty=false;rememberEdits();setView('studio');}));
  $('#card-form').addEventListener('submit',event=>{event.preventDefault();saveCard();});
  $('#card-form').addEventListener('input',event=>{if(fields.includes(event.target.id)){const error=$('#'+event.target.id+'-error');if(error&&event.target.value.trim()){event.target.removeAttribute('aria-invalid');error.hidden=true;}readForm();}});
  $('#occasion').addEventListener('change',readForm);
  $('#save-button').addEventListener('click',()=>saveCard());$('#download-button').addEventListener('click',downloadCard);
  $('#keep-editing').addEventListener('click',()=>{pendingAction=null;$('#confirm-dialog').close();});
  $('#confirm-dialog').addEventListener('cancel',()=>{pendingAction=null;});
  $('#discard-changes').addEventListener('click',()=>{dirty=false;rememberEdits();$('#confirm-dialog').close();const action=pendingAction;pendingAction=null;action?.();});
  $('#save-leave').addEventListener('click',()=>{if(saveCard()){ $('#confirm-dialog').close();const action=pendingAction;pendingAction=null;action?.(); }});
  window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue='';}});
  document.addEventListener('keydown',event=>{if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='s'&&activeView==='editor'){event.preventDefault();saveCard();}});
  loadCards();renderGallery();renderSaved();
  try {
    const recovery=JSON.parse(localStorage.getItem(RECOVERY_KEY)||'null');
    if(recovery && typeof recovery.baseline==='string' && validCard({...recovery.card,id:recovery.card?.id||'recovery',updatedAt:recovery.card?.updatedAt||new Date().toISOString()})){
      current={...recovery.card};baseline=recovery.baseline;dirty=snapshot(current)!==baseline;populateForm();setView('editor');notify('Your unfinished words are right where you left them.');
    }
  } catch(error){ /* Invalid recovery data never prevents opening the studio. */ }
})();
