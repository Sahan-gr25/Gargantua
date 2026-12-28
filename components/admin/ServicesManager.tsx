"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Icon from "@/components/Icons";
import type { ServiceIcon } from "@/lib/content";
import {
  SERVICE_ICONS,
  SERVICE_ICON_LABELS,
  type ServiceDTO,
} from "@/lib/service";
import styles from "./TeamManager.module.css";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

interface ServiceFormState {
  title: string;
  description: string;
  icon: ServiceIcon;
  tagsText: string;
  displayOrder: string;
  isActive: boolean;
}

const INITIAL_FORM: ServiceFormState = {
  title: "",
  description: "",
  icon: "web",
  tagsText: "",
  displayOrder: "0",
  isActive: true,
};

function formFromService(service: ServiceDTO): ServiceFormState {
  return {
    title: service.title,
    description: service.description,
    icon: service.icon,
    tagsText: service.tags.join(", "),
    displayOrder: String(service.displayOrder ?? 0),
    isActive: service.isActive,
  };
}

export default function ServicesManager() {
  const [services, setServices] = useState<ServiceDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<ServiceFormState>(INITIAL_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadServices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/services`, {
        credentials: "same-origin",
        cache: "no-store",
      });
      const data = (await res.json()) as {
        ok?: boolean;
        services?: ServiceDTO[];
        error?: string;
      };
      if (res.ok && data.ok && Array.isArray(data.services)) {
        setServices(data.services);
      } else {
        setError(data.error ?? "Failed to load official services.");
      }
    } catch {
      setError("Network error while loading official services.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  function resetForm() {
    setForm({
      ...INITIAL_FORM,
      displayOrder: String(services.length + 1),
    });
    setEditingId(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setSaving(true);

    const payload = {
      title: form.title,
      description: form.description,
      icon: form.icon,
      tags: form.tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      displayOrder: Number(form.displayOrder) || 0,
      isActive: form.isActive,
    };

    try {
      const url = editingId
        ? `${BASE_PATH}/api/admin/services/${editingId}`
        : `${BASE_PATH}/api/admin/services`;
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        service?: ServiceDTO;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setError(data.error ?? "Could not save service.");
        return;
      }

      setSuccess(
        editingId
          ? `Updated "${data.service?.title ?? "service"}".`
          : `Added "${data.service?.title ?? "service"}" to 03 — Official Services.`
      );
      setForm(INITIAL_FORM);
      setEditingId(null);
      await loadServices();
    } catch {
      setError("Network error while saving service.");
    } finally {
      setSaving(false);
    }
  }

  function startEdit(service: ServiceDTO) {
    setError(null);
    setSuccess(null);
    setEditingId(service.id);
    setForm(formFromService(service));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(service: ServiceDTO) {
    const confirmed = window.confirm(
      `Remove "${service.title}" from Official Services? This cannot be undone.`
    );
    if (!confirmed) return;

    setError(null);
    setSuccess(null);
    setDeletingId(service.id);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/services/${service.id}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Failed to delete service.");
        return;
      }
      if (editingId === service.id) {
        setForm(INITIAL_FORM);
        setEditingId(null);
      }
      setSuccess(`Removed "${service.title}".`);
      await loadServices();
    } catch {
      setError("Network error while deleting service.");
    } finally {
      setDeletingId(null);
    }
  }

  async function handleSeedDefaults() {
    setError(null);
    setSuccess(null);
    setSeeding(true);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/services/seed`, {
        method: "POST",
        credentials: "same-origin",
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Failed to import default services.");
        return;
      }
      setSuccess("Default Official Services imported successfully.");
      await loadServices();
    } catch {
      setError("Network error while importing default services.");
    } finally {
      setSeeding(false);
    }
  }

  return (
    <section
      className={styles.section}
      aria-labelledby="services-manager-heading"
    >
      <div className={styles.sectionHeader}>
        <div>
          <h2 id="services-manager-heading" className={styles.sectionTitle}>
            Official Services
          </h2>
          <p className={styles.sectionLead}>
            Add, edit, reorder, or remove the FinTech services displayed on the
            homepage.
          </p>
        </div>
        <span
          className="mono"
          style={{ fontSize: "0.8rem", color: "var(--muted)" }}
        >
          {services.length} total &middot;{" "}
          {services.filter((s) => s.isActive).length} active
        </span>
      </div>

      <div className={styles.panel}>
        <div className={styles.panelHeader}>
          <h3 className={styles.panelTitle}>
            {editingId ? "Edit Official Service" : "Add New Official Service"}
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
          <div className={`${styles.field} ${styles.fullSpan}`}>
            <label htmlFor="svc-title" className={styles.label}>
              Service Title *
            </label>
            <input
              id="svc-title"
              type="text"
              required
              maxLength={140}
              placeholder="Accounting Software Development"
              value={form.title}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, title: e.target.value }))
              }
              className={styles.input}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="svc-icon" className={styles.label}>
              Icon
            </label>
            <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
              <span
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 10,
                  border: "1px solid var(--line-2)",
                  background: "rgba(255,255,255,0.04)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "var(--polished)",
                  flexShrink: 0,
                }}
                aria-hidden="true"
              >
                <Icon name={form.icon} size={20} />
              </span>
              <select
                id="svc-icon"
                value={form.icon}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    icon: e.target.value as ServiceIcon,
                  }))
                }
                className={styles.select}
              >
                {SERVICE_ICONS.map((iconName) => (
                  <option key={iconName} value={iconName}>
                    {SERVICE_ICON_LABELS[iconName]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="svc-order" className={styles.label}>
              Display Order
            </label>
            <input
              id="svc-order"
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
            <div className={styles.labelRow}>
              <label htmlFor="svc-desc" className={styles.label}>
                Description *
              </label>
              <span className={styles.hint}>{form.description.length}/600</span>
            </div>
            <textarea
              id="svc-desc"
              required
              maxLength={600}
              placeholder="Explain what this service delivers for financial teams and businesses..."
              value={form.description}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, description: e.target.value }))
              }
              className={styles.textarea}
            />
          </div>

          <div className={`${styles.field} ${styles.fullSpan}`}>
            <label htmlFor="svc-tags" className={styles.label}>
              Focus Area Tags (comma separated)
            </label>
            <input
              id="svc-tags"
              type="text"
              placeholder="Bookkeeping, General Ledger, Financial Accuracy"
              value={form.tagsText}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, tagsText: e.target.value }))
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
                Active (visible in 03 — Official Services on website)
              </label>
            </div>
          </div>

          <div className={`${styles.actionsRow} ${styles.fullSpan}`}>
            <button
              type="submit"
              className={styles.primaryBtn}
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Update Service"
                  : "Add Service"}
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

      {/* Existing Services List */}
      <div className={styles.panel}>
        <div className={styles.panelHeader}>
          <h3 className={styles.panelTitle}>Current Official Services</h3>
          {!loading && services.length === 0 ? (
            <button
              type="button"
              className={styles.smallBtn}
              onClick={handleSeedDefaults}
              disabled={seeding}
            >
              {seeding ? "Importing..." : "Import Default 10 Services"}
            </button>
          ) : null}
        </div>

        {loading ? (
          <p className={styles.sectionLead}>Loading services...</p>
        ) : services.length === 0 ? (
          <p className={styles.sectionLead}>
            No services added yet. Add one above or click &ldquo;Import
            Default 10 Services&rdquo;.
          </p>
        ) : (
          <div className={styles.memberList}>
            {services.map((service, index) => (
              <article key={service.id} className={styles.memberItem}>
                <div className={styles.memberTop}>
                  <span
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 12,
                      border: "1px solid var(--line-2)",
                      background: "rgba(255,255,255,0.04)",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "var(--polished)",
                      flexShrink: 0,
                    }}
                    aria-hidden="true"
                  >
                    <Icon name={service.icon} size={20} />
                  </span>
                  <div>
                    <div className={styles.memberName}>
                      {String(index + 1).padStart(2, "0")}. {service.title}
                    </div>
                    <div className={styles.memberRole}>
                      {service.description}
                    </div>
                  </div>
                </div>

                <div className={styles.badgeRow}>
                  <span
                    className={`${styles.miniBadge} ${
                      service.isActive ? styles.badgeActive : styles.badgeHidden
                    }`}
                  >
                    {service.isActive ? "Active" : "Hidden"}
                  </span>
                  <span className={styles.miniBadge}>
                    Order #{service.displayOrder}
                  </span>
                  {service.tags.map((tag) => (
                    <span key={tag} className={styles.miniBadge}>
                      {tag}
                    </span>
                  ))}
                </div>

                <div className={styles.itemActions}>
                  <button
                    type="button"
                    className={styles.smallBtn}
                    onClick={() => startEdit(service)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className={`${styles.smallBtn} ${styles.dangerBtn}`}
                    onClick={() => handleDelete(service)}
                    disabled={deletingId === service.id}
                  >
                    {deletingId === service.id ? "Removing..." : "Remove"}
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
