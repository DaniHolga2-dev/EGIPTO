/* ========================================
   CAREO FIERA - INTERFAZ
======================================== */

export function montarCareo(
    contenedor,
    { territorio, nivel, conector, alAcabar, datos }
) {

    const textos = datos.textos;
    const contenido = datos.territorios[territorio];
    const control = new AbortController();

    let nivelActual = nivel || 1;
    let turnoActual = 0;
    let preguntaActual = "";
    let posturaInicial = "favor";
    let posturaFiera = "contra";

    let historial = [];

    let temporizador = null;
    let tiempoRestante = 0;

    let cerrado = false;
    let ocupado = false;
    let notificado = false;

    const claveProgreso = `eg_careo_${territorio}`;

    let victorias = cargarVictorias();


    /* ========================================
       PROGRESO DE LOS CAREOS
    ======================================== */

    function cargarVictorias() {

        try {

            const guardado = JSON.parse(
                localStorage.getItem(claveProgreso) || "[]"
            );

            return Array.isArray(guardado)
                ? [...new Set(
                    guardado.filter(n => [1, 2, 3].includes(n))
                )]
                : [];

        } catch {

            return [];

        }

    }


    function guardarVictoria() {

        if (!victorias.includes(nivelActual)) {

            victorias.push(nivelActual);

        }

        try {

            localStorage.setItem(
                claveProgreso,
                JSON.stringify(victorias)
            );

        } catch (error) {

            console.warn(
                "No se pudo guardar el progreso:",
                error
            );

        }

    }


    function nivelDesbloqueado(id) {

        return id === 1 ||
            victorias.includes(id - 1);

    }


    /* ========================================
       CREACIÓN DE ELEMENTOS
    ======================================== */

    function crear(tag, clase, texto) {

        const nodo = document.createElement(tag);

        if (clase) {
            nodo.className = clase;
        }

        if (texto != null) {
            nodo.textContent = texto;
        }

        return nodo;

    }


    function boton(texto, accion, clase = "") {

        const elemento = crear(
            "button",
            `eg-careo-boton ${clase}`,
            texto
        );

        elemento.type = "button";

        elemento.addEventListener(
            "click",
            accion,
            { signal: control.signal }
        );

        return elemento;

    }


    function nombrePostura(postura) {

        return postura === "favor"
            ? textos.aFavor
            : textos.enContra;

    }


    function clasePostura(postura) {

        return postura === "favor"
            ? "eg-careo-favor"
            : "eg-careo-contra";

    }


    /* ========================================
       CONTENEDOR PRINCIPAL
    ======================================== */

    const raiz = crear(
        "section",
        "eg-careo"
    );

    const marco = crear(
        "div",
        "eg-careo-marco"
    );

    const cabeceraFiera = crear(
        "header",
        "eg-careo-presentacion"
    );

    const personaje = crear(
        "div",
        "eg-careo-personaje"
    );

    const imagenFiera = crear(
        "img",
        "eg-careo-imagen-fiera"
    );

    imagenFiera.src =
        datos.rival.imagen ||
        "img/personajes/fiera.webp";

    imagenFiera.alt = datos.rival.nombre;

    const iconoFiera = crear(
        "span",
        "eg-careo-icono-fiera",
        "🦁"
    );

    iconoFiera.hidden = true;

    imagenFiera.addEventListener(
        "error",
        () => {

            imagenFiera.hidden = true;
            iconoFiera.hidden = false;

        },
        { signal: control.signal }
    );

    personaje.append(
        imagenFiera,
        iconoFiera
    );

    cabeceraFiera.append(
        personaje,
        crear(
            "h3",
            "eg-careo-nombre-fiera",
            datos.rival.nombre
        ),
        crear(
            "p",
            "eg-careo-subtitulo",
            datos.titulo
        )
    );

    const panel = crear(
        "div",
        "eg-careo-panel"
    );

    marco.append(
        cabeceraFiera,
        panel
    );

    raiz.append(marco);

    contenedor.append(raiz);


    /* ========================================
       TEMPORIZADOR
    ======================================== */

    function detenerReloj() {

        clearInterval(temporizador);

        temporizador = null;

    }


    function limpiarPantalla() {

        detenerReloj();

        panel.replaceChildren();

    }


    function duracionTurno() {

        return datos.configuracion.segundosPorNivel?.[nivelActual]
            || (
                nivelActual === 3
                    ? 120
                    : datos.configuracion.segundosPorTurno
            )
            || 60;

    }


    /* ========================================
       REINICIAR ESTADO DEL DEBATE
    ======================================== */

    function reiniciarDebate() {

        detenerReloj();

        turnoActual = 0;

        preguntaActual = "";

        posturaInicial = "favor";

        posturaFiera = "contra";

        historial = [];

        ocupado = false;

        notificado = false;

        conector.reiniciar?.();

    }


    /* ========================================
       SELECCIÓN DE CAREO
    ======================================== */

    function mostrarNiveles() {

        if (cerrado) return;

        limpiarPantalla();

        ocupado = false;

        raiz.classList.add("eg-careo-menu");

        raiz.classList.remove(
            "eg-careo-debate",
            "eg-careo-turno-usuario",
            "eg-careo-turno-fiera"
        );

        nivelActual = datos.niveles.find(
            item =>
                nivelDesbloqueado(item.id) &&
                !victorias.includes(item.id)
        )?.id || 1;


        /* TÍTULO PRINCIPAL */

        panel.append(
            crear(
                "p",
                "eg-careo-ubicacion",
                "El careo · El Consejo de los Visires"
            ),
            crear(
                "h3",
                "eg-careo-titulo",
                "GÁNALE TRES CAREOS A FIERA"
            ),
            crear(
                "p",
                "eg-careo-introduccion",
                "Gana los tres careos y aprueba el examen final para conseguir el Papiro de la Sabiduría."
            )
        );


        /* TÍTULOS DE LOS CAREOS */

        const nombres = {
            1: "Tú eliges la pregunta",
            2: "Tú eliges la categoría",
            3: "FIERA lo elige todo"
        };


        /* LISTADO DE CAREOS */

        const niveles = crear(
            "div",
            "eg-careo-niveles"
        );

        niveles.setAttribute(
            "role",
            "group"
        );

        niveles.setAttribute(
            "aria-label",
            textos.elegirNivel
        );

        const tarjetas = [];


        for (const dificultad of datos.niveles) {

            const desbloqueado =
                nivelDesbloqueado(dificultad.id);

            const completado =
                victorias.includes(dificultad.id);

            const tarjeta = boton(
                "",
                () => {

                    if (!desbloqueado) return;

                    nivelActual = dificultad.id;

                    actualizarSeleccion();

                },
                "eg-careo-nivel"
            );

            tarjeta.disabled = !desbloqueado;

            tarjeta.dataset.nivel = dificultad.id;

            tarjeta.setAttribute(
                "aria-pressed",
                "false"
            );


            if (!desbloqueado) {

                tarjeta.classList.add(
                    "eg-careo-bloqueado"
                );

            }

            if (completado) {

                tarjeta.classList.add(
                    "eg-careo-completado"
                );

            }


            /* NÚMERO DEL CAREO */

            const numero = crear(
                "span",
                "eg-careo-nivel-icono",
                dificultad.id
            );


            /* INFORMACIÓN */

            const informacion = crear(
                "div",
                "eg-careo-nivel-informacion"
            );

            informacion.append(
                crear(
                    "strong",
                    "eg-careo-nivel-nombre",
                    `Careo ${dificultad.id}: ${nombres[dificultad.id]}`
                ),
                crear(
                    "span",
                    "eg-careo-nivel-descripcion",
                    dificultad.descripcion
                )
            );


            /* ESTADO DEL CAREO */

            const estado = crear(
                "span",
                "eg-careo-estado",
                completado
                    ? "✓"
                    : desbloqueado
                        ? "☷"
                        : "🔒"
            );

            estado.setAttribute(
                "aria-label",
                completado
                    ? textos.superado
                    : desbloqueado
                        ? textos.disponible
                        : textos.bloqueado
            );

            tarjeta.append(
                numero,
                informacion,
                estado
            );

            tarjetas.push(tarjeta);

            niveles.append(tarjeta);

        }

        panel.append(niveles);


        /* INSTRUCCIONES GENERALES */

        const instrucciones = crear(
            "div",
            "eg-careo-reglas"
        );

        instrucciones.append(
            crear(
                "h4",
                "",
                "CÓMO ES UN CAREO"
            ),
            crear(
                "p",
                "",
                "⇄ Cuatro turnos: exposición a favor, exposición en contra, réplica a favor y réplica en contra."
            ),
            crear(
                "p",
                "",
                textos.reglaPostura
            ),
            crear(
                "p",
                "",
                textos.reglaRival
            ),
            crear(
                "p",
                "",
                "⚖ Al final, FIERA te puntúa y determina quién ha ganado."
            )
        );

        panel.append(instrucciones);


        /* PROGRESO */

        panel.append(
            crear(
                "p",
                "eg-careo-progreso-general",
                `${victorias.length}/3 careos superados`
            )
        );


        /* AVISO DE SIMULACIÓN */

        panel.append(
            crear(
                "p",
                "eg-careo-aviso",
                textos.simulacion
            )
        );


        /* BOTÓN PRINCIPAL */

        const empezar = boton(
            `Empezar el careo ${nivelActual} ›`,
            () => {

                if (
                    !nivelDesbloqueado(nivelActual)
                ) {
                    return;
                }

                raiz.classList.remove(
                    "eg-careo-menu"
                );

                mostrarConfiguracion();

            },
            "eg-careo-empezar"
        );

        panel.append(empezar);


        /* ACTUALIZAR SELECCIÓN */

        function actualizarSeleccion() {

            for (const tarjeta of tarjetas) {

                const seleccionado =
                    Number(tarjeta.dataset.nivel) ===
                    nivelActual;

                tarjeta.classList.toggle(
                    "eg-careo-seleccionado",
                    seleccionado
                );

                tarjeta.setAttribute(
                    "aria-pressed",
                    String(seleccionado)
                );

            }

            empezar.textContent =
                `Empezar el careo ${nivelActual} ›`;

        }

        actualizarSeleccion();

    }


    /* ========================================
       CONFIGURACIÓN DEL CAREO
    ======================================== */

    function mostrarConfiguracion() {

        limpiarPantalla();

        raiz.classList.remove(
            "eg-careo-debate",
            "eg-careo-turno-usuario",
            "eg-careo-turno-fiera"
        );

        const dificultad = datos.niveles.find(
            item => item.id === nivelActual
        );

        panel.append(
            crear(
                "h3",
                "eg-careo-titulo",
                `Careo ${nivelActual} - ${dificultad.nombre}`
            ),
            crear(
                "p",
                "",
                dificultad.descripcion
            )
        );

        let selector = null;

        let selectorPostura = null;

        const aviso = crear(
            "p",
            "eg-careo-mensaje"
        );

        aviso.setAttribute(
            "role",
            "status"
        );


        /* CAREO 1: ELEGIR PREGUNTA */

        if (nivelActual === 1) {

            const etiqueta = crear(
                "label",
                "eg-careo-etiqueta",
                textos.elegirPregunta
            );

            selector = crear(
                "select",
                "eg-careo-selector"
            );

            for (
                const categoria of contenido.categorias
            ) {

                const grupo = crear("optgroup");

                grupo.label = categoria.nombre;

                for (
                    const pregunta of categoria.preguntas
                ) {

                    const opcion = crear(
                        "option",
                        "",
                        pregunta.texto
                    );

                    opcion.value = pregunta.id;

                    grupo.append(opcion);

                }

                selector.append(grupo);

            }

            etiqueta.append(selector);

            panel.append(etiqueta);

        }


        /* CAREO 2: ELEGIR CATEGORÍA */

        if (nivelActual === 2) {

            const etiqueta = crear(
                "label",
                "eg-careo-etiqueta",
                textos.elegirCategoria
            );

            selector = crear(
                "select",
                "eg-careo-selector"
            );

            for (
                const categoria of contenido.categorias
            ) {

                const opcion = crear(
                    "option",
                    "",
                    categoria.nombre
                );

                opcion.value = categoria.id;

                selector.append(opcion);

            }

            etiqueta.append(selector);

            panel.append(etiqueta);

        }


        /* CAREOS 1 Y 2: ELEGIR POSTURA */

        if (nivelActual !== 3) {

            const etiqueta = crear(
                "label",
                "eg-careo-etiqueta",
                textos.postura
            );

            selectorPostura = crear(
                "select",
                "eg-careo-selector"
            );

            const favor = crear(
                "option",
                "",
                textos.aFavor
            );

            favor.value = "favor";

            const contra = crear(
                "option",
                "",
                textos.enContra
            );

            contra.value = "contra";

            selectorPostura.append(
                favor,
                contra
            );

            etiqueta.append(selectorPostura);

            panel.append(etiqueta);

        }


        /* CAREO 3: FIERA ELIGE TODO */

        if (nivelActual === 3) {

            panel.append(
                crear(
                    "p",
                    "eg-careo-aviso",
                    textos.eleccionAutomatica
                )
            );

        }


        /* INSTRUCCIONES */

        const instrucciones = crear(
            "div",
            "eg-careo-reglas"
        );

        instrucciones.append(
            crear(
                "h4",
                "",
                textos.instrucciones
            ),
            crear(
                "p",
                "",
                textos.reglaTurnos
            ),
            crear(
                "p",
                "",
                `${duracionTurno()} segundos para cada una de tus intervenciones.`
            ),
            crear(
                "p",
                "",
                textos.reglaPostura
            ),
            crear(
                "p",
                "",
                textos.reglaRival
            ),
            crear(
                "p",
                "",
                textos.simulacion
            )
        );

        panel.append(instrucciones);


        /* INICIAR CAREO */

        const iniciar = boton(
            textos.iniciar,
            async () => {

                if (ocupado || cerrado) return;

                if (
                    !nivelDesbloqueado(nivelActual)
                ) {
                    return;
                }

                ocupado = true;

                iniciar.disabled = true;

                volver.disabled = true;

                try {

                    const partida = await conector.empezar({

                        territorio,

                        nivel: nivelActual,

                        pregunta: nivelActual === 1
                            ? selector.value
                            : undefined,

                        categoria: nivelActual === 2
                            ? selector.value
                            : undefined,

                        postura: selectorPostura?.value

                    });

                    if (cerrado) return;

                    preguntaActual =
                        partida.pregunta;

                    posturaInicial =
                        partida.postura;

                    posturaFiera =
                        partida.posturaFiera ||
                        (
                            posturaInicial === "favor"
                                ? "contra"
                                : "favor"
                        );

                    turnoActual = 0;

                    historial = [];

                    notificado = false;

                    ocupado = false;

                    mostrarTurno();

                } catch (error) {

                    if (cerrado) return;

                    console.error(error);

                    aviso.textContent =
                        textos.error;

                    ocupado = false;

                    iniciar.disabled = false;

                    volver.disabled = false;

                }

            }
        );


        const volver = boton(
            textos.elegirNivel,
            mostrarNiveles,
            "eg-careo-secundario"
        );

        const acciones = crear(
            "div",
            "eg-careo-acciones"
        );

        acciones.append(
            volver,
            iniciar
        );

        panel.append(
            aviso,
            acciones
        );

    }


    /* ========================================
       MOSTRAR POSTURAS DE LOS PARTICIPANTES
    ======================================== */

    function crearParticipantes() {

        const participantes = crear(
            "div",
            "eg-careo-participantes"
        );


        /* POSTURA DEL USUARIO */

        const usuario = crear(
            "div",
            "eg-careo-participante eg-careo-participante-usuario"
        );

        usuario.append(
            crear(
                "strong",
                "",
                `👤 ${textos.tuPostura}`
            ),
            crear(
                "span",
                clasePostura(posturaInicial),
                nombrePostura(posturaInicial)
            )
        );


        /* POSTURA DE FIERA */

        const rival = crear(
            "div",
            "eg-careo-participante eg-careo-participante-fiera"
        );

        rival.append(
            crear(
                "strong",
                "",
                `🦁 ${textos.posturaFiera}`
            ),
            crear(
                "span",
                clasePostura(posturaFiera),
                nombrePostura(posturaFiera)
            )
        );

        participantes.append(
            usuario,
            rival
        );

        return participantes;

    }


    /* ========================================
       HISTORIAL DEL DEBATE
    ======================================== */

    function crearHistorial() {

        const bloque = crear(
            "details",
            "eg-careo-historial"
        );

        bloque.hidden = historial.length === 0;

        const resumen = crear(
            "summary",
            "eg-careo-historial-titulo",
            `${textos.historialDebate} (${historial.length})`
        );

        const lista = crear(
            "div",
            "eg-careo-historial-lista"
        );

        for (const intervencion of historial) {

            const esUsuario =
                intervencion.participante === "usuario";

            const ficha = crear(
                "article",
                esUsuario
                    ? "eg-careo-intervencion eg-careo-intervencion-usuario"
                    : "eg-careo-intervencion eg-careo-intervencion-fiera"
            );

            const cabecera = crear(
                "div",
                "eg-careo-intervencion-cabecera"
            );

            cabecera.append(
                crear(
                    "strong",
                    "",
                    esUsuario
                        ? textos.tuArgumento
                        : datos.rival.nombre
                ),
                crear(
                    "span",
                    clasePostura(intervencion.postura),
                    nombrePostura(intervencion.postura)
                )
            );

            ficha.append(
                cabecera,
                crear(
                    "small",
                    "",
                    `${textos.turno} ${intervencion.turno} · ${intervencion.nombre}`
                ),
                crear(
                    "p",
                    "",
                    intervencion.texto ||
                    textos.respuestaVacia
                )
            );

            lista.append(ficha);

        }

        bloque.append(
            resumen,
            lista
        );

        return bloque;

    }


    /* ========================================
       MOSTRAR ÚLTIMO ARGUMENTO DE FIERA
    ======================================== */

    function crearUltimoArgumentoFiera() {

        const ultimaIntervencion = [...historial]
            .reverse()
            .find(
                item => item.participante === "fiera"
            );

        if (!ultimaIntervencion) {

            return null;

        }

        const bloque = crear(
            "div",
            "eg-careo-fiera eg-careo-argumento-anterior"
        );

        bloque.append(
            crear(
                "strong",
                "",
                `🦁 ${textos.argumentoFiera}`
            ),
            crear(
                "p",
                "",
                ultimaIntervencion.texto
            )
        );

        return bloque;

    }


    /* ========================================
       MOSTRAR TURNO
    ======================================== */

    function mostrarTurno() {

        if (cerrado) return;

        limpiarPantalla();

        ocupado = false;

        const turnoVisible =
            datos.turnos[turnoActual];

        if (!turnoVisible) {

            mostrarResultado();

            return;

        }


        /* IDENTIFICAR PARTICIPANTE */

        const esTurnoUsuario =
            turnoVisible.postura === posturaInicial;

        const esTurnoFiera =
            !esTurnoUsuario;

        tiempoRestante = duracionTurno();

        let intervencionCompletada = false;

        let historialVisible = null;


        /* CLASES DE ESTADO */

        raiz.classList.remove(
            "eg-careo-menu"
        );

        raiz.classList.add(
            "eg-careo-debate"
        );

        raiz.classList.toggle(
            "eg-careo-turno-usuario",
            esTurnoUsuario
        );

        raiz.classList.toggle(
            "eg-careo-turno-fiera",
            esTurnoFiera
        );


        /* ========================================
           CABECERA DEL TURNO
        ======================================== */

        const cabecera = crear(
            "div",
            "eg-careo-cabecera"
        );

        const numeroTurno = crear(
            "strong",
            "",
            `${textos.turno} ${turnoActual + 1} ${textos.de} ${datos.configuracion.turnos}`
        );

        const reloj = crear(
            "span",
            "eg-careo-reloj",
            esTurnoUsuario
                ? `${tiempoRestante} s`
                : datos.rival.nombre
        );

        reloj.setAttribute(
            "aria-label",
            esTurnoUsuario
                ? textos.tiempo
                : textos.turnoFiera
        );

        if (esTurnoFiera) {

            reloj.classList.add(
                "eg-careo-reloj-fiera"
            );

        }

        cabecera.append(
            numeroTurno,
            reloj
        );


        /* ========================================
           BARRA DE PROGRESO
        ======================================== */

        const progreso = crear(
            "progress",
            "eg-careo-progreso"
        );

        progreso.max =
            datos.configuracion.turnos;

        progreso.value = turnoActual;

        progreso.setAttribute(
            "aria-label",
            textos.turno
        );


        /* ========================================
           PREGUNTA DEL DEBATE
        ======================================== */

        const pregunta = crear(
            "div",
            "eg-careo-pregunta"
        );

        pregunta.append(
            crear(
                "span",
                "eg-careo-etiqueta",
                textos.pregunta
            ),
            crear(
                "h3",
                "",
                preguntaActual
            )
        );


        /* ========================================
           POSTURAS PERMANENTES
        ======================================== */

        const participantes =
            crearParticipantes();


        /* ========================================
           INDICADOR DE PARTICIPANTE ACTIVO
        ======================================== */

        const indicadorTurno = crear(
            "div",
            esTurnoUsuario
                ? "eg-careo-indicador-turno eg-careo-indicador-usuario"
                : "eg-careo-indicador-turno eg-careo-indicador-fiera"
        );

        indicadorTurno.append(
            crear(
                "span",
                "eg-careo-indicador-icono",
                esTurnoUsuario
                    ? "👤"
                    : "🦁"
            ),
            crear(
                "strong",
                "",
                esTurnoUsuario
                    ? textos.tuTurno
                    : textos.turnoFiera
            )
        );


        /* ========================================
           POSTURA DEL TURNO ACTUAL
        ======================================== */

        const postura = crear(
            "div",
            "eg-careo-postura"
        );

        postura.append(
            crear(
                "span",
                clasePostura(turnoVisible.postura),
                nombrePostura(turnoVisible.postura)
            ),
            crear(
                "strong",
                "",
                turnoVisible.nombre
            )
        );


        /* ========================================
           INSTRUCCIONES
        ======================================== */

        const instrucciones = crear(
            "p",
            "eg-careo-instrucciones",
            esTurnoUsuario
                ? turnoVisible.instruccion
                : textos.escuchaFiera
        );


        /* ========================================
           CAMPO DE RESPUESTA DEL USUARIO
        ======================================== */

        const etiqueta = crear(
            "label",
            "eg-careo-etiqueta",
            textos.respuesta
        );

        const respuesta = crear(
            "textarea",
            "eg-careo-respuesta"
        );

        respuesta.placeholder =
            textos.placeholder;

        respuesta.rows = 5;

        respuesta.maxLength = 4000;

        etiqueta.append(respuesta);

        etiqueta.hidden = esTurnoFiera;


        /* ========================================
           ZONA DE RESPUESTA DE FIERA
        ======================================== */

        const zonaFiera = crear(
            "div",
            "eg-careo-fiera"
        );

        zonaFiera.hidden = true;

        zonaFiera.setAttribute(
            "aria-live",
            "polite"
        );


        /* ========================================
           ARGUMENTO ENVIADO POR EL USUARIO
        ======================================== */

        const zonaUsuario = crear(
            "div",
            "eg-careo-argumento-usuario"
        );

        zonaUsuario.hidden = true;


        /* ========================================
           MENSAJES
        ======================================== */

        const mensaje = crear(
            "p",
            "eg-careo-mensaje"
        );

        mensaje.setAttribute(
            "role",
            "status"
        );


        /* ========================================
           BOTONES
        ======================================== */

        const enviar = boton(
            textos.enviar,
            () => enviarArgumento(false)
        );

        enviar.hidden = esTurnoFiera;

        const reintentar = boton(
            textos.reintentar,
            () => procesarTurnoFiera(),
            "eg-careo-secundario"
        );

        reintentar.hidden = true;


        const continuar = boton(
            turnoActual + 1 === datos.configuracion.turnos
                ? textos.verResultado
                : textos.continuar,
            async () => {

                if (
                    ocupado ||
                    cerrado ||
                    !intervencionCompletada
                ) {

                    return;

                }

                detenerReloj();

                if (
                    turnoActual + 1 >=
                    datos.configuracion.turnos
                ) {

                    await mostrarResultado();

                } else {

                    turnoActual++;

                    mostrarTurno();

                }

            },
            "eg-careo-continuar"
        );

        continuar.disabled = true;

        const acciones = crear(
            "div",
            "eg-careo-acciones"
        );

        acciones.append(
            enviar,
            reintentar,
            continuar
        );


        /* ========================================
           ACTUALIZAR HISTORIAL
        ======================================== */

        function actualizarHistorial(resultado) {

            if (Array.isArray(resultado.historial)) {

                historial = resultado.historial.map(
                    item => ({ ...item })
                );

            } else if (resultado.intervencion) {

                historial.push({
                    ...resultado.intervencion
                });

            }

            const nuevoHistorial =
                crearHistorial();

            if (historialVisible) {

                nuevoHistorial.open =
                    historialVisible.open;

                historialVisible.replaceWith(
                    nuevoHistorial
                );

            }

            historialVisible = nuevoHistorial;

        }


        /* ========================================
           FINALIZAR INTERVENCIÓN
        ======================================== */

        function completarIntervencion(resultado) {

            actualizarHistorial(resultado);

            intervencionCompletada = true;

            progreso.value = turnoActual + 1;

            ocupado = false;

            continuar.disabled = false;

            continuar.focus({
                preventScroll: true
            });

        }


        /* ========================================
           INICIAR TEMPORIZADOR DEL USUARIO
        ======================================== */

        function iniciarReloj() {

            detenerReloj();

            if (
                !esTurnoUsuario ||
                intervencionCompletada ||
                cerrado
            ) {

                return;

            }

            const limite =
                Date.now() +
                tiempoRestante * 1000;

            temporizador = setInterval(
                () => {

                    tiempoRestante = Math.max(
                        0,
                        Math.ceil(
                            (limite - Date.now()) / 1000
                        )
                    );

                    reloj.textContent =
                        `${tiempoRestante} s`;

                    reloj.classList.toggle(
                        "eg-careo-reloj-alerta",
                        tiempoRestante <= 10
                    );

                    if (tiempoRestante <= 0) {

                        detenerReloj();

                        enviarArgumento(true);

                    }

                },
                250
            );

        }


        /* ========================================
           ENVIAR ARGUMENTO DEL USUARIO
        ======================================== */

        async function enviarArgumento(tiempoAgotado) {

            if (
                ocupado ||
                cerrado ||
                !esTurnoUsuario ||
                intervencionCompletada
            ) {

                return;

            }

            const texto =
                respuesta.value.trim();


            /* VALIDAR RESPUESTA */

            if (
                !texto &&
                !tiempoAgotado &&
                tiempoRestante > 0
            ) {

                mensaje.textContent =
                    textos.respuestaVacia;

                respuesta.focus();

                return;

            }

            ocupado = true;

            detenerReloj();

            respuesta.disabled = true;

            enviar.disabled = true;

            continuar.disabled = true;

            mensaje.textContent =
                tiempoAgotado
                    ? textos.tiempoAgotado
                    : "";

            try {

                const resultado =
                    await conector.turnoUsuario({
                        texto
                    });

                if (cerrado) return;


                /* OCULTAR CAMPO DE ESCRITURA */

                etiqueta.hidden = true;

                enviar.hidden = true;


                /* MOSTRAR ARGUMENTO REGISTRADO */

                zonaUsuario.hidden = false;

                zonaUsuario.replaceChildren(
                    crear(
                        "strong",
                        "",
                        `👤 ${textos.tuArgumento}`
                    ),
                    crear(
                        "p",
                        "",
                        texto ||
                        textos.respuestaVacia
                    )
                );


                /* CONFIRMAR REGISTRO */

                mensaje.textContent =
                    tiempoAgotado
                        ? textos.tiempoAgotado
                        : textos.argumentoEnviado;

                mensaje.classList.toggle(
                    "eg-careo-mensaje-correcto",
                    !tiempoAgotado
                );


                /* AVANZAR PROGRESO */

                completarIntervencion(
                    resultado
                );

            } catch (error) {

                if (cerrado) return;

                console.error(error);

                mensaje.classList.remove(
                    "eg-careo-mensaje-correcto"
                );

                mensaje.textContent =
                    textos.error;

                ocupado = false;

                enviar.disabled = false;

                respuesta.disabled = false;

                if (tiempoRestante > 0) {

                    iniciarReloj();

                } else {

                    respuesta.disabled = true;

                }

            }

        }


        /* ========================================
           PROCESAR TURNO AUTOMÁTICO DE FIERA
        ======================================== */

        async function procesarTurnoFiera() {

            if (
                ocupado ||
                cerrado ||
                !esTurnoFiera ||
                intervencionCompletada
            ) {

                return;

            }

            ocupado = true;

            detenerReloj();

            continuar.disabled = true;

            reintentar.hidden = true;

            mensaje.textContent = "";

            zonaFiera.hidden = false;

            zonaFiera.setAttribute(
                "aria-busy",
                "true"
            );

            zonaFiera.classList.add(
                "eg-careo-fiera-pensando"
            );


            /* FIERA ESTÁ PENSANDO */

            zonaFiera.replaceChildren(
                crear(
                    "strong",
                    "",
                    `🦁 ${datos.rival.nombre}`
                ),
                crear(
                    "p",
                    "eg-careo-pensando",
                    textos.pensando
                )
            );

            reloj.textContent = "…";

            try {

                const resultado =
                    await conector.turnoFiera();

                if (cerrado) return;


                /* MOSTRAR INTERVENCIÓN DE FIERA */

                zonaFiera.classList.remove(
                    "eg-careo-fiera-pensando"
                );

                zonaFiera.setAttribute(
                    "aria-busy",
                    "false"
                );

                zonaFiera.replaceChildren(
                    crear(
                        "strong",
                        "",
                        turnoVisible.tipo === "replica"
                            ? `🦁 ${textos.replicaFiera}`
                            : `🦁 ${textos.argumentoFiera}`
                    ),
                    crear(
                        "p",
                        "",
                        resultado.textoFiera
                    )
                );

                reloj.textContent = "✓ FIERA";


                /* FINALIZAR TURNO */

                completarIntervencion(
                    resultado
                );

            } catch (error) {

                if (cerrado) return;

                console.error(error);

                zonaFiera.classList.remove(
                    "eg-careo-fiera-pensando"
                );

                zonaFiera.setAttribute(
                    "aria-busy",
                    "false"
                );

                zonaFiera.hidden = true;

                reloj.textContent =
                    datos.rival.nombre;

                mensaje.textContent =
                    textos.error;

                ocupado = false;

                reintentar.hidden = false;

                reintentar.focus({
                    preventScroll: true
                });

            }

        }


        /* ========================================
           CONSTRUIR PANTALLA DEL TURNO
        ======================================== */

        panel.append(
            cabecera,
            progreso,
            pregunta,
            participantes,
            indicadorTurno,
            postura,
            instrucciones
        );


        /* MOSTRAR ARGUMENTO ANTERIOR DE FIERA */

        if (esTurnoUsuario) {

            const ultimoArgumento =
                crearUltimoArgumentoFiera();

            if (ultimoArgumento) {

                panel.append(
                    ultimoArgumento
                );

            }

        }


        /* AÑADIR HISTORIAL */

        historialVisible =
            crearHistorial();

        panel.append(
            historialVisible
        );


        /* AÑADIR CONTROLES */

        panel.append(
            etiqueta,
            zonaUsuario,
            zonaFiera,
            mensaje,
            acciones
        );


        /* ========================================
           ACTIVAR PARTICIPANTE CORRESPONDIENTE
        ======================================== */

        if (esTurnoUsuario) {

            iniciarReloj();

        } else {

            procesarTurnoFiera();

        }

    }


    /* ========================================
       RESULTADO FINAL
    ======================================== */

    async function mostrarResultado() {

        if (ocupado || cerrado) return;

        ocupado = true;

        detenerReloj();

        let resultado;

        try {

            resultado =
                await conector.resultado();

        } catch (error) {

            if (cerrado) return;

            console.error(error);

            ocupado = false;

            const aviso = panel.querySelector(
                ".eg-careo-mensaje"
            );

            if (aviso) {

                aviso.textContent =
                    textos.error;

            }

            return;

        }

        if (cerrado) return;


        /* GUARDAR VICTORIA */

        if (resultado.gana) {

            guardarVictoria();

        }


        /* LIMPIAR PANTALLA */

        limpiarPantalla();

        raiz.classList.remove(
            "eg-careo-debate",
            "eg-careo-turno-usuario",
            "eg-careo-turno-fiera"
        );

        const pantalla = crear(
            "div",
            "eg-careo-resultado"
        );


        /* CABECERA DEL RESULTADO */

        pantalla.append(
            crear(
                "div",
                "eg-careo-resultado-icono",
                resultado.gana
                    ? "🏆"
                    : "📜"
            ),
            crear(
                "h3",
                "eg-careo-titulo",
                textos.resultado
            ),
            crear(
                "h4",
                resultado.gana
                    ? "eg-careo-victoria"
                    : "eg-careo-derrota",
                resultado.gana
                    ? textos.victoria
                    : textos.derrota
            )
        );


        /* ========================================
           PUNTUACIONES
        ======================================== */

        const criterios = [
            "argumentacion",
            "refutacion",
            "evidencias",
            "claridad"
        ];

        const puntuaciones = crear(
            "div",
            "eg-careo-puntuaciones"
        );

        for (const criterio of criterios) {

            const nota = Math.max(
                0,
                Math.min(
                    100,
                    Number(
                        resultado.notas?.[criterio]
                    ) || 0
                )
            );

            const ficha = crear(
                "div",
                "eg-careo-criterio"
            );

            const cabecera = crear(
                "div",
                "eg-careo-criterio-cabecera"
            );

            cabecera.append(
                crear(
                    "strong",
                    "",
                    textos[criterio]
                ),
                crear(
                    "span",
                    "",
                    `${nota}/100`
                )
            );

            const barra = crear(
                "progress",
                "eg-careo-nota"
            );

            barra.max = 100;

            barra.value = nota;

            barra.setAttribute(
                "aria-label",
                textos[criterio]
            );

            ficha.append(
                cabecera,
                barra
            );

            puntuaciones.append(ficha);

        }


        /* VEREDICTO */

        pantalla.append(
            puntuaciones,
            crear(
                "p",
                "eg-careo-veredicto",
                resultado.veredicto
            ),
            crear(
                "p",
                "eg-careo-aviso",
                textos.simulacion
            )
        );


        /* ========================================
           HISTORIAL COMPLETO DEL DEBATE
        ======================================== */

        if (Array.isArray(resultado.historial)) {

            historial = resultado.historial.map(
                item => ({ ...item })
            );

        }

        pantalla.append(
            crearHistorial()
        );


        /* ========================================
           DESBLOQUEO DEL SIGUIENTE CAREO
        ======================================== */

        if (
            resultado.gana &&
            nivelActual < 3
        ) {

            pantalla.append(
                crear(
                    "p",
                    "eg-careo-desbloqueo",
                    `${textos.desbloqueado} ${nivelActual + 1}.`
                )
            );

        }

        if (victorias.length === 3) {

            pantalla.append(
                crear(
                    "p",
                    "eg-careo-desbloqueo",
                    textos.todosSuperados
                )
            );

        }


        /* ========================================
           BOTONES DEL RESULTADO
        ======================================== */

        const acciones = crear(
            "div",
            "eg-careo-acciones"
        );


        /* REINTENTAR CAREO */

        if (!resultado.gana) {

            const reintentar = boton(
                textos.reintentar,
                () => {

                    reiniciarDebate();

                    mostrarConfiguracion();

                },
                "eg-careo-secundario"
            );

            acciones.append(
                reintentar
            );

        }


        /* VOLVER A LA SELECCIÓN */

        const volver = boton(
            textos.elegirNivel,
            () => {

                reiniciarDebate();

                mostrarNiveles();

            }
        );

        acciones.append(volver);

        pantalla.append(acciones);

        panel.append(pantalla);

        ocupado = false;


        /* ========================================
           NOTIFICAR RESULTADO
        ======================================== */

        if (!notificado) {

            notificado = true;

            try {

                alAcabar?.({

                    ...resultado,

                    territorio,

                    nivel: nivelActual,

                    victorias: [...victorias],

                    todosSuperados:
                        victorias.length === 3,

                    simulado: true

                });

            } catch (error) {

                console.error(
                    "Error al notificar el resultado:",
                    error
                );

            }

        }

    }


    /* ========================================
       CERRAR CAREO
    ======================================== */

    function cerrar() {

        if (cerrado) return;

        cerrado = true;

        detenerReloj();

        control.abort();

        conector.reiniciar?.();

        raiz.remove();

    }


    /* ========================================
       INICIAR INTERFAZ
    ======================================== */

    mostrarNiveles();

    return {

        cerrar

    };

}