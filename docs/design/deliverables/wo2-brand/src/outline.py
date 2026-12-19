# usage: python3 outline.py '<json list of [fontfile, text, tracking_em]>'  -> json list of {d,width,upm,cap}
import sys, json
from wordmark import shape
reqs = json.loads(sys.argv[1])
print(json.dumps([shape(f, t, tr) for f, t, tr in reqs]))
