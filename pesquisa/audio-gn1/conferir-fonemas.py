# Phoneme check of the Latin track against IPA-GN-1 (development tool, not part of the build).
# Recognizes each verse straight to IPA (wav2vec2 XLSR-53 espeak, no orthographic prior) and
# flags only consonant contrasts that change the word: k/tʃ, g/dʒ, sk/ʃ, gn, ts.
# Usage: python conferir-fonemas.py PRIVATE/track.wav gn-1   (needs torch, transformers, soundfile, scipy)
import json,re,subprocess,sys
from pathlib import Path
import torch,soundfile as sf
from scipy.signal import resample_poly
from transformers import Wav2Vec2ForCTC,Wav2Vec2Processor
HERE=Path(__file__).parent
NAME='facebook/wav2vec2-xlsr-53-espeak-cv-ft'
proc=Wav2Vec2Processor.from_pretrained(NAME); model=Wav2Vec2ForCTC.from_pretrained(NAME).eval()
def phones(path,start,end):
    x,sr=sf.read(path,dtype='float32'); x=x[int(start*sr):int(end*sr)]
    x=resample_poly(x,16000,sr).astype('float32')
    with torch.no_grad(): ids=model(proc(x,sampling_rate=16000,return_tensors='pt').input_values).logits.argmax(-1)
    return proc.batch_decode(ids)[0]
UNITS={'t͡ʃ':'tʃ','d͡ʒ':'dʒ','t͡s':'ts','d͡z':'dz','kʷ':'k w','au̯':'a u'}
def expected(s):
    s=re.sub(r'[ˈˌ.ː]','',s).replace('ɛ','e').replace('ɔ','o'); out=[]; i=0
    while i<len(s):
        for u,r in UNITS.items():
            if s.startswith(u,i): out+=r.split(); i+=len(u); break
        else: out.append(s[i]); i+=1
    return out
def heard(s):
    t=[]
    for x in s.split():
        x=x.replace('ː','').replace('ɛ','e').replace('ɔ','o').replace('ɾ','r').replace('ɪ','i').replace('ʊ','u').replace('ð','d')
        t+={'aɪ':['a','i'],'aʊ':['a','u']}.get(x,[x])
    return t
KEY={('tʃ','k'),('tʃ','t'),('k','tʃ'),('dʒ','g'),('g','dʒ'),('ʃ','s'),('ʃ','k'),('ɲ','n'),('ɲ','g'),('ts','t')}
def align(a,b):
    n,m=len(a),len(b); D=[[0]*(m+1) for _ in range(n+1)]
    for i in range(n+1): D[i][0]=i
    for j in range(m+1): D[0][j]=j
    for i in range(1,n+1):
        for j in range(1,m+1): D[i][j]=min(D[i-1][j]+1,D[i][j-1]+1,D[i-1][j-1]+(a[i-1]!=b[j-1]))
    i,j,ops=n,m,[]
    while i>0 and j>0:
        if D[i][j]==D[i-1][j-1]+(a[i-1]!=b[j-1]): ops.append((i-1,a[i-1],b[j-1])); i-=1; j-=1
        elif D[i][j]==D[i-1][j]+1: i-=1
        else: j-=1
    return ops
verses=json.loads(subprocess.check_output(['node',str(HERE/'ipa.cjs'),'--esperado',sys.argv[2] if len(sys.argv)>2 else 'gn-1']))
total=0
for v in verses:
    seq=[];owner=[]
    for k,w in enumerate(v['palavras']): ph=expected(w['ipa']); seq+=ph; owner+=[k]*len(ph)
    rec=heard(phones(sys.argv[1],max(0,v['inicio']/1000-0.15),v['fim']/1000+0.2))
    bad={}
    for i,e,r in align(seq,rec):
        if (e,r) in KEY: bad.setdefault(owner[i],[]).append(f'{e}→{r}')
    total+=len(bad)
    print(f"{v['v']:2}",'; '.join(f"{v['palavras'][k]['w']} [{v['palavras'][k]['ipa']}] ({', '.join(x)})" for k,x in sorted(bad.items())) or '—',flush=True)
print('suspeitas:',total)
