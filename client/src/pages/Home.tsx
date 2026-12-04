import { useState, useEffect, useCallback } from "react";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  Route,
  ListTodo,
  BookOpen,
  UserRound,
  ArrowRight,
  CircleHelp,
  LogOut,
  Menu,
  X,
  Leaf,
  ChevronDown,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { useCareer } from "@/hooks/useCareer";
import { NorthstarMark, Button, Loading } from "@/components/CareerUI";
import {
  Dashboard,
  RoadmapView,
  WeeklyView,
  JournalView,
  ProfileView,
} from "@/components/CareerViews";
import {
  Onboarding,
  TaskDialog,
  CheckInDialog,
  JournalDialog,
  HelpDialog,
} from "@/components/CareerDialogs";
import type { CareerTask, StudentProfile } from "@shared/career";
import { startLogin } from "@/const";
import { toast } from "sonner";

const nav = [
  { path: "/", label: "My dashboard", icon: LayoutDashboard },
  { path: "/roadmap", label: "My roadmap", icon: Route },
  { path: "/plan", label: "Weekly plan", icon: ListTodo },
  { path: "/journal", label: "My journal", icon: BookOpen },
  { path: "/profile", label: "About me", icon: UserRound },
];
export default function Home() {
  const career = useCareer();
  const [location, navigate] = useLocation();
  const [dialog, setDialog] = useState<
    "onboard" | "checkin" | "journal" | "help" | null
  >(null);
  const [task, setTask] = useState<CareerTask | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const closeDialog = useCallback(() => setDialog(null), []);
  const closeTask = useCallback(() => setTask(null), []);
  useEffect(() => {
    setMobileOpen(false);
    window.scrollTo(0, 0);
  }, [location]);
  useEffect(() => {
    if (career.user) {
      try {
        if (sessionStorage.getItem("northstar-profile-draft"))
          setDialog("onboard");
      } catch {}
    }
  }, [career.user]);
  const journey = career.journey;
  const pending = journey.plan?.tasks.filter(t => !t.done).length || 0;
  const name = career.isSample ? "Maya" : journey.profile.name.split(" ")[0];
  const pageTitle =
    nav.find(item => item.path === location)?.label || "My dashboard";
  const onSave = async (profile: StudentProfile) => {
    await career.saveProfile.mutateAsync(profile);
    try {
      await career.generatePlan.mutateAsync();
      setDialog(null);
      navigate("/");
      toast.success("Your next chapter has a clear direction.");
    } catch {
      toast.info("Your profile is saved. You can retry building your roadmap.");
      throw new Error("Plan not generated");
    }
  };
  const viewProps = {
    journey,
    sample: career.isSample,
    onTask: setTask,
    onComplete: career.complete,
    onCheckIn: () => setDialog(journey.plan ? "checkin" : "onboard"),
    onJournal: () => setDialog("journal"),
    onOnboard: () => setDialog("onboard"),
    onNextPlan: () => {
      if (career.isSample) setDialog("onboard");
      else career.generatePlan.mutateAsync().catch(() => {});
    },
    aiBusy: career.aiBusy,
    busy: career.busy || career.aiBusy,
  };
  const actualLoading =
    career.loading || (!!career.user && career.query.isLoading);
  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${mobileOpen ? "show" : ""}`}
        onClick={() => setMobileOpen(false)}
      />
      <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
        <Link href="/" className="brand">
          <NorthstarMark />
          <span>
            northstar<span className="brand-period">.</span>
          </span>
        </Link>
        <button
          className="mobile-close icon-button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
        >
          <X size={20} />
        </button>
        <p className="brand-tagline">Your future, a little clearer.</p>
        <div className="sidebar-label">YOUR JOURNEY</div>
        <nav>
          {nav.map(({ path, label, icon: Icon }) => (
            <Link
              href={path}
              key={path}
              className={`nav-item ${location === path ? "active" : ""}`}
              aria-current={location === path ? "page" : undefined}
            >
              <Icon size={19} />
              <span>{label}</span>
              {path === "/plan" && pending > 0 && (
                <span className="nav-badge">{pending}</span>
              )}
              {location === path && path !== "/plan" && (
                <span className="nav-active-dot" />
              )}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-encouragement">
            <div className="little-leaf">
              <Leaf size={24} />
            </div>
            <h3>
              Small steps.
              <br />
              Real possibilities.
            </h3>
            <p>You don’t need to see the whole path to take the next step.</p>
            <span className="encouragement-line" />
          </div>
          <button className="help-link" onClick={() => setDialog("help")}>
            <CircleHelp size={17} />
            How Northstar works
            <ArrowUpRightSmall />
          </button>
          <div className="sidebar-user">
            <button
              className="sidebar-person"
              onClick={() => navigate("/profile")}
            >
              <span className="avatar">{name.charAt(0).toUpperCase()}</span>
              <section>
                <h3>{name}</h3>
                <p>
                  {career.isSample
                    ? "Exploring a sample journey"
                    : "Your personal journey"}
                </p>
              </section>
            </button>
            {career.user ? (
              <button
                className="icon-button"
                aria-label="Sign out"
                onClick={async () => {
                  try {
                    await career.logout();
                    toast.success(
                      "You’re signed out. Your journey is safely saved."
                    );
                  } catch {
                    toast.error("Sign out didn’t finish. Try again.");
                  }
                }}
              >
                <LogOut size={15} />
              </button>
            ) : (
              <button
                className="icon-button"
                aria-label="Sign in"
                onClick={() => startLogin()}
              >
                <ArrowRight size={16} />
              </button>
            )}
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="mobile-menu icon-button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={21} />
            </button>
            <span>Your journey</span>
            <span className="breadcrumb-slash">/</span>
            <strong>{pageTitle}</strong>
          </div>
          <div className="topbar-right">
            <span className="topbar-date">
              {new Date().toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
              })}
            </span>
            {career.isSample ? (
              <span className="sample-badge">
                <span />
                Sample journey
              </span>
            ) : (
              <span className="private-badge">
                <ShieldCheck size={13} />
                Private journey
              </span>
            )}
            <button
              className="topbar-avatar"
              onClick={() => navigate("/profile")}
              aria-label="View your profile"
            >
              {name.charAt(0).toUpperCase()}
            </button>
          </div>
        </header>
        <main className="main-content">
          {actualLoading ? (
            <Loading text="Getting your journey ready…" />
          ) : career.query.error && career.user ? (
            <div className="white-card empty-card">
              <h1>Your journey is still yours.</h1>
              <p>We couldn’t load it right now. Please try again.</p>
              <Button onClick={() => career.query.refetch()}>
                Try again
                <ArrowRight size={16} />
              </Button>
            </div>
          ) : career.needsOnboarding ? (
            <section className="new-journey-welcome">
              <div className="welcome-copy">
                <p className="eyebrow">YOUR FUTURE. YOUR PACE.</p>
                <h1>
                  A direction that feels
                  <br />
                  like you.
                </h1>
                <p>
                  You don’t need to have your whole career figured out. Tell
                  Northstar where you are, what you care about, and where you’d
                  like to go. We’ll find the next step together.
                </p>
                <Button onClick={() => setDialog("onboard")}>
                  Let’s build my journey
                  <ArrowRight size={16} />
                </Button>
                <span className="welcome-private">
                  <ShieldCheck size={14} /> Your account is ready. Your personal
                  journey starts here.
                </span>
              </div>
              <div className="welcome-landscape">
                <img
                  src="/images/mountains.jpg"
                  alt="A peaceful mountain horizon"
                />
                <NorthstarMark />
              </div>
              <div className="welcome-steps">
                <div>
                  <UserRound size={21} />
                  <h3>Understood, not compared.</h3>
                  <p>
                    Your interests, skills and circumstances shape your plan.
                  </p>
                </div>
                <div>
                  <Route size={21} />
                  <h3>Small steps. Clear direction.</h3>
                  <p>
                    A practical roadmap and a weekly plan you can actually
                    follow.
                  </p>
                </div>
                <div>
                  <Leaf size={21} />
                  <h3>A plan that grows with you.</h3>
                  <p>
                    Check in, reflect, and find your rhythm as life changes.
                  </p>
                </div>
              </div>
            </section>
          ) : (
            <>
              {!career.isSample &&
                (!journey.plan || journey.plan.needsRefresh) && (
                  <div className="sample-notice">
                    <span>
                      {journey.plan?.needsRefresh
                        ? "Your profile changed. The previous roadmap is preserved below—refresh it to match your new direction."
                        : "Your profile is saved. Let’s turn your goal into a roadmap."}
                    </span>
                    <button
                      disabled={career.aiBusy}
                      onClick={() => {
                        career.generatePlan.mutateAsync().catch(() => {});
                      }}
                    >
                      {career.aiBusy ? (
                        <Loader2 size={14} className="spin" />
                      ) : journey.plan?.needsRefresh ? (
                        "Refresh my roadmap"
                      ) : (
                        "Build my roadmap"
                      )}
                      <ArrowRight size={14} />
                    </button>
                  </div>
                )}
              {location === "/roadmap" ? (
                <RoadmapView {...viewProps} />
              ) : location === "/plan" ? (
                <WeeklyView {...viewProps} />
              ) : location === "/journal" ? (
                <JournalView {...viewProps} />
              ) : location === "/profile" ? (
                <ProfileView {...viewProps} />
              ) : (
                <Dashboard {...viewProps} />
              )}
            </>
          )}
        </main>
      </div>
      {dialog === "onboard" && (
        <Onboarding
          profile={career.isSample ? undefined : journey.profile}
          authenticated={!!career.user}
          busy={career.saveProfile.isPending || career.generatePlan.isPending}
          onSave={onSave}
          onClose={closeDialog}
        />
      )}
      {dialog === "checkin" && (
        <CheckInDialog
          authenticated={!!career.user}
          isSample={career.isSample}
          busy={career.checkIn.isPending}
          onSubmit={async (mood, blocker, note) => {
            await career.checkIn.mutateAsync({ mood, blocker, note });
          }}
          onStart={() => setDialog("onboard")}
          onClose={closeDialog}
        />
      )}
      {dialog === "journal" && (
        <JournalDialog
          busy={career.busy}
          onSave={career.journal}
          onClose={closeDialog}
        />
      )}
      {dialog === "help" && <HelpDialog onClose={closeDialog} />}
      {task && (
        <TaskDialog
          task={task}
          busy={career.busy}
          onComplete={(done, evidence) =>
            career.complete(task.id, done, evidence)
          }
          onClose={closeTask}
        />
      )}
    </div>
  );
}
function ArrowUpRightSmall() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4 12L12 4M4 4H12V12"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
