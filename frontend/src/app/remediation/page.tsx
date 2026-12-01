"use client";

import { useEffect, useState } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  createRemediationTask,
  getRemediationRecommendations,
  getRemediationTaskEvents,
  getRemediationTasks,
  RemediationRecommendation,
  RemediationTask,
  RemediationTaskEvent,
  updateRemediationTask,
} from "@/lib/api";
import { Button } from "@/components/ui/button";

function formatPriority(priority: string) {
  return priority.charAt(0).toUpperCase() + priority.slice(1);
}

function priorityClassName(priority: string) {
  if (priority === "high") {
    return "border-destructive/50 bg-destructive/10 text-destructive";
  }

  if (priority === "medium") {
    return "border-amber-500/50 bg-amber-500/10 text-amber-500";
  }

  return "border-cyan-500/50 bg-cyan-500/10 text-cyan-500";
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function RemediationPage() {
  const [recommendations, setRecommendations] = useState<
    RemediationRecommendation[]
  >([]);
  const [tasks, setTasks] = useState<RemediationTask[]>([]);
  const [taskEvents, setTaskEvents] = useState<RemediationTaskEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingTaskId, setSavingTaskId] = useState<number | null>(null);

  useEffect(() => {
    async function loadRecommendations() {
      try {
        const [loadedRecommendations, loadedTasks, loadedTaskEvents] = await Promise.all([
          getRemediationRecommendations(),
          getRemediationTasks(),
          getRemediationTaskEvents(),
        ]);
        setRecommendations(loadedRecommendations);
        setTasks(loadedTasks);
        setTaskEvents(loadedTaskEvents);
      } catch {
        setError("Unable to load remediation recommendations.");
      } finally {
        setLoading(false);
      }
    }

    void loadRecommendations();
  }, []);

  const highPriorityCount = recommendations.filter(
    (recommendation) => recommendation.priority === "high",
  ).length;

  const unresolvedTaskCount = tasks.filter(
    (task) => task.status !== "resolved",
  ).length;

  async function trackRecommendation(recommendation: RemediationRecommendation) {
    try {
      setSavingTaskId(-1);
      const task = await createRemediationTask({
        recommendationId: recommendation.id,
        title: recommendation.title,
        priority: recommendation.priority as RemediationTask["priority"],
      });
      setTasks((currentTasks) => [task, ...currentTasks]);
      setTaskEvents((currentEvents) => [
        {
          id: -task.id,
          task_id: task.id,
          event_type: "created",
          message: "Work item created.",
          created_at: task.created_at,
        },
        ...currentEvents,
      ]);
    } catch {
      setError("Unable to create a remediation work item.");
    } finally {
      setSavingTaskId(null);
    }
  }

  function updateTaskDraft(
    taskId: number,
    changes: Partial<RemediationTask>,
  ) {
    setTasks((currentTasks) =>
      currentTasks.map((task) =>
        task.id === taskId ? { ...task, ...changes } : task,
      ),
    );
  }

  async function saveTask(task: RemediationTask) {
    try {
      setSavingTaskId(task.id);
      const updatedTask = await updateRemediationTask(task.id, {
        owner: task.owner?.trim() || null,
        status: task.status,
        resolutionEvidence: task.resolution_evidence?.trim() || null,
      });
      updateTaskDraft(task.id, updatedTask);
      setTaskEvents(await getRemediationTaskEvents());
    } catch {
      setError("Unable to update the remediation work item.");
    } finally {
      setSavingTaskId(null);
    }
  }

  return (
    <AppShell>
      <PageContainer>
        <PageHeader
          title="Remediation"
          description="Prioritize concrete safeguards from Ceron's recorded security findings."
        />

        {loading && (
          <p className="text-sm text-muted-foreground">
            Building remediation recommendations...
          </p>
        )}

        {error && (
          <p className="text-sm text-destructive">{error}</p>
        )}

        {!loading && !error && (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <Card glow="blue">
                <CardHeader>
                  <CardDescription>Open recommendation types</CardDescription>
                  <CardTitle className="ceron-technical text-3xl">
                    {recommendations.length}
                  </CardTitle>
                </CardHeader>
              </Card>

              <Card glow="danger">
                <CardHeader>
                  <CardDescription>High-priority actions</CardDescription>
                  <CardTitle className="ceron-technical text-3xl text-destructive">
                    {highPriorityCount}
                  </CardTitle>
                </CardHeader>
              </Card>

              <Card>
                <CardHeader>
                  <CardDescription>Open work items</CardDescription>
                  <CardTitle className="ceron-technical text-3xl">
                    {unresolvedTaskCount}
                  </CardTitle>
                </CardHeader>
              </Card>
            </div>

            <Card className="mt-8" glow="cyan">
              <CardHeader className="border-b border-border/60">
                <CardTitle>Recommended safeguards</CardTitle>
                <CardDescription>
                  Recommendations are generated from detected prompt-injection and PII findings. Create a work item to assign ownership and capture closure evidence.
                </CardDescription>
              </CardHeader>

              <CardContent className="pt-6">
                {recommendations.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    No detected findings require remediation at this time.
                  </p>
                )}

                {recommendations.length > 0 && (
                  <div className="space-y-5">
                    {recommendations.map((recommendation) => (
                      <article
                        key={recommendation.id}
                        className="rounded-xl border border-border/70 bg-background/40 p-5"
                      >
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-base font-semibold">
                                {recommendation.title}
                              </h3>
                              <span
                                className={`ceron-technical rounded-full border px-2.5 py-1 text-xs font-medium ${priorityClassName(recommendation.priority)}`}
                              >
                                {formatPriority(recommendation.priority)}
                              </span>
                            </div>

                            <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
                              {recommendation.description}
                            </p>
                          </div>

                          <p className="ceron-technical shrink-0 text-xs text-muted-foreground">
                            Last detected {formatDate(recommendation.last_detected_at)}
                          </p>
                        </div>

                        <div className="mt-5 grid gap-5 border-t border-border/60 pt-5 lg:grid-cols-[1fr_auto]">
                          <ol className="space-y-3 text-sm leading-6">
                            {recommendation.actions.map((action, index) => (
                              <li
                                key={action}
                                className="flex gap-3"
                              >
                                <span className="ceron-technical flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs text-muted-foreground">
                                  {index + 1}
                                </span>
                                <span>{action}</span>
                              </li>
                            ))}
                          </ol>

                          <div className="flex flex-wrap content-start gap-2 lg:max-w-52">
                            <span className="ceron-technical rounded-md border border-border/70 px-2.5 py-1 text-xs text-muted-foreground">
                              {recommendation.affected_analyses} affected analyses
                            </span>
                            {recommendation.categories.map((category) => (
                              <span
                                key={category}
                                className="ceron-technical rounded-md border border-border/70 px-2.5 py-1 text-xs text-muted-foreground"
                              >
                                {category}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="mt-5 border-t border-border/60 pt-4">
                          {tasks.some(
                            (task) => task.recommendation_id === recommendation.id,
                          ) ? (
                            <p className="text-sm text-muted-foreground">
                              A work item for this recommendation is listed below.
                            </p>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() => void trackRecommendation(recommendation)}
                              disabled={savingTaskId !== null}
                            >
                              {savingTaskId === -1 ? "Creating..." : "Create work item"}
                            </Button>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="mt-4" glow="blue">
              <CardHeader className="border-b border-border/60">
                <CardTitle>Remediation work items</CardTitle>
                <CardDescription>
                  Track responsibility and save concise evidence when a safeguard has been resolved.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4 pt-6">
                {tasks.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    Create a work item from a recommendation to begin tracking remediation.
                  </p>
                )}

                {tasks.map((task) => (
                  <article
                    key={task.id}
                    className="rounded-xl border border-border/70 bg-background/40 p-5"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <h3 className="font-semibold">{task.title}</h3>
                        <p className="ceron-technical mt-1 text-xs text-muted-foreground">
                          Created {formatDate(task.created_at)}
                        </p>
                      </div>
                      <span className={`ceron-technical rounded-full border px-2.5 py-1 text-xs font-medium ${priorityClassName(task.priority)}`}>
                        {formatPriority(task.priority)}
                      </span>
                    </div>

                    <div className="mt-4 grid gap-3 md:grid-cols-2">
                      <label className="grid gap-1.5 text-sm">
                        <span className="text-muted-foreground">Owner</span>
                        <input
                          value={task.owner ?? ""}
                          onChange={(event) => updateTaskDraft(task.id, { owner: event.target.value })}
                          placeholder="Unassigned"
                          className="h-9 rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-ring"
                        />
                      </label>
                      <label className="grid gap-1.5 text-sm">
                        <span className="text-muted-foreground">Status</span>
                        <select
                          value={task.status}
                          onChange={(event) => updateTaskDraft(task.id, { status: event.target.value as RemediationTask["status"] })}
                          className="h-9 rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-ring"
                        >
                          <option value="open">Open</option>
                          <option value="in_progress">In progress</option>
                          <option value="resolved">Resolved</option>
                        </select>
                      </label>
                    </div>

                    <label className="mt-3 grid gap-1.5 text-sm">
                      <span className="text-muted-foreground">Resolution evidence</span>
                      <textarea
                        value={task.resolution_evidence ?? ""}
                        onChange={(event) => updateTaskDraft(task.id, { resolution_evidence: event.target.value })}
                        placeholder="What changed, and where was it verified?"
                        className="min-h-20 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-ring"
                      />
                    </label>

                    <div className="mt-4 flex justify-end">
                      <Button
                        size="sm"
                        onClick={() => void saveTask(task)}
                        disabled={savingTaskId !== null}
                      >
                        {savingTaskId === task.id ? "Saving..." : "Save work item"}
                      </Button>
                    </div>

                    <div className="mt-5 border-t border-border/60 pt-4">
                      <p className="text-sm font-medium">Activity</p>
                      <div className="mt-3 space-y-2">
                        {taskEvents
                          .filter((event) => event.task_id === task.id)
                          .map((event) => (
                            <div
                              key={event.id}
                              className="flex flex-col gap-1 text-sm sm:flex-row sm:items-baseline sm:justify-between"
                            >
                              <span className="text-muted-foreground">
                                {event.message}
                              </span>
                              <span className="ceron-technical shrink-0 text-xs text-muted-foreground">
                                {formatDate(event.created_at)}
                              </span>
                            </div>
                          ))}
                      </div>
                    </div>
                  </article>
                ))}
              </CardContent>
            </Card>
          </>
        )}
      </PageContainer>
    </AppShell>
  );
}
