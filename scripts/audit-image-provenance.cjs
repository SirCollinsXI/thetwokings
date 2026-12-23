#!/usr/bin/env node
'use strict';

// Local evidence inventory, not copyright/publication clearance.
// --write saves the report; no argument (or --check) verifies exact regeneration.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const ROOT = path.resolve(__dirname, '..');
const REPORT = 'docs/image-provenance.json';
const SOURCE_COMMIT = 'fb754ff81383030e585f9f59e308bfddd82f613c';
const AUDIT_DATE = '2026-12-07';
const REPOSITORY = 'https://github.com/SirCollinsXI/thetwokings';
const MONSTER_REVIEW_DOCUMENT = 'docs/monster-saga-hinweis-abnahme.md';
const IMAGE_EXTENSION = /\.(?:svg|png|webp|jpe?g|gif|ico|avif|bmp)$/i;
const VOCABULARY_SOURCES = ['wilson-lexicon.js', 'wilson-image-candidates.js', 'wilson-vocabulary.js'];
const EVIDENCE_SOURCES = [
  ...VOCABULARY_SOURCES, 'wilson/mulberry/LICENSE.txt', 'comic-artworks-data.js',
  'RELEASE-2026-10-27.md', 'piratenjagd.js', 'piratenjagd.html',
  'monster-saga.html', 'monster-saga-texte.js', MONSTER_REVIEW_DOCUMENT
].sort();

function ensure(condition, message) { if (!condition) throw new Error(message); }
function read(file) { return fs.readFileSync(path.join(ROOT, file)); }
function digest(bytes) { return crypto.createHash('sha256').update(bytes).digest('hex'); }
function gitBlob(bytes) {
  return crypto.createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
}
function git(args) {
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
}
function cleanPath(value) {
  ensure(typeof value === 'string' && value.length > 0, 'Missing image path in a data source.');
  ensure(!value.includes('\\') && !value.startsWith('/') && !value.includes('\0'), 'Invalid image path: ' + value);
  ensure(path.posix.normalize(value) === value && !value.startsWith('../'), 'Unsafe/noncanonical image path: ' + value);
  ensure(IMAGE_EXTENSION.test(value), 'Unsupported image path: ' + value);
  return value;
}
function add(map, key, value) {
  if (!map.has(key)) map.set(key, []);
  map.get(key).push(value);
}
function tally(items, select) {
  const values = new Map();
  for (const item of items) {
    const key = select(item);
    values.set(key, (values.get(key) || 0) + 1);
  }
  return Object.fromEntries([...values].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
}

function buildReport() {
  try {
    execFileSync('git', ['cat-file', '-e', SOURCE_COMMIT + '^{tree}'], { cwd: ROOT, stdio: 'ignore' });
  } catch {
    throw new Error('The local checkout lacks audit baseline ' + SOURCE_COMMIT + '. ' +
      'For a shallow checkout, run: git fetch --no-tags --depth=1 origin ' + SOURCE_COMMIT +
      '. Then rerun this audit. No network request is made by this script.');
  }
  const stages = git(['ls-files', '--stage', '-z']).split('\0').filter(Boolean);
  ensure(stages.every(line => /^([0-7]+) ([0-9a-f]{40}) 0\t/.test(line)),
    'Resolve Git index conflicts before auditing.');
  const tracked = stages.map(line => line.slice(line.indexOf('\t') + 1)).sort();
  ensure(new Set(tracked).size === tracked.length, 'Duplicate Git index paths.');
  const trackedSet = new Set(tracked);
  const imagePaths = tracked.filter(file => IMAGE_EXTENSION.test(file));
  const imageSet = new Set(imagePaths);
  const baseline = new Map(git(['ls-tree', '-r', '-z', SOURCE_COMMIT])
    .split('\0').filter(Boolean).map(line => {
      const match = /^([0-7]+) blob ([0-9a-f]{40})\t(.*)$/s.exec(line);
      return match ? [match[3], match[2]] : [null, null];
    }).filter(([file]) => file));
  for (const file of EVIDENCE_SOURCES) ensure(trackedSet.has(file), 'Required evidence file is not tracked: ' + file);
  const sources = new Map(EVIDENCE_SOURCES.map(file => [file, read(file)]));
  const localSourceHashes = EVIDENCE_SOURCES.map(file => ({
    path: file, sha256: digest(sources.get(file)), bytes: sources.get(file).length
  }));
  const bundle = VOCABULARY_SOURCES.map(file => sources.get(file).toString('utf8')).join('\n');
  const { vocabulary, candidates } = vm.runInNewContext(
    bundle + '\n;({vocabulary: WILSON_VOCABULARY, candidates: WILSON_IMAGE_CANDIDATES})', {}, { timeout: 5000 });
  const galleryContext = { window: {} };
  vm.runInNewContext(sources.get('comic-artworks-data.js').toString('utf8'), galleryContext, { timeout: 5000 });
  const gallery = galleryContext.window.TTK_COMIC_ARTWORKS;
  ensure(Array.isArray(vocabulary.inputWords) && Array.isArray(candidates) && Array.isArray(gallery),
    'Unexpected vocabulary or gallery data format.');
  ensure(vocabulary.activeCount === vocabulary.inputWords.length, 'Wilson activeCount differs from inputWords.');
  ensure(new Set(vocabulary.inputWords.map(card => card.id)).size === vocabulary.inputWords.length,
    'Duplicate active Wilson card IDs.');
  ensure(new Set(candidates.map(candidate => candidate.id)).size === candidates.length, 'Duplicate candidate IDs.');
  ensure(new Set(gallery.map(item => item.id)).size === gallery.length, 'Duplicate artwork gallery IDs.');
  const license = sources.get('wilson/mulberry/LICENSE.txt').toString('utf8');
  ensure(license.includes('Steve Lee') && license.includes('https://creativecommons.org/licenses/by-sa/4.0/'),
    'Mulberry local license/creator notice has changed; review the attribution policy.');
  const release = sources.get('RELEASE-2026-10-27.md').toString('utf8');
  ensure(release.includes('integrierten Imagegen-Tool') && release.includes('Stilreferenz'),
    'The release note no longer supports the recorded AI creation statement.');
  ensure(sources.get('piratenjagd.html').toString('utf8').includes('Grafiken wurden neu mit KI erstellt'),
    'Piratenjagd no longer carries the recorded AI creation statement.');

  const activeByPath = new Map(), candidateByPath = new Map(), historyByPath = new Map(), galleryByPath = new Map();
  const requireImage = (value, context) => {
    const file = cleanPath(value);
    ensure(imageSet.has(file), context + ' references a missing or untracked image: ' + file);
    return file;
  };
  for (const card of vocabulary.inputWords) {
    const file = requireImage(card.imagePath, 'Active Wilson card ' + card.id);
    add(activeByPath, file, card);
    if (card.imageCredit) ensure(card.imageCredit.path === file && card.imageCredit.active === true &&
      card.imageCredit.review?.decision === 'approved', 'Inconsistent active image credit: ' + card.id);
  }
  for (const candidate of candidates) {
    const file = requireImage(candidate.path, 'Wilson candidate ' + candidate.id);
    ensure(!candidateByPath.has(file), 'Multiple current candidate records for image: ' + file);
    candidateByPath.set(file, candidate);
    if (candidate.active) ensure(candidate.review?.decision === 'approved' && activeByPath.has(file),
      'Candidate is marked active but is not an approved active card: ' + candidate.id);
    for (const [index, previous] of (candidate.reviewHistory || []).entries()) {
      // A history entry without a local path cannot safely identify a file.
      if (!previous.path) continue;
      const previousPath = requireImage(previous.path, 'Wilson review history ' + candidate.id);
      add(historyByPath, previousPath, {
        candidateId: candidate.id, historyIndex: index,
        decision: previous.decision ?? previous.review?.decision ?? null,
        source: previous.source ?? null, sourcePath: previous.sourcePath ?? null,
        evidencePath: 'wilson-image-candidates.js'
      });
    }
  }
  for (const item of gallery) for (const role of ['src', 'thumb']) {
    const file = requireImage(item[role], 'Artwork gallery ' + item.id);
    add(galleryByPath, file, { galleryId: item.id, role, titleDe: item.title?.de ?? null });
  }

  // Limited literal-reference index, not runtime reachability. Excluding generated
  // docs/scripts prevents self-references when the audit files are later tracked.
  const referenceFiles = tracked.filter(file =>
    /\.(?:html|js|mjs|cjs|css|json)$/i.test(file) && !/^(?:docs|scripts|vendor|\.git|\.github)\//.test(file));
  const references = new Map();
  for (const sourceFile of referenceFiles) {
    const text = read(sourceFile).toString('utf8'), seen = new Set();
    for (const match of text.matchAll(/(["'])([^"'\r\n<>]*\.(?:svg|png|webp|jpe?g|gif|ico|avif|bmp)(?:[?#][^"'\r\n<>]*)?)\1/gi)) {
      const raw = match[2].split(/[?#]/, 1)[0];
      if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(raw) || raw.includes('\\') || raw.includes('$' + '{')) continue;
      const file = raw.startsWith('/') ? path.posix.normalize(raw.slice(1))
        : path.posix.normalize(path.posix.join(path.posix.dirname(sourceFile), raw));
      if (imageSet.has(file)) seen.add(file);
    }
    for (const file of [...seen].sort()) add(references, file, sourceFile);
  }

  const images = imagePaths.map(file => {
    ensure(fs.lstatSync(path.join(ROOT, file)).isFile(), 'Tracked image is missing or not a regular file: ' + file);
    const bytes = read(file), sha256 = digest(bytes), blob = gitBlob(bytes);
    const cards = activeByPath.get(file) || [], candidate = candidateByPath.get(file);
    const history = historyByPath.get(file) || [], galleryUses = galleryByPath.get(file) || [];
    const sourceCommitMatchesBytes = baseline.get(file) === blob;
    const projectFileUrl = sourceCommitMatchesBytes
      ? REPOSITORY + '/blob/' + SOURCE_COMMIT + '/' + file.split('/').map(encodeURIComponent).join('/') : null;
    const entry = {
      path: file, sha256, bytes: bytes.length,
      group: file.startsWith('comic/werkstatt/') ? 'comic-workshop'
        : file.startsWith('comic/') ? 'comic-other'
        : file.startsWith('wilson/') ? 'wilson-unmapped-file'
        : /^(?:game-assets|das-wehr|faehrpost)\//.test(file) ? 'game-assets-other'
        : file.startsWith('wilson-lernlabor/') ? 'wilson-learning-lab'
        : file.startsWith('music/') ? 'music' : 'site-assets-other',
      provenanceStatus: 'missing-item-evidence', reviewState: 'unreviewed',
      projectFileUrl, sourceCommitMatchesBytes, declaration: null, localIntegrityChecks: null,
      usage: {
        activeWilsonCards: cards.map(card => ({ id: card.id, de: card.de })),
        candidate: candidate ? {
          id: candidate.id, active: candidate.active === true,
          editorialStatus: candidate.status ?? null, editorialDecision: candidate.review?.decision ?? null
        } : null,
        historicalReviews: history, galleryItems: galleryUses, literalReferences: references.get(file) || []
      },
      evidencePaths: []
    };
    if (cards.length) {
      ensure(cards.every(card => Boolean(card.imageCredit) === Boolean(cards[0].imageCredit)),
        'Conflicting active/original card credits for ' + file);
      const credit = cards[0].imageCredit;
      entry.evidencePaths = [...VOCABULARY_SOURCES];
      entry.reviewState = 'source-record-reviewed-locally';
      if (!credit) {
        entry.group = 'wilson-active-original';
        entry.provenanceStatus = 'project-association-only';
      } else {
        ensure(candidate && candidate.id === credit.id, 'Active credit missing from candidate registry: ' + file);
        if (credit.provider === 'mulberry') {
          ensure(credit.creator === 'Steve Lee' && credit.license === 'CC-BY-SA-4.0',
            'Unexpected active Mulberry creator/license: ' + file);
          const source = /^https:\/\/github\.com\/mulberrysymbols\/mulberry-symbols\/blob\/([0-9a-f]{40})\/(.+)$/.exec(credit.source || '');
          ensure(source && decodeURIComponent(source[2]) === credit.sourcePath && credit.sourcePath.startsWith('EN/'),
            'Missing or inconsistent pinned active Mulberry source: ' + file);
          ensure(/^[0-9a-f]{64}$/.test(credit.svgSha256 || '') && /^[0-9a-f]{40}$/.test(credit.upstreamBlob || ''),
            'Missing stored hashes for active Mulberry file: ' + file);
          ensure(sha256 === credit.svgSha256 && blob === credit.upstreamBlob,
            'Local Mulberry bytes differ from stored source hashes: ' + file);
          entry.group = 'wilson-active-mulberry';
          entry.provenanceStatus = 'licensed-source-recorded-local-hashes-match';
          entry.evidencePaths.push('wilson/mulberry/LICENSE.txt');
          entry.localIntegrityChecks = {
            storedSha256: credit.svgSha256, storedGitBlob: credit.upstreamBlob,
            sha256Matches: true, gitBlobMatches: true, sourceUrlMatchesRecordedPath: true,
            upstreamFetchedByThisAudit: false
          };
        } else if (credit.provider === 'project') {
          ensure(typeof credit.creator === 'string' && credit.creator.length > 0 &&
            typeof credit.provenance === 'string' && credit.provenance.length > 0,
            'Missing project creation declaration: ' + file);
          entry.group = 'wilson-active-project-candidate';
          entry.provenanceStatus = 'project-creation-self-declaration';
        } else throw new Error('Unrecognized active candidate provider; review before classifying: ' + file);
      }
    } else if (candidate) {
      entry.group = 'wilson-inactive-candidate';
      entry.provenanceStatus = 'inactive-candidate-record-only';
      entry.reviewState = 'not-an-active-wilson-card';
      entry.evidencePaths = ['wilson-image-candidates.js'];
    } else if (history.length) {
      entry.group = 'wilson-historical-image';
      entry.provenanceStatus = 'historical-review-only';
      entry.reviewState = 'not-an-active-wilson-card';
      entry.evidencePaths = ['wilson-image-candidates.js'];
    }
    if (candidate) entry.declaration = {
      provider: candidate.provider ?? null, creator: candidate.creator ?? null,
      license: candidate.license ?? null, source: candidate.source ?? null,
      sourcePath: candidate.sourcePath ?? null, provenance: candidate.provenance ?? null,
      independentOriginalityReview: false
    };
    if (galleryUses.length) {
      ensure(!cards.length && !candidate, 'Image has conflicting gallery/Wilson classification: ' + file);
      entry.group = 'comic-artwork-gallery';
      entry.provenanceStatus = 'owner-confirmed-ai-creation-no-external-image-input';
      entry.reviewState = 'creation-process-self-declared-independent-originality-and-third-party-rights-unreviewed';
      entry.declaration = {
        provider: 'AI (specific service/model not verified)',
        creator: 'Sam: spoken story/design ideas in AI voice chat; father: creative refinement (owner statement)',
        license: null,
        source: null,
        sourcePath: null,
        provenance: 'Owner confirmed on 2026-12-07 that all 22 gallery motifs arose from Sam\u2019s spoken ideas, followed by his father\u2019s refinement; no third-party images were supplied as visual inputs. This is self-report, not independent originality or third-party rights clearance.',
        scope: 'all 22 gallery motifs and associated large/thumbnail files',
        statementDate: '2026-12-07',
        externalImageInputsReported: false,
        independentOriginalityReview: false
      };
      entry.evidencePaths = ['comic-artworks-data.js', 'docs/bildherkunft-2026-12-07.md'];
    }
    if (file.startsWith('comic/monster-saga/')) {
      entry.group = 'comic-monster-saga';
      entry.provenanceStatus = 'fan-content-review-needed';
      entry.reviewState = 'owner-origin-statement-and-visual-sighting-recorded-rights-review-open';
      entry.declaration = {
        provider: 'AI-assisted creation (project-owner statement)',
        creator: 'Sam and his father (project-owner statement, not a legal authorship finding)',
        license: null,
        source: REPOSITORY + '/blob/' + SOURCE_COMMIT + '/monster-saga.html',
        sourceScope: 'whole-publication-project-owner-statement',
        sourcePath: null,
        provenance: 'The public, volume-level project-owner account describes spoken ideas developed with AI and refinement by Sam\u2019s father. It describes an intended independent family project and acknowledges recognizable Minecraft similarities; it is not individual-file creation evidence.',
        independentOriginalityReview: false
      };
      entry.evidencePaths = ['monster-saga.html', 'monster-saga-texte.js', MONSTER_REVIEW_DOCUMENT];
      if (file === 'comic/monster-saga/32.webp') entry.openIssues = [{
        code: 'unverified-isbn-and-barcode',
        evidencePath: MONSTER_REVIEW_DOCUMENT,
        printedIsbn: '978-3-00-123456-7',
        printedCheckDigit: 7,
        checksumRequiredDigit: 8,
        checksumValid: false,
        allocationEvidenceFound: false,
        action: 'Use a genuine allocation record or remove the unsupported ISBN/barcode in a future image revision. Changing only the check digit must not be presented as a real ISBN allocation.'
      }];
    }
    if (['game-assets/pirate-deck.png', 'game-assets/dino-run.png'].includes(file)) {
      ensure(sources.get('piratenjagd.js').toString('utf8').includes(file),
        'The release note cannot be tied to the expected game file: ' + file);
      entry.group = 'piratenjagd-ai-assets';
      entry.provenanceStatus = 'documented-ai-creation-reference-rights-unconfirmed';
      entry.reviewState = 'creation-statement-found-reference-rights-open';
      entry.declaration = {
        provider: 'integrated Imagegen tool (as stated in release note)', creator: null, license: null,
        source: null, sourcePath: null,
        provenance: 'Release note states creation using an own Sam-&-Piet comic style reference; input/reference rights were not independently verified.',
        independentOriginalityReview: false
      };
      entry.evidencePaths = ['RELEASE-2026-10-27.md', 'piratenjagd.html', 'piratenjagd.js'];
    }
    entry.evidencePaths.sort();
    return entry;
  });
  const activeImages = images.filter(image => image.usage.activeWilsonCards.length > 0);
  const countGroup = group => images.filter(image => image.group === group).length;
  return {
    schemaVersion: 1, auditDate: AUDIT_DATE, sourceCommit: SOURCE_COMMIT, repository: REPOSITORY,
    generatedBy: 'node scripts/audit-image-provenance.cjs --write',
    assurance: 'Evidence inventory only. No asset, collection, or website is legally cleared by this report.',
    scope: {
      inventory: 'All Git-index-tracked separate image files with the listed extensions; current working-tree bytes are hashed.',
      extensions: ['svg', 'png', 'webp', 'jpg', 'jpeg', 'gif', 'ico', 'avif', 'bmp'],
      excludes: [
        'Untracked files', 'Inline SVG, data URLs, canvas and procedural graphics',
        'Fonts, videos, audio and their embedded artwork',
        'Game packages/PCK files, embedded game textures, and model/material assets',
        'Remote image resources not present as tracked image files'
      ],
      sourceCommitMeaning: 'Fixed audited baseline. A projectFileUrl is emitted only when current image bytes match that baseline Git blob; the URL is a file location, not a source-rights proof.',
      literalReferencesMeaning: 'Exact quoted local image paths found in tracked HTML/JS/CSS/JSON outside docs/scripts/vendor; dynamic construction, CSS url() forms and runtime reachability are not fully assessed.',
      upstreamVerification: 'No network access or fresh upstream comparison is performed. Active Mulberry bytes are compared only with hashes already stored in the repository.',
      rightsReview: 'No visual originality, trademark, personality-rights, reference-rights or publication-compliance certification.'
    },
    statusDefinitions: {
      'licensed-source-recorded-local-hashes-match': 'Active Mulberry attribution and pinned source are recorded; local SHA256 and Git blob match the stored hashes. This does not independently authenticate the upstream source or certify all rights.',
      'project-creation-self-declaration': 'Active candidate declares project/AI-assisted authorship. The declaration is preserved; no open license or independent originality finding is added.',
      'project-association-only': 'Original Wilson image is assigned to an active card by project code; no individual creation or license evidence is supplied there.',
      'inactive-candidate-record-only': 'A non-active candidate record exists. Recorded claims are copied without inheriting active-card source/hash verification.',
      'historical-review-only': 'A historical editorial review identifies this local file. Current replacement credits and licenses do not transfer to it.',
      'owner-confirmed-ai-creation-no-external-image-input': 'Owner confirms 22 gallery motifs were AI-generated from Sam’s spoken ideas with father’s later refinements, without third-party image inputs. The specific model is unknown; no independent originality or third-party-rights assessment.',
      'documented-ai-creation-reference-rights-unconfirmed': 'Project release/page states AI creation; rights to the referenced source artwork remain unconfirmed.',
      'fan-content-review-needed': 'Monster-Saga has a documented project-owner origin statement and visual sighting; Minecraft and other rights remain open. The published non-affiliation/contact notice is not legal clearance.',
      'missing-item-evidence': 'No individual origin evidence was assigned in this bounded audit. Neither repository ownership nor a nearby license is inherited.'
    },
    sourceInputs: localSourceHashes,
    historicalContext: {
      monsterSagaNotice: {
        url: REPOSITORY + '/pull/48', stateAtAuditDate: 'merged',
        mergedCommit: SOURCE_COMMIT,
        reviewedHead: '75021597b4bcc37f445763289694c0dfa0ae22ce',
        currentStateCheckedByScript: false,
        effect: 'Public project-owner creation statement and DE/EN/ZH non-affiliation/contact notice integrated. Fixed audit context, not a live PR-status check or legal clearance.'
      },
      monsterSagaVisualSighting: {
        evidencePath: MONSTER_REVIEW_DOCUMENT,
        imageBasisCommit: SOURCE_COMMIT,
        scope: 'All 32 numbered pages and the separate cover were visually viewed as documented; not a complete OCR, metadata, or legal review.',
        findings: 'No visible Minecraft non-affiliation notice was observed on the 32 numbered image pages; recognizable Steve-like figures recur, especially on pages 20 through 27.',
        imageChangesInNoticePatch: false,
        rightsCleared: false
      }
    },
    summary: {
      imageFiles: images.length, totalBytes: images.reduce((sum, image) => sum + image.bytes, 0),
      byGroup: tally(images, image => image.group),
      byProvenanceStatus: tally(images, image => image.provenanceStatus),
      wilson: {
        imageFiles: images.filter(image => image.path.startsWith('wilson/')).length,
        activeCards: vocabulary.inputWords.length, activeImageFiles: activeImages.length,
        activeMulberryImageFiles: countGroup('wilson-active-mulberry'),
        activeProjectCandidateImageFiles: countGroup('wilson-active-project-candidate'),
        activeOriginalImageFiles: countGroup('wilson-active-original'),
        otherImageFiles: images.filter(image => image.path.startsWith('wilson/') && !image.usage.activeWilsonCards.length).length,
        activeProjectCandidatesWithoutOriginalSourceField: activeImages.filter(image =>
          image.group === 'wilson-active-project-candidate' && image.declaration.source === null).length
      },
      comic: {
        imageFiles: images.filter(image => image.path.startsWith('comic/')).length,
        galleryEntries: gallery.length, galleryImageFiles: galleryByPath.size,
        monsterSagaImageFiles: countGroup('comic-monster-saga'),
        workshopImageFiles: countGroup('comic-workshop'), otherImageFiles: countGroup('comic-other')
      }
    },
    images
  };
}

function checkReport(expected) {
  ensure(fs.existsSync(path.join(ROOT, REPORT)), REPORT + ' is missing. Review and run with --write.');
  const actual = read(REPORT).toString('utf8');
  if (actual === expected) return;
  let detail = '';
  try {
    const saved = new Map(JSON.parse(actual).images.map(image => [image.path, image]));
    const current = new Map(JSON.parse(expected).images.map(image => [image.path, image]));
    const added = [...current.keys()].filter(file => !saved.has(file));
    const removed = [...saved.keys()].filter(file => !current.has(file));
    const changed = [...current.keys()].filter(file => saved.has(file) &&
      (saved.get(file).sha256 !== current.get(file).sha256 || saved.get(file).bytes !== current.get(file).bytes));
    const describe = (label, files) => files.length
      ? '\n' + label + ' (' + files.length + '): ' + files.slice(0, 8).join(', ') + (files.length > 8 ? ', ...' : '') : '';
    detail = describe('New tracked images', added) + describe('Removed tracked images', removed) + describe('Changed image bytes', changed);
    if (!detail) detail = '\nSource metadata, references, classification, or report formatting has changed.';
  } catch { detail = '\nThe saved report is not valid provenance JSON.'; }
  throw new Error(REPORT + ' does not match exact regeneration.' + detail + '\nReview the changes before running --write.');
}
function serializeReport(report) {
  // Keep the summary readable and one asset per line for manageable Git diffs.
  const { images, ...metadata } = report;
  return JSON.stringify(metadata, null, 2).slice(0, -2) + ',\n  "images": [\n' +
    images.map(image => '    ' + JSON.stringify(image)).join(',\n') + '\n  ]\n}\n';
}
function main() {
  const args = process.argv.slice(2);
  ensure(args.length <= 1 && (!args.length || ['--check', '--write'].includes(args[0])),
    'Usage: node scripts/audit-image-provenance.cjs [--check|--write]');
  const report = buildReport(), output = serializeReport(report);
  if (args[0] === '--write') fs.writeFileSync(path.join(ROOT, REPORT), output, 'utf8');
  else checkReport(output);
  console.log((args[0] === '--write' ? 'Wrote' : 'Verified') + ' ' + REPORT + ': ' +
    report.summary.imageFiles + ' image files; ' + report.summary.wilson.activeCards +
    ' active Wilson cards. Evidence inventory only; no legal clearance.');
}
if (require.main === module) {
  try { main(); } catch (error) {
    console.error('Image provenance audit failed: ' + error.message);
    process.exitCode = 1;
  }
}
module.exports = { buildReport, checkReport };
