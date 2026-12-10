import fs from 'fs';
import path from 'path';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

const PDF_PATH = path.resolve('public/assets/aistudio/AllQuestionsForAWS_ad4345b2.pdf');
const OUT_QUESTIONS_PATH = path.resolve('src/data/questions.json');
const OUT_REPORT_PATH = path.resolve('src/data/extractionReport.json');

function groupPageItemsIntoLines(items) {
  // Sort by descending y, then ascending x
  const sorted = [...items].sort((a, b) => {
    const dy = b.transform[5] - a.transform[5];
    if (Math.abs(dy) > 3) return dy;
    return a.transform[4] - b.transform[4];
  });

  const lines = [];
  for (const item of sorted) {
    const y = item.transform[5];
    const x = item.transform[4];
    const lastLine = lines[lines.length - 1];
    if (!lastLine || Math.abs(lastLine.y - y) > 3) {
      lines.push({ y, items: [{ x, w: item.width, str: item.str }] });
    } else {
      lastLine.items.push({ x, w: item.width, str: item.str });
    }
  }

  // Re-sort items within each line strictly by x and join
  return lines.map((line) => {
    line.items.sort((a, b) => a.x - b.x);
    const text = line.items.map((i) => i.str).join('');
    return {
      y: Math.round(line.y),
      text: text.trim(),
      rawItems: line.items,
    };
  });
}

function extractKeywordsFromLines(keywordLines) {
  // Keyword lines use wide space items (width >= 6) or x-gaps (>= 6) to separate distinct keywords/phrases
  const keywords = [];
  for (const line of keywordLines) {
    let current = '';
    let prevEndX = null;
    for (const item of line.rawItems) {
      const s = item.str;
      if (s === '') continue;
      // Wide separator space
      if (/^\s+$/.test(s) && item.w >= 5.5) {
        if (current.trim()) {
          keywords.push(current.trim());
          current = '';
        }
        prevEndX = item.x + item.w;
        continue;
      }
      if (prevEndX !== null && item.x - prevEndX >= 5.5 && current.trim()) {
        keywords.push(current.trim());
        current = '';
      }
      current += s;
      prevEndX = item.x + item.w;
    }
    if (current.trim()) {
      keywords.push(current.trim());
    }
  }
  return keywords.filter(Boolean);
}

function joinWrappedLines(lines) {
  let result = '';
  for (let i = 0; i < lines.length; i++) {
    const part = lines[i].trim();
    if (!part) continue;
    if (!result) {
      result = part;
    } else if (result.endsWith('-') && !result.endsWith(' -') && !result.endsWith('–')) {
      // Check if hyphenation at line wrap (e.g. "on-" + "premises") vs compound word
      // Preserve hyphen if next token is lowercase continuation or keep clean join?
      // Wait: in AWS docs, "on-\npremises" or "multi-\nRegion" usually keeps the hyphen!
      result += part;
    } else {
      result += ' ' + part;
    }
  }
  return result.replace(/\s+/g, ' ').trim();
}

function joinUrlLines(lines) {
  return lines
    .map((l) => l.trim())
    .filter(Boolean)
    .join('')
    .replace(/\s+/g, '');
}

function parseBulletSection(lines) {
  const bullets = [];
  let current = [];
  for (const line of lines) {
    const trimmed = line.text.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('•')) {
      if (current.length) bullets.push(joinWrappedLines(current));
      current = [trimmed.replace(/^•\s*/, '')];
    } else {
      current.push(trimmed);
    }
  }
  if (current.length) bullets.push(joinWrappedLines(current));
  return bullets;
}

function detectRequiredSelections(questionText, answerList) {
  const lower = questionText.toLowerCase();
  const wordToNum = {
    two: 2,
    three: 3,
    four: 4,
    five: 5,
    '2': 2,
    '3': 3,
    '4': 4,
    '5': 5,
  };
  const match = lower.match(/\b(?:choose|select)\s+(two|three|four|five|2|3|4|5)\b/);
  if (match) {
    return wordToNum[match[1]] || answerList.length;
  }
  return answerList.length > 1 ? answerList.length : 1;
}

function normalizeForDuplicateCheck(text) {
  return text
    .toLowerCase()
    .replace(/\((?:choose|select)\s+\w+\.?\)/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

async function run() {
  const data = new Uint8Array(fs.readFileSync(PDF_PATH));
  const doc = await pdfjsLib.getDocument({ data, verbosity: 0 }).promise;

  const allLines = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    const pageLines = groupPageItemsIntoLines(content.items);

    for (const line of pageLines) {
      if (!line.text) continue;
      // Strip running footer at bottom of page
      if (
        line.y < 45 &&
        /^AWS Certified Cloud Practitioner \(CLF-C02\)\s*[–-]\s*Questions\s+\d+[–-]\d+\s+with explanations\s+Page\s+\d+$/i.test(
          line.text
        )
      ) {
        continue;
      }
      // Strip section cover headers (e.g., "AWS Certified Cloud Practitioner" / "Practice Questions 1–250")
      if (
        line.y > 740 &&
        (/^AWS Certified Cloud Practitioner$/i.test(line.text) ||
          /^Practice Questions\s+\d+[–-]\d+$/i.test(line.text))
      ) {
        continue;
      }
      allLines.push({ page: p, ...line });
    }
  }

  // Split into question blocks starting with "Question <N> Answer: ..."
  const blocks = [];
  let currentBlock = null;

  for (const line of allLines) {
    const headerMatch = line.text.match(/^Question\s+(\d+)\s*(?:Answer:\s*(.+))?$/);
    if (headerMatch) {
      if (currentBlock) blocks.push(currentBlock);
      currentBlock = {
        number: parseInt(headerMatch[1], 10),
        headerPage: line.page,
        rawHeader: line.text,
        headerAnswerPart: headerMatch[2] ? headerMatch[2].trim() : '',
        lines: [],
      };
    } else if (currentBlock) {
      currentBlock.lines.push(line);
    }
  }
  if (currentBlock) blocks.push(currentBlock);

  const questions = [];
  const warnings = [];

  for (const block of blocks) {
    const qWarnings = [];
    // Parse header answers
    const answerLetters = block.headerAnswerPart
      ? block.headerAnswerPart
          .split(',')
          .map((s) => s.trim().toUpperCase())
          .filter((s) => /^[A-E]$/.test(s))
      : [];

    if (!answerLetters.length) {
      qWarnings.push(`Missing or unparsed Answer header: "${block.rawHeader}"`);
    }

    // Partition block.lines into:
    // 1. Stem lines (before first option A.)
    // 2. Options (A. .. D./E., ending when Latest update: or KEYWORDS TO SPOT or WHY THIS ANSWER appears)
    // 3. Optional Latest update
    // 4. KEYWORDS TO SPOT
    // 5. WHY THIS ANSWER
    // 6. WHY NOT THE OTHERS
    // 7. AWS REFERENCE
    const stemLines = [];
    const optionEntries = []; // { label, checked, lines: [] }
    const latestUpdateLines = [];
    const keywordLines = [];
    const whyAnswerLines = [];
    const whyNotOthersLines = [];
    const referenceLines = [];

    let section = 'stem';
    let currentOption = null;

    for (const line of block.lines) {
      const t = line.text;

      // Check major explanation section headings
      if (/^Latest update:/i.test(t)) {
        if (currentOption) {
          optionEntries.push(currentOption);
          currentOption = null;
        }
        section = 'latestUpdate';
        latestUpdateLines.push(t.replace(/^Latest update:\s*/i, ''));
        continue;
      }
      if (/^KEYWORDS TO SPOT$/i.test(t)) {
        if (currentOption) {
          optionEntries.push(currentOption);
          currentOption = null;
        }
        section = 'keywords';
        continue;
      }
      if (/^WHY THIS ANSWER$/i.test(t)) {
        if (currentOption) {
          optionEntries.push(currentOption);
          currentOption = null;
        }
        section = 'whyAnswer';
        continue;
      }
      if (/^WHY NOT THE OTHERS$/i.test(t)) {
        if (currentOption) {
          optionEntries.push(currentOption);
          currentOption = null;
        }
        section = 'whyNotOthers';
        continue;
      }
      if (/^AWS REFERENCE$/i.test(t)) {
        if (currentOption) {
          optionEntries.push(currentOption);
          currentOption = null;
        }
        section = 'reference';
        continue;
      }

      // Check option start (only while in stem or options)
      if (section === 'stem' || section === 'options') {
        const optMatch = t.match(/^(?:(✔)\s*)?([A-E])\.\s*(.*)$/);
        if (optMatch) {
          const label = optMatch[2];
          // Ensure sequential option start (A first, then B, C, D, E)
          const expectedLabels = ['A', 'B', 'C', 'D', 'E'];
          const nextIdx = optionEntries.length + (currentOption ? 1 : 0);
          if (label === expectedLabels[nextIdx]) {
            if (currentOption) optionEntries.push(currentOption);
            section = 'options';
            currentOption = {
              label,
              checkedInPdf: Boolean(optMatch[1]),
              lines: optMatch[3] ? [optMatch[3]] : [],
            };
            continue;
          }
        }
      }

      if (section === 'stem') {
        stemLines.push(t);
      } else if (section === 'options' && currentOption) {
        currentOption.lines.push(t);
      } else if (section === 'latestUpdate') {
        latestUpdateLines.push(t);
      } else if (section === 'keywords') {
        keywordLines.push(line);
      } else if (section === 'whyAnswer') {
        whyAnswerLines.push(line);
      } else if (section === 'whyNotOthers') {
        whyNotOthersLines.push(line);
      } else if (section === 'reference') {
        referenceLines.push(t);
      }
    }
    if (currentOption) {
      optionEntries.push(currentOption);
    }

    const questionText = joinWrappedLines(stemLines);
    const options = optionEntries.map((o) => ({
      label: o.label,
      text: joinWrappedLines(o.lines),
    }));
    const checkedLabels = optionEntries.filter((o) => o.checkedInPdf).map((o) => o.label);

    const requiredSelections = detectRequiredSelections(questionText, answerLetters);
    const isMultiSelect = requiredSelections > 1 || answerLetters.length > 1;

    const latestUpdate = latestUpdateLines.length ? joinWrappedLines(latestUpdateLines) : null;
    const keywords = extractKeywordsFromLines(keywordLines);
    const whyCorrect = parseBulletSection(whyAnswerLines);
    const whyNotOthers = parseBulletSection(whyNotOthersLines);
    const referenceUrlRaw = joinUrlLines(referenceLines);
    const referenceUrls = referenceUrlRaw
      ? referenceUrlRaw.split(/(?=https?:\/\/)/).filter(Boolean)
      : [];

    // Validation checks
    if (!questionText) qWarnings.push('Empty question stem');
    if (options.length < 4) qWarnings.push(`Only ${options.length} options parsed`);
    if (options.some((o) => !o.text)) qWarnings.push('Empty option text detected');
    if (answerLetters.some((a) => !options.some((o) => o.label === a))) {
      qWarnings.push(`Answer letter(s) [${answerLetters.join(',')}] missing from options`);
    }
    if (
      checkedLabels.length > 0 &&
      checkedLabels.slice().sort().join(',') !== answerLetters.slice().sort().join(',')
    ) {
      qWarnings.push(
        `Checkmark options [${checkedLabels.join(',')}] differ from header Answer [${answerLetters.join(',')}]`
      );
    }
    if (isMultiSelect && requiredSelections !== answerLetters.length) {
      qWarnings.push(
        `Multi-select expects ${requiredSelections} selections based on question stem, but header has ${answerLetters.length} answer(s)`
      );
    }
    if (whyCorrect.length === 0) qWarnings.push('Missing WHY THIS ANSWER explanation');

    if (qWarnings.length > 0) {
      warnings.push({
        questionNumber: block.number,
        page: block.headerPage,
        reasons: qWarnings,
      });
    }

    questions.push({
      id: block.number,
      number: block.number,
      page: block.headerPage,
      question: questionText,
      options,
      correctAnswers: answerLetters,
      isMultiSelect,
      requiredSelections,
      latestUpdate,
      keywords,
      whyCorrect,
      whyNotOthers,
      referenceUrls,
      duplicateGroupId: null,
      duplicateOfNumbers: [],
      warnings: qWarnings,
    });
  }

  // Detect duplicates without deleting them
  const stemMap = new Map();
  for (const q of questions) {
    const norm = normalizeForDuplicateCheck(q.question);
    if (!stemMap.has(norm)) stemMap.set(norm, []);
    stemMap.get(norm).push(q.number);
  }

  const duplicateGroups = [];
  let groupCounter = 1;
  for (const [, nums] of stemMap.entries()) {
    if (nums.length > 1) {
      const groupId = `dup-${groupCounter++}`;
      const groupQuestions = nums.map((n) => questions.find((item) => item.number === n));
      const optionSigs = new Set(
        groupQuestions.map((gq) =>
          gq.options
            .map((o) => normalizeForDuplicateCheck(o.text))
            .sort()
            .join('|')
        )
      );
      const matchType = optionSigs.size === 1 ? 'exact_duplicate' : 'same_stem_different_options';
      duplicateGroups.push({
        groupId,
        matchType,
        questionNumbers: nums,
        preview: groupQuestions[0].question.slice(0, 140),
      });
      for (const q of groupQuestions) {
        q.duplicateGroupId = groupId;
        q.duplicateOfNumbers = nums.filter((other) => other !== q.number);
      }
    }
  }

  fs.mkdirSync(path.dirname(OUT_QUESTIONS_PATH), { recursive: true });
  fs.writeFileSync(OUT_QUESTIONS_PATH, JSON.stringify(questions, null, 2));

  const report = {
    totalExtracted: questions.length,
    singleSelectCount: questions.filter((q) => !q.isMultiSelect).length,
    multiSelectCount: questions.filter((q) => q.isMultiSelect).length,
    warningsCount: warnings.length,
    warnings,
    duplicateGroupCount: duplicateGroups.length,
    duplicateGroups,
  };
  fs.writeFileSync(OUT_REPORT_PATH, JSON.stringify(report, null, 2));

  console.log('Extraction Complete:', {
    totalExtracted: report.totalExtracted,
    singleSelectCount: report.singleSelectCount,
    multiSelectCount: report.multiSelectCount,
    warningsCount: report.warningsCount,
    duplicateGroupCount: report.duplicateGroupCount,
  });
  if (warnings.length) {
    console.log('Warnings:', JSON.stringify(warnings, null, 2));
  }
  if (duplicateGroups.length) {
    console.log('Duplicate groups sample:', JSON.stringify(duplicateGroups.slice(0, 10), null, 2));
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
