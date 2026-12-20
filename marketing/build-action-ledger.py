"""Summarise the finite 75-action record, without conflating assets with campaigns."""
import json
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent
delivered = {1,2,3,4,5,6,7,8,12,16,17,20,22,23,25,26,27,28,29,30,31,32,35,44,58,66,69,72,73,74,75}
delivered |= {9,10,11,13,14,15,34}
prepared = {24}
partial = {18,19,21,33,36,37,38,43,46,62,65,70}
assert not (delivered & prepared or delivered & partial or prepared & partial)
entries=[]
for line in (ROOT / 'remaining-actions-status.txt').read_text(encoding='utf-8').splitlines():
    match=re.match(r'^(\d{2}) (.+)',line)
    if match:
        number=int(match[1])
        entries.append({'id':number,'action':match[2],'status':'delivered' if number in delivered else 'prepared' if number in prepared else 'partial' if number in partial else 'needs_external_input_or_evidence','costCommitted':0})
    elif line.startswith('   ') and entries:
        entries[-1]['action']+=' '+line.strip()
assert [entry['id'] for entry in entries] == list(range(1,76))
data={'updated':'2026-12-15','scope':'75 tracked follow-through actions, not every possible marketing strategy. Delivered includes specific assets and completed actions; it does not mean 75 live acquisition channels. Prepared means a draft, script or workflow exists.','counts':dict(Counter(entry['status'] for entry in entries)),'conceptMaterials':1140,'conceptsDistributed':0,'publicDirectoryListings':2,'verifiedDeveloperListings':1,'publicResourceReleases':1,'newOutreachContacts':16,'confirmedEditorialForms':4,'confirmedPodcastApplications':1,'unconfirmedCreatorForms':1,'socialPostsPublished':1,'nativeInstagramSchedulesConfirmed':4,'replyMessagesSentAfterInitialOutreach':2,'paidMarketingPurchased':False,'actions':entries}
data['confirmedQueuedDirectorySubmissions']=1
data['confirmedDirectoryIssueSubmissions']=1
data['knownInitialEmailBounces']=1
data['emailCountMeaning']='Initial individual outgoing attempts; one known hard bounce. Sent is not proof of inbox delivery or coverage.'
(ROOT / 'growth-action-ledger.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps(data['counts']))
