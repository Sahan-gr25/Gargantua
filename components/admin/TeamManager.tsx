"use client";

import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from "react";
import {
  TEAM_DEPARTMENTS,
  slugifyName,
  type TeamMemberDTO,
} from "@/lib/team-member";
import styles from "./TeamManager.module.css";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

interface FormState {
  fullName: string;
  slug: string;
  profileImage: string;
  profileImageKey: string;
  jobTitle: string;
  department: string;
  shortBio: string;
  biography: string;
  expertiseText: string;
  responsibilitiesText: string;
  experience: string;
  education: string;
  linkedin: string;
  github: string;
  portfolio: string;
  email: string;
  displayOrder: string;
  isActive: boolean;
  isFeatured: boolean;
}

const INITIAL_FORM: FormState = {
  fullName: "",
  slug: "",
  profileImage: "",
  profileImageKey: "",
  jobTitle: "",
  department: "Development",
  shortBio: "",
  biography: "",
  expertiseText: "",
  responsibilitiesText: "",
  experience: "",
  education: "",
  linkedin: "",
  github: "",
  portfolio: "",
  email: "",
  displayOrder: "0",
  isActive: true,
  isFeatured: false,
};

function formFromMember(member: TeamMemberDTO): FormState {
  return {
    fullName: member.fullName,
    slug: member.slug,
    profileImage: member.profileImage,
    profileImageKey: member.profileImageKey ?? "",
    jobTitle: member.jobTitle,
    department: member.department,
    shortBio: member.shortBio,
    biography: member.biography ?? "",
    expertiseText: member.expertise.join(", "),
    responsibilitiesText: member.responsibilities.join("\n"),
    experience: member.experience ?? "",
    education: member.education ?? "",
    linkedin: member.socialLinks.linkedin ?? "",
    github: member.socialLinks.github ?? "",
    portfolio: member.socialLinks.portfolio ?? "",
    email: member.email ?? "",
    displayOrder: String(member.displayOrder ?? 0),
    isActive: member.isActive,
    isFeatured: member.isFeatured,
  };
}

export default function TeamManager() {
  const [members, setMembers] = useState<TeamMemberDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [slugTouched, setSlugTouched] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadMembers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/team`, {
        credentials: "same-origin",
        cache: "no-store",
      });
      const data = (await res.json()) as {
        ok?: boolean;
        members?: TeamMemberDTO[];
        error?: string;
      };
      if (res.ok && data.ok && Array.isArray(data.members)) {
        setMembers(data.members);
      } else {
        setError(data.error ?? "Failed to load team members.");
      }
    } catch {
      setError("Network error while loading team members.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  function resetForm() {
    setForm(INITIAL_FORM);
    setEditingId(null);
    setSlugTouched(false);
  }

  function handleNameChange(value: string) {
    setForm((prev) => ({
      ...prev,
      fullName: value,
      slug: slugTouched ? prev.slug : slugifyName(value),
    }));
  }

  async function handleFileUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setError(null);
    setSuccess(null);
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(`${BASE_PATH}/api/admin/upload`, {
        method: "POST",
        credentials: "same-origin",
        body: formData,
      });

      const data = (await res.json()) as {
        ok?: boolean;
        url?: string;
        key?: string;
        error?: string;
      };

      if (!res.ok || !data.ok || !data.url) {
        setError(data.error ?? "Image upload failed.");
        return;
      }

      setForm((prev) => ({
        ...prev,
        profileImage: data.url ?? "",
        profileImageKey: data.key ?? "",
      }));
      setSuccess("Profile photo uploaded successfully.");
    } catch {
      setError("Network error while uploading image.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!form.profileImage) {
      setError("Please upload a profile photo before saving.");
      return;
    }

    setSaving(true);

    const payload = {
      fullName: form.fullName,
      slug: form.slug || slugifyName(form.fullName),
      profileImage: form.profileImage,
      profileImageKey: form.profileImageKey || undefined,
      jobTitle: form.jobTitle,
      department: form.department,
      shortBio: form.shortBio,
      biography: form.biography || undefined,
      expertise: form.expertiseText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      responsibilities: form.responsibilitiesText
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean),
      experience: form.experience || undefined,
      education: form.education || undefined,
      socialLinks: {
        linkedin: form.linkedin || undefined,
        github: form.github || undefined,
        portfolio: form.portfolio || undefined,
      },
      email: form.email || undefined,
      displayOrder: Number(form.displayOrder) || 0,
      isActive: form.isActive,
      isFeatured: form.isFeatured,
    };

    try {
      const url = editingId
        ? `${BASE_PATH}/api/admin/team/${editingId}`
        : `${BASE_PATH}/api/admin/team`;
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        member?: TeamMemberDTO;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setError(data.error ?? "Could not save team member.");
        return;
      }

      setSuccess(
        editingId
          ? `Updated ${data.member?.fullName ?? "team member"}.`
          : `Added ${data.member?.fullName ?? "team member"} to the website.`
      );
      resetForm();
      await loadMembers();
    } catch {
      setError("Network error while saving team member.");
    } finally {
      setSaving(false);
    }
  }

  function startEdit(member: TeamMemberDTO) {
    setError(null);
    setSuccess(null);
    setEditingId(member.id);
    setSlugTouched(true);
    setForm(formFromMember(member));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(member: TeamMemberDTO) {
    const confirmed = window.confirm(
      `Remove ${member.fullName} from the team? This cannot be undone.`
    );
    if (!confirmed) return;

    setError(null);
    setSuccess(null);
    setDeletingId(member.id);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/team/${member.id}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Failed to delete team member.");
        return;
      }
      if (editingId === member.id) {
        resetForm();
      }
      setSuccess(`Deleted ${member.fullName}.`);
      await loadMembers();
    } catch {
      setError("Network error while deleting team member.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className={styles.section} aria-labelledby="team-manager-heading">
      <div className={styles.sectionHeader}>
        <div>
          <h2 id="team-manager-heading" className={styles.sectionTitle}>
            Team Members
          </h2>
          <p className={styles.sectionLead}>
            Add, edit, or reorder team profiles displayed in the website&apos;s Team section.
          </p>
        </div>
        <span className="mono" style={{ fontSize: "0.8rem", color: "var(--muted)" }}>
          {members.length} total &middot; {members.filter((m) => m.isActive).length} active
        </span>
      </div>

      <div className={styles.panel}>
        <div className={styles.panelHeader}>
          <h3 className={styles.panelTitle}>
            {editingId ? "Edit Team Member" : "Add New Team Member"}
          </h3>
          {editingId ? (
            <button
              type="button"
              className={styles.smallBtn}
              onClick={resetForm}
            >
              Cancel Edit
            </button>
          ) : null}
        </div>

        {error ? (
          <div className={styles.alertError} role="alert">
            {error}
          </div>
        ) : null}
        {success ? (
          <div className={styles.alertSuccess} role="status">
            {success}
          </div>
        ) : null}

        <form className={styles.formGrid} onSubmit={handleSubmit}>
          {/* Profile Image Upload */}
          <div className={`${styles.field} ${styles.fullSpan}`}>
            <span className={styles.label}>Profile Photo *</span>
            <div className={styles.uploadRow}>
              {form.profileImage ? (
                <img
                  src={form.profileImage}
                  alt="Profile preview"
                  className={styles.previewAvatar}
                />
              ) : (
                <div className={styles.previewPlaceholder}>No photo</div>
              )}
              <div className={styles.uploadControls}>
                <div className={styles.uploadBtnRow}>
                  <label className={styles.fileLabel}>
                    {uploading
                      ? "Uploading photo..."
                      : form.profileImage
                        ? "Replace Photo"
                        : "Upload Photo"}
                    <input
                      type="file"
                      accept="image/*"
                      className={styles.fileInput}
                      onChange={handleFileUpload}
                      disabled={uploading}
                    />
                  </label>
                  {form.profileImage ? (
                    <button
                      type="button"
                      className={styles.smallBtn}
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          profileImage: "",
                          profileImageKey: "",
                        }))
                      }
                      disabled={uploading}
                    >
                      Remove
                    </button>
                  ) : null}
                </div>
                <span className={styles.hint}>
                  {form.profileImage
                    ? "Photo uploaded successfully."
                    : "Upload a PNG, JPG, or WebP image (max 4 MB)."}
                </span>
              </div>
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="tm-name" className={styles.label}>
              Full Name *
            </label>
            <input
              id="tm-name"
              type="text"
              required
              placeholder="Heshan Hasitha"
              value={form.fullName}
              onChange={(e) => handleNameChange(e.target.value)}
              className={styles.input}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="tm-slug" className={styles.label}>
              Slug *
            </label>
            <input
              id="tm-slug"
              type="text"
              required
              placeholder="heshan-hasitha"
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true);
                setForm((prev) => ({ ...prev, slug: e.target.value }));
              }}
              className={styles.input}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="tm-job" className={styles.label}>
              Job Title *
            </label>
            <input
              id="tm-job"
              type="text"
              required
              placeholder="Lead Full-Stack Engineer"
              value={form.jobTitle}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, jobTitle: e.target.value }))
              }
              className={styles.input}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="tm-dept" className={styles.label}>
              Department
            </label>
            <select
              id="tm-dept"
              value={form.department}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, department: e.target.value }))
              }
              className={styles.select}
            >
              {TEAM_DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          <div className={`${styles.field} ${styles.fullSpan}`}>
            <div className={styles.labelRow}>
              <label htmlFor="tm-shortbio" className={styles.label}>
                Short Bio *
              </label>
              <span className={styles.hint}>{form.shortBio.length}/250</span>
            </div>
            <textarea
              id="tm-shortbio"
              required
              maxLength={250}
              placeholder="Concise summary displayed on the team card..."
              value={form.shortBio}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, shortBio: e.target.value }))
              }
              className={styles.textarea}
            />
          </div>

          <div className={`${styles.field} ${styles.fullSpan}`}>
            <div className={styles.labelRow}>
              <label htmlFor="tm-bio" className={styles.label}>
                Full Biography
              </label>
              <span className={styles.hint}>{form.biography.length}/2000</span>
            </div>
            <textarea
              id="tm-bio"
              maxLength={2000}
              placeholder="Extended biography shown when visitors open the full profile modal..."
              value={form.biography}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, biography: e.target.value }))
              }
              className={styles.textarea}
              style={{ minHeight: "110px" }}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="tm-expertise" className={styles.label}>
              Expertise (comma separated)
            </label>
            <input
              id="tm-expertise"
              type="text"
              placeholder="FinTech Systems, Accounting, Cloud Architecture, ERP"
              value={form.expertiseText}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, expertiseText: e.target.value }))
              }
              className={styles.input}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="tm-email" className={styles.label}>
              Public Email
            </label>
            <input
              id="tm-email"
              type="email"
              placeholder="member@gargantua.dev"
              value={form.email}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, email: e.target.value }))
              }
              className={styles.input}
            />
          </div>

          <div className={`${styles.field} ${styles.fullSpan}`}>
            <label htmlFor="tm-resp" className={styles.label}>
              Responsibilities (one per line)
            </label>
            <textarea
              id="tm-resp"
              placeholder={"Architecting core accounting ledgers\nLeading cloud API security reviews"}
              value={form.responsibilitiesText}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  responsibilitiesText: e.target.value,
                }))
              }
              className={styles.textarea}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="tm-exp" className={styles.label}>
              Experience
            </label>
            <input
              id="tm-exp"
              type="text"
              placeholder="6+ years in Financial Software"
              value={form.experience}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, experience: e.target.value }))
              }
              className={styles.input}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="tm-edu" className={styles.label}>
              Education
            </label>
            <input
              id="tm-edu"
              type="text"
              placeholder="BSc (Hons) Software Engineering"
              value={form.education}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, education: e.target.value }))
              }
              className={styles.input}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="tm-linkedin" className={styles.label}>
              LinkedIn URL
            </label>
            <input
              id="tm-linkedin"
              type="url"
              placeholder="https://linkedin.com/in/..."
              value={form.linkedin}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, linkedin: e.target.value }))
              }
              className={styles.input}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="tm-github" className={styles.label}>
              GitHub URL
            </label>
            <input
              id="tm-github"
              type="url"
              placeholder="https://github.com/..."
              value={form.github}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, github: e.target.value }))
              }
              className={styles.input}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="tm-portfolio" className={styles.label}>
              Portfolio URL
            </label>
            <input
              id="tm-portfolio"
              type="url"
              placeholder="https://..."
              value={form.portfolio}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, portfolio: e.target.value }))
              }
              className={styles.input}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="tm-order" className={styles.label}>
              Display Order
            </label>
            <input
              id="tm-order"
              type="number"
              min={0}
              max={9999}
              value={form.displayOrder}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, displayOrder: e.target.value }))
              }
              className={styles.input}
            />
          </div>

          <div className={`${styles.field} ${styles.fullSpan}`}>
            <div className={styles.checkboxRow}>
              <label className={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, isActive: e.target.checked }))
                  }
                />
                Active (visible on website)
              </label>

              <label className={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      isFeatured: e.target.checked,
                    }))
                  }
                />
                Featured member (highlighted first)
              </label>
            </div>
          </div>

          <div className={`${styles.actionsRow} ${styles.fullSpan}`}>
            <button
              type="submit"
              className={styles.primaryBtn}
              disabled={saving || uploading}
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Update Team Member"
                  : "Add Team Member"}
            </button>
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={resetForm}
              disabled={saving}
            >
              Reset Form
            </button>
          </div>
        </form>
      </div>

      {/* Existing Team Members List */}
      <div className={styles.panel}>
        <div className={styles.panelHeader}>
          <h3 className={styles.panelTitle}>Published &amp; Draft Members</h3>
        </div>

        {loading ? (
          <p className={styles.sectionLead}>Loading team members...</p>
        ) : members.length === 0 ? (
          <p className={styles.sectionLead}>
            No team members added yet. Use the form above to add your first member.
          </p>
        ) : (
          <div className={styles.memberList}>
            {members.map((member) => (
              <article key={member.id} className={styles.memberItem}>
                <div className={styles.memberTop}>
                  <img
                    src={member.profileImage}
                    alt={member.fullName}
                    className={styles.memberAvatar}
                  />
                  <div>
                    <div className={styles.memberName}>{member.fullName}</div>
                    <div className={styles.memberRole}>{member.jobTitle}</div>
                  </div>
                </div>

                <div className={styles.badgeRow}>
                  <span className={styles.miniBadge}>{member.department}</span>
                  <span
                    className={`${styles.miniBadge} ${
                      member.isActive ? styles.badgeActive : styles.badgeHidden
                    }`}
                  >
                    {member.isActive ? "Active" : "Hidden"}
                  </span>
                  {member.isFeatured ? (
                    <span className={styles.miniBadge}>Featured</span>
                  ) : null}
                  <span className={styles.miniBadge}>
                    Order #{member.displayOrder}
                  </span>
                </div>

                <div className={styles.itemActions}>
                  <button
                    type="button"
                    className={styles.smallBtn}
                    onClick={() => startEdit(member)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className={`${styles.smallBtn} ${styles.dangerBtn}`}
                    onClick={() => handleDelete(member)}
                    disabled={deletingId === member.id}
                  >
                    {deletingId === member.id ? "Deleting..." : "Delete"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
