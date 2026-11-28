import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Presentation, PresentationFile } from '@oai/artifact-tool';

const workspaceDir = 'C:/Users/Orange/Desktop/masterPeace/CodeCoach';
const buildDir = path.join(workspaceDir, '.smart-coach-deck-build/493b21fe-cc4c-4c38-a3c6-fb4aeccd6bed');
const skillDir = 'C:/Users/Orange/.codex/plugins/cache/openai-primary-runtime/presentations/26.1123.11515/skills/presentations';
const finalPath = path.join(workspaceDir, 'deliverables/Smart_Coach_Overview.pptx');
const candidatePath = path.join(buildDir, 'candidate.pptx');
const fontFamily = 'Arial';
const W = 1280, H = 720;
const C = {
  bg: '#08111F', panel: '#111D31', panel2: '#16263D', line: '#2A3B54',
  white: '#F4F7FC', muted: '#B0BED1', subtle: '#7488A3', cyan: '#69D7E6',
  blue: '#7894FF', green: '#63D8B5', purple: '#B29CFF', amber: '#FFC96B'
};
const noLine = { style: 'solid', fill: 'none', width: 0 };
const pres = Presentation.create({ slideSize: { width: W, height: H } });
const asset = (folder, name) => path.join(workspaceDir, folder, name);
const img = (name) => asset('assets/images', name);
const logo = asset('assets/icons', 'Brand_logo.png');

function box(s, name, x, y, w, h, fill = C.panel, stroke = C.line, radius = 'rounded-xl') {
  return s.shapes.add({ geometry: 'roundRect', name, position: { left: x, top: y, width: w, height: h }, fill, line: { style: 'solid', fill: stroke, width: 1 }, borderRadius: radius });
}
function rule(s, name, x, y, w, h = 2, fill = C.line) {
  return s.shapes.add({ geometry: 'rect', name, position: { left: x, top: y, width: w, height: h }, fill, line: noLine });
}
function text(s, name, x, y, w, h, value, opt = {}) {
  const sh = s.shapes.add({ geometry: 'textbox', name, position: { left: x, top: y, width: w, height: h }, fill: 'none', line: noLine });
  sh.text = value;
  sh.text.style = {
    typeface: fontFamily, fontSize: opt.size || '20pt', bold: !!opt.bold,
    color: opt.color || C.white, alignment: opt.align || 'left',
    verticalAlignment: opt.valign || 'top', wrap: 'square', autoFit: 'shrinkText', insets: 0
  };
  return sh;
}
function pill(s, name, x, y, w, label, accent = C.cyan) {
  box(s, name + '-surface', x, y, w, 36, '#17263B', '#29425A', 'rounded-full');
  text(s, name + '-text', x + 8, y + 2, w - 16, 32, label, { size: '12pt', bold: true, color: accent, align: 'center', valign: 'middle' });
}
function header(s, section, title, number) {
  s.background.fill = C.bg;
  text(s, 'section-label', 72, 42, 900, 28, section.toUpperCase(), { size: '12pt', bold: true, color: C.cyan, valign: 'middle' });
  text(s, 'slide-title', 72, 80, 1136, 78, title, { size: '42pt', bold: true, color: C.white, valign: 'middle' });
  rule(s, 'footer-rule', 72, 669, 1136, 1, C.line);
  text(s, 'footer-brand', 72, 679, 800, 24, 'SMART COACH  /  PROJECT OVERVIEW', { size: '10pt', bold: true, color: C.subtle, valign: 'middle' });
  text(s, 'footer-number', 1154, 679, 54, 24, String(number).padStart(2, '0'), { size: '10pt', color: C.subtle, align: 'right', valign: 'middle' });
}
async function addImage(s, name, file, contentType, alt, x, y, w, h, fit = 'cover') {
  const bytes = new Uint8Array(await fs.readFile(file));
  return s.images.add({ name, blob: bytes, contentType, alt, fit, position: { left: x, top: y, width: w, height: h }, geometry: 'roundRect', borderRadius: 'rounded-xl' });
}

// 1. Cover
{
  const s = pres.slides.add(); s.background.fill = C.bg;
  await addImage(s, 'project-logo', logo, 'image/png', 'CodeCoach project logo', 72, 54, 188, 62, 'contain');
  rule(s, 'cover-accent', 72, 151, 64, 4, C.cyan);
  text(s, 'cover-eyebrow', 72, 180, 480, 32, 'PROJECT OVERVIEW', { size: '14pt', bold: true, color: C.cyan, valign: 'middle' });
  text(s, 'cover-title', 72, 226, 540, 100, 'Smart Coach', { size: '58pt', bold: true, color: C.white, valign: 'middle' });
  text(s, 'cover-subtitle', 72, 344, 505, 124, 'AI-powered frontend practice through real website challenges, clear feedback, and peer learning.', { size: '22pt', color: C.muted });
  pill(s, 'cover-tag-1', 72, 500, 195, 'AI-GENERATED CHALLENGES', C.cyan);
  pill(s, 'cover-tag-2', 281, 500, 156, 'PEER EVALUATION', C.green);
  box(s, 'cover-image-frame', 650, 139, 558, 390, C.panel, C.line, 'rounded-2xl');
  await addImage(s, 'cover-reference-site', img('E_Commerce_Product_Page.jpg'), 'image/jpeg', 'Example frontend website used as a practice reference', 666, 155, 526, 350);
  text(s, 'cover-caption', 666, 515, 526, 28, 'A website reference becomes a focused practice challenge.', { size: '13pt', color: C.muted, valign: 'middle' });
  rule(s, 'cover-footer-rule', 72, 669, 1136, 1, C.line);
  text(s, 'cover-footer', 72, 679, 900, 24, 'PRACTICE  /  REVIEW  /  IMPROVE  /  SHARE', { size: '10pt', bold: true, color: C.subtle, valign: 'middle' });
}

// 2. Learning model
{
  const s = pres.slides.add(); header(s, '01  /  LEARNING MODEL', 'Start with a website, not a blank page', 2);
  box(s, 'reference-image-frame', 72, 194, 538, 340, C.panel, C.line, 'rounded-2xl');
  await addImage(s, 'reference-image', img('Responsive_Portfolio.jpg'), 'image/jpeg', 'Example website reference for frontend practice', 88, 210, 506, 308);
  text(s, 'image-caption', 88, 542, 506, 30, 'Example reference: a responsive portfolio page', { size: '13pt', color: C.muted, valign: 'middle' });
  text(s, 'learning-copy', 660, 198, 548, 138, 'Bring a public website URL or upload a screenshot. Smart Coach turns the reference into a practical frontend exercise that developers can build and review.', { size: '21pt' });
  text(s, 'starting-point-label', 660, 355, 500, 30, 'CHOOSE A STARTING POINT', { size: '12pt', bold: true, color: C.cyan, valign: 'middle' });
  box(s, 'url-card', 660, 398, 258, 136);
  text(s, 'url-icon', 681, 416, 50, 45, 'URL', { size: '16pt', bold: true, color: C.cyan, valign: 'middle' });
  text(s, 'url-title', 681, 466, 210, 30, 'Live website', { size: '19pt', bold: true, valign: 'middle' });
  text(s, 'url-copy', 681, 501, 220, 25, 'Use a public page as a reference.', { size: '13pt', color: C.muted, valign: 'middle' });
  box(s, 'screenshot-card', 936, 398, 272, 136);
  text(s, 'screenshot-icon', 957, 416, 50, 45, 'IMG', { size: '16pt', bold: true, color: C.purple, valign: 'middle' });
  text(s, 'screenshot-title', 957, 466, 230, 30, 'Screenshot', { size: '19pt', bold: true, valign: 'middle' });
  text(s, 'screenshot-copy', 957, 501, 230, 25, 'Upload a capture to begin.', { size: '13pt', color: C.muted, valign: 'middle' });
  pill(s, 'learning-audience', 660, 559, 272, 'MADE FOR FRONTEND DEVELOPERS', C.blue);
}

// 3. Learner journey
{
  const s = pres.slides.add(); header(s, '02  /  LEARNER JOURNEY', 'From reference to reward', 3);
  text(s, 'journey-intro', 72, 174, 1060, 40, 'A guided loop moves each challenge from an initial reference through practice and community review.', { size: '19pt', color: C.muted, valign: 'middle' });
  const steps = [
    ['01', 'Reference', 'Choose a URL or upload an image.'], ['02', 'Challenge', 'AI drafts the brief and tasks.'],
    ['03', 'Build', 'Complete each task in sequence.'], ['04', 'AI review', 'Receive a score and coaching.'],
    ['05', 'Peer review', 'Get feedback from learners.'], ['06', 'Progress', 'Earn rewards and publish.']
  ];
  const x0 = 72, y = 252, cw = 168, ch = 232, gap = 24;
  for (let i = 0; i < steps.length; i++) {
    const x = x0 + i * (cw + gap);
    if (i < steps.length - 1) rule(s, 'journey-connector-' + i, x + cw + 4, y + 108, gap - 7, 3, '#35536D');
    box(s, 'journey-step-' + i, x, y, cw, ch, i % 2 === 0 ? C.panel : '#132239');
    text(s, 'journey-number-' + i, x + 18, y + 17, 52, 35, steps[i][0], { size: '15pt', bold: true, color: C.cyan, valign: 'middle' });
    rule(s, 'journey-accent-' + i, x + 18, y + 61, 42, 3, i === 4 ? C.green : C.cyan);
    text(s, 'journey-title-' + i, x + 18, y + 82, cw - 36, 42, steps[i][1], { size: '20pt', bold: true, valign: 'middle' });
    text(s, 'journey-body-' + i, x + 18, y + 134, cw - 36, 78, steps[i][2], { size: '16pt', color: C.muted });
  }
  text(s, 'journey-note', 72, 528, 1090, 62, 'The challenge stays private until its required peer evaluations are passed.', { size: '19pt', bold: true, valign: 'middle' });
  pill(s, 'journey-tag', 72, 600, 220, 'ONE CONTINUOUS LEARNING LOOP', C.cyan);
}

// 4. Challenge generation
{
  const s = pres.slides.add(); header(s, '03  /  AI CHALLENGE GENERATION', 'AI turns references into challenges', 4);
  text(s, 'generation-intro', 72, 174, 1090, 38, 'A source website provides the context for a structured frontend exercise.', { size: '19pt', color: C.muted, valign: 'middle' });
  box(s, 'input-card', 72, 230, 350, 322);
  await addImage(s, 'generation-reference', img('Restaurant_Website.jpg'), 'image/jpeg', 'Sample restaurant site as an input reference', 89, 247, 316, 208);
  text(s, 'input-label', 90, 470, 300, 32, 'INPUT', { size: '12pt', bold: true, color: C.cyan, valign: 'middle' });
  text(s, 'input-value', 90, 503, 300, 44, 'Website URL or screenshot', { size: '18pt', bold: true, valign: 'middle' });
  box(s, 'generation-process', 449, 230, 278, 322, '#101B2E');
  text(s, 'process-label', 472, 254, 230, 30, 'AI DRAFTING', { size: '12pt', bold: true, color: C.purple, valign: 'middle' });
  box(s, 'process-step-1', 472, 310, 230, 72, C.panel2, '#33435F');
  text(s, 'process-step-1-title', 489, 321, 196, 28, 'Challenge brief', { size: '18pt', bold: true, valign: 'middle' });
  text(s, 'process-step-1-copy', 489, 350, 196, 22, 'Title, description, difficulty', { size: '12pt', color: C.muted, valign: 'middle' });
  rule(s, 'process-arrow-line', 585, 382, 3, 34, C.cyan);
  box(s, 'process-step-2', 472, 427, 230, 90, '#17263B', '#33435F');
  text(s, 'process-step-2-title', 489, 438, 196, 28, 'Three tasks', { size: '18pt', bold: true, valign: 'middle' });
  text(s, 'process-step-2-copy', 489, 469, 196, 38, 'Progressively involved practice steps', { size: '13pt', color: C.muted, valign: 'middle' });
  box(s, 'output-card', 754, 230, 454, 322, C.panel, C.line, 'rounded-2xl');
  text(s, 'output-label', 781, 254, 370, 30, 'CHALLENGE STRUCTURE', { size: '12pt', bold: true, color: C.green, valign: 'middle' });
  const outputs = [['01', 'A focused brief'], ['02', 'A selected difficulty'], ['03', 'Three progressive tasks']];
  for (let i = 0; i < outputs.length; i++) {
    const yy = 311 + i * 70;
    box(s, 'output-row-' + i, 781, yy, 397, 54, '#17263B', '#2B4059');
    text(s, 'output-index-' + i, 796, yy + 4, 46, 44, outputs[i][0], { size: '13pt', bold: true, color: C.cyan, valign: 'middle' });
    text(s, 'output-copy-' + i, 852, yy + 4, 310, 44, outputs[i][1], { size: '17pt', bold: true, valign: 'middle' });
  }
  text(s, 'vision-note', 72, 576, 1040, 40, 'Screenshot-based generation requires a vision-capable model.', { size: '17pt', color: C.muted, valign: 'middle' });
}

// 5. Sequential tasks
{
  const s = pres.slides.add(); header(s, '04  /  PRACTICAL WORK', 'Three tasks keep the work focused', 5);
  text(s, 'tasks-intro', 72, 174, 1080, 40, 'Each challenge breaks implementation into three ordered steps, with one source file submitted for each task.', { size: '19pt', color: C.muted, valign: 'middle' });
  const cards = [
    ['01', 'First task', 'Start the challenge with one focused implementation step.'],
    ['02', 'Next task', 'Unlock the next step after completing the current task.'],
    ['03', 'Final task', 'Finish the sequence and prepare the challenge for review.']
  ];
  const xs = [72, 457, 842], accents = [C.cyan, C.blue, C.purple];
  for (let i = 0; i < cards.length; i++) {
    const x = xs[i]; box(s, 'task-card-' + i, x, 248, 342, 256, C.panel, C.line, 'rounded-2xl');
    text(s, 'task-number-' + i, x + 24, 270, 68, 54, cards[i][0], { size: '25pt', bold: true, color: accents[i], valign: 'middle' });
    text(s, 'task-name-' + i, x + 24, 338, 294, 48, cards[i][1], { size: '23pt', bold: true, valign: 'middle' });
    rule(s, 'task-rule-' + i, x + 24, 399, 56, 3, accents[i]);
    text(s, 'task-description-' + i, x + 24, 423, 294, 63, cards[i][2], { size: '16pt', color: C.muted });
    if (i < 2) rule(s, 'task-connector-' + i, x + 342, 373, 43, 3, '#35536D');
  }
  box(s, 'task-note-box', 72, 540, 1112, 70, '#132239', '#29425A');
  text(s, 'task-note-label', 97, 553, 230, 44, 'SEQUENTIAL UNLOCKS', { size: '13pt', bold: true, color: C.cyan, valign: 'middle' });
  text(s, 'task-note', 347, 553, 790, 44, 'A learner works through the challenge one task at a time.', { size: '18pt', valign: 'middle' });
}

// 6. AI review
{
  const s = pres.slides.add(); header(s, '05  /  AI FEEDBACK', 'AI feedback guides each submission', 6);
  text(s, 'feedback-intro', 72, 174, 1100, 40, 'Every task receives a static source review with a score and written feedback.', { size: '19pt', color: C.muted, valign: 'middle' });
  box(s, 'score-panel', 72, 236, 455, 340, C.panel, C.line, 'rounded-2xl');
  text(s, 'score-panel-label', 102, 260, 380, 30, 'AI REVIEW SCORE', { size: '12pt', bold: true, color: C.cyan, valign: 'middle' });
  text(s, 'score-range', 102, 308, 260, 70, '0–100', { size: '40pt', bold: true, valign: 'middle' });
  text(s, 'score-context', 102, 383, 370, 42, 'A score summarizes the submitted source.', { size: '17pt', color: C.muted, valign: 'middle' });
  box(s, 'score-bar-track', 102, 453, 390, 20, '#28364B', '#28364B', 'rounded-full');
  box(s, 'score-bar-pass', 102, 453, 312, 20, C.cyan, C.cyan, 'rounded-full');
  rule(s, 'score-marker', 412, 443, 3, 39, C.white);
  text(s, 'score-marker-label', 365, 488, 104, 30, '80 threshold', { size: '12pt', bold: true, color: C.cyan, align: 'right', valign: 'middle' });
  text(s, 'score-xp', 102, 531, 382, 30, 'A passing AI review earns 10 XP once per task.', { size: '15pt', bold: true, valign: 'middle' });
  box(s, 'review-content-card', 557, 236, 651, 340, '#101B2E', C.line, 'rounded-2xl');
  text(s, 'review-content-label', 586, 260, 570, 30, 'A USEFUL REVIEW INCLUDES', { size: '12pt', bold: true, color: C.purple, valign: 'middle' });
  const reviewRows = [
    ['Score + summary', 'A short description of the result', C.white],
    ['Strengths', 'What the implementation does well', C.green],
    ['Weaknesses', 'What to improve in the next pass', C.amber]
  ];
  for (let i = 0; i < reviewRows.length; i++) {
    const yy = 309 + i * 81; box(s, 'review-row-' + i, 586, yy, 590, 62, C.panel2, '#32445F');
    text(s, 'review-title-' + i, 606, yy + 9, 205, 42, reviewRows[i][0], { size: '18pt', bold: true, color: reviewRows[i][2], valign: 'middle' });
    text(s, 'review-body-' + i, 823, yy + 9, 326, 42, reviewRows[i][1], { size: '15pt', color: C.muted, valign: 'middle' });
  }
  text(s, 'review-note', 557, 592, 640, 36, 'AI feedback and peer evaluation add different perspectives.', { size: '16pt', color: C.muted, valign: 'middle' });
}

// 7. Peer evaluation
{
  const s = pres.slides.add(); header(s, '06  /  PEER EVALUATION', 'Peers validate the implementation', 7);
  text(s, 'peer-intro', 72, 174, 1080, 40, 'Human review gives learners a second perspective and supports challenge publishing.', { size: '19pt', color: C.muted, valign: 'middle' });
  box(s, 'criteria-panel', 72, 236, 512, 324, C.panel, C.line, 'rounded-2xl');
  text(s, 'criteria-title', 100, 260, 440, 32, '10 YES / NO CRITERIA', { size: '13pt', bold: true, color: C.cyan, valign: 'middle' });
  for (let i = 0; i < 10; i++) s.shapes.add({ geometry: 'ellipse', name: 'criteria-dot-' + (i + 1), position: { left: 105 + i * 42, top: 326, width: 24, height: 24 }, fill: '#1A2B42', line: { style: 'solid', fill: C.cyan, width: 2 } });
  text(s, 'criteria-scale', 100, 378, 440, 38, 'Each check contributes 10 points to a score out of 100.', { size: '17pt', valign: 'middle' });
  rule(s, 'criteria-rule', 100, 434, 430, 1, C.line);
  text(s, 'booking-note', 100, 457, 440, 65, 'Booking a peer review costs one evaluation point. New accounts start with five.', { size: '16pt', color: C.muted });
  box(s, 'peer-pass-panel', 615, 236, 593, 324, '#101B2E', C.line, 'rounded-2xl');
  text(s, 'pass-count', 651, 258, 190, 85, '3', { size: '52pt', bold: true, color: C.green, valign: 'middle' });
  text(s, 'pass-label', 651, 347, 500, 38, 'passing peer evaluations', { size: '22pt', bold: true, valign: 'middle' });
  text(s, 'pass-threshold', 651, 396, 500, 40, 'Each score must be at least 80.', { size: '18pt', color: C.muted, valign: 'middle' });
  rule(s, 'pass-rule', 651, 454, 500, 1, C.line);
  text(s, 'publish-unlock', 651, 474, 500, 58, 'After the required passes, the challenge can be published.', { size: '17pt', valign: 'middle' });
  pill(s, 'peer-reward-pill', 72, 580, 345, 'PASSING REVIEWS ALSO EARN COINS', C.green);
}

// 8. Rewards
{
  const s = pres.slides.add(); header(s, '07  /  PROGRESS & REWARDS', 'Progress is visible. Rewards are earned.', 8);
  text(s, 'rewards-intro', 72, 174, 1080, 40, 'The platform connects practice to progress, community participation, and a rewards shop.', { size: '19pt', color: C.muted, valign: 'middle' });
  const rewards = [
    ['XP', 'Levels and progress', 'Earn 10 XP when an AI review score reaches 80 or higher.', C.cyan],
    ['COIN', 'Shop currency', 'Earn 5 coins after completing the required passing peer reviews.', C.amber],
    ['POINT', 'Peer review access', 'Spend an evaluation point to request a peer review.', C.green]
  ];
  const xs = [72, 457, 842];
  for (let i = 0; i < rewards.length; i++) {
    const x = xs[i]; box(s, 'reward-card-' + i, x, 235, 342, 270, C.panel, C.line, 'rounded-2xl');
    s.shapes.add({ geometry: 'ellipse', name: 'reward-icon-' + i, position: { left: x + 24, top: 259, width: 58, height: 58 }, fill: '#1B2D47', line: { style: 'solid', fill: rewards[i][3], width: 2 } });
    text(s, 'reward-icon-label-' + i, x + 25, 260, 56, 56, rewards[i][0], { size: i === 2 ? '10pt' : '11pt', bold: true, color: rewards[i][3], align: 'center', valign: 'middle' });
    text(s, 'reward-title-' + i, x + 24, 340, 296, 48, rewards[i][1], { size: '20pt', bold: true, valign: 'middle' });
    text(s, 'reward-copy-' + i, x + 24, 398, 294, 86, rewards[i][2], { size: '16pt', color: C.muted });
  }
  box(s, 'shop-strip', 72, 532, 1112, 86, '#132239', '#29425A');
  text(s, 'shop-title', 96, 550, 215, 45, 'REWARDS SHOP', { size: '13pt', bold: true, color: C.cyan, valign: 'middle' });
  text(s, 'shop-copy', 312, 550, 582, 45, 'Items can be priced in coins or XP. The catalog supports avatars and stickers.', { size: '17pt', valign: 'middle' });
  pill(s, 'shop-activity', 912, 555, 236, 'ACHIEVEMENTS + HISTORY', C.purple);
}

// 9. Administration
{
  const s = pres.slides.add(); header(s, '08  /  ADMINISTRATION', 'Staff can run the learning loop', 9);
  text(s, 'admin-intro', 72, 174, 1080, 40, 'Administration tools cover the content, people, reviews, and reporting behind the learner experience.', { size: '19pt', color: C.muted, valign: 'middle' });
  box(s, 'admin-image-frame', 72, 232, 732, 382, C.panel, C.line, 'rounded-2xl');
  await addImage(s, 'admin-dashboard', img('Admin_Dashboard.jpg'), 'image/jpeg', 'Admin dashboard visual from the project assets', 88, 248, 700, 350);
  text(s, 'admin-image-caption', 88, 603, 700, 24, 'Administration dashboard', { size: '12pt', color: C.muted, valign: 'middle' });
  const admin = [['Users and challenges', C.cyan], ['Appointments and evaluations', C.green], ['Shop catalog management', C.purple], ['CSV report exports', C.amber]];
  for (let i = 0; i < admin.length; i++) {
    const yy = 238 + i * 88; box(s, 'admin-feature-' + i, 841, yy, 367, 68, C.panel, C.line);
    rule(s, 'admin-feature-marker-' + i, 841, yy + 1, 4, 66, admin[i][1]);
    text(s, 'admin-feature-text-' + i, 867, yy + 7, 321, 52, admin[i][0], { size: '17pt', bold: true, valign: 'middle' });
  }
}

// 10. Platform foundation
{
  const s = pres.slides.add(); header(s, '09  /  PLATFORM FOUNDATION', 'A practical stack powers the learning loop', 10);
  text(s, 'stack-intro', 72, 174, 1100, 40, 'Smart Coach combines a server-rendered web app with a local AI workflow.', { size: '19pt', color: C.muted, valign: 'middle' });
  box(s, 'stack-ui', 72, 244, 286, 236, C.panel, C.line, 'rounded-2xl');
  text(s, 'stack-ui-label', 98, 264, 232, 30, 'WEB EXPERIENCE', { size: '12pt', bold: true, color: C.cyan, valign: 'middle' });
  text(s, 'stack-ui-title', 98, 310, 232, 46, 'Blade + Tailwind', { size: '21pt', bold: true, valign: 'middle' });
  text(s, 'stack-ui-copy', 98, 367, 232, 72, 'Learner and admin screens built with Laravel views.', { size: '16pt', color: C.muted });
  rule(s, 'stack-link-1', 358, 357, 30, 3, '#35536D');
  box(s, 'stack-app', 389, 244, 430, 236, '#14233A', '#344A65', 'rounded-2xl');
  text(s, 'stack-app-label', 417, 264, 368, 30, 'APPLICATION', { size: '12pt', bold: true, color: C.blue, valign: 'middle' });
  text(s, 'stack-app-title', 417, 310, 368, 46, 'Laravel 12  /  PHP 8.2', { size: '21pt', bold: true, valign: 'middle' });
  text(s, 'stack-app-copy', 417, 367, 368, 72, 'Challenge workflows, reviews, profiles, shop, and administration.', { size: '16pt', color: C.muted });
  rule(s, 'stack-link-2', 819, 357, 30, 3, '#35536D');
  box(s, 'stack-ai', 850, 244, 358, 236, C.panel, C.line, 'rounded-2xl');
  text(s, 'stack-ai-label', 878, 264, 300, 30, 'LOCAL AI', { size: '12pt', bold: true, color: C.purple, valign: 'middle' });
  text(s, 'stack-ai-title', 878, 310, 300, 46, 'Ollama + Vizra ADK', { size: '20pt', bold: true, valign: 'middle' });
  text(s, 'stack-ai-copy', 878, 367, 300, 72, 'Supports challenge generation and source review.', { size: '16pt', color: C.muted });
  box(s, 'stack-storage', 72, 513, 438, 76, '#132239', '#29425A');
  text(s, 'stack-storage-label', 97, 528, 388, 44, 'DATA  /  SQLite by default', { size: '16pt', bold: true, valign: 'middle' });
  box(s, 'stack-auth', 530, 513, 364, 76, '#132239', '#29425A');
  text(s, 'stack-auth-label', 553, 528, 320, 44, 'ADMIN API  /  Sanctum', { size: '16pt', bold: true, valign: 'middle' });
  box(s, 'stack-close', 914, 513, 294, 76, '#132239', '#29425A');
  text(s, 'stack-close-label', 934, 528, 256, 44, 'PRACTICE → IMPROVE', { size: '15pt', bold: true, color: C.cyan, align: 'center', valign: 'middle' });
}

await fs.mkdir(buildDir, { recursive: true });
for (let i = 0; i < pres.slides.items.length; i++) {
  const blob = await pres.export({ slide: pres.slides.items[i], format: 'png', scale: 1 });
  await fs.writeFile(path.join(buildDir, 'slide-' + String(i + 1).padStart(2, '0') + '.png'), new Uint8Array(await blob.arrayBuffer()));
}
const montage = await pres.export({ format: 'webp', montage: true, scale: 0.35 });
await fs.writeFile(path.join(buildDir, 'montage.webp'), new Uint8Array(await montage.arrayBuffer()));
await (await PresentationFile.exportPptx(pres)).save(candidatePath);

const { finalizePresentation } = await import(pathToFileURL(path.join(skillDir, 'container_tools/artifact_tool_utils.mjs')).href);
const result = await finalizePresentation({
  explicitTotalSlideCount: 10,
  requiredNativeTableOwnerSlides: [],
  requiredNativeChartOwnerSlides: [],
  workspaceDir,
  candidatePath,
  finalPath,
  pythonExecutable: 'C:/Users/Orange/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe',
  integrityValidatorPath: path.join(skillDir, 'container_tools/inspect_presentation_package_integrity.py'),
  layoutValidatorPath: path.join(skillDir, 'container_tools/inspect_presentation_layout_geometry.py'),
  layoutArgs: ['--expected-slide-size-emu', '12192000,6858000', '--validate-bullet-geometry', '--validate-heading-fit'],
  fontPolicy: { basis: 'design', families: [fontFamily] },
  verifyArtifactToolImport: true,
  receiptPath: path.join(buildDir, 'validation.json')
});
console.log(JSON.stringify({ slideCount: pres.slides.items.length, fontFamily, finalPath, result }));
