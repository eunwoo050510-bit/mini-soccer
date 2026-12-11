'use strict';
// 라커룸(경기 전 대기실): 포메이션, 선수 위치, 선수 카드와 교체, 경기 설정.
const Locker = (() => {
  const $ = id => document.getElementById(id);
  const root = $('locker'), board = $('board'), body = $('lockerBody'), tabs = $('lockerTabs'),
    go = $('bGo'), back = $('bLockerBack'), info = $('lockerInfo');
  let opts = null, tab = 'form', picked = 1, timer = 0, shownPeer = '';
  const online = () => opts && opts.mode !== 'ai';
  // 방장(파랑)은 오른쪽으로, 친구(빨강)는 왼쪽으로 공격한다. 그림도 경기 화면과 같은 방향으로 보여준다.
  const flip = () => opts && opts.mode === 'guest';
  const squad = () => Team.SQUADS[flip() ? 1 : 0];

  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  // 포메이션 좌표(골라인에서 0~80m)를 그림의 퍼센트 위치로 바꾼다.
  const toBoard = ([x, y]) => { const px = x / 82 * 100; return [flip() ? 100 - px : px, y / 68 * 100]; };
  const fromBoard = (left, top) => [(flip() ? 100 - left : left) / 100 * 82, top / 100 * 68];

  function drawBoard() {
    const lineup = Team.mine();
    board.querySelectorAll('.token').forEach(t => t.remove());
    board.classList.toggle('red', !!flip());
    lineup.ids.forEach((id, slot) => {
      const p = squad()[id], [left, top] = toBoard(lineup.pos[slot]);
      const t = el('div', 'token ' + p.pos + (slot === picked ? ' on' : ''));
      t.style.left = left + '%'; t.style.top = top + '%';
      t.append(el('b', '', p.num), el('span', '', p.name));
      drag(t, slot);
      board.appendChild(t);
    });
  }

  // 끌면 위치를 옮기고, 다른 선수 위에 놓으면 서로 자리를 바꾼다. 살짝 누르면 선수 카드.
  function drag(t, slot) {
    let start = null, moved = false;
    t.addEventListener('pointerdown', e => {
      e.preventDefault();
      start = {x:e.clientX, y:e.clientY}; moved = false;
      try { t.setPointerCapture(e.pointerId); } catch (err) {}
    });
    const place = e => {
      const r = board.getBoundingClientRect();
      return [Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100)), Math.max(0, Math.min(100, (e.clientY - r.top) / r.height * 100))];
    };
    t.addEventListener('pointermove', e => {
      if (!start) return;
      if (!moved && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 8) return;
      moved = true;
      if (slot === 0) return;                                  // 골키퍼는 골문 앞에 고정
      const [left, top] = place(e);
      t.style.left = left + '%'; t.style.top = top + '%';
    });
    const end = e => {
      if (!start) return;
      start = null;
      if (moved && slot > 0 && e.type === 'pointerup') {
        const lineup = JSON.parse(JSON.stringify(Team.mine()));
        const [left, top] = place(e);
        const other = lineup.pos.findIndex((q, i) => {
          if (i === 0 || i === slot) return false;
          const [l, tp] = toBoard(q);
          return Math.hypot((l - left) * 1.4, tp - top) < 9;
        });
        if (other > 0) [lineup.ids[slot], lineup.ids[other]] = [lineup.ids[other], lineup.ids[slot]];
        else lineup.pos[slot] = fromBoard(left, top);
        Team.setMine(lineup);
        picked = other > 0 ? other : slot;
        changed();
      } else { picked = slot; tab = 'player'; }
      render();
    };
    t.addEventListener('pointerup', end);
    t.addEventListener('pointercancel', end);
  }

  function formationTab() {
    const grid = el('div', 'choices');
    for (const name in Team.FORMATIONS) {
      const b = el('button', name === Team.mine().f ? 'on' : '', name);
      b.addEventListener('click', () => { Team.setMine(Team.lineupFor(name, Team.mine())); changed(); render(); });
      grid.appendChild(b);
    }
    body.append(grid, el('p', 'hint', '선수를 끌면 위치가 바뀌고, 다른 선수 위에 놓으면 서로 자리를 바꿔요. 선수를 누르면 능력치가 보여요.'));
  }

  function statRow(k, v, strong) {
    const row = el('div', 'stat' + (strong ? ' key' : ''));
    const bar = el('i'), fill = el('u');
    fill.style.width = v + '%';
    fill.className = v >= 85 ? 'great' : v >= 72 ? 'good' : v >= 58 ? 'mid' : 'low';
    bar.appendChild(fill);
    row.append(el('span', '', Team.LABEL[k]), bar, el('em', '', v));
    return row;
  }

  function playerTab() {
    const lineup = Team.mine(), p = squad()[lineup.ids[picked]];
    const head = el('div', 'cardHead');
    head.append(el('b', p.pos, p.num), el('strong', '', p.name), el('small', '', `${Team.POS_NAME[p.pos]} · ${p.type}`), el('span', 'ovr', Team.overall(p)));
    body.appendChild(head);
    const keys = Team.KEY_STATS[p.pos];
    const others = Team.STATS.filter(k => !keys.includes(k) && (k !== 'gk' || p.pos === 'GK'));
    const stats = el('div', 'stats');
    for (const k of keys) stats.appendChild(statRow(k, p.st[k], true));
    for (const k of others) stats.appendChild(statRow(k, p.st[k], false));
    body.appendChild(stats);
    body.appendChild(el('p', 'hint', '교체 선수 (누르면 이 선수와 바꿔요)'));
    const bench = el('div', 'bench');
    const spare = squad().filter(q => !lineup.ids.includes(q.id) && (q.pos === 'GK') === (picked === 0))
      .sort((a, b) => (b.pos === p.pos) - (a.pos === p.pos));
    for (const q of spare) {
      const b = el('button', q.pos);
      b.append(el('b', '', `${q.num} ${q.name}`), el('small', '', `${q.type} · ${Team.overall(q)}`));
      b.addEventListener('click', () => {
        const next = JSON.parse(JSON.stringify(Team.mine()));
        next.ids[picked] = q.id;
        Team.setMine(next); changed(); render();
      });
      bench.appendChild(b);
    }
    body.appendChild(bench);
  }

  function settingsTab() {
    const locked = opts.mode === 'guest';
    const peer = online() ? Net.peerState() : null;
    const now = locked && peer && peer.set ? peer.set : Team.settings();
    for (const k in Team.OPTIONS) {
      if (k === 'level' && online()) continue;
      const o = Team.OPTIONS[k], row = el('div', 'option');
      row.appendChild(el('span', '', o.label));
      for (const [value, label] of o.values) {
        const b = el('button', now[k] === value ? 'on' : '', label);
        b.disabled = locked;
        b.addEventListener('click', () => { Team.setSettings({...Team.settings(), [k]:value}); changed(); render(); });
        row.appendChild(b);
      }
      body.appendChild(row);
    }
    if (locked) body.appendChild(el('p', 'hint', '경기 설정은 방장이 정해요.'));
  }

  function footer() {
    if (!online()) { go.textContent = '경기 시작'; go.classList.remove('ready'); info.textContent = 'AI와 경기'; return; }
    const mine = Net.isReady(), peer = Net.peerState();
    go.textContent = mine ? '준비 완료 ✓' : '준비하기';
    go.classList.toggle('ready', mine);
    info.textContent = peer && peer.ready ? '친구: 준비 완료' : '친구: 준비 중';
  }

  function render() {
    if (!opts) return;
    drawBoard();
    for (const b of tabs.children) b.classList.toggle('on', b.dataset.tab === tab);
    body.textContent = '';
    if (tab === 'form') formationTab(); else if (tab === 'player') playerTab(); else settingsTab();
    footer();
  }
  // 친구와 할 때 팀을 바꾸면 준비를 다시 눌러야 한다.
  function changed() { if (online()) Net.setReady(false); }

  function open(options) {
    opts = options;
    picked = Math.min(picked, 10);
    shownPeer = '';
    root.hidden = false;
    clearInterval(timer);
    if (online()) timer = setInterval(() => {
      const key = JSON.stringify([Net.peerState(), Net.isReady()]);
      if (key === shownPeer) return;
      shownPeer = key;
      if (tab === 'set') render(); else footer();
    }, 250);
    render();
  }
  function close() { clearInterval(timer); timer = 0; opts = null; root.hidden = true; }

  for (const b of tabs.children) b.addEventListener('click', () => { tab = b.dataset.tab; render(); });
  go.addEventListener('click', () => {
    if (!opts) return;
    if (online()) { Net.setReady(!Net.isReady()); footer(); }
    if (opts.onStart) opts.onStart();
  });
  back.addEventListener('click', () => { if (opts && opts.onBack) opts.onBack(); });

  return {open, close, isOpen:() => !root.hidden};
})();
