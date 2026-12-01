"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useSimulatedCheckout } from "@/hooks/useSimulatedCheckout";
import { useStorefront } from "@/app/shop/StorefrontContext";
import { formatClp } from "@/app/shop/formatPrice";

function normalizeSearch(value: string) {
  return value
    .trim()
    .toLocaleLowerCase("es")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}


type ShopNavbarProps = {
  onFilterClick?: () => void;
  userEmail?: string | null;
};

export default function ShopNavbar({ onFilterClick, userEmail = null }: ShopNavbarProps) {
  const {
    cartItems,
    cartNotice,
    isCatalogLoaded,
    isCartReady,
    pendingProductIds,
    products,
    productSearch,
    removeFromCart,
    setCartQuantity,
    setProductSearch,
  } = useStorefront();
  const cartDialogRef = useRef<HTMLDialogElement>(null);
  const searchDialogRef = useRef<HTMLDialogElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const profileTriggerRef = useRef<HTMLButtonElement>(null);
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchStatus, setSearchStatus] = useState("");
  const [profileEmail, setProfileEmail] = useState(userEmail ?? "");
  const [emailDraft, setEmailDraft] = useState(userEmail ?? "");
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [profileStatus, setProfileStatus] = useState("");
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isEditingEmail, setIsEditingEmail] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isSavingEmail, setIsSavingEmail] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const {
    mode,
    paymentMethod,
    isProcessing,
    error: checkoutError,
    result: checkoutResult,
    selectMode,
    selectPaymentMethod,
    reset: resetCheckout,
    confirm: confirmSimulatedPayment,
  } = useSimulatedCheckout();
  const cartQuantity = cartItems.reduce(
    (total, item) => total + item.quantity,
    0,
  );
  const normalizedSearch = normalizeSearch(searchQuery);
  const searchResults = normalizedSearch
    ? products.filter((product) =>
        normalizeSearch(product.name).includes(normalizedSearch),
      )
    : [];

  useEffect(() => {
    if (!isProfileOpen) return;

    function closeOnOutsideClick(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !profileMenuRef.current?.contains(event.target)
      ) {
        setIsProfileOpen(false);
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsProfileOpen(false);
        profileTriggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isProfileOpen]);

  function openCart() {
    const dialog = cartDialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }

  function openSearch() {
    if (onFilterClick) {
      onFilterClick();
      return;
    }

    const dialog = searchDialogRef.current;
    if (dialog && !dialog.open) {
      setSearchQuery(productSearch);
      setSearchStatus("");
      dialog.showModal();
      window.requestAnimationFrame(() => searchInputRef.current?.focus());
    }
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!searchQuery.trim()) {
      setSearchStatus("Escribe el nombre de un producto para buscar.");
      return;
    }

    setProductSearch(searchQuery.trim());
    closeSearchAndShowCatalog();
  }

  function closeSearchAndShowCatalog() {
    searchDialogRef.current?.close();
    window.requestAnimationFrame(() =>
      document
        .getElementById("coleccion")
        ?.scrollIntoView({ behavior: "smooth" }),
    );
  }

  function selectSearchResult(productName: string) {
    setSearchQuery(productName);
    setProductSearch(productName);
    closeSearchAndShowCatalog();
  }

  async function logout() {
    setProfileStatus("");
    setIsLoggingOut(true);

    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) {
        throw new Error("No se pudo cerrar la sesión.");
      }
      setIsProfileOpen(false);
      router.replace("/");
      router.refresh();
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
      setProfileStatus("No se pudo cerrar la sesión.");
    } finally {
      setIsLoggingOut(false);
    }
  }

  function toggleProfile() {
    setProfileStatus("");
    setEmailDraft(profileEmail);
    setDeleteConfirmation("");
    setIsEditingEmail(false);
    setIsConfirmingDelete(false);
    setIsProfileOpen((open) => !open);
  }

  async function saveEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileStatus("");
    setIsSavingEmail(true);

    try {
      const response = await fetch("/api/auth/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailDraft }),
      });
      const result = (await response.json()) as {
        error?: string;
        user?: { email: string };
      };

      if (!response.ok) {
        setProfileStatus(result.error ?? "No se pudo actualizar el correo.");
        return;
      }

      if (!result.user?.email) {
        throw new Error("La respuesta no incluyó el correo actualizado.");
      }

      setProfileEmail(result.user.email);
      setEmailDraft(result.user.email);
      setIsEditingEmail(false);
      setProfileStatus("Correo actualizado correctamente.");
      router.refresh();
    } catch (error) {
      console.error("Error al actualizar el correo:", error);
      setProfileStatus("No se pudo conectar con el servidor.");
    } finally {
      setIsSavingEmail(false);
    }
  }

  async function deleteAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (deleteConfirmation !== "ELIMINAR") return;

    setProfileStatus("");
    setIsDeletingAccount(true);

    try {
      const response = await fetch("/api/auth/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: deleteConfirmation }),
      });
      const result = (await response.json()) as { error?: string };

      if (!response.ok) {
        setProfileStatus(result.error ?? "No se pudo eliminar la cuenta.");
        return;
      }

      setIsProfileOpen(false);
      router.replace("/");
      router.refresh();
    } catch (error) {
      console.error("Error al eliminar la cuenta:", error);
      setProfileStatus("No se pudo conectar con el servidor.");
    } finally {
      setIsDeletingAccount(false);
    }
  }

  return (
    <>
      <nav
        aria-label="Navegación principal de la tienda"
        className="tf-shop-navbar"
      >
        <div className="tf-shop-navbar__inner">
          <Link
            aria-label="TitanFit, ir al inicio"
            className="tf-shop-navbar__brand"
            href="/"
          >
            <Image
              alt="TitanFit, Built to Dominate"
              height={100}
              priority
              src="/titanfit-logo.png"
              width={147}
            />
          </Link>

          <div className="tf-shop-navbar__actions">
            <button
              aria-label="Filtrar productos"
              className="tf-shop-navbar__action"
              onClick={openSearch}
              aria-controls="shop-search-dialog"
              aria-haspopup="dialog"
              type="button"
            >
              <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
                <path
                  d="m16 16 4.5 4.5"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="1.6"
                />
                <circle
                  cx="10.5"
                  cy="10.5"
                  r="6.5"
                  stroke="currentColor"
                  strokeWidth="1.6"
                />
              </svg>
              <span>Filtrar</span>
            </button>
            {userEmail ? (
              <div className="tf-shop-profile" ref={profileMenuRef}>
                <button
                  aria-label={`Perfil de ${profileEmail}`}
                  aria-controls="shop-profile-menu"
                  aria-expanded={isProfileOpen}
                  aria-haspopup="dialog"
                  className="tf-shop-profile__trigger"
                  onClick={toggleProfile}
                  ref={profileTriggerRef}
                  type="button"
                >
                  <span aria-hidden="true" className="tf-shop-profile__avatar">
                    {profileEmail.charAt(0).toUpperCase()}
                  </span>
                  <span className="tf-shop-profile__email">{profileEmail}</span>
                  <svg aria-hidden="true" fill="none" viewBox="0 0 16 16">
                    <path
                      d="m4 6 4 4 4-4"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="1.4"
                    />
                  </svg>
                </button>
                {isProfileOpen && (
                  <section
                    aria-labelledby="shop-profile-title"
                    className="tf-shop-profile__menu"
                    id="shop-profile-menu"
                    role="dialog"
                  >
                    <header className="tf-shop-profile__header">
                      <div>
                        <p className="tf-shop-profile__eyebrow">TU CUENTA</p>
                        <h2 id="shop-profile-title">Mi perfil</h2>
                      </div>
                      <button
                        aria-label="Cerrar perfil"
                        className="tf-shop-profile__close"
                        onClick={() => setIsProfileOpen(false)}
                        type="button"
                      >
                        ×
                      </button>
                    </header>

                    <div className="tf-shop-profile__email-card">
                      <span>Correo electrónico</span>
                      <strong>{profileEmail}</strong>
                    </div>

                    {isEditingEmail ? (
                      <form className="tf-shop-profile__form" onSubmit={saveEmail}>
                        <label htmlFor="shop-profile-email">Nuevo correo</label>
                        <input
                          autoComplete="email"
                          id="shop-profile-email"
                          maxLength={254}
                          onChange={(event) => setEmailDraft(event.target.value)}
                          required
                          type="email"
                          value={emailDraft}
                        />
                        <div className="tf-shop-profile__form-actions">
                          <button
                            className="tf-shop-profile__secondary"
                            onClick={() => {
                              setIsEditingEmail(false);
                              setEmailDraft(profileEmail);
                              setProfileStatus("");
                            }}
                            type="button"
                          >
                            Cancelar
                          </button>
                          <button
                            className="tf-shop-profile__primary"
                            disabled={isSavingEmail}
                            type="submit"
                          >
                            {isSavingEmail ? "Guardando..." : "Guardar correo"}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        className="tf-shop-profile__action"
                        onClick={() => {
                          setEmailDraft(profileEmail);
                          setIsEditingEmail(true);
                          setIsConfirmingDelete(false);
                          setProfileStatus("");
                        }}
                        type="button"
                      >
                        Modificar correo
                      </button>
                    )}

                    {isConfirmingDelete ? (
                      <form
                        className="tf-shop-profile__delete-form"
                        onSubmit={deleteAccount}
                      >
                        <p>
                          Esta acción es permanente. Escribe <strong>ELIMINAR</strong>{" "}
                          para confirmar.
                        </p>
                        <label htmlFor="shop-profile-delete-confirmation">
                          Confirmación
                        </label>
                        <input
                          autoComplete="off"
                          id="shop-profile-delete-confirmation"
                          onChange={(event) =>
                            setDeleteConfirmation(event.target.value)
                          }
                          value={deleteConfirmation}
                        />
                        <div className="tf-shop-profile__form-actions">
                          <button
                            className="tf-shop-profile__secondary"
                            onClick={() => {
                              setIsConfirmingDelete(false);
                              setDeleteConfirmation("");
                              setProfileStatus("");
                            }}
                            type="button"
                          >
                            Cancelar
                          </button>
                          <button
                            className="tf-shop-profile__danger"
                            disabled={
                              isDeletingAccount || deleteConfirmation !== "ELIMINAR"
                            }
                            type="submit"
                          >
                            {isDeletingAccount ? "Eliminando..." : "Eliminar cuenta"}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        className="tf-shop-profile__action tf-shop-profile__action--danger"
                        onClick={() => {
                          setIsConfirmingDelete(true);
                          setIsEditingEmail(false);
                          setDeleteConfirmation("");
                          setProfileStatus("");
                        }}
                        type="button"
                      >
                        Eliminar cuenta
                      </button>
                    )}

                    {profileStatus && (
                      <p
                        aria-live="polite"
                        className="tf-shop-profile__status"
                        role="status"
                      >
                        {profileStatus}
                      </p>
                    )}

                    <button
                      className="tf-shop-profile__logout"
                      disabled={isLoggingOut}
                      onClick={logout}
                      type="button"
                    >
                      {isLoggingOut ? "Cerrando sesión..." : "Cerrar sesión"}
                    </button>
                  </section>
                )}
              </div>
            ) : (
              <Link className="tf-shop-navbar__login" href="/auth/login">
                Iniciar sesión
              </Link>
            )}
            <button
              aria-controls="shop-cart-dialog"
              aria-haspopup="dialog"
              className="tf-shop-navbar__cart-button"
              onClick={openCart}
              type="button"
            >
              <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
                <path
                  d="M3.5 4.5h2l2.2 10.1a1.8 1.8 0 0 0 1.8 1.4h7.8a1.8 1.8 0 0 0 1.7-1.3L21 8H6"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.5"
                />
                <circle cx="10" cy="19.5" r="1" fill="currentColor" />
                <circle cx="17.5" cy="19.5" r="1" fill="currentColor" />
              </svg>
              <span>Carrito</span>
              {cartItems.length > 0 && (
                <span
                  aria-label={`${cartQuantity} unidades en el carrito`}
                  className="tf-shop-navbar__cart-count"
                >
                  {cartQuantity}
                </span>
              )}
            </button>
          </div>
        </div>
      </nav>

      <dialog
        aria-labelledby="cart-dialog-title"
        className="tf-shop-cart"
        id="shop-cart-dialog"
        onClose={resetCheckout}
        ref={cartDialogRef}
      >
        <div className="tf-shop-cart__content">
          <header className="tf-shop-cart__header">
            <div>
              <p className="tf-shop-cart__eyebrow">TITANFIT / TU SELECCIÓN</p>
              <h2 id="cart-dialog-title">Tu carrito</h2>
            </div>
            <form method="dialog">
              <button
                aria-label="Cerrar carrito"
                className="tf-shop-cart__close"
                type="submit"
              >
                <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
                  <path
                    d="m6 6 12 12M18 6 6 18"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeWidth="1.6"
                  />
                </svg>
              </button>
            </form>
          </header>
          {cartNotice && (
            <p className="tf-shop-cart__notice tf-shop-cart__notice--error" role="alert">
              {cartNotice}
            </p>
          )}
          {checkoutError && (
            <p className="tf-shop-cart__notice tf-shop-cart__notice--error" role="alert">
              {checkoutError}
            </p>
          )}
          {checkoutResult ? (
            <section aria-live="polite" className="tf-shop-cart__confirmation" role="status">
              <span className="tf-shop-cart__confirmation-mark" aria-hidden="true">
                ✓
              </span>
              <h3>
                {checkoutResult.mode === "purchase"
                  ? "Compra de prueba confirmada"
                  : "Demostración completada"}
              </h3>
              <p>
                {checkoutResult.mode === "purchase"
                  ? "Se guardó un pedido de prueba y se actualizó el inventario. No se realizó ningún cobro."
                  : "No se guardó un pedido ni se descontó stock."}
              </p>
              {checkoutResult.orderId && (
                <p className="tf-shop-cart__confirmation-detail">
                  Folio de prueba:{" "}
                  <strong>{checkoutResult.orderId.slice(0, 8).toUpperCase()}</strong>
                </p>
              )}
              <p className="tf-shop-cart__confirmation-detail">
                Total de referencia: <strong>{formatClp(checkoutResult.totalClp)}</strong>
              </p>
            </section>
          ) : cartItems.length === 0 ? (
            <div className="tf-shop-cart__empty">
              <span aria-hidden="true" className="tf-shop-cart__empty-mark">
                <svg fill="none" viewBox="0 0 48 48">
                  <path
                    d="M8 16h32l-3 25H11L8 16Z"
                    stroke="currentColor"
                    strokeLinejoin="round"
                    strokeWidth="1.4"
                  />
                  <path
                    d="M17 17v-4a7 7 0 0 1 14 0v4"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeWidth="1.4"
                  />
                </svg>
              </span>
              <h3>Tu carrito está vacío</h3>
              <span>Cuando encuentres algo que te guste, aparecerá aquí.</span>
            </div>
          ) : (
            <div
              aria-label="Productos en tu carrito"
              className="tf-shop-cart__items"
            >
              {cartItems.map(({ product, quantity }) => (
                <article className="tf-shop-cart__item" key={product.id}>
                  <div className="tf-shop-cart__item-info">
                    <h3>{product.name}</h3>
                    <p>{formatClp(product.priceClp)}</p>
                    <button
                      className="tf-shop-cart__remove"
                      disabled={
                        isProcessing || pendingProductIds.includes(product.id)
                      }
                      onClick={() => removeFromCart(product.id)}
                      type="button"
                    >
                      Quitar
                    </button>
                  </div>
                  <div className="tf-shop-cart__quantity">
                    <button
                      aria-label={`Quitar una unidad de ${product.name}`}
                      disabled={
                        isProcessing || pendingProductIds.includes(product.id)
                      }
                      onClick={() => setCartQuantity(product.id, quantity - 1)}
                      type="button"
                    >
                      −
                    </button>
                    <span>{quantity}</span>
                    <button
                      aria-label={`Agregar una unidad de ${product.name}`}
                      disabled={
                        pendingProductIds.includes(product.id) ||
                        isProcessing ||
                        quantity >= product.stock
                      }
                      onClick={() => setCartQuantity(product.id, quantity + 1)}
                      type="button"
                    >
                      +
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
          <form className="tf-shop-cart__footer" method="dialog">
            {cartItems.length > 0 && (
              <>
                <div className="tf-shop-cart__total">
                  <span>Total estimado</span>
                  <strong>
                    {formatClp(
                      cartItems.reduce(
                        (total, item) =>
                          total + item.product.priceClp * item.quantity,
                        0,
                      ),
                    )}
                  </strong>
                </div>
                <fieldset className="tf-shop-cart__options">
                  <legend>Método de pago (simulado)</legend>
                  <label className="tf-shop-cart__option">
                    <input
                      checked={paymentMethod === "webpay_simulado"}
                      disabled={isProcessing}
                      name="payment-method"
                      onChange={() => selectPaymentMethod("webpay_simulado")}
                      type="radio"
                    />
                    <span>
                      <strong>Webpay</strong>
                      <small>Transacción de demostración</small>
                    </span>
                  </label>
                  <label className="tf-shop-cart__option">
                    <input
                      checked={paymentMethod === "transferencia_simulada"}
                      disabled={isProcessing}
                      name="payment-method"
                      onChange={() =>
                        selectPaymentMethod("transferencia_simulada")
                      }
                      type="radio"
                    />
                    <span>
                      <strong>Transferencia</strong>
                      <small>Confirmación de demostración</small>
                    </span>
                  </label>
                </fieldset>
                <fieldset className="tf-shop-cart__options">
                  <legend>Tipo de confirmación</legend>
                  <label className="tf-shop-cart__option">
                    <input
                      checked={mode === "demo"}
                      disabled={isProcessing}
                      name="checkout-mode"
                      onChange={() => selectMode("demo")}
                      type="radio"
                    />
                    <span>
                      <strong>Solo demostración</strong>
                      <small>Libera la reserva; no registra pedido ni modifica stock.</small>
                    </span>
                  </label>
                  <label className="tf-shop-cart__option">
                    <input
                      checked={mode === "purchase"}
                      disabled={isProcessing}
                      name="checkout-mode"
                      onChange={() => selectMode("purchase")}
                      type="radio"
                    />
                    <span>
                      <strong>Compra de prueba</strong>
                      <small>Registra un pedido de prueba y descuenta stock.</small>
                    </span>
                  </label>
                </fieldset>
                <p className="tf-shop-cart__notice tf-shop-cart__notice--demo">
                  Entorno de prueba: no se procesan pagos ni se solicitan datos de tarjeta o banco.
                </p>
                <button
                  className="tf-shop-cart__pay"
                  disabled={
                    isProcessing ||
                    !isCartReady ||
                    pendingProductIds.length > 0
                  }
                  onClick={() => void confirmSimulatedPayment()}
                  type="button"
                >
                  {isProcessing
                    ? "Procesando simulación..."
                    : mode === "purchase"
                      ? "Confirmar compra de prueba"
                      : "Confirmar demostración"}
                </button>
              </>
            )}
            <button className="tf-shop-cart__continue" type="submit">
              Seguir comprando
              <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
                <path
                  d="M4.5 12h14m-6-6 6 6-6 6"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.6"
                />
              </svg>
            </button>
          </form>
        </div>
      </dialog>

      <dialog
        aria-labelledby="shop-search-title"
        className="tf-shop-search"
        id="shop-search-dialog"
        ref={searchDialogRef}
      >
        <div className="tf-shop-search__content">
          <header className="tf-shop-search__header">
            <div>
              <p className="tf-shop-search__eyebrow">BUSCA EN TITANFIT</p>
              <h2 id="shop-search-title">¿Qué estás buscando?</h2>
            </div>
            <form method="dialog">
              <button
                aria-label="Cerrar búsqueda"
                className="tf-shop-search__close"
                type="submit"
              >
                <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
                  <path
                    d="m6 6 12 12M18 6 6 18"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeWidth="1.6"
                  />
                </svg>
              </button>
            </form>
          </header>
          <form className="tf-shop-search__form" onSubmit={submitSearch}>
            <label htmlFor="shop-search-input">Nombre del producto</label>
            <div className="tf-shop-search__field">
              <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
                <circle
                  cx="10.5"
                  cy="10.5"
                  r="6.5"
                  stroke="currentColor"
                  strokeWidth="1.6"
                />
                <path
                  d="m16 16 4.5 4.5"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="1.6"
                />
              </svg>
              <input
                id="shop-search-input"
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                  setProductSearch(event.target.value);
                  setSearchStatus("");
                }}
                placeholder="Ej. equipo de entrenamiento"
                ref={searchInputRef}
                type="search"
                value={searchQuery}
              />
              <button type="submit">Buscar</button>
            </div>
          </form>
          <div aria-live="polite" className="tf-shop-search__results" role="status">
            {searchStatus ? (
              <p className="tf-shop-search__status">{searchStatus}</p>
            ) : !searchQuery.trim() ? (
              <p className="tf-shop-search__status">
                Escribe el nombre o parte del nombre de un producto.
              </p>
            ) : !isCatalogLoaded ? (
              <p className="tf-shop-search__status">Cargando productos...</p>
            ) : searchResults.length === 0 ? (
              <p className="tf-shop-search__status">
                No encontramos productos con ese nombre.
              </p>
            ) : (
              <>
                <p className="tf-shop-search__status">
                  {searchResults.length}{" "}
                  {searchResults.length === 1
                    ? "producto encontrado"
                    : "productos encontrados"}
                </p>
                <ul className="tf-shop-search__matches">
                  {searchResults.slice(0, 6).map((product) => (
                    <li key={product.id}>
                      <button
                        onClick={() => selectSearchResult(product.name)}
                        type="button"
                      >
                        <span>{product.name}</span>
                        <span>{formatClp(product.priceClp)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
