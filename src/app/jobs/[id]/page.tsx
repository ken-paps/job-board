"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Link as LinkIcon,
  MapPin,
  Upload,
  Users,
  X,
} from "lucide-react";
import { ApplicationStage, JobStatus, JobType, WorkMode } from "@prisma/client";
import { useAuth } from "@/components/AuthProvider";
import {
  formatDate,
  formatSalary,
  JOB_TYPE_LABELS,
  STAGE_BADGE_CLASSES,
  STAGE_LABELS,
  WORK_MODE_LABELS,
} from "@/lib/format";

interface JobDetail {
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
  employer: {
    id: string;
    name: string;
    companyName: string | null;
    headline: string | null;
    bio: string | null;
  };
  _count: {
    applications: number;
  };
}

interface MyApplicationSummary {
  id: string;
  stage: ApplicationStage;
  appliedAt: string;
  resumeUrl: string;
}

export default function JobDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const [job, setJob] = useState<JobDetail | null>(null);
  const [myApplication, setMyApplication] =
    useState<MyApplicationSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Apply Drawer/Modal state
  const [applyOpen, setApplyOpen] = useState(false);
  const [resumeMode, setResumeMode] = useState<"url" | "file">("url");
  const [resumeUrl, setResumeUrl] = useState("");
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [coverLetter, setCoverLetter] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/jobs/${params.id}`, {
          credentials: "include",
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to load job");
        }
        setJob(data.job);
        setMyApplication(data.myApplication ?? null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load job");
      } finally {
        setLoading(false);
      }
    }
    if (params.id) load();
  }, [params.id]);

  useEffect(() => {
    if (user?.resumeUrl && !resumeUrl) {
      setResumeUrl(user.resumeUrl);
    }
  }, [user, resumeUrl]);

  const handleOpenApply = () => {
    if (!user) {
      router.push(`/login?redirect=/jobs/${params.id}`);
      return;
    }
    setSubmitError(null);
    setApplyOpen(true);
  };

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);

    try {
      const formData = new FormData();
      if (coverLetter.trim()) {
        formData.append("coverLetter", coverLetter.trim());
      }
      if (resumeMode === "file" && resumeFile) {
        formData.append("resumeFile", resumeFile);
      } else if (resumeUrl.trim()) {
        formData.append("resumeUrl", resumeUrl.trim());
      } else {
        throw new Error("Please upload a resume file or provide a resume URL");
      }

      const res = await fetch(`/api/jobs/${params.id}/apply`, {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit application");
      }

      setMyApplication({
        id: data.application.id,
        stage: data.application.stage,
        appliedAt: data.application.appliedAt,
        resumeUrl: data.application.resumeUrl,
      });
      setApplyOpen(false);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to submit application"
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-8 w-36 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className="mt-6 h-64 animate-pulse rounded-2xl bg-white dark:bg-slate-900" />
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-xl font-semibold text-slate-900 dark:text-white">
          {error || "Job not found"}
        </h1>
        <Link
          href="/"
          className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Job Board
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to all jobs
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Left: Job Details */}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
                  {job.title}
                </h1>
                <p className="mt-2 flex items-center gap-2 text-base font-medium text-slate-700 dark:text-slate-300">
                  <Building2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  {job.companyName}
                </p>
              </div>
              <span className="rounded-full bg-emerald-50 px-3.5 py-1.5 text-sm font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                {formatSalary(job.salaryMin, job.salaryMax, job.currency)}
              </span>
            </div>

            <div className="mt-5 flex flex-wrap gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                {job.location}
              </span>
              <span className="rounded-lg bg-indigo-50 px-3 py-1.5 font-medium text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                {WORK_MODE_LABELS[job.workMode]}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                {JOB_TYPE_LABELS[job.jobType]}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                <Clock className="h-3.5 w-3.5" />
                Posted {formatDate(job.createdAt)}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                <Users className="h-3.5 w-3.5" />
                {job._count.applications} applicants
              </span>
            </div>

            <div className="mt-8 space-y-6 border-t border-slate-100 pt-6 dark:border-slate-800">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  About the Role
                </h2>
                <div className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {job.description}
                </div>
              </div>

              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Requirements
                </h2>
                <div className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {job.requirements}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Apply Card & Company Info */}
        <div className="space-y-6 lg:col-span-1">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Ready to apply?
            </h2>

            {myApplication ? (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-800/70 dark:bg-emerald-950/30">
                <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="h-5 w-5" />
                  Application Submitted
                </div>
                <p className="mt-1.5 text-xs text-emerald-700 dark:text-emerald-400">
                  Applied on {formatDate(myApplication.appliedAt)}
                </p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-xs text-slate-600 dark:text-slate-400">
                    Current stage:
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      STAGE_BADGE_CLASSES[myApplication.stage]
                    }`}
                  >
                    {STAGE_LABELS[myApplication.stage]}
                  </span>
                </div>
                <Link
                  href="/dashboard/candidate"
                  className="mt-4 block w-full rounded-lg bg-white py-2 text-center text-xs font-semibold text-slate-800 shadow-sm hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-100"
                >
                  Track in Dashboard
                </Link>
              </div>
            ) : user && user.role !== "CANDIDATE" ? (
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                Signed in as{" "}
                <span className="font-semibold">{user.role}</span>. Switch to
                a Candidate account to submit job applications.
              </p>
            ) : job.status !== "OPEN" ? (
              <p className="mt-3 text-sm text-amber-600 dark:text-amber-400">
                This position is currently {job.status.toLowerCase()} and not
                accepting new applications.
              </p>
            ) : (
              <>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  Submit your resume and a short note directly to{" "}
                  {job.companyName}&apos;s hiring team.
                </p>
                <button
                  type="button"
                  onClick={handleOpenApply}
                  className="mt-4 w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
                >
                  {user ? "Apply Now" : "Sign in to Apply"}
                </button>
              </>
            )}
          </div>

          {/* Company Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Hiring Team
            </h3>
            <p className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
              {job.employer.companyName || job.companyName}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Contact: {job.employer.name}
              {job.employer.headline ? ` · ${job.employer.headline}` : ""}
            </p>
            {job.employer.bio && (
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {job.employer.bio}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Apply Modal/Drawer */}
      {applyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Apply for {job.title}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {job.companyName} &middot; {job.location}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setApplyOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleApplySubmit} className="mt-5 space-y-4">
              {submitError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
                  {submitError}
                </div>
              )}

              {/* Resume Source Switch */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Resume / CV
                </label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setResumeMode("url")}
                    className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                      resumeMode === "url"
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-300"
                        : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                    }`}
                  >
                    <LinkIcon className="h-3.5 w-3.5" />
                    Resume URL
                  </button>
                  <button
                    type="button"
                    onClick={() => setResumeMode("file")}
                    className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                      resumeMode === "file"
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-300"
                        : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                    }`}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Upload PDF / DOCX
                  </button>
                </div>

                {resumeMode === "url" ? (
                  <input
                    type="url"
                    required
                    value={resumeUrl}
                    onChange={(e) => setResumeUrl(e.target.value)}
                    placeholder="https://example.com/my-resume.pdf"
                    className="mt-2.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                ) : (
                  <label className="mt-2.5 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-950">
                    <FileText className="h-6 w-6 text-indigo-500" />
                    <span className="mt-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                      {resumeFile
                        ? resumeFile.name
                        : "Click to choose PDF, DOC, or DOCX (max 5MB)"}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      className="hidden"
                      onChange={(e) =>
                        setResumeFile(e.target.files?.[0] ?? null)
                      }
                    />
                  </label>
                )}
              </div>

              {/* Cover Letter */}
              <div>
                <label
                  htmlFor="coverLetter"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Cover Letter (optional)
                </label>
                <textarea
                  id="coverLetter"
                  rows={4}
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  placeholder="Share why you're a great fit for this role..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setApplyOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
                >
                  {submitting ? "Submitting..." : "Submit Application"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
