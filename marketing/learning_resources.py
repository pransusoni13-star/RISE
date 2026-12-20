"""Original, useful acquisition resources; no fabricated results or testimonials."""
import html
import zipfile
from pathlib import Path


def generate_learning_resources(write, page, origin, store, email):
    e = html.escape
    routes = []
    def publish(slug, title, description, body):
        routes.append('/' + slug)
        write(slug + '.html', page('/' + slug, title, description, body))

    publish('questions', 'Questions about Rize for iPhone', 'Get help with downloading Rize from the App Store, creating an account, saving work and giving feedback.', f'''<p class="eyebrow">Before you install</p><h1>Questions about Rize</h1><section><h2>Where can I get Rize?</h2><p><a href="{store}">Download Rize on the App Store</a>. The app is free and requires an account. It is for ages 13 and up on iPhones running iOS 16.4 or later.</p><h2>Do I need the app to try the challenge?</h2><p>No. The separate <a href="/challenge">web study challenge</a> and downloadable worksheets work without an app account. The iPhone app has its own account setup.</p><h2>What does a mission include?</h2><p>A small practice task, learning resources, an attempt, a reflection and completion checks such as evidence and a quiz. Rize includes interactive examples for study, beginner coding and photography.</p><h2>Must I post my work publicly?</h2><p>No public social post or testimonial is required. The app’s mission-evidence flow is separate from optional promotional sharing. Choose material you have permission to use. Check the <a href="/privacy">privacy policy</a> before uploading.</p><h2>Will it make me an expert?</h2><p>Rize supports practice. Completing a mission is not proof of mastery, and we do not claim independently measured learning or retention gains.</p><h2>How do I report a problem?</h2><p>Email <a href="mailto:{email}">{email}</a> with your build number and the steps that led to the problem. Redact personal information from screenshots.</p><h2>Where can I see an example first?</h2><p><a href="/examples">Try three worked practice examples</a>, or read the <a href="/start">installation guide</a>.</p></section>''')
    publish('examples', 'Three small practice examples', 'Try original worked study, coding and photography exercises before installing Rize on iPhone.', '''<p class="eyebrow">Try before installing</p><h1>See the task.<br>Make an attempt.</h1><p class="lede">Three original exercises you can use independently of Rize. These are teaching examples, not user results or screenshots.</p><section><h2>Study: check the missing condition</h2><p>Read: “A triangle has three straight sides. A right triangle has one 90-degree angle.” Cover the sentence and explain it.</p><p>Illustrative mistake: “Every triangle has a 90-degree angle.” The missing condition is <strong>right</strong>. Correct the explanation, then try again with the source covered.</p><details><summary>Check your next attempt</summary><p>Can a triangle have no 90-degree angle? Yes. A triangle does not need a right angle; a right triangle does.</p></details><p><a href="/study">Try another study session</a></p></section><section><h2>Coding: decide before Run</h2><p>For a toy shop, total(price, quantity) should multiply non-negative numeric inputs and reject negative ones.</p><pre><code>total(4, 3)  → expected 12
total(4, 0)  → expected 0
total(4, -1) → expected rejection</code></pre><p>If your function adds price and quantity, the first case returns 7. Change the operation, rerun the normal and zero cases, then separately implement and test rejection. These cases do not establish that a real payment system is safe or complete.</p><details><summary>Does one passing case prove it works?</summary><p>No. A passing normal case does not prove the zero or invalid-input behaviour. Keep each expectation and test it.</p></details><p><a href="/coding">Get the coding practice card</a></p></section><section><h2>Photography: make one deliberate change</h2><p>Put a mug you own on a table. Choose its handle as your intended subject. Take frame A. From a safe position, move slightly sideways and take frame B without changing the filter or orientation.</p><p>Look for a background object overlapping the handle. Describe the visible difference. Choose the frame that better communicates your intention and say why. This is a composition exercise, not a promise that one position always produces a better photograph.</p><details><summary>What should you change next?</summary><p>Pick one visible distraction or frame edge to adjust. Keep other choices steady so you can describe what changed.</p></details><p><a href="/photography">Get the photography practice card</a></p></section><section><h2>Keep one observation</h2><p>What happened? What would you change? Keep the answer private, or discuss it voluntarily with a friend.</p><p><a href="/practice-library">Choose from 52 printable practice prompts</a></p></section>''')
    # A curated library of prompts is one page and one download, not 52 thin SEO pages.
    import importlib.util
    spec = importlib.util.spec_from_file_location('idea_topics', Path(__file__).with_name('build-idea-bank.py'))
    topics = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(topics)
    sections, worksheets = [], []
    for track, items in topics.TOPICS.items():
        cards = []
        for number, (title, task) in enumerate(items, 1):
            cards.append(f'<details><summary>{e(title)}</summary><p>{e(task)}</p><p>Before: predict one result. After: note what happened, compare it with the task and choose one adjustment.</p></details>')
            worksheets.append((f'{track}-{number:02}.txt', f'{title}\n\nTask: {task}\n\nMy prediction: ____________________\nMy actual attempt: ____________________\nWhat I compared it against: ____________________\nOne observation: ____________________\nMy next adjustment: ____________________\n\nKeep this sheet private unless you choose to share.\nOriginal Rize practice prompt; not an assessment of mastery.\n{origin}/{track}\n'))
        sections.append(f'<section><h2>{track.title()}</h2>'+''.join(cards)+'</section>')
    target = Path(__file__).resolve().parents[1] / 'public/growth-assets/practice-prompts-52.zip'
    with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED) as bundle:
        for name, text in worksheets:
            info = zipfile.ZipInfo(name,date_time=(2026,12,8,0,0,0)); info.compress_type=zipfile.ZIP_DEFLATED
            bundle.writestr(info,text.encode('utf-8'))
    # Read only a strict asset allowlist from the committed local campaign archive.
    # Never publish its outreach copy, manifest, offline index or participant workflows.
    source = Path(__file__).resolve().parent / 'campaign-pack/rize-campaign-materials.zip'
    graphics = target.with_name('practice-graphics-52.zip')
    with zipfile.ZipFile(source) as source_bundle, zipfile.ZipFile(graphics,'w',zipfile.ZIP_DEFLATED) as bundle:
        names = [f'card-{n:02}.svg' for n in range(1,53)] + [f'card-{n:02}-{size}.png' for n in range(1,53) for size in ['square','portrait','landscape']]
        for name in names:
            info = zipfile.ZipInfo(name,date_time=(2026,12,9,0,0,0)); info.compress_type=zipfile.ZIP_DEFLATED
            bundle.writestr(info,source_bundle.read(name))
        info=zipfile.ZipInfo('README.txt',date_time=(2026,12,9,0,0,0)); info.compress_type=zipfile.ZIP_DEFLATED
        bundle.writestr(info, ('RIZE ORIGINAL PRACTICE GRAPHICS\n52 prompts: study 01-18, coding 19-35, photography 36-52.\nEach prompt has an SVG source and square, portrait and landscape PNGs.\nYou may share and adapt these original graphics with attribution to Rize and the relevant free practice page. They are teaching prompts, not iPhone screenshots, verified achievements or evidence of user outcomes.\nOnly share where permitted. Do not claim a school, creator or community endorses Rize.\nFree practice: '+origin+'/practice-library\nGet Rize on the App Store for iPhone (free, account required): '+store+'\n').encode('utf-8'))
    publish('practice-library', '52 small practice prompts', 'Free study, beginner coding and photography prompts with printable observation sheets.', '<p class="eyebrow">Free practice library</p><h1>Choose one.<br>Try it today.</h1><p class="lede">52 small prompts. Each asks for an attempt, an observation and one adjustment.</p><p>These are practice prompts, not full courses. Begin with the <a href="/examples">worked examples</a> if you need a demonstration.</p><p><a class="button" href="/growth-assets/practice-prompts-52.zip" download>Download all 52 text worksheets</a></p><p><a href="/growth-assets/practice-graphics-52.zip" download>Download 52 practice graphics in three sizes (ZIP)</a>. Original teaching prompts, not app screenshots or verified achievements. Share only where permitted.</p>'+''.join(sections))
    publish('workshop', 'Run a voluntary 20-minute practice session', 'A free facilitator script for a small adult practice group using original Rize exercises.', '''<p class="eyebrow">Facilitator guide</p><h1>One useful group session.</h1><p class="lede">A free agenda for willing adult participants. No Rize partnership or scheduled appearance is implied.</p><section><h2>Before the session</h2><p>Choose one task from the <a href="/examples">worked examples</a>. Give participants a way to decline sharing, recording or installing anything. Use the web worksheet if accounts would get in the way.</p></section><section><h2>0–2 minutes: explain</h2><p>“We will try one small task and inspect the result. This is practice, not a test of you. You may keep your work private.”</p></section><section><h2>2–5 minutes: predict</h2><p>Read the finish line together. Ask what participants expect to notice. Clarify the instructions without doing the task for them.</p></section><section><h2>5–12 minutes: attempt</h2><p>Let people work individually. Offer help if requested. Do not collect private work, account credentials or student records.</p></section><section><h2>12–17 minutes: compare</h2><p>Ask volunteers: What happened? What differed from the prediction? Which adjustment would you try? Passing is fine.</p></section><section><h2>17–20 minutes: choose</h2><p>Invite one optional retry. Ask whether the task was clear and whether another session would be useful. A positive answer is feedback, not evidence they returned.</p><p><a href="/partners">Discuss a voluntary pilot</a></p></section>''')
    publish('updates', 'Rize for iPhone release notes', 'See when Rize launched on the App Store and find the latest practice exercises, setup help and free worksheets.',
            f'<p class="eyebrow">Release notes</p><h1>What’s new in Rize</h1>'
            f'<section><h2>December 17, 2026 · App Store launch</h2><p>Rize: Daily Skill Missions is available for iPhone in the Canadian App Store. Version 1.0.2 includes a replayable tour, daily practice steps, learning examples and quizzes.</p><p><a href="{store}">Download Rize free on the App Store</a>. A Rize account is required. Read the <a href="/start">installation guide</a> or <a href="/questions">app questions</a>.</p></section>'
            '<section><h2>December 9, 2026 · Sharing preview</h2><p>Early testers could preview an invitation and share a count of completed practice sessions. Private goals, notes and evidence stay out of that message.</p></section>'
            '<section><h2>December 8, 2026 · Free practice resources</h2><p>We published a <a href="/challenge">seven-day study challenge</a>, <a href="/examples">worked examples</a> and <a href="/practice-library">52 printable prompts</a>. The web exercises need no app or account.</p></section>')
    # Make new resources reachable without replacing the established campaign pages.
    public = Path(__file__).resolve().parents[1] / 'public'
    for name in ['resources','launch-kit','about-rize']:
        target = public / (name+'.html')
        text = target.read_text(encoding='utf-8')
        links = '<section><h2>More ways to begin</h2><p><a href="/start">Install Rize on iPhone</a> · <a href="/examples">See worked examples</a> · <a href="/practice-library">52 practice prompts</a> · <a href="/workshop">Group session guide</a> · <a href="/updates">Updates</a></p></section>'
        write(name+'.html',text.replace('<aside class="cta">',links+'<aside class="cta">',1))
    target = public / 'launch-kit.html'
    text = target.read_text(encoding='utf-8')
    series = '<section><h2>Seven days of practice</h2><p>Original, silent 12-second teaching cards, with visible text and caption files. Pause to read. These contain no iPhone or founder footage.</p><ol>'
    for day in range(1,8):
        series += f'<li>Day {day}: <a href="/growth-assets/challenge-day-{day}.mp4" download>Video</a> · <a href="/growth-assets/challenge-day-{day}.png" download>Still graphic</a> · <a href="/growth-assets/challenge-day-{day}.vtt" download>Captions</a></li>'
    series += '</ol></section>'
    series += '<section><h2>Share a public link</h2><p>Download a QR graphic for the <a href="/growth-assets/qr-challenge.svg" download>free challenge</a>, <a href="/growth-assets/qr-examples.svg" download>worked examples</a> or <a href="/growth-assets/qr-app-store.svg" download>Rize App Store listing</a>. Include the destination in your caption. These codes contain only public URLs, with no user identifier.</p></section>'
    write('launch-kit.html', text.replace('<aside class="cta">',series+'<aside class="cta">',1))
    for name in ['resources','partners','community','creators','workshop','launch-kit']:
        target = public / (name+'.html')
        text = target.read_text(encoding='utf-8')
        links = '<section><h2>Ready-to-use organiser kits</h2><p><a href="/organiser-kits">Free tutor, club and creator downloads</a>, with printable handouts, facilitator cards and HTML alternatives. No event or partnership is implied.</p></section>'
        write(name+'.html',text.replace('<aside class="cta">',links+'<aside class="cta">',1))
    return routes
