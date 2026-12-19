import airHockey from './games/air-hockey.js';
import pong from './games/pong.js';
import sumo from './games/sumo.js';
import tictactoe from './games/tictactoe.js';
import connect4 from './games/connect4.js';
import reaction from './games/reaction.js';
import tug from './games/tug.js';
import tanks from './games/tanks.js';
import dotsBoxes from './games/dots-boxes.js';
import memory from './games/memory.js';
import snakes from './games/snakes.js';
import penalty from './games/penalty.js';
import mathDuel from './games/math-duel.js';
import whack from './games/whack.js';
import soccer from './games/soccer.js';
import volley from './games/volley.js';
import rps from './games/rps.js';
import checkers from './games/checkers.js';
import tycoon from './games/tycoon.js';
import ludo from './games/ludo.js';

export const GAMES = [
  {
    id: 'tycoon',
    title: 'Metro Tycoon',
    category: 'board',
    online: true,
    multiplayer: true,
    goal: '2-4P · CARD PAY',
    desc: '24-tile global city board with Metro Pay contactless cards, loans, debt & live trading!',
    controls: '<b>2–4P:</b> Space/Click to roll & pay by card. Open <b>BANK</b> for loans/debt/mortgages & <b>TRADE</b> to swap cities!',
    hint: 'Space/Click: Roll · Tap debit card or BANK · TRADE with any rival',
    touchHint: 'Use Roll, Bank & Trade buttons below · Tap any city for info',
    module: tycoon,
    art: `<svg viewBox="0 0 280 150" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="g-ty" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f2942"/><stop offset="1" stop-color="#172554"/></linearGradient></defs>
      <rect width="280" height="150" fill="url(#g-ty)"/>
      <g transform="translate(140,76) scale(1,0.56) rotate(45)">
        <rect x="-56" y="-56" width="112" height="112" rx="10" fill="#0d2f28" stroke="#fbbf24" stroke-width="4"/>
        <rect x="-56" y="-56" width="112" height="20" fill="#f59e0b"/>
        <rect x="-56" y="36" width="112" height="20" fill="#14b8a6"/>
        <rect x="-56" y="-36" width="20" height="72" fill="#a855f7"/>
        <rect x="36" y="-36" width="20" height="72" fill="#eab308"/>
        <rect x="-36" y="-36" width="72" height="72" fill="#164e3e" stroke="rgba(255,255,255,.2)" stroke-width="2"/>
      </g>
      <rect x="122" y="54" width="32" height="32" rx="8" fill="#f8fafc" stroke="#94a3b8" stroke-width="2" transform="rotate(-12 138 70)"/>
      <circle cx="131" cy="63" r="3" fill="#0f172a"/>
      <circle cx="145" cy="77" r="3" fill="#0f172a"/>
      <circle cx="138" cy="70" r="3" fill="#ff4d6d"/>
      <circle cx="96" cy="90" r="10" fill="#ff4d6d" stroke="#fff" stroke-width="2.5"/>
      <circle cx="184" cy="64" r="10" fill="#2f80ff" stroke="#fff" stroke-width="2.5"/>
    </svg>`,
  },
  {
    id: 'ludo',
    title: 'Ludo',
    category: 'board',
    online: true,
    multiplayer: true,
    goal: '2-4P · 4 HOME',
    desc: 'Classic 15×15 race! Roll 6 to launch, capture rivals & rush all 4 tokens home.',
    controls: '<b>2–4P:</b> Space/Enter or tap <b>ROLL DICE</b>, then tap a glowing token to move!',
    hint: 'Space/Click: Roll · Roll 6 for bonus turn · Safe ★ tiles block captures',
    touchHint: 'Tap ROLL DICE, then tap any glowing token to hop',
    module: ludo,
    art: `<svg viewBox="0 0 280 150" xmlns="http://www.w3.org/2000/svg">
      <rect width="280" height="150" fill="#0f172a"/>
      <rect x="74" y="9" width="132" height="132" rx="10" fill="#f8fafc" stroke="#cbd5e1" stroke-width="3"/>
      <rect x="74" y="9" width="52" height="52" rx="6" fill="#ff4d6d"/>
      <rect x="154" y="9" width="52" height="52" rx="6" fill="#22c55e"/>
      <rect x="74" y="89" width="52" height="52" rx="6" fill="#2f80ff"/>
      <rect x="154" y="89" width="52" height="52" rx="6" fill="#facc15"/>
      <rect x="85" y="20" width="30" height="30" rx="5" fill="#fff"/>
      <rect x="165" y="20" width="30" height="30" rx="5" fill="#fff"/>
      <rect x="85" y="100" width="30" height="30" rx="5" fill="#fff"/>
      <rect x="165" y="100" width="30" height="30" rx="5" fill="#fff"/>
      <polygon points="126,61 140,75 126,89" fill="#ff4d6d"/>
      <polygon points="126,61 154,61 140,75" fill="#22c55e"/>
      <polygon points="154,61 154,89 140,75" fill="#facc15"/>
      <polygon points="126,89 140,75 154,89" fill="#2f80ff"/>
      <circle cx="94" cy="29" r="5" fill="#ff4d6d"/>
      <circle cx="106" cy="41" r="5" fill="#ff4d6d"/>
      <circle cx="174" cy="29" r="5" fill="#22c55e"/>
      <circle cx="186" cy="41" r="5" fill="#22c55e"/>
      <circle cx="94" cy="109" r="5" fill="#2f80ff"/>
      <circle cx="106" cy="121" r="5" fill="#2f80ff"/>
      <circle cx="174" cy="109" r="5" fill="#facc15"/>
      <circle cx="186" cy="121" r="5" fill="#facc15"/>
      <rect x="128" y="63" width="24" height="24" rx="5" fill="#fff" stroke="#0f172a" stroke-width="2" transform="rotate(-12 140 75)"/>
      <circle cx="135" cy="70" r="2.2" fill="#0f172a"/>
      <circle cx="145" cy="80" r="2.2" fill="#0f172a"/>
      <circle cx="140" cy="75" r="2.2" fill="#ff4d6d"/>
    </svg>`,
  },
  {
    id: 'air-hockey',
    title: 'Air Hockey',
    category: 'arcade',
    goal: 'FIRST TO 5',
    desc: 'High-speed neon rink! Smash the puck into your rival’s goal.',
    controls: '<b>Red:</b> Drag left side or WASD · <b>Blue:</b> Drag right side or Arrow keys',
    hint: 'PC: WASD/Arrows (1P) · 2P: WASD vs Arrows · Or drag',
    touchHint: 'Drag your mallet anywhere on your half of the rink',
    module: airHockey,
    art: `<svg viewBox="0 0 280 150" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="g-ah" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f2947"/><stop offset="1" stop-color="#1e1b4b"/></linearGradient></defs>
      <rect width="280" height="150" fill="url(#g-ah)"/>
      <rect x="16" y="16" width="248" height="118" rx="18" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="3"/>
      <line x1="140" y1="16" x2="140" y2="134" stroke="rgba(255,255,255,.2)" stroke-width="2" stroke-dasharray="6 6"/>
      <circle cx="140" cy="75" r="24" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="2"/>
      <rect x="12" y="47" width="8" height="56" rx="4" fill="#ff4d6d"/>
      <rect x="260" y="47" width="8" height="56" rx="4" fill="#2f80ff"/>
      <circle cx="72" cy="84" r="18" fill="#ff4d6d" stroke="#fff" stroke-width="3"/>
      <circle cx="72" cy="84" r="7" fill="#fff" opacity=".85"/>
      <circle cx="212" cy="64" r="18" fill="#2f80ff" stroke="#fff" stroke-width="3"/>
      <circle cx="212" cy="64" r="7" fill="#fff" opacity=".85"/>
      <circle cx="146" cy="66" r="10" fill="#fbbf24" stroke="#fff" stroke-width="2.5"/>
    </svg>`,
  },
  {
    id: 'pong',
    title: 'Pong Pulse',
    category: 'arcade',
    goal: 'FIRST TO 5',
    desc: 'Classic rally supercharged with spin angles, trails & speed ramps.',
    controls: '<b>Red:</b> Drag left / W-S · <b>Blue:</b> Drag right / ↑-↓',
    hint: '1P: W/S or ↑/↓ · 2P: W/S vs ↑/↓ · Or drag',
    touchHint: 'Slide up & down on your half of the screen',
    module: pong,
    art: `<svg viewBox="0 0 280 150" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="g-pg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#172554"/><stop offset="1" stop-color="#311042"/></linearGradient></defs>
      <rect width="280" height="150" fill="url(#g-pg)"/>
      <line x1="140" y1="12" x2="140" y2="138" stroke="rgba(255,255,255,.16)" stroke-width="3" stroke-dasharray="8 8"/>
      <rect x="28" y="42" width="14" height="58" rx="7" fill="#ff4d6d"/>
      <rect x="238" y="56" width="14" height="58" rx="7" fill="#2f80ff"/>
      <path d="M52 72 Q120 40 190 80" fill="none" stroke="rgba(251,191,36,.35)" stroke-width="8" stroke-linecap="round"/>
      <circle cx="192" cy="80" r="11" fill="#fbbf24"/>
      <circle cx="192" cy="80" r="18" fill="none" stroke="#fbbf24" stroke-width="2" opacity=".4"/>
    </svg>`,
  },
  {
    id: 'sumo',
    title: 'Sumo Clash',
    category: 'arcade',
    goal: 'BEST OF 3',
    desc: 'Bump and dash your opponent off the shrinking ring!',
    controls: '<b>Red:</b> WASD + Space dash (or drag left) · <b>Blue:</b> Arrows + Enter (or drag right)',
    hint: '1P: WASD/Arrows + Space · 2P: WASD+Space vs Arrows+Enter',
    touchHint: 'Drag on your side to move · Tap DASH button to charge',
    module: sumo,
    art: `<svg viewBox="0 0 280 150" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="g-sm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b1d2a"/><stop offset="1" stop-color="#172554"/></linearGradient></defs>
      <rect width="280" height="150" fill="url(#g-sm)"/>
      <circle cx="140" cy="75" r="56" fill="#1e293b" stroke="#fbbf24" stroke-width="5"/>
      <circle cx="140" cy="75" r="42" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="2" stroke-dasharray="5 5"/>
      <circle cx="116" cy="75" r="22" fill="#ff4d6d" stroke="#fff" stroke-width="3"/>
      <circle cx="164" cy="75" r="22" fill="#2f80ff" stroke="#fff" stroke-width="3"/>
      <circle cx="140" cy="75" r="10" fill="#fbbf24" opacity=".85"/>
    </svg>`,
  },
  {
    id: 'tictactoe',
    title: 'Tic-Tac-Toe',
    category: 'board',
    online: true,
    goal: 'FIRST TO 3',
    desc: 'Sharp strategy grid with unbeatable Fierce AI and quick rematches.',
    controls: '<b>Both:</b> Tap or click any empty tile on your turn',
    hint: 'Tap or click a square on your turn',
    module: tictactoe,
    art: `<svg viewBox="0 0 280 150" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="g-tt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1e293b"/><stop offset="1" stop-color="#0f172a"/></linearGradient></defs>
      <rect width="280" height="150" fill="url(#g-tt)"/>
      <g stroke="rgba(255,255,255,.22)" stroke-width="5" stroke-linecap="round">
        <line x1="112" y1="22" x2="112" y2="128"/><line x1="168" y1="22" x2="168" y2="128"/>
        <line x1="68" y1="56" x2="212" y2="56"/><line x1="68" y1="96" x2="212" y2="96"/>
      </g>
      <g stroke="#ff4d6d" stroke-width="7" stroke-linecap="round">
        <line x1="80" y1="28" x2="100" y2="48"/><line x1="100" y1="28" x2="80" y2="48"/>
        <line x1="130" y1="66" x2="150" y2="86"/><line x1="150" y1="66" x2="130" y2="86"/>
        <line x1="180" y1="104" x2="200" y2="124"/><line x1="200" y1="104" x2="180" y2="124"/>
      </g>
      <circle cx="190" cy="38" r="12" fill="none" stroke="#2f80ff" stroke-width="6"/>
      <circle cx="90" cy="114" r="12" fill="none" stroke="#2f80ff" stroke-width="6"/>
      <line x1="74" y1="22" x2="206" y2="130" stroke="#fbbf24" stroke-width="4" stroke-linecap="round" opacity=".85"/>
    </svg>`,
  },
  {
    id: 'connect4',
    title: 'Connect 4',
    category: 'board',
    online: true,
    goal: 'FIRST TO 2',
    desc: 'Drop discs with gravity bounce and align 4 in a row before your rival.',
    controls: '<b>Both:</b> Tap or click any column to drop your disc',
    hint: 'Click or tap a column to drop a disc',
    module: connect4,
    art: `<svg viewBox="0 0 280 150" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="g-c4" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1d4ed8"/><stop offset="1" stop-color="#172554"/></linearGradient></defs>
      <rect width="280" height="150" fill="#0f172a"/>
      <rect x="52" y="18" width="176" height="118" rx="14" fill="url(#g-c4)" stroke="rgba(255,255,255,.2)" stroke-width="2"/>
      ${[0,1,2,3,4,5].map(c => [0,1,2,3].map(r => {
        const cx = 74 + c * 26.5, cy = 38 + r * 26;
        let fill = '#0b1120';
        if ((c===1&&r===3)||(c===2&&r===2)||(c===3&&r===1)||(c===4&&r===0)) fill = '#ff4d6d';
        else if ((c===2&&r===3)||(c===3&&r===3)||(c===3&&r===2)||(c===1&&r===2)) fill = '#2f80ff';
        else if (c===4&&r===3) fill = '#ff4d6d';
        return `<circle cx="${cx}" cy="${cy}" r="10" fill="${fill}"/>`;
      }).join('')).join('')}
      <line x1="100" y1="116" x2="180" y2="38" stroke="#fbbf24" stroke-width="4" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: 'reaction',
    title: 'Reaction Duel',
    category: 'reflex',
    online: true,
    goal: 'FIRST TO 5',
    desc: 'Wait for the gold flash! Tap early and you hand the point away.',
    controls: '<b>Red:</b> Tap left or A / Space · <b>Blue:</b> Tap right or L / Enter',
    hint: 'WAIT for GOLD! Red: Tap left / A · Blue: Tap right / L',
    touchHint: 'WAIT for GOLD, then tap your half first!',
    module: reaction,
    art: `<svg viewBox="0 0 280 150" xmlns="http://www.w3.org/2000/svg">
      <rect width="140" height="150" fill="#3a1426"/>
      <rect x="140" width="140" height="150" fill="#10254a"/>
      <line x1="140" y1="0" x2="140" y2="150" stroke="#fff" stroke-width="2" opacity=".25"/>
      <circle cx="140" cy="75" r="38" fill="#fbbf24" opacity=".2"/>
      <circle cx="140" cy="75" r="24" fill="#fbbf24" stroke="#fff" stroke-width="4"/>
      <path d="M144 58 L131 78 H141 L136 93 L150 71 H140 Z" fill="#111827"/>
    </svg>`,
  },
  {
    id: 'tug',
    title: 'Tug of War',
    category: 'reflex',
    online: true,
    goal: 'BEST OF 3',
    desc: 'Tap furiously to haul the center knot across your victory line!',
    controls: '<b>Red:</b> Rapidly tap left or A / Space · <b>Blue:</b> Rapidly tap right or L / Enter',
    hint: 'Mash fast! Red: Tap left / A · Blue: Tap right / L',
    touchHint: 'Tap rapidly on your side!',
    module: tug,
    art: `<svg viewBox="0 0 280 150" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="g-tg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3b162a"/><stop offset=".5" stop-color="#1e293b"/><stop offset="1" stop-color="#12274b"/></linearGradient></defs>
      <rect width="280" height="150" fill="url(#g-tg)"/>
      <line x1="140" y1="20" x2="140" y2="130" stroke="rgba(255,255,255,.2)" stroke-width="2" stroke-dasharray="5 5"/>
      <line x1="36" y1="75" x2="244" y2="75" stroke="#eab308" stroke-width="10" stroke-linecap="round"/>
      <line x1="36" y1="75" x2="244" y2="75" stroke="#fde047" stroke-width="4" stroke-dasharray="10 10"/>
      <circle cx="140" cy="75" r="14" fill="#fbbf24" stroke="#fff" stroke-width="3"/>
      <circle cx="62" cy="75" r="16" fill="#ff4d6d" stroke="#fff" stroke-width="3"/>
      <circle cx="218" cy="75" r="16" fill="#2f80ff" stroke="#fff" stroke-width="3"/>
    </svg>`,
  },
  {
    id: 'tanks',
    title: 'Tank Duel',
    category: 'arcade',
    goal: 'BEST OF 3',
    desc: 'Bank bouncing shells off arena walls in a tight tactical duel!',
    controls: '<b>Red:</b> WASD + Space fire (or tap left side) · <b>Blue:</b> Arrows + Enter fire (or tap right)',
    hint: '1P: WASD/Arrows + Space · 2P: WASD+Space vs Arrows+Enter',
    touchHint: 'Use steering pads + FIRE button to move & shoot',
    module: tanks,
    art: `<svg viewBox="0 0 280 150" xmlns="http://www.w3.org/2000/svg">
      <rect width="280" height="150" fill="#172033"/>
      <rect x="128" y="34" width="24" height="36" rx="4" fill="#334155" stroke="#475569" stroke-width="2"/>
      <rect x="128" y="92" width="24" height="36" rx="4" fill="#334155" stroke="#475569" stroke-width="2"/>
      <g transform="translate(64,76) rotate(-18)">
        <rect x="-18" y="-13" width="36" height="26" rx="6" fill="#ff4d6d" stroke="#fff" stroke-width="2.5"/>
        <rect x="4" y="-4" width="22" height="8" rx="3" fill="#ffe4e6"/>
        <circle r="7" fill="#c9184a"/>
      </g>
      <g transform="translate(216,74) rotate(162)">
        <rect x="-18" y="-13" width="36" height="26" rx="6" fill="#2f80ff" stroke="#fff" stroke-width="2.5"/>
        <rect x="4" y="-4" width="22" height="8" rx="3" fill="#dbeafe"/>
        <circle r="7" fill="#1d4ed8"/>
      </g>
      <circle cx="110" cy="54" r="5" fill="#fbbf24"/>
      <line x1="88" y1="62" x2="108" y2="54" stroke="rgba(251,191,36,.45)" stroke-width="3" stroke-dasharray="4 4"/>
    </svg>`,
  },
  {
    id: 'dots-boxes',
    title: 'Dots & Boxes',
    category: 'board',
    online: true,
    goal: '16 BOXES',
    desc: 'Claim edges to close squares and chain bonus turns together.',
    controls: '<b>Both:</b> Tap or click any line between two dots on your turn',
    hint: 'Click or tap an edge between two dots',
    module: dotsBoxes,
    art: `<svg viewBox="0 0 280 150" xmlns="http://www.w3.org/2000/svg">
      <rect width="280" height="150" fill="#101a33"/>
      <rect x="76" y="25" width="44" height="44" rx="8" fill="rgba(255,77,109,.35)"/>
      <rect x="160" y="69" width="44" height="44" rx="8" fill="rgba(47,128,255,.35)"/>
      <g stroke-width="5" stroke-linecap="round">
        <line x1="76" y1="25" x2="120" y2="25" stroke="#ff4d6d"/>
        <line x1="76" y1="25" x2="76" y2="69" stroke="#ff4d6d"/>
        <line x1="120" y1="25" x2="120" y2="69" stroke="#ff4d6d"/>
        <line x1="76" y1="69" x2="120" y2="69" stroke="#ff4d6d"/>
        <line x1="160" y1="69" x2="204" y2="69" stroke="#2f80ff"/>
        <line x1="160" y1="69" x2="160" y2="113" stroke="#2f80ff"/>
        <line x1="204" y1="69" x2="204" y2="113" stroke="#2f80ff"/>
        <line x1="160" y1="113" x2="204" y2="113" stroke="#2f80ff"/>
        <line x1="120" y1="25" x2="160" y2="25" stroke="rgba(255,255,255,.16)"/>
        <line x1="120" y1="113" x2="160" y2="113" stroke="rgba(255,255,255,.16)"/>
      </g>
      ${[76,120,160,204].map(x => [25,69,113].map(y => `<circle cx="${x}" cy="${y}" r="5.5" fill="#f8fafc"/>`).join('')).join('')}
    </svg>`,
  },
  {
    id: 'memory',
    title: 'Memory Duel',
    category: 'board',
    online: true,
    goal: '8 PAIRS',
    desc: 'Flip and match glowing pairs. Match one to earn another turn!',
    controls: '<b>Both:</b> Tap or click two tiles to reveal and match pairs',
    hint: 'Tap two tiles on your turn to find matching pairs',
    module: memory,
    art: `<svg viewBox="0 0 280 150" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="g-mm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#172554"/><stop offset="1" stop-color="#2e1065"/></linearGradient></defs>
      <rect width="280" height="150" fill="url(#g-mm)"/>
      <rect x="64" y="24" width="44" height="44" rx="10" fill="#27385c" stroke="rgba(255,255,255,.2)" stroke-width="2"/>
      <text x="86" y="54" text-anchor="middle" fill="rgba(255,255,255,.35)" font-size="22" font-weight="900">?</text>
      <rect x="118" y="24" width="44" height="44" rx="10" fill="#4c1d2e" stroke="#ff4d6d" stroke-width="3"/>
      <text x="140" y="54" text-anchor="middle" fill="#ff4d6d" font-size="22" font-weight="900">♥</text>
      <rect x="172" y="24" width="44" height="44" rx="10" fill="#1e293b" stroke="#fbbf24" stroke-width="2.5"/>
      <text x="194" y="54" text-anchor="middle" fill="#fbbf24" font-size="22" font-weight="900">★</text>
      <rect x="64" y="80" width="44" height="44" rx="10" fill="#172d5c" stroke="#2f80ff" stroke-width="3"/>
      <text x="86" y="110" text-anchor="middle" fill="#38bdf8" font-size="22" font-weight="900">◆</text>
      <rect x="118" y="80" width="44" height="44" rx="10" fill="#4c1d2e" stroke="#ff4d6d" stroke-width="3"/>
      <text x="140" y="110" text-anchor="middle" fill="#ff4d6d" font-size="22" font-weight="900">♥</text>
      <rect x="172" y="80" width="44" height="44" rx="10" fill="#27385c" stroke="rgba(255,255,255,.2)" stroke-width="2"/>
      <text x="194" y="110" text-anchor="middle" fill="rgba(255,255,255,.35)" font-size="22" font-weight="900">?</text>
    </svg>`,
  },
  {
    id: 'snakes',
    title: 'Neon Snakes',
    category: 'arcade',
    goal: 'BEST OF 3',
    desc: 'Light-cycle trail duel! Box in your rival without crashing.',
    controls: '<b>Red:</b> WASD (or swipe/D-pad) · <b>Blue:</b> Arrows (or D-pad)',
    hint: '1P: WASD or Arrows · 2P: WASD vs Arrows · Box in your rival!',
    touchHint: 'Use D-pad buttons or swipe to steer your neon trail',
    module: snakes,
    art: `<svg viewBox="0 0 280 150" xmlns="http://www.w3.org/2000/svg">
      <rect width="280" height="150" fill="#091020"/>
      <g stroke="rgba(255,255,255,.06)" stroke-width="1">
        <line x1="40" y1="0" x2="40" y2="150"/><line x1="80" y1="0" x2="80" y2="150"/><line x1="120" y1="0" x2="120" y2="150"/>
        <line x1="160" y1="0" x2="160" y2="150"/><line x1="200" y1="0" x2="200" y2="150"/><line x1="240" y1="0" x2="240" y2="150"/>
        <line x1="0" y1="40" x2="280" y2="40"/><line x1="0" y1="80" x2="280" y2="80"/><line x1="0" y1="120" x2="280" y2="120"/>
      </g>
      <polyline points="24,108 92,108 92,50 156,50" fill="none" stroke="#ff4d6d" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="156" cy="50" r="6" fill="#fff"/>
      <polyline points="256,42 198,42 198,104 128,104" fill="none" stroke="#2f80ff" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="128" cy="104" r="6" fill="#fff"/>
    </svg>`,
  },
  {
    id: 'penalty',
    title: 'Penalty Kick',
    category: 'arcade',
    online: true,
    goal: 'FIRST TO 3',
    desc: 'Take turns shooting and diving in a tense sudden-death shootout.',
    controls: '<b>Both:</b> Tap Left / Center / Right of the goal (or A-W-D / Arrows)',
    hint: 'Pick Left / Center / Right to shoot or dive!',
    module: penalty,
    art: `<svg viewBox="0 0 280 150" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="g-pk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d2a22"/><stop offset="1" stop-color="#14533e"/></linearGradient></defs>
      <rect width="280" height="150" fill="url(#g-pk)"/>
      <rect x="46" y="20" width="188" height="72" fill="rgba(15,23,42,.55)" stroke="#fff" stroke-width="5"/>
      <g stroke="rgba(255,255,255,.15)" stroke-width="1.5">
        <line x1="90" y1="20" x2="90" y2="92"/><line x1="140" y1="20" x2="140" y2="92"/><line x1="190" y1="20" x2="190" y2="92"/>
        <line x1="46" y1="56" x2="234" y2="56"/>
      </g>
      <rect x="122" y="54" width="36" height="28" rx="9" fill="#2f80ff" stroke="#fff" stroke-width="2.5"/>
      <circle cx="116" cy="68" r="7" fill="#fbbf24"/>
      <circle cx="164" cy="68" r="7" fill="#fbbf24"/>
      <circle cx="140" cy="122" r="14" fill="#fff" stroke="#1e293b" stroke-width="3"/>
      <circle cx="140" cy="122" r="5" fill="#1e293b"/>
    </svg>`,
  },
  {
    id: 'math-duel',
    title: 'Math Blitz',
    category: 'reflex',
    online: true,
    goal: 'FIRST TO 5',
    desc: 'Rapid-fire arithmetic race! Wrong tap hands your rival the point.',
    controls: '<b>Red:</b> Tap left grid or 1-4 · <b>Blue:</b> Tap right grid or 7-0',
    hint: 'Solve fast! Red: left grid / 1-4 · Blue: right grid / 7-0',
    touchHint: 'Tap the right answer faster than your rival!',
    module: mathDuel,
    art: `<svg viewBox="0 0 280 150" xmlns="http://www.w3.org/2000/svg">
      <rect width="140" height="150" fill="#2b1120"/>
      <rect x="140" width="140" height="150" fill="#102247"/>
      <rect x="64" y="26" width="152" height="52" rx="14" fill="#17223b" stroke="#fbbf24" stroke-width="3"/>
      <text x="140" y="61" text-anchor="middle" fill="#fff" font-size="28" font-weight="900">7 × 8 = ?</text>
      <rect x="52" y="96" width="52" height="32" rx="9" fill="#4c1828" stroke="#ff4d6d" stroke-width="2.5"/>
      <text x="78" y="118" text-anchor="middle" fill="#fff" font-size="16" font-weight="900">56</text>
      <rect x="176" y="96" width="52" height="32" rx="9" fill="#132a57" stroke="#2f80ff" stroke-width="2.5"/>
      <text x="202" y="118" text-anchor="middle" fill="#fff" font-size="16" font-weight="900">54</text>
    </svg>`,
  },
  {
    id: 'whack',
    title: 'Whack-a-Bot',
    category: 'reflex',
    goal: '30 SECONDS',
    desc: 'Frantic 30s pop-up race! Bonk Gold Stars (+2) & dodge Bombs (-1).',
    controls: '<b>Red:</b> Tap left 3×3 grid · <b>Blue:</b> Tap right 3×3 grid',
    hint: '30s frenzy! Bots +1 · Gold Stars +2 · Bombs -1',
    module: whack,
    art: `<svg viewBox="0 0 280 150" xmlns="http://www.w3.org/2000/svg">
      <rect width="140" height="150" fill="#26101e"/>
      <rect x="140" width="140" height="150" fill="#0d1e3e"/>
      <circle cx="52" cy="58" r="20" fill="#070b14" stroke="rgba(255,255,255,.15)" stroke-width="2.5"/>
      <circle cx="52" cy="58" r="15" fill="#ff4d6d"/>
      <circle cx="47" cy="55" r="2.5" fill="#fff"/><circle cx="57" cy="55" r="2.5" fill="#fff"/>
      <circle cx="98" cy="100" r="20" fill="#070b14" stroke="rgba(255,255,255,.15)" stroke-width="2.5"/>
      <circle cx="98" cy="100" r="15" fill="#fbbf24"/>
      <text x="98" y="106" text-anchor="middle" fill="#111827" font-size="16" font-weight="900">★</text>
      <circle cx="188" cy="100" r="20" fill="#070b14" stroke="rgba(255,255,255,.15)" stroke-width="2.5"/>
      <circle cx="188" cy="100" r="15" fill="#2f80ff"/>
      <circle cx="183" cy="97" r="2.5" fill="#fff"/><circle cx="193" cy="97" r="2.5" fill="#fff"/>
      <circle cx="232" cy="58" r="20" fill="#070b14" stroke="rgba(255,255,255,.15)" stroke-width="2.5"/>
      <circle cx="232" cy="58" r="14" fill="#1e293b" stroke="#f97316" stroke-width="2.5"/>
      <circle cx="239" cy="46" r="3.5" fill="#fbbf24"/>
      <text x="232" y="64" text-anchor="middle" fill="#fed7aa" font-size="16" font-weight="900">!</text>
    </svg>`,
  },
  {
    id: 'soccer',
    title: 'Bumper Soccer',
    category: 'arcade',
    goal: 'FIRST TO 5',
    desc: 'Chaotic physics football! Dash, tackle & blast the ball home.',
    controls: '<b>Red:</b> WASD + Space kick (or drag left) · <b>Blue:</b> Arrows + Enter (or drag right)',
    hint: '1P: WASD/Arrows + Space · 2P: WASD+Space vs Arrows+Enter',
    touchHint: 'Drag to run · Tap KICK button to blast or boost',
    module: soccer,
    art: `<svg viewBox="0 0 280 150" xmlns="http://www.w3.org/2000/svg">
      <rect width="280" height="150" fill="#11583c"/>
      <rect x="0" width="56" height="150" fill="rgba(255,255,255,.04)"/>
      <rect x="112" width="56" height="150" fill="rgba(255,255,255,.04)"/>
      <rect x="224" width="56" height="150" fill="rgba(255,255,255,.04)"/>
      <rect x="18" y="16" width="244" height="118" rx="14" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="3"/>
      <line x1="140" y1="16" x2="140" y2="134" stroke="rgba(255,255,255,.4)" stroke-width="2.5"/>
      <circle cx="140" cy="75" r="24" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="2.5"/>
      <rect x="10" y="50" width="10" height="50" fill="rgba(255,77,109,.4)" stroke="#ff4d6d" stroke-width="3"/>
      <rect x="260" y="50" width="10" height="50" fill="rgba(47,128,255,.4)" stroke="#2f80ff" stroke-width="3"/>
      <circle cx="82" cy="75" r="17" fill="#ff4d6d" stroke="#fff" stroke-width="3"/>
      <circle cx="198" cy="75" r="17" fill="#2f80ff" stroke="#fff" stroke-width="3"/>
      <circle cx="140" cy="75" r="12" fill="#fff" stroke="#0f172a" stroke-width="2.5"/>
      <circle cx="140" cy="75" r="4.5" fill="#0f172a"/>
    </svg>`,
  },
  {
    id: 'volley',
    title: 'Beach Volley',
    category: 'arcade',
    goal: 'FIRST TO 5',
    desc: 'Jump, bounce & spike the ball over the net onto your rival’s sand!',
    controls: '<b>Red:</b> A/D + W jump (or buttons) · <b>Blue:</b> Arrows (or buttons)',
    hint: '1P: A/D + W or ←/→ + ↑ · 2P: A/D/W vs ←/→/↑',
    touchHint: 'Use ◀ ▶ and JUMP buttons on your side',
    module: volley,
    art: `<svg viewBox="0 0 280 150" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="g-vl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f172a"/><stop offset="1" stop-color="#3b2b52"/></linearGradient></defs>
      <rect width="280" height="114" fill="url(#g-vl)"/>
      <circle cx="140" cy="114" r="34" fill="#fbbf24" opacity=".85"/>
      <rect y="114" width="280" height="36" fill="#b88c42"/>
      <rect x="135" y="66" width="10" height="48" rx="4" fill="#fff"/>
      <path d="M48 114 A24 24 0 0 1 96 114 Z" fill="#ff4d6d" stroke="#fff" stroke-width="3"/>
      <path d="M184 114 A24 24 0 0 1 232 114 Z" fill="#2f80ff" stroke="#fff" stroke-width="3"/>
      <circle cx="164" cy="44" r="13" fill="#fffbeb" stroke="#f59e0b" stroke-width="3"/>
    </svg>`,
  },
  {
    id: 'rps',
    title: 'Rock Paper Scissors',
    category: 'board',
    online: true,
    goal: 'FIRST TO 5',
    desc: 'Classic mind-game showdown with secret picks & smart pattern AI.',
    controls: '<b>Red:</b> Tap left or A/S/D · <b>Blue:</b> Tap right or Arrows',
    hint: 'Red: A/S/D · Blue: ←/↓/→ · Or tap your choice cards',
    touchHint: 'Tap Rock, Paper, or Scissors on your side',
    module: rps,
    art: `<svg viewBox="0 0 280 150" xmlns="http://www.w3.org/2000/svg">
      <rect width="140" height="150" fill="#2c1222"/>
      <rect x="140" width="140" height="150" fill="#0f2144"/>
      <rect x="34" y="34" width="76" height="84" rx="16" fill="#17223b" stroke="#ff4d6d" stroke-width="3.5"/>
      <text x="72" y="88" text-anchor="middle" font-size="38">✊</text>
      <rect x="170" y="34" width="76" height="84" rx="16" fill="#17223b" stroke="#2f80ff" stroke-width="3.5"/>
      <text x="208" y="88" text-anchor="middle" font-size="38">✌️</text>
      <circle cx="140" cy="75" r="18" fill="#fbbf24"/>
      <text x="140" y="80" text-anchor="middle" fill="#111827" font-size="13" font-weight="900">VS</text>
    </svg>`,
  },
  {
    id: 'checkers',
    title: 'Checkers',
    category: 'board',
    online: true,
    goal: 'CAPTURE ALL',
    desc: 'Classic 8×8 strategy board with multi-jumps & crowned kings.',
    controls: '<b>Both:</b> Tap a piece to see valid moves, then tap a glowing dot',
    hint: 'Tap your piece, then tap a green (move) or gold (capture) dot',
    module: checkers,
    art: `<svg viewBox="0 0 280 150" xmlns="http://www.w3.org/2000/svg">
      <rect width="280" height="150" fill="#0f172a"/>
      <g transform="translate(80,15)">
        ${[0,1,2,3].map(r => [0,1,2,3].map(c => `<rect x="${c*30}" y="${r*30}" width="30" height="30" fill="${(r+c)%2 ? '#1f3054' : '#cbd5e1'}"/>`).join('')).join('')}
        <circle cx="45" cy="15" r="11" fill="#2f80ff" stroke="#fff" stroke-width="2.5"/>
        <circle cx="105" cy="15" r="11" fill="#2f80ff" stroke="#fff" stroke-width="2.5"/>
        <circle cx="75" cy="45" r="11" fill="#2f80ff" stroke="#fff" stroke-width="2.5"/>
        <circle cx="45" cy="75" r="11" fill="#ff4d6d" stroke="#fff" stroke-width="2.5"/>
        <circle cx="105" cy="105" r="11" fill="#ff4d6d" stroke="#fff" stroke-width="2.5"/>
        <text x="45" y="80" text-anchor="middle" fill="#fbbf24" font-size="13" font-weight="900">♛</text>
      </g>
    </svg>`,
  },
];

export function getGameById(id) {
  return GAMES.find((g) => g.id === id) || null;
}
