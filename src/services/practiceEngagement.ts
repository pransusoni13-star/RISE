export type PracticeArtwork = "study" | "recall" | "code" | "camera" | "basketball" | "craft" | "music" | "build" | "launch" | "practice" | "trophy" | "reset";

export function isLocalPracticePhoto(uri: string | undefined): uri is string {
  // Thumbnails use small local references, not oversized embedded image strings.
  // This never removes or changes the original proof, which retains its own viewer.
  return Boolean(uri && uri.length <= 4096 && /^(?:file:\/\/|content:\/\/|ph:\/\/|blob:|data:image\/(?:jpeg|png|webp|heic|heif);)/i.test(uri));
}

export function practiceArtwork(context: string): PracticeArtwork {
  const value = context.toLowerCase();
  if (/basketball|dribbl|ball.handling/.test(value)) return "basketball";
  if (/beyblade|launcher|spin time/.test(value)) return "launch";
  if (/barber|fade|clipper|drawing|design|artwork/.test(value)) return "craft";
  if (/photograph|camera|lighting|composition|exposure/.test(value)) return "camera";
  if (/software|programming|coding|\bapi\b|\bhttp\b|\bgit\b|debug|typescript|react/.test(value)) return "code";
  if (/student|study|exam|recall|reading|notes/.test(value)) return "study";
  if (/music|rhythm|guitar|piano|singing/.test(value)) return "music";
  if (/build|entrepreneur|project|business/.test(value)) return "build";
  return "practice";
}

// Original Rize encouragement, not attributed quotations or outcome guarantees.
const encouragement: Partial<Record<PracticeArtwork, readonly string[]>> = {
  basketball: ["Find control. Let speed come later.", "One focused attempt gives you something to build on.", "Notice the bounce. Learn from the next attempt."],
  code: ["Small, working changes build useful things.", "One clear test gives your next step direction.", "Make one thing work. Learn from what happens."],
  study: ["Recall one idea. Build from there.", "A gap in your memory is a place to practise.", "One idea understood is a useful start."],
  camera: ["Look closer. There is something worth noticing.", "Change one detail. See what it changes.", "Your next frame is another chance to notice."],
  craft: ["Care in one small detail is practice worth keeping.", "Make one careful attempt. Keep what it teaches you.", "A thoughtful plan is part of the craft."],
  music: ["Give one phrase your full attention.", "Slow practice leaves room to hear the details.", "One steady repetition is a useful start."],
  launch: ["Keep the setup steady. Let the results teach you.", "One repeatable attempt is more useful than a lucky result.", "Notice a pattern. Try one small adjustment."],
};
const defaultEncouragement = ["Start with one attempt. See what it teaches you.", "Choose one small step that feels safe to try.", "A small step can give you a clearer next step."];
export function practiceEncouragement(context: string, seed: string, completed = false): string {
  if (completed) return "You made time to practise. That effort is yours to keep.";
  const choices = encouragement[practiceArtwork(context)] || defaultEncouragement;
  let hash = 0;
  for (const character of seed) hash = (Math.imul(hash, 31) + character.charCodeAt(0)) >>> 0;
  return choices[hash % choices.length];
}

/** Presentation only: never award XP, spend coins, or infer an unsaved completion. */
export function practiceMilestones(completed: number, total = 7) {
  const length = Number.isFinite(total) ? Math.max(1, Math.min(7, Math.floor(total))) : 7;
  const saved = Number.isFinite(completed) ? Math.max(0, Math.min(length, Math.floor(completed))) : 0;
  const milestones = [...new Set([1, Math.min(3, length), length])].map(target => ({
    target,
    label: target === 1 ? "First win" : target === length ? "Cycle complete" : "Three wins",
    earned: saved >= target,
  }));
  return { completed: saved, total: length, milestones, next: milestones.find(item => !item.earned) || null };
}

export function rewardPresentation(id: string): { artwork: PracticeArtwork; caption: string } {
  if (id === "reset-break") return { artwork: "reset", caption: "A reminder to pause. Rest is always free." };
  if (id === "mission-choice") return { artwork: "practice", caption: "Marks curiosity. Choosing missions is always free." };
  return { artwork: "trophy", caption: "A keepsake for your practice. Your worth is never a score." };
}

export type VisualLessonStep = { label: string; detail: string; artwork: PracticeArtwork };
export type VisualLesson = { steps: readonly VisualLessonStep[]; safety?: string };
const step = (label: string, detail: string, artwork: PracticeArtwork): VisualLessonStep => ({ label, detail, artwork });
const visualLessons: Record<string, VisualLesson> = {
  "Control before speed": { steps: [step("Set up", "Use a clear area and comfortable stance.", "basketball"), step("Try 30 seconds", "Use the same hand. Count losses of control.", "basketball"), step("Compare", "Repeat the same setup. Compare control, not speed.", "study")] },
  "Map the fade before cutting": { steps: [step("Draw", "Choose the fade height on paper or a mannequin.", "craft"), step("Map", "Label every planned guard transition.", "craft"), step("Check", "Look for a missing transition before cutting.", "study")], safety: "Planning on paper is enough. Read the sanitation and tool-safety guide before using equipment." },
  "Compare a repeatable launch": { steps: [step("Keep it fair", "Use the same top, launcher and enclosed stadium.", "launch"), step("Repeat", "Change one safe variable. Record each result.", "launch"), step("Find a pattern", "Compare several attempts, not one lucky spin.", "study")] },
  "Read the response": { steps: [step("Request", "Name the data your request needs.", "code"), step("Check status", "200: inspect data. 401: handle sign-in.", "code"), step("Handle failure", "A failed response is not a valid profile.", "study")] },
  "Reproduce before changing": { steps: [step("Reproduce", "Keep the input that causes the failure.", "code"), step("Change one cause", "Compare expected and actual output.", "craft"), step("Test again", "Rerun the exact same case after the fix.", "code")] },
  "Inspect before committing": { steps: [step("Inspect", "Read the changed files and diff.", "code"), step("Keep it focused", "Exclude secrets and unrelated files.", "craft"), step("Describe", "Save a message explaining the behaviour.", "study")] },
  "Make the result testable": { steps: [step("Input", "Price 4. Quantity 3.", "code"), step("Expected output", "The total should be 12.", "code"), step("Failure case", "A negative quantity should show an error.", "study")] },
  "Recall before you reread": { steps: [step("Read one idea", "Choose a small part of your notes.", "study"), step("Cover it", "Explain the idea from memory.", "recall"), step("Check the gap", "Reopen your notes, correct it and try again.", "study")] },
  "Compare one light change": { steps: [step("First frame", "Keep the subject and viewpoint still.", "camera"), step("Move one light", "Change only lighting or exposure.", "camera"), step("Compare detail", "Look at shadows and visible detail.", "study")] },
  "Change one thing in the frame": { steps: [step("Choose a subject", "Keep the subject and light similar.", "camera"), step("Clear the frame", "Move to remove one distraction.", "camera"), step("Compare", "Where does your eye go first?", "study")] },
  "Slow enough to notice": { steps: [step("Choose a phrase", "Use a short rhythm at a comfortable pace.", "music"), step("Listen closely", "Notice the difficult transition.", "music"), step("Repeat slowly", "Keep the pace while practising that transition.", "study")] },
  "Comfortable movement first": { steps: [step("Start small", "Choose a comfortable range.", "practice"), step("Stay controlled", "Compare two pain-free ranges.", "practice"), step("Choose control", "More range is not automatically better.", "study")], safety: "Reduce the range or stop if it does not feel right. Stop for sharp pain or dizziness." },
  "Learn from one controlled attempt": { steps: [step("Try", "Follow today's first action.", "practice"), step("Compare", "Look at your result and the finish line.", "study"), step("Change one thing", "Make one specific adjustment and try again.", "craft")] },
};
export function visualLesson(title: string): VisualLesson | null { return visualLessons[title] || null; }
