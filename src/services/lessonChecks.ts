import type { CycleQuestion } from "./cycleQuiz";

type Check = [prompt: string, correct: string, alternative: string, alternative: string, explanation: string];
const checks: Record<string, Check[]> = {
  "Read the response": [["A profile request returns 401. What should the app do?", "Offer a sign-in path instead of showing it as profile data", "Treat the response as a successful profile", "Retry forever without telling the user", "A failed authentication response needs an explicit sign-in path."], ["What should you inspect before using a response?", "Its status and expected data", "Only the request filename", "Only how many lines called fetch", "Status and data help distinguish usable responses from errors."], ["Which case should accompany a successful response test?", "A failed response with a clear outcome", "Only the same success again", "Only changing the button color", "A failure case checks the behavior when the request cannot provide usable data."]],
  "Reproduce before changing": [["What makes a bug report easier to act on?", "The input, expected result and actual result", "Only saying the app is broken", "Only its color scheme", "A reproducible case defines a specific failure to investigate."], ["After changing one suspected cause, what should you run?", "The same case that failed", "Only an unrelated screen", "Only the newest happy-path example", "The original failing case checks whether that behavior changed."], ["Why change one suspected cause first?", "It makes the effect easier to isolate", "It guarantees there are no other bugs", "It removes the need to inspect the result", "A focused change reduces competing explanations; the result still needs checking."]],
  "Inspect before committing": [["Which file should stay out of a normal source commit?", "An environment file containing credentials", "The intended button fix", "A relevant test", "Credentials and private configuration must not be published as source."], ["What should you inspect before committing?", "The changed files and their diff", "Only the commit count", "Only the branch color", "The diff shows the actual change and can reveal unrelated files."], ["What makes a focused commit easier to review?", "One coherent change with a clear description", "Several unrelated changes without explanation", "A message containing a password", "A coherent change and description give a reviewer a clear purpose."]],
  "Compare one light change": [["What should stay similar in the two lighting attempts?", "The subject and viewpoint", "Only the filename", "Nothing needs to stay similar", "Similar conditions help reveal the effect of the lighting change."], ["What result helps compare the mug photographs?", "The shadow and visible detail", "Only the reward total", "Only the number of filters", "Visible details are evidence for the effect of a lighting choice."], ["Why avoid changing every setting at once?", "It becomes harder to identify what caused the difference", "Changing one thing guarantees a perfect image", "More settings always mean more learning", "One controlled change makes its effect easier to inspect."]],

  "Practice day 1": [["Before this practice, what should be clear?", "The observable result you are aiming for", "Only the reward total", "Every possible advanced technique", "A clear finish line gives you something to inspect after the attempt."]],
  "Practice day 2": [["What makes a repeat attempt easier to compare?", "Keep the setup similar and record both results", "Change several conditions at once", "Keep only your best result", "Similar conditions and a record of both attempts make the comparison more useful."]],
  "Practice day 3": [["One part of the attempt did not match the finish line. What next?", "Identify that specific gap before changing the task", "Replace your entire goal", "Ignore it if you earned XP", "A specific gap tells you what to practise next."]],
  "Practice day 4": [["Which next attempt helps you understand a change?", "Adjust one thing and compare with the previous result", "Change every condition", "Record only the reward", "A single adjustment makes its effect easier to notice."]],
  "Practice day 5": [["How can you check what you remember?", "Explain the idea without the guide, then check the gap", "Copy the guide while looking at it", "Skip the comparison", "Producing an explanation from memory and then checking it reveals a learning gap."]],
  "Practice day 6": [["When is a small variation useful?", "After a controlled attempt, while keeping other conditions similar", "Before understanding the basic task", "When you change every condition together", "A manageable variation checks whether your practice transfers beyond one exact setup."]],
  "Practice day 7": [["What is a useful end-of-cycle review?", "Compare saved attempts and choose one next adjustment", "Treat XP as proof of mastery", "Keep only the best-looking attempt", "Saved results and specific observations help plan the next cycle; points do not prove mastery."]],

  "Control before speed": [
    ["What should you compare in two stationary dribble attempts?", "Losses of control under similar conditions", "Only how fast you moved", "Only the ball's color", "A consistent setup and a count of control losses give you an observable result."],
    ["You lose the ball repeatedly when speeding up. What next?", "Return to a comfortable, controlled pace", "Move faster to finish sooner", "Change the ball and drill at the same time", "The exercise prioritizes control before speed."],
    ["Which comparison changes fewer conditions?", "Repeat 30 seconds with the same hand and setup", "Use a different hand, ball and time limit", "Compare your best moment with a professional clip", "Keeping conditions similar makes the practice easier to compare."],
  ],
  "Map the fade before cutting": [
    ["What is a useful first result for planning a fade?", "A drawing with the height and transition zones labelled", "An unplanned cut on another person", "A photo of unopened tools", "A labelled map makes the intended transitions clear before using tools."],
    ["A transition is missing from your drawing. What next?", "Correct the map before cutting", "Cut first and work out the plan later", "Move every guideline higher", "Planning practice lets you identify a gap without cutting hair."],
    ["What should you review before using equipment?", "Sanitation and tool safety from the linked guide", "Only the finished style photo", "Only how quickly someone else works", "The lesson puts sanitation and safe tool use before speed or a finished style."],
  ],
  "Make the result testable": [
    ["A price function takes price and quantity. Which test checks its result?", "Price 4 and quantity 3 return 12", "The function has a descriptive filename", "The code uses the fewest lines", "An expected output lets you compare what the function actually returns."],
    ["Which second test checks a different kind of case?", "A negative quantity produces a clear error", "Price 4 and quantity 3 again", "The same case with a different function name", "A failure case checks how the function handles an invalid input."],
    ["Before coding a new feature, what would make its behavior clearer?", "Name its input and expected output", "Choose its final colors", "Write every possible feature first", "Input and output describe the behavior you can later test."],
  ],
  "Recall before you reread": [
    ["You recognize a paragraph but cannot explain it with the page closed. What next?", "Try recalling it, check the gap, then retry", "Highlight the entire paragraph", "Read it faster until it feels familiar", "Closed-book recall shows what you can produce without the source."],
    ["Your explanation misses one important point. What helps?", "Check that gap and explain it again", "Copy the whole chapter", "Treat familiarity as understanding", "Checking and retrying turns a specific gap into useful practice."],
    ["Which attempt checks recall?", "Explain evaporation with the page covered", "Read the explanation aloud from the page", "Underline the definition while looking at it", "Covering the source separates recall from reading."],
  ],
  "Change one thing in the frame": [
    ["An object behind your subject distracts the viewer. What is a useful first test?", "Move slightly to remove it from the frame", "Change the camera, subject and lighting together", "Add several filters before comparing", "Changing the framing lets you inspect the effect of that choice."],
    ["To compare two compositions, what should stay similar?", "The subject and light", "Only the filename", "Only the number of photos taken", "Comparable conditions help you see what the composition changed."],
    ["What should you inspect in the two mug photos?", "Where your eye goes first", "Which image earned more points", "Which image has the longest filename", "The exercise tests whether framing directs attention to the subject."],
  ],
  "Slow enough to notice": [
    ["Beat three is late in a four-beat pattern. What should you practise?", "That transition at the same comfortable pace", "The whole pattern as fast as possible", "A different instrument before checking timing", "A short repeated transition isolates the recurring difficulty."],
    ["What makes a comparison of two rhythm attempts useful?", "Keep the pace similar", "Increase speed after every attempt", "Change rhythm and speed together", "A similar pace helps reveal whether the difficult part is improving."],
    ["When a phrase keeps breaking down, what is a manageable next move?", "Practise a short part slowly", "Add several new phrases", "Repeat faster to finish sooner", "A comfortable pace leaves room to notice and correct the difficult part."],
  ],
  "Comfortable movement first": [
    ["Which range is the better choice for this gentle practice?", "A comfortable range you can control", "The largest range you can force", "The range used by the most advanced person", "Comfort and control guide this introductory exercise."],
    ["What should you do if a movement causes sharp pain or dizziness?", "Stop the movement", "Move faster to finish the set", "Force a larger range to loosen up", "These symptoms are a reason to stop, not to push the exercise further."],
    ["Why is more range not automatically a better result?", "Control and comfort still matter", "Only repetition totals matter", "A larger range always replaces good control", "The lesson prioritizes comfortable controlled movement over size."],
  ],
  "Compare a repeatable launch": [
    ["One launch spins much longer than the rest. What can you conclude?", "Repeat comparable launches before judging a pattern", "The technique is now mastered", "Every future launch will last as long", "One unusually good result does not establish repeatable improvement."],
    ["Which setup makes a launch comparison fairer?", "The same Beyblade, launcher and enclosed stadium", "A different launcher and stadium each time", "Only the same person recording the score", "Keeping the equipment and conditions similar reduces competing explanations."],
    ["Which next test is easier to learn from?", "Change one safe variable and record each result", "Change several variables and remember the best spin", "Record only the longest spin", "One controlled change and a full log make the comparison useful."],
  ],
  "Learn from one controlled attempt": [
    ["You want to improve an explanation. Which comparison is useful?", "Keep the topic and change only its opening", "Change the topic, length and audience together", "Compare only the reward totals", "Changing one part makes its effect easier to inspect."],
    ["What should guide your review of today's attempt?", "The task's finish line", "Only how long you spent", "Only the number of completion taps", "The finish line describes the result the practice is aiming for."],
    ["What makes the next attempt more focused?", "Choose one specific adjustment from the result", "Replace every part at once", "Start an unrelated goal immediately", "A specific adjustment connects the next attempt to what you observed."],
  ],
};

const rhythmChecks: Check[] = [
  ["Four taps are evenly spaced. How many gaps are there between them?", "Three", "Four", "Two", "There is one gap between each pair of neighbouring taps."],
  ["Count four beats and rest on beat two. Which beats do you tap?", "One, three and four", "One, two and four", "One and three", "Beat two stays silent while the count continues."],
  ["How do you accent beat four without changing the pace?", "Tap four a little louder", "Pause before four", "Tap four earlier", "An accent can stand out through volume while the spacing stays even."],
  ["You move the accent from beat one to beat two. What should you hear?", "A louder second tap at the same pace", "A pause on beat one", "Two extra beats", "The emphasis moves to the second tap. The count and pace stay the same."],
  ["You rest on four and rush back to one. What might help?", "Count four aloud before tapping one", "Leave out the silent beat", "Make beat three louder", "Counting the silent beat helps you give it its full length."],
  ["You rush from two to three. What should you loop first?", "Two and three", "One and two", "Three and four", "Practising the pair around the short gap lets you focus on that transition."],
  ["Which note helps you plan the next session?", "The last tap was still early at the original pace", "I finished another day", "I changed everything", "A specific beat and a comparable pace give you a clear place to start."],
];

/** Stable per mission so rerenders cannot change the right answer mid-attempt. */
export function lessonChecks(title: string, seed: string, day?: number): CycleQuestion[] {
  let rows = Object.hasOwn(checks, title) ? checks[title] : checks["Learn from one controlled attempt"];
  if (title === "Slow enough to notice" && day !== undefined && Number.isInteger(day) && day >= 1 && day <= rhythmChecks.length) {
    rows = [rhythmChecks[day - 1], rhythmChecks[day - 2] ?? rows[0], rows[1]];
  }
  return rows.map((check, index) => {
    const [prompt, correct, wrongA, wrongB, explanation] = check;
    let hash = 2166136261;
    for (const char of `${seed.slice(0, 512)}:${index}`) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0;
    const shift = hash % 3;
    const original = [correct, wrongA, wrongB];
    const options = original.map((_, i) => original[(i + shift) % 3]);
    return { focus: index === 0 ? "Apply" : index === 1 ? "Improve" : "Remember", question: prompt, options, answer: (3 - shift) % 3, explanation };
  });
}
