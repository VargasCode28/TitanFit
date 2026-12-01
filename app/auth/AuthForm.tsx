"use client";



import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";




type AuthFormProps = {
  mode: "login" | "register";
};

export default function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "password">("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isRegister = mode === "register";




  function continueWithEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    setStep("password");
  }

  async function submitCredentials(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/auth/${isRegister ? "register" : "login"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = (await response.json()) as {
        error?: string;
        user?: { role?: string };
      };

      if (!response.ok) {
        setNotice(result.error ?? "No se pudo completar la solicitud.");
        return;
      }

      router.replace(
        !isRegister && result.user?.role === "admin" ? "/admin" : "/",
      );
      router.refresh();
    } catch {
      setNotice("No se pudo conectar con el servidor. Inténtalo nuevamente.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function changeEmail() {
    if (isSubmitting) return;
    setPassword("");
    setNotice("");
    setStep("email");
  }

  return (
    <main className={`tf-auth${isRegister ? " tf-auth--register" : ""}`}>
      <div className="tf-auth__layout">
        <aside aria-label="TitanFit" className="tf-auth__visual">
          <Image
            alt="Dos atletas entrenando con pesas en el gimnasio"
            className="tf-auth__photo"
            fill
            priority
            sizes="(max-width: 860px) 100vw, 48vw"
            src="/titanfit-auth.jpg"
          />
          <div className="tf-auth__visual-content">
            <p className="tf-auth__visual-eyebrow">TITANFIT / BUILT TO DOMINATE</p>
            <p className="tf-auth__visual-title">
              LA FUERZA
              <br />
              SE CONSTRUYE.
            </p>
            <span className="tf-auth__visual-caption">
              DISCIPLINA EN CADA REPETICIÓN
            </span>
          </div>
          <span aria-hidden="true" className="tf-auth__visual-index">
          
          </span>
        </aside>

        <section
          aria-labelledby="auth-title"
          className="tf-auth__panel"
        >
          <Link
            aria-label="TitanFit, volver a la tienda"
            className="tf-auth__brand"
            href="/"
          >
            <Image
              alt=""
              height={77}
              src="/titanfit-logo.png"
              width={113}
            />
          </Link>

          <div className="tf-auth__content">
            <div aria-label={`Paso ${step === "email" ? "1" : "2"} de 2`} className="tf-auth__progress">
              <div className="tf-auth__progress-step tf-auth__progress-step--active">
                <span>01</span>
                <span>Correo</span>
              </div>
              <span
                aria-hidden="true"
                className={`tf-auth__progress-line${step === "password" ? " tf-auth__progress-line--active" : ""}`}
              />
              <div
                className={`tf-auth__progress-step${step === "password" ? " tf-auth__progress-step--active" : ""}`}
                aria-current={step === "password" ? "step" : undefined}
              >
                <span>02</span>
                <span>Contraseña</span>
              </div>
            </div>

            <p className="tf-auth__eyebrow">
              {isRegister ? "ÚNETE A TITANFIT" : "QUÉ BUENO TENERTE DE VUELTA"}
            </p>
            <h1 id="auth-title">
              {step === "email"
                ? isRegister
                  ? "Crea tu cuenta."
                  : "Inicia sesión."
                : isRegister
                  ? "Casi listo."
                  : "Continúa tu camino."}
            </h1>
            <p className="tf-auth__description">
              {step === "email"
                ? "Ingresa tu correo para continuar."
                : "Ingresa tu contraseña para acceder a tu cuenta."}
            </p>

            {step === "email" ? (
              <form className="tf-auth__form" onSubmit={continueWithEmail}>
                <label htmlFor="auth-email">Correo electrónico</label>
                <input
                  autoComplete="email"
                  autoFocus
                  id="auth-email"
                  name="email"
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="nombre@correo.com"
                  required
                  type="email"
                  value={email}
                />
                <button className="tf-auth__submit" type="submit">
                  Continuar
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
            ) : (
              <form className="tf-auth__form" onSubmit={submitCredentials}>
                <div className="tf-auth__email">
                  <div>
                    <span>CONTINUAR COMO</span>
                    <strong>{email}</strong>
                  </div>
                  <button disabled={isSubmitting} onClick={changeEmail} type="button">
                    Cambiar
                  </button>
                </div>
                <label htmlFor="auth-password">Contraseña</label>
                <input
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  autoFocus
                  id="auth-password"
                  minLength={isRegister ? 8 : undefined}
                  maxLength={128}
                  name="password"
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Ingresa tu contraseña"
                  required
                  type="password"
                  value={password}
                />
                <button className="tf-auth__submit" disabled={isSubmitting} type="submit">
                  {isSubmitting
                    ? "Conectando..."
                    : isRegister
                      ? "Crear cuenta"
                      : "Iniciar sesión"}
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
            )}

            <div className="tf-auth__divider">
              <span />
              <span>O CONTINÚA CON</span>
              <span />
            </div>

            <button
              className="tf-auth__google"
              onClick={() =>
                setNotice("Vista previa: el inicio con Google aún no está conectado.")
              }
              type="button"
            >
              <svg aria-hidden="true" viewBox="0 0 48 48">
                <path
                  d="M43.6 24.5c0-1.4-.1-2.7-.4-4H24v7.6h11a9.4 9.4 0 0 1-4.1 6.2v5h6.6c3.9-3.6 6.1-8.8 6.1-14.8Z"
                  fill="#4285F4"
                />
                <path
                  d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.6-5c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.2A20 20 0 0 0 24 44Z"
                  fill="#34A853"
                />
                <path
                  d="M12.6 27.8a12 12 0 0 1 0-7.6V15H5.8a20 20 0 0 0 0 18l6.8-5.2Z"
                  fill="#FBBC05"
                />
                <path
                  d="M24 11.8c3 0 5.7 1 7.8 3.1l5.8-5.8A19.2 19.2 0 0 0 24 4 20 20 0 0 0 5.8 15l6.8 5.2c1.6-4.8 6.1-8.4 11.4-8.4Z"
                  fill="#EA4335"
                />
              </svg>
              Iniciar con Google
            </button>

            {notice && (
              <p className="tf-auth__notice" role="alert">
                {notice}
              </p>
            )}

            <p className="tf-auth__switch">
              {isRegister ? "¿Ya tienes una cuenta?" : "¿Nuevo en TitanFit?"}
              <Link href={isRegister ? "/auth/login" : "/auth/register"}>
                {isRegister ? "Iniciar sesión" : "Crear cuenta"}
              </Link>
            </p>
            <p className="tf-auth__privacy">
              TU CONTRASEÑA SE ALMACENA DE FORMA SEGURA
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}



