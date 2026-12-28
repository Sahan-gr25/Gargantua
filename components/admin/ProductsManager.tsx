"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  deriveEmblemCode,
  slugifyProductName,
  type ProductDTO,
} from "@/lib/product";
import styles from "./TeamManager.module.css";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

interface ProductFormState {
  name: string;
  slug: string;
  eyebrow: string;
  headlineTop: string;
  headlineAccent: string;
  description: string;
  objective: string;
  focusTagsText: string;
  emblemCode: string;
  emblemLabel: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  displayOrder: string;
  isActive: boolean;
  isFeatured: boolean;
}

const INITIAL_FORM: ProductFormState = {
  name: "",
  slug: "",
  eyebrow: "Our Product",
  headlineTop: "",
  headlineAccent: "",
  description: "",
  objective: "",
  focusTagsText: "",
  emblemCode: "",
  emblemLabel: "FINTECH ECOSYSTEM",
  primaryCtaLabel: "",
  primaryCtaHref: "#contact",
  secondaryCtaLabel: "",
  secondaryCtaHref: "#contact",
  displayOrder: "0",
  isActive: true,
  isFeatured: false,
};

function formFromProduct(product: ProductDTO): ProductFormState {
  return {
    name: product.name,
    slug: product.slug,
    eyebrow: product.eyebrow,
    headlineTop: product.headlineTop,
    headlineAccent: product.headlineAccent,
    description: product.description,
    objective: product.objective,
    focusTagsText: product.focusTags.join(", "),
    emblemCode: product.emblemCode,
    emblemLabel: product.emblemLabel,
    primaryCtaLabel: product.primaryCtaLabel,
    primaryCtaHref: product.primaryCtaHref,
    secondaryCtaLabel: product.secondaryCtaLabel,
    secondaryCtaHref: product.secondaryCtaHref,
    displayOrder: String(product.displayOrder ?? 0),
    isActive: product.isActive,
    isFeatured: product.isFeatured,
  };
}

export default function ProductsManager() {
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<ProductFormState>(INITIAL_FORM);
  const [slugTouched, setSlugTouched] = useState(false);
  const [emblemTouched, setEmblemTouched] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/products`, {
        credentials: "same-origin",
        cache: "no-store",
      });
      const data = (await res.json()) as {
        ok?: boolean;
        products?: ProductDTO[];
        error?: string;
      };
      if (res.ok && data.ok && Array.isArray(data.products)) {
        setProducts(data.products);
      } else {
        setError(data.error ?? "Unable to load products.");
      }
    } catch {
      setError("Network error while loading products.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  function resetForm() {
    setForm({
      ...INITIAL_FORM,
      displayOrder: String(products.length + 1),
    });
    setEditingId(null);
    setSlugTouched(false);
    setEmblemTouched(false);
  }

  function handleNameChange(value: string) {
    setForm((prev) => ({
      ...prev,
      name: value,
      slug: slugTouched ? prev.slug : slugifyProductName(value),
      emblemCode: emblemTouched ? prev.emblemCode : deriveEmblemCode(value),
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setSaving(true);

    const payload = {
      name: form.name,
      slug: form.slug || slugifyProductName(form.name),
      eyebrow: form.eyebrow || "Our Product",
      headlineTop: form.headlineTop,
      headlineAccent: form.headlineAccent,
      description: form.description,
      objective: form.objective,
      focusTags: form.focusTagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      emblemCode: form.emblemCode || deriveEmblemCode(form.name),
      emblemLabel: form.emblemLabel || "FINTECH ECOSYSTEM",
      primaryCtaLabel: form.primaryCtaLabel,
      primaryCtaHref: form.primaryCtaHref || "#contact",
      secondaryCtaLabel: form.secondaryCtaLabel,
      secondaryCtaHref: form.secondaryCtaHref || "#contact",
      displayOrder: Number(form.displayOrder) || 0,
      isActive: form.isActive,
      isFeatured: form.isFeatured,
    };

    try {
      const url = editingId
        ? `${BASE_PATH}/api/admin/products/${editingId}`
        : `${BASE_PATH}/api/admin/products`;
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        product?: ProductDTO;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setError(data.error ?? "Unable to save product.");
        return;
      }

      setSuccess(
        editingId
          ? `Updated "${data.product?.name ?? "product"}".`
          : `Added "${data.product?.name ?? "product"}" to the website.`
      );
      setForm(INITIAL_FORM);
      setEditingId(null);
      setSlugTouched(false);
      setEmblemTouched(false);
      await loadProducts();
    } catch {
      setError("Network error while saving product.");
    } finally {
      setSaving(false);
    }
  }

  function startEdit(product: ProductDTO) {
    setError(null);
    setSuccess(null);
    setEditingId(product.id);
    setSlugTouched(true);
    setEmblemTouched(true);
    setForm(formFromProduct(product));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(product: ProductDTO) {
    const confirmed = window.confirm(
      `Remove "${product.name}" from products? This cannot be undone.`
    );
    if (!confirmed) return;

    setError(null);
    setSuccess(null);
    setDeletingId(product.id);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/products/${product.id}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Unable to delete product.");
        return;
      }
      if (editingId === product.id) {
        setForm(INITIAL_FORM);
        setEditingId(null);
        setSlugTouched(false);
        setEmblemTouched(false);
      }
      setSuccess(`Removed "${product.name}".`);
      await loadProducts();
    } catch {
      setError("Network error while deleting product.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section
      className={styles.section}
      aria-labelledby="products-manager-heading"
    >
      <div className={styles.sectionHeader}>
        <div>
          <h2 id="products-manager-heading" className={styles.sectionTitle}>
            Products
          </h2>
          <p className={styles.sectionLead}>
            Add, edit, reorder, or delete products showcased on the website.
          </p>
        </div>
        <span
          className="mono"
          style={{ fontSize: "0.8rem", color: "var(--muted)" }}
        >
          {products.length} total &middot;{" "}
          {products.filter((p) => p.isActive).length} active
        </span>
      </div>

      <div className={styles.panel}>
        <div className={styles.panelHeader}>
          <h3 className={styles.panelTitle}>
            {editingId ? "Edit Product" : "Add New Product"}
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
          <div className={styles.field}>
            <label htmlFor="prod-name" className={styles.label}>
              Product Name *
            </label>
            <input
              id="prod-name"
              type="text"
              required
              placeholder="BOOKKEEPER"
              value={form.name}
              onChange={(e) => handleNameChange(e.target.value)}
              className={styles.input}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="prod-slug" className={styles.label}>
              Slug *
            </label>
            <input
              id="prod-slug"
              type="text"
              required
              placeholder="bookkeeper"
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true);
                setForm((prev) => ({ ...prev, slug: e.target.value }));
              }}
              className={styles.input}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="prod-eyebrow" className={styles.label}>
              Eyebrow Label
            </label>
            <input
              id="prod-eyebrow"
              type="text"
              placeholder="Our Flagship Product"
              value={form.eyebrow}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, eyebrow: e.target.value }))
              }
              className={styles.input}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="prod-order" className={styles.label}>
              Display Order
            </label>
            <input
              id="prod-order"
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

          <div className={styles.field}>
            <label htmlFor="prod-headline-top" className={styles.label}>
              Headline Top *
            </label>
            <input
              id="prod-headline-top"
              type="text"
              required
              placeholder="Modernizing Accounting."
              value={form.headlineTop}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, headlineTop: e.target.value }))
              }
              className={styles.input}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="prod-headline-accent" className={styles.label}>
              Headline Accent (gradient line)
            </label>
            <input
              id="prod-headline-accent"
              type="text"
              placeholder="Empowering Financial Professionals."
              value={form.headlineAccent}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, headlineAccent: e.target.value }))
              }
              className={styles.input}
            />
          </div>

          <div className={`${styles.field} ${styles.fullSpan}`}>
            <div className={styles.labelRow}>
              <label htmlFor="prod-desc" className={styles.label}>
                Description *
              </label>
              <span className={styles.hint}>{form.description.length}/1000</span>
            </div>
            <textarea
              id="prod-desc"
              required
              maxLength={1000}
              placeholder="Describe the product and how it serves businesses and financial professionals..."
              value={form.description}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, description: e.target.value }))
              }
              className={styles.textarea}
            />
          </div>

          <div className={`${styles.field} ${styles.fullSpan}`}>
            <div className={styles.labelRow}>
              <label htmlFor="prod-obj" className={styles.label}>
                Objective / Secondary Note
              </label>
              <span className={styles.hint}>{form.objective.length}/1000</span>
            </div>
            <textarea
              id="prod-obj"
              maxLength={1000}
              placeholder="Long-term product vision or ecosystem summary..."
              value={form.objective}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, objective: e.target.value }))
              }
              className={styles.textarea}
            />
          </div>

          <div className={`${styles.field} ${styles.fullSpan}`}>
            <label htmlFor="prod-tags" className={styles.label}>
              Focus Tags (comma separated)
            </label>
            <input
              id="prod-tags"
              type="text"
              placeholder="Accounting Software, Financial Management, Cloud-Ready Architecture"
              value={form.focusTagsText}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, focusTagsText: e.target.value }))
              }
              className={styles.input}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="prod-code" className={styles.label}>
              Emblem Code (2–4 chars)
            </label>
            <input
              id="prod-code"
              type="text"
              maxLength={4}
              placeholder="BK"
              value={form.emblemCode}
              onChange={(e) => {
                setEmblemTouched(true);
                setForm((prev) => ({
                  ...prev,
                  emblemCode: e.target.value.toUpperCase(),
                }));
              }}
              className={styles.input}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="prod-elabel" className={styles.label}>
              Emblem Label
            </label>
            <input
              id="prod-elabel"
              type="text"
              placeholder="FLAGSHIP FINTECH ECOSYSTEM"
              value={form.emblemLabel}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  emblemLabel: e.target.value.toUpperCase(),
                }))
              }
              className={styles.input}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="prod-cta1-label" className={styles.label}>
              Primary Button Text
            </label>
            <input
              id="prod-cta1-label"
              type="text"
              placeholder="Discover BOOKKEEPER"
              value={form.primaryCtaLabel}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  primaryCtaLabel: e.target.value,
                }))
              }
              className={styles.input}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="prod-cta2-label" className={styles.label}>
              Secondary Button Text
            </label>
            <input
              id="prod-cta2-label"
              type="text"
              placeholder="Contact Us About BOOKKEEPER"
              value={form.secondaryCtaLabel}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  secondaryCtaLabel: e.target.value,
                }))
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
                Featured product (shown first)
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
                  ? "Update Product"
                  : "Add Product"}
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

      {/* Existing Products List */}
      <div className={styles.panel}>
        <div className={styles.panelHeader}>
          <h3 className={styles.panelTitle}>Current Products</h3>
        </div>

        {loading ? (
          <p className={styles.sectionLead}>Loading products...</p>
        ) : products.length === 0 ? (
          <p className={styles.sectionLead}>
            No products added yet. Use the form above to add a product.
          </p>
        ) : (
          <div className={styles.memberList}>
            {products.map((product) => (
              <article key={product.id} className={styles.memberItem}>
                <div className={styles.memberTop}>
                  <span
                    className="mono"
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 12,
                      border: "1px solid var(--line-2)",
                      background: "rgba(255,255,255,0.05)",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "var(--polished)",
                      fontWeight: 600,
                      fontSize: "0.95rem",
                      flexShrink: 0,
                    }}
                  >
                    {product.emblemCode}
                  </span>
                  <div>
                    <div className={styles.memberName}>{product.name}</div>
                    <div className={styles.memberRole}>
                      {product.headlineTop} {product.headlineAccent}
                    </div>
                  </div>
                </div>

                <div className={styles.badgeRow}>
                  <span className={styles.miniBadge}>{product.eyebrow}</span>
                  <span
                    className={`${styles.miniBadge} ${
                      product.isActive ? styles.badgeActive : styles.badgeHidden
                    }`}
                  >
                    {product.isActive ? "Active" : "Hidden"}
                  </span>
                  {product.isFeatured ? (
                    <span className={styles.miniBadge}>Featured</span>
                  ) : null}
                  <span className={styles.miniBadge}>
                    Order #{product.displayOrder}
                  </span>
                </div>

                <div className={styles.itemActions}>
                  <button
                    type="button"
                    className={styles.smallBtn}
                    onClick={() => startEdit(product)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className={`${styles.smallBtn} ${styles.dangerBtn}`}
                    onClick={() => handleDelete(product)}
                    disabled={deletingId === product.id}
                  >
                    {deletingId === product.id ? "Removing..." : "Delete"}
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
