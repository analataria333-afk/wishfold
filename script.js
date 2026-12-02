// The designs and their default words. Keeping everything in this file for now.
var designs = [
  { name: 'Birthday bloom', occasion: 'Birthday', greeting: 'Happy birthday!', paper: '#f9e4d8', ink: '#a34037', accent: '#df8c72' },
  { name: 'Golden moments', occasion: 'Congratulations', greeting: 'Look at you go!', paper: '#eff0d9', ink: '#526335', accent: '#d4a746' },
  { name: 'A little gratitude', occasion: 'Thank you', greeting: 'Thank you, truly.', paper: '#eee4f1', ink: '#73557e', accent: '#b79bc2' },
  { name: 'Better together', occasion: 'Wedding', greeting: 'A lifetime of love.', paper: '#f6eee1', ink: '#486175', accent: '#b6a078' },
  { name: 'All my love', occasion: 'Love', greeting: 'You mean the world.', paper: '#f5dfdc', ink: '#a34750', accent: '#cd7b83' },
  { name: 'Just a little hello', occasion: 'Just because', greeting: 'Thinking of you.', paper: '#e4eeea', ink: '#3f6c62', accent: '#8da98b' }
];
var savedCards = [];
var storageKey = 'wishfold-cards';
var selectedDesign = 0;
var cardId = null;
var currentView = 'studio';
var savedVersion = '';
var changed = false;
var nextAction = null;
var toastTimer;

var form = document.getElementById('card-form');
var occasion = document.getElementById('occasion');
var recipient = document.getElementById('recipient');
var greeting = document.getElementById('greeting');
var message = document.getElementById('message');
var sender = document.getElementById('sender');
var preview = document.getElementById('preview-canvas');
var statusText = document.getElementById('save-status');
var dialog = document.getElementById('confirm-dialog');

function toast(text, error) {
  var box = document.getElementById('toast');
  clearTimeout(toastTimer);
  box.textContent = text;
  box.dataset.type = error ? 'error' : 'success';
  box.hidden = false;
  toastTimer = setTimeout(function () { box.hidden = true; }, 4000);
}

function getCard() {
  return {
    design: selectedDesign,
    occasion: occasion.value,
    recipient: recipient.value,
    greeting: greeting.value,
    message: message.value,
    sender: sender.value
  };
}

// Split words that are too wide too, so a long name won't go off the card.
function wrapWords(ctx, text, width) {
  var paragraphs = text.replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').split('\n');
  var lines = [];
  for (var p = 0; p < paragraphs.length; p++) {
    var words = paragraphs[p].split(/\s+/);
    var line = '';
    for (var w = 0; w < words.length; w++) {
      var word = words[w];
      if (ctx.measureText(line + ' ' + word).width > width && line) {
        lines.push(line);
        line = '';
      }
      var letters = Array.from(word);
      for (var c = 0; c < letters.length; c++) {
        if (ctx.measureText(line + letters[c]).width > width && line) {
          lines.push(line);
          line = '';
        }
        line += letters[c];
      }
      if (w < words.length - 1 && line) line += ' ';
    }
    lines.push(line.trim());
  }
  return lines;
}

function cardText(ctx, text, top, height, size, font) {
  var lines;
  // Try smaller text until all the words fit in this part of the card.
  do {
    ctx.font = size + 'px ' + font;
    lines = wrapWords(ctx, text, 460);
    if (lines.length * size * 1.35 <= height) break;
    size = size > 1 ? size - 1 : size / 2;
  } while (size > 0);
  var y = top + (height - lines.length * size * 1.35) / 2;
  ctx.textBaseline = 'top';
  for (var i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], 300, y + i * size * 1.35);
  }
}

function drawCard(canvas, card) {
  var d = designs[card.design];
  var ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(canvas.width / 600, canvas.height / 750);
  ctx.fillStyle = d.paper;
  ctx.fillRect(0, 0, 600, 750);
  ctx.strokeStyle = d.accent;
  ctx.lineWidth = 1;
  ctx.strokeRect(25, 25, 550, 700);
  ctx.strokeRect(32, 32, 536, 686);
  ctx.fillStyle = d.accent;
  ctx.strokeStyle = d.ink;
  ctx.lineWidth = 2;

  // Different little drawings for each design.
  if (card.design == 0 || card.design == 2) {
    for (var f = 0; f < 3; f++) {
      var x = 225 + f * 75;
      var y = f == 1 ? 108 : 140;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 20, 185, 300, 205);
      ctx.stroke();
      for (var petal = 0; petal < 8; petal++) {
        var angle = petal * Math.PI / 4;
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(angle) * 20, y + Math.sin(angle) * 20, 15, 9, angle, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = d.ink;
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = d.accent;
    }
  } else if (card.design == 1) {
    for (var ray = 0; ray < 16; ray++) {
      var a = ray * Math.PI / 8;
      ctx.beginPath();
      ctx.moveTo(300 + Math.cos(a) * 50, 137 + Math.sin(a) * 50);
      ctx.lineTo(300 + Math.cos(a) * 75, 137 + Math.sin(a) * 75);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(300, 137, 36, 0, Math.PI * 2);
    ctx.fill();
  } else if (card.design == 3) {
    ctx.beginPath();
    ctx.arc(300, 142, 76, Math.PI, 0);
    ctx.lineTo(376, 205);
    ctx.moveTo(224, 142);
    ctx.lineTo(224, 205);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(282, 151, 27, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(318, 151, 27, 0, Math.PI * 2);
    ctx.stroke();
  } else if (card.design == 4) {
    ctx.beginPath();
    ctx.moveTo(300, 195);
    ctx.bezierCurveTo(168, 110, 265, 45, 300, 108);
    ctx.bezierCurveTo(335, 45, 432, 110, 300, 195);
    ctx.fill();
  } else {
    for (var stem = 0; stem < 3; stem++) {
      var endX = 235 + stem * 65;
      ctx.beginPath();
      ctx.moveTo(300, 206);
      ctx.quadraticCurveTo(endX, 140, endX, 75 + stem * 15);
      ctx.stroke();
      for (var leaf = 0; leaf < 4; leaf++) {
        ctx.beginPath();
        ctx.ellipse(endX + (leaf % 2 ? 12 : -12), 105 + leaf * 20, 19, 8, leaf % 2 ? -0.7 : 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  ctx.fillStyle = d.ink;
  ctx.textAlign = 'center';
  cardText(ctx, card.recipient.trim() ? 'To ' + card.recipient.trim() : 'To someone special', 222, 48, 18, 'Georgia');
  cardText(ctx, card.greeting.trim() || d.greeting, 281, 105, 45, 'Georgia');
  cardText(ctx, card.message.trim(), 408, 208, 23, 'Georgia');
  cardText(ctx, card.sender.trim() ? 'With love, ' + card.sender.trim() : 'With love, you', 645, 45, 19, 'Georgia');
  ctx.restore();
}

function showDesigns(filter) {
  var grid = document.getElementById('design-grid');
  grid.innerHTML = '';
  for (var i = 0; i < designs.length; i++) {
    if (filter != 'All occasions' && filter != designs[i].occasion) continue;
    var tile = document.createElement('article');
    tile.className = 'design-tile';
    // These words come from the design list, not from the form.
    tile.innerHTML = '<button type="button" class="design-select"><div class="art-frame"><canvas class="card-art" width="360" height="450" aria-hidden="true"></canvas></div><div class="design-meta"><div class="design-title-row"><h3>' + designs[i].name + '</h3><span class="design-arrow" aria-hidden="true">↗</span></div><p class="design-occasion">' + designs[i].occasion + '</p></div></button>';
    var button = tile.querySelector('button');
    button.dataset.design = i;
    button.setAttribute('aria-label', 'Personalize ' + designs[i].name);
    button.onclick = function () {
      var number = Number(this.dataset.design);
      askToLeave(function () { openEditor(number); });
    };
    drawCard(tile.querySelector('canvas'), { design: i, recipient: '', greeting: '', message: '', sender: '' });
    grid.appendChild(tile);
  }
}

function updateEditor() {
  var card = getCard();
  changed = JSON.stringify(card) != savedVersion;
  statusText.textContent = changed ? 'Unsaved changes' : (cardId ? 'Draft saved' : 'New card');
  statusText.classList.toggle('unsaved', changed);
  document.getElementById('message-count').textContent = message.value.length + ' / 650';
  document.getElementById('chosen-design').textContent = designs[selectedDesign].name;
  var choices = document.querySelectorAll('.design-option');
  for (var i = 0; i < choices.length; i++) choices[i].setAttribute('aria-pressed', i == selectedDesign ? 'true' : 'false');
  preview.setAttribute('aria-label', (greeting.value || designs[selectedDesign].greeting) + (recipient.value ? ' — for ' + recipient.value : '') + (message.value ? '. ' + message.value : '') + (sender.value ? '. From ' + sender.value : ''));
  drawCard(preview, card);
}

function chooseDesign(number) {
  var oldGreeting = designs[selectedDesign].greeting;
  selectedDesign = number;
  occasion.value = designs[number].occasion;
  if (!greeting.value.trim() || greeting.value == oldGreeting) greeting.value = designs[number].greeting;
  updateEditor();
}

function showView(view, focus) {
  currentView = view;
  document.getElementById('studio-view').hidden = view != 'studio';
  document.getElementById('saved-view').hidden = view != 'saved';
  document.getElementById('editor-view').hidden = view != 'editor';
  var links = document.querySelectorAll('.side-nav a');
  for (var i = 0; i < links.length; i++) {
    if (links[i].hash == '#' + view) links[i].setAttribute('aria-current', 'page');
    else links[i].removeAttribute('aria-current');
  }
  if (location.hash != '#' + view) history.pushState(null, '', '#' + view);
  if (focus) {
    document.getElementById(view + '-title').focus();
    window.scrollTo(0, 0);
  }
}

function clearErrors() {
  var fields = [recipient, greeting, sender];
  for (var i = 0; i < fields.length; i++) {
    fields[i].removeAttribute('aria-invalid');
    document.getElementById(fields[i].id + '-error').hidden = true;
  }
}

function openEditor(number, saved) {
  selectedDesign = saved ? saved.design : number;
  cardId = saved ? saved.id : null;
  occasion.value = designs[selectedDesign].occasion;
  recipient.value = saved ? saved.recipient : '';
  greeting.value = saved ? saved.greeting : designs[selectedDesign].greeting;
  message.value = saved ? saved.message : '';
  sender.value = saved ? saved.sender : '';
  clearErrors();
  savedVersion = JSON.stringify(getCard());
  updateEditor();
  showView('editor', true);
}

function askToLeave(action) {
  if (currentView == 'editor' && changed) {
    nextAction = action;
    dialog.showModal();
    document.getElementById('keep-editing').focus();
  } else {
    action();
  }
}

function leaveEditor() {
  var action = nextAction;
  nextAction = null;
  dialog.close();
  var oldCard = JSON.parse(savedVersion);
  selectedDesign = oldCard.design;
  occasion.value = oldCard.occasion;
  recipient.value = oldCard.recipient;
  greeting.value = oldCard.greeting;
  message.value = oldCard.message;
  sender.value = oldCard.sender;
  clearErrors();
  updateEditor();
  if (action) action();
}

function saveCard() {
  var card = getCard();
  card.id = cardId || Date.now().toString() + '-' + Math.random().toString(16).slice(2, 7);
  card.savedAt = new Date().toISOString();
  var newList = savedCards.slice();
  var found = false;
  for (var i = 0; i < newList.length; i++) {
    if (newList[i].id == card.id) {
      newList[i] = card;
      found = true;
      break;
    }
  }
  if (!found) newList.unshift(card);
  try {
    localStorage.setItem(storageKey, JSON.stringify(newList));
  } catch (error) {
    toast('Could not save this draft. Browser storage may be full or unavailable.', true);
    return false;
  }
  savedCards = newList;
  cardId = card.id;
  savedVersion = JSON.stringify(getCard());
  updateEditor();
  showSavedCards();
  toast('Your draft is saved.');
  return true;
}

function savedList(box, limit) {
  box.innerHTML = '';
  if (savedCards.length == 0) {
    box.innerHTML = '<div class="empty-state"><div class="empty-illustration" aria-hidden="true"><span>♡</span></div><div class="empty-copy"><h3>Your first little gesture starts here.</h3><p>Make a card and save a draft. Your words will be waiting here.</p></div><button type="button" class="button secondary">Create a card</button></div>';
    box.querySelector('button').onclick = function () { askToLeave(function () { openEditor(0); }); };
    return;
  }
  var grid = document.createElement('div');
  grid.className = 'saved-grid';
  for (var i = 0; i < savedCards.length && i < limit; i++) {
    var card = savedCards[i];
    var item = document.createElement('article');
    item.className = 'saved-card';
    item.innerHTML = '<button type="button" class="saved-art"><canvas width="240" height="300" aria-hidden="true"></canvas></button><div class="saved-meta"><h3></h3><p></p><span class="saved-date"></span><button type="button" class="text-button">Edit card ↗</button></div>';
    item.querySelector('h3').textContent = card.recipient.trim() ? 'For ' + card.recipient : 'An unfinished little thought';
    item.querySelector('p').textContent = card.greeting || designs[card.design].occasion;
    item.querySelector('.saved-date').textContent = 'Saved ' + new Date(card.savedAt).toLocaleDateString();
    var buttons = item.querySelectorAll('button');
    for (var b = 0; b < buttons.length; b++) {
      buttons[b].dataset.card = i;
      buttons[b].onclick = function () {
        var saved = savedCards[Number(this.dataset.card)];
        askToLeave(function () { openEditor(saved.design, saved); });
      };
    }
    buttons[0].setAttribute('aria-label', 'Edit ' + (card.recipient.trim() ? 'card for ' + card.recipient : 'unfinished card'));
    drawCard(item.querySelector('canvas'), card);
    grid.appendChild(item);
  }
  box.appendChild(grid);
}

function showSavedCards() {
  document.getElementById('saved-count').textContent = savedCards.length;
  document.getElementById('view-all-link').hidden = savedCards.length == 0;
  savedList(document.getElementById('home-saved'), 3);
  savedList(document.getElementById('all-saved'), savedCards.length);
}

// Build the filters, occasion menu, and small design buttons.
var allOccasions = ['All occasions'];
for (var i = 0; i < designs.length; i++) {
  allOccasions.push(designs[i].occasion);
  var option = document.createElement('option');
  option.textContent = designs[i].occasion;
  occasion.appendChild(option);
  var choice = document.createElement('button');
  choice.type = 'button';
  choice.className = 'design-option';
  choice.dataset.design = i;
  choice.setAttribute('aria-label', designs[i].name);
  choice.innerHTML = '<span class="design-swatch" style="--swatch: ' + designs[i].paper + '; color: ' + designs[i].ink + '" aria-hidden="true">' + ['✿', '☀', '✿', '◇', '♡', '❧'][i] + '</span>';
  choice.onclick = function () { chooseDesign(Number(this.dataset.design)); };
  document.getElementById('design-picker').appendChild(choice);
}
for (var i = 0; i < allOccasions.length; i++) {
  var chip = document.createElement('button');
  chip.type = 'button';
  chip.className = 'filter-chip';
  chip.textContent = allOccasions[i];
  chip.setAttribute('aria-pressed', i == 0 ? 'true' : 'false');
  chip.onclick = function () {
    var chips = document.querySelectorAll('.filter-chip');
    for (var j = 0; j < chips.length; j++) chips[j].setAttribute('aria-pressed', 'false');
    this.setAttribute('aria-pressed', 'true');
    showDesigns(this.textContent);
  };
  document.querySelector('.filter-bar').appendChild(chip);
}

occasion.onchange = function () {
  for (var i = 0; i < designs.length; i++) {
    if (designs[i].occasion == occasion.value) { chooseDesign(i); break; }
  }
};
form.onsubmit = function (event) { event.preventDefault(); };
form.oninput = function (event) {
  var error = document.getElementById(event.target.id + '-error');
  if (error && event.target.value.trim()) {
    error.hidden = true;
    event.target.removeAttribute('aria-invalid');
  }
  updateEditor();
};

var createButtons = document.querySelectorAll('[data-create]');
for (var i = 0; i < createButtons.length; i++) {
  createButtons[i].onclick = function () { askToLeave(function () { openEditor(0); }); };
}
var navLinks = document.querySelectorAll('a[href="#studio"], a[href="#saved"]');
for (var i = 0; i < navLinks.length; i++) {
  navLinks[i].onclick = function (event) {
    event.preventDefault();
    var view = this.hash.slice(1);
    askToLeave(function () { showView(view, true); });
  };
}
document.getElementById('back-button').onclick = function () { askToLeave(function () { showView('studio', true); }); };
document.getElementById('save-button').onclick = saveCard;
document.getElementById('save-leave').onclick = function () { if (saveCard()) leaveEditor(); };
document.getElementById('discard-changes').onclick = leaveEditor;
document.getElementById('keep-editing').onclick = function () { nextAction = null; dialog.close(); };
dialog.oncancel = function () { nextAction = null; };

document.getElementById('download-button').onclick = function () {
  clearErrors();
  var required = [recipient, greeting, sender];
  var firstMissing = null;
  for (var i = 0; i < required.length; i++) {
    if (!required[i].value.trim()) {
      var error = document.getElementById(required[i].id + '-error');
      error.textContent = ['Who is this card for?', 'Add a greeting for your card.', 'Add your name before downloading.'][i];
      error.hidden = false;
      required[i].setAttribute('aria-invalid', 'true');
      if (!firstMissing) firstMissing = required[i];
    }
  }
  if (firstMissing) { firstMissing.focus(); return; }
  drawCard(preview, getCard());
  preview.toBlob(function (blob) {
    if (!blob) { toast('Could not make the PNG. Please try again.', true); return; }
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = 'wishfold-' + (recipient.value.trim().replace(/[^a-z0-9_-]/gi, '-').slice(0, 60) || 'card') + '.png';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
    toast('Your card is ready to keep.');
  }, 'image/png');
};

document.addEventListener('keydown', function (event) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() == 's' && currentView == 'editor') {
    event.preventDefault();
    if (!dialog.open) saveCard();
  }
});
window.addEventListener('beforeunload', function (event) {
  if (currentView == 'editor' && changed) { event.preventDefault(); event.returnValue = ''; }
});
window.addEventListener('hashchange', function () {
  if (location.hash == '#main-content') return;
  var target = location.hash.slice(1);
  if (target != 'studio' && target != 'saved' && target != 'editor') target = 'studio';
  if (target == currentView) return;
  // Put the editor address back while the person decides what to do.
  if (currentView == 'editor' && changed) history.replaceState(null, '', '#editor');
  askToLeave(function () {
    if (target == 'editor' && savedVersion) showView('editor', true);
    else if (target == 'editor') openEditor(0);
    else showView(target, true);
  });
});

try {
  var stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
  if (!Array.isArray(stored)) throw new Error('Invalid cards');
  for (var i = 0; i < stored.length; i++) {
    var card = stored[i];
    if (!card || !Number.isInteger(card.design) || !designs[card.design]) continue;
    if (typeof card.id != 'string' || typeof card.recipient != 'string' || typeof card.greeting != 'string' || typeof card.message != 'string' || typeof card.sender != 'string' || !Number.isFinite(Date.parse(card.savedAt))) continue;
    savedCards.push(card);
  }
} catch (error) {
  toast('Saved cards could not be loaded. Browser storage may be unavailable.', true);
}
showDesigns('All occasions');
showSavedCards();
if (location.hash == '#editor') openEditor(0);
else showView(location.hash == '#saved' ? 'saved' : 'studio', false);
