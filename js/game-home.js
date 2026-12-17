/* game-home.js — the Lesson Game 课堂游戏 home screen: hero banner, three game cards and the "Today's Game Progress" panel
 * (lessons done, stars, hearts, reward chest). Plugs into game.js through window.GameUI.home.
 * Rules (decided server-side, see lib/game-service.js):
 *   hearts  — 3 a day, a Meaning Rush Game Over costs one, "+" buys one back for 30 XP, hearts never block play;
 *   chest   — milestones 1/3, 2/3, 3/3 finished game lessons = 10 / 20 / 50 XP, each claimable once a day. */
(function () {
  'use strict';
  const GameUI = window.GameUI;
  const App = window.App;
  if (!GameUI || !App) return;
  const { G, api, esc } = GameUI;

  const T = (en, zh, vi) => (App.lang === 'VI' && vi ? vi : en) + (zh ? ` <span class="zh">${zh}</span>` : '');
  const plain = (en, vi) => (App.lang === 'VI' && vi ? vi : en);

  // ---------------------------------------------------------------- illustrations (pure HTML / SVG, no image files)
  const ART = {
    WORD_MATCH: `<div class="gh-art gh-art-wm" aria-hidden="true">
      <div class="gh-tile gh-t1 zh">苹果</div><div class="gh-tile gh-t2">🍎</div><div class="gh-tile gh-t3">píng guǒ</div>
      <i class="gh-spark gh-s1"></i><i class="gh-spark gh-s2"></i></div>`,
    DIALOGUE_QUEST: `<div class="gh-art gh-art-dq" aria-hidden="true">
      <div class="gh-bubble gh-b1 zh">你好吗？</div><div class="gh-bubble gh-b2 zh">我很好！</div>
      <i class="gh-spark gh-s1"></i><i class="gh-spark gh-s2"></i></div>`,
    MEANING_RUSH: `<div class="gh-art gh-art-mr" aria-hidden="true">
      <svg viewBox="0 0 220 150" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
        <g transform="translate(18 18)">
          <rect x="30" y="-10" width="26" height="12" rx="4" fill="#7C3AED"/><rect x="38" y="-16" width="10" height="8" rx="2" fill="#6D28D9"/>
          <circle cx="43" cy="56" r="44" fill="#fff" stroke="#8B5CF6" stroke-width="8"/>
          <circle cx="43" cy="56" r="34" fill="#F5F3FF"/>
          <path d="M43 56 L58 36" stroke="#F43F8E" stroke-width="5" stroke-linecap="round"/><circle cx="43" cy="56" r="5" fill="#7C3AED"/>
          <path d="M43 28 v6 M43 78 v6 M15 56 h6 M65 56 h6" stroke="#C4B5FD" stroke-width="3" stroke-linecap="round"/>
        </g>
        <g transform="translate(96 30)">
          <rect x="0" y="0" width="112" height="92" rx="12" fill="#fff" stroke="#DDD6FE" stroke-width="3" transform="rotate(4)"/>
          <g transform="rotate(4)"><circle cx="20" cy="22" r="9" fill="#22C55E"/><path d="M15 22 l4 4 l7 -8" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
            <rect x="38" y="17" width="58" height="8" rx="4" fill="#C4B5FD"/>
            <circle cx="20" cy="48" r="8" fill="none" stroke="#A78BFA" stroke-width="3"/><rect x="38" y="44" width="50" height="8" rx="4" fill="#DDD6FE"/>
            <circle cx="20" cy="72" r="8" fill="none" stroke="#A78BFA" stroke-width="3"/><rect x="38" y="68" width="40" height="8" rx="4" fill="#DDD6FE"/></g>
        </g>
      </svg></div>`,
  };
  const GAME_ICON = { WORD_MATCH: '🧩', DIALOGUE_QUEST: '🎯', MEANING_RUSH: '⚡' };
  const GAME_TEXT = {
    WORD_MATCH: ['Word Match', '词汇配对', 'Match word, pinyin, and meaning.', 'Ghép chữ, pinyin và nghĩa.', 'Ghép từ'],
    DIALOGUE_QUEST: ['Dialogue Quest', '对话挑战', 'Build useful everyday sentences.', 'Ghép những câu hội thoại hữu ích.', 'Thử thách hội thoại'],
    MEANING_RUSH: ['Meaning Rush', '释义冲关', 'Choose the correct meaning fast.', 'Chọn nhanh nghĩa đúng.', 'Chạy đua nghĩa'],
  };

  const GAMEPAD = `<svg class="gh-gamepad" viewBox="0 0 64 44" aria-hidden="true"><path d="M14 4h36c7 0 11 5 12 12l2 14c1 7-4 12-10 12-4 0-6-2-9-6H19c-3 4-5 6-9 6C4 42-1 37 0 30l2-14C3 9 7 4 14 4z" fill="#8B5CF6"/><path d="M14 4h36c7 0 11 5 12 12" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/><rect x="14" y="15" width="14" height="5" rx="2.5" fill="#fff"/><rect x="18.5" y="10.5" width="5" height="14" rx="2.5" fill="#fff"/><circle cx="43" cy="14" r="3" fill="#FFC72C"/><circle cx="50" cy="21" r="3" fill="#F43F8E"/><circle cx="43" cy="28" r="3" fill="#34D399"/><circle cx="36" cy="21" r="3" fill="#60A5FA"/></svg>`;
  const BLOSSOM = `<svg class="gh-blossom" viewBox="0 0 220 120" aria-hidden="true"><path d="M-4 18 C40 30 70 22 120 52 S190 70 224 96" fill="none" stroke="#8B5E4B" stroke-width="5" stroke-linecap="round"/><path d="M60 30 C70 6 90 -2 108 2 M120 52 C128 76 150 90 170 88" fill="none" stroke="#8B5E4B" stroke-width="3" stroke-linecap="round"/>${[[20, 24, 9], [44, 30, 8], [76, 28, 10], [100, 8, 9], [112, 44, 10], [148, 64, 9], [170, 88, 8], [60, 6, 6], [128, 80, 7], [190, 84, 7]].map(([x, y, r]) => `<g transform="translate(${x} ${y})" fill="#F9A8D4">${[0, 72, 144, 216, 288].map((a) => `<ellipse rx="${r * 0.55}" ry="${r * 0.8}" cy="${-r * 0.55}" transform="rotate(${a})"/>`).join('')}<circle r="${r * 0.3}" fill="#F43F8E"/></g>`).join('')}</svg>`;
  const CHEST = `<svg class="gh-chest" viewBox="0 0 160 110" aria-hidden="true">
    <g fill="#FFC72C"><path d="M30 6l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z" transform="translate(-8 4) scale(.8)"/><path d="M130 10l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z" transform="translate(4 2) scale(.7)"/></g>
    <ellipse cx="80" cy="100" rx="62" ry="7" fill="#C4B5FD" opacity=".5"/>
    <rect x="22" y="48" width="116" height="48" rx="8" fill="#8B5CF6"/><rect x="22" y="48" width="116" height="48" rx="8" fill="none" stroke="#6D28D9" stroke-width="3"/>
    <path d="M22 54 Q22 20 80 20 Q138 20 138 54 Z" fill="#A78BFA" stroke="#6D28D9" stroke-width="3"/>
    <rect x="22" y="46" width="116" height="9" fill="#FFC72C" stroke="#D99A00" stroke-width="2"/><rect x="40" y="28" width="9" height="68" fill="#FFC72C" opacity=".9"/><rect x="111" y="28" width="9" height="68" fill="#FFC72C" opacity=".9"/>
    <rect x="66" y="52" width="28" height="30" rx="6" fill="#FFC72C" stroke="#D99A00" stroke-width="2.5"/><path d="M80 59l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#fff" opacity=".95"/></svg>`;
  const heartSvg = (on) => `<svg class="gh-heart ${on ? 'on' : ''}" viewBox="0 0 32 30" aria-hidden="true"><path d="M16 28S2 19 2 9.5C2 5 5.4 2 9.4 2c2.8 0 5 1.4 6.6 3.8C17.600 3.400 19.800 2 22.600 2 26.600 2 30 5 30 9.500 30 19 16 28 16 28z" fill="${on ? '#FB7185' : '#E9E3FA'}" stroke="${on ? '#F43F5E' : '#D8CFF5'}" stroke-width="1.5"/></svg>`;
  const starSvg = (on) => `<svg class="gh-star ${on ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3 6.600 7.200.8-5.400 4.900 1.500 7.100L12 17.700 5.700 21.400l1.500-7.100L1.800 9.400 9 8.600z" fill="${on ? '#FFC72C' : '#E9E3FA'}" stroke="${on ? '#E5A800' : '#D8CFF5'}" stroke-width="1"/></svg>`;

  // ---------------------------------------------------------------- the screen
  function html() {
    const ov = G.overview || { games: [], today: { finished: 0, goal: 3, stars: 0, starsMax: 9 } };
    const t = { ...ov.today, finished: Math.min(ov.today.finished, ov.today.goal) };
    const hearts = ov.hearts || { current: 3, max: 3, cost: 30 };
    const chest = ov.chest || { claimableXp: 0, next: null, milestones: [] };
    const canRefill = hearts.current < hearts.max && (ov.xpBalance == null || ov.xpBalance >= hearts.cost);
    const refillTip = hearts.current >= hearts.max ? plain('Hearts are full', 'Tim đã đầy') : (ov.xpBalance != null && ov.xpBalance < hearts.cost ? plain(`Needs ${hearts.cost} XP`, `Cần ${hearts.cost} XP`) : plain(`Refill 1 heart for ${hearts.cost} XP`, `Hồi 1 tim với ${hearts.cost} XP`));
    const cards = Object.keys(GAME_TEXT).map((key) => {
      const [en, zh, desc, descVi, nameVi] = GAME_TEXT[key];
      return `<article class="gh-card">
        ${ART[key]}
        <h3><span class="gh-ico">${GAME_ICON[key]}</span>${plain(en, nameVi)} <span class="gh-sl">/</span> <span class="zh">${zh}</span></h3>
        <p>${plain(desc, descVi)}</p>
        <button type="button" class="gh-play" data-gm="pick" data-game="${key}"><span>▶</span> ${T('Play', '开始', 'Chơi')}</button>
      </article>`;
    }).join('');
    const chestLine = chest.claimableXp > 0 ? plain(`+${chest.claimableXp} XP ready`, `Có ${chest.claimableXp} XP để nhận`)
      : chest.next ? plain(`Next reward: ${chest.next.xp} XP at ${chest.next.need}/${t.goal}`, `Phần thưởng kế: ${chest.next.xp} XP khi đạt ${chest.next.need}/${t.goal}`)
        : plain('All of today’s rewards are claimed', 'Đã nhận hết thưởng hôm nay');
    return `<div class="gh">
      <div class="gh-main">
        <section class="gh-hero">
          ${BLOSSOM}
          <div class="gh-hero-text">
            <h1>${GAMEPAD}<span class="gh-h1t" data-no-i18n><span class="gh-u">${plain('Lesson Game', 'Trò chơi')}</span> <span class="gh-sl">/</span> <span class="zh">课堂游戏</span></span></h1>
            <p>${plain('Learn vocabulary, dialogue, and meaning through play.', 'Học từ vựng, hội thoại và nghĩa qua trò chơi.')}</p>
          </div>
          <div class="gh-hero-art" aria-hidden="true"><div class="gh-hanzi zh">汉</div><img src="/assets/mascot/cheer.png" alt=""><i class="gh-spark gh-s1"></i><i class="gh-spark gh-s2"></i></div>
        </section>
        <div class="gh-cards">${cards}</div>
      </div>
      <aside class="gh-side">
        <div class="gh-side-head"><span class="gh-side-ico">🎮</span><h2>${T('Today’s Game Progress', '今日游戏进度', 'Tiến độ chơi hôm nay')}</h2></div>
        <div class="gh-row"><span>${T('Game Lessons', '今日游戏课程', 'Bài game hôm nay')}</span><b>${t.finished} / ${t.goal}</b></div>
        <div class="gh-bar"><i style="width:${Math.min(100, (t.finished / t.goal) * 100)}%"></i></div>
        <hr>
        <div class="gh-row"><span><span class="gh-ico">⭐</span> ${T('Stars Earned', '获得星星', 'Sao đã nhận')}</span><b class="gh-gold">${starSvg(true)} ${t.stars} / ${t.starsMax}</b></div>
        <div class="gh-stars">${Array.from({ length: t.starsMax }, (_, i) => starSvg(i < t.stars)).join('')}</div>
        <hr>
        <div class="gh-row"><span><span class="gh-ico">❤️</span> ${T('Hearts (Lives)', '爱心（生命）', 'Tim (Mạng)')}</span><b>${hearts.current} / ${hearts.max}</b></div>
        <div class="gh-hearts">${Array.from({ length: hearts.max }, (_, i) => heartSvg(i < hearts.current)).join('')}
          <button type="button" class="gh-plus" data-gm="refill-heart" ${canRefill ? '' : 'disabled'} title="${esc(refillTip)}" aria-label="${esc(refillTip)}">+</button></div>
        <p class="gh-hint">${esc(refillTip)}</p>
        <hr class="gh-dash">
        <div class="gh-chest-box">${CHEST}<h3>${T('Reward Chest', '奖励宝箱', 'Rương thưởng')}</h3><p class="gh-chest-line">${esc(chestLine)}</p></div>
        <button type="button" class="gh-claim" data-gm="claim-chest" ${chest.claimableXp > 0 ? '' : 'disabled'}>${T('Claim Reward', '领取奖励', 'Nhận thưởng')} <span aria-hidden="true">›</span></button>
        ${G.notice ? `<p class="gh-notice" role="status">${esc(G.notice)}</p>` : ''}
      </aside>
    </div>`;
  }

  // ---------------------------------------------------------------- actions
  async function act(name) {
    try {
      const r = await api(name, {});
      G.notice = name === 'claim-chest'
        ? plain(`🎉 +${r.claimedXp} XP added to your total`, `🎉 Đã cộng +${r.claimedXp} XP vào tổng XP`)
        : plain(`❤️ One heart refilled (−${r.spent} XP)`, `❤️ Đã hồi 1 tim (−${r.spent} XP)`);
    } catch (e) { G.notice = e.message; }
    try { G.overview = await api('overview'); } catch (e) { /* keep the old numbers */ }
    GameUI.repaint();
    if (App.fetchProgress) App.fetchProgress().catch(() => {}); // the XP chip in the top bar
  }

  function handle(name) {
    if (name === 'refill-heart' || name === 'claim-chest') { act(name); return true; }
    return false;
  }

  GameUI.home = { html, handle };
  GameUI.art = { GAMEPAD, BLOSSOM, heartSvg, starSvg }; // shared with the play screens (game-views.js)
})();
