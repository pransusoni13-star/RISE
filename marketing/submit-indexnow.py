"""Notify IndexNow of this batch's changed public pages, only on --submit.

No analytics/user data. A 200/202 receipt is not evidence of indexing or ranking.
Protocol: https://www.indexnow.org/documentation
"""
import argparse
import datetime
import json
import re
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

ORIGIN = 'https://rise-daily-skill-missions.vercel.app'
ROUTES = ['/start','/beta-questions','/examples','/practice-library','/workshop','/updates','/resources','/launch-kit','/about-rize']


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--key-file', required=True)
    parser.add_argument('--submit',action='store_true')
    parser.add_argument('--receipt',required=True)
    parser.add_argument('--batch', choices=['campaign', 'video'], default='campaign')
    args = parser.parse_args()
    key = Path(args.key_file).read_text(encoding='utf-8').strip()
    if not re.fullmatch(r'[a-zA-Z0-9-]{8,128}',key):
        raise ValueError('Invalid ownership key')
    routes = ['/videos'] if args.batch == 'video' else ROUTES
    payload = {'host':ORIGIN.split('//')[1],'key':key,'keyLocation':ORIGIN+'/'+key+'.txt','urlList':[ORIGIN+p for p in routes]}
    if not args.submit:
        print(f'Dry run: {len(routes)} changed public pages, no notification sent.')
        return
    with urlopen(payload['keyLocation'],timeout=20) as response:
        if response.status != 200 or response.read().decode().strip() != key:
            raise RuntimeError('Live ownership file does not match; nothing submitted')
    for url in payload['urlList']:
        with urlopen(Request(url,method='HEAD'),timeout=20) as response:
            if response.status != 200:
                raise RuntimeError('Changed public page unavailable; nothing submitted')
    request = Request('https://api.indexnow.org/indexnow', data=json.dumps(payload).encode('utf-8'),headers={'Content-Type':'application/json; charset=utf-8'},method='POST')
    try:
        with urlopen(request,timeout=30) as response:
            status, body = response.status, response.read(4000).decode('utf-8','replace')
    except HTTPError as error:
        status, body = error.code, error.read(4000).decode('utf-8','replace')
    receipt = {'timestamp':datetime.datetime.now(datetime.timezone.utc).isoformat(),'host':payload['host'],'urlList':payload['urlList'],'httpStatus':status,'response':body,'received':status in [200,202],'keyValidationPending':status==202,'indexingOrRankingConfirmed':False,'paidMarketingPurchased':False}
    Path(args.receipt).write_text(json.dumps(receipt,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({k:receipt[k] for k in ['httpStatus','received','keyValidationPending','indexingOrRankingConfirmed']}))
    if not receipt['received']:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
