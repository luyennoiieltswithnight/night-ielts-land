# Kiểm tra dữ liệu Luyện Reading: số câu liên tục đúng khoảng q, mỗi câu có đáp án + giải thích, câu bằng chứng có thật trong bài.
import json,glob,re,sys
bad=0
for f in sorted(glob.glob('luyen-doc/data/*.json')):
    d=json.load(open(f)); txt=' '.join(p['t'] for p in d['paras']); ns=[]
    words=len(txt.split())
    for g in d['groups']:
        if g['type'] not in ('tfng','ynng','mcq','multi','heading','match','grid','text','table','wordbank'): print(f,'loại câu lạ',g['type']); bad+=1
        for q in g['qs']:
            nn=q.get('ns') or [q['n']]; ns+=nn
            if not q.get('ex'): print(f,nn,'thiếu giải thích'); bad+=1
            if q.get('ev') and q['ev'] not in txt: print(f,nn,'KHÔNG thấy bằng chứng trong bài:',q['ev'][:80]); bad+=1
            if g['type'] in ('text','table','wordbank'):
                body=' '.join(g.get('lines') or [])+' '.join(c for r in g.get('rows',[]) for c in r)
                if '{%d}'%q['n'] not in body: print(f,q['n'],'thiếu ô trống'); bad+=1
                if g['type']!='wordbank':
                    for a in q['a'][:1]:
                        if a.lower() not in txt.lower(): print(f,q['n'],'đáp án không có nguyên văn trong bài:',a); bad+=1
            if g['type']=='mcq' and q['a'] not in 'ABCDE'[:len(q['o'])]: print(f,nn,'đáp án mcq sai'); bad+=1
    exp=list(range(d['q'][0],d['q'][1]+1))
    if sorted(ns)!=exp: print(f,'số câu',sorted(ns),'≠',exp); bad+=1
    if words<(640 if d['part']==1 else 680): print(f,'BÀI NGẮN',words,'từ'); bad+=1
    print(f, words,'từ ·',len(ns),'câu')
print('LỖI:',bad); sys.exit(1 if bad else 0)
