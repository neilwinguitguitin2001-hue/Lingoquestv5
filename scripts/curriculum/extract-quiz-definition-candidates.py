"""Collect additional module terms with direct definitions in the original PDFs."""
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PDF_ROOT = Path(sys.argv[1])
DATA = ROOT / 'src/data/curriculum'
TOPICS = dict(line.strip().split('|', 1) for line in
              (ROOT / 'scripts/curriculum/game-topic-targets.txt').read_text().splitlines() if '|' in line)
anchors = {m['moduleId']: m['anchors'] for m in json.loads((DATA/'quizLearningTargets.json').read_text())}
normalize = lambda value: re.sub(r'[^a-z0-9]+', '', value.casefold())
result = {}
for path in sorted((DATA/'pdf').glob('*.json')):
    for module in json.loads(path.read_text()):
        mid, source = module['id'], module['source']
        pdf = PDF_ROOT / (source['fileId'] + '.pdf')
        assert hashlib.sha256(pdf.read_bytes()).hexdigest() == source['sha256'], mid
        pages = {p['page']: normalize(p['text']) for p in json.loads(pdf.with_suffix('.json').read_text())['pages']}
        known = {normalize(a['term']) for a in anchors[mid]}
        known.update(normalize(e.get('term','')) for e in module['vocabularyBank'])
        candidates = {}
        # A definition can introduce a topic term that is absent from the old
        # five-anchor list. Treat those as candidates only with a direct subject.
        concepts = {term.strip() for term in TOPICS.get(mid, '').split(',')}
        definition_subject = re.compile(r'^(?:(?:an?|the) )?([A-Za-z][A-Za-z -]{2,44}?) (?:is|are|means|refers to) ', re.I)
        for excerpt in module['concepts']:
            if excerpt['page'] not in source['discussionPages']:
                continue
            for line in re.split(r'(?<=[.!?])\s+|\n+', excerpt['text']):
                subject = definition_subject.match(re.sub(r'^\s*(?:[•●▪]|\d{1,2}[.)])\s*', '', line.strip()))
                if not subject:
                    continue
                term = subject[1].strip()
                if re.fullmatch(r'[A-Za-z][A-Za-z-]*(?: [A-Za-z-]+){0,3}',term) and not re.search(
                    r'\b(?:it|they|there|you|we|this|these|that|those|our|their|your|above|below|first|second|next|both|my|his|her|the|a|all|any|some|example|people|students|one|two)\b',
                    term, re.I
                ):
                    concepts.add(term)
        for term in sorted(concepts):
            term = term.strip()
            key = normalize(term)
            if not key or key in known:
                continue
            start = re.compile(r'^(?:(?:an?|the) )?(' + re.escape(term) +
                               r') (?:is|are|means|refers to) (.{20,230})$', re.I)
            for excerpt in module['concepts']:
                page = excerpt['page']
                if page not in source['discussionPages']:
                    continue
                body = re.sub(r'\s+', ' ', excerpt['text']).strip()
                for sentence in re.split(r'(?<=[.!?])\s+|(?<=\))\s+(?=[A-Z])', body):
                    sentence = re.sub(r'^\s*(?:[•●▪]|\d{1,2}[.)])\s*', '', sentence).strip()
                    match = start.fullmatch(sentence)
                    if not match or not sentence.endswith('.') or '?' in sentence or normalize(sentence) not in pages.get(page,''):
                        continue
                    rule = match[2]
                    if re.search(r'https?://|_+|\b(?:above|below|not|these|following|some examples|for example|also called|as shown)\b', rule, re.I):
                        continue
                    if len(rule.split()) < 5 or re.search(r'\b'+re.escape(term)+r'\b', rule, re.I):
                        continue
                    item = {'term':match[1], 'quote':sentence, 'page':page, 'selection':'candidate-pdf-definition'}
                    if key not in candidates or len(sentence) < len(candidates[key]['quote']):
                        candidates[key] = item
        if candidates:
            result[mid] = {'pdfSha256':source['sha256'], 'anchors':list(candidates.values())}
output = Path(sys.argv[2])
output.write_text(json.dumps(result, ensure_ascii=False, indent=1) + '\n')
print(f'{sum(len(x["anchors"]) for x in result.values())} definition candidates in {len(result)} modules')
