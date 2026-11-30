# Sinh luyen-doc/index.json: đủ 153 ô (mỗi passage của mỗi đề), ô nào đã soạn bài Inspired thì có title + avail.
import json,glob,os
src=[x for x in json.load(open('parts-index.json')) if x['skill']=='reading']
have={}
for f in glob.glob('luyen-doc/data/*.json'):
    d=json.load(open(f)); have[d['id']]=d
out=[]
for x in src:
    pid=('c' if x['set']=='cam' else 'r')+x['book']+'t'+str(x['test'])+'p'+str(x['part'])
    d=have.get(pid)
    out.append({'id':pid,'set':x['set'],'book':x['book'],'test':x['test'],'part':x['part'],'types':x['types'],'labels':x['labels'],'q':x['q'],
                'title':d['title'] if d else None,'avail':bool(d)})
json.dump(out,open('luyen-doc/index.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(out),'ô,',sum(o['avail'] for o in out),'đã soạn')
