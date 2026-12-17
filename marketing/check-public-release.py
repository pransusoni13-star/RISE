"""Read-only Apple availability check; never releases or purchases an app."""
import json
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from urllib.parse import urlparse
from html.parser import HTMLParser


class ListingMeta(HTMLParser):
    def __init__(self):
        super().__init__()
        self.values = {}

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'meta' and attrs.get('property') in ('og:title', 'og:url'):
            self.values[attrs['property']] = attrs.get('content', '')

APP_ID = 6817547191
LOOKUP = f'https://itunes.apple.com/lookup?id={APP_ID}&country=ca'
state = {'appId': APP_ID, 'country': 'ca', 'publicLive': False,
         'checkedAt': datetime.now(timezone.utc).isoformat(), 'lookupUrl': LOOKUP,
         'storeUrl': f'https://apps.apple.com/ca/app/id{APP_ID}', 'lookupCount': None,
         'listingHttpStatus': None, 'listingIdentityVerified': False, 'error': None}
try:
    with urlopen(Request(LOOKUP, headers={'User-Agent': 'Rize availability check'}), timeout=20) as response:
        result = json.load(response)
    state['lookupCount'] = result.get('resultCount', 0)
    app = next((x for x in result.get('results', []) if x.get('trackId') == APP_ID), None)
    if app:
        candidate = app.get('trackViewUrl', '')
        parsed = urlparse(candidate)
        if parsed.scheme != 'https' or parsed.hostname != 'apps.apple.com' or f'/id{APP_ID}' not in parsed.path:
            raise ValueError('Unexpected public store destination')
        state.update(storeUrl=candidate, name=app.get('trackName'), version=app.get('version'), price=app.get('price'))
    try:
        with urlopen(Request(state['storeUrl'], headers={'User-Agent': 'Rize availability check'}), timeout=20) as response:
            state['listingHttpStatus'] = response.status
            metadata = ListingMeta()
            metadata.feed(response.read().decode('utf-8'))
            canonical = metadata.values.get('og:url', '')
            parsed = urlparse(canonical)
            state['listingTitle'] = metadata.values.get('og:title', '')
            state['listingIdentityVerified'] = (parsed.hostname == 'apps.apple.com'
                and parsed.path.startswith('/ca/app/') and f'/id{APP_ID}' in parsed.path
                and state['listingTitle'] == 'Rize: Daily Skill Missions App - App Store')
            if state['listingIdentityVerified']:
                state['storeUrl'] = canonical
    except HTTPError as error:
        state['listingHttpStatus'] = error.code
    # Apple's lookup index can lag a genuine live public product page.
    state['publicLive'] = bool(state['listingHttpStatus'] == 200 and (app or state['listingIdentityVerified']))
except Exception as error:
    state['error'] = type(error).__name__
Path(__file__).with_name('app-store-launch-state.json').write_text(json.dumps(state, indent=2) + '\n', encoding='utf-8')
print(json.dumps(state))
