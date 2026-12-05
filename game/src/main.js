// Vowel Vault game flow: skeletons, buying vowels, guessing, scoring.
import { VAULTS } from './words.js';

const params = new URLSearchParams(location.search);
let seed = Number(params.get('seed') ?? Date.now() % 100000);
const rng = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const $ = (id) => document.getElementById(id);
const VOWELS = 'aeiou';

let deck = [...VAULTS].sort(() => rng() - 0.5);
let round = 0, score = 0, strikes = 0, timeLeft = 180;
let word = '', clue = '', bought = new Set(), spent = 0, cracked = [];

function nextVault() {
  [word, clue] = deck[round % deck.length];
  bought = new Set(); spent = 0;
  $('guess').value = '';
  render();
}

function render() {
  $('round').textContent = Math.min(round + 1, 8);
  $('score').textContent = score;
  $('time').textContent = timeLeft;
  $('strikes').textContent = strikes;
  $('clue').textContent = 'Clue: ' + clue;
  const skel = $('skeleton');
  skel.innerHTML = '';
  for (const ch of word) {
    const tile = document.createElement('div');
    if (!VOWELS.includes(ch)) { tile.className = 'tile'; tile.textContent = ch; }
    else if (bought.has(ch)) { tile.className = 'tile open'; tile.textContent = ch; }
    else { tile.className = 'tile locked'; tile.textContent = '?'; }
    skel.appendChild(tile);
  }
  const box = $('vowels');
  box.innerHTML = '';
  for (const v of VOWELS) {
    const btn = document.createElement('button');
    btn.className = 'vowel';
    btn.textContent = v.toUpperCase() + ' · 30';
    btn.disabled = bought.has(v);
    btn.onclick = () => buyVowel(v);
    box.appendChild(btn);
  }
  $('log').textContent = cracked.length ? 'Cracked: ' + cracked.join(' · ') : '';
}

function buyVowel(v) {
  bought.add(v);
  spent += 30;
  score -= 30;
  const hits = [...word].filter((ch) => ch === v).length;
  $('message').textContent = hits
    ? 'Unlocked ' + v.toUpperCase() + ': ' + hits + ' in the word. (-30)'
    : 'No ' + v.toUpperCase() + ' in this vault. (-30)';
  render();
}

function guess() {
  const attempt = $('guess').value.trim().toLowerCase();
  if (!attempt) return;
  if (attempt === word) {
    const value = word.length * 20;
    score += value;
    cracked.push(word);
    $('message').textContent = 'Vault cracked: ' + word.toUpperCase() + ' +' + value + (spent ? ' (spent ' + spent + ' on vowels)' : ' — blind guess, no vowels bought!');
    round++;
    if (round >= 8) return end(true);
    nextVault();
  } else {
    strikes++;
    score -= 50;
    $('message').textContent = '"' + attempt.toUpperCase() + '" is wrong. Strike ' + strikes + ' of 3. (-50)';
    render();
    if (strikes >= 3) end(false);
  }
}

function end(won) {
  $('endTitle').textContent = won ? 'All 8 vaults cracked!' : 'The vault seals shut';
  $('endText').textContent = 'Final score ' + score + '. Cracked: ' + cracked.join(', ');
  $('overlay').style.display = 'flex';
}

$('submit').onclick = guess;
$('guess').addEventListener('keydown', (e) => { if (e.key === 'Enter') guess(); });
$('skip').onclick = () => {
  score -= 40;
  $('message').textContent = 'Skipped. It was ' + word.toUpperCase() + '. (-40)';
  round++;
  if (round >= 8) return end(cracked.length >= 5);
  nextVault();
};
$('again').onclick = () => location.reload();

// Screenshot poses: ?shot=play mid-vault, ?shot=end the finish.
const shot = params.get('shot');
nextVault();
if (shot === 'play') {
  word = 'butterfly'; clue = 'It starts life as a caterpillar';
  bought = new Set(['u']); spent = 30; score = 260; round = 2; timeLeft = 121;
  $('message').textContent = 'Unlocked U: 1 in the word. (-30)';
  cracked = ['volcano', 'rainbow'];
  render();
} else if (shot === 'end') {
  score = 1180; cracked = ['volcano', 'rainbow', 'butterfly', 'octopus', 'diamond', 'penguin', 'treasure', 'moonlight'];
  render();
  end(true);
} else {
  setInterval(() => {
    if (timeLeft > 0 && $('overlay').style.display !== 'flex') {
      timeLeft--;
      if (timeLeft === 0) end(round >= 8);
      render();
    }
  }, 1000);
}
