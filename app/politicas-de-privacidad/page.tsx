import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Política de privacidad | TitanFit",
  description:
    "Información sobre los datos que TitanFit utiliza para las cuentas y el carrito de la tienda.",
};

export default function PrivacyPolicyPage() {
  return (
    <main className="tf-privacy">
      <header className="tf-privacy__header">
        <Link className="tf-privacy__brand" href="/">
          TITANFIT
        </Link>
        <p className="tf-privacy__eyebrow">INFORMACIÓN LEGAL</p>
        <h1>Política de privacidad</h1>
        <p>
          Aquí explicamos qué información utiliza la tienda TitanFit y cómo se
          administra.
        </p>
        <p className="tf-privacy__updated">
          Última actualización:{" "}
          <time dateTime="2026-11-30">30 de noviembre de 2026</time>
        </p>
      </header>

      <div className="tf-privacy__content">
        <section aria-labelledby="privacy-data">
          <h2 id="privacy-data">Información que utilizamos</h2>
          <ul>
            <li>
              <strong>Cuenta:</strong> correo electrónico y una versión cifrada
              (hash) de la contraseña para crear y proteger el acceso a tu
              cuenta. La contraseña original no se guarda.
            </li>
            <li>
              <strong>Cookies:</strong> una cookie necesaria para mantener tu
              sesión iniciada durante hasta siete días y, para visitantes sin
              cuenta, una cookie técnica que identifica el carrito y puede
              conservarse hasta un año en ese navegador.
            </li>
            <li>
              <strong>Carrito:</strong> productos y cantidades asociados a tu
              cuenta o a la cookie técnica de visitante. Al agregarlos, se
              reservan unidades del inventario durante 15 minutos; después, la
              reserva vence y el stock vuelve a estar disponible.
            </li>
            <li>
              <strong>Pedidos de prueba:</strong> si eliges &quot;Compra de
              prueba&quot;, guardamos los productos, cantidades, precios, total,
              método seleccionado y fecha junto con el identificador de tu
              cuenta o carrito de visitante. Esta opción descuenta stock, pero
              no realiza cobros ni guarda datos bancarios o de tarjetas. La
              opción &quot;Solo demostración&quot; no guarda pedidos.
            </li>
          </ul>
        </section>

        <section aria-labelledby="privacy-use">
          <h2 id="privacy-use">Para qué se utiliza</h2>
          <p>
            Utilizamos la información de la cuenta para permitir el registro,
            iniciar sesión y administrar tu perfil. El carrito se utiliza para
            conservar los productos que seleccionas en la tienda en el mismo
            navegador. Las reservas temporales evitan que varias cuentas
            seleccionen las mismas unidades al mismo tiempo. Los pedidos de
            prueba se conservan para fines de demostración y administración.
          </p>
        </section>

        <section aria-labelledby="privacy-control">
          <h2 id="privacy-control">Tus opciones</h2>
          <p>
            Puedes actualizar el correo o eliminar tu cuenta desde las opciones
            de perfil. Puedes quitar artículos del carrito para liberar sus
            reservas; las reservas vencen automáticamente después de 15
            minutos. Al eliminar una cuenta se eliminan sus reservas, pero los
            pedidos de prueba pueden conservarse sin asociarlos a esa cuenta.
            En un carrito de visitante, borrar la cookie del sitio elimina su
            identificador de este navegador.
          </p>
        </section>

        <section aria-labelledby="privacy-security">
          <h2 id="privacy-security">Protección de la información</h2>
          <p>
            Las contraseñas se procesan mediante un mecanismo de hash antes de
            guardarse. La cookie de sesión está configurada para no ser accesible
            desde JavaScript y se transmite de forma segura en producción.
          </p>
        </section>

        <p className="tf-privacy__contact">
          Para consultas sobre tu cuenta, utiliza las opciones de perfil
          disponibles en la tienda TitanFit. Puedes quitar artículos del
          carrito para liberar sus reservas antes de que venzan.
        </p>
        <Link className="tf-privacy__back" href="/">
          Volver a la tienda
        </Link>
      </div>
    </main>
  );
}
