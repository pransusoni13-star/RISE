"""List every tracked action and every concept with its actual status."""
import json
from pathlib import Path

ROOT=Path(__file__).resolve().parent
ledger=json.loads((ROOT/'growth-action-ledger.json').read_text(encoding='utf-8'))
manifest=json.loads((ROOT/'campaign-pack-1140/manifest.json').read_text(encoding='utf-8'))
lines=['RIZE FREE MARKETING - COMPLETE REGISTER',f"Updated {ledger['updated']}. No paid marketing purchased.",'',
       'Two different inventories follow: 75 execution actions and 1,140 topic-format concepts.',
       'These are not 1,215 independent acquisition channels. Prepared is not published.',
       'Read the status and prerequisite for each item before calling it complete.','',
       'PART A - ALL 75 EXECUTION ACTIONS','Counts: '+json.dumps(ledger['counts']), '']
for row in ledger['actions']:
    lines += [f"{row['id']:02} [{row['status']}] {row['action']}",'']
lines += ['PART B - ALL 1,140 TOPIC-FORMAT CONCEPTS',
          'The local campaign-pack-1140/index.html contains each material. No external campaign is inferred from creating its draft.','']
for row in manifest['entries']:
    lines += [f"{row['id']} | {row['track']} | {row['topic']} | {row['format']}",
              f"Status: {row['status']} | Material: {row['file']}",
              'Needed before distribution: '+row['requires'],'']
assert len(ledger['actions'])==75 and len(manifest['entries'])==1140
(ROOT/'full-marketing-register.txt').write_text('\n'.join(lines)+'\n',encoding='utf-8')
print('Listed all 75 execution actions and all 1,140 concepts.')
remaining=[row for row in ledger['actions'] if row['status']!='delivered']
pending=['RIZE MARKETING - NOT FULLY COMPLETED',f"Updated {ledger['updated']}.",
         f'{len(remaining)} of the 75 tracked execution actions remain prepared, partial or dependent on external input.',
         'All 1,140 concept materials exist; external distribution of those concepts is not claimed.',
         'Build 41 is already available in public TestFlight. Website resource changes do not require another binary.','']
for row in remaining:
    pending += [f"{row['id']:02} [{row['status']}] {row['action']}",'']
(ROOT/'not-completed.txt').write_text('\n'.join(pending)+'\n',encoding='utf-8')
