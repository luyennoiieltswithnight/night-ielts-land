#!/usr/bin/env python3
# Dùng: ld-add.py <id> '<json {"đầu đoạn": " câu thêm"}>'
import json,sys
i,add=sys.argv[1],json.loads(sys.argv[2])
p=f'luyen-doc/data/{i}.json'; d=json.load(open(p))
for x in d['paras']:
  for k,v in add.items():
    if x['t'].startswith(k): x['t']+=v
json.dump(d,open(p,'w'),ensure_ascii=False,indent=1)
