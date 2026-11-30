'use strict';

// Hiring-manager avatar. Listens to the game's "offer:*" events and sets a mood on #avatar.
// The face drawn here is a placeholder; see README.md for the events and their details.
(() => {
  const avatar = document.querySelector('#avatar');
  if (!avatar) return;

  const endMoods = { senior: 'celebrating', offer: 'celebrating', declined: 'sorry' };

  function setMood(mood) {
    avatar.dataset.mood = mood;
  }

  avatar.innerHTML = '<span class="avatar-face"><span class="avatar-eye"></span><span class="avatar-eye"></span><span class="avatar-mouth"></span></span>';
  setMood('idle');

  document.addEventListener('offer:start', () => setMood('idle'));
  document.addEventListener('offer:open', () => setMood('thinking'));
  document.addEventListener('offer:locked', () => setMood('locked'));
  document.addEventListener('offer:answer', event => setMood(event.detail.strong ? 'pleased' : 'unimpressed'));
  document.addEventListener('offer:end', event => setMood(endMoods[event.detail.tier]));
})();
