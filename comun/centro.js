
const contenedor = document.getElementById("eg-territorios");

let interfaz = {};
let territorios = [];


/* ========================================
   INICIALIZACIÓN DEL CENTRO
======================================== */

async function iniciarCentro() {

    try {

        const [respuestaTerritorios, respuestaInterfaz] =
            await Promise.all([
                fetch("datos/territorios.json", {
                    cache: "no-store"
                }),
                fetch("datos/interfaz.json", {
                    cache: "no-store"
                })
            ]);

        if (!respuestaTerritorios.ok) {
            throw new Error("No se pudo cargar territorios.json");
        }

        if (!respuestaInterfaz.ok) {
            throw new Error("No se pudo cargar interfaz.json");
        }

        territorios = await respuestaTerritorios.json();
        interfaz = await respuestaInterfaz.json();

        if (!Array.isArray(territorios)) {
            throw new Error("El JSON de territorios no es válido.");
        }

        console.log("Territorios cargados:", territorios);
        console.log("Interfaz cargada:", interfaz);

        mostrarTerritorios(territorios);

    } catch (error) {

        console.error("Error al iniciar Egipto:", error);

        contenedor.textContent =
            interfaz.textos?.error || "Error al cargar Egipto.";

    }

}


/* ========================================
   VALIDACIÓN DE COORDENADAS
======================================== */

function pinValido(pin) {

    return Array.isArray(pin) &&
        pin.length === 2 &&
        pin.every(valor =>
            Number.isFinite(valor) &&
            valor >= 0 &&
            valor <= 100
        );

}


/* ========================================
   MAPA GENERAL DE EGIPTO
======================================== */

function mostrarTerritorios(listaTerritorios) {

    contenedor.replaceChildren();

    const mapa = document.createElement("div");

    mapa.className = "eg-mapa-general";

    if (interfaz.mapa?.dia) {

        mapa.style.backgroundImage =
            `url("${interfaz.mapa.dia}")`;

    }

    listaTerritorios.forEach(territorio => {

        if (!pinValido(territorio.pin)) {

            console.warn(
                "Territorio sin coordenadas válidas:",
                territorio
            );

            return;

        }

        const boton = document.createElement("button");

        boton.type = "button";
        boton.className = "eg-pin-territorio";

        boton.style.left = `${territorio.pin[0]}%`;
        boton.style.top = `${territorio.pin[1]}%`;

        boton.title = territorio.nombre;

        boton.setAttribute(
            "aria-label",
            territorio.nombre
        );

        boton.innerHTML = `
            <span class="eg-pin-numero">
                ${territorio.orden}
            </span>

            <span class="eg-pin-info">
                <strong>${territorio.nombre}</strong>
                <small>${territorio.maestro.nombre}</small>
            </span>
        `;

        boton.addEventListener("click", () => {

            entrarTerritorio(territorio);

        });

        mapa.appendChild(boton);

    });

    contenedor.appendChild(mapa);

}


/* ========================================
   INTERIOR DE LOS TERRITORIOS
======================================== */

function entrarTerritorio(territorio) {

    contenedor.replaceChildren();

    const vista = document.createElement("section");

    vista.className = "eg-vista-territorio";

    vista.innerHTML = `

        <button class="eg-volver" type="button">
            ← ${interfaz.textos.volver}
        </button>

        <div class="eg-presentacion">

            <span class="eg-etiqueta">
                ${interfaz.textos.territorio}
                ${territorio.orden}
                ${interfaz.textos.de}
                ${territorios.length}
            </span>

            <h2>${territorio.nombre}</h2>

            <p>${territorio.habilidad}</p>

            <div class="eg-ficha-maestro">

                <div class="eg-retrato">
                    ${territorio.maestro.nombre.charAt(0)}
                </div>

                <div>

                    <span>${interfaz.textos.maestro}</span>

                    <h3>${territorio.maestro.nombre}</h3>

                    <p>«${territorio.maestro.frase}»</p>

                </div>

            </div>

            <p>${territorio.texto}</p>

        </div>

        <div class="eg-escenario">

            <div class="eg-sitios"></div>

        </div>

        <div class="eg-insignia">

            <h3>${interfaz.textos.insignia}</h3>

            <strong>${territorio.insignia.nombre}</strong>

            <p>${territorio.insignia.descripcion}</p>

        </div>

    `;


    /* BOTÓN VOLVER AL MAPA */

    vista.querySelector(".eg-volver")
        .addEventListener("click", () => {

            mostrarTerritorios(territorios);

        });


    /* IMAGEN DEL TERRITORIO */

    const escenario =
        vista.querySelector(".eg-escenario");

    if (territorio.imagen) {

        escenario.style.backgroundImage =
            `url("${territorio.imagen}")`;

    }


    /* CHINCHETAS DEL TERRITORIO */

    const sitios = vista.querySelector(".eg-sitios");

    const tipos = interfaz.tipos || {};

    const listaSitios = territorio.sitios || {};

    Object.entries(listaSitios)
        .forEach(([clave, sitio]) => {

            const tipo = tipos[clave];

            if (!tipo) {

                console.warn(
                    "Tipo de actividad desconocido:",
                    clave
                );

                return;

            }

            if (!pinValido(sitio.pin)) {

                console.warn(
                    "Actividad sin coordenadas válidas:",
                    sitio
                );

                return;

            }

            const boton =
                document.createElement("button");

            boton.type = "button";

            boton.className =
                `eg-sitio eg-sitio-${clave}`;

            boton.style.left =
                `${sitio.pin[0]}%`;

            boton.style.top =
                `${sitio.pin[1]}%`;

            boton.title = sitio.nombre;

            boton.setAttribute(
                "aria-label",
                `${tipo.nombre}: ${sitio.nombre}`
            );


            /* MEDALLÓN PERSONALIZADO */

            const icono = document.createElement("img");

            icono.className = "eg-icono-sitio";

            icono.src = `img/sitios/${clave}.webp`;

            icono.alt = "";

            icono.draggable = false;


            /* ICONO ALTERNATIVO SI FALLA LA IMAGEN */

            icono.addEventListener("error", () => {

                const alternativo =
                    document.createElement("span");

                alternativo.className =
                    "eg-icono-alternativo";

                alternativo.textContent =
                    tipo.icono || "◆";

                alternativo.setAttribute(
                    "aria-hidden",
                    "true"
                );

                icono.replaceWith(alternativo);

            }, { once: true });


            /* NOMBRE DE LA ACTIVIDAD */

            const nombre =
                document.createElement("span");

            nombre.className = "eg-nombre-pin";

            nombre.textContent = sitio.nombre;

            boton.append(icono, nombre);


            /* APERTURA DE LA ACTIVIDAD */

            boton.addEventListener("click", () => {

                abrirActividad(territorio, clave, sitio);

            });

            sitios.appendChild(boton);

        });


    /* TERRITORIOS PENDIENTES */

    if (Object.keys(listaSitios).length === 0) {

        sitios.textContent =
            interfaz.textos.enDesarrollo;

    }

    contenedor.appendChild(vista);

}


/* ========================================
   APERTURA DE ACTIVIDADES
======================================== */

function abrirActividad(territorio, clave, sitio) {

    console.log("Territorio:", territorio.nombre);

    console.log("Tipo de actividad:", clave);

    console.log("Actividad:", sitio.nombre);

}


/* ========================================
   ARRANQUE
======================================== */

iniciarCentro();
