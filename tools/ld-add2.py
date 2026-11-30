#!/usr/bin/env python3
# stdin: {"id": {"đầu đoạn": " câu thêm", ...}, ...}
import json,sys
for i,add in json.load(sys.stdin).items():
  p=f'luyen-doc/data/{i}.json'; d=json.load(open(p))
  for x in d['paras']:
    for k,v in add.items():
      if x['t'].startswith(k): x['t']+=v
  json.dump(d,open(p,'w'),ensure_ascii=False,indent=1)
