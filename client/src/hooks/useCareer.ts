import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { demoJourney } from "@/lib/demo";
import type { Journey } from "@shared/career";
import { toast } from "sonner";

export function useCareer() {
  const auth = useAuth();
  const utils = trpc.useUtils();
  const [sample, setSample] = useState<Journey>(() => {
    try {
      const saved = localStorage.getItem("northstar-sample-v1");
      return saved ? JSON.parse(saved) : structuredClone(demoJourney);
    } catch {
      return structuredClone(demoJourney);
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem("northstar-sample-v1", JSON.stringify(sample));
    } catch {}
  }, [sample]);
  const queryInput = { cacheScope: String(auth.user?.id ?? "guest") };
  const query = trpc.career.getJourney.useQuery(queryInput, {
    enabled: !!auth.user,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const sync = (data: Journey) => {
    utils.career.getJourney.setData(queryInput, data);
  };
  const error = (err: { message: string }) =>
    toast.error(err.message || "That didn’t save. Please try again.");
  const saveProfile = trpc.career.saveProfile.useMutation({
    onSuccess: sync,
    onError: error,
  });
  const generatePlan = trpc.career.generatePlan.useMutation({
    onSuccess: sync,
    onError: error,
  });
  const toggleTask = trpc.career.toggleTask.useMutation({
    onSuccess: sync,
    onError: error,
  });
  const checkIn = trpc.career.checkIn.useMutation({
    onSuccess: sync,
    onError: error,
  });
  const addJournal = trpc.career.addJournal.useMutation({
    onSuccess: sync,
    onError: error,
  });
  const isSample = !auth.user;
  const needsOnboarding = !!auth.user && query.isSuccess && query.data === null;
  const emptyJourney: Journey = {
    profile: {
      name: auth.user?.name?.split(" ")[0] || "Student",
      education: "",
      goal: "",
      interests: "",
      skills: "",
      hoursPerWeek: 5,
      targetDate: "",
      challenge: "",
    },
    plan: null,
    journal: [],
    checkIns: [],
  };
  const journey = auth.user ? query.data || emptyJourney : sample;
  const complete = async (id: string, done: boolean, evidence?: string) => {
    if (isSample) {
      setSample(old => ({
        ...old,
        plan: old.plan
          ? {
              ...old.plan,
              tasks: old.plan.tasks.map(task =>
                task.id === id
                  ? {
                      ...task,
                      done,
                      ...(evidence !== undefined ? { evidence } : {}),
                    }
                  : task
              ),
            }
          : null,
      }));
      toast.success(
        done
          ? "A small step, well done. Sample progress updated."
          : "Sample action reopened."
      );
    } else {
      await toggleTask.mutateAsync({ id, done, evidence });
      toast.success(
        done ? "A small step, well done. Progress saved." : "Action reopened."
      );
    }
  };
  const journal = async (text: string, evidence: string) => {
    if (isSample) {
      setSample(old => ({
        ...old,
        journal: [
          {
            id: crypto.randomUUID(),
            text,
            evidence,
            createdAt: new Date().toISOString(),
          },
          ...old.journal,
        ],
      }));
    } else await addJournal.mutateAsync({ text, evidence });
    toast.success(
      isSample
        ? "Reflection added to your sample journal."
        : "Your reflection is saved."
    );
  };
  const logout = async () => {
    await auth.logout();
    utils.career.getJourney.setData(queryInput, null);
    await utils.career.getJourney.invalidate();
    try {
      sessionStorage.removeItem("northstar-profile-draft");
    } catch {}
  };
  return {
    ...auth,
    logout,
    query,
    journey,
    isSample,
    needsOnboarding,
    complete,
    journal,
    saveProfile,
    generatePlan,
    checkIn,
    busy: toggleTask.isPending || addJournal.isPending,
    aiBusy: generatePlan.isPending || checkIn.isPending,
  };
}
