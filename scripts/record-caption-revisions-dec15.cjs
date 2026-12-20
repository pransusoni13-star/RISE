// Preserve original captions and record only edits already verified in Instagram.
const fs = require('node:fs');
const crypto = require('node:crypto');
const footer = '\n\nTry Rize’s FREE iPhone beta. 💚\n🎯 Choose a skill goal\n⚡ Try a guided mission\n🧠 Check what you learnt\n\nTestFlight and a Rize account required.\nLink in bio: @rize.app0\nhttps://testflight.apple.com/join/gwYy6GNr';
const rows = [
 ['study-start', 'Could you explain what you just watched—without replaying it? 👀\n\nGive this a try:\n1️⃣ Pick one idea and read an example.\n2️⃣ Close it. Explain the idea in your own words.\n3️⃣ Check the example. What did you miss?\n\nOne idea. One honest attempt. Something to learn from.', 'What are you trying to learn this week? 👇', 'Original illustration, not app footage or a learner result.', '#RISEApp #StudySkills #LearnByDoing #StudentLife'],
 ['predict-first', 'Pause before the answer: what changes when + becomes ×? 👀\n\nTry the tiny challenge in this Reel:\n1️⃣ Predict 2 + 3 before the reveal.\n2️⃣ Check the answer: 5.\n3️⃣ Now try 2 × 3. Predict it, then check: 6.\n\nThe useful part is making your own prediction—not just watching mine.', 'What would you try changing next? 👇', 'Original illustration, not app footage or a learner result.', '#RISEApp #BeginnerCoding #LearnByDoing #SkillBuilding'],
 ['photo-background', 'Same mug. Different background. Which version would you keep? 📷\n\nTry this with your phone:\n1️⃣ Photograph one object.\n2️⃣ Move a little to one side and try again.\n3️⃣ Compare: what pulls your eye away from the subject?\n\nKeep both photos. Write one sentence about what changed.', 'What would you photograph for this challenge? 👇', 'Original illustration, not app footage or real before-and-after photos.', '#RISEApp #PhotographyPractice #LearnByDoing #CreativeSkills'],
 ['small-goal', 'What could you actually try in five minutes today? ⏱️\n\n“Get better at everything” is hard to start. Make it specific:\n1️⃣ Choose ONE skill.\n2️⃣ Pick one small task you can attempt now.\n3️⃣ Try it. Note what happened and what to change.\n\nYou do not need the whole plan to make the first attempt.', 'What is your five-minute task? 👇', 'Original illustration, not app footage or a learner result.', '#RISEApp #DailyGoals #SkillBuilding #StudentProductivity'],
 ['notice-mistake', '“Done” is a tick. What would you change on attempt two? 👀\n\nBefore you move on:\n1️⃣ Keep a note or photo of your attempt.\n2️⃣ Name ONE specific thing to improve.\n3️⃣ Try that change next time and compare.\n\nA useful reflection can be one sentence: “Next time, I will…”', 'What would you change in your next attempt? 👇', 'Original illustration, not app footage or a learner result.', '#RISEApp #SkillPractice #LearnByDoing #PersonalGrowth'],
];
const receiptFile = 'marketing/instagram-native-schedule-dec15.json';
const receipt = JSON.parse(fs.readFileSync(receiptFile, 'utf8'));
for (const [id, intro, question, disclosure, tags] of rows) {
 const caption = `${intro}${footer}\n\n${question}\n\n${disclosure}\n${tags}`;
 if (caption.length > 2200) throw Error('Caption exceeds Instagram limit');
 const file = `marketing/instagram-clear-2026-12-15/${id}/caption-v2.txt`;
 fs.writeFileSync(file, caption+'\n');
 const post = receipt.posts.find(p=>p.id===id); if (!post) throw Error('Missing native receipt');
 post.originalCaptionFile ||= post.captionFile;
 post.captionFile=file;post.captionRevision=2;
 post.captionSha256=crypto.createHash('sha256').update(caption).digest('hex');
 post.captionVerification='Saved in native editor and read back December 15; published Reel reloaded to verify its updated caption.';
}
fs.writeFileSync(receiptFile, JSON.stringify(receipt,null,2)+'\n');
const observation={observedDateToronto:'2026-12-15',observedTimeApproximate:'17:44',savedAt:new Date().toISOString(),account:'rize.app0',postUrl:receipt.posts[0].url,insightsUrl:'https://www.instagram.com/insights/media/4052970878311252918/',views:45,viewers:14,followerViewPercent:22.2,nonFollowerViewPercent:77.8,interactions:4,reelInteractions:4,likes:2,comments:0,saves:1,shares:0,accountsEngaged:1,profileActivity:0,follows:0,watchTime:null,retention:null,linkClicks:null,attributedInstalls:null,interpretation:'Native reported values retained despite interaction subtotal mismatch; one early post is insufficient to select a winner. Aggregate tester growth is not post attribution.'};
const file='marketing/instagram-insights-dec15-observation.json';
if(!fs.existsSync(file))fs.writeFileSync(file,JSON.stringify(observation,null,2)+'\n');
console.log('Saved five verified caption revisions; media and original caption files preserved.');
