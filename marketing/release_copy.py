"""App Store copy for new Rize films. Never modify distributed videos."""
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse

APPLE_ID = 6817547191
STORE_URL = f'https://apps.apple.com/ca/app/rize-daily-skill-missions/id{APPLE_ID}'
APP_NAME = 'Rize: Daily Skill Missions'


def is_store_url(value):
    if not isinstance(value, str):
        return False
    try:
        url = urlparse(value)
    except ValueError:
        return False
    return (url.scheme == 'https' and url.netloc == 'apps.apple.com'
            and re.fullmatch(rf'/ca/app/(?:[\w-]+/)?id{APPLE_ID}/?', url.path) is not None
            and not url.params and not url.fragment)


def verified_release(state, now=None):
    if not isinstance(state, dict):
        return False
    try:
        checked = datetime.fromisoformat(state['checkedAt'])
        age = ((now or datetime.now(timezone.utc)) - checked).total_seconds()
        return (state.get('publicLive') is True and state.get('appId') == APPLE_ID
                and state.get('country') == 'ca' and state.get('listingHttpStatus') == 200
                and (state.get('listingIdentityVerified') is True
                     or (state.get('lookupCount', 0) > 0 and state.get('name') == APP_NAME))
                and 0 <= age <= 86400 and is_store_url(state.get('storeUrl')))
    except (KeyError, TypeError, ValueError):
        return False


def load_release():
    try:
        return json.loads(Path(__file__).with_name('app-store-launch-state.json').read_text(encoding='utf-8'))
    except (OSError, ValueError):
        return {}


def public_caption(spec, state):
    """Validate before rendering so an unavailable listing never creates a beta ad."""
    if not verified_release(state):
        raise ValueError('Check the live Canadian Apple listing before preparing a film')
    caption = spec.get('socialCaptionAppStore') or spec.get('socialCaption')
    if not isinstance(caption, str) or not caption.strip():
        raise ValueError('Write a caption specific to this film')
    caption = caption.strip()
    links = re.findall(r'https?://\S+', caption, re.I)
    if (links != [state['storeUrl']] or re.search(r'\b(?:TestFlight|beta)\b', caption, re.I)
            or 'App Store' not in caption or APP_NAME not in caption):
        raise ValueError('Use the exact Rize name and verified App Store link once, without beta copy')
    if re.search(r'\bfree\b', caption, re.I) and state.get('price') != 0:
        raise ValueError('Confirm the current price before describing Rize as free')
    if not re.search(r'\baccount (?:is )?required\b', caption, re.I):
        raise ValueError('Explain that a Rize account is required')
    tags = re.findall(r'(?<!\S)#(\w+)(?=\s|$)', caption)
    if caption.count('#') != 5 or len({tag.casefold() for tag in tags}) != 5:
        raise ValueError('Use exactly five distinct hashtags separated by spaces')
    if '?' not in caption or '📲' not in caption or '💬' not in caption:
        raise ValueError('Include a question, a 📲 download line and a 💬 invitation')
    if len(caption) > 2200:
        raise ValueError('Shorten the caption to 2200 characters or fewer')
    return caption
