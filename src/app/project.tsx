import { formatCanadianCopy } from "../services/canadianEnglish";
import { useFormDraft } from "../services/useFormDraft";
import { DraftStatus } from "../components/draft-status";
import { LoadFailure, LoadPending } from "../components/load-failure";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { reflectionQuality } from "../services/proofValidation";
import { missionRepository } from "../services/missionRepository";
import { getProjectIdeaLevels, ProjectDifficulty as Difficulty } from "../services/projectIdeas";
import { loadProfile, type RiseProfile } from "../services/personalization";
import { useRiseAppearance } from "../services/appearance";

type Project = {
  title: string;
  description: string;
  skills: string[];
  estimatedTime: string;
  requirements: string[];
  proof: string[];
  reward: number;
  skillId: string;
};

const goalLabels: Record<string, string> = {
  coding: "Coding",
  business: "Business",
  finance: "Finance",
  engineering: "Engineering",
  education: "Education",
  fitness: "Fitness",
  medicine: "Medicine",
  law: "Law",
  science: "Science",
  math: "Math",
  writing: "Writing",
  art: "Art",
  music: "Music",
  sports: "Sports",
  leadership: "Leadership",
  entrepreneurship: "Entrepreneurship",
  marketing: "Marketing",
  psychology: "Psychology",
  social: "Social Sciences",
  architecture: "Architecture",
  environment: "Environment",
  languages: "Languages",
  personal: "Personal Growth",
  productivity: "Productivity",
  creativity: "Creativity",
};

const buildGoalProjectSet = (goal: string, focusLabel?: string): Record<Difficulty, Project> => {
  const goalLabel = focusLabel || goalLabels[goal] ||
    goal
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");

  const goalPhrase = goalLabel.toLowerCase();
  const focusSkill = goalLabel === "Coding" ? "Programming" : goalLabel;

  return {
    Easy: {
      title: `${goalLabel} Starter Challenge`,
      description: `Pick one small, meaningful ${goalPhrase} problem and turn it into a visible result you can explain clearly.`,
      skills: [focusSkill, "Problem Solving", "Research"],
      estimatedTime: "1 hour",
      requirements: [
        `Choose a real ${goalPhrase} problem`,
        "Define a simple success metric",
        "Create a useful result",
        "Explain what you learned",
      ],
      proof: ["Result", "Short explanation", "Screenshots or notes"],
      reward: 50,
      skillId: "foundations",
    },
    Medium: {
      title: `Build a Useful ${goalLabel} Project`,
      description: `Create something practical in ${goalPhrase} that demonstrates real skill, not just theory.`,
      skills: [focusSkill, "Execution", "Practical Skills"],
      estimatedTime: "2–4 hours",
      requirements: [
        "Identify a concrete need",
        "Design a solution",
        "Build it carefully",
        "Test it with real feedback",
      ],
      proof: ["Working result", "Screenshots", "Reflection"],
      reward: 150,
      skillId: "practical-skills",
    },
    Hard: {
      title: `Ship a ${goalLabel} Outcome`,
      description: `Turn a real ${goalPhrase} idea into a polished outcome that others can understand and use.`,
      skills: [focusSkill, "Execution", "Projects"],
      estimatedTime: "5–10 hours",
      requirements: [
        "Research the problem deeply",
        "Design a strong solution",
        "Build the full version",
        "Improve it based on testing",
      ],
      proof: ["Final outcome", "Testing", "Reflection"],
      reward: 300,
      skillId: "projects",
    },
    Insane: {
      title: `Create Real-World ${goalLabel} Impact`,
      description: `Solve a meaningful ${goalPhrase} problem and prove your solution works in a real scenario.`,
      skills: [focusSkill, "Strategy", "Execution"],
      estimatedTime: "10+ hours",
      requirements: [
        "Find a meaningful problem",
        "Build a thoughtful solution",
        "Get real feedback or users",
        "Measure the result",
        "Improve the outcome",
      ],
      proof: ["Working solution", "Users or feedback", "Results", "Demo"],
      reward: 500,
      skillId: "advanced",
    },
  };
};

const projectLibrary: Record<string, Record<Difficulty, Project>> = {
  coding: {
    Easy: {
      title: "Build a Personal Calculator",
      description:
        "Create a calculator that performs useful calculations through a simple interface.",
      skills: ["Programming", "Logic", "Problem Solving"],
      estimatedTime: "1–2 hours",
      requirements: [
        "Choose a programming language",
        "Build the calculator logic",
        "Handle incorrect input",
        "Test multiple calculations",
      ],
      proof: ["Screenshot", "Code", "Short explanation"],
      reward: 50,
      skillId: "foundations",
    },
    Medium: {
      title: "Build a Weather App",
      description:
        "Build an app that gets weather information and presents it clearly.",
      skills: ["APIs", "Programming", "UI"],
      estimatedTime: "3–5 hours",
      requirements: [
        "Find a weather API",
        "Connect your application",
        "Display weather data",
        "Handle loading and errors",
      ],
      proof: ["Working app", "Screenshot", "Code"],
      reward: 100,
      skillId: "practical-skills",
    },
    Hard: {
      title: "Build a Full-Stack Task App",
      description:
        "Create an application where users can create, edit, complete, and delete tasks.",
      skills: ["Frontend", "Backend", "Database"],
      estimatedTime: "6–10 hours",
      requirements: [
        "Create the frontend",
        "Create the backend",
        "Connect a database",
        "Implement CRUD operations",
      ],
      proof: ["Working application", "Code", "Demo"],
      reward: 250,
      skillId: "projects",
    },
    Insane: {
      title: "Build an AI-Powered Application",
      description:
        "Build a useful application that uses AI to solve a real problem.",
      skills: ["AI", "Software Engineering", "Product Design"],
      estimatedTime: "10+ hours",
      requirements: [
        "Identify a real problem",
        "Design the solution",
        "Integrate an AI model",
        "Build the application",
        "Test it with real users",
      ],
      proof: ["Working application", "Demo", "User feedback", "Code"],
      reward: 500,
      skillId: "advanced",
    },
  },

  business: {
    Easy: {
      title: "Find a Real Business Problem",
      description:
        "Study a real business and identify a problem that could be solved.",
      skills: ["Research", "Business Analysis", "Problem Solving"],
      estimatedTime: "30–60 minutes",
      requirements: [
        "Choose a real business",
        "Study its website and social media",
        "Identify one important problem",
        "Explain why the problem matters",
      ],
      proof: ["Written analysis", "Screenshots"],
      reward: 50,
      skillId: "foundations",
    },
    Medium: {
      title: "Create a Business Landing Page",
      description:
        "Design and build a landing page that solves a real business need.",
      skills: ["Marketing", "Design", "Business"],
      estimatedTime: "2–4 hours",
      requirements: [
        "Choose a business",
        "Identify its target customer",
        "Create the offer",
        "Build the landing page",
      ],
      proof: ["Website", "Screenshots", "Explanation"],
      reward: 100,
      skillId: "practical-skills",
    },
    Hard: {
      title: "Launch a Mini Business",
      description:
        "Create a small real-world business experiment and try to get your first customer.",
      skills: ["Entrepreneurship", "Marketing", "Sales"],
      estimatedTime: "1–2 weeks",
      requirements: [
        "Choose a problem",
        "Create an offer",
        "Find potential customers",
        "Reach out to customers",
        "Track your results",
      ],
      proof: ["Offer", "Outreach", "Results", "Reflection"],
      reward: 250,
      skillId: "projects",
    },
    Insane: {
      title: "Build and Validate a Startup",
      description:
        "Take a real problem from idea to tested product.",
      skills: ["Entrepreneurship", "Product", "Sales", "Strategy"],
      estimatedTime: "2–4 weeks",
      requirements: [
        "Find a real problem",
        "Interview potential users",
        "Build an MVP",
        "Get real users",
        "Measure results",
      ],
      proof: ["MVP", "User feedback", "Metrics", "Demo"],
      reward: 500,
      skillId: "advanced",
    },
  },

  finance: {
    Easy: {
      title: "Analyze One Company",
      description:
        "Research a public company and explain how the business makes money.",
      skills: ["Research", "Financial Analysis"],
      estimatedTime: "1 hour",
      requirements: [
        "Choose a company",
        "Understand its products",
        "Find its revenue",
        "Explain its competitive advantage",
      ],
      proof: ["Company analysis", "Sources"],
      reward: 50,
      skillId: "foundations",
    },
    Medium: {
      title: "Build a Stock Analyzer",
      description:
        "Create a tool that compares important financial metrics.",
      skills: ["Finance", "Data Analysis", "Programming"],
      estimatedTime: "3–5 hours",
      requirements: [
        "Choose financial metrics",
        "Collect company data",
        "Build calculations",
        "Create a useful interface",
      ],
      proof: ["Working tool", "Screenshots", "Analysis"],
      reward: 175,
      skillId: "practical-skills",
    },
    Hard: {
      title: "Create an Investment Thesis",
      description:
        "Create a detailed investment thesis for a public company.",
      skills: ["Valuation", "Research", "Critical Thinking"],
      estimatedTime: "4–6 hours",
      requirements: [
        "Research the company",
        "Study financial statements",
        "Analyze risks",
        "Estimate future potential",
        "Write your thesis",
      ],
      proof: ["Investment thesis", "Research", "Calculations"],
      reward: 250,
      skillId: "projects",
    },
    Insane: {
      title: "Build a Financial Freedom Simulator",
      description:
        "Build a model that shows how savings, investing, income, and time interact.",
      skills: ["Finance", "Programming", "Modeling"],
      estimatedTime: "8–15 hours",
      requirements: [
        "Create financial assumptions",
        "Build the calculations",
        "Create scenarios",
        "Build an interface",
        "Test the model",
      ],
      proof: ["Working simulator", "Code", "Demo"],
      reward: 500,
      skillId: "advanced",
    },
  },

  engineering: {
    Easy: {
      title: "Design a Simple Product",
      description:
        "Identify a small problem and design a physical product that could solve it.",
      skills: ["CAD", "Design Thinking", "Engineering"],
      estimatedTime: "1–2 hours",
      requirements: [
        "Identify a problem",
        "Sketch a solution",
        "Create a CAD model",
        "Explain your design choices",
      ],
      proof: ["CAD model", "Sketch", "Explanation"],
      reward: 50,
      skillId: "foundations",
    },
    Medium: {
      title: "Build a Prototype",
      description:
        "Turn a product idea into a physical prototype.",
      skills: ["CAD", "Prototyping", "Problem Solving"],
      estimatedTime: "3–6 hours",
      requirements: [
        "Design the product",
        "Choose materials",
        "Build a prototype",
        "Test it",
      ],
      proof: ["Prototype", "Photos", "Testing results"],
      reward: 150,
      skillId: "practical-skills",
    },
    Hard: {
      title: "Engineer a Functional System",
      description:
        "Design and build a system that performs a useful real-world function.",
      skills: ["Engineering", "Electronics", "Design"],
      estimatedTime: "8–15 hours",
      requirements: [
        "Define requirements",
        "Design the system",
        "Build the prototype",
        "Test and improve it",
      ],
      proof: ["Prototype", "CAD", "Testing"],
      reward: 300,
      skillId: "projects",
    },
    Insane: {
      title: "Build an Autonomous Engineering System",
      description:
        "Create a system that can sense, decide, and perform actions automatically.",
      skills: ["Engineering", "Programming", "Electronics", "Control"],
      estimatedTime: "15+ hours",
      requirements: [
        "Define the problem",
        "Design the system",
        "Build the hardware",
        "Program the system",
        "Test autonomous behaviour",
      ],
      proof: ["Working system", "Video", "CAD", "Code"],
      reward: 500,
      skillId: "advanced",
    },
  },

  education: {
    Easy: {
      title: "Teach Something You Learned",
      description:
        "Take a topic you understand and teach it clearly to someone else.",
      skills: ["Communication", "Understanding", "Teaching"],
      estimatedTime: "30–60 minutes",
      requirements: [
        "Choose a topic",
        "Explain it simply",
        "Create an example",
        "Teach someone",
      ],
      proof: ["Explanation", "Study material"],
      reward: 50,
      skillId: "foundations",
    },
    Medium: {
      title: "Create a Study Guide",
      description:
        "Create a high-quality study guide that helps someone master a topic.",
      skills: ["Research", "Teaching", "Organization"],
      estimatedTime: "1–3 hours",
      requirements: [
        "Research the topic",
        "Organize the concepts",
        "Create examples",
        "Create practice questions",
      ],
      proof: ["Study guide", "Questions"],
      reward: 100,
      skillId: "practical-skills",
    },
    Hard: {
      title: "Build a Learning Resource",
      description:
        "Create an interactive resource that teaches a topic.",
      skills: ["Teaching", "Design", "Communication"],
      estimatedTime: "4–8 hours",
      requirements: [
        "Choose a topic",
        "Design the learning experience",
        "Create explanations",
        "Add practice",
        "Test with a learner",
      ],
      proof: ["Learning resource", "Feedback"],
      reward: 250,
      skillId: "projects",
    },
    Insane: {
      title: "Build a Mini Learning Platform",
      description:
        "Create a small platform that helps people learn a real skill.",
      skills: ["Education", "Technology", "Product"],
      estimatedTime: "10+ hours",
      requirements: [
        "Choose a learning problem",
        "Design the curriculum",
        "Build the platform",
        "Test with learners",
        "Improve based on feedback",
      ],
      proof: ["Platform", "Demo", "Learner feedback"],
      reward: 500,
      skillId: "advanced",
    },
  },

  default: {
    Easy: {
      title: "Solve a Real Problem",
      description:
        "Identify a real problem connected to your goal and create a simple solution.",
      skills: ["Problem Solving", "Research"],
      estimatedTime: "1 hour",
      requirements: [
        "Find a real problem",
        "Understand why it exists",
        "Create a solution",
        "Explain your reasoning",
      ],
      proof: ["Solution", "Explanation"],
      reward: 50,
      skillId: "foundations",
    },
    Medium: {
      title: "Build Something Useful",
      description:
        "Create something that solves a real problem.",
      skills: ["Problem Solving", "Practical Skills"],
      estimatedTime: "2–4 hours",
      requirements: [
        "Identify a problem",
        "Design a solution",
        "Build it",
        "Test it",
      ],
      proof: ["Working solution", "Testing"],
      reward: 150,
      skillId: "practical-skills",
    },
    Hard: {
      title: "Build a Complete Solution",
      description:
        "Take a real problem from research through implementation.",
      skills: ["Problem Solving", "Execution", "Projects"],
      estimatedTime: "5–10 hours",
      requirements: [
        "Research the problem",
        "Design the solution",
        "Build it",
        "Test it",
        "Improve it",
      ],
      proof: ["Final solution", "Testing", "Reflection"],
      reward: 300,
      skillId: "projects",
    },
    Insane: {
      title: "Create Real-World Impact",
      description:
        "Solve a meaningful real-world problem and prove that your solution works.",
      skills: ["Strategy", "Execution", "Problem Solving"],
      estimatedTime: "10+ hours",
      requirements: [
        "Find a meaningful problem",
        "Build a solution",
        "Get real users",
        "Measure the results",
        "Improve the solution",
      ],
      proof: ["Working solution", "Users", "Results"],
      reward: 500,
      skillId: "advanced",
    },
  },
};

export default function ProjectScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useRiseAppearance();
  const params = useLocalSearchParams();
  const [storedProfile, setStoredProfile] = useState<RiseProfile | null>(null);
  const [loadError, setLoadError] = useState(false);
  useEffect(() => {
    let active = true;
    void loadProfile().then((profile) => { if (active) setStoredProfile(profile); }).catch(() => { if (active) setLoadError(true); });
    return () => { active = false; };
  }, []);
  const storedGoals = useMemo(() => storedProfile?.selectedGoals || [], [storedProfile]);

  const goals = useMemo<string[]>(() => {
    try {
      const parsed: unknown = params.goals ? JSON.parse(String(params.goals)) : storedGoals;
      if (Array.isArray(parsed)) {
        const valid = parsed.filter((value): value is string => typeof value === "string" && value.trim().length > 0);
        if (valid.length) return valid;
      }
    } catch { /* Invalid deep links fall back to a safe personal project. */ }
    return ["personal"];
  }, [params.goals, storedGoals]);

  const primaryGoal = String(goals[0] || "personal").toLowerCase();
  const focusSkill = typeof params.focusSkill === "string" ? params.focusSkill : storedProfile?.weeklySkill;
  const customGoal = storedProfile?.customGoal || "";
  const isBeyblade = /^(custom-|personal$)/.test(primaryGoal) && /beyblad/i.test(customGoal);

  const initialDifficulty = params.difficulty === "Medium" || params.difficulty === "Hard" || params.difficulty === "Insane" ? params.difficulty : "Easy";
  const draft = useFormDraft(`project:${primaryGoal}:${focusSkill || ""}`, { difficulty: String(initialDifficulty), idea: "", reflection: "", checked: "[]" }, { pathname: "/project", params: { goals: JSON.stringify(goals), ...(focusSkill ? { focusSkill } : {}) } });
  const [draftDifficulty, setDifficulty] = draft.field("difficulty");
  const difficulty: Difficulty = (["Easy", "Medium", "Hard", "Insane"].includes(draftDifficulty) ? draftDifficulty : "Easy") as Difficulty;
  const [selectedIdea, setSelectedIdea] = draft.field("idea");
  const [reflection, setReflection] = draft.field("reflection");
  const [checkedJson, setCheckedJson] = draft.field("checked");
  const checkedRequirements: number[] = (() => { try { const values = JSON.parse(checkedJson); return Array.isArray(values) ? [...new Set(values.filter((v: unknown): v is number => Number.isInteger(v) && Number(v) >= 0 && Number(v) < 20))] : []; } catch { return []; } })();
  const setCheckedRequirements = (next: number[] | ((previous: number[]) => number[])) => setCheckedJson(JSON.stringify(typeof next === "function" ? next(checkedRequirements) : next));
  const [savingDraft, setSavingDraft] = useState(false);
  const [footerHeight, setFooterHeight] = useState(96);

  const ideaLevel = getProjectIdeaLevels(primaryGoal, focusSkill, customGoal)[difficulty];
  const project = (() => {
    const library =
      projectLibrary[primaryGoal] ||
      buildGoalProjectSet(primaryGoal, primaryGoal.startsWith("custom-") ? focusSkill : undefined);

    return { ...library[difficulty], title: ideaLevel.title, description: ideaLevel.description, ...(isBeyblade ? {
      skills: ["Launch control", "Matchup testing", "Battle review"],
      skillId: "launch-control",
      requirements: [
        "Choose one of the Beyblade practice ideas below and define the result to measure",
        "Use compatible, undamaged equipment in an enclosed stadium; keep faces and hands clear until tops stop",
        "Record equipment, conditions, each trial result, and finish types without changing multiple variables",
        "Compare results with your baseline and explain one adjustment and one limitation",
      ],
      proof: ["Practice log showing trials and results", "Before-and-after comparison", "One next adjustment"],
    } : {}) };
  })();
  const reflectionReview = reflectionQuality(reflection);
  const readyForProof = Boolean(selectedIdea) && reflectionReview.passed && project.requirements.every((_, index) => checkedRequirements.includes(index));

  const completeProject = async () => {
    if (!readyForProof || savingDraft) {
      return;
    }
    setSavingDraft(true);
    const missionId = `project:${primaryGoal}:${difficulty}:${project.skillId}`;
    try {
    // Keep private reflection text out of browser URLs and navigation history.
    await draft.flush();
    await missionRepository.patch(missionId, { reflection, completedSteps: checkedRequirements });
    router.push({ pathname: "/proof", params: {
      task: selectedIdea, reward: String(project.reward), skillId: project.skillId,
      goal: primaryGoal, goals: JSON.stringify(goals), missionId,
      missionContext: `${project.title}: ${selectedIdea}. ${project.requirements.join(". ")}`,
    } } as any);
    } catch {
      Alert.alert("Couldn’t save your draft", "Your reflection is still here. Please try again.");
    } finally { setSavingDraft(false); }
  };

  if (draft.loadError) return <LoadFailure title="Your project draft could not be opened" onRetry={draft.retry} />;
  if (!draft.ready) return <LoadPending />;
  if (loadError) return <LoadFailure title="Your saved plan could not be opened" />;
  if (!storedProfile) return <LoadPending />;

  return (
    <KeyboardAvoidingView style={[styles.page, { backgroundColor: theme.background }]} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        style={[styles.container, { backgroundColor: theme.background }]}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: footerHeight + insets.bottom + 28 }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <DraftStatus saved={draft.hadSaved} status={draft.status} retry={draft.retry} />
        <View style={styles.topRow}>
          <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable>
          <Text style={styles.brand}>RISE PROJECT ENGINE</Text>
        </View>

        <Text style={[styles.heading, { color: theme.text }]}>
          Build something real.
        </Text>

        <Text style={[styles.subtitle, { color: theme.muted }]}>
          RISE turns what you’re learning into a real-world
          project you can actually show.
        </Text>

        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          Choose your difficulty
        </Text>

        <View style={styles.difficultyRow}>
          {(["Easy", "Medium", "Hard", "Insane"] as Difficulty[]).map(
            (level) => (
              <Pressable
                key={level}
                onPress={() => { setDifficulty(level); setSelectedIdea(""); setCheckedRequirements([]); setReflection(""); }}
                style={[
                  styles.difficultyButton,
                  difficulty === level &&
                    styles.difficultyButtonActive,
                ]}
              >
                <Text
                  style={[
                    styles.difficultyText,
                    difficulty === level &&
                      styles.difficultyTextActive,
                  ]}
                >
                  {level}
                </Text>
              </Pressable>
            )
          )}
        </View>

        <Text style={[styles.sectionTitle, { color: theme.text }]}>Choose one specific project</Text>
        <Text style={[styles.choiceHint, { color: theme.muted }]}>RISE gives you concrete options. Pick the one that feels useful, then follow the checklist below.</Text>
        <View style={styles.ideaList}>
          {ideaLevel.examples.map((idea, index) => {
            const selected = selectedIdea === idea;
            return <Pressable
              key={idea}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => { setSelectedIdea(idea); setCheckedRequirements([]); setReflection(""); }}
              style={[styles.ideaCard, { backgroundColor: theme.surface, borderColor: theme.border }, selected && styles.ideaCardSelected]}
            >
              <View style={[styles.ideaNumber, selected && styles.ideaNumberSelected]}><Text style={[styles.ideaNumberText, selected && styles.ideaNumberTextSelected]}>{selected ? "✓" : index + 1}</Text></View>
              <Text style={[styles.ideaText, { color: theme.text }, selected && styles.ideaTextSelected]}>{formatCanadianCopy(idea)}</Text>
            </Pressable>;
          })}
        </View>

        <View style={[styles.projectCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.badgeRow}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {difficulty.toUpperCase()}
              </Text>
            </View>

            <Text style={styles.reward}>
              +{project.reward} XP
            </Text>
          </View>

          <Text style={[styles.projectTitle, { color: theme.text }]}>
            {formatCanadianCopy(project.title)}
          </Text>

          <Text style={[styles.projectDescription, { color: theme.muted }]}>
            {formatCanadianCopy(project.description)}
          </Text>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>TIME</Text>
            <Text style={styles.infoValue}>
              {project.estimatedTime}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>SKILLS</Text>
            <Text style={styles.infoValue}>
              {formatCanadianCopy(project.skills.join(" • "))}
            </Text>
          </View>
        </View>

        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          Project requirements
        </Text>

        {project.requirements.map((requirement, index) => (
          <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: checkedRequirements.includes(index) }} accessibilityLabel={formatCanadianCopy(requirement)}
            onPress={() => setCheckedRequirements(previous => previous.includes(index) ? previous.filter(value => value !== index) : [...previous, index])}
            style={styles.requirement} key={formatCanadianCopy(requirement)}>
            <View style={styles.number}>
              <Text style={styles.numberText}>
                {checkedRequirements.includes(index) ? "✓" : index + 1}
              </Text>
            </View>

            <Text style={[styles.requirementText, { color: theme.text }]}>
              {formatCanadianCopy(requirement)}
            </Text>
          </Pressable>
        ))}

        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          What counts as proof?
        </Text>

        <View style={[styles.proofCard, { backgroundColor: theme.surfaceStrong, borderColor: theme.border }]}>
          {project.proof.map((item) => (
            <Text style={styles.proofItem} key={item}>
              ✓ {item}
            </Text>
          ))}
        </View>

        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          What did you actually learn?
        </Text>

        <TextInput
          value={reflection}
          onChangeText={setReflection}
          accessibilityLabel="Project reflection"
          placeholder="In 2–3 sentences: what did you build, learn, and want to improve?"
          placeholderTextColor="#999999"
          multiline
          maxLength={1200}
          style={[styles.input, { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }]}
        />

        <Text style={styles.characterCount}>
          {reflectionReview.message} · {checkedRequirements.length}/{project.requirements.length} requirements checked
        </Text>
      </ScrollView>

      <View onLayout={(event) => setFooterHeight(Math.ceil(event.nativeEvent.layout.height))} style={[styles.footer, { paddingBottom: insets.bottom + 12, backgroundColor: theme.background, borderTopColor: theme.border }]}>
        {!readyForProof ? <Text accessibilityRole="alert" style={styles.footerReason}>{!selectedIdea ? "Choose one project idea to begin." : checkedRequirements.length !== project.requirements.length ? `Check each requirement after you complete it (${checkedRequirements.length}/${project.requirements.length}).` : reflectionReview.message}</Text> : null}
        <Pressable
          onPress={completeProject}
          accessibilityRole="button"
          accessibilityState={{ disabled: !readyForProof || savingDraft }}
          disabled={!readyForProof || savingDraft}
          style={[
            styles.completeButton,
            !readyForProof &&
              styles.completeButtonDisabled,
          ]}
        >
          <Text style={styles.completeButtonText}>
            {savingDraft ? "Saving your draft…" : "Continue to proof review →"}
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: "#010807",
  },

  container: {
    flex: 1,
    backgroundColor: "#010807",
  },

  content: {
    padding: 24,
    paddingTop: 65,
    paddingBottom: 130,
  },

  topRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 12 },
  back: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: "#29483B", alignItems: "center", justifyContent: "center" },
  backText: { color: "#7AF5B8", fontSize: 28, marginTop: -4 },

  brand: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 2,
    color: "#7AF5B8",
    marginBottom: 0,
  },

  heading: {
    fontSize: 34,
    fontWeight: "800",
    color: "#F5FFF9",
    marginBottom: 10,
  },

  subtitle: {
    fontSize: 16,
    lineHeight: 24,
    color: "#C8EED9",
    marginBottom: 30,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#F5FFF9",
    marginBottom: 14,
    marginTop: 8,
  },

  difficultyRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 22,
  },

  difficultyButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "#071B16",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#1E3A31",
  },

  difficultyButtonActive: {
    backgroundColor: "#7AF5B8",
  },

  difficultyText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#F5FFF9",
  },

  difficultyTextActive: {
    color: "#010807",
  },

  projectCard: {
    backgroundColor: "#071B16",
    borderRadius: 24,
    padding: 22,
    marginBottom: 28,
    borderWidth: 1,
    borderColor: "rgba(122, 245, 184, 0.18)",
  },

  choiceHint: { color: "#9FC3AF", fontSize: 14, lineHeight: 21, marginTop: -7, marginBottom: 14 },
  ideaList: { gap: 10, marginBottom: 28 },
  ideaCard: { minHeight: 72, flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 18, borderWidth: 1, borderColor: "#315544", backgroundColor: "#071B16", padding: 14 },
  ideaCardSelected: { borderColor: "#7AF5B8", backgroundColor: "#0D2F22" },
  ideaNumber: { width: 31, height: 31, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: "#16372C" },
  ideaNumberSelected: { backgroundColor: "#7AF5B8" },
  ideaNumberText: { color: "#B4D4C2", fontWeight: "900", fontSize: 12 },
  ideaNumberTextSelected: { color: "#010807" },
  ideaText: { flex: 1, color: "#DFFDEE", fontWeight: "800", fontSize: 14, lineHeight: 20 },
  ideaTextSelected: { color: "#FFFFFF" },

  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
  },

  badge: {
    backgroundColor: "#7AF5B8",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },

  badgeText: {
    color: "#010807",
    fontSize: 11,
    fontWeight: "800",
  },

  reward: {
    color: "#8EF0B9",
    fontSize: 16,
    fontWeight: "800",
  },

  projectTitle: {
    color: "#FFFFFF",
    fontSize: 25,
    fontWeight: "800",
    marginBottom: 10,
  },

  projectDescription: {
    color: "#CCCCCC",
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 22,
  },

  infoRow: {
    borderTopWidth: 1,
    borderTopColor: "#292929",
    paddingTop: 13,
    marginTop: 13,
  },

  infoLabel: {
    color: "#B4D4C2",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
    marginBottom: 4,
  },

  infoValue: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },

  requirement: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },

  number: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#E8F7EF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },

  numberText: {
    color: "#19A463",
    fontWeight: "800",
  },

  requirementText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 21,
    color: "#F5FFF9",
  },

  proofCard: {
    backgroundColor: "#0D2F22",
    borderRadius: 18,
    padding: 18,
    marginBottom: 25,
    borderWidth: 1,
    borderColor: "rgba(122, 245, 184, 0.18)",
  },

  proofItem: {
    fontSize: 15,
    color: "#C8EED9",
    fontWeight: "600",
    marginBottom: 9,
  },

  input: {
    minHeight: 130,
    borderWidth: 1,
    borderColor: "#1E3A31",
    borderRadius: 18,
    padding: 16,
    fontSize: 15,
    color: "#F5FFF9",
    backgroundColor: "#071B16",
    textAlignVertical: "top",
    marginBottom: 8,
  },

  characterCount: {
    color: "#B4D4C2",
    fontSize: 12,
    marginBottom: 18,
  },

  footer: {
    paddingHorizontal: 24,
    paddingTop: 12,
    flexShrink: 0,
    backgroundColor: "#010807",
    borderTopWidth: 1,
    borderTopColor: "#1E3A31",
  },

  footerReason: { color: "#B4D4C2", fontSize: 11, lineHeight: 16, textAlign: "center", marginBottom: 9 },

  completeButton: {
    backgroundColor: "#19A463",
    paddingVertical: 17,
    borderRadius: 16,
    alignItems: "center",
    shadowColor: "#19A463",
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },

  completeButtonDisabled: {
    backgroundColor: "#BBBBBB",
  },

  completeButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },

  backButton: {
    paddingVertical: 20,
    alignItems: "center",
  },

  backButtonText: {
    color: "#7AF5B8",
    fontSize: 15,
    fontWeight: "700",
  },

  successContainer: {
    flex: 1,
    backgroundColor: "#010807",
    justifyContent: "center",
    alignItems: "center",
    padding: 28,
  },

  successEmoji: {
    fontSize: 55,
    marginBottom: 20,
  },

  successTitle: {
    fontSize: 34,
    fontWeight: "800",
    color: "#F5FFF9",
    textAlign: "center",
    marginBottom: 12,
  },

  successSubtitle: {
    fontSize: 17,
    lineHeight: 25,
    color: "#C8EED9",
    textAlign: "center",
    marginBottom: 30,
  },

  xpCard: {
    width: "100%",
    backgroundColor: "#0D2F22",
    borderRadius: 20,
    padding: 22,
    alignItems: "center",
    marginBottom: 25,
    borderWidth: 1,
    borderColor: "#1E3A31",
  },

  xpLabel: {
    color: "#19A463",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1,
    marginBottom: 5,
  },

  xpValue: {
    color: "#F5FFF9",
    fontSize: 36,
    fontWeight: "900",
  },

  primaryButton: {
    width: "100%",
    backgroundColor: "#7AF5B8",
    borderRadius: 16,
    paddingVertical: 17,
    alignItems: "center",
    marginBottom: 12,
  },

  primaryButtonText: {
    color: "#010807",
    fontSize: 16,
    fontWeight: "800",
  },

  secondaryButton: {
    width: "100%",
    borderWidth: 1,
    borderColor: "#7AF5B8",
    borderRadius: 16,
    paddingVertical: 17,
    alignItems: "center",
  },

  secondaryButtonText: {
    color: "#7AF5B8",
    fontSize: 16,
    fontWeight: "800",
  },
});
