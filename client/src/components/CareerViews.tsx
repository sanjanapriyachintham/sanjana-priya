import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock3,
  Target,
  Flag,
  Sparkles,
  Leaf,
  BookOpen,
  Plus,
  ChevronRight,
  CalendarDays,
  Link2,
  GraduationCap,
  Heart,
  Wrench,
  Compass,
  Circle,
  Pencil,
  CheckCircle2,
} from "lucide-react";
import { useLocation } from "wouter";
import type { Journey, CareerTask } from "@shared/career";
import { AiLabel, Button, NorthstarMark, SectionTitle } from "./CareerUI";

type ViewProps = {
  journey: Journey;
  sample: boolean;
  onTask: (task: CareerTask) => void;
  onComplete: (id: string, done: boolean) => Promise<void>;
  onCheckIn: () => void;
  onJournal: () => void;
  onOnboard: () => void;
  onNextPlan: () => void;
  aiBusy: boolean;
  busy: boolean;
};
const dateLabel = (date: string) =>
  new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
const totalTime = (tasks: CareerTask[]) => {
  const mins = tasks.reduce((sum, t) => sum + t.minutes, 0);
  return mins >= 60
    ? `${Math.floor(mins / 60)}h ${mins % 60 ? `${mins % 60}m` : ""}`.trim()
    : `${mins}m`;
};

export function TaskRow({
  task,
  onTask,
  onComplete,
  busy,
}: {
  task: CareerTask;
  onTask: (t: CareerTask) => void;
  onComplete: (id: string, done: boolean) => Promise<void>;
  busy: boolean;
}) {
  return (
    <div className={`task-row ${task.done ? "completed" : ""}`}>
      <button
        className={`task-checkbox ${task.done ? "checked" : ""}`}
        aria-label={
          task.done ? `Reopen ${task.title}` : `Complete ${task.title}`
        }
        disabled={busy}
        onClick={() => {
          onComplete(task.id, !task.done).catch(() => {});
        }}
      >
        {task.done && <Check size={13} strokeWidth={3} />}
      </button>
      <button className="task-main" onClick={() => onTask(task)}>
        <h3>{task.title}</h3>
        <div className="task-row-meta">
          <span className={`category ${task.category.toLowerCase()}`}>
            {task.category}
          </span>
          <span>
            <Clock3 size={12} />
            {task.minutes} min
          </span>
        </div>
      </button>
      <button
        className="task-open icon-button"
        onClick={() => onTask(task)}
        aria-label={`View ${task.title}`}
      >
        <ChevronRight size={17} />
      </button>
    </div>
  );
}

export function Dashboard(props: ViewProps) {
  const {
    journey,
    sample,
    onTask,
    onComplete,
    onCheckIn,
    onJournal,
    onOnboard,
    onNextPlan,
    aiBusy,
    busy,
  } = props;
  const [, navigate] = useLocation();
  const plan = journey.plan;
  const tasks = plan?.tasks || [];
  const completed = tasks.filter(t => t.done).length;
  const pending = tasks.filter(t => !t.done);
  const percentage = tasks.length
    ? Math.round((completed / tasks.length) * 100)
    : 0;
  const next = pending[0];
  const current =
    plan?.milestones
      .filter(m => !m.archived)
      .find(m => tasks.some(t => t.milestoneId === m.id && !t.done)) ||
    plan?.milestones.find(m => !m.archived);
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  return (
    <>
      <div className="page-intro dashboard-intro">
        <div>
          <p className="eyebrow">YOUR FUTURE. YOUR PACE.</p>
          <h1>
            {greeting}, {journey.profile.name.split(" ")[0]}
            <span className="greeting-dot">.</span>
          </h1>
          <p>A little closer to who you want to become.</p>
        </div>
        <Button variant="secondary" onClick={onCheckIn}>
          <Sparkles size={16} />
          Quick check-in
        </Button>
      </div>
      {sample && (
        <div className="sample-notice">
          <span>
            <span className="live-dot" />
            You’re exploring Maya’s sample journey. Yours will be uniquely you.
          </span>
          <button onClick={onOnboard}>
            Create my journey
            <ArrowRight size={14} />
          </button>
        </div>
      )}
      <div className="dashboard-columns">
        <div className="dashboard-primary">
          <section className="goal-card">
            <div className="goal-copy">
              <p className="eyebrow">
                <Compass size={13} /> YOUR NORTH STAR
              </p>
              <h2>{journey.profile.goal}</h2>
              <p>A meaningful career, built one small step at a time.</p>
              <div className="goal-progress">
                <div>
                  <span>Your action progress</span>
                  <strong>{percentage}%</strong>
                </div>
                <div className="progress-track">
                  <span style={{ width: `${percentage}%` }} />
                </div>
              </div>
              <button
                className="text-link"
                onClick={() => navigate("/roadmap")}
              >
                See my roadmap
                <ArrowUpRight size={15} />
              </button>
            </div>
            <div className="goal-image">
              <img
                src="/images/mountains.jpg"
                alt="Layers of blue mountains stretching toward a bright horizon"
              />
              <div className="mountain-goal">
                <Flag size={18} />
                <span>YOUR NEXT CHAPTER</span>
              </div>
              <span className="landscape-caption">
                A direction, not a race.
              </span>
            </div>
          </section>
          <div className="metric-strip">
            <div>
              <span className="metric-icon mint">
                <CheckCircle2 size={19} />
              </span>
              <section>
                <strong>
                  {completed}
                  <small> / {tasks.length}</small>
                </strong>
                <p>actions completed</p>
              </section>
            </div>
            <div>
              <span className="metric-icon lavender">
                <Clock3 size={19} />
              </span>
              <section>
                <strong>{totalTime(pending)}</strong>
                <p>planned this week</p>
              </section>
            </div>
            <div>
              <span className="metric-icon peach">
                <Flag size={19} />
              </span>
              <section>
                <strong>
                  {plan?.milestones.filter(m => !m.archived).length || 0}
                  <small> milestones</small>
                </strong>
                <p>one clear direction</p>
              </section>
            </div>
          </div>
          <section className="focus-card">
            <div className="focus-header">
              <span className="focus-icon">
                <Target size={21} />
              </span>
              <p className="eyebrow">YOUR FOCUS TODAY</p>
              <span className="tiny-pill">One step is enough</span>
            </div>
            <p className="focus-context">{plan?.focus}</p>
            <h2>
              {next?.title ||
                (plan
                  ? "Take a moment to celebrate your progress."
                  : "Your next chapter starts with you.")}
            </h2>
            <p>
              {next?.description ||
                (plan
                  ? "You’ve completed the actions in this plan. Reflect on what you learned, then build your next set of steps."
                  : "Tell Northstar a little about yourself to create a personal roadmap.")}
            </p>
            <div className="focus-footer">
              <span>
                <Clock3 size={14} />
                {next
                  ? `${next.minutes} minutes · At your own pace`
                  : "No rush. Just a little intention."}
              </span>
              <Button
                disabled={aiBusy}
                onClick={() =>
                  next ? onTask(next) : plan ? onNextPlan() : onOnboard()
                }
              >
                {aiBusy
                  ? "Planning…"
                  : next
                    ? "Let’s do this"
                    : plan
                      ? "Plan my next steps"
                      : "Start my journey"}
                <ArrowRight size={15} />
              </Button>
            </div>
          </section>
          <section className="white-card week-card">
            <SectionTitle
              title="Small steps for this week"
              action="View plan"
              onAction={() => navigate("/plan")}
            />
            <p className="section-description">
              A little learning. A little doing. A lot of moving forward.
            </p>
            <div className="task-list">
              {pending.slice(0, 3).map(task => (
                <TaskRow
                  key={task.id}
                  task={task}
                  onTask={onTask}
                  onComplete={onComplete}
                  busy={busy}
                />
              ))}
              {!pending.length && (
                <div className="empty-mini">
                  <CheckCircle2 size={24} />
                  <p>
                    You’ve finished your planned actions. That’s worth
                    celebrating.
                  </p>
                </div>
              )}
            </div>
            <div className="week-footer">
              <span className="mini-progress-dots">
                {tasks.slice(0, 8).map(task => (
                  <span key={task.id} className={task.done ? "done" : ""} />
                ))}
              </span>
              <p>
                {completed} of {tasks.length} actions complete{" "}
                <span>· You’re making progress.</span>
              </p>
            </div>
          </section>
        </div>
        <aside className="dashboard-secondary">
          <section className="companion-card">
            <div className="companion-header">
              <span className="companion-symbol">
                <NorthstarMark />
              </span>
              <div>
                <h2>A little guidance for you</h2>
                <AiLabel light />
              </div>
              <span className="small-star">✧</span>
            </div>
            <p>
              {plan?.guidance ||
                "A good starting point is understanding what matters to you. Share your interests, goal and weekly time, and we’ll find your first small step."}
            </p>
            <div className="companion-divider" />
            <div className="companion-signoff">
              <span className="live-dot" />
              <span>In your corner, at every step.</span>
              <Heart size={14} />
            </div>
          </section>
          <section className="checkin-card">
            <div className="checkin-top">
              <span className="checkin-icon">
                <Leaf size={21} />
              </span>
              <span className="eyebrow">A MOMENT FOR YOU</span>
            </div>
            <h2>How’s the journey feeling?</h2>
            <p>
              Feeling stuck, excited, or a little unsure?
              <br />
              Let’s find your rhythm together.
            </p>
            <button className="checkin-button" onClick={onCheckIn}>
              Let’s check in
              <ArrowRight size={15} />
            </button>
            <span className="checkin-time">
              2 minutes. No right or wrong answers.
            </span>
          </section>
          <section className="white-card mini-roadmap">
            <SectionTitle
              title="The path ahead"
              action="Explore"
              onAction={() => navigate("/roadmap")}
            />
            <div className="mini-timeline">
              {plan?.milestones
                .filter(m => !m.archived)
                .slice(0, 4)
                .map((m, i) => {
                  const relevant = tasks.filter(t => t.milestoneId === m.id);
                  const done =
                    relevant.length > 0 && relevant.every(t => t.done);
                  return (
                    <button
                      key={m.id}
                      onClick={() => navigate("/roadmap")}
                      className={`mini-milestone ${m.id === current?.id ? "active" : ""}`}
                    >
                      <span className={`timeline-node ${done ? "done" : ""}`}>
                        {done ? (
                          <Check size={11} />
                        ) : m.id === current?.id ? (
                          <span />
                        ) : null}
                      </span>
                      <section>
                        <small>
                          {done
                            ? "A STEP COMPLETED"
                            : m.id === current?.id
                              ? "YOU ARE HERE"
                              : `MILESTONE ${i + 1}`}
                        </small>
                        <h3>{m.title}</h3>
                        {m.id === current?.id && <p>{m.skill}</p>}
                      </section>
                    </button>
                  );
                })}
            </div>
            <p className="timeline-note">
              <Compass size={13} />
              Your path can change. Your progress stays.
            </p>
          </section>
          <button className="journal-nudge" onClick={onJournal}>
            <span>
              <BookOpen size={20} />
            </span>
            <section>
              <h3>A note to your future self</h3>
              <p>Capture what you learned today.</p>
            </section>
            <ArrowUpRight size={17} />
          </button>
        </aside>
      </div>
      <div className="page-bottom">
        <NorthstarMark />
        <span>
          You don’t have to have it all figured out. Just take the next step.
        </span>
      </div>
    </>
  );
}

export function RoadmapView({ journey, onOnboard, sample }: ViewProps) {
  const plan = journey.plan;
  return (
    <>
      <div className="page-intro">
        <div>
          <p className="eyebrow">A DIRECTION THAT FEELS LIKE YOU</p>
          <h1>
            Your path, made personal<span className="greeting-dot">.</span>
          </h1>
          <p>
            From where you are to where you want to go. One milestone at a time.
          </p>
        </div>
        <Button variant="secondary" onClick={onOnboard}>
          <Pencil size={15} />
          Update my direction
        </Button>
      </div>
      <div className="roadmap-goal">
        <span className="goal-round">
          <Compass size={23} />
        </span>
        <div>
          <p className="eyebrow">YOUR NORTH STAR</p>
          <h2>{journey.profile.goal}</h2>
        </div>
        <span className="target-date">
          <CalendarDays size={15} />
          Aiming for {dateLabel(journey.profile.targetDate)}
        </span>
      </div>
      <div className="roadmap-layout">
        <div className="full-timeline">
          {plan?.milestones
            .filter(m => !m.archived)
            .map((m, i) => {
              const tasks = plan.tasks.filter(t => t.milestoneId === m.id);
              const done = tasks.filter(t => t.done).length;
              return (
                <section key={m.id} className="milestone-card">
                  <span
                    className={`milestone-number ${done > 0 ? "started" : ""}`}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <p className="eyebrow">
                      MILESTONE {i + 1}{" "}
                      <span className="milestone-skill">{m.skill}</span>
                    </p>
                    <h2>{m.title}</h2>
                    <p>{m.description}</p>
                    <div className="outcome">
                      <Flag size={15} />
                      <span>
                        <strong>What you’ll have:</strong> {m.outcome}
                      </span>
                    </div>
                    <div className="milestone-actions">
                      <span>
                        {tasks.length
                          ? `${done} of ${tasks.length} linked actions completed`
                          : "Actions will be planned as you get closer"}
                      </span>
                      {tasks.length > 0 && (
                        <div className="progress-track">
                          <span
                            style={{ width: `${(done / tasks.length) * 100}%` }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </section>
              );
            })}
          {plan?.milestones.some(m => m.archived) && (
            <section className="earlier-chapters">
              <p className="eyebrow">EARLIER CHAPTERS · YOUR PROGRESS STAYS</p>
              {plan.milestones
                .filter(m => m.archived)
                .map(m => (
                  <div key={m.id}>
                    <CheckCircle2 size={16} />
                    <section>
                      <h3>{m.title}</h3>
                      <p>
                        {
                          plan.tasks.filter(
                            t => t.done && t.milestoneId === m.id
                          ).length
                        }{" "}
                        completed actions · {m.skill}
                      </p>
                    </section>
                  </div>
                ))}
            </section>
          )}
          {!plan && (
            <div className="white-card empty-card">
              <Compass size={36} />
              <h2>Let’s find your first milestone.</h2>
              <p>
                Your profile is saved. Build a roadmap to turn your goal into a
                clear path.
              </p>
              <Button onClick={onOnboard}>
                Build my roadmap
                <ArrowRight size={16} />
              </Button>
            </div>
          )}
        </div>
        <aside>
          <section className="white-card skill-card">
            <SectionTitle title="Skills along the way" />
            <p className="section-description">
              A starting point, not a scorecard.
            </p>
            {plan?.skills.map(skill => {
              const matching = plan.milestones
                .filter(m => m.skill.toLowerCase() === skill.name.toLowerCase())
                .map(m => m.id);
              const practice = plan.tasks.filter(
                t => t.done && matching.includes(t.milestoneId)
              ).length;
              return (
                <div className="skill-row" key={skill.name}>
                  <div>
                    <h3>{skill.name}</h3>
                    <span>{skill.level}% baseline</span>
                  </div>
                  <div className="progress-track">
                    <span style={{ width: `${skill.level}%` }} />
                    <i style={{ left: `${skill.target}%` }} />
                  </div>
                  <p>
                    {practice
                      ? `${practice} completed action${practice > 1 ? "s" : ""} supporting this skill`
                      : "Room to explore and practice"}
                  </p>
                </div>
              );
            })}
            <p className="skill-disclaimer">
              {sample ? "Sample" : "AI-estimated"} starting baselines, not
              verified proficiency. Completed actions are your evidence of
              practice.
            </p>
          </section>
          <section className="roadmap-note">
            <Leaf size={24} />
            <h3>There’s no single right path.</h3>
            <p>
              This roadmap is a guide, not a rulebook. Update your profile or
              check in whenever your interests, energy, or circumstances change.
            </p>
          </section>
        </aside>
      </div>
    </>
  );
}

export function WeeklyView(props: ViewProps) {
  const { journey, onTask, onComplete, busy, onCheckIn, onNextPlan, aiBusy } =
    props;
  const [tab, setTab] = useState("all");
  const tasks = journey.plan?.tasks || [];
  const completed = tasks.filter(t => t.done).length;
  const filtered = tasks.filter(
    t => tab === "all" || (tab === "done" ? t.done : !t.done)
  );
  return (
    <>
      <div className="page-intro">
        <div>
          <p className="eyebrow">CONSISTENCY OVER INTENSITY</p>
          <h1>
            A week of small wins<span className="greeting-dot">.</span>
          </h1>
          <p>
            A manageable plan. Meaningful progress. Plenty of room for life.
          </p>
        </div>
        <div className="plan-header-actions">
          <Button variant="secondary" onClick={onCheckIn}>
            <Sparkles size={16} />
            Adjust my pace
          </Button>
          <Button disabled={aiBusy} onClick={onNextPlan}>
            {aiBusy ? "Planning…" : "Plan my next steps"}
            <ArrowRight size={16} />
          </Button>
        </div>
      </div>
      <div className="weekly-banner">
        <div>
          <span className="metric-icon mint">
            <CalendarDays size={23} />
          </span>
          <section>
            <h2>Your current action plan</h2>
            <p>
              {totalTime(tasks.filter(t => !t.done))} remaining · Up to{" "}
              {journey.profile.hoursPerWeek} hours available per week
            </p>
          </section>
        </div>
        <div className="weekly-completion">
          <strong>
            {completed}
            <span> / {tasks.length}</span>
          </strong>
          <p>small wins collected</p>
        </div>
      </div>
      <section className="white-card full-plan">
        <div className="plan-tabs" role="tablist" aria-label="Filter actions">
          {[
            { id: "all", label: "All actions", count: tasks.length },
            { id: "todo", label: "Up next", count: tasks.length - completed },
            { id: "done", label: "Completed", count: completed },
          ].map(t => (
            <button
              role="tab"
              aria-selected={tab === t.id}
              key={t.id}
              className={tab === t.id ? "active" : ""}
              onClick={() => setTab(t.id)}
            >
              {t.label}
              <span>{t.count}</span>
            </button>
          ))}
        </div>
        <div className="expanded-task-list">
          {filtered.map(task => (
            <div className="expanded-task" key={task.id}>
              <TaskRow
                task={task}
                onTask={onTask}
                onComplete={onComplete}
                busy={busy}
              />
              <p>{task.description}</p>
              <div className="task-connects">
                <Flag size={12} />
                Builds toward{" "}
                {journey.plan?.milestones.find(m => m.id === task.milestoneId)
                  ?.title || "your career goal"}
              </div>
              {task.evidence && (
                <div className="saved-evidence">
                  <Link2 size={13} />
                  <span>{task.evidence}</span>
                </div>
              )}
            </div>
          ))}
          {!filtered.length && (
            <div className="empty-card">
              <Leaf size={35} />
              <h2>
                {tab === "done"
                  ? "Your first small win is waiting."
                  : "A little space to breathe."}
              </h2>
              <p>
                {tab === "done"
                  ? "Complete an action and it will appear here."
                  : "No actions in this view. Check in to find your next steps."}
              </p>
            </div>
          )}
        </div>
      </section>
      <p className="under-card-note">
        <Heart size={14} />
        It’s okay to take longer. Your journey isn’t a competition.
      </p>
    </>
  );
}

export function JournalView({ journey, onJournal, sample }: ViewProps) {
  return (
    <>
      <div className="page-intro">
        <div>
          <p className="eyebrow">YOUR GROWTH, IN YOUR WORDS</p>
          <h1>
            Look how far you’ve come<span className="greeting-dot">.</span>
          </h1>
          <p>
            A home for your reflections, little discoveries, and work you’re
            proud of.
          </p>
        </div>
        <Button onClick={onJournal}>
          <Plus size={17} />
          Add a reflection
        </Button>
      </div>
      <div className="journal-layout">
        <section className="journal-entries">
          {journey.journal.length ? (
            journey.journal.map(entry => (
              <article className="white-card journal-entry" key={entry.id}>
                <div className="journal-entry-top">
                  <span className="journal-date">
                    <span className="journal-entry-icon">
                      <BookOpen size={17} />
                    </span>
                    {dateLabel(entry.createdAt)}
                  </span>
                  <span className="tiny-pill">
                    {sample ? "Sample reflection" : "A moment of growth"}
                  </span>
                </div>
                <p className="journal-text">{entry.text}</p>
                {entry.evidence && (
                  <div className="journal-evidence">
                    <Link2 size={15} />
                    {/^https?:\/\//i.test(entry.evidence) ? (
                      <a
                        href={entry.evidence}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        View saved evidence
                        <ArrowUpRight size={14} />
                      </a>
                    ) : (
                      <span>{entry.evidence}</span>
                    )}
                  </div>
                )}
              </article>
            ))
          ) : (
            <div className="white-card empty-card">
              <BookOpen size={38} />
              <h2>The beginning is worth remembering.</h2>
              <p>
                Write your first reflection. What made you choose this goal?
              </p>
              <Button onClick={onJournal}>
                Write a little note
                <Plus size={16} />
              </Button>
            </div>
          )}
        </section>
        <aside>
          <section className="journal-prompt-card">
            <span className="eyebrow">A THOUGHT TO GET YOU STARTED</span>
            <span className="large-quote">“</span>
            <h2>
              What’s one thing you can do today that your future self will thank
              you for?
            </h2>
            <Button variant="secondary" onClick={onJournal}>
              Write about it
              <ArrowRight size={16} />
            </Button>
          </section>
          <div className="journal-reminder">
            <ShieldIcon />
            <p>
              Your journal is{" "}
              {sample
                ? "saved locally in this sample. Sign in to keep a private, personal journal across devices."
                : "private to your account. Reflections stay saved as your plan evolves."}
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
function ShieldIcon() {
  return <Heart size={17} />;
}

export function ProfileView({ journey, onOnboard, sample }: ViewProps) {
  const profile = journey.profile;
  return (
    <>
      <div className="page-intro">
        <div>
          <p className="eyebrow">THE PERSON BEHIND THE PLAN</p>
          <h1>
            It starts with you<span className="greeting-dot">.</span>
          </h1>
          <p>
            You’re more than your skills. Help your companion understand the
            whole picture.
          </p>
        </div>
        <Button onClick={onOnboard}>
          <Pencil size={16} />
          {sample ? "Create my profile" : "Update my profile"}
        </Button>
      </div>
      <div className="profile-layout">
        <section className="white-card profile-card">
          <div className="profile-cover" />
          <div className="profile-identity">
            <span className="profile-avatar">
              {profile.name.charAt(0).toUpperCase()}
            </span>
            <div>
              <h2>{profile.name}</h2>
              <p>
                <GraduationCap size={15} />
                {profile.education}
              </p>
            </div>
            {sample && <span className="tiny-pill">Sample profile</span>}
          </div>
          <div className="profile-fields">
            {[
              {
                icon: Compass,
                label: "The direction I’m heading",
                value: profile.goal,
              },
              {
                icon: Heart,
                label: "What sparks my curiosity",
                value: profile.interests,
              },
              {
                icon: Wrench,
                label: "What I’m starting with",
                value: profile.skills || "An open mind and room to learn",
              },
              {
                icon: Circle,
                label: "What I’m working through",
                value: profile.challenge,
              },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label}>
                <Icon size={19} />
                <section>
                  <p className="eyebrow">{label}</p>
                  <h3>{value}</h3>
                </section>
              </div>
            ))}
          </div>
        </section>
        <aside>
          <section className="white-card pace-card">
            <Clock3 size={24} />
            <p className="eyebrow">MY PERSONAL PACE</p>
            <h2>
              {profile.hoursPerWeek}
              <span> hours / week</span>
            </h2>
            <p>A little time, intentionally spent.</p>
            <div className="pace-divider" />
            <p className="eyebrow">LOOKING TOWARD</p>
            <h3>{dateLabel(profile.targetDate)}</h3>
            <p>A target to guide you, not pressure you.</p>
          </section>
          <section className="roadmap-note">
            <Sparkles size={22} />
            <h3>You’re allowed to change.</h3>
            <p>
              New interests? A busier semester? Update your details and your
              companion will build a plan that meets you where you are.
            </p>
          </section>
        </aside>
      </div>
    </>
  );
}
