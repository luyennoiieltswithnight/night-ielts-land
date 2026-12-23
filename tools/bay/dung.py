# Dựng bay.json cho Bệnh án Reading, Listening: mỗi đề -> 40 mục "loại~đáp án~phần~thêm" để xếp câu sai vào loại bẫy (không chép nội dung đề).
# Thêm hoặc sửa đề thì chạy lại ở gốc repo:  python3 tools/bay/dung.py
#   loại: f True/False/Not Given, m trắc nghiệm, u chọn nhiều, h heading, g tìm đoạn, l nối, w chọn từ trong khung, x điền từ, p bản đồ
#   thêm: f = y khi đề dùng YES / NO; m, u = các đáp án sai có chữ giống bài (+ * khi đáp án đúng viết lại bằng chữ khác); x = số từ cho phép (s = được viết số); l = n người, k nửa sau câu, y khác
import re,json,glob,html,sys,collections,os
B=(sys.argv[1] if len(sys.argv)>1 else '.').rstrip('/')+'/'
def khoi(s,i):
    d=0;q=None;esc=False
    for j in range(i,len(s)):
        c=s[j]
        if q:
            if esc: esc=False
            elif c=='\\': esc=True
            elif c==q: q=None
            continue
        if c in '"\'`': q=c
        elif c in '[{': d+=1
        elif c in ']}':
            d-=1
            if d==0: return s[i:j+1]
def doc(p):
    s=open(p,encoding='utf8').read(); m=re.search(r'questionsData\s*=\s*(?=\[)',s)
    return s,(json.loads(khoi(s,m.end())) if m else None)
STOP=set('a an the of to in on at for from by with and or but nor so as is are was were be been being am do does did have has had will would can could may might must shall should not no it its this that these those they them their he she his her him we our you your i my me who whom whose which what when where why how than then there here if because while about into over under more most less least very too also only just such some any each every both all other another own same up down out off again once during before after between through people person thing things way make makes made get gets got one two three new use used using want wants need needs help helps much many'.split())
def goc(w):
    w=re.sub(r"[^a-z0-9]","",w.lower())
    for s in ('ations','ation','ingly','edly','ments','ment','ness','ings','ing','ies','ied','est','ers','er','ed','es','ly','s'):
        if w.endswith(s) and len(w)-len(s)>=3: w=w[:-len(s)]; break
    return w[:-1] if len(w)>4 and w.endswith('e') else w
def chu(t): return [goc(w) for w in re.findall(r"[A-Za-z0-9']+",re.sub(r'<[^>]+>',' ',html.unescape(t))) if w.lower() not in STOP and len(w)>2]
def bo(t): return re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>',' ',t))).strip()
def gioi(ins):
    u=bo(ins).upper()
    if 'THREE WORDS' in u: n=3
    elif 'TWO WORDS' in u: n=2
    elif 'ONE WORD' in u: n=1
    else: n=0
    return str(n)+('s' if 'NUMBER' in u else '')
LOAI={'tfng':'f','mcq':'m','multi':'u','heading':'h','grid':'g','list_match':'l','matching':'l','wordbank':'w','flowchart':'w','text':'x','table':'x','inline':'x','planlabel':'p'}
def mot(p):
    s,D=doc(p)
    if not D: return None
    nghe='/listening/' in p; out=[]; n=0; doan={}
    # vùng chữ quanh bằng chứng
    vung={}
    for m in re.finditer(r'<p[^>]*>(.*?)</p>',s,re.S):
        for k in re.findall(r'id="loc-(\d+)"',m.group(1)): vung[int(k)]=m.group(1)
    paras=[m.group(1) for m in re.finditer(r'<p[^>]*>(.*?)</p>',s,re.S)]
    if nghe:
        for i,x in enumerate(paras):
            for k in re.findall(r'id="loc-(\d+)"',x): vung[int(k)]=' '.join(paras[max(0,i-3):i+3]) if len(x)<900 else x
    for si,P in enumerate(D):
        for g in P:
            t=LOAI.get(g['type'],'x'); ins=g.get('instruction','')
            for q in g['questions']:
                n+=1; a=str(q['answer']).strip(); them=''
                if t=='f': a={'TRUE':'T','YES':'T','FALSE':'F','NO':'F','NOT GIVEN':'N'}.get(a.upper(),a)
                if t=='f' and str((g.get('labels') or ['T'])[0]).upper().startswith('Y'): them='y'
                if t in 'mu':
                    op=q.get('options') or g.get('options') or []; v=set(chu(vung.get(n,'')))
                    def ty(o):
                        w=set(chu(re.sub(r'^[A-Z]\.\s*','',o))); return (len(w&v)/len(w) if w else 0, len(w&v))
                    T={o.split('.')[0].strip():ty(o) for o in op}; dung=T.get(a,(0,0))
                    them=''.join(sorted(k for k,x in T.items() if k!=a and x[1] and x[0]>=.5))+('*' if dung[0]<.34 else '')
                if t=='x': them=gioi(ins)
                if t=='l':
                    op=' '.join(g.get('options',[])); u=bo(ins).lower()
                    them='n' if re.search(r'person|people|researcher|expert|scientist|writer|critic|speaker says about|academic',u) and not nghe else 'k' if 'ending' in u else 'y'
                out.append('~'.join([t,a,str(si+1),them]).rstrip('~'))
    return out
if __name__=='__main__':
    R={}
    for p in sorted(glob.glob(B+'luyen-doc/de/*.html')+glob.glob(B+'listening/*/*.html')+glob.glob(B+'reading/*/*.html')):
        L=mot(p)
        if L: R[p[len(B):-5]]=L
    ra=os.path.join(B,'bay.json') if len(sys.argv)<3 else sys.argv[2]
    json.dump({'v':1,'d':R},open(ra,'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
    print(len(R),'đề,',os.path.getsize(ra),'byte ->',ra)
