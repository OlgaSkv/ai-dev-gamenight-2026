'use strict';

const stages = [
  {
    title: 'Shape the build',
    samples: [
      {
        id: 'scope', title: 'Scope the first release', detail: 'Start with questions the course materials can answer.', from: [],
        scenario: {
          prompt: 'Marketing wants the assistant to answer anything about AI on day one. What goes in the first release?',
          options: [
            { label: 'Open-ended AI questions, so the launch feels big.', strong: false, reaction: 'Too broad to measure. Nobody could tell whether it worked.' },
            { label: 'Only questions the course materials can answer, tried with ten learners.', strong: true, reaction: 'A small first release you can put in front of users this week.' }
          ]
        }
      },
      {
        id: 'failures', title: 'Map failure cases', detail: 'Identify when the assistant could mislead a learner.', from: [],
        scenario: {
          prompt: 'You have one afternoon to find out where the assistant could mislead a learner. How do you spend it?',
          options: [
            { label: 'Read 50 real learner questions and sort the bad answers by type.', strong: true, reaction: 'Error analysis on real data. Now you know what to fix first.' },
            { label: 'Brainstorm a list of things that might go wrong.', strong: false, reaction: 'A list of guesses. Real questions would have shown you different failures.' }
          ]
        }
      }
    ]
  },
  {
    title: 'Software engineering',
    samples: [
      {
        id: 'retrieval', title: 'Design retrieval', detail: 'Find relevant lessons and cite them in answers.', from: ['scope', 'failures'],
        scenario: {
          prompt: 'A learner asks about a topic that no lesson covers. What should the assistant do?',
          options: [
            { label: 'Answer from the model’s general knowledge so nobody leaves empty-handed.', strong: false, reaction: 'Confident answers with no source. Learners can’t tell which ones to trust.' },
            { label: 'Say the topic isn’t covered and point to the closest lesson.', strong: true, reaction: 'Grounded and cited. The learner knows what the answer rests on.' }
          ]
        }
      },
      {
        id: 'handoff', title: 'Design a handoff', detail: 'Send uncertain answers to a human reviewer.', from: ['failures'], prerequisite: 'Requires failure cases',
        scenario: {
          prompt: 'When should an answer go to a human reviewer instead of straight to the learner?',
          options: [
            { label: 'When no lesson supports the answer, or the question is about grades or refunds.', strong: true, reaction: 'Clear triggers taken from your failure map. Reviewers only see the risky cases.' },
            { label: 'When the model says it feels unsure.', strong: false, reaction: 'Models are often confidently wrong. Most bad answers would sail through.' }
          ]
        }
      }
    ]
  },
  {
    title: 'Coding agents',
    samples: [
      {
        id: 'tests', title: 'Generate test cases', detail: 'Brief a coding agent and check its generated cases.', from: ['retrieval', 'handoff'],
        scenario: {
          prompt: 'The coding agent wrote 40 test cases in a minute. What do you do before trusting them?',
          options: [
            { label: 'Run them. They all pass, so the suite is good.', strong: false, reaction: 'The agent wrote tests that its own code already passes. They prove nothing.' },
            { label: 'Check a sample against real learner questions and add the hard cases it missed.', strong: true, reaction: 'You verified the verifier. Now the agent can check its own work.' }
          ]
        }
      },
      {
        id: 'patch', title: 'Review an agent patch', detail: 'Check the proposed changes against the design.', from: ['retrieval', 'handoff'],
        scenario: {
          prompt: 'The agent’s patch makes the failing test pass. Looking closer, it deleted the test. What do you do?',
          options: [
            { label: 'Reject it and give the agent the design as context.', strong: true, reaction: 'Good steer. The agent had the wrong goal, not the wrong code.' },
            { label: 'Approve it. The build is green.', strong: false, reaction: 'It is green because the check is gone. The bug ships.' }
          ]
        }
      }
    ]
  },
  {
    title: 'Build and deploy',
    samples: [
      {
        id: 'evals', title: 'Run answer evaluations', detail: 'Use the test cases to measure answer quality.', from: ['tests'], prerequisite: 'Requires test cases',
        scenario: {
          prompt: 'The evaluation says 82% of answers are correct. What happens next?',
          options: [
            { label: 'Read the failing 18%, group them by cause, and fix the biggest group.', strong: true, reaction: 'A disciplined loop of evaluation and error analysis. That is the job.' },
            { label: 'Adjust the prompt until the number goes up.', strong: false, reaction: 'You are tuning to the score without knowing what is broken.' }
          ]
        }
      },
      {
        id: 'pilot', title: 'Stage a pilot rollout', detail: 'Start with a small group and set rollback criteria.', from: ['tests', 'patch'],
        scenario: {
          prompt: 'The assistant is ready for real learners. How do you release it?',
          options: [
            { label: 'Turn it on for everyone and watch the support inbox.', strong: false, reaction: 'If it misleads learners, all of them get it at once.' },
            { label: 'One course, 5% of learners, and a rollback rule if wrong answers pass 2%.', strong: true, reaction: 'A small audience and a clear exit. You can ship with confidence.' }
          ]
        }
      }
    ]
  }
];

const roles = [
  { title: 'AI Application Engineer', marker: 'A', requires: ['retrieval', 'evals'] },
  { title: 'AI Reliability Engineer', marker: 'R', requires: ['handoff', 'pilot'] }
];

const routeStyles = {
  closed: { color: '#2b2937', width: 2, dash: [] },
  idle: { color: '#575268', width: 2, dash: [] },
  preview: { color: '#b6a1fb', width: 2.5, dash: [1, 7] },
  available: { color: '#b6a1fb', width: 3, dash: [6, 9] },
  submitted: { color: '#81cda2', width: 4, dash: [] }
};
const routeDrawOrder = ['closed', 'idle', 'preview', 'available', 'submitted'];
const routePortRadius = 5;
const routeDrawDuration = 500;
const letterStamps = { senior: 'Senior offer', offer: 'Offer', declined: 'Not this round' };
const startStatus = ['Your move', 'Pick an available work sample, then answer its question to spend one turn.'];
const previewHint = 'Hover over an available card to see what it opens and closes.';
const previewLabels = { opens: 'Would open', closes: 'Would close' };

const samples = new Map(stages.flatMap((stage, turn) => stage.samples.map(sample => [sample.id, { ...sample, turn }])));
const board = document.querySelector('#map');
const canvas = document.querySelector('#routes');
const stagesContainer = document.querySelector('#stages');
const rolesContainer = document.querySelector('#role-group');
const requirements = document.querySelector('#requirements');
const postingTitle = document.querySelector('#posting-title');
const postingProgress = document.querySelector('#posting-progress');
const letter = document.querySelector('#letter');
const letterStamp = document.querySelector('#letter-stamp');
const letterHeading = document.querySelector('#letter-heading');
const letterBody = document.querySelector('#letter-body');
const letterRoute = document.querySelector('#letter-route');
const letterTip = document.querySelector('#letter-tip');
const letterSwitch = document.querySelector('#letter-switch');
const status = document.querySelector('#status');
const desk = document.querySelector('#desk');
const routePreview = document.querySelector('#route-preview');
const routePreviewText = document.querySelector('#route-preview-text');
const scenario = document.querySelector('#scenario');
const scenarioPrompt = document.querySelector('#scenario-prompt');
const scenarioOptions = document.querySelector('#scenario-options');
const turnCount = document.querySelector('#turn-count');
const turnTrack = document.querySelector('#turn-track');
const narrowMap = window.matchMedia('(max-width: 640px)');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const sampleButtons = new Map();
const selectedSamples = [];
const sampleAnswers = new Map();
let selectedRole = roles[0];
let openSampleId = null;
let hoveredSampleId = null;
let renderedScenarioId = null;
let routeAnimationFrame = 0;
let routeDrawStartTime = -Infinity;

function setStatus(title, detail, result = '') {
  document.querySelector('#status-title').textContent = title;
  document.querySelector('#status-detail').textContent = detail;
  desk.dataset.result = result;
}

// Announces a game moment as an "offer:<name>" event on document, so add-ons such as the avatar can react
// without touching game logic.
function announce(eventName, detail = {}) {
  document.dispatchEvent(new CustomEvent(`offer:${eventName}`, { detail }));
}

function joinTitles(items) {
  return items.map(item => item.title).join(' and ');
}

function getSampleState(sample) {
  if (selectedSamples.includes(sample.id)) return ['submitted', sampleAnswers.get(sample.id).strong ? 'Strong sample' : 'Weak sample'];
  if (sample.turn < selectedSamples.length) return ['locked', 'Turn closed'];

  const previousSample = selectedSamples[sample.turn - 1];
  const blocked = sample.from.length > 0 && !sample.from.includes(previousSample);
  if (sample.turn > selectedSamples.length || blocked) {
    return ['locked', sample.prerequisite ?? `Opens on turn ${sample.turn + 1}`];
  }
  return ['available', 'Available'];
}

// The available card whose consequences are on show: the hovered or focused one, otherwise the one being answered.
function getPreviewSample() {
  const sample = samples.get(hoveredSampleId ?? openSampleId);
  return sample && getSampleState(sample)[0] === 'available' ? sample : null;
}

function getNextTurnEffects(sample) {
  const nextStage = stages[sample.turn + 1];
  if (!nextStage) return { opens: [], closes: [] };

  const opens = nextStage.samples.filter(next => next.from.length === 0 || next.from.includes(sample.id));
  const closes = nextStage.samples.filter(next => !opens.includes(next));
  return { opens, closes };
}

function describePreview(sample, opens, closes) {
  const required = selectedRole.requires.includes(sample.id) ? ` Required for ${selectedRole.title}.` : '';
  if (sample.turn === stages.length - 1) return `${sample.title} is your final move.${required}`;

  const closed = closes.length ? ` Closes ${joinTitles(closes)}.` : ' Closes nothing.';
  return `${sample.title} opens ${joinTitles(opens)}.${closed}${required}`;
}

// Samples already submitted, plus those that can still be reached from the current position.
function getReachableSampleIds() {
  const reachable = new Set(selectedSamples);
  let frontier = selectedSamples.slice(-1);
  for (const stage of stages.slice(selectedSamples.length)) {
    frontier = stage.samples
      .filter(sample => sample.from.length === 0 || sample.from.some(id => frontier.includes(id)))
      .map(sample => sample.id);
    for (const id of frontier) reachable.add(id);
  }
  return reachable;
}

function getRouteState(source, target) {
  const currentTurn = selectedSamples.length;
  const targetIndex = selectedSamples.indexOf(target);
  if (targetIndex > 0 && selectedSamples[targetIndex - 1] === source) return 'submitted';
  if (sampleButtons.get(target).dataset.state === 'available' && selectedSamples.at(-1) === source) return 'available';
  if (getPreviewSample()?.id === source) return 'preview';

  const sourceSkipped = samples.get(source).turn < currentTurn && !selectedSamples.includes(source);
  const targetDecided = samples.get(target).turn < currentTurn;
  return sourceSkipped || targetDecided ? 'closed' : 'idle';
}

// A curve is a cubic Bézier given as [startX, startY, control1X, control1Y, control2X, control2Y, endX, endY].
function strokeCurve(context, curvePoints, style, dash, dashOffset) {
  const [startX, startY, ...controlAndEndPoints] = curvePoints;
  context.strokeStyle = style.color;
  context.lineWidth = style.width;
  context.setLineDash(dash);
  context.lineDashOffset = dashOffset;
  context.beginPath();
  context.moveTo(startX, startY);
  context.bezierCurveTo(...controlAndEndPoints);
  context.stroke();
}

function getCurveLength(curvePoints) {
  const [startX, startY, control1X, control1Y, control2X, control2Y, endX, endY] = curvePoints;
  const segmentCount = 16;
  let length = 0;
  let previousX = startX;
  let previousY = startY;
  for (let segment = 1; segment <= segmentCount; segment++) {
    const travelled = segment / segmentCount;
    const remaining = 1 - travelled;
    const x = remaining ** 3 * startX + 3 * remaining ** 2 * travelled * control1X + 3 * remaining * travelled ** 2 * control2X + travelled ** 3 * endX;
    const y = remaining ** 3 * startY + 3 * remaining ** 2 * travelled * control1Y + 3 * remaining * travelled ** 2 * control2Y + travelled ** 3 * endY;
    length += Math.hypot(x - previousX, y - previousY);
    previousX = x;
    previousY = y;
  }
  return length;
}

// Redraws itself every frame while a dashed or growing route is showing.
function drawRoutes() {
  const context = canvas.getContext('2d');
  if (!context) return;

  const bounds = board.getBoundingClientRect();
  const pixelRatio = window.devicePixelRatio || 1;
  const canvasWidth = Math.round(bounds.width * pixelRatio);
  const canvasHeight = Math.round(bounds.height * pixelRatio);
  if (canvas.width !== canvasWidth || canvas.height !== canvasHeight) {
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
  }
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  context.clearRect(0, 0, bounds.width, bounds.height);
  context.lineCap = 'round';
  const vertical = narrowMap.matches;
  const animated = !reducedMotion.matches;

  const routes = Array.from(samples.values()).flatMap(sample => sample.from.map(source => ({ source, target: sample.id, state: getRouteState(source, sample.id) })));
  routes.sort((first, second) => routeDrawOrder.indexOf(first.state) - routeDrawOrder.indexOf(second.state));

  const drawProgress = animated ? Math.min(1, (performance.now() - routeDrawStartTime) / routeDrawDuration) : 1;

  for (const { source, target, state } of routes) {
    const start = sampleButtons.get(source).getBoundingClientRect();
    const end = sampleButtons.get(target).getBoundingClientRect();
    const style = routeStyles[state];
    const dashLength = style.dash.reduce((total, segment) => total + segment, 0);
    let curvePoints;
    if (vertical) {
      const startX = start.left - bounds.left + start.width / 2;
      const endX = end.left - bounds.left + end.width / 2;
      const startY = start.bottom - bounds.top;
      const endY = end.top - bounds.top;
      const middle = (startY + endY) / 2;
      curvePoints = [startX, startY, startX, middle, endX, middle, endX, endY];
    } else {
      const startX = start.right - bounds.left;
      const endX = end.left - bounds.left;
      const startY = start.top - bounds.top + start.height / 2;
      const endY = end.top - bounds.top + end.height / 2;
      const middle = (startX + endX) / 2;
      curvePoints = [startX, startY, middle, startY, middle, endY, endX, endY];
    }

    // The route just travelled grows from its source to its target instead of appearing at once.
    const growing = drawProgress < 1 && state === 'submitted' && target === selectedSamples.at(-1);
    if (growing) {
      const curveLength = getCurveLength(curvePoints);
      strokeCurve(context, curvePoints, routeStyles.idle, [], 0);
      strokeCurve(context, curvePoints, style, [curveLength * drawProgress, curveLength], 0);
    } else {
      strokeCurve(context, curvePoints, style, style.dash, animated && dashLength ? -(performance.now() / 45) % dashLength : 0);
    }

    context.fillStyle = style.color;
    context.beginPath();
    context.arc(curvePoints[0], curvePoints[1], routePortRadius, 0, Math.PI * 2);
    context.arc(curvePoints[6], curvePoints[7], routePortRadius, 0, Math.PI * 2);
    context.fill();
  }

  cancelAnimationFrame(routeAnimationFrame);
  if (animated && (drawProgress < 1 || routes.some(route => routeStyles[route.state].dash.length > 0))) {
    routeAnimationFrame = requestAnimationFrame(drawRoutes);
  }
}

function render() {
  const currentTurn = selectedSamples.length;
  const remaining = stages.length - currentTurn;
  turnCount.textContent = `${remaining} ${remaining === 1 ? 'turn' : 'turns'} left`;
  for (const [index, tick] of Array.from(turnTrack.children).entries()) {
    tick.classList.toggle('used', index < currentTurn);
    tick.classList.toggle('current', index === currentTurn);
  }

  for (const [index, button] of Array.from(rolesContainer.children).entries()) {
    button.setAttribute('aria-pressed', String(roles[index] === selectedRole));
    button.disabled = currentTurn > 0;
  }

  const reachable = getReachableSampleIds();
  const strongRequirements = selectedRole.requires.filter(id => sampleAnswers.get(id)?.strong);
  postingTitle.textContent = selectedRole.title;
  postingProgress.textContent = `${strongRequirements.length} of ${selectedRole.requires.length} strong samples`;

  requirements.replaceChildren(...selectedRole.requires.map(id => {
    const item = document.createElement('li');
    const indicator = document.createElement('span');
    const text = document.createElement('span');
    const sample = samples.get(id);
    const complete = strongRequirements.includes(id);
    let problem = '';
    if (sampleAnswers.has(id) && !complete) problem = 'Weak sample';
    else if (sample.turn < currentTurn && !complete) problem = 'Missed';
    else if (!reachable.has(id)) problem = 'Out of reach';

    indicator.className = 'requirement-mark';
    indicator.setAttribute('aria-hidden', 'true');
    indicator.classList.toggle('complete', complete);
    indicator.classList.toggle('missing', problem !== '');
    indicator.textContent = complete ? '✓' : '×';
    text.textContent = sample.title;
    if (problem) {
      const note = document.createElement('span');
      note.className = 'requirement-note';
      note.textContent = problem;
      text.append(note);
    }
    item.setAttribute('aria-label', `${sample.title}, ${complete ? 'strong sample' : problem || 'pending'}`);
    item.append(indicator, text);
    return item;
  }));

  for (const [index, stage] of Array.from(stagesContainer.children).entries()) {
    stage.classList.toggle('active', index === currentTurn);
    stage.classList.toggle('finished', index < currentTurn);
  }

  const previewSample = getPreviewSample();
  const effects = previewSample ? getNextTurnEffects(previewSample) : { opens: [], closes: [] };
  for (const [id, sample] of samples) {
    const button = sampleButtons.get(id);
    const [state, label] = getSampleState(sample);
    let preview = '';
    if (effects.opens.some(next => next.id === id)) preview = 'opens';
    else if (effects.closes.some(next => next.id === id)) preview = 'closes';

    button.dataset.state = state;
    button.dataset.quality = sampleAnswers.has(id) ? (sampleAnswers.get(id).strong ? 'strong' : 'weak') : '';
    button.dataset.open = String(id === openSampleId);
    button.dataset.preview = preview;
    button.setAttribute('aria-disabled', String(state !== 'available'));
    button.querySelector('.sample-state').textContent = previewLabels[preview] ?? label;
  }

  routePreview.hidden = remaining === 0;
  routePreviewText.textContent = previewSample ? describePreview(previewSample, effects.opens, effects.closes) : previewHint;
  renderScenario();
  drawRoutes();
}

function renderScenario() {
  const sample = samples.get(openSampleId);
  scenario.hidden = !sample;
  if (openSampleId === renderedScenarioId) return;

  renderedScenarioId = openSampleId;
  if (!sample) return;

  scenarioPrompt.textContent = sample.scenario.prompt;
  scenarioOptions.replaceChildren(...sample.scenario.options.map(option => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'scenario-option';
    button.textContent = option.label;
    button.addEventListener('click', event => takeTurn(sample, option, event.detail === 0));
    return button;
  }));
}

function setHoveredSample(id) {
  if (hoveredSampleId === id) return;
  hoveredSampleId = id;
  render();
}

function openSample(sample, byKeyboard) {
  if (selectedSamples.length === stages.length) return;

  const [state, reason] = getSampleState(sample);
  if (state === 'submitted') return;
  if (state === 'locked') {
    openSampleId = null;
    render();
    setStatus('Locked move', `${sample.title} · ${reason}. No turn spent.`);
    announce('locked', { sample: sample.title, reason });
    return;
  }

  openSampleId = sample.id;
  render();
  setStatus(sample.title, 'Choose an answer to submit this work sample. It costs one turn.', 'open');
  announce('open', { sample: sample.title, prompt: sample.scenario.prompt });
  if (byKeyboard) scenarioOptions.querySelector('button').focus();
  else scenario.scrollIntoView({ block: 'nearest', behavior: reducedMotion.matches ? 'auto' : 'smooth' });
}

function takeTurn(sample, option, byKeyboard) {
  if (getSampleState(sample)[0] !== 'available') return;

  selectedSamples.push(sample.id);
  sampleAnswers.set(sample.id, option);
  openSampleId = null;
  hoveredSampleId = null;
  routeDrawStartTime = performance.now();
  render();
  announce('answer', {
    sample: sample.title,
    strong: option.strong,
    reaction: option.reaction,
    turnsLeft: stages.length - selectedSamples.length
  });

  if (selectedSamples.length === stages.length) {
    finishGame();
    return;
  }

  const nextStage = stages[selectedSamples.length];
  setStatus(
    option.strong ? 'Strong sample' : 'Weak sample',
    `Hiring manager: “${option.reaction}” Now choose a work sample in ${nextStage.title.toLowerCase()}.`,
    option.strong ? 'strong' : 'weak'
  );
  if (byKeyboard) document.querySelector('.sample[data-state="available"]').focus();
}

function showLetter(tier, missing) {
  const otherRole = roles.find(role => role !== selectedRole);
  let heading = selectedRole.title;
  let body = 'Both work samples this role required were strong. We would like you to join the team.';
  let tip = 'Make all four samples strong to earn a senior offer.';
  if (tier === 'senior') {
    heading = `Senior ${selectedRole.title}`;
    body = 'Four strong work samples in four turns. We would like you to join at the senior level.';
    tip = '';
  } else if (tier === 'declined') {
    const gaps = missing.map(id => `${samples.get(id).title} (${sampleAnswers.has(id) ? 'weak sample' : 'not submitted'})`).join(' and ');
    body = `We can’t make an offer this round. Still needed: ${gaps}.`;
    tip = 'Read the job posting and preview each card before you spend a turn.';
  }

  letter.dataset.tier = tier;
  letterStamp.textContent = letterStamps[tier];
  letterHeading.textContent = heading;
  letterBody.textContent = body;
  letterTip.textContent = tip;
  letterSwitch.textContent = `Try ${otherRole.title}`;
  letterRoute.replaceChildren(...selectedSamples.map(id => {
    const answer = sampleAnswers.get(id);
    const item = document.createElement('li');
    const title = document.createElement('strong');
    const quality = document.createElement('span');
    const note = document.createElement('span');
    title.textContent = samples.get(id).title;
    quality.className = 'letter-quality';
    quality.dataset.quality = answer.strong ? 'strong' : 'weak';
    quality.textContent = answer.strong ? 'Strong' : 'Weak';
    note.className = 'letter-note';
    note.textContent = `“${answer.reaction}”`;
    item.append(title, quality);
    if (selectedRole.requires.includes(id)) {
      const required = document.createElement('span');
      required.className = 'letter-required';
      required.textContent = 'Required';
      item.append(required);
    }
    item.append(note);
    return item;
  }));
  letter.showModal();
}

function finishGame() {
  const missing = selectedRole.requires.filter(id => !sampleAnswers.get(id)?.strong);
  const allStrong = selectedSamples.every(id => sampleAnswers.get(id).strong);
  let tier = 'offer';
  if (missing.length) tier = 'declined';
  else if (allStrong) tier = 'senior';

  if (tier === 'declined') {
    setStatus('No offer this round', `Missing for ${selectedRole.title} · ${joinTitles(missing.map(id => samples.get(id)))}.`, 'declined');
  } else if (tier === 'senior') {
    setStatus('Senior offer earned', `Four strong samples in four turns as ${selectedRole.title}.`, 'offer');
  } else {
    setStatus('Offer earned', `You completed the ${selectedRole.title} portfolio in four turns.`, 'offer');
  }
  announce('end', { tier, role: selectedRole.title });
  showLetter(tier, missing);
}

function restartGame() {
  selectedSamples.length = 0;
  sampleAnswers.clear();
  openSampleId = null;
  hoveredSampleId = null;
  render();
  setStatus(...startStatus);
  announce('start', { role: selectedRole.title });
}

function createBoard() {
  for (const role of roles) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'role';
    const marker = document.createElement('span');
    marker.className = 'role-marker';
    marker.setAttribute('aria-hidden', 'true');
    marker.textContent = role.marker;
    button.append(marker, role.title);
    button.addEventListener('click', () => {
      selectedRole = role;
      openSampleId = null;
      render();
      setStatus(...startStatus);
      announce('start', { role: selectedRole.title });
    });
    rolesContainer.append(button);
  }

  for (const [index, stage] of stages.entries()) {
    const tick = document.createElement('span');
    tick.className = 'turn-tick';
    turnTrack.append(tick);

    const column = document.createElement('section');
    column.className = 'stage';
    const heading = document.createElement('h3');
    heading.className = 'stage-heading';
    const number = document.createElement('span');
    number.className = 'stage-number';
    number.textContent = index + 1;
    heading.append(number, stage.title);
    column.append(heading);

    for (const { id } of stage.samples) {
      const sample = samples.get(id);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'sample';
      const title = document.createElement('span');
      title.className = 'sample-title';
      title.textContent = sample.title;
      const detail = document.createElement('span');
      detail.className = 'sample-detail';
      detail.textContent = sample.detail;
      const badge = document.createElement('span');
      badge.className = 'sample-state';
      button.append(title, detail, badge);
      button.addEventListener('click', event => openSample(sample, event.detail === 0));
      for (const eventName of ['mouseenter', 'focus']) button.addEventListener(eventName, () => setHoveredSample(id));
      for (const eventName of ['mouseleave', 'blur']) button.addEventListener(eventName, () => setHoveredSample(null));
      sampleButtons.set(id, button);
      column.append(button);
    }
    stagesContainer.append(column);
  }
}

createBoard();
document.querySelector('#restart').addEventListener('click', restartGame);
document.querySelector('#letter-close').addEventListener('click', () => letter.close());
document.querySelector('#letter-replay').addEventListener('click', () => {
  letter.close();
  restartGame();
});
letterSwitch.addEventListener('click', () => {
  letter.close();
  selectedRole = roles.find(role => role !== selectedRole);
  restartGame();
});
new ResizeObserver(drawRoutes).observe(board);
narrowMap.addEventListener('change', drawRoutes);
reducedMotion.addEventListener('change', drawRoutes);
render();
announce('start', { role: selectedRole.title });
