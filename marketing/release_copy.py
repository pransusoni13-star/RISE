"""Verified release copy for fresh films only; distributed files stay frozen."""
import json
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse


def verified_release(state, now=None):
    try:
        checked = datetime.fromisoformat(state['checkedAt'])
        age = ((now or datetime.now(timezone.utc)) - checked).total_seconds()
        url = urlparse(state['storeUrl'])
        return (state.get('publicLive') is True and state.get('appId') == 6817547191
                and state.get('country') == 'ca' and state.get('listingHttpStatus') == 200
                and (state.get('listingIdentityVerified') is True or state.get('lookupCount', 0) > 0)
                and 0 <= age <= 86400 and url.scheme == 'https'
                and url.hostname == 'apps.apple.com' and '/id6817547191' in url.path)
    except (KeyError, TypeError, ValueError):
        return False


def load_release():
    try:
        return json.loads(Path(__file__).with_name('app-store-launch-state.json').read_text(encoding='utf-8'))
    except (OSError, ValueError):
        return {}


def public_caption(spec, state):
    if not verified_release(state):
        raise ValueError('A fresh verified public Apple listing is required')
    if spec.get('socialCaptionAppStore'):
        caption = spec['socialCaptionAppStore']
        if state['storeUrl'] not in caption or 'testflight.apple.com' in caption.lower():
            raise ValueError('Public caption must use the verified App Store destination')
        return caption
    paragraphs = spec.get('socialCaption', '').strip().split('\n\n')
    # Retain the creative hook/practice guidance; replace the availability block.
    opening = [p for p in paragraphs[:2] if p and not any(x in p.lower() for x in ('testflight', 'beta', 'http'))]
    question = next((p for p in reversed(paragraphs) if p.endswith('?')), 'Which skill are you practising this week?')
    tags = next((p for p in reversed(paragraphs) if p.startswith('#')), '#RizeApp #LearnByDoing #SkillPractice')
    return '\n\n'.join(opening + [
        'Rize turns a skill goal into guided practice, examples and quizzes.',
        f"Get Rize on the App Store: {state['storeUrl']}\nA Rize account is required. Search Rize: Daily Skill Missions in the App Store.",
        question, tags])
