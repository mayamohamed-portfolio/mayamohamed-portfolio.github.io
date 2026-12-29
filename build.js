#!/usr/bin/env node
/* Builds index.html from index.template.html + assets/data/sections.json.
   Adding a project or a section: add one object to assets/data/sections.json
   (title, chip, tracks, icon, door, summary, role, skills, media, detail, line)
   and run `node build.js`. Nothing else has to move. */
const fs = require('fs');
const path = require('path');
const root = __dirname;
const data = JSON.parse(fs.readFileSync(path.join(root, 'assets/data/sections.json'), 'utf8'));
const template = fs.readFileSync(path.join(root, 'index.template.html'), 'utf8');

function coverFrom(media) {
  const hero = (media || '').match(/<figure class="case__hero">\s*<img[^>]*>/);
  const img = hero ? hero[0] : ((media || '').match(/<img[^>]*>/) || [])[0];
  if (!img) return null;
  const src = (img.match(/src="([^"]+)"/) || [])[1];
  const alt = (img.match(/alt="([^"]*)"/) || [])[1] || '';
  return src ? { src, alt } : null;
}

function intro(sec) {
  if (!sec.summary) return '';
  const cover = coverFrom(sec.media);
  const skills = (sec.skills || []).map(s => '<li>' + s + '</li>').join('');
  return [
    '      <div class="case__intro reveal in">',
    '        <p class="case__summary">' + sec.summary + '</p>',
    sec.role ? '        <p class="case__role"><b>My role</b> ' + sec.role + '</p>' : '',
    skills ? '        <ul class="case__skills">' + skills + '</ul>' : '',
    cover ? '        <figure class="case__coverfig"><img src="' + cover.src + '" alt="' + cover.alt + '" loading="eager" fetchpriority="high" /></figure>' : '',
    '        <button class="case__open" type="button" data-open-project="' + sec.id + '">View project <span aria-hidden="true">&#8594;</span></button>',
    '      </div>'
  ].filter(Boolean).join('\n');
}

function renderSection(sec) {
  if (sec.kind === 'certs') {
    return '<div class="certs-sec" id="' + sec.id + '">\n' + (sec.media || '') + '\n</div>';
  }
  const cls = sec.kind === 'case' ? 'workgroup case' : 'workgroup';
  const track = (sec.tracks && sec.tracks.length) ? ' data-track="' + sec.tracks.join(' ') + '"' : '';
  let html = '<div class="' + cls + '" id="' + sec.id + '"' + track + '>\n';
  if (sec.title) html += '      <h3 class="workgroup__title">' + sec.title + '</h3>\n';
  if (sec.kind === 'case') html += intro(sec);
  html += (sec.media || '') + '\n';
  if (sec.detail) html += sec.detail + '\n';
  if (sec.line) html += sec.line + '\n';
  html += '</div>';
  return html;
}

function doorTile(kind, id, label, sub, iconKey) {
  const icon = (data.icons && data.icons[iconKey]) || '';
  const attr = kind === 'track' ? 'data-track-pick="' + id + '"' : 'data-jump="' + id + '"';
  return [
    '      <li class="reveal">',
    '        <button class="door" type="button" ' + attr + '>',
    '          <span class="door__icon" aria-hidden="true">' + icon + '</span>',
    '          <span class="door__label">' + label + '</span>',
    '          <span class="door__sub">' + sub + '</span>',
    '        </button>',
    '      </li>'
  ].join('\n');
}

const doors = [
  '    <ul class="doors__grid">',
  [
    ...data.tracks.map(t => doorTile('track', t.id, t.label, t.sub, t.icon)),
    ...data.sections.filter(s => s.door).map(s => doorTile('jump', s.id, s.door.label, s.door.sub, s.icon))
  ].join('\n'),
  '    </ul>'
].join('\n');

const work = data.sections.filter(s => s.kind !== 'certs').map(renderSection).join('\n\n');
const certs = data.sections.filter(s => s.kind === 'certs').map(renderSection).join('\n\n');

const out = template
  .replace('<!--DOORS-->', () => doors)
  .replace('<!--WORK_SECTIONS-->', () => work)
  .replace('<!--CERT_SECTION-->', () => certs);

fs.writeFileSync(path.join(root, 'index.html'), out);
console.log('built index.html —', out.length, 'chars,', data.sections.length, 'sections,', data.tracks.length, 'tracks');
