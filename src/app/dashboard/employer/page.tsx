"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  Check,
  Edit3,
  ExternalLink,
  FileText,
  Kanban,
  Plus,
  Save,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  ApplicationStage,
  JobStatus,
  JobType,
  WorkMode,
} from "@prisma/client";
import { useAuth } from "@/components/AuthProvider";
import {
  APPLICATION_STAGES,
  formatDate,
  formatSalary,
  JOB_STATUS_LABELS,
  JOB_TYPE_LABELS,
  STAGE_BADGE_CLASSES,
  STAGE_LABELS,
  WORK_MODE_LABELS,
} from "@/lib/format";

interface EmployerJob {
  id: string;
  title: string;
  companyName: string;
  location: string;
  workMode: WorkMode;
  jobType: JobType;
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string;
  description: string;
  requirements: string;
  status: JobStatus;
  createdAt: string;
  _count: {
    applications: number;
  };
}

interface PipelineApplication {
  id: string;
  coverLetter: string | null;
  resumeUrl: string;
  stage: ApplicationStage;
  notes: string | null;
  appliedAt: string;
  updatedAt: string;
  candidate: {
    id: string;
    name: string;
    email: string;
    headline: string | null;
    bio: string | null;
    resumeUrl: string | null;
  };
}

interface JobFormState {
  title: string;
  companyName: string;
  location: string;
  workMode: WorkMode;
  jobType: JobType;
  salaryMin: string;
  salaryMax: string;
  currency: string;
  description: string;
  requirements: string;
  status: JobStatus;
}

const EMPTY_FORM: JobFormState = {
  title: "",
  companyName: "",
  location: "",
  workMode: "HYBRID",
  jobType: "FULL_TIME",
  salaryMin: "",
  salaryMax: "",
  currency: "KES",
  description: "",
  requirements: "",
  status: "OPEN",
};

export default function EmployerDashboardPage() {
  const { user, loading: authLoading } = useAuth();

  const [tab, setTab] = useState<"jobs" | "pipeline">("jobs");
  const [jobs, setJobs] = useState<EmployerJob[]>([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState<string | null>(null);

  // Job Create/Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [form, setForm] = useState<JobFormState>(EMPTY_FORM);
  const [savingJob, setSavingJob] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // ATS Pipeline
  const [selectedJobId, setSelectedJobId] = useState<string>("");
  const [applications, setApplications] = useState<PipelineApplication[]>([]);
  const [pipelineLoading, setPipelineLoading] = useState(false);
  const [pipelineError, setPipelineError] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [savingAppId, setSavingAppId] = useState<string | null>(null);
  const [savedNotesId, setSavedNotesId] = useState<string | null>(null);

  const fetchMyJobs = useCallback(async () => {
    setJobsLoading(true);
    setJobsError(null);
    try {
      const res = await fetch("/api/jobs?mine=true&limit=50", {
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load jobs");
      const loaded: EmployerJob[] = data.jobs || [];
      setJobs(loaded);
      setSelectedJobId((prev) => prev || loaded[0]?.id || "");
    } catch (err) {
      setJobsError(err instanceof Error ? err.message : "Failed to load jobs");
    } finally {
      setJobsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      fetchMyJobs();
    }
  }, [user, fetchMyJobs]);

  const fetchPipeline = useCallback(async (jobId: string) => {
    if (!jobId) {
      setApplications([]);
      return;
    }
    setPipelineLoading(true);
    setPipelineError(null);
    try {
      const res = await fetch(`/api/jobs/${jobId}/applications`, {
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to load applications");
      }
      const apps: PipelineApplication[] = data.applications || [];
      setApplications(apps);
      const initialNotes: Record<string, string> = {};
      for (const app of apps) {
        initialNotes[app.id] = app.notes || "";
      }
      setNotesDraft(initialNotes);
    } catch (err) {
      setPipelineError(
        err instanceof Error ? err.message : "Failed to load pipeline"
      );
    } finally {
      setPipelineLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tab === "pipeline" && selectedJobId) {
      fetchPipeline(selectedJobId);
    }
  }, [tab, selectedJobId, fetchPipeline]);

  const openCreateModal = () => {
    setEditingJobId(null);
    setForm({
      ...EMPTY_FORM,
      companyName: user?.companyName || "",
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (job: EmployerJob) => {
    setEditingJobId(job.id);
    setForm({
      title: job.title,
      companyName: job.companyName,
      location: job.location,
      workMode: job.workMode,
      jobType: job.jobType,
      salaryMin: job.salaryMin ? String(job.salaryMin) : "",
      salaryMax: job.salaryMax ? String(job.salaryMax) : "",
      currency: job.currency,
      description: job.description,
      requirements: job.requirements,
      status: job.status,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSaveJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingJob(true);
    setFormError(null);
    try {
      const url = editingJobId ? `/api/jobs/${editingJobId}` : "/api/jobs";
      const method = editingJobId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...form,
          salaryMin: form.salaryMin ? Number(form.salaryMin) : null,
          salaryMax: form.salaryMax ? Number(form.salaryMax) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save job");
      }

      setModalOpen(false);
      await fetchMyJobs();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save job");
    } finally {
      setSavingJob(false);
    }
  };

  const handleQuickStatusChange = async (jobId: string, status: JobStatus) => {
    try {
      const res = await fetch(`/api/jobs/${jobId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        setJobs((prev) =>
          prev.map((j) => (j.id === jobId ? { ...j, status } : j))
        );
      }
    } catch {
      // ignore transient error
    }
  };

  const handleDeleteJob = async (jobId: string) => {
    if (!window.confirm("Delete this job listing and all its applications?")) {
      return;
    }
    try {
      const res = await fetch(`/api/jobs/${jobId}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.ok) {
        setJobs((prev) => prev.filter((j) => j.id !== jobId));
        if (selectedJobId === jobId) {
          setSelectedJobId("");
          setApplications([]);
        }
      }
    } catch {
      // ignore
    }
  };

  const handleStageChange = async (
    applicationId: string,
    newStage: ApplicationStage
  ) => {
    setSavingAppId(applicationId);
    try {
      const res = await fetch(`/api/applications/${applicationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ stage: newStage }),
      });
      const data = await res.json();
      if (res.ok && data.application) {
        setApplications((prev) =>
          prev.map((a) => (a.id === applicationId ? data.application : a))
        );
      }
    } finally {
      setSavingAppId(null);
    }
  };

  const handleSaveNotes = async (applicationId: string) => {
    setSavingAppId(applicationId);
    try {
      const res = await fetch(`/api/applications/${applicationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ notes: notesDraft[applicationId] ?? "" }),
      });
      const data = await res.json();
      if (res.ok && data.application) {
        setApplications((prev) =>
          prev.map((a) => (a.id === applicationId ? data.application : a))
        );
        setSavedNotesId(applicationId);
        setTimeout(() => setSavedNotesId(null), 2000);
      }
    } finally {
      setSavingAppId(null);
    }
  };

  if (authLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-10 w-64 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  const openJobsCount = jobs.filter((j) => j.status === "OPEN").length;
  const totalApplicantsCount = jobs.reduce(
    (sum, j) => sum + j._count.applications,
    0
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            Employer ATS Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage job postings and move applicants through your hiring
            pipeline.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Post New Job
        </button>
      </div>

      {/* KPI Row */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Total Job Listings
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {jobs.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Open Positions
          </p>
          <p className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {openJobsCount}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Total Applicants
          </p>
          <p className="mt-2 text-2xl font-bold text-indigo-600 dark:text-indigo-400">
            {totalApplicantsCount}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-8 flex items-center gap-2 border-b border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setTab("jobs")}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
            tab === "jobs"
              ? "border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          }`}
        >
          <Briefcase className="h-4 w-4" />
          Job Management ({jobs.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("pipeline")}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
            tab === "pipeline"
              ? "border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          }`}
        >
          <Kanban className="h-4 w-4" />
          ATS Candidate Pipeline
        </button>
      </div>

      {/* Tab 1: Jobs Table */}
      {tab === "jobs" && (
        <div className="mt-6">
          {jobsError && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
              {jobsError}
            </div>
          )}

          {jobsLoading ? (
            <div className="h-64 animate-pulse rounded-2xl bg-white dark:bg-slate-900" />
          ) : jobs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
              <Briefcase className="mx-auto h-10 w-10 text-slate-400" />
              <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
                No jobs posted yet
              </h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Create your first job listing to start receiving applications.
              </p>
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Post a Job
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                  <tr>
                    <th className="px-6 py-4">Role &amp; Location</th>
                    <th className="px-6 py-4">Compensation</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Applicants</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {jobs.map((job) => (
                    <tr
                      key={job.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-6 py-4">
                        <Link
                          href={`/jobs/${job.id}`}
                          className="font-semibold text-slate-900 hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
                        >
                          {job.title}
                        </Link>
                        <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {job.companyName} &middot; {job.location} &middot;{" "}
                          {WORK_MODE_LABELS[job.workMode]} &middot;{" "}
                          {JOB_TYPE_LABELS[job.jobType]}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                        {formatSalary(
                          job.salaryMin,
                          job.salaryMax,
                          job.currency
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <select
                          value={job.status}
                          onChange={(e) =>
                            handleQuickStatusChange(
                              job.id,
                              e.target.value as JobStatus
                            )
                          }
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                        >
                          {(["OPEN", "DRAFT", "CLOSED"] as const).map((s) => (
                            <option key={s} value={s}>
                              {JOB_STATUS_LABELS[s]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-6 py-4">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedJobId(job.id);
                            setTab("pipeline");
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-950"
                        >
                          <Users className="h-3.5 w-3.5" />
                          {job._count.applications} Pipeline
                        </button>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(job)}
                            title="Edit job"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:text-slate-400 dark:hover:bg-slate-800"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteJob(job.id)}
                            title="Delete job"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: ATS Candidate Pipeline */}
      {tab === "pipeline" && (
        <div className="mt-6 space-y-6">
          {/* Job Selector */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3">
              <label
                htmlFor="pipelineJobSelect"
                className="text-sm font-semibold text-slate-700 dark:text-slate-300"
              >
                Active Job Pipeline:
              </label>
              <select
                id="pipelineJobSelect"
                value={selectedJobId}
                onChange={(e) => setSelectedJobId(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {jobs.length === 0 && <option value="">No jobs found</option>}
                {jobs.map((job) => (
                  <option key={job.id} value={job.id}>
                    {job.title} ({job._count.applications} applicants)
                  </option>
                ))}
              </select>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {applications.length} total candidates in pipeline
            </span>
          </div>

          {pipelineError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
              {pipelineError}
            </div>
          )}

          {pipelineLoading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="h-64 animate-pulse rounded-2xl bg-white dark:bg-slate-900"
                />
              ))}
            </div>
          ) : !selectedJobId ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
              Select or create a job listing to inspect its candidate pipeline.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {APPLICATION_STAGES.map((stage) => {
                const stageApps = applications.filter((a) => a.stage === stage);
                return (
                  <div
                    key={stage}
                    className="flex flex-col rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/60"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-semibold ${STAGE_BADGE_CLASSES[stage]}`}
                      >
                        {STAGE_LABELS[stage]}
                      </span>
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-600 shadow-sm dark:bg-slate-800 dark:text-slate-300">
                        {stageApps.length}
                      </span>
                    </div>

                    {stageApps.length === 0 ? (
                      <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-200 py-8 text-xs text-slate-400 dark:border-slate-800">
                        No candidates in {STAGE_LABELS[stage]}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {stageApps.map((app) => (
                          <div
                            key={app.id}
                            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                                  {app.candidate.name}
                                </h4>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                  {app.candidate.email}
                                </p>
                              </div>
                              <span className="text-[11px] text-slate-400">
                                {formatDate(app.appliedAt)}
                              </span>
                            </div>

                            {app.candidate.headline && (
                              <p className="mt-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                                {app.candidate.headline}
                              </p>
                            )}

                            {app.coverLetter && (
                              <p className="mt-2 line-clamp-3 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                                &ldquo;{app.coverLetter}&rdquo;
                              </p>
                            )}

                            {/* Resume Link + Stage Dropdown */}
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                              <a
                                href={app.resumeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                              >
                                <FileText className="h-3.5 w-3.5" />
                                Resume
                                <ExternalLink className="h-3 w-3" />
                              </a>

                              <select
                                aria-label="Change application stage"
                                disabled={savingAppId === app.id}
                                value={app.stage}
                                onChange={(e) =>
                                  handleStageChange(
                                    app.id,
                                    e.target.value as ApplicationStage
                                  )
                                }
                                className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                              >
                                {APPLICATION_STAGES.map((st) => (
                                  <option key={st} value={st}>
                                    {STAGE_LABELS[st]}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {/* Private Recruiter Notes */}
                            <div className="mt-3">
                              <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                                Private Recruiter Notes
                              </label>
                              <textarea
                                rows={2}
                                value={notesDraft[app.id] ?? ""}
                                onChange={(e) =>
                                  setNotesDraft((prev) => ({
                                    ...prev,
                                    [app.id]: e.target.value,
                                  }))
                                }
                                placeholder="Add interview feedback or notes..."
                                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                              />
                              <div className="mt-1.5 flex justify-end">
                                <button
                                  type="button"
                                  disabled={savingAppId === app.id}
                                  onClick={() => handleSaveNotes(app.id)}
                                  className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-700 disabled:opacity-50 dark:bg-indigo-600 dark:hover:bg-indigo-700"
                                >
                                  {savedNotesId === app.id ? (
                                    <>
                                      <Check className="h-3 w-3" />
                                      Saved
                                    </>
                                  ) : (
                                    <>
                                      <Save className="h-3 w-3" />
                                      Save Note
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Job Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="my-8 w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {editingJobId ? "Edit Job Listing" : "Post a New Job"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveJob} className="mt-5 space-y-4">
              {formError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Job Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, title: e.target.value }))
                    }
                    placeholder="Senior Backend Engineer"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Company Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.companyName}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, companyName: e.target.value }))
                    }
                    placeholder="Savannah PayTech"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Location *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.location}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, location: e.target.value }))
                    }
                    placeholder="Nairobi, Kenya"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Work Mode
                  </label>
                  <select
                    value={form.workMode}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        workMode: e.target.value as WorkMode,
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    {(["REMOTE", "HYBRID", "ONSITE"] as const).map((m) => (
                      <option key={m} value={m}>
                        {WORK_MODE_LABELS[m]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Job Type
                  </label>
                  <select
                    value={form.jobType}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        jobType: e.target.value as JobType,
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    {(
                      [
                        "FULL_TIME",
                        "PART_TIME",
                        "CONTRACT",
                        "INTERNSHIP",
                      ] as const
                    ).map((t) => (
                      <option key={t} value={t}>
                        {JOB_TYPE_LABELS[t]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Currency
                  </label>
                  <select
                    value={form.currency}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, currency: e.target.value }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    <option value="KES">KES</option>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Salary Min
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.salaryMin}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, salaryMin: e.target.value }))
                    }
                    placeholder="200000"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Salary Max
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.salaryMax}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, salaryMax: e.target.value }))
                    }
                    placeholder="350000"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        status: e.target.value as JobStatus,
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    <option value="OPEN">Open</option>
                    <option value="DRAFT">Draft</option>
                    <option value="CLOSED">Closed</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Description *
                </label>
                <textarea
                  rows={4}
                  required
                  value={form.description}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, description: e.target.value }))
                  }
                  placeholder="Describe responsibilities, team context, and impact..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Requirements *
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.requirements}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, requirements: e.target.value }))
                  }
                  placeholder="List key qualifications, tech stack, and experience..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingJob}
                  className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
                >
                  {savingJob
                    ? "Saving..."
                    : editingJobId
                    ? "Save Changes"
                    : "Publish Job"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
