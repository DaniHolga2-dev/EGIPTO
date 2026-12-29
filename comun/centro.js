import {
    actividadCompletada,
    obtenerProgresoTerritorio,
    obtenerEstadoTerritorio,
    territorioDesbloqueado,
    obtenerInsignia,
    obtenerRequisitosInsignia,
    obtenerSiguienteTerritorio
} from "./progreso.js?v=12";

const contenedor = document.getElementById("eg-territorios");

let interfaz = {};
let territorios = [];
let abriendo = false;
let territorioActual = null;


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
            throw new Error(
                "No se pudo cargar territorios.json"
            );
        }

        if (!respuestaInterfaz.ok) {
            throw new Error(
                "No se pudo cargar interfaz.json"
            );
        }

        territorios = await respuestaTerritorios.json();
        interfaz = await respuestaInterfaz.json();

        if (!Array.isArray(territorios)) {
            throw new Error(
                "El JSON de territorios no es válido."
            );
        }

        console.log("Territorios cargados:", territorios);
        console.log("Interfaz cargada:", interfaz);

        mostrarTerritorios(territorios);

    } catch (error) {

        console.error("Error al iniciar Egipto:", error);

        contenedor.textContent =
            interfaz.textos?.error ||
            "Error al cargar Egipto.";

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
   NOMBRES DE LOS NIVELES DE INSIGNIA
======================================== */

function obtenerNombreNivel(nivel) {

    const nombres = {
        bronce: interfaz.textos?.bronce || "Bronce",
        plata: interfaz.textos?.plata || "Plata",
        oro: interfaz.textos?.oro || "Oro"
    };

    return nombres[nivel] || "";

}


/* ========================================
   ICONOS DE LAS INSIGNIAS
======================================== */

function obtenerIconoNivel(nivel) {

    const iconos = {
        bronce: "🥉",
        plata: "🥈",
        oro: "🥇"
    };

    return iconos[nivel] || "🏅";

}


/* ========================================
   ACTUALIZAR CHECK DE UNA ACTIVIDAD
======================================== */

function actualizarCheck(boton, territorio, clave) {

    const completada = actividadCompletada(
        territorio.clave,
        clave
    );

    boton.classList.toggle(
        "eg-sitio-completado",
        completada
    );

    let check = boton.querySelector(".eg-check-sitio");

    if (completada && !check) {

        check = document.createElement("span");

        check.className = "eg-check-sitio";
        check.textContent = "✓";

        check.setAttribute("aria-hidden", "true");

        boton.append(check);

    }

    if (!completada && check) {
        check.remove();
    }

    const sitio = territorio.sitios[clave];
    const tipo = interfaz.tipos?.[clave];

    const nombre =
        `${tipo?.nombre || ""}: ${sitio.nombre}`;

    const textoCompletada =
        interfaz.textos?.actividadCompletada ||
        "Actividad completada";

    boton.setAttribute(
        "aria-label",
        completada
            ? `${nombre}. ${textoCompletada}`
            : nombre
    );

    boton.title = completada
        ? `${sitio.nombre} — ${textoCompletada}`
        : sitio.nombre;

}


/* ========================================
   ACTUALIZAR INSIGNIA DEL TERRITORIO
======================================== */

function actualizarInsignia() {

    if (!territorioActual) return;

    const panel = contenedor.querySelector(
        ".eg-insignia"
    );

    if (!panel) return;


    /* RECUPERAR INSIGNIA Y REQUISITOS */

    const insignia = obtenerInsignia(
        territorioActual.clave
    );

    const requisitos = obtenerRequisitosInsignia(
        territorioActual.clave
    );

    const conseguida =
        insignia?.conseguida === true;


    /* ELEMENTOS VISUALES */

    const icono = panel.querySelector(
        ".eg-insignia-icono"
    );

    const estado = panel.querySelector(
        ".eg-insignia-estado"
    );

    const requisitoExamen = panel.querySelector(
        ".eg-requisito-examen"
    );

    const requisitoCareos = panel.querySelector(
        ".eg-requisito-careos"
    );

    const siguiente = panel.querySelector(
        ".eg-insignia-siguiente"
    );


    /* LIMPIAR ESTADOS ANTERIORES */

    panel.classList.remove(
        "eg-insignia-pendiente",
        "eg-insignia-conseguida",
        "eg-insignia-bronce",
        "eg-insignia-plata",
        "eg-insignia-oro"
    );


    /* INSIGNIA CONSEGUIDA */

    if (conseguida) {

        panel.classList.add(
            "eg-insignia-conseguida"
        );

        if (
            ["bronce", "plata", "oro"]
                .includes(insignia.nivel)
        ) {

            panel.classList.add(
                `eg-insignia-${insignia.nivel}`
            );

        }

        if (icono) {

            icono.textContent =
                obtenerIconoNivel(insignia.nivel);

        }

        if (estado) {

            estado.textContent =
                `${interfaz.textos?.insigniaConseguida ||
                "Insignia conseguida"} · ${
                    obtenerNombreNivel(insignia.nivel)
                } · ${insignia.aciertos}/12`;

        }

    } else {

        /* INSIGNIA PENDIENTE */

        panel.classList.add(
            "eg-insignia-pendiente"
        );

        if (icono) {
            icono.textContent = "🔒";
        }

        if (estado) {

            estado.textContent =
                interfaz.textos?.insigniaPendiente ||
                "Insignia pendiente";

        }

    }


    /* REQUISITO DEL EXAMEN */

    if (requisitoExamen) {

        requisitoExamen.textContent =
            requisitos.examen
                ? `✓ ${interfaz.textos?.examenSuperado ||
                    "Examen superado"}`
                : `○ ${interfaz.textos?.examenPendiente ||
                    "Examen pendiente"}`;

        requisitoExamen.classList.toggle(
            "eg-requisito-completado",
            requisitos.examen
        );

    }


    /* REQUISITO DE LOS CAREOS */

    if (requisitoCareos) {

        requisitoCareos.textContent =
            requisitos.careos
                ? `✓ ${interfaz.textos?.careosSuperados ||
                    "Tres careos superados"}`
                : `○ ${interfaz.textos?.careosPendientes ||
                    "Tres careos pendientes"}`;

        requisitoCareos.classList.toggle(
            "eg-requisito-completado",
            requisitos.careos
        );

    }


    /* SIGUIENTE TERRITORIO */

    if (siguiente) {

        siguiente.replaceChildren();
        siguiente.hidden = true;

        if (conseguida) {

            const nuevoTerritorio =
                obtenerSiguienteTerritorio(
                    territorioActual.clave,
                    territorios
                );

            if (
                nuevoTerritorio &&
                territorioDesbloqueado(
                    nuevoTerritorio.clave,
                    territorios
                )
            ) {

                const boton =
                    document.createElement("button");

                boton.type = "button";

                boton.className =
                    "eg-volver eg-boton-siguiente-territorio";

                boton.textContent =
                    `${interfaz.textos?.siguienteTerritorio ||
                    "Siguiente territorio"}: ${
                        nuevoTerritorio.nombre
                    } →`;

                boton.addEventListener("click", () => {

                    if (
                        contenedor.querySelector(
                            "dialog[open]"
                        )
                    ) {
                        return;
                    }

                    entrarTerritorio(nuevoTerritorio);

                });

                siguiente.append(boton);
                siguiente.hidden = false;

            } else if (!nuevoTerritorio) {

                siguiente.textContent =
                    interfaz.textos?.egiptoCompletado ||
                    "¡Has completado todos los territorios de Egipto!";

                siguiente.hidden = false;

            }

        }

    }

}


/* ========================================
   ACTUALIZAR PROGRESO DEL TERRITORIO
======================================== */

function actualizarProgreso() {

    if (!territorioActual) return;

    const actividades = Object.keys(
        territorioActual.sitios || {}
    );

    const progreso = obtenerProgresoTerritorio(
        territorioActual.clave,
        actividades
    );

    const barra = contenedor.querySelector(
        ".eg-progreso-barra"
    );

    const texto = contenedor.querySelector(
        ".eg-progreso-texto"
    );

    const porcentaje = contenedor.querySelector(
        ".eg-progreso-porcentaje"
    );

    if (barra) {
        barra.value = progreso.porcentaje;
    }

    if (texto) {

        const etiqueta =
            interfaz.textos?.actividadesCompletadas ||
            "actividades completadas";

        texto.textContent =
            `${progreso.completadas} de ${progreso.total} ${etiqueta}`;

    }

    if (porcentaje) {

        porcentaje.textContent =
            `${progreso.porcentaje}%`;

    }


    /* ACTUALIZAR TODOS LOS MEDALLONES */

    contenedor.querySelectorAll(
        ".eg-sitio[data-actividad]"
    ).forEach(boton => {

        const clave = boton.dataset.actividad;

        if (territorioActual.sitios?.[clave]) {

            actualizarCheck(
                boton,
                territorioActual,
                clave
            );

        }

    });


    /* ACTUALIZAR INSIGNIA */

    actualizarInsignia();

}


/* ========================================
   ACTUALIZAR ESTADO DE LOS TERRITORIOS
======================================== */

function actualizarMapa() {

    contenedor.querySelectorAll(
        ".eg-pin-territorio[data-territorio]"
    ).forEach(boton => {

        const territorio = territorios.find(
            elemento =>
                elemento.clave ===
                boton.dataset.territorio
        );

        if (territorio) {

            actualizarPinTerritorio(
                boton,
                territorio
            );

        }

    });

}


/* ========================================
   ESCUCHAR CAMBIOS DE PROGRESO
======================================== */

document.addEventListener(
    "eg-progreso-actualizado",
    evento => {

        if (territorioActual) {

            if (
                evento.detail?.territorio ===
                territorioActual.clave
            ) {

                actualizarProgreso();

            }

        } else {

            actualizarMapa();

        }

    }
);


/* ========================================
   ACTUALIZAR SI CAMBIA EN OTRA PESTAÑA
======================================== */

window.addEventListener("storage", evento => {

    if (
        evento.key === "eg_progreso_v1" ||
        evento.key === null
    ) {

        if (territorioActual) {

            actualizarProgreso();

        } else {

            actualizarMapa();

        }

    }

});


/* ========================================
   ESTADO VISUAL DE UNA CHINCHETA
======================================== */

function actualizarPinTerritorio(boton, territorio) {

    const estado = obtenerEstadoTerritorio(
        territorio.clave,
        territorios
    );

    const numero = boton.querySelector(
        ".eg-pin-numero"
    );

    const etiqueta = boton.querySelector(
        ".eg-pin-estado"
    );


    /* LIMPIAR ESTADOS ANTERIORES */

    boton.classList.remove(
        "eg-bloqueado",
        "eg-disponible",
        "eg-completado"
    );

    boton.classList.add(`eg-${estado}`);

    boton.dataset.estado = estado;


    /* TERRITORIO BLOQUEADO */

    if (estado === "bloqueado") {

        boton.setAttribute(
            "aria-disabled",
            "true"
        );

        if (numero) {
            numero.textContent = "🔒";
        }

        const textoBloqueado =
            interfaz.textos?.territorioBloqueado ||
            "Territorio bloqueado";

        const mensaje =
            interfaz.textos?.superarTerritorioAnterior ||
            "Supera el territorio anterior para desbloquearlo.";

        if (etiqueta) {

            etiqueta.textContent =
                textoBloqueado;

        }

        boton.title =
            `${territorio.nombre} — ${mensaje}`;

        boton.setAttribute(
            "aria-label",
            `${territorio.nombre}. ${textoBloqueado}. ${mensaje}`
        );

        return;

    }


    /* PERMITIR ACCESO */

    boton.removeAttribute("aria-disabled");


    /* TERRITORIO COMPLETADO */

    if (estado === "completado") {

        const insignia = obtenerInsignia(
            territorio.clave
        );

        const nivel = obtenerNombreNivel(
            insignia?.nivel
        );

        const textoCompletado =
            interfaz.textos?.territorioCompletado ||
            "Territorio completado";

        if (numero) {

            numero.textContent =
                obtenerIconoNivel(insignia?.nivel);

        }

        if (etiqueta) {

            etiqueta.textContent =
                `${textoCompletado} · ${nivel}`;

        }

        boton.title =
            `${territorio.nombre} — ${textoCompletado} · ${nivel}`;

        boton.setAttribute(
            "aria-label",
            `${territorio.nombre}. ${textoCompletado}. ${nivel}`
        );

        return;

    }


    /* TERRITORIO DISPONIBLE */

    if (numero) {
        numero.textContent = territorio.orden;
    }

    const textoDisponible =
        interfaz.textos?.territorioDisponible ||
        "Territorio disponible";

    if (etiqueta) {
        etiqueta.textContent = textoDisponible;
    }

    boton.title =
        `${territorio.nombre} — ${textoDisponible}`;

    boton.setAttribute(
        "aria-label",
        `${territorio.nombre}. ${textoDisponible}`
    );

}


/* ========================================
   MAPA GENERAL DE EGIPTO
======================================== */

function mostrarTerritorios(listaTerritorios) {

    territorioActual = null;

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


        /* CREAR CHINCHETA */

        const boton =
            document.createElement("button");

        boton.type = "button";

        boton.className = "eg-pin-territorio";

        boton.dataset.territorio =
            territorio.clave;

        boton.style.left =
            `${territorio.pin[0]}%`;

        boton.style.top =
            `${territorio.pin[1]}%`;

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

                <strong>
                    ${territorio.nombre}
                </strong>

                <small>
                    ${territorio.maestro.nombre}
                </small>

                <small class="eg-pin-estado"></small>

            </span>

        `;


        /* COMPROBAR ESTADO GUARDADO */

        actualizarPinTerritorio(
            boton,
            territorio
        );


        /* CONTROLAR ACCESO AL TERRITORIO */

        boton.addEventListener("click", () => {

            const desbloqueado =
                territorioDesbloqueado(
                    territorio.clave,
                    territorios
                );

            if (!desbloqueado) {
                return;
            }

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


    /* COMPROBAR QUE EL TERRITORIO ESTÁ DISPONIBLE */

    if (
        !territorioDesbloqueado(
            territorio.clave,
            territorios
        )
    ) {
        return;
    }

    territorioActual = territorio;

    contenedor.replaceChildren();

    const vista =
        document.createElement("section");

    vista.className = "eg-vista-territorio";

    vista.innerHTML = `

        <button class="eg-volver" type="button">

            ← ${interfaz.textos.volver}

        </button>


        <!-- PRESENTACIÓN DEL TERRITORIO -->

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

                    <span>
                        ${interfaz.textos.maestro}
                    </span>

                    <h3>
                        ${territorio.maestro.nombre}
                    </h3>

                    <p>
                        «${territorio.maestro.frase}»
                    </p>

                </div>

            </div>

            <p>${territorio.texto}</p>

        </div>


        <!-- PROGRESO DEL TERRITORIO -->

        <div class="eg-progreso-territorio">

            <div class="eg-progreso-cabecera">

                <strong>

                    ${interfaz.textos?.progresoTerritorio ||
                    "Progreso del territorio"}

                </strong>

                <span class="eg-progreso-porcentaje">

                    0%

                </span>

            </div>

            <progress
                class="eg-progreso-barra"
                value="0"
                max="100"
                aria-label="Progreso del territorio">

            </progress>

            <p
                class="eg-progreso-texto"
                aria-live="polite">

            </p>

        </div>


        <!-- ESCENARIO -->

        <div class="eg-escenario">

            <div class="eg-sitios"></div>

        </div>


        <!-- INSIGNIA DEL TERRITORIO -->

        <div class="eg-insignia">

            <span
                class="eg-insignia-icono"
                aria-hidden="true">

                🔒

            </span>

            <h3>

                ${interfaz.textos.insignia}

            </h3>

            <strong>

                ${territorio.insignia.nombre}

            </strong>

            <p>

                ${territorio.insignia.descripcion}

            </p>


            <!-- ESTADO DE LA INSIGNIA -->

            <span
                class="eg-insignia-estado"
                aria-live="polite">

            </span>


            <!-- REQUISITOS -->

            <div class="eg-insignia-requisitos">

                <span class="eg-requisito-examen"></span>

                <span class="eg-requisito-careos"></span>

            </div>


            <!-- SIGUIENTE TERRITORIO -->

            <div
                class="eg-insignia-siguiente"
                hidden>

            </div>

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

    const sitios = vista.querySelector(
        ".eg-sitios"
    );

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


            /* CREAR CHINCHETA DE ACTIVIDAD */

            const boton =
                document.createElement("button");

            boton.type = "button";

            boton.className =
                `eg-sitio eg-sitio-${clave}`;

            boton.dataset.actividad = clave;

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

            const icono =
                document.createElement("img");

            icono.className = "eg-icono-sitio";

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

            icono.src = `img/sitios/${clave}.webp`;


            /* NOMBRE DE LA ACTIVIDAD */

            const nombre =
                document.createElement("span");

            nombre.className = "eg-nombre-pin";

            nombre.textContent = sitio.nombre;

            boton.append(
                icono,
                nombre
            );


            /* COMPROBAR PROGRESO GUARDADO */

            actualizarCheck(
                boton,
                territorio,
                clave
            );


            /* APERTURA DE LA ACTIVIDAD */

            boton.addEventListener("click", () => {

                abrirActividad(
                    territorio,
                    clave,
                    sitio,
                    boton
                );

            });

            sitios.appendChild(boton);

        });


    /* TERRITORIOS PENDIENTES */

    if (Object.keys(listaSitios).length === 0) {

        sitios.textContent =
            interfaz.textos.enDesarrollo;

        vista.querySelector(
            ".eg-progreso-territorio"
        ).hidden = true;

    }

    contenedor.appendChild(vista);


    /* MOSTRAR PROGRESO GUARDADO */

    actualizarProgreso();

}


/* ========================================
   APERTURA DE ACTIVIDADES
======================================== */

async function abrirActividad(
    territorio,
    clave,
    sitio,
    boton
) {


    /* EVITAR ABRIR VARIAS VENTANAS */

    if (
        abriendo ||
        contenedor.querySelector("dialog[open]")
    ) {
        return;
    }


    /* COMPROBAR ACCESO AL TERRITORIO */

    if (
        !territorioDesbloqueado(
            territorio.clave,
            territorios
        )
    ) {
        return;
    }

    abriendo = true;

    try {


        /* CARGAR EL MÓDULO DE ACTIVIDADES */

        const { montarActividad } =
            await import("./actividades.js?v=13");


        /* COMPROBAR QUE SEGUIMOS EN EL TERRITORIO */

        if (
            boton.isConnected &&
            territorioActual?.clave ===
                territorio.clave
        ) {

            await montarActividad(
                contenedor,
                {
                    territorio,
                    clave,
                    sitio,
                    boton,
                    interfaz
                }
            );

        }

    } catch (error) {

        console.error(
            "Error al abrir la actividad:",
            error
        );

    } finally {

        abriendo = false;

    }

}


/* ========================================
   ARRANQUE
======================================== */

iniciarCentro();