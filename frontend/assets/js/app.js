import {
  registerPlayer as apiRegister,
  loginPlayer as apiLogin,
  verifyPlayerEmail,
  getCurrentPlayer,
  logoutPlayer,
  getLeaderboard
} from './api.js';

import { isEmailJsConfigured, sendVerificationEmail } from './emailjs.js';
import { bindGameEvents } from './events.js';
import { setCurrentPlayer, showMenu } from './game.js';

const $ = (id) => document.getElementById(id);

let currentPlayer = null;

function showPage(page) {
  document.querySelectorAll('.page').forEach((element) => {
    element.classList.add('hidden');
  });

  $(`${page}Page`).classList.remove('hidden');
}

function route() {
  const requested = (location.hash || '#login').slice(1);

  const page = ['login', 'signup', 'game'].includes(requested)
    ? requested
    : 'login';

  if (page === 'game' && !currentPlayer) {
    location.hash = 'login';
    return;
  }

  if (page !== 'game' && currentPlayer) {
    location.hash = 'game';
    return;
  }

  showPage(page);

  $('loginErr').textContent = '';
  $('signupErr').textContent = '';

  if (page === 'game') {
    refreshLeaderboard();
  }
}

async function handleRegister(event) {
  event.preventDefault();

  const name = $('regName').value.trim();
  const email = $('regEmail').value.trim().toLowerCase();
  const password = $('regPass').value;
  const confirmPassword = $('regPass2').value;
  const message = $('signupErr');

  message.classList.remove('ok');

  if (!isEmailJsConfigured()) {
    message.textContent = 'Email verification is not configured. Set the EmailJS values in emailjs-config.js.';
    return;
  }

  if (!name || !email || !password || !confirmPassword) {
    message.textContent = 'Please fill in all fields.';
    return;
  }

  if (password !== confirmPassword) {
    message.textContent = 'The passwords do not match.';
    return;
  }

  try {
    const result = await apiRegister({ name, email, password });

    const verificationUrl = new URL('./index.html', window.location.href);
    verificationUrl.searchParams.set('verify', result.verificationToken);
    verificationUrl.hash = 'login';

    await sendVerificationEmail({
      email,
      name,
      verificationLink: verificationUrl.toString()
    });

    $('signupForm').reset();
    message.textContent = 'Verification email sent. Open the link in your inbox to activate your account.';
    message.classList.add('ok');

  } catch (error) {
    message.textContent = error.message;
  }
}

async function handleLogin(event) {
  event.preventDefault();

  const email = $('loginEmail').value.trim().toLowerCase();
  const password = $('loginPassword').value;
  const message = $('loginErr');

  message.classList.remove('ok');

  if (!email || !password) {
    message.textContent = 'Enter your email and password.';
    return;
  }

  try {
    const result = await apiLogin({ email, password });

    setPlayer(result.player);
    $('loginForm').reset();

    location.hash = 'game';
    route();

  } catch (error) {
    message.textContent = error.message;
  }
}

function setPlayer(player) {
  currentPlayer = player;

  setCurrentPlayer(player);

  $('hName').textContent = player.name;
  $('pName').textContent = player.name;
}

async function restoreSession() {
  const verificationToken = new URLSearchParams(location.search).get('verify');

  if (verificationToken) {
    try {
      const result = await verifyPlayerEmail(verificationToken);
      history.replaceState(null, '', `${location.pathname}#login`);
      route();
      $('loginErr').textContent = result.message;
      $('loginErr').classList.add('ok');
    } catch (error) {
      history.replaceState(null, '', `${location.pathname}#login`);
      route();
      $('loginErr').textContent = error.message;
    }

    return;
  }

  try {
    const result = await getCurrentPlayer();

    setPlayer(result.player);
    location.hash = 'game';

  } catch {
    currentPlayer = null;
    setCurrentPlayer(null);
    location.hash = 'login';
  }

  route();
}

async function handleLogout() {
  try {
    await logoutPlayer();

    currentPlayer = null;
    setCurrentPlayer(null);

    showMenu();

    location.hash = 'login';
    route();

  } catch (error) {
    window.alert(error.message);
  }
}

async function refreshLeaderboard() {
  if (!currentPlayer) return;

  try {
    const result = await getLeaderboard();
    const board = $('board');

    board.replaceChildren();

    if (!result.leaderboard.length) {
      const empty = document.createElement('div');
      empty.className = 'leaderboard-empty';
      empty.textContent = 'No scores yet — be the first survivor!';
      board.appendChild(empty);

    } else {
      result.leaderboard.forEach((player, index) => {
        const rank = index + 1;
        const row = document.createElement('div');
        row.className = 'leaderboard-row';
        row.setAttribute('role', 'row');

        if (player.player_id === currentPlayer.id) {
          row.classList.add('is-current-player');
        }

        if (rank <= 3) {
          row.classList.add(`rank-${rank}`);
        }

        const rankElement = document.createElement('span');
        rankElement.className = 'leaderboard-rank';
        rankElement.setAttribute('role', 'cell');
        rankElement.textContent = rank <= 3 ? ['🥇', '🥈', '🥉'][rank - 1] : String(rank).padStart(2, '0');

        const playerElement = document.createElement('span');
        playerElement.className = 'leaderboard-player';
        playerElement.setAttribute('role', 'rowheader');

        const nameElement = document.createElement('strong');
        nameElement.textContent = player.name;

        const waveElement = document.createElement('small');
        waveElement.textContent = `Wave ${player.highest_wave}`;

        playerElement.append(nameElement, waveElement);

        const scoreElement = document.createElement('span');
        scoreElement.className = 'leaderboard-score';
        scoreElement.setAttribute('role', 'cell');
        scoreElement.textContent = player.best_score.toLocaleString();

        row.append(rankElement, playerElement, scoreElement);
        board.appendChild(row);
      });
    }

    $('pBest').textContent = result.personalBest ?? 0;

  } catch (error) {
    console.error('Leaderboard could not load:', error);
  }
}

$('loginForm').addEventListener('submit', handleLogin);
$('signupForm').addEventListener('submit', handleRegister);
$('signOut').addEventListener('click', handleLogout);

window.addEventListener('hashchange', route);
window.addEventListener('scores:updated', refreshLeaderboard);

bindGameEvents();
restoreSession();
