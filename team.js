'use strict';
// 선수 명단, 능력치, 포메이션, 경기 기본 설정. 고른 값은 이 기기에 저장한다.
const Team = (() => {
  const STATS = ['spd', 'sta', 'str', 'bal', 'dri', 'pas', 'fin', 'sho', 'hea', 'mar', 'tac', 'gk'];
  const LABEL = {spd:'속도', sta:'체력', str:'몸싸움', bal:'밸런스', dri:'드리블', pas:'패스',
    fin:'골결정력', sho:'슛파워', hea:'헤딩', mar:'대인수비', tac:'태클', gk:'선방'};
  const POS_NAME = {GK:'골키퍼', DF:'수비수', MF:'미드필더', FW:'공격수'};
  // 포지션마다 중요하게 보는 능력치. 선수 카드에서 위에 강조해 보여주고, 종합 점수도 이것으로 낸다.
  const KEY_STATS = {GK:['gk', 'pas', 'bal'], DF:['mar', 'tac', 'str', 'hea'], MF:['pas', 'dri', 'bal', 'sta'], FW:['fin', 'sho', 'hea', 'spd']};

  //        등번호 포지션 유형            속 체 몸 밸 드 패 결 슛 헤 대 태 선
  const RAW = [
    [ 1, 'GK', '수문장',          55, 75, 78, 74, 50, 62, 30, 60, 60, 40, 40, 86],
    [21, 'GK', '빌드업 키퍼',      62, 75, 66, 78, 64, 80, 30, 62, 55, 40, 40, 77],
    [ 4, 'DF', '파이터 센터백',    62, 74, 90, 76, 52, 60, 38, 66, 88, 82, 82, 20],
    [ 5, 'DF', '지능형 센터백',    66, 74, 76, 82, 62, 74, 40, 62, 76, 90, 80, 20],
    [23, 'DF', '발 빠른 센터백',   86, 76, 72, 70, 60, 62, 40, 60, 70, 76, 78, 20],
    [ 2, 'DF', '오버래핑 풀백',    88, 90, 62, 70, 76, 74, 52, 66, 54, 66, 70, 20],
    [ 3, 'DF', '수비형 풀백',      74, 82, 74, 74, 62, 68, 40, 62, 66, 80, 86, 20],
    [12, 'DF', '멀티 수비수',      73, 80, 73, 73, 66, 70, 48, 66, 70, 74, 74, 20],
    [10, 'MF', '플레이메이커',     70, 62, 56, 86, 88, 92, 70, 72, 48, 46, 46, 20],
    [ 8, 'MF', '박스 투 박스',     76, 95, 76, 74, 72, 76, 64, 72, 68, 70, 72, 20],
    [ 6, 'MF', '진공청소기',       70, 88, 84, 78, 60, 68, 46, 64, 72, 84, 90, 20],
    [ 7, 'MF', '드리블 윙어',      90, 72, 52, 78, 90, 74, 68, 68, 44, 42, 44, 20],
    [14, 'MF', '조율사',           66, 80, 66, 90, 80, 84, 56, 68, 58, 66, 66, 20],
    [16, 'MF', '중거리 슈터',      70, 76, 74, 72, 72, 76, 74, 91, 62, 54, 58, 20],
    [11, 'FW', '스피드 드리블러',  94, 70, 52, 68, 89, 70, 76, 72, 48, 30, 32, 20],
    [ 9, 'FW', '타깃맨',           60, 72, 92, 82, 62, 66, 78, 84, 93, 40, 40, 20],
    [19, 'FW', '골 사냥꾼',        80, 68, 66, 74, 76, 64, 93, 80, 72, 30, 32, 20],
    [17, 'FW', '압박형 공격수',    80, 93, 76, 72, 68, 68, 72, 76, 68, 56, 62, 20],
  ];
  const NAMES = [
    ['한도윤', '서이안', '강태산', '윤지후', '백승우', '차민재', '오건호', '문시우', '류하람', '정우진', '마동현', '신바람', '임서준', '장대포', '이번개', '구본탑', '최날카', '홍끈기'],
    ['노철벽', '배준영', '곽두식', '남현우', '채빠른', '유질주', '석우람', '표성실', '진하늘', '봉만능', '탁수호', '연바다', '제갈민', '변대찬', '여울림', '황소율', '명중한', '지치로'],
  ];
  const SQUADS = NAMES.map(names => RAW.map(([num, pos, type, ...values], id) =>
    ({id, num, pos, type, name:names[id], st:Object.fromEntries(STATS.map((k, i) => [k, values[i]]))})));

  const overall = p => Math.round(KEY_STATS[p.pos].reduce((sum, k) => sum + p.st[k], 0) / KEY_STATS[p.pos].length);

  // [자기 골라인에서의 거리, 세로 위치(0 위 ~ 68 아래)]. 골키퍼를 뺀 10명.
  const FORMATIONS = {
    '4-4-2':   [[24,10],[21,25],[21,43],[24,58], [48,10],[44,26],[44,42],[48,58], [66,27],[66,41]],
    '4-3-3':   [[24,10],[21,25],[21,43],[24,58], [46,19],[40,34],[46,49], [64,11],[68,34],[64,57]],
    '4-2-3-1': [[24,10],[21,25],[21,43],[24,58], [39,26],[39,42], [55,11],[54,34],[55,57], [68,34]],
    '4-2-2-2': [[24,10],[21,25],[21,43],[24,58], [39,26],[39,42], [55,17],[55,51], [68,27],[68,41]],
    '4-3-2-1': [[24,10],[21,25],[21,43],[24,58], [42,17],[40,34],[42,51], [56,24],[56,44], [69,34]],
    '3-5-2':   [[22,19],[20,34],[22,49], [46,7],[42,23],[52,34],[42,45],[46,61], [67,27],[67,41]],
    '5-3-2':   [[28,7],[21,20],[19,34],[21,48],[28,61], [46,19],[42,34],[46,49], [67,27],[67,41]],
  };
  const KEEPER_SPOT = [3, 34];
  const roleOf = x => x < 32 ? 'DF' : x < 60 ? 'MF' : 'FW';

  // 포메이션에 맞춰 11명을 고른다. 지금 뛰는 선수를 우선하고, 자리가 맞는 선수를 먼저 놓는다.
  function lineupFor(name, current = null) {
    const spots = FORMATIONS[name] || FORMATIONS['4-4-2'], squad = SQUADS[0];
    const playing = new Set(current ? current.ids : []);
    const used = new Set();
    const keeper = current ? current.ids[0] : 0;
    used.add(keeper);
    const picks = spots.map(([x]) => {
      const role = roleOf(x);
      const best = squad.filter(p => p.pos !== 'GK' && !used.has(p.id))
        .sort((a, b) => (b.pos === role) - (a.pos === role) || playing.has(b.id) - playing.has(a.id) || overall(b) - overall(a))[0];
      used.add(best.id);
      return best.id;
    });
    // 같은 줄에서는 빠른 선수를 측면에 세운다.
    for (const role of ['DF', 'MF', 'FW']) {
      const slots = spots.map((s, i) => i).filter(i => roleOf(spots[i][0]) === role)
        .sort((a, b) => Math.abs(spots[b][1] - 34) - Math.abs(spots[a][1] - 34));
      const ids = slots.map(i => picks[i]).sort((a, b) => squad[b].st.spd - squad[a].st.spd);
      slots.forEach((i, k) => { picks[i] = ids[k]; });
    }
    return {f:FORMATIONS[name] ? name : '4-4-2', ids:[keeper, ...picks], pos:[KEEPER_SPOT.slice(), ...spots.map(s => s.slice())]};
  }

  // 저장해 둔 값이나 친구가 보낸 값을 안전한 형태로 바꾼다. 이상하면 null.
  function clean(l) {
    if (!l || !Array.isArray(l.ids) || !Array.isArray(l.pos) || l.ids.length !== 11 || l.pos.length !== 11) return null;
    const squad = SQUADS[0];
    if (!l.ids.every(i => Number.isInteger(i) && squad[i]) || new Set(l.ids).size !== 11) return null;
    if (squad[l.ids[0]].pos !== 'GK' || l.ids.slice(1).some(i => squad[i].pos === 'GK')) return null;
    if (!l.pos.every(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]))) return null;
    const pos = l.pos.map(([x, y], i) => i === 0 ? KEEPER_SPOT.slice()
      : [Math.round(Math.max(12, Math.min(76, x))), Math.round(Math.max(4, Math.min(64, y)))]);
    return {f:FORMATIONS[l.f] ? l.f : '4-4-2', ids:l.ids.slice(), pos};
  }

  const OPTIONS = {
    len:{label:'경기 시간', values:[[120, '2분'], [180, '3분'], [300, '5분']]},
    extra:{label:'무승부일 때', values:[['time', '연장 30분'], ['golden', '골든골'], ['none', '그대로 끝']]},
    level:{label:'AI 실력', values:[[0, '쉬움'], [1, '보통'], [2, '어려움']]},
  };
  const DEFAULTS = {len:180, extra:'time', level:1};
  function cleanSettings(s) {
    const out = {};
    for (const k in OPTIONS) out[k] = s && OPTIONS[k].values.some(v => v[0] === s[k]) ? s[k] : DEFAULTS[k];
    return out;
  }

  const KEY = 'mini-soccer-team-v1';
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (err) { saved = null; }
  let mine = clean(saved && saved.lineup) || lineupFor('4-4-2');
  let settings = cleanSettings(saved && saved.settings);
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({lineup:mine, settings})); } catch (err) { /* 저장을 못 해도 경기는 된다. */ }
  }

  const randomLineup = () => { const names = Object.keys(FORMATIONS); return lineupFor(names[Math.floor(Math.random() * names.length)]); };

  return {STATS, LABEL, POS_NAME, KEY_STATS, FORMATIONS, OPTIONS, SQUADS, overall, roleOf, lineupFor, clean, cleanSettings, randomLineup,
    mine:() => mine, setMine:l => { mine = clean(l) || mine; save(); },
    settings:() => settings, setSettings:s => { settings = cleanSettings(s); save(); }};
})();
