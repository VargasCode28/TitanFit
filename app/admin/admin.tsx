
"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { AdminProduct } from "@/app/types/product";
import { formatClp } from "@/app/shop/formatPrice";

export default function Admin() {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [priceClp, setPriceClp] = useState("");
  const [costClp, setCostClp] = useState("0");
  const [stock, setStock] = useState("0");
  const [imageUrl, setImageUrl] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      try {
        const response = await fetch("/api/admin/products", { cache: "no-store" });
        const result = (await response.json()) as {
          error?: string;
          products?: AdminProduct[];
        };

        if (!response.ok) {
          throw new Error(result.error ?? "No se pudieron cargar los productos.");
        }

        if (active) {
          setProducts(result.products ?? []);
          setLoadError("");
        }
      } catch (error) {
        console.error("Error al cargar productos de administración:", error);
        if (active) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "No se pudieron cargar los productos.",
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadProducts();
    return () => {
      active = false;
    };
  }, []);

  async function createProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    setIsSaving(true);

    try {
      const response = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          priceClp: Number(priceClp),
          costClp: Number(costClp),
          stock: Number(stock),
          imageUrl,
        }),
      });
      const result = (await response.json()) as {
        error?: string;
        product?: AdminProduct;
      };

      if (!response.ok) {
        setNotice(result.error ?? "No se pudo guardar el producto.");
        return;
      }

      const product = result.product;
      if (!product) {
        throw new Error("La respuesta no incluyó el producto guardado.");
      }

      setProducts((current) => [product, ...current]);
      setName("");
      setDescription("");
      setPriceClp("");
      setCostClp("0");
      setStock("0");
      setImageUrl("");
      setNotice("Producto publicado en la tienda.");
    } catch (error) {
      console.error("Error al crear el producto:", error);
      setNotice("No se pudo conectar con el servidor.");
    } finally {
      setIsSaving(false);
    }
  }

  const totalStock = products.reduce((total, product) => total + product.stock, 0);

  return (
    <main className="tf-admin">
      <header className="tf-admin__page-heading">
        <div>
          <p className="tf-admin__eyebrow">RESUMEN / TIENDA</p>
          <h1>Panel de control</h1>
        </div>
      </header>

      <section aria-label="Resumen de la tienda" className="tf-admin__metrics">
        <article className="tf-admin__metric tf-admin__metric--wide">
          <p>Ingresos brutos</p>
          <strong>—</strong>
          <span>
            Se mostrarán cuando se habiliten pagos reales. Los pedidos de
            prueba no cuentan como ingresos.
          </span>
        </article>
        <article className="tf-admin__metric">
          <p>Productos publicados</p>
          <strong>{products.length}</strong>
          <span>Visibles en el catálogo de clientes.</span>
        </article>
        <article className="tf-admin__metric">
          <p>Unidades en stock</p>
          <strong>{totalStock}</strong>
          <span>Suma del stock de los productos publicados.</span>
        </article>
      </section>

      <section aria-labelledby="admin-add-product-title" className="tf-admin__section">
        <div className="tf-admin__section-heading">
          <div>
            <p className="tf-admin__eyebrow">CATÁLOGO / NUEVO ARTÍCULO</p>
            <h2 id="admin-add-product-title">Agregar producto</h2>
          </div>
        </div>

        <form className="tf-admin__form" onSubmit={createProduct}>
          <label>
            Nombre
            <input
              maxLength={120}
              onChange={(event) => setName(event.target.value)}
              required
              value={name}
            />
          </label>
          <label className="tf-admin__form-wide">
            Descripción
            <textarea
              maxLength={2000}
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
              value={description}
            />
          </label>
          <label>
            Precio (CLP)
            <input
              min="1"
              onChange={(event) => setPriceClp(event.target.value)}
              required
              step="1"
              type="number"
              value={priceClp}
            />
          </label>
          <label>
            Costo (CLP)
            <input
              min="0"
              onChange={(event) => setCostClp(event.target.value)}
              required
              step="1"
              type="number"
              value={costClp}
            />
          </label>
          <label>
            Stock
            <input
              min="0"
              onChange={(event) => setStock(event.target.value)}
              required
              step="1"
              type="number"
              value={stock}
            />
          </label>
          <label className="tf-admin__form-wide">
            URL de imagen (opcional)
            <input
              maxLength={2048}
              onChange={(event) => setImageUrl(event.target.value)}
              placeholder="https://..."
              type="url"
              value={imageUrl}
            />
          </label>
          <div className="tf-admin__form-footer">
            <p aria-live="polite" role="status">
              {notice}
            </p>
            <button disabled={isSaving} type="submit">
              {isSaving ? "Publicando..." : "Publicar producto"}
            </button>
          </div>
        </form>
      </section>

      <section aria-labelledby="admin-products-title" className="tf-admin__section">
        <div className="tf-admin__section-heading">
          <div>
            <p className="tf-admin__eyebrow">INVENTARIO / TIENDA</p>
            <h2 id="admin-products-title">Productos</h2>
          </div>
        </div>

        {loadError ? (
          <p className="tf-admin__feedback" role="alert">{loadError}</p>
        ) : isLoading ? (
          <p className="tf-admin__feedback" role="status">Cargando productos...</p>
        ) : products.length === 0 ? (
          <p className="tf-admin__feedback">Todavía no hay productos publicados.</p>
        ) : (
          <div className="tf-admin__product-list">
            {products.map((product) => (
              <article className="tf-admin__product" key={product.id}>
                <div className="tf-admin__product-main">
                  <h3>{product.name}</h3>
                  <p>{product.description || "Sin descripción."}</p>
                </div>
                <div className="tf-admin__product-data">
                  <span>Precio<strong>{formatClp(product.priceClp)}</strong></span>
                  <span>Costo<strong>{formatClp(product.costClp)}</strong></span>
                  <span>Stock<strong>{product.stock}</strong></span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}