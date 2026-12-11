"""Original, free acquisition tools; no contact collection or automatic messages."""
import html
from pathlib import Path
from urllib.parse import quote


def generate_acquisition_resources(write, page, origin, beta, email):
    message = (f'Want to try one short practice mission? Rize is a free public iPhone beta. '
               f'Install through TestFlight: {beta}\nInstallation help: {origin}/start')
    invite = f'''<p class="eyebrow">Invite a friend</p><h1>Practise something together.</h1><p class="lede">Know someone who wants a clearer next step? Send them an invitation if it would be useful.</p><section><h2>Your message</h2><label for="invitation">Preview before sharing</label><textarea id="invitation" rows="6" readonly>{html.escape(message)}</textarea><p><button class="button" id="share-invitation" type="button" hidden>Choose where to share</button> <button class="button" id="copy-invitation" type="button" hidden>Copy invitation</button></p><p id="share-status" role="status" aria-live="polite"></p><p><a href="mailto:?subject={quote('Try a Rize practice mission', safe='')}&amp;body={quote(message, safe='')}">Open an email draft</a> · <a href="sms:?body={quote(message, safe='')}">Open a text draft</a></p><noscript><p>Select and copy the message above, or use the draft links.</p></noscript></section><section><h2>No public post required</h2><p>App account and Apple TestFlight required. Sharing is optional, with no referral reward or installation quota. This page does not upload contacts or send a message for you. Choose recipients who would welcome it.</p><p><a href="/examples">Try an example first</a> · <a href="/beta-questions">Read the beta questions</a></p></section><script src="/press-assets/invite.js" defer></script>'''
    write('invite.html', page('/invite', 'Invite a friend to Rize', 'Preview and voluntarily share an invitation to the free Rize iPhone beta.', invite))
    write('press-assets/invite.js', (Path(__file__).with_name('invite.js')).read_text(encoding='utf-8'))
    write('beta-session.html', page('/beta-session', 'Try one Rize mission', 'A simple voluntary beta test: try one mission and report one confusing step.', f'''<p class="eyebrow">Help shape the beta</p><h1>One mission.<br>One honest observation.</h1><p class="lede">Try Rize for a goal you actually care about. Tell us where the next step felt clear—or where it didn’t.</p><p><a class="button" href="{beta}">Install the free TestFlight beta</a></p><p>iPhone, Apple TestFlight and an app account required. Installation and setup take extra time.</p><section><h2>A small test</h2><ol><li>Choose your goal and a session length that fits today.</li><li>Follow one mission. Notice whether the example helps you make an actual attempt.</li><li>Complete the reflection and quiz when you have done the work. If something blocks you, stop and report it.</li></ol><p>You can stop at any point. There is no obligation to return, refer a friend or leave a positive review.</p></section><section><h2>Three useful questions</h2><ul><li>Was it clear what to do next?</li><li>What did the attempt help you notice?</li><li>What was confusing or a poor fit for your goal?</li></ul><p>Email <a href="mailto:{email}?subject=Rize%20beta%20feedback">{email}</a> with your build number and the screen involved. Please omit passwords, private work and other people’s information. A public testimonial or screenshot is not required.</p></section><section><h2>Not ready to install?</h2><p>Try a <a href="/examples">worked example</a> without an app account. Rize supports practice; completing a mission does not establish mastery. <a href="/beta-questions">More beta questions</a>.</p></section>'''))
    editorial = f'''RIZE EDITORIAL BRIEF — December 9, 2026

PURPOSE
Help people turn a broad skill goal into a practical next action they can try
and review. This is the product’s purpose, not measured evidence of results.

FOUNDER
Aayush Soni is an independent developer based in Brampton, Ontario, Canada.
He is building Rize: Daily Skill Missions, a public iPhone TestFlight beta.

WHAT IS AVAILABLE
Public beta 1.0.2 (41), plus separate free web exercises and practice worksheets.
The app requires an account and Apple TestFlight. The web examples do not.
Missions connect resources, an attempt, reflection/evidence and a quiz.
No independently measured learning gains, retention gains or universal skill
mastery are claimed. This is not an announcement of a public App Store launch.

THREE POSSIBLE EDITORIAL ANGLES
Education: Can a learner explain the next action after reading one mission?
Photography: Compare two frames after making one deliberate change.
Programming: Predict a function’s output, inspect a mismatch, then rerun it.
These are independent review questions, not success stories or endorsements.

FAQ
Can I test it? The public invitation is below, subject to beta availability.
Are interviews arranged? Request availability; no interview date is confirmed.
Are positive reviews expected? No. Editorial judgement remains independent.
Is coverage paid? No paid placement or sponsorship is offered.
Are teaching graphics screenshots? No. Request verified iPhone captures.
Can I quote a user? No user testimonial or permission is supplied in this kit.

TestFlight: {beta}
Installation: {origin}/start
Examples: {origin}/examples
Press resources: {origin}/press
Contact: Aayush Soni, {email}
'''
    write('press-assets/editorial-brief.txt', editorial)
    host = f'''RIZE VOLUNTARY COMMUNITY HOST GUIDE — December 9, 2026

An invitation to run a free exercise with willing adult participants.
No host, institution, partnership or session is confirmed by this guide.

1. Ask the organiser or moderator whether a short practice session fits.
   Disclose your relationship with Rize. Respect a refusal or no-promotion rule.
2. Choose one worked example and use the 20-minute agenda below.
   Offer a worksheet alternative: no app, account or public post required.
3. Invite predictions, an individual attempt and a voluntary discussion.
   Give everyone a way to pass. Do not record attendees without permission.
4. Ask whether the task was clear and what was confusing. Do not collect
   attendee lists, credentials, school records or private work for Rize.
5. Offer the beta link only if relevant. No recruitment quota, reward,
   required review, positive quote or marketing subscription is involved.

Agenda: {origin}/workshop
Examples: {origin}/examples
Printable kits: {origin}/organiser-kits
Optional beta test: {origin}/beta-session
Contact for a proposed pilot: {email}
Request agreement before naming any group as a partner.
'''
    host += f'''
HELP-FIRST CONVERSATION
Ask what the person wants to work towards, what is blocking their next attempt,
and what small result they could inspect today. Listen before recommending an
app. Offer an existing worksheet or example if it fits; an installation is not
required. Let them decide whether to try again or invite someone else.
Conversation card: {origin}/growth-assets/first-step-conversation.txt
'''
    write('growth-assets/community-host-brief.txt', host)
    write('growth-assets/first-step-conversation.txt', f'''RIZE — A FIRST-STEP CONVERSATION
An original free activity for willing adult participants. Keep this card private
unless you choose to share it. No account, purchase or public post required.

ASK, THEN LISTEN
1. What would you like to get better at, and why does it matter to you?
2. What is making the next attempt difficult right now?
3. What small thing could you try and inspect today?

CHOOSE ONE OBSERVABLE STEP
Study: choose a short source, close it, explain one idea, then check a gap.
Coding: predict one toy function's output, run it, compare and change one thing.
Photography: take two safe frames with one deliberate change; compare the result.
Worked examples: {origin}/examples

MY PLAN
My goal: ____________________
The obstacle: ____________________
One small attempt: ____________________
How I will inspect it: ____________________
What happened: ____________________
One adjustment I choose: ____________________

HELP WITHOUT AN OBLIGATION
Offer a relevant example, explain an instruction or help inspect a result only
if invited. Say when the goal is outside your expertise. Do not turn medical,
legal, financial or dangerous tasks into an improvised practice challenge.
Do not ask for passwords, private files, a review or an installation in exchange.
Ask separately before photographing, recording, quoting or publishing a story.
An app invitation is optional after the exercise: {origin}/invite
No outcome, partnership or participant story is implied by this activity.
''')
    # Add small contextual links to existing pages rather than a second navigation system.
    additions = {
        'press': '<section><h2>A concise editorial brief</h2><p><a href="/press-assets/editorial-brief.txt">Founder introduction, product FAQ and three story angles (text)</a>. Independent coverage is welcome; no endorsement is implied.</p></section>',
        'community': '<section><h2>Help someone take a first step</h2><p>Ask what they want to improve, what is blocking them and what they could try today. Listen before suggesting an app.</p><ol><li>Choose a small action together.</li><li>Offer a relevant <a href="/examples">free worked example</a>.</li><li>Inspect the attempt and let them choose an adjustment.</li></ol><p><a href="/growth-assets/first-step-conversation.txt">Download the first-step conversation card</a>. No signup or installation required. Ask separately before recording or sharing anyone’s story.</p></section><section><h2>Host one useful session</h2><p><a href="/growth-assets/community-host-brief.txt">Read the voluntary community host guide</a>, then agree a session with your organiser. <a href="/invite">Invite a friend</a>.</p></section>',
        'start': '<section><h2>Make the beta useful</h2><p><a href="/beta-session">Try one mission and report one confusing step</a>. Already found it useful? <a href="/invite">Preview an invitation for a friend</a>.</p></section>',
        'share-progress': '<section><h2>Prefer a simple invitation?</h2><p><a href="/invite">Preview and share the public beta link</a>. No progress details required.</p></section>',
        'organiser-kits': '<section><h2>Before inviting a group</h2><p><a href="/growth-assets/community-host-brief.txt">Use the voluntary host guide</a>. Organiser agreement comes first.</p></section>',
    }
    public = Path(__file__).resolve().parents[1] / 'public'
    for slug, body in additions.items():
        path = public / (slug + '.html')
        write(slug + '.html', path.read_text(encoding='utf-8').replace('<aside class="cta">', body + '<aside class="cta">', 1))
    return ['/invite', '/beta-session']
