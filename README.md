# The Offer

A four-turn map game for AI Dev Game Night. Pick a role, choose work samples on a skills map, answer one question per sample, and try to earn an offer.

## Run it

Open `index.html` in a browser. There is nothing to install or build.

## Who edits what

| Files | Owner | What they hold |
|---|---|---|
| `avatar.js`, `avatar.css` | Avatar | The hiring-manager avatar and its reactions |
| `game.js`, `styles.css`, `index.html` | Game | Rules, map, scenarios and page layout |

Keeping to your own files means we can both push to `main` without conflicts. Pull before you push.

## Building the avatar

The avatar lives in `<div id="avatar">`, to the left of the message panel under the map. `avatar.js` fills that element and `avatar.css` styles it. Both currently hold a placeholder face (a circle with eyes and a mouth) that you can replace completely: an image, an SVG, a canvas, speech bubbles, sound.

The slot is 56 by 56 pixels. Change the size in `avatar.css` if you need more room.

### Game events

The game announces each moment as an event on `document`. Listen for the ones you need; you never have to edit `game.js`.

| Event | When it fires | `event.detail` |
|---|---|---|
| `offer:start` | Page load, Restart, or a role change | `role` |
| `offer:open` | The player opens a work sample and sees its question | `sample`, `prompt` |
| `offer:locked` | The player clicks a locked card | `sample`, `reason` |
| `offer:answer` | The player answers and spends a turn | `sample`, `strong` (true or false), `reaction` (the hiring manager's line), `turnsLeft` |
| `offer:end` | The fourth turn is spent | `tier` (`senior`, `offer` or `declined`), `role` |

On the last turn `offer:answer` fires first and `offer:end` follows straight after.

```js
document.addEventListener('offer:answer', event => {
  const { strong, reaction } = event.detail;
  // Show a happy or disappointed avatar, say the reaction out loud, and so on.
});
```

### Moods the placeholder uses

`avatar.js` sets `data-mood` on `#avatar` to one of `idle`, `thinking`, `pleased`, `unimpressed`, `locked`, `celebrating` or `sorry`. Keep these names or choose your own.

### Colours

The page defines colours you can reuse in `avatar.css`: `var(--accent)` (violet), `var(--earned)` (green), `var(--weak)` (amber), `var(--missed)` (coral), `var(--text)` and `var(--muted)`.

Please respect `prefers-reduced-motion` for any animation, and keep sound off until the player has clicked something.

## Credits

Inspired by [Andrew Ng's AI Engineering Skills Map](https://www.deeplearning.ai/the-batch/the-ai-engineering-skills-map). The hiring pilot in the game is fictional.
