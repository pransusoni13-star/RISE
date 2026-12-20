"""Generate 1,040 explicitly labelled campaign variations, not executed posts."""
import json
from pathlib import Path

TOPICS = {
    'study': [
        ('Rereading without recalling', 'Cover one paragraph and explain its main idea from memory.'),
        ('Recognising versus explaining', 'Compare recognising a definition with explaining it without the page.'),
        ('One gap at a time', 'Mark one missing condition in an explanation and correct it.'),
        ('Questions that need reasons', 'Replace one yes-or-no question with a why question.'),
        ('An example that changes', 'Keep the concept and change one feature of the example.'),
        ('A plausible wrong answer', 'Write a tempting mistake and explain the correction.'),
        ('The next-day retry', 'Attempt yesterday’s question before reopening the notes.'),
        ('A three-sentence explanation', 'Explain an idea in three sentences, then check accuracy.'),
        ('A concept in your own words', 'Restate a definition without copying its sentence.'),
        ('A missing relationship', 'Explain how two terms connect, not just what each means.'),
        ('One diagram from memory', 'Draw a simple relationship, then compare it with the source.'),
        ('An example and a non-example', 'Explain why one example fits a concept and another does not.'),
        ('An assumption worth checking', 'Name a condition that must hold for an explanation to apply.'),
        ('A confidence check', 'Predict whether you can explain something, then actually try.'),
        ('A note that points forward', 'Save one next question rather than recopying a full page.'),
        ('Comparing two attempts', 'Keep the starting and latest explanation and name a difference.'),
        ('A smaller finish line', 'Reduce a chapter goal to one answer you can inspect.'),
        ('A ten-minute restart', 'Choose a shorter task when preparation has used most of the session.'),
    ],
    'coding': [
        ('Predict before Run', 'Write an input and expected output before executing an example.'),
        ('A zero boundary', 'Check what a total function does when quantity is zero.'),
        ('An invalid input', 'Decide what should happen for a negative quantity and test it.'),
        ('Two button presses', 'Predict and inspect the value after two counter presses.'),
        ('One cause at a time', 'Change one suspected cause and rerun the case that exposed it.'),
        ('An empty form', 'Describe how a missing field should be handled before submitting.'),
        ('A useful error message', 'Rewrite an error so it identifies a concrete correction.'),
        ('Expected versus actual', 'Write the difference between a predicted result and the observed one.'),
        ('A named variable', 'Rename an ambiguous variable and explain what it now communicates.'),
        ('A small pure function', 'Choose one input/output behaviour small enough to test by itself.'),
        ('A boundary near the limit', 'Test immediately below, at and above a chosen limit.'),
        ('A repeatable bug report', 'Keep the exact input and steps that reveal a mismatch.'),
        ('A reset action', 'Check whether resetting a small counter returns it to the stated starting value.'),
        ('A second example', 'Try a new valid input after the first case passes.'),
        ('A condition in plain language', 'Explain an if condition before changing it.'),
        ('A button with a purpose', 'State what should happen when a user presses one control.'),
        ('A passing case with limits', 'Explain what one passing test establishes and what remains unknown.'),
    ],
    'photography': [
        ('One clear subject', 'Photograph an object you own and identify its main subject.'),
        ('A distracting background', 'Move your position to remove one background distraction.'),
        ('Two frames, one change', 'Keep the subject and change only your position before comparing.'),
        ('A cleaner frame edge', 'Inspect the frame edges and remove one accidental cut-off.'),
        ('Closer without cropping', 'Move safely closer to a still object and compare the framing.'),
        ('A different camera height', 'Photograph the same object from two safe heights.'),
        ('Space around the subject', 'Compare a tight frame with one that leaves purposeful space.'),
        ('A source of natural light', 'Observe how a still object looks beside a window without changing exposure advice.'),
        ('A simpler arrangement', 'Remove one object from a still-life scene and compare clarity.'),
        ('A deliberate orientation', 'Compare portrait and landscape framing for the same object.'),
        ('A clear focal choice', 'Tap to focus on an intended object and inspect the result.'),
        ('A stable attempt', 'Support the phone safely and compare sharpness with an earlier frame.'),
        ('A foreground decision', 'Explain whether a foreground object helps identify the subject.'),
        ('A respectful photograph', 'Use objects you own rather than identifiable strangers for practice.'),
        ('A useful comparison note', 'Name a visible framing difference instead of saying one image is simply better.'),
        ('A seven-day subject', 'Use one still object for a week and change one framing choice per session.'),
        ('An imperfect first frame', 'Show an owned first attempt and explain the next adjustment without claiming mastery.'),
    ]
}
FORMATS = [
    ('short_clip', 'Make a 15-second captioned vertical clip', 'Show the task, an actual attempt and one observation. Link the relevant free practice page.', 'genuine footage and a signed-in social account'),
    ('worked_demo', 'Make a 60-second worked demonstration', 'State the expected finish line, demonstrate the attempt and explain a correction.', 'genuine footage and publication access'),
    ('carousel', 'Design a five-panel teaching carousel', 'Use panels for problem, prediction, attempt, correction and next task. Keep each panel concise.', 'original examples and a signed-in social account'),
    ('single_card', 'Publish an original one-action graphic', 'Present one useful task and a small invitation to try it. Do not use an invented quote.', 'reviewed artwork and publication access'),
    ('worksheet', 'Create a one-page printable practice sheet', 'Include a task, an observation box and one next adjustment. Keep it ungated.', 'editorial review before adding it to the resource library'),
    ('club_session', 'Offer a voluntary 20-minute practice-club session', 'Prepare the task and ask an organiser whether it fits willing adult participants.', 'organiser agreement and an available facilitator'),
    ('creator_lesson', 'Invite an unpaid creator mini-lesson collaboration', 'Find a relevant teacher who welcomes enquiries; propose this one task with independent opinions.', 'verified contact fit, recipient rules and creator agreement'),
    ('tutor_pilot', 'Offer a no-cost between-session tutor pilot', 'Give the tutor an original practice sheet and ask for voluntary feedback without student records.', 'tutor agreement and adult participant choice'),
    ('newsletter_tip', 'Pitch a useful-resource note to a relevant newsletter', 'Send one tailored editorial suggestion through an invited submission channel, not a paid placement.', 'verified free submission route and editorial acceptance'),
    ('podcast_demo', 'Prepare a practical podcast discussion angle', 'Explain why this small attempt matters and offer a real example without promises of results.', 'a relevant show accepting pitches and founder availability'),
    ('community_reply', 'Answer a matching community question', 'Give the useful answer first, disclose the founder relationship and link Rize only if rules permit.', 'an actual relevant question, logged-in account and current community rules'),
    ('live_walkthrough', 'Prepare a voluntary live walkthrough', 'Ask participants to predict the next action, then attempt the task; no recording by default.', 'confirmed date, facilitator and voluntary participants'),
    ('before_after', 'Document an owned first attempt and retry', 'Compare a specific observable difference without claiming the change was caused solely by the app.', 'genuine owned attempts and separate consent for identifiable people'),
    ('myth_check', 'Write a bounded misconception check', 'State the misconception, show a counterexample and cite a reliable primary source for factual claims.', 'source verification and editorial review'),
    ('two_question', 'Create a two-question prediction exercise', 'Ask what will happen, explain the answer and invite a fresh attempt. Do not invent results.', 'accurate answers and a free publication route'),
    ('founder_diary', 'Record a founder practice diary entry', 'Show a real difficulty and one adjustment, including what is still uncertain.', 'founder footage and publication access'),
    ('followup_article', 'Write an original article answering one narrow question', 'Provide a worked example, clear limits, sources where needed and a relevant challenge link.', 'editorial review; publish selectively rather than mass-generating SEO pages'),
    ('accessibility_demo', 'Demonstrate an accessible way to attempt the task', 'Use captions and readable text; describe an alternative to public sharing or recording.', 'real testing and no unverified accessibility claims'),
    ('group_handout', 'Prepare an organiser handout', 'Give a session agenda, the task and three voluntary feedback questions. Avoid rosters and compulsory sharing.', 'organiser review before distribution'),
    ('permissioned_story', 'Invite a genuine participant story', 'Ask about the actual attempt and show the exact quote before requesting publication permission.', 'a real willing participant and recorded publication permission')
]


def build():
    ideas = []
    for track, topics in TOPICS.items():
        for topic, task in topics:
            for key, action, execution, requirement in FORMATS:
                ideas.append({'id': f'RIZE-{len(ideas)+1:04}', 'track': track, 'topic': topic, 'format': key, 'action': action, 'task': task, 'execution': execution, 'cta': 'https://rise-daily-skill-missions.vercel.app/' + track, 'publicBeta': 'https://testflight.apple.com/join/gwYy6GNr', 'requiredBeforeExecution': requirement, 'costBudget': 0, 'status': 'draft_not_executed'})
    assert len(ideas) == 1040
    assert len({(p['track'],p['topic'],p['format']) for p in ideas}) == 1040
    root = Path(__file__).resolve().parent
    (root / 'ideas-1040.json').write_text(json.dumps({'note': '1,040 topic-and-format campaign variations. These are draft concepts, not 1,040 distinct acquisition channels or executed campaigns. Publish selectively; validate relevance, access, consent and zero cost before action.', 'ideas': ideas}, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    (root / 'ideas-1040-index.txt').write_text('RIZE: 1,040 DRAFT CAMPAIGN VARIATIONS\nNot executed posts or guaranteed downloads. Select by fit and evidence.\n\n' + '\n'.join(f"{p['id']} | {p['track']} | {p['topic']} | {p['action']} | draft" for p in ideas) + '\n', encoding='utf-8')
    print('Prepared 1,040 unique topic-format variations; none are marked executed.')


if __name__ == '__main__':
    build()
