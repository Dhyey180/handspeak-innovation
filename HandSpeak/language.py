"""English to the clip vocabulary. Preserve unknown names and negation."""
import re, unicodedata
from pathlib import Path
from nltk.stem.porter import PorterStemmer
from difflib import get_close_matches

CLIPS = Path(__file__).resolve().parent/'web'/'clips'
VOCAB = {p.stem.lower():p.stem for p in sorted(CLIPS.glob("*.mp4"))}
STEMMER = PorterStemmer()
stem = STEMMER.stem
STEMS = {stem(w):w for w in VOCAB if len(w)>2 and ' ' not in w}
ALIASES = dict(hi='hello',hey='hello',goodbye='bye',thanks='thank you',beautifully='beautiful',
               went='go',gone='go',came='come',ate='eat',eaten='eat',saw='see',seen='see',did='do',
               learnt='learn',better='better',myself='self',okay='ok')
CONTRACTIONS = {"i'm":"i am","you're":"you are","we're":"we are","he's":"he is","she's":"she is",
    "it's":"it is","what's":"what is","where's":"where is","how's":"how is","that's":"that is",
    "don't":"do not","doesn't":"does not","can't":"cannot","i'll":"i will","won't":"will not",
    "didn't":"did not","isn't":"is not","aren't":"are not","i've":"i have","let's":"let us"}
ARTICLES = {'a','an','the','am','is','are','was','were'}
def translate(text, literal=False):
    s=unicodedata.normalize("NFKD",text.lower().replace('’',"'"))
    s=''.join(c for c in s if not unicodedata.combining(c))
    if any(c.isalnum() and not c.isascii() for c in s):
        raise ValueError('Use English letters or digits. For a Gujarati name, type it in English.')
    pieces=re.findall(r"[a-z]+(?:'[a-z]+)?|[0-9]",s)
    if not pieces:
        raise ValueError('Type a word or number first.')
    words=[w for tok in pieces for w in (tok if literal else CONTRACTIONS.get(tok,tok)).split()]
    out=[]; spelled=[]; skipped=[]; idx=0
    while idx<len(words):
        w=words[idx]; idx+=1
        if literal:
            clean=w.replace("'","")
            out.extend(VOCAB[c] for c in clean)
            if len(clean)>1:spelled.append(clean)
            continue
        pair=w+' '+(words[idx] if idx<len(words) else '')
        if pair in VOCAB:
            out.append(VOCAB[pair]);idx+=1
            continue
        if w in ARTICLES and len(words)>1:
            skipped.append(w);continue
        if w=='i' and len(words)>1:w='me'
        base=ALIASES.get(w,w)
        if base not in VOCAB and base.endswith(('s','ed','ing','ly','er','est')):
            base=STEMS.get(stem(base),base)
        if base in VOCAB:
            if w in {'went','came','ate','saw','learnt','did'} or (w.endswith('ed') and w!=base):
                if 'Before' not in out and 'Will' not in out:out.insert(0,'Before')
            if w.endswith('ing') and w!=base and 'Now' not in out and 'Will' not in out and 'Before' not in out:
                out.insert(0,'Now')
            out.append(VOCAB[base])
        else:
            spelled.append(w)
            out.extend(VOCAB[c] for c in w if c in VOCAB)
    if not out:return translate(text,True)
    return dict(clips=out,spelled=spelled,skipped=skipped)

def suggestions(text):
    last=re.search('[a-z]+$',text.lower())
    if not last:return []
    word=last.group()
    words=[w for w in VOCAB if len(w)>1]
    starts=[w for w in words if w.startswith(word)]
    return [VOCAB[x] for x in dict.fromkeys(starts+get_close_matches(word,words,4,.59))][:4]

