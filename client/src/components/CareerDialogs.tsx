import { useState } from "react";
import {
  ArrowRight,
  ArrowLeft,
  Check,
  Clock3,
  Link2,
  Sparkles,
  ShieldCheck,
  BatteryLow,
  BatteryMedium,
  BatteryFull,
  CircleHelp,
} from "lucide-react";
import type { StudentProfile, CareerTask } from "@shared/career";
import { Button, Modal } from "./CareerUI";
import { startLogin } from "@/const";

const blank: StudentProfile = {
  name: "",
  education: "",
  goal: "",
  interests: "",
  skills: "",
  hoursPerWeek: 5,
  targetDate: "",
  challenge: "",
};
export function Onboarding({
  profile,
  authenticated,
  busy,
  onSave,
  onClose,
}: {
  profile?: StudentProfile;
  authenticated: boolean;
  busy: boolean;
  onSave: (profile: StudentProfile) => Promise<void>;
  onClose: () => void;
}) {
  const [value, setValue] = useState<StudentProfile>(() => {
    try {
      const draft = sessionStorage.getItem("northstar-profile-draft");
      if (draft) return JSON.parse(draft);
    } catch {}
    return profile || blank;
  });
  const [step, setStep] = useState(0);
  const [message, setMessage] = useState("");
  const update = (key: keyof StudentProfile, val: string | number) =>
    setValue(old => ({ ...old, [key]: val }));
  const next = () => {
    if (step === 0 && (!value.name.trim() || !value.education.trim()))
      return setMessage("Tell us your name and where you are in your studies.");
    if (step === 1 && (!value.goal.trim() || !value.interests.trim()))
      return setMessage(
        "Add a goal and an interest so your plan feels like you."
      );
    setMessage("");
    setStep(step + 1);
  };
  const submit = async () => {
    if (!value.targetDate || !value.challenge.trim())
      return setMessage(
        "Choose a target date and share what’s getting in your way."
      );
    if (new Date(value.targetDate) < new Date(new Date().toDateString()))
      return setMessage(
        "Choose a date from today onward. Your journey needs room to grow."
      );
    if (!authenticated) {
      sessionStorage.setItem("northstar-profile-draft", JSON.stringify(value));
      startLogin();
      return;
    }
    try {
      await onSave(value);
      sessionStorage.removeItem("northstar-profile-draft");
    } catch {
      setMessage(
        "Your details are safe. Please try building your roadmap again."
      );
    }
  };
  return (
    <Modal
      title={
        [
          "Let’s get to know you.",
          "Where do you want to go?",
          "A plan that fits your life.",
        ][step]
      }
      eyebrow={`YOUR JOURNEY · STEP ${step + 1} OF 3`}
      onClose={onClose}
    >
      <p className="dialog-intro">
        {
          [
            "Not a test. Just a little context to help us guide you.",
            "A clear direction is helpful. It’s also okay if it changes.",
            "Your pace matters more than anyone else’s timeline.",
          ][step]
        }
      </p>
      <div className="step-track">
        {[0, 1, 2].map(n => (
          <span key={n} className={n <= step ? "filled" : ""} />
        ))}
      </div>
      <div className="form-fields">
        {step === 0 && (
          <>
            <label>
              What should we call you?
              <input
                value={value.name}
                maxLength={80}
                onChange={e => update("name", e.target.value)}
                placeholder="Your first name"
                autoComplete="given-name"
              />
            </label>
            <label>
              Where are you in your studies?
              <input
                value={value.education}
                maxLength={200}
                onChange={e => update("education", e.target.value)}
                placeholder="e.g. B.Tech Computer Science · 2nd year"
              />
            </label>
            <label>
              What can you already do?
              <textarea
                value={value.skills}
                maxLength={1000}
                onChange={e => update("skills", e.target.value)}
                placeholder="A few skills, tools, or things you feel comfortable with"
                rows={3}
              />
              <span className="field-hint">
                Starting from zero is a perfectly good starting point.
              </span>
            </label>
          </>
        )}
        {step === 1 && (
          <>
            <label>
              Your career goal
              <input
                value={value.goal}
                maxLength={200}
                onChange={e => update("goal", e.target.value)}
                placeholder="e.g. Become a data analyst, explore product design"
              />
            </label>
            <div className="suggestion-chips">
              {[
                "Software engineer",
                "Product designer",
                "Data analyst",
                "Explore my options",
              ].map(goal => (
                <button key={goal} onClick={() => update("goal", goal)}>
                  {goal}
                </button>
              ))}
            </div>
            <label>
              What naturally interests you?
              <textarea
                value={value.interests}
                maxLength={1000}
                onChange={e => update("interests", e.target.value)}
                placeholder="What do you enjoy learning about or making?"
                rows={3}
              />
            </label>
          </>
        )}
        {step === 2 && (
          <>
            <label className="range-label">
              <span>
                Time you can give each week{" "}
                <strong>{value.hoursPerWeek} hours</strong>
              </span>
              <input
                type="range"
                min={1}
                max={20}
                value={value.hoursPerWeek}
                onChange={e => update("hoursPerWeek", Number(e.target.value))}
              />
              <span className="field-hint">
                We’ll keep your weekly actions within this time.
              </span>
            </label>
            <label>
              Your target date
              <input
                type="date"
                value={value.targetDate}
                min={new Date().toISOString().slice(0, 10)}
                onChange={e => update("targetDate", e.target.value)}
              />
            </label>
            <label>
              What’s your biggest challenge right now?
              <textarea
                value={value.challenge}
                maxLength={1000}
                onChange={e => update("challenge", e.target.value)}
                placeholder="Not sure where to start? Busy semester? Feeling behind?"
                rows={3}
              />
            </label>
            <p className="privacy-note">
              <ShieldCheck size={16} /> Your journey is private. Your details
              are used to personalize AI guidance.
            </p>
          </>
        )}
      </div>
      {message && (
        <p className="form-error" role="alert">
          {message}
        </p>
      )}
      <div className="dialog-footer">
        {step > 0 ? (
          <Button
            variant="ghost"
            onClick={() => setStep(step - 1)}
            disabled={busy}
          >
            <ArrowLeft size={16} />
            Back
          </Button>
        ) : (
          <span className="field-hint">About 2 minutes. All about you.</span>
        )}
        {step < 2 ? (
          <Button onClick={next}>
            Continue
            <ArrowRight size={16} />
          </Button>
        ) : (
          <Button disabled={busy} onClick={submit}>
            {busy ? (
              <>
                <Sparkles size={16} className="spin" />
                Building your journey…
              </>
            ) : (
              <>
                {authenticated
                  ? "Build my roadmap"
                  : "Sign in & build my roadmap"}
                <ArrowRight size={16} />
              </>
            )}
          </Button>
        )}
      </div>
    </Modal>
  );
}

export function TaskDialog({
  task,
  busy,
  onComplete,
  onClose,
}: {
  task: CareerTask;
  busy: boolean;
  onComplete: (done: boolean, evidence: string) => Promise<void>;
  onClose: () => void;
}) {
  const [evidence, setEvidence] = useState(task.evidence || "");
  return (
    <Modal title={task.title} eyebrow="ONE THOUGHTFUL STEP" onClose={onClose}>
      <div className="task-dialog-meta">
        <span className={`category ${task.category.toLowerCase()}`}>
          {task.category}
        </span>
        <span>
          <Clock3 size={15} />
          {task.minutes} minutes
        </span>
      </div>
      <p className="dialog-intro">{task.description}</p>
      <h3 className="mini-heading">Here’s how to begin</h3>
      <ol className="task-steps">
        {task.steps.map((text, index) => (
          <li key={index}>
            <span>{index + 1}</span>
            <p>{text}</p>
          </li>
        ))}
      </ol>
      <label className="standalone-label">
        A little evidence <span>(optional)</span>
        <textarea
          rows={3}
          maxLength={2000}
          placeholder="Add a link to your work or a short note about what you learned…"
          value={evidence}
          onChange={e => setEvidence(e.target.value)}
        />
      </label>
      <div className="gentle-note">
        Progress doesn’t have to be perfect to count.
      </div>
      <div className="dialog-footer">
        <Button variant="ghost" onClick={onClose}>
          Come back later
        </Button>
        <Button
          disabled={busy}
          onClick={async () => {
            try {
              await onComplete(!task.done, evidence);
              onClose();
            } catch {}
          }}
        >
          {task.done ? (
            "Reopen action"
          ) : (
            <>
              <Check size={17} />
              Mark as complete
            </>
          )}
        </Button>
      </div>
    </Modal>
  );
}

export function CheckInDialog({
  authenticated,
  isSample,
  busy,
  onSubmit,
  onStart,
  onClose,
}: {
  authenticated: boolean;
  isSample: boolean;
  busy: boolean;
  onSubmit: (mood: string, blocker: string, note: string) => Promise<void>;
  onStart: () => void;
  onClose: () => void;
}) {
  const [mood, setMood] = useState("");
  const [blocker, setBlocker] = useState("Nothing right now");
  const [note, setNote] = useState("");
  const [done, setDone] = useState(false);
  const moods = [
    { name: "Low on energy", icon: BatteryLow },
    { name: "Finding my rhythm", icon: BatteryMedium },
    { name: "Ready to go", icon: BatteryFull },
  ];
  return (
    <Modal
      title={done ? "Your next steps, refreshed." : "How are you, really?"}
      eyebrow="YOUR QUICK CHECK-IN"
      onClose={onClose}
    >
      {done ? (
        <>
          <div className="success-orbit">
            <Check size={30} />
          </div>
          <p className="dialog-intro">
            Thanks for showing up honestly. Your companion has used this
            check-in to update your guidance and the steps still ahead of you.
            Your completed work stays exactly where it belongs.
          </p>
          <Button onClick={onClose} className="full-width">
            See my next steps
            <ArrowRight size={16} />
          </Button>
        </>
      ) : (
        <>
          <p className="dialog-intro">
            Your plan should work for you—not the other way around.
          </p>
          <h3 className="mini-heading">How’s your energy today?</h3>
          <div className="mood-options">
            {moods.map(({ name, icon: Icon }) => (
              <button
                key={name}
                className={mood === name ? "selected" : ""}
                onClick={() => setMood(name)}
              >
                <Icon size={25} />
                <span>{name}</span>
              </button>
            ))}
          </div>
          <div className="form-fields">
            <label>
              What’s getting in the way?
              <select
                value={blocker}
                onChange={e => setBlocker(e.target.value)}
              >
                {[
                  "Nothing right now",
                  "I’m short on time",
                  "I’m not sure how to start",
                  "This feels too difficult",
                  "I’m losing motivation",
                  "My goal has changed",
                ].map(b => (
                  <option key={b}>{b}</option>
                ))}
              </select>
            </label>
            <label>
              Anything else on your mind? <span>(optional)</span>
              <textarea
                value={note}
                maxLength={1000}
                onChange={e => setNote(e.target.value)}
                rows={3}
                placeholder="A win, a worry, or something you want us to understand…"
              />
            </label>
          </div>
          <p className="privacy-note">
            <Sparkles size={15} /> We’ll adapt your pending actions, not erase
            your progress.
          </p>
          <div className="dialog-footer">
            <Button variant="ghost" onClick={onClose}>
              Not now
            </Button>
            <Button
              disabled={!mood || busy}
              onClick={async () => {
                if (isSample) {
                  onClose();
                  onStart();
                  return;
                }
                if (!authenticated) {
                  startLogin();
                  return;
                }
                try {
                  await onSubmit(mood, blocker, note);
                  setDone(true);
                } catch {}
              }}
            >
              {busy
                ? "Finding a gentler next step…"
                : isSample
                  ? "Start my personal journey"
                  : "Adapt my plan"}
              <ArrowRight size={16} />
            </Button>
          </div>
        </>
      )}
    </Modal>
  );
}

export function JournalDialog({
  busy,
  onSave,
  onClose,
}: {
  busy: boolean;
  onSave: (text: string, evidence: string) => Promise<void>;
  onClose: () => void;
}) {
  const [text, setText] = useState("");
  const [evidence, setEvidence] = useState("");
  return (
    <Modal
      title="Make a little room to reflect."
      eyebrow="YOUR PROGRESS JOURNAL"
      onClose={onClose}
    >
      <p className="dialog-intro">
        The things you notice are part of the things you learn.
      </p>
      <div className="reflection-prompt">
        What’s one thing you learned, tried, or felt proud of today?
      </div>
      <div className="form-fields">
        <label>
          Your reflection
          <textarea
            value={text}
            maxLength={4000}
            onChange={e => setText(e.target.value)}
            rows={5}
            placeholder="Today, I realized…"
          />
        </label>
        <label>
          <span className="label-with-icon">
            <Link2 size={14} />
            Link or evidence <span>(optional)</span>
          </span>
          <input
            value={evidence}
            maxLength={2000}
            onChange={e => setEvidence(e.target.value)}
            placeholder="A project link or a note about your work"
          />
        </label>
      </div>
      <div className="dialog-footer">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button
          disabled={!text.trim() || busy}
          onClick={async () => {
            try {
              await onSave(text, evidence);
              onClose();
            } catch {}
          }}
        >
          Save reflection
          <Check size={16} />
        </Button>
      </div>
    </Modal>
  );
}

export function HelpDialog({ onClose }: { onClose: () => void }) {
  return (
    <Modal
      title="A companion, not a shortcut."
      eyebrow="MEET NORTHSTAR"
      onClose={onClose}
    >
      <p className="dialog-intro">
        Northstar helps you turn a career goal into small, achievable steps that
        fit your life.
      </p>
      <div className="how-it-works">
        {[
          {
            icon: CircleHelp,
            title: "It starts with understanding you.",
            text: "Your studies, interests, starting skills, time and challenges shape your journey.",
          },
          {
            icon: Sparkles,
            title: "Guidance becomes action.",
            text: "AI creates a personal roadmap and a focused weekly plan. Each action has a practical outcome.",
          },
          {
            icon: BatteryMedium,
            title: "Your plan grows with you.",
            text: "Check in when life changes. Pending actions adapt, while completed work and reflections stay saved.",
          },
        ].map(({ icon: Icon, title, text }) => (
          <div key={title}>
            <Icon size={21} />
            <section>
              <h3>{title}</h3>
              <p>{text}</p>
            </section>
          </div>
        ))}
      </div>
      <p className="gentle-note">
        AI guidance is a starting point, not a promise of a job. Skill baselines
        are estimates, not a professional assessment. No notifications are sent
        automatically.
      </p>
      <Button onClick={onClose} className="full-width">
        That sounds like my kind of progress
        <ArrowRight size={16} />
      </Button>
    </Modal>
  );
}
