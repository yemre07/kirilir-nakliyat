import { Game } from './core/Game.js';
import { UI } from './ui/Menu.js';

const load = document.getElementById('load'), bar = load.querySelector('i'), msg = load.querySelector('p');
const fail = (e) => { console.error(e); load.hidden = false; load.querySelector('.load-box').innerHTML = `<div class="logo"><span>KOLİ</span><span>AÇILMADI</span></div><p>${location.protocol === 'file:' ? 'Oyun dosyaya çift tıklayarak açılamaz. Klasördeki <b>baslat.bat</b> dosyasını çalıştır.' : 'Oyun başlatılamadı. Tarayıcını güncelle ve donanım hızlandırmanın açık olduğundan emin ol.'}</p><pre></pre>`; load.querySelector('pre').textContent = e?.message || e; };
try {
  const game = new Game(document.getElementById('c')); game.ui = new UI(game);
  await game.init((k, t) => { bar.style.width = k * 100 + '%'; msg.textContent = t; });
  game.ui.ready(); game.toMenu(); if (game.ui.invite) game.ui.show('mp', true); game.tick(1 / 60); game.start(); bar.style.width = '100%'; load.classList.add('out'); setTimeout(() => load.remove(), 700);
  for (const ev of ['pointerdown', 'pointerup', 'keydown']) addEventListener(ev, () => game.audio.unlock());
  window.KN = game; // geliştirici konsolu ve otomatik testler için
} catch (e) { fail(e); }
