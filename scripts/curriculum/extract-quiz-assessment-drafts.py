"""Extract standalone, printed MCQs with an unambiguous matching answer key."""
import hashlib
import json
import re
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[2]
PDF_ROOT = Path(sys.argv[1])
OUT = ROOT / 'src/data/curriculum/quizAssessmentDrafts.json'
option_pattern = re.compile(r'(?<!\S)([A-Da-d])[.)]\s+')
question_pattern = re.compile(r'(?m)^\s*([1-9]\d?)\s*\.\s+')
key_pattern = re.compile(r'(?<!\w)(?:([A-Da-d])\s+([1-9]\d?)\.|([1-9]\d?)\s*[.)]\s*([A-Da-d])(?![a-z]))')
unsupported = re.compile(r'\bcopyright\b|\b(?:all|none) of (?:these|the above)\b|\b(?:above|below|figure|diagram|shown|number\s+\d+|item\s+\d+|passage|selection|picture|read the|choices are)\b|https?://', re.I)

def compact(text):
    return re.sub(r'\s+', ' ', text).strip()

def parse_key(module):
    entries = []
    for excerpt in module['answerKey']:
        for hit in key_pattern.finditer(excerpt['text']):
            number, answer = (hit[2], hit[1]) if hit[1] else (hit[3], hit[4])
            entries.append((int(number), answer.upper(), excerpt['page'], hit[0]))
    # Multiple keys often reuse item numbers for pretests and assessments.
    # Only import PDFs with one contiguous, unambiguous keyed assessment.
    if len(entries) < 4 or len(entries) != len({e[0] for e in entries}):
        return {}
    if set(e[0] for e in entries) != set(range(1, len(entries) + 1)):
        return {}
    return {n: (answer, page, excerpt) for n, answer, page, excerpt in entries}

def parse_questions(module, key):
    pages = {e['page']: e['text'] for e in module['selfCheck'] if e['kind'] == 'assessment'}
    result = []
    seen = set()
    for page, text in sorted(pages.items()):
        splits = list(question_pattern.finditer(text))
        for i, match in enumerate(splits):
            number = int(match[1])
            if number in seen or number not in key:
                continue
            raw = text[match.end():splits[i + 1].start() if i + 1 < len(splits) else len(text)]
            options = list(option_pattern.finditer(raw))
            prompt = compact(raw[:options[0].start()]) if options else ''
            if len(options) != 4 or set(m[1].upper() for m in options) != {'A', 'B', 'C', 'D'}:
                continue
            if not 18 < len(prompt) <= 300 or unsupported.search(prompt) or not re.search(r'[?:.]$|_{3,}$', prompt):
                continue
            choices = {opt[1].upper(): compact(raw[opt.end():options[j + 1].start() if j + 1 < len(options) else len(raw)])
                       for j, opt in enumerate(options)}
            if any(not 1 <= len(value) <= 240 or unsupported.search(value) for value in choices.values()):
                continue
            if len(set(value.casefold() for value in choices.values())) != 4:
                continue
            letter, key_page, key_quote = key[number]
            result.append(dict(number=number, page=page, keyPage=key_page, keyQuote=key_quote, prompt=prompt,
                               choices=[choices[c] for c in 'ABCD'], answer=choices[letter], evidence=compact(raw)))
            seen.add(number)
    return result

out = {}
verified = 0
for path in sorted((ROOT / 'src/data/curriculum/pdf').glob('*.json')):
    for module in json.loads(path.read_text()):
        source = module['source']
        pdf = PDF_ROOT / (source['fileId'] + '.pdf')
        assert hashlib.sha256(pdf.read_bytes()).hexdigest() == source['sha256'], module['id']
        verified += 1
        candidates = parse_questions(module, parse_key(module))
        if candidates:
            out[module['id']] = dict(fileId=source['fileId'], sha256=source['sha256'], questions=candidates)
OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n')
print(f'{verified} verified PDFs, {sum(len(row["questions"]) for row in out.values())} printed MCQ drafts in {len(out)} modules')
