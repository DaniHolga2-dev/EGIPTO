/* ========================================
   EL MERCADER DE LOS PAPIROS - 2D
======================================== */

export function montar(contenedor, opciones = {}) {

    const datos = opciones.juego;
    const textos = datos.textos;
    const modo = opciones.modo || "adulto";

    const rondas = Array.isArray(opciones.rondas)
        ? opciones.rondas
        : datos.rondas[modo];

    const objetos = datos.objetos;

    let rondaActual = 0;
    let aciertos = 0;
    let intentos = 0;
    let seleccionados = new Set();

    let terminado = false;
    let bloqueado = false;
    let cerrado = false;
    let notificado = false;

    const inicio = performance.now();
    const control = new AbortController();

    const raiz = document.createElement("section");

    raiz.className = "eg-mercader";

    contenedor.append(raiz);


    /* CREAR ELEMENTOS */

    function crear(tag, clase, texto) {

        const elemento = document.createElement(tag);

        if (clase) elemento.className = clase;
        if (texto != null) elemento.textContent = texto;

        return elemento;

    }


    /* EVENTOS */

    function escuchar(elemento, evento, funcion) {

        elemento.addEventListener(evento, funcion, {
            signal: control.signal
        });

    }


    /* MOSTRAR RONDA */

    function mostrarRonda() {

        if (cerrado) return;

        raiz.replaceChildren();

        const ronda = rondas[rondaActual];

        seleccionados = new Set();

        intentos = 0;
        bloqueado = false;


        /* CABECERA */

        const cabecera = crear(
            "div",
            "eg-mercader-cabecera"
        );

        cabecera.append(
            crear("h3", "", datos.titulo)
        );

        const marcador = crear(
            "div",
            "eg-mercader-marcador"
        );

        marcador.append(
            crear(
                "span",
                "",
                `${textos.ronda} ${rondaActual + 1}/${rondas.length}`
            ),
            crear(
                "strong",
                "",
                `${textos.puntos}: ${aciertos}`
            )
        );

        const progreso = crear(
            "progress",
            "eg-mercader-progreso"
        );

        progreso.max = rondas.length;
        progreso.value = rondaActual;

        progreso.setAttribute(
            "aria-label",
            textos.ronda
        );

        cabecera.append(marcador, progreso);


        /* COMERCIANTE */

        const comerciante = crear(
            "div",
            "eg-mercader-comerciante"
        );

        const personaje = crear(
            "div",
            "eg-mercader-personaje",
            datos.comerciante.icono
        );

        personaje.setAttribute("aria-hidden", "true");

        const encargo = crear(
            "div",
            "eg-mercader-encargo"
        );

        encargo.append(
            crear(
                "span",
                "eg-mercader-etiqueta",
                datos.comerciante.nombre
            ),
            crear("p", "", ronda.mensaje)
        );

        comerciante.append(personaje, encargo);


        /* TABLERO DE MERCANCÍAS */

        const tablero = crear(
            "div",
            "eg-mercader-tablero"
        );

        const botones = [];

        for (const objeto of objetos) {

            const boton = crear(
                "button",
                "eg-mercader-papiro"
            );

            boton.type = "button";

            boton.setAttribute(
                "aria-pressed",
                "false"
            );

            const icono = crear(
                "span",
                "eg-mercader-icono",
                objeto.icono
            );

            icono.setAttribute("aria-hidden", "true");

            boton.append(
                icono,
                crear("strong", "", objeto.nombre)
            );

            escuchar(boton, "click", () => {

                if (bloqueado || cerrado) return;

                if (seleccionados.has(objeto.id)) {

                    seleccionados.delete(objeto.id);

                } else {

                    seleccionados.add(objeto.id);

                }

                const seleccionado =
                    seleccionados.has(objeto.id);

                boton.classList.toggle(
                    "eg-seleccionado",
                    seleccionado
                );

                boton.setAttribute(
                    "aria-pressed",
                    String(seleccionado)
                );

                entregar.disabled =
                    seleccionados.size === 0;

                mensaje.textContent = "";
                mensaje.className = "eg-mercader-mensaje";

            });

            botones.push(boton);
            tablero.append(boton);

        }


        /* MENSAJE */

        const mensaje = crear(
            "div",
            "eg-mercader-mensaje"
        );

        mensaje.setAttribute("aria-live", "polite");


        /* BOTÓN ENTREGAR */

        const entregar = crear(
            "button",
            "eg-mercader-boton",
            textos.entregar
        );

        entregar.type = "button";
        entregar.disabled = true;

        escuchar(entregar, "click", () => {

            if (bloqueado || cerrado) return;

            intentos++;

            const correcto =
                seleccionados.size === ronda.correctos.length &&
                ronda.correctos.every(id =>
                    seleccionados.has(id)
                );

            if (correcto) {

                if (intentos === 1) {

                    aciertos++;

                }

                bloqueado = true;

                mensaje.className =
                    "eg-mercader-mensaje eg-acierto";

                mensaje.textContent = textos.acierto;

                marcador.lastElementChild.textContent =
                    `${textos.puntos}: ${aciertos}`;

                progreso.value = rondaActual + 1;

                botones.forEach(boton => {

                    boton.disabled = true;

                });

                entregar.hidden = true;
                continuar.hidden = false;

                continuar.focus({
                    preventScroll: true
                });

            } else {

                mensaje.className =
                    "eg-mercader-mensaje eg-error";

                mensaje.textContent = textos.error;

            }

        });


        /* SIGUIENTE RONDA */

        const continuar = crear(
            "button",
            "eg-mercader-boton",
            textos.continuar
        );

        continuar.type = "button";
        continuar.hidden = true;

        escuchar(continuar, "click", () => {

            rondaActual++;

            if (rondaActual >= rondas.length) {

                mostrarResultado();

            } else {

                mostrarRonda();

                raiz.querySelector(
                    ".eg-mercader-papiro"
                )?.focus({
                    preventScroll: true
                });

            }

        });


        /* MONTAR INTERFAZ */

        raiz.append(
            cabecera,
            comerciante,
            crear(
                "p",
                "eg-mercader-instrucciones",
                textos.seleccionar
            ),
            tablero,
            mensaje,
            entregar,
            continuar
        );

    }


    /* ========================================
       RESULTADO FINAL
    ======================================== */

    function mostrarResultado() {

        if (cerrado || terminado) return;

        terminado = true;

        raiz.replaceChildren();

        const resultado = crear(
            "div",
            "eg-mercader-resultado"
        );

        const nota = Math.round(
            aciertos / rondas.length * 100
        );

        resultado.append(
            crear(
                "div",
                "eg-mercader-trofeo",
                datos.iconoFinal
            ),
            crear("h3", "", textos.final),
            crear(
                "strong",
                "eg-mercader-puntuacion",
                `${aciertos}/${rondas.length}`
            ),
            crear("p", "", textos.resultado),
            crear(
                "span",
                "eg-mercader-nota",
                `${nota}%`
            )
        );

        raiz.append(resultado);

        if (!notificado) {

            notificado = true;

            opciones.alAcabar?.({

                aciertos,

                total: rondas.length,

                nota: nota / 10,

                sinMicro: false,

                segundos: Math.round(
                    (performance.now() - inicio) / 1000
                )

            });

        }

    }


    /* INICIAR */

    mostrarRonda();


    /* LIMPIEZA */

    return {

        cerrar() {

            cerrado = true;

            control.abort();

            raiz.remove();

        }

    };

}