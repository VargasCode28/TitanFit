"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { StoreProduct } from "@/app/types/product";
import { useStorefront } from "./StorefrontContext";
import { formatClp } from "./formatPrice";

const NUTRITION_PRODUCT_IMAGE =
  "https://grownutrition.es/cdn/shop/files/GROWNUTRITION_PROTEINA_CHOCOLATE_SALADO_FRONT.jpg?crop=center&height=1200&v=1778134469&width=1200";

function normalizeProductName(value: string) {
  return value
    .trim()
    .toLocaleLowerCase("es")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export default function ClienteShop() {
  const [catalogError, setCatalogError] = useState("");
  const {
    addToCart,
    cartItems,
    cartNotice,
    isCartReady,
    isCatalogLoaded,
    pendingProductIds,
    productSearch,
    products,
    setCatalogLoaded,
    setProductSearch,
    setProducts,
  } = useStorefront();
  const normalizedSearch = normalizeProductName(productSearch);
  const filteredProducts = products.filter((product) =>
    normalizeProductName(product.name).includes(normalizedSearch),
  );
  const nutritionProduct = products.find(
    (product) =>
      product.imageUrl &&
      /prote|batido|whey|shake/.test(normalizeProductName(product.name)),
  );
  const nutritionImageUrl =
    nutritionProduct?.imageUrl &&
    /\.(?:avif|gif|jpe?g|png|webp)(?:[?#]|$)/i.test(nutritionProduct.imageUrl)
      ? nutritionProduct.imageUrl
      : NUTRITION_PRODUCT_IMAGE;

  function getCartQuantity(productId: string) {
    return (
      cartItems.find((item) => item.product.id === productId)?.quantity ?? 0
    );
  }

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      try {
        const response = await fetch("/api/products", { cache: "no-store" });
        const result = (await response.json()) as {
          error?: string;
          products?: StoreProduct[];
        };

        if (!response.ok) {
          throw new Error(result.error ?? "No se pudieron cargar los productos.");
        }

        if (active) {
          setProducts(result.products ?? []);
          setCatalogError("");
        }
      } catch (error) {
        console.error("Error al cargar el catálogo:", error);
        if (active) {
          setCatalogError(
            error instanceof Error
              ? error.message
              : "No se pudieron cargar los productos.",
          );
        }
      } finally {
        if (active) setCatalogLoaded(true);
      }
    }

    void loadProducts();
    return () => {
      active = false;
    };
  }, [setCatalogLoaded, setProducts]);

  return (
    <main className="tf-shop-home">
      <section
        aria-labelledby="shop-hero-title"
        className="tf-shop-home__hero"
        id="inicio"
      >
        <div className="tf-shop-home__hero-inner">
          <div className="tf-shop-home__copy">
            <p className="tf-shop-home__eyebrow">
              <span aria-hidden="true" />
              BUILT TO DOMINATE
              
            </p>
            <h1 id="shop-hero-title">
              ENTRENA
              <span>PARA</span>
              <strong>DOMINAR.</strong>
            </h1>
            <p className="tf-shop-home__description">
              Cada repetición cuenta. Encuentra tu equipo para entrenar con
              intención.

            </p>
            <a className="tf-shop-home__cta" href="#coleccion">
              Explorar tienda
              <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
                <path
                  d="M4.5 12h14m-6-6 6 6-6 6"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.5"
                />
              </svg>
            </a>
            <p className="tf-shop-home__signature">
              TITANFIT <span /> RENDIMIENTO CON PROPÓSITO
            </p>
          </div>

          <div className="tf-shop-home__visual">
            <div className="tf-shop-home__photo-frame">
              <Image
                alt="Tres personas entrenando juntas en un gimnasio"
                className="tf-shop-home__photo"
                fill
                priority
                sizes="(max-width: 820px) 90vw, 48vw"
                src="/titanfit-training.jpg"
              />
              <span
                aria-hidden="true"
                className="tf-shop-home__photo-glint"
              />
            </div>
            <span aria-hidden="true" className="tf-shop-home__visual-index">
              TF / 01
            </span>
            <span aria-hidden="true" className="tf-shop-home__visual-caption">
              {/* FUERZA · DISCIPLINA · CONSTANCIA */}
            </span>
          </div>
          <a className="tf-shop-home__scroll" href="#coleccion">
            <span aria-hidden="true" className="tf-shop-home__scroll-line" />
            DESLIZA PARA EXPLORAR
          </a>
        </div>
      </section>

      <section
        aria-labelledby="shop-about-title"
        className="tf-shop-home__about"
        id="sobre-titanfit"
      >
        <div className="tf-shop-home__about-inner">
          <div className="tf-shop-home__about-copy">
            <p className="tf-shop-home__eyebrow">
              <span aria-hidden="true" />
              SOBRE TITANFIT
            </p>
            <h2 id="shop-about-title">
              Tu esfuerzo merece estar a la altura.
            </h2>
            <p className="tf-shop-home__about-description">
              Creemos en entrenar con intención. Por eso reunimos equipamiento
              y nutrición para acompañarte en cada sesión, desde la primera
              repetición hasta tu próximo objetivo.
            </p>
            <ul className="tf-shop-home__about-values">
              <li>Selección enfocada en el rendimiento.</li>
              <li>Calidad para acompañar tu constancia.</li>
              <li>Una comunidad que siempre busca superarse.</li>
            </ul>
            <a className="tf-shop-home__cta" href="#coleccion">
              Descubre la colección
              <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
                <path
                  d="M4.5 12h14m-6-6 6 6-6 6"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.5"
                />
              </svg>
            </a>
          </div>

          <div className="tf-shop-home__about-visual">
            <div className="tf-shop-home__about-image">
              <Image
                alt={
                  nutritionProduct
                    ? `Proteína para preparar batidos: ${nutritionProduct.name}`
                    : "Proteína de chocolate para preparar batidos"
                }
                className="tf-shop-home__about-photo"
                fill
                sizes="(max-width: 820px) 90vw, 42vw"
                src={nutritionImageUrl}
                unoptimized
              />
              <span className="tf-shop-home__about-index">
                TITANFIT / NUTRICIÓN
              </span>
            </div>
            <p>
              {nutritionProduct?.name ?? "Rendimiento con propósito"}
              <span>El siguiente nivel se construye hoy.</span>
            </p>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="shop-collection-title"
        className="tf-shop-home__collection"
        id="coleccion"
      >
        <header className="tf-shop-home__collection-heading">
          <p className="tf-shop-home__eyebrow">
            <span aria-hidden="true" />
            LA TIENDA TITANFIT
          </p>
          <h2 id="shop-collection-title">Tu próximo nivel empieza aquí.</h2>
          <p>Equipo seleccionado para entrenar con intención.</p>
        </header>

        <div className="tf-shop-home__catalog-tools">
          <label htmlFor="shop-catalog-search">Buscar por nombre</label>
          <input
            id="shop-catalog-search"
            onChange={(event) => setProductSearch(event.target.value)}
            placeholder="Ej. mancuernas"
            type="search"
            value={productSearch}
          />
          {productSearch && (
            <button onClick={() => setProductSearch("")} type="button">
              Limpiar búsqueda
            </button>
          )}
        </div>

        {cartNotice && (
          <p className="tf-shop-home__cart-notice" role="alert">
            {cartNotice}
          </p>
        )}

        {!isCatalogLoaded ? (
          <p className="tf-shop-home__catalog-status" role="status">
            Cargando productos...
          </p>
        ) : catalogError ? (
          <p className="tf-shop-home__catalog-status" role="alert">
            {catalogError}
          </p>
        ) : products.length > 0 && filteredProducts.length > 0 ? (
          <div className="tf-shop-home__products">
            {filteredProducts.map((product) => {
              const quantityInCart = getCartQuantity(product.id);
              const isUnavailable = product.stock === 0;
              const reachedStockLimit = quantityInCart >= product.stock;

              return (
                <article className="tf-shop-home__product" key={product.id}>
                  <div className="tf-shop-home__product-image">
                    {product.imageUrl ? (
                      <Image
                        alt={product.name}
                        fill
                        sizes="(max-width: 520px) 90vw, (max-width: 820px) 44vw, 28vw"
                        src={product.imageUrl}
                        unoptimized
                      />
                    ) : (
                      <svg
                        aria-hidden="true"
                        className="tf-shop-home__product-placeholder"
                        fill="none"
                        viewBox="0 0 48 48"
                      >
                        <path
                          d="M10 17h28l-2.5 22h-23L10 17Z"
                          stroke="currentColor"
                          strokeWidth="1.4"
                        />
                        <path
                          d="M18 18v-4a6 6 0 0 1 12 0v4"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeWidth="1.4"
                        />
                      </svg>
                    )}
                  </div>
                  <div className="tf-shop-home__product-content">
                    <h3>{product.name}</h3>
                    <p className="tf-shop-home__product-description">
                      {product.description || "Entrena con TitanFit."}
                    </p>
                    <div className="tf-shop-home__product-footer">
                      <p className="tf-shop-home__product-price">
                        {formatClp(product.priceClp)}
                      </p>
                      <p
                        className={`tf-shop-home__product-stock${product.stock === 0 ? " tf-shop-home__product-stock--empty" : ""}`}
                        role="status"
                      >
                        {product.stock - quantityInCart > 0
                          ? `${product.stock - quantityInCart} disponibles`
                          : "Sin stock disponible"}
                      </p>
                    </div>
                    <button
                      className="tf-shop-home__add-to-cart"
                      disabled={
                        !isCartReady ||
                        pendingProductIds.includes(product.id) ||
                        isUnavailable ||
                        reachedStockLimit
                      }
                      onClick={() => addToCart(product)}
                      type="button"
                    >
                      {!isCartReady ||
                      pendingProductIds.includes(product.id)
                        ? "Actualizando..."
                        : isUnavailable
                          ? "No queda stock"
                          : reachedStockLimit
                            ? "Máximo en carrito"
                            : quantityInCart > 0
                              ? "Agregar otro"
                              : "Agregar al carrito"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : products.length > 0 ? (
          <div className="tf-shop-home__empty">
            <h3>No encontramos productos con ese nombre.</h3>
            <p>Prueba con otro término o limpia la búsqueda.</p>
          </div>
        ) : (
          <div className="tf-shop-home__empty">
            <span aria-hidden="true" className="tf-shop-home__empty-mark">
              <svg fill="none" viewBox="0 0 48 48">
                <path
                  d="M10 17h28l-2.5 22h-23L10 17Z"
                  stroke="currentColor"
                  strokeWidth="1.4"
                />
                <path
                  d="M18 18v-4a6 6 0 0 1 12 0v4"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="1.4"
                />
                <path
                  d="M18 25v8m12-8v8"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="1.4"
                />
              </svg>
            </span>
            <h3>La colección viene en camino.</h3>
            <p>Los productos aparecerán aquí cuando estén disponibles.</p>
          </div>
        )}
      </section>

      <footer className="tf-shop-home__footer">
        <div className="tf-shop-home__footer-inner">
          <div className="tf-shop-home__footer-brand">
            <a className="tf-shop-home__footer-logo" href="#inicio">
              TITANFIT
            </a>
            <p>Rendimiento con propósito.<br />Diseñado para superar tus límites.</p>
          </div>
          <div className="tf-shop-home__footer-links">
            <p className="tf-shop-home__footer-heading">Explorar</p>
            <nav aria-label="Navegación del pie de página">
              <a href="#inicio">Inicio</a>
              <a href="#coleccion">La tienda</a>
              <a href="#sobre-titanfit">Sobre nosotros</a>
              <a href="/politicas-de-privacidad">Política de privacidad</a>
            </nav>
          </div>
          <div className="tf-shop-home__footer-values">
            <p className="tf-shop-home__footer-heading">TitanFit</p>
            <p>Equipamiento seleccionado para entrenar con intención.</p>
          </div>
          <div className="tf-shop-home__footer-bottom">
            <span>Entrena para dominar.</span>
            <span>© 2026 TitanFit</span>
          </div>
        </div>
      </footer>
    </main>
  );
}
